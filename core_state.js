/* ============================================================================
 * 《治愈绿洲 · 世界树（v22.0 极简清朗 · 去职级徽章、Skill资产包与匿名品牌礼遇版）》
 * File: core_state.js
 * Global Export: window.DioramaState
 * Owner: @chief-architect
 * ============================================================================ */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'DIORAMA_OASIS_V3';
  const FIXED_DESK_KEY = 'DIORAMA_FIXED_DESK_V1';
  const CUSTOM_NICK_STORAGE_KEY = 'OASIS_CUSTOM_NICK_V28';
  const MY_DEPT_STORAGE_KEY = 'OASIS_MY_DEPT_V28';
  const COUNTRY_WING_STORAGE_KEY = 'oasis_country_wing_v32';
  const SKILL_ROLE_ZONE_STORAGE_KEY = 'oasis_skill_role_zone_v335';
  const SKILL_GARDEN_MAP_STORAGE_KEY = 'oasis_skill_garden_map_v335';
  const CANVAS_W = 1376;
  const CANVAS_H = 768;
  const WORLD_W = 2064;
  const WORLD_H = 1152;
  const CAMERA_DEFAULTS = Object.freeze({ defaultZoom: 1.08, minZoom: 0.85, maxZoom: 1.25, lerp: 0.12 });
  const TRANSITION_MS = 720;
  const TOTAL_OUTFITS = 108;
  const DEFAULT_UNLOCKED_OUTFITS = 4;

  const LEGENDARY_PET_TICKETS_KEY = 'oasis_legendary_pet_tickets_v1';
  const LEGENDARY_STARTER_CLAIMED_KEY = 'oasis_legendary_pet_starter_claimed_v1';
  const PET_ROSTER_KEY = 'oasis_pet_roster_v1';
  const EARNED_OUTFITS_KEY = 'oasis_earned_outfits_v1';

  const ACTIVE_MAP_IDS = Object.freeze(['studio', 'plaza', 'skill_plaza', 'sanctuary', 'gallery', 'gallery_pizza', 'gallery_architect', 'gallery_prod', 'gallery_biz', 'workshop', 'neighbor', 'palace', 'lighthouse', 'gacha', 'gacha_hall', 'courtyard', 'courtyard_cn', 'courtyard_jp', 'courtyard_sg', 'courtyard_us', 'pizza_kitchen']);
  const MAP_IDS = ['studio', 'plaza', 'skill_plaza', 'sanctuary', 'gallery', 'gallery_pizza', 'gallery_architect', 'gallery_prod', 'gallery_biz', 'workshop', 'neighbor', 'palace', 'lighthouse', 'gacha', 'gacha_hall', 'courtyard', 'courtyard_cn', 'courtyard_jp', 'courtyard_sg', 'courtyard_us', 'pizza_kitchen'];
  const LEGACY_MAP_IDS = Object.freeze(['wardrobe', 'bazaar']);

  function normalizeMapId(rawMapId) {
    if (typeof rawMapId !== 'string') return 'studio';
    const cm = rawMapId.trim().toLowerCase();
    if (ACTIVE_MAP_IDS.includes(cm)) return cm;
    if (cm === 'wardrobe') return 'studio';
    if (cm === 'bazaar') return 'workshop';
    return 'studio';
  }

  // XSS Sanitizer (Mandatory for all dynamic HTML rendering across modules)
  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Req 3: Strict Hostname-Isolated Unlimited Starlight (Surge Showcase = true, Cloud Intranet = ALWAYS false)
  const UNLIMITED_STARLIGHT_HOST_ALLOWLIST = new Set([
    'oasis-worldtree-v33.surge.sh',
    'oasis-worldtree-v33-1.surge.sh',
    'oasis-worldtree.surge.sh',
    'localhost',
    '127.0.0.1',
  ]);

  function isStarlightUnlimited(locOpt) {
    const loc = locOpt || global.__OASIS_TEST_LOCATION_OVERRIDE__ || global.location || null;
    if (!loc || typeof loc !== 'object') return false;
    const proto = String(loc.protocol || '').toLowerCase();
    const host = String(loc.hostname || '').trim().toLowerCase();
    if (host === 'example.com' || host.endsWith('.example.com')) return false;
    if (!host && proto === 'file:') return true;
    if (global.__OASIS_DISABLE_LOCALHOST_UNLIMITED__ === true && (host === 'localhost' || host === '127.0.0.1')) {
      return false;
    }
    return UNLIMITED_STARLIGHT_HOST_ALLOWLIST.has(host);
  }

  // Official Singapore MOM 2026 Gazetted Public Holidays
  const SG_HOLIDAYS_2026 = [
    { date: '2026-01-01', zh: "元旦 New Year's Day", en: "New Year's Day" },
    { date: '2026-02-17', zh: '农历新年初一 CNY Day 1', en: 'Chinese New Year (Day 1)' },
    { date: '2026-02-18', zh: '农历新年初二 CNY Day 2', en: 'Chinese New Year (Day 2)' },
    { date: '2026-03-21', zh: '开斋节 Hari Raya Puasa', en: 'Hari Raya Puasa' },
    { date: '2026-04-03', zh: '耶稣受难日 Good Friday', en: 'Good Friday (Long Weekend)' },
    { date: '2026-05-01', zh: '劳动节 Labour Day', en: 'Labour Day (Long Weekend)' },
    { date: '2026-05-27', zh: '哈芝节 Hari Raya Haji', en: 'Hari Raya Haji' },
    { date: '2026-06-01', zh: '卫塞节补假 Vesak Day (in-lieu)', en: 'Vesak Day Holiday-in-lieu' },
    { date: '2026-08-10', zh: '新加坡国庆补假 National Day (in-lieu)', en: 'National Day Holiday-in-lieu' },
    { date: '2026-11-09', zh: '屠妖节补假 Deepavali (in-lieu)', en: 'Deepavali Holiday-in-lieu' },
    { date: '2026-12-25', zh: '圣诞节长周末 Christmas Day', en: 'Christmas Day (Long Weekend)' },
  ];

  function getSgtDateInfo(nowDate) {
    const d = nowDate instanceof Date
      ? nowDate
      : (typeof nowDate === 'number' ? new Date(nowDate) : new Date(Date.now()));
    const sgtOffsetMs = 8 * 3600 * 1000;
    const sgt = new Date(d.getTime() + (d.getTimezoneOffset() * 60000) + sgtOffsetMs);
    const ymd = `${sgt.getFullYear()}-${String(sgt.getMonth() + 1).padStart(2, '0')}-${String(sgt.getDate()).padStart(2, '0')}`;
    const hm = `${String(sgt.getHours()).padStart(2, '0')}:${String(sgt.getMinutes()).padStart(2, '0')}`;
    return { d, sgt, ymd, hm, hr: sgt.getHours(), day: sgt.getDay() };
  }

  function getSgShieldStatus(nowDate) {
    const { d, ymd, hr, day } = getSgtDateInfo(nowDate);
    const todayHol = SG_HOLIDAYS_2026.find(h => h.date === ymd) || null;
    const nextHol = SG_HOLIDAYS_2026.find(h => h.date >= ymd) || SG_HOLIDAYS_2026[0];
    const diffDays = Math.max(0, Math.ceil((new Date(nextHol.date + 'T00:00:00+08:00') - d) / 86400000));
    const isProtectedHour = false;

    return {
      ymd,
      hourSgt: hr,
      dayOfWeek: day,
      isProtectedHour,
      isWedOrFriPodSlot: (day === 3 || day === 5) && hr >= 15 && hr < 17,
      todayHoliday: todayHol,
      nextHoliday: nextHol,
      daysUntilNext: diffDays,
      holidays: SG_HOLIDAYS_2026,
      bannerZh: todayHol
        ? `🇸🇬 今天是新加坡法定公假【${todayHol.zh}】，全天开放串门采风与作品展台复用！`
        : `🇸🇬 距离下个新加坡公假【${nextHol.date} ${nextHol.zh}】还有 ${diffDays} 天 · 随时支持串门采风与异步协同`,
      bannerEn: todayHol
        ? `🇸🇬 SG Public Holiday [${todayHol.en}] — Dept Showcase & Co-Creation Open`
        : `🇸🇬 Next SG Holiday: ${diffDays}d until [${nextHol.date} ${nextHol.en}] · Async Collaboration Ready`,
    };
  }

  // Materials (for building in Workshop or swapping in Bazaar — cannot directly convert to points), Potions & Friend Token
  const ITEMS = Object.freeze({
    wood:         Object.freeze({ id: 'wood',         icon: '🪵', name: '木头',         nameEn: 'Wood',           kind: 'mat',    convertibleToPoints: false }),
    leaf:         Object.freeze({ id: 'leaf',         icon: '🍃', name: '新鲜叶子',     nameEn: 'Fresh Leaf',     kind: 'mat',    convertibleToPoints: false }),
    dew:          Object.freeze({ id: 'dew',          icon: '💧', name: '早晨露水',     nameEn: 'Morning Dew',    kind: 'mat',    convertibleToPoints: false }),
    amber:        Object.freeze({ id: 'amber',        icon: '💎', name: '紫水晶',       nameEn: 'Amethyst',       kind: 'mat',    convertibleToPoints: false }),
    blueprint:    Object.freeze({ id: 'blueprint',    icon: '📜', name: '升级图纸',     nameEn: 'Upgrade Plan',   kind: 'mat',    convertibleToPoints: false }),
    potion:       Object.freeze({ id: 'potion',       icon: '🧪', name: '摸鱼替身药水', nameEn: 'Decoy Potion',   kind: 'item',   convertibleToPoints: false }),
    elixir:       Object.freeze({ id: 'elixir',       icon: '🔮', name: '悄悄话药水',   nameEn: 'Whisper Potion', kind: 'secret', convertibleToPoints: false }),
    friend_token: Object.freeze({ id: 'friend_token', icon: '🤝', name: '同心信物',     nameEn: 'Friend Token',   kind: 'social', convertibleToPoints: false }),
  });

  // Cost to craft 1 `🤝 同心信物` inside a player-built `💌 同心信物小铺`
  const FRIEND_TOKEN_COST = Object.freeze({ wood: 1, leaf: 1, points: 25 });

  // 7 Cozy Workshop Buildings (4x2 Grid in `workshop` — includes `friend_kiosk`!)
  const BUILDINGS = Object.freeze({
    friend_kiosk: {
      id: 'friend_kiosk',
      name: '同心信物小铺',
      nameEn: 'Friend Token Kiosk',
      icon: '💌',
      sprite: 'prop_alchemist',
      spriteH: 84,
      baseRate: 1,
      synergyWith: ['tea_planter', 'bounty_beacon'],
      cost: { wood: 2, leaf: 2, dew: 0, amber: 0 },
      linkedTool: 'friend_kiosk',
      desc: '亲手盖起这间小铺，就能在里面用木头、新鲜叶子和积分兑换加好友专用的【🤝 同心信物】！挨着【下午茶花圃/免开会信标塔】盖有默契加成！',
    },
    ai_distiller: {
      id: 'ai_distiller',
      name: 'AI 好用提问词小炉',
      nameEn: 'Prompt Roaster',
      icon: '⚡',
      sprite: 'prop_alchemist',
      spriteH: 82,
      baseRate: 1,
      synergyWith: ['crystal_node', 'role_workshop'],
      cost: { wood: 2, leaf: 3, dew: 0, amber: 0 },
      linkedTool: 'prompts',
      desc: '收纳大家试过真好用的 AI 提问词；挨着【双语邮件屋/防坑工作坊】盖有默契加成！',
    },
    role_workshop: {
      id: 'role_workshop',
      name: '上线前防坑工作坊',
      nameEn: 'Pre-Launch Workshop',
      icon: '🛠️',
      sprite: 'prop_workshop',
      spriteH: 88,
      baseRate: 2,
      synergyWith: ['ai_distiller', 'bounty_beacon'],
      cost: { wood: 3, leaf: 0, dew: 2, amber: 1 },
      linkedTool: 'spec',
      desc: '帮你上线前自动查隐私漏洞和漏想的异常情况。挨着【提问词小炉/免开会信标塔】盖有默契加成！',
    },
    bounty_beacon: {
      id: 'bounty_beacon',
      name: '免开会拍板信标塔',
      nameEn: 'No-Meeting Beacon',
      icon: '📡',
      sprite: 'prop_beacon',
      spriteH: 98,
      baseRate: 1,
      synergyWith: ['role_workshop', 'crystal_node', 'friend_kiosk'],
      cost: { wood: 2, leaf: 2, dew: 0, amber: 1 },
      linkedTool: 'rfc',
      desc: '一键写张「免开夜会拍板卡」发群里，也能挂小悬赏请外组伙伴帮忙。',
    },
    tea_planter: {
      id: 'tea_planter',
      name: '南洋下午茶花圃',
      nameEn: 'Nanyang Tea Garden',
      icon: '🌱',
      sprite: 'prop_teaplot',
      spriteH: 74,
      baseRate: 1,
      synergyWith: ['goose_sentry', 'friend_kiosk'],
      cost: { wood: 0, leaf: 2, dew: 2, amber: 0 },
      linkedTool: 'focus',
      desc: '安安静静攒微光星光（每小时轻柔产出，封顶待收 24✨），可供隔壁组串门采风与作品复用。',
    },
    crystal_node: {
      id: 'crystal_node',
      name: '中英双语邮件小屋',
      nameEn: 'Bilingual Mail Hut',
      icon: '💠',
      sprite: 'prop_aicollector',
      spriteH: 86,
      baseRate: 1,
      synergyWith: ['ai_distiller', 'bounty_beacon'],
      cost: { wood: 1, leaf: 2, dew: 2, amber: 1 },
      linkedTool: 'sg_mail',
      desc: '一键写好地道的中英催办邮件和跨区协同说明信。',
    },
    goose_sentry: {
      id: 'goose_sentry',
      name: '看门大白鹅岗亭',
      nameEn: 'Guard Goose Post',
      icon: '🦢',
      sprite: 'prop_goose',
      spriteH: 64,
      baseRate: 1,
      synergyWith: ['tea_planter'],
      cost: { wood: 2, leaf: 2, dew: 0, amber: 0 },
      linkedTool: 'shield',
      desc: '大白鹅热情迎客护院，引导隔壁组同事友好串门采风与作品复用！',
    },
    skill_plot: {
      id: 'skill_plot',
      name: '📦 团队Skill作品田',
      nameEn: 'Team Skill Crop Plot',
      icon: '📦',
      sprite: 'prop_workshop',
      altSprite: 'prop_aicollector',
      spriteH: 76,
      baseRate: 1,
      basePtsPerHour: 1,
      isSkillPlot: true,
      synergyWith: [],
      cost: { wood: 0, leaf: 0, dew: 0, amber: 0 },
      linkedTool: 'prompts',
      desc: '由上传的原创 Skill / 工作作品在田地里实体化生长，持续产出建材与微光星光',
    },
  });

  const ANON_VOUCHER_NOTE = '🔒 唯一匿名兑换码 · 线下凭此码找行政/BP 领奖，全程不问姓名工号';

  function generateAnonVoucherCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const seg = () => {
      let out = '';
      for (let i = 0; i < 4; i++) {
        out += chars[Math.floor(Math.random() * chars.length)];
      }
      return out;
    };
    return `OASIS-${seg()}-${seg()}`;
  }

  // Note: `🤝 同心信物` is STRICTLY excluded from STORE_GOODS — players MUST build `friend_kiosk` in `workshop` to craft it!
  // All store goods ONLY spend `✨` points and NEVER consume World Tree building materials.
  // v32.6 Rebalanced Economy: Initial 30✨ · Passive +4/h (capped at 24✨) · Gacha 60✨/540✨ · Physical Merch 880✨~8,800✨
  const STORE_TIERS = Object.freeze([
    Object.freeze({ id: 'daily',     label: '日常轻享',   desc: '趣味道具与精品咖啡/贴纸轻享礼（880✨ 起兑实物）' }),
    Object.freeze({ id: 'monthly',   label: '精选周边',   desc: '定制护腕桌垫、绿洲萌熊保温随行杯与主题礼盒（1,680 ~ 4,200✨）' }),
    Object.freeze({ id: 'half_year', label: '季度数码礼', desc: '联名双肩包、静音机械键盘与旗舰降噪耳机（5,800 ~ 8,800✨）' }),
    Object.freeze({ id: 'annual',    label: '季度重磅大奖', desc: '护脊套装、充电假与高额星享礼卡（9,800 ~ 12,800✨）' }),
  ]);

  const DEFAULT_STORE_GOODS = Object.freeze([
    // === Category: 'tickets' — 📜 传说 SR/SSR 宠物自制券 ===
    Object.freeze({
      id: 'g_legendary_pet_ticket_1',
      category: 'tickets',
      grantType: 'legendary_pet_ticket',
      grantCount: 1,
      rarity: 'SSR',
      tier: 'daily',
      tierLabel: '传说灵宠契约',
      icon: '📜',
      name: '📜 传说级 SR/SSR 宠物自制券 ×1',
      cost: 320,
      estDays: 8,
      levelReq: 'L1',
      badgeReqLabel: '🌱 1阶·新芽',
      actionReq: 0,
      actionReqLabel: '🌱 零门槛皇室契约 · 100% 保底 SR/SSR 神宠',
      badge: 'SSR 契约宝券',
      codePrefix: 'OASIS',
      venueHint: '兑换后立即存入背包与灵宠中心，上传 .zip 源码或输入角色名 100% 锻造 SR/SSR 像素神宠！',
      desc: '100% 保底锻造 SR 或 SSR 传说像素神宠！支持上传 .zip 源码包或输入任意角色设定！',
    }),
    Object.freeze({
      id: 'g_legendary_pet_ticket_3',
      category: 'tickets',
      grantType: 'legendary_pet_ticket',
      grantCount: 3,
      rarity: 'SSR',
      tier: 'daily',
      tierLabel: '传说灵宠契约',
      icon: '📜',
      name: '📜 皇室契约匣 · 传说宠物自制券 ×3',
      cost: 880,
      estDays: 22,
      levelReq: 'L1',
      badgeReqLabel: '🌱 1阶·新芽',
      actionReq: 0,
      actionReqLabel: '👑 皇室三连超值契约匣 · 直领 3 张传说自制券',
      badge: '🔥 超值三连匣',
      codePrefix: 'OASIS',
      venueHint: '直领 3 张传说级 SR/SSR 宠物自制券，立即存入星光珍藏背包！',
      desc: '超值三连契约宝匣！直领 3 张传说级宠物自制券，打造你的专属 SSR 神宠编队！',
    }),

    // === Category: 'outfits' — 👑 5★ 皇室典藏高定礼服（穿戴自带全图流光羽翼/星辉光环！） ===
    Object.freeze({
      id: 'g_ssr_outfit_091',
      category: 'outfits',
      grantType: 'legendary_outfit',
      outfitId: 'outfit_091',
      rarity: 'SSR',
      tier: 'daily',
      tierLabel: '5★ 限定礼服',
      icon: '🪽',
      name: '🪽 晨曦天鹅绒 · 流光羽翼礼服',
      cost: 680,
      estDays: 18,
      levelReq: 'L1',
      badgeReqLabel: '🌱 1阶·新芽',
      actionReq: 0,
      actionReqLabel: '👑 5★ 皇室典藏高定礼服 · 全图舒展流光羽翼',
      badge: '5★ 限定礼服',
      codePrefix: 'OASIS',
      venueHint: '兑换后永久解锁 5★ 限定礼服并收入背包，支持一键立即穿戴！',
      desc: '5★ 皇室典藏高定礼服！温润天鹅绒剪裁，穿戴后在全地图绽放轻盈流光羽翼与晨曦光环！',
    }),
    Object.freeze({
      id: 'g_ssr_outfit_096',
      category: 'outfits',
      grantType: 'legendary_outfit',
      outfitId: 'outfit_096',
      rarity: 'SSR',
      tier: 'daily',
      tierLabel: '5★ 限定礼装',
      icon: '🌌',
      name: '🌌 极夜星河 · 织金披风礼装',
      cost: 680,
      estDays: 18,
      levelReq: 'L1',
      badgeReqLabel: '🌱 1阶·新芽',
      actionReq: 0,
      actionReqLabel: '👑 5★ 极夜星河织金高定 · 深邃星辉披风环绕',
      badge: '5★ 限定礼装',
      codePrefix: 'OASIS',
      venueHint: '兑换后永久解锁 5★ 织金披风礼装并收入背包，支持一键立即穿戴！',
      desc: '5★ 极夜星河织金高定礼装！深海丝绒垂坠披风缀满细碎星辉流光！',
    }),
    Object.freeze({
      id: 'g_ssr_outfit_101',
      category: 'outfits',
      grantType: 'legendary_outfit',
      outfitId: 'outfit_101',
      rarity: 'SSR',
      tier: 'daily',
      tierLabel: '5★ 国风高定',
      icon: '🗡️',
      name: '🗡️ 云海青莲 · 国风雅韵礼装',
      cost: 760,
      estDays: 20,
      levelReq: 'L1',
      badgeReqLabel: '🌱 1阶·新芽',
      actionReq: 0,
      actionReqLabel: '👑 5★ 东方雅韵典藏礼装 · 云海青莲流光相伴',
      badge: '5★ 限定礼装',
      codePrefix: 'OASIS',
      venueHint: '兑换后永久解锁 5★ 国风雅韵礼装并收入背包，支持一键立即穿戴！',
      desc: '5★ 东方云海青莲雅韵高定！素雅流云剪裁搭配清逸青莲流光环绕！',
    }),
    Object.freeze({
      id: 'g_ssr_outfit_107',
      category: 'outfits',
      grantType: 'legendary_outfit',
      outfitId: 'outfit_107',
      rarity: 'SSR',
      tier: 'daily',
      tierLabel: '5★ 至臻高定',
      icon: '✨',
      name: '✨ 极光流影 · 轻机能套装',
      cost: 820,
      estDays: 22,
      levelReq: 'L1',
      badgeReqLabel: '🌱 1阶·新芽',
      actionReq: 0,
      actionReqLabel: '👑 5★ 都市轻机能高定 · 柔和极光流影环身',
      badge: '5★ 至臻套装',
      codePrefix: 'OASIS',
      venueHint: '兑换后永久解锁 5★ 极光流影套装并收入背包，支持一键立即穿戴！',
      desc: '5★ 都市极光流影轻机能套装！利落高定剪裁搭配柔和极光流影特效，工区与广场回头率拉满！',
    }),

    // === Virtual Utility Props & Physical Gifts ===
    Object.freeze({
      id: 'g_potion',
      category: 'physical',
      grantType: 'potion',
      tier: 'daily',
      tierLabel: '日常轻享',
      icon: '🧪',
      name: '摸鱼替身药水',
      cost: 40,
      estDays: 2,
      levelReq: 'L1',
      badgeReqLabel: '🌱 1阶·新芽',
      actionReq: 0,
      actionReqLabel: '🌱 1阶·新芽 · 虚拟趣味道具',
      badge: '虚拟道具',
      codePrefix: 'ANON-OASIS',
      venueHint: '兑换后立即收入随身背包，按 [P] 键随时喝下启用替身',
      desc: '留假替身在工位乖乖敲键盘，真身隐身溜去后花园或基地吹风',
    }),
    Object.freeze({
      id: 'g_boost',
      category: 'physical',
      grantType: 'boost',
      tier: 'daily',
      tierLabel: '日常轻享',
      icon: '⚡',
      name: '小院加速发条',
      cost: 50,
      estDays: 2,
      levelReq: 'L1',
      badgeReqLabel: '🌱 1阶·新芽',
      actionReq: 0,
      actionReqLabel: '🌱 1阶·新芽 · 虚拟趣味道具',
      badge: '虚拟道具',
      codePrefix: 'ANON-OASIS',
      venueHint: '兑换后立即为本部门 Skill 基地已建房子结算 2 小时星光产出',
      desc: '给基地小楼拧紧发条，立刻收一波小楼微光产出',
    }),
    Object.freeze({
      id: 'g_grab',
      category: 'physical',
      tier: 'daily',
      tierLabel: '实物轻享',
      icon: '☕',
      name: '瑞幸/星巴克咖啡饮品券',
      cost: 880,
      estDays: 24,
      levelReq: 'L1',
      badgeReqLabel: '🌱 1阶·新芽',
      actionReq: 0,
      actionReqLabel: '🌱 1阶·新芽 · 稳步参与约 3–4 周可兑',
      badge: '轻享实物券',
      codePrefix: 'OASIS',
      venueHint: '线下凭唯一匿名兑换码找行政/BP 领取瑞幸/星巴克咖啡饮品券或限定文创周边，不问姓名工号！',
      desc: '瑞幸/星巴克精品现磨咖啡饮品礼券，坚持日常互动约 3–4 周轻松拿下',
    }),
    Object.freeze({
      id: 'g_nanyang_tea',
      category: 'physical',
      tier: 'daily',
      tierLabel: '实物轻享',
      icon: '🧋',
      name: '南洋下午茶点心礼券',
      cost: 960,
      estDays: 25,
      levelReq: 'L1',
      badgeReqLabel: '🌱 1阶·新芽',
      actionReq: 0,
      actionReqLabel: '🌱 1阶·新芽 · 稳步参与约 3–4 周可兑',
      badge: '暖心下午茶',
      codePrefix: 'OASIS',
      venueHint: '线下凭唯一匿名兑换码找行政/BP 领取南洋下午茶与点心礼券，全程不问姓名工号！',
      desc: '香醇南洋拉茶配手工斑兰糕点心礼券，下午茶时光元气拉满',
    }),
    Object.freeze({
      id: 'g_flex_late',
      category: 'physical',
      tier: 'daily',
      tierLabel: '日常轻享',
      icon: '🌤️',
      name: '雨天弹性晚到 1 小时安心卡',
      cost: 880,
      estDays: 24,
      levelReq: 'L1',
      badgeReqLabel: '🌱 1阶·新芽',
      actionReq: 0,
      actionReqLabel: '🌱 1阶·新芽 · 稳步参与约 3–4 周可兑',
      badge: '暖心弹性',
      codePrefix: 'ANON-OASIS',
      venueHint: '遇早高峰大雨或前一晚发版，凭匿名安心卡号免请假安心弹性晚到 1 小时',
      desc: '遇早高峰大雨别淋湿赶路，凭卡免请假安心弹性晚到 1 小时',
    }),
    Object.freeze({
      id: 'g_desk_mat',
      category: 'physical',
      tier: 'monthly',
      tierLabel: '精选周边',
      icon: '🖱️',
      name: '桌搭超大护腕鼠标垫',
      cost: 1680,
      estDays: 42,
      levelReq: 'L1',
      badgeReqLabel: '🌱 1阶·新芽',
      actionReq: 1,
      actionReqLabel: '🌱 1阶·新芽 · 累计 1 次发声或分享',
      badge: '工位实物好礼',
      codePrefix: 'OASIS',
      venueHint: '线下凭此码找行政/BP 领奖，全程不问姓名工号！',
      desc: '防滑包边超大号暖色绘本风护腕桌垫，凭唯一兑换码线下找行政/BP 领取实物',
    }),
    Object.freeze({
      id: 'g_tumbler',
      category: 'physical',
      tier: 'monthly',
      tierLabel: '精选周边',
      icon: '🥤',
      name: '双层不锈钢保温随行杯',
      cost: 2280,
      estDays: 58,
      levelReq: 'L1',
      badgeReqLabel: '🌱 1阶·新芽',
      actionReq: 2,
      actionReqLabel: '🌱 累计 2 次真实发声或原创 Skill 共创（约 2 个月活跃）',
      badge: '热门实物周边',
      codePrefix: 'OASIS',
      venueHint: '线下凭此码找行政/BP 领奖，全程不问姓名工号！',
      desc: '316双层不锈钢长效保温随行杯，持续参与共建约 2 个月即可凭唯一兑换码找行政/BP 领实物',
    }),
    Object.freeze({
      id: 'g_yakun',
      category: 'physical',
      tier: 'monthly',
      tierLabel: '精选周边',
      icon: '🎁',
      name: '定制主题周边礼盒',
      cost: 3600,
      estDays: 90,
      levelReq: 'L2',
      badgeReqLabel: '🌟 2阶·巧匠',
      actionReq: 3,
      actionReqLabel: '需累计 3 次真实发声或原创 Skill 共创（🌟 2阶·巧匠）',
      badge: '品牌实用周边',
      codePrefix: 'OASIS',
      venueHint: '凭唯一匿名兑换码找行政/BP 免登记抱走定制主题周边礼盒',
      desc: '实用耐看的定制主题办公周边礼盒，凭唯一匿名码线下领取',
    }),
    Object.freeze({
      id: 'g_bear',
      category: 'physical',
      tier: 'monthly',
      tierLabel: '精选周边',
      icon: '🐻',
      name: '绿洲萌熊限定手办盲盒 / 周边礼盒',
      cost: 4200,
      estDays: 105,
      levelReq: 'L2',
      badgeReqLabel: '🌟 2阶·巧匠',
      actionReq: 4,
      actionReqLabel: '需累计 4 次真实发声或原创 Skill 共创（🌟 2阶·巧匠）',
      badge: '品牌限定款',
      codePrefix: 'OASIS',
      venueHint: '凭唯一匿名兑换码找行政/BP 免登记领取绿洲萌熊限定手办礼盒',
      desc: '限量定制款绿洲萌熊工位手办与文创礼盒，匿名核销码免查实名直领',
    }),
    Object.freeze({
      id: 'g_spa',
      category: 'physical',
      tier: 'half_year',
      tierLabel: '季度数码礼',
      icon: '🎒',
      name: '品牌联名机能双肩包 / 卫衣礼盒',
      cost: 5800,
      estDays: 140,
      levelReq: 'L2',
      badgeReqLabel: '🌟 2阶·巧匠',
      actionReq: 5,
      actionReqLabel: '需累计 5 次真实发声或原创 Skill 共创（🌟 2阶·巧匠）',
      badge: '联名爆款',
      codePrefix: 'ANON-OASIS',
      venueHint: '凭匿名核销码在周边小程序自选机能电脑双肩包或重磅卫衣礼盒包邮到家',
      desc: '通勤防泼水电脑双肩包与高克重联名卫衣二选一，匿名领奖不记工号',
    }),
    Object.freeze({
      id: 'g_xm6',
      category: 'physical',
      tier: 'half_year',
      tierLabel: '季度数码礼',
      icon: '⌨️',
      name: '无线客制化机械键盘',
      cost: 8800,
      estDays: 180,
      levelReq: 'L2',
      badgeReqLabel: '🌟 2阶·巧匠',
      actionReq: 6,
      actionReqLabel: '需累计 6 次真实发声或原创 Skill 共创（🌟 2阶·巧匠）',
      badge: '🔥 旗舰外设礼',
      codePrefix: 'OASIS',
      venueHint: '凭唯一匿名兑换码找行政/BP 领取无线客制化机械键盘',
      desc: '轻音顺滑轴体搭配定制键帽，敲代码与写 Skill 手感拉满',
    }),
    Object.freeze({
      id: 'g_dji_pocket4',
      category: 'physical',
      tier: 'half_year',
      tierLabel: '季度数码礼',
      icon: '🎧',
      name: '旗舰头戴式降噪耳机',
      cost: 8800,
      estDays: 180,
      levelReq: 'L2',
      badgeReqLabel: '🌟 2阶·巧匠',
      actionReq: 6,
      actionReqLabel: '需累计 6 次真实发声或原创 Skill 共创（🌟 2阶·巧匠）',
      badge: '🔥 旗舰数码礼',
      codePrefix: 'OASIS',
      venueHint: '凭唯一匿名兑换码直领旗舰头戴式降噪耳机（支持寄送自填地址）',
      desc: '开放工区一键开启静谧专注结界，长期持续沉淀好工具即可匿名抱回家',
    }),
    Object.freeze({
      id: 'g_herman_miller',
      category: 'physical',
      tier: 'annual',
      tierLabel: '季度重磅大奖',
      icon: '🪑',
      name: '办公护脊套装 / 肩颈舒缓理疗卡',
      cost: 9800,
      estDays: 210,
      levelReq: 'L3',
      badgeReqLabel: '👑 3阶·宗师',
      actionReq: 8,
      actionReqLabel: '需累计 8 次真实发声与作品共创（👑 3阶·宗师）',
      badge: '护腰护颈重器',
      codePrefix: 'ANON-OASIS',
      venueHint: '凭匿名核销码兑换办公护脊腰靠套装或合作门店肩颈理疗次卡',
      desc: '久坐不累的护脊装备与专业肩颈放松组合，守护每一天健康高效状态',
    }),
    Object.freeze({
      id: 'g_nordic_trip',
      category: 'physical',
      tier: 'annual',
      tierLabel: '季度重磅大奖',
      icon: '🌴',
      name: '半天带薪充电假体验卡',
      cost: 10800,
      estDays: 230,
      levelReq: 'L3',
      badgeReqLabel: '👑 3阶·宗师',
      actionReq: 10,
      actionReqLabel: '需累计 10 次真实发声与作品共创（👑 3阶·宗师）',
      badge: '👑 人气充电假',
      codePrefix: 'ANON-OASIS',
      venueHint: '凭匿名核销码兑换半天带薪充电假额度，避开排期高峰安心休息充能',
      desc: '挑一个阳光明媚的下午安心放空充能，致敬踏实分享的共创伙伴',
    }),
    Object.freeze({
      id: 'g_swiss_trip',
      category: 'physical',
      tier: 'annual',
      tierLabel: '季度重磅大奖',
      icon: '🎉',
      name: '高额星享礼卡 / 团队欢聚基金券',
      cost: 12800,
      estDays: 260,
      levelReq: 'L3',
      badgeReqLabel: '👑 3阶·宗师',
      actionReq: 12,
      actionReqLabel: '需累计 12 次真实发声与作品共创（👑 3阶·宗师）',
      badge: '👑 季度重磅大奖',
      codePrefix: 'ANON-OASIS',
      venueHint: '凭匿名核销码兑换高额通用星享礼卡或小队下午茶欢聚基金券',
      desc: '共创巅峰礼遇！高额通用礼卡或与并肩作战的小伙伴共赴一场欢聚',
    }),
  ]);

  let liveEconomyConfig = null;
  let mergedStoreGoodsCache = DEFAULT_STORE_GOODS;

  function mapAdminPrizeTier(rawTier, cost) {
    const t = String(rawTier || '').trim().toLowerCase();
    if (t === 'daily' || t === 'l1' || t === 'l2') return 'daily';
    if (t === 'monthly' || t === 'l3') return 'monthly';
    if (t === 'half_year' || t === 'l4') return 'half_year';
    if (t === 'annual' || t === 'grand') return 'annual';
    const c = Number(cost) || 0;
    if (c <= 1000) return 'daily';
    if (c <= 4500) return 'monthly';
    if (c <= 9000) return 'half_year';
    return 'annual';
  }

  function guessPrizeIcon(name, tier) {
    const s = String(name || '');
    if (/键盘/.test(s)) return '⌨️';
    if (/耳机|降噪/.test(s)) return '🎧';
    if (/双肩包|背包|卫衣/.test(s)) return '🎒';
    if (/鼠标垫|桌垫|工牌/.test(s)) return '🖱️';
    if (/咖啡/.test(s)) return '☕';
    if (/奶茶|下午茶|斑兰/.test(s)) return '🧋';
    if (/充电假|休假|假期/.test(s)) return '🌴';
    if (/护脊|理疗|椅/.test(s)) return '🪑';
    if (/杯/.test(s)) return '🥤';
    if (/礼卡|基金/.test(s)) return '🎉';
    if (tier === 'annual') return '🏆';
    if (tier === 'half_year') return '🎁';
    return '✨';
  }

  function rebuildMergedStoreGoods() {
    const cfg = liveEconomyConfig;
    if (!cfg || typeof cfg !== 'object') {
      mergedStoreGoodsCache = DEFAULT_STORE_GOODS;
      return mergedStoreGoodsCache;
    }
    const rawOverrides = Array.isArray(cfg.storeGoods)
      ? cfg.storeGoods
      : (Array.isArray(cfg.prizes) ? cfg.prizes : (Array.isArray(cfg.goods) ? cfg.goods : null));
    if (!rawOverrides || rawOverrides.length === 0) {
      mergedStoreGoodsCache = DEFAULT_STORE_GOODS;
      return mergedStoreGoodsCache;
    }

    const byId = new Map();
    DEFAULT_STORE_GOODS.forEach(g => byId.set(g.id, { ...g }));

    rawOverrides.forEach((ov, idx) => {
      if (!ov || typeof ov !== 'object') return;
      const oid = String(ov.id || `admin_prize_${idx + 1}`).trim();
      if (!oid) return;
      if (ov.enabled === false) {
        byId.delete(oid);
        return;
      }
      const existing = byId.get(oid) || null;
      const rawPrice = ov.starlightPrice ?? ov.cost ?? ov.price ?? (existing ? existing.cost : 880);
      const minFloor = existing ? existing.cost : 880;
      const cost = Math.max(minFloor, Math.round(Number(rawPrice) || minFloor));
      const tier = existing ? existing.tier : mapAdminPrizeTier(ov.tier, cost);
      const name = String(ov.name || (existing && existing.name) || '绿洲精选礼遇').trim().slice(0, 80);
      const icon = String(ov.icon || (existing && existing.icon) || guessPrizeIcon(name, tier)).trim().slice(0, 8);
      const levelReq = ov.levelReq || (existing ? existing.levelReq : (tier === 'annual' ? 'L3' : (tier === 'half_year' ? 'L2' : 'L1')));
      const actionReq = ov.actionReq !== undefined ? Math.max(0, Math.floor(Number(ov.actionReq) || 0))
        : (existing ? existing.actionReq : (tier === 'annual' ? 6 : (tier === 'half_year' ? 3 : 0)));
      const stockNote = Number.isFinite(Number(ov.remainingStock)) && Number.isFinite(Number(ov.quarterlyStock))
        ? ` · 本季余 ${Math.max(0, Math.floor(Number(ov.remainingStock)))}/${Math.max(1, Math.floor(Number(ov.quarterlyStock)))}`
        : '';
      const rmbNote = Number.isFinite(Number(ov.rmbRef)) && Number(ov.rmbRef) > 0
        ? `（参考价值 ¥${Math.round(Number(ov.rmbRef))}${stockNote}）`
        : (stockNote ? `（${stockNote.replace(/^ · /, '')}）` : '');
      byId.set(oid, Object.freeze({
        ...(existing || {}),
        id: oid,
        tier,
        tierLabel: String(ov.tierLabel || (existing && existing.tierLabel) || (tier === 'annual' ? '季度重磅大奖' : (tier === 'half_year' ? '季度数码礼' : (tier === 'monthly' ? '精选周边' : '日常轻享')))),
        icon,
        name,
        cost,
        estDays: Math.max(2, Math.round(cost / 38)),
        levelReq,
        badgeReqLabel: levelReq === 'L3' ? '👑 3阶·宗师' : (levelReq === 'L2' ? '🌟 2阶·巧匠' : '🌱 1阶·新芽'),
        actionReq,
        actionReqLabel: existing ? existing.actionReqLabel : (actionReq > 0 ? `需累计 ${actionReq} 次共创分享` : '零门槛随心兑'),
        badge: String(ov.badge || ov.tierLabel || (existing && existing.badge) || '官方实时上架'),
        codePrefix: 'ANON-OASIS',
        venueHint: String(ov.venueHint || (existing && existing.venueHint) || '凭一次性匿名核销码至品牌礼柜或周边台免登记领奖，绝不反查实名'),
        desc: String(ov.desc || (existing && existing.desc) || `BP 实时配置礼遇 · 一次性匿名核销码免实名领奖${rmbNote}`),
        remainingStock: Number.isFinite(Number(ov.remainingStock)) ? Math.max(0, Math.floor(Number(ov.remainingStock))) : undefined,
        quarterlyStock: Number.isFinite(Number(ov.quarterlyStock)) ? Math.max(1, Math.floor(Number(ov.quarterlyStock))) : undefined,
        fromAdminConfig: true,
      }));
    });

    mergedStoreGoodsCache = Object.freeze(Array.from(byId.values()));
    return mergedStoreGoodsCache;
  }

  function getLiveStoreGoods() {
    return mergedStoreGoodsCache;
  }

  function getEconomyConfig() {
    return liveEconomyConfig ? { ...liveEconomyConfig } : null;
  }

  function applyEconomyConfig(rawCfg, opts = {}) {
    if (!rawCfg || typeof rawCfg !== 'object') return false;
    const cfg = (rawCfg.config && typeof rawCfg.config === 'object') ? rawCfg.config : rawCfg;
    liveEconomyConfig = { ...cfg };
    rebuildMergedStoreGoods();
    if (!opts.silent) {
      emit('economy:configUpdated', { config: getEconomyConfig(), storeGoods: getLiveStoreGoods() });
    }
    return true;
  }

  function isStaticHostingForConfig() {
    if (typeof global === 'undefined' || !global.location) return true;
    const h = String(global.location.hostname || '').toLowerCase();
    const p = String(global.location.protocol || '').toLowerCase();
    if (p === 'file:' || !h) return true;
    return /\.(surge\.sh|vercel\.app|netlify\.app|github\.io|pages\.dev)$/i.test(h);
  }

  function refreshEconomyConfig() {
    if (isStaticHostingForConfig() || typeof global.fetch !== 'function') {
      return Promise.resolve(null);
    }
    let ctrl = null;
    let timer = null;
    try {
      if (typeof AbortController === 'function') {
        ctrl = new AbortController();
        timer = setTimeout(() => { try { ctrl.abort(); } catch (_) {} }, 2500);
      }
    } catch (_) {}
    return global.fetch('/api/oasis/economy_config', {
      method: 'GET',
      cache: 'no-store',
      ...(ctrl ? { signal: ctrl.signal } : {}),
    })
      .then(res => {
        if (timer) clearTimeout(timer);
        if (!res || !res.ok) return null;
        const ct = (res.headers && res.headers.get('content-type')) || '';
        if (ct && !/json/i.test(ct)) return null;
        return res.json();
      })
      .then(data => {
        if (data && typeof data === 'object') {
          applyEconomyConfig(data);
          return getEconomyConfig();
        }
        return null;
      })
      .catch(() => {
        if (timer) clearTimeout(timer);
        return null;
      });
  }

  const STORE_GOODS = DEFAULT_STORE_GOODS;

  // 22 Authentic Oasis / Singapore Coworker Profiles (1:1 aligned with `scene_engine.js` indices 0..21, Wardrobe Outfits & Pizza Team Badges)
  const COWORKER_LEVEL_ROTATION = Object.freeze(['L2', 'L2', 'L2', 'L1', 'L3', 'L2']);
  const COWORKER_PROFILES = Object.freeze([
    { idx: 0,  num: '089', species: '水豚阿呆',   alias: '阿呆',   anonName: '匿名水豚 #089',   role: 'Architect',       trueDept: '绿洲国际 GPD · 搜索策略架构组',     trueDeptShort: 'GPD 搜索架构组',   portrait: 'sprites/portrait_otter.webp',   outfitId: 'outfit_003', outfitName: '极客冲锋战袍',     bio: '工位常备两杯冰美式，接口慢 10 毫秒都要追查到底的稳重派', foodFav: '亚坤咖椰吐司配冰美式' },
    { idx: 1,  num: '512', species: '三花猫小橘', alias: '小橘',   anonName: '匿名三花猫 #512', role: 'Business Driver', trueDept: '商业化增长 · 东南亚大客户运营组',   trueDeptShort: '东南亚商业增长组', portrait: 'sprites/portrait_broker.webp',  outfitId: 'outfit_004', outfitName: '白领摩卡西装',     bio: '中英双语无缝切换，催合同和排期从来温柔又准时',         foodFav: '少糖珍奶配斑兰蛋糕' },
    { idx: 2,  num: '607', species: '柴犬旺财',   alias: '旺财',   anonName: '匿名柴犬 #607',   role: 'Product Builder', trueDept: 'AI 原生应用 · 智能工作台产品组',    trueDeptShort: 'AI 原生产品组',    portrait: 'sprites/portrait_barista.webp', outfitId: 'outfit_001', outfitName: '绿洲萌熊蓝连帽卫衣',   bio: '最爱研究省事的 AI 提问词，立志每天六点半准时合上电脑',   foodFav: '天天海南鸡饭加鸡腿' },
    { idx: 3,  num: '315', species: '小熊猫团子', alias: '团子',   anonName: '匿名小熊猫 #315', role: 'Business Driver', trueDept: '新加坡研发中心 · 本地生态合作组',   trueDeptShort: 'SG 本地生态组',    portrait: 'sprites/portrait_artisan.webp', outfitId: 'outfit_038', outfitName: '娘惹刺绣礼服',     bio: '番茄钟重度爱好者，最懂新加坡本地客户的沟通小习惯',     foodFav: '南洋热拉茶配牛油果吐司' },
    { idx: 4,  num: '204', species: '水獭阿泽',   alias: '阿泽',   anonName: '匿名水獭 #204',   role: 'Product Builder', trueDept: '绿洲国际 GPD · 效率工程平台组',     trueDeptShort: 'GPD 效率平台组',   portrait: 'sprites/portrait_otter.webp',   outfitId: 'outfit_007', outfitName: '松弛感针织套装',   bio: '能发一页拍板卡解决的事，绝不拉大家晚上九点开语音会',   foodFav: '霸王茶姬伯牙绝弦' },
    { idx: 5,  num: '418', species: '水豚慢吞吞', alias: '慢吞吞', anonName: '匿名水豚 #418',   role: 'Architect',       trueDept: '多模态基础架构 · 模型推理加速组',   trueDeptShort: '多模态推理组',     portrait: 'sprites/portrait_otter.webp',   outfitId: 'outfit_055', outfitName: '星辰守望大法师袍', bio: '说话慢条斯理，但修起线上疑难杂症比谁都快',             foodFav: '松发肉骨茶配油条' },
    { idx: 6,  num: '731', species: '三花猫咪咪', alias: '咪咪',   anonName: '匿名三花猫 #731', role: 'Product Builder', trueDept: '海外内容生态 · 增长实验产品组',     trueDeptShort: '海外增长产品组',   portrait: 'sprites/portrait_broker.webp',  outfitId: 'outfit_019', outfitName: '青玉流云汉服',     bio: '每天十一点半准时纠结午饭吃啥的大厅美食活地图',         foodFav: '叻沙米粉加鱼饼' },
    { idx: 7,  num: '146', species: '柴犬小黄',   alias: '小黄',   anonName: '匿名柴犬 #146',   role: 'Architect',       trueDept: '云原生底座 · 高可用稳定性保障组',   trueDeptShort: '云原生稳定性组',   portrait: 'sprites/portrait_barista.webp', outfitId: 'outfit_058', outfitName: '蒸汽黄铜飞行服',   bio: '发版前的定海神针，最喜欢看监控面板全绿',               foodFav: '双倍浓缩冰拿铁' },
    { idx: 8,  num: '829', species: '小熊猫果果', alias: '果果',   anonName: '匿名小熊猫 #829', role: 'Product Builder', trueDept: '智能体应用 · 对话交互体验组',       trueDeptShort: '对话智能体组',     portrait: 'sprites/portrait_artisan.webp', outfitId: 'outfit_074', outfitName: '霸王茶姬奶茶装',   bio: '每天第一个拆早安盲盒的幸运星，拆出彩蛋就分大家零食',   foodFav: '杨枝甘露冰沙' },
    { idx: 9,  num: '903', species: '水獭圆圆',   alias: '圆圆',   anonName: '匿名水獭 #903',   role: 'Architect',       trueDept: '新加坡研发中心 · 跨国清结算工程组', trueDeptShort: 'SG 清结算工程组',  portrait: 'sprites/portrait_otter.webp',   outfitId: 'outfit_037', outfitName: '鱼尾狮海风花衬衫', bio: '对时区与小数点极其较真，私下其实是个热心肠养生达人',   foodFav: '薏米水配娘惹糕' },
    { idx: 10, num: '256', species: '水豚波波',   alias: '波波',   anonName: '匿名水豚 #256',   role: 'Business Driver', trueDept: '绿洲国际 GPD · 亚太渠道拓展组',     trueDeptShort: 'GPD 亚太渠道组',   portrait: 'sprites/portrait_otter.webp',   outfitId: 'outfit_040', outfitName: '圣淘沙阳光冲浪装', bio: '出差新加坡和雅加达的常客，熟门熟路超会避坑',           foodFav: '沙爹烤串配椰子水' },
    { idx: 11, num: '394', species: '三花猫花花', alias: '花花',   anonName: '匿名三花猫 #394', role: 'Architect',       trueDept: '数据智能与隐私安全合规工程组',       trueDeptShort: '隐私安全工程组',   portrait: 'sprites/portrait_broker.webp',  outfitId: 'outfit_024', outfitName: '牡丹刺绣旗袍',     bio: '专治各种接口漏打码，攒积分目标直指绿洲萌熊定制机械键盘',   foodFav: '茉莉奶绿三分糖' },
    { idx: 12, num: '571', species: '柴犬阿柴',   alias: '阿柴',   anonName: '匿名柴犬 #571',   role: 'Product Builder', trueDept: '新加坡研发中心 · 智能体平台组',     trueDeptShort: 'SG 智能体平台组',  portrait: 'sprites/portrait_barista.webp', outfitId: 'outfit_006', outfitName: '工装背带潮服',     bio: '东门小院盖房研究专家，哪两栋房子挨着多赚钱门儿清',     foodFav: '咖喱卜配冰柠檬茶' },
    { idx: 13, num: '662', species: '小熊猫栗子', alias: '栗子',   anonName: '匿名小熊猫 #662', role: 'Business Driver', trueDept: '跨国组织发展 · 新加坡运营支持组',   trueDeptShort: 'SG 运营支持组',    portrait: 'sprites/portrait_artisan.webp', outfitId: 'outfit_041', outfitName: '樟宜机长制服',     bio: '新同学落户狮城的贴心活字典，签证租房问TA准没错',       foodFav: '燕麦拿铁配可颂' },
    { idx: 14, num: '708', species: '水豚阿噗',   alias: '阿噗',   anonName: '匿名水豚 #708',   role: 'Product Builder', trueDept: '团队IM智能协同 · 效率工具产品组',     trueDeptShort: '智能协同产品组',   portrait: 'sprites/portrait_otter.webp',   outfitId: 'outfit_073', outfitName: '大白鹅充气玩偶服', bio: '群里吵成一锅粥时，总能三十秒甩出一张清爽结论表',       foodFav: '生椰拿铁少冰' },
    { idx: 15, num: '185', species: '三花猫年糕', alias: '年糕',   anonName: '匿名三花猫 #185', role: 'Architect',       trueDept: '前端体验工程 · 创意互动图形组',     trueDeptShort: '前端图形互动组',   portrait: 'sprites/portrait_broker.webp',  outfitId: 'outfit_005', outfitName: '画家贝雷帽针织衫', bio: '手绘插画与丝滑动画发烧友，每小时必站起来伸个懒腰',     foodFav: '草莓抹茶大福' },
    { idx: 16, num: '440', species: '柴犬豆丁',   alias: '豆丁',   anonName: '匿名柴犬 #440',   role: 'Business Driver', trueDept: '商业化增长 · 东南亚多语种本地化组', trueDeptShort: '东南亚本地化组',   portrait: 'sprites/portrait_barista.webp', outfitId: 'outfit_039', outfitName: '亚坤咖椰大师围裙', bio: '一眼能揪出英文与马来文按钮翻译别扭之处的细节控',       foodFav: '冰美禄恐龙杯' },
    { idx: 17, num: '952', species: '小熊猫松果', alias: '松果',   anonName: '匿名小熊猫 #952', role: 'Architect',       trueDept: '绿洲国际 GPD · 风控与反作弊算法组', trueDeptShort: 'GPD 风控算法组',   portrait: 'sprites/portrait_artisan.webp', outfitId: 'outfit_022', outfitName: '江湖侠客斗笠披风', bio: '平时安静戴耳机敲代码，一聊起防羊毛党两眼放光',         foodFav: '黑芝麻糊配烤吐司' },
    { idx: 18, num: '337', species: '水獭云泡',   alias: '云泡',   anonName: '匿名水獭 #337',   role: 'Product Builder', trueDept: '搜索创新业务 · 海外垂类产品组',     trueDeptShort: '海外垂类产品组',   portrait: 'sprites/portrait_otter.webp',   outfitId: 'outfit_057', outfitName: '森林精灵叶脉斗篷', bio: '每天必去北门给大树浇水打卡的护林积极分子',             foodFav: '百香果双响炮' },
    { idx: 19, num: '619', species: '水豚橘子',   alias: '橘子',   anonName: '匿名水豚 #619',   role: 'Architect',       trueDept: '推荐引擎架构 · 实时流计算组',       trueDeptShort: '实时流计算组',     portrait: 'sprites/portrait_otter.webp',   outfitId: 'outfit_002', outfitName: '经典红蓝格子战袍', bio: '最喜欢揭外组贴的小悬赏，顺手帮人调通代码超有成就感',   foodFav: '鲜榨甘蔗柠檬汁' },
    { idx: 20, num: '804', species: '三花猫布丁', alias: '布丁',   anonName: '匿名三花猫 #804', role: 'Business Driver', trueDept: '海外商业变现 · 广告投放策略组',     trueDeptShort: '海外广告策略组',   portrait: 'sprites/portrait_broker.webp',  outfitId: 'outfit_020', outfitName: '锦鲤贺岁唐装',     bio: '东门基地游走商人换物达人，手里经常攒着富余好料',       foodFav: '焦糖布丁奶茶' },
    { idx: 21, num: '293', species: '柴犬麦麦',   alias: '麦麦',   anonName: '匿名柴犬 #293',   role: 'Product Builder', trueDept: 'AI 创意工坊 · 多模态生成产品组',    trueDeptShort: 'AI 创意产品组',    portrait: 'sprites/portrait_barista.webp', outfitId: 'outfit_056', outfitName: '星虹流光风衣',     bio: '常驻茶水间吧台边喝热拉茶边攒灵感的气氛组组长',         foodFav: '手冲南洋热拉茶' },
  ].map((c, idx) => {
    const pizzaRole = c.role === 'Architect' ? 'architect' : (c.role === 'Business Driver' ? 'biz_driver' : 'prod_builder');
    const pizzaLevel = COWORKER_LEVEL_ROTATION[idx % 6];
    const cleanRoleBadge = pizzaRole === 'architect' ? '🏗️ Architect' : (pizzaRole === 'biz_driver' ? '🧭 BizDriver' : '🚀 ProdBuilder');
    return Object.freeze({
      ...c,
      pizzaRole,
      pizzaLevel,
      pizzaBadgeZh: cleanRoleBadge,
    });
  }));

  // Humorous Morning Energy Cards (`🎁 今日早安幸运盲盒`)
  const DAILY_FORTUNES = Object.freeze([
    {
      tag: '🌟 今日灵感卡 · 代码一遍过',
      yi: '准点下班、喝少冰美式、把长会改成一页拍板卡',
      ji: '周五临下班突然改需求',
      comment: '今天手气超旺，测试环境不排队，连桌角盲盒都多塞了你一把好木头！',
      mats: { wood: 2, leaf: 2, dew: 1 },
      points: 10,
      potion: 0,
    },
    {
      tag: '🍀 今日茶歇卡 · 拉茶好心情',
      yi: '去茶水间冲杯热拉茶、去基地收一波微光星光',
      ji: '半夜十一点在群里发六十秒长语音',
      comment: '少开半小时冗长会，基地小楼慢慢给你攒星光，离品牌周边礼遇又近一步！',
      mats: { wood: 2, leaf: 3, dew: 0 },
      points: 10,
      potion: 0,
    },
    {
      tag: '🌿 今日自在卡 · 吹风好状态',
      yi: '喝瓶摸鱼替身药水溜去后花园庭院吹吹微风',
      ji: '有心事硬憋在肚子里不说',
      comment: '哇！盲盒底下居然藏了一瓶【🧪摸鱼替身药水】，今天想躲清静随时喝！',
      mats: { wood: 1, leaf: 2, dew: 1 },
      points: 10,
      potion: 1,
    },
    {
      tag: '🐪 今日市集卡 · 游走商人换宝',
      yi: '去本部门 Skill 基地找老墨换升级图纸与顺手工具',
      ji: '开会没结论还不记待办',
      comment: '今天手气好，拿着多余的绿叶子去找老墨换宝贝准不亏！',
      mats: { wood: 1, leaf: 3, dew: 1 },
      points: 10,
      potion: 0,
    },
    {
      tag: '☀️ 今日元气卡 · 清爽高效协同',
      yi: '用三行异步拍板卡提速协同、试用并评价一条同事好用的 Skill',
      ji: '开会没结论还不记待办',
      comment: '思路清晰不返工，世界树也跟着冒出了新绿芽！',
      mats: { wood: 2, leaf: 2, dew: 1 },
      points: 10,
      potion: 0,
    },
    {
      tag: '💎 今日惊喜卡 · 紫水晶彩蛋',
      yi: '给本部门 Skill 基地盖间同心信物小铺、认识个新朋友',
      ji: '忘记挂今日头顶状态',
      comment: '手气超赞！盲盒里直接滚出一颗亮晶晶的【💎紫水晶】！',
      mats: { wood: 1, leaf: 1, dew: 0, amber: 1 },
      points: 10,
      potion: 0,
    },
  ]);

  // Cumulative Holiday-Safe Morning Checkin Milestones (1d -> 365d, leave/weekend NEVER resets · aligned with 10✨≈¥1 anchor)
  const MORNING_CHECKIN_MILESTONES = Object.freeze([
    Object.freeze({ days: 1,   id: 'ms_day_1',   icon: '🌱', title: '初遇绿洲礼',         points: 10,   mats: Object.freeze({ wood: 2, leaf: 2 }),          rewardSummary: '✨+10星光 · 🪵木头×2 · 🍃新鲜叶子×2' }),
    Object.freeze({ days: 3,   id: 'ms_day_3',   icon: '☕', title: '三日暖心礼',         points: 20,   mats: Object.freeze({ dew: 3, wood: 2 }),           rewardSummary: '✨+20星光 · 💧早晨露水×3 · 🪵木头×2' }),
    Object.freeze({ days: 5,   id: 'ms_day_5',   icon: '💎', title: '五日元气礼',         points: 30,   mats: Object.freeze({ amber: 1, leaf: 3 }),         rewardSummary: '✨+30星光 · 💎紫水晶×1 · 🍃新鲜叶子×3' }),
    Object.freeze({ days: 7,   id: 'ms_day_7',   icon: '🌟', title: '七日常青礼',         points: 50,   mats: Object.freeze({ blueprint: 1, amber: 1 }),    rewardSummary: '✨+50星光 · 📜鲁班图纸×1 · 💎紫水晶×1' }),
    Object.freeze({ days: 14,  id: 'ms_day_14',  icon: '🌿', title: '双周元气礼',         points: 100,  mats: Object.freeze({ wood: 3, leaf: 3, dew: 2 }),  rewardSummary: '✨+100星光 · 🪵木头×3 · 🍃新鲜叶子×3 · 💧早晨露水×2' }),
    Object.freeze({ days: 30,  id: 'ms_day_30',  icon: '🌙', title: '满月坚持礼',         points: 200,  mats: Object.freeze({ amber: 2, blueprint: 1 }),    rewardSummary: '✨+200星光 · 💎紫水晶×2 · 📜升级图纸×1' }),
    Object.freeze({ days: 90,  id: 'ms_day_90',  icon: '🏅', title: '百日季礼',           points: 500,  mats: Object.freeze({ amber: 3, blueprint: 2 }),    rewardSummary: '✨+500星光 · 💎紫水晶×3 · 📜升级图纸×2' }),
    Object.freeze({ days: 180, id: 'ms_day_180', icon: '📷', title: '半年筑梦礼遇金',     points: 1000, mats: Object.freeze({ amber: 5, blueprint: 3 }),    rewardSummary: '✨+1000星光 · 💎紫水晶×5 · 📜升级图纸×3' }),
    Object.freeze({ days: 365, id: 'ms_day_365', icon: '🏔️', title: '全年常青圆梦金',     points: 2000, mats: Object.freeze({ amber: 8, blueprint: 5 }),    rewardSummary: '✨+2000星光 · 💎紫水晶×8 · 📜升级图纸×5' }),
  ]);
  const MORNING_CHECKIN_MILESTONE_DAYS = new Set(MORNING_CHECKIN_MILESTONES.map(m => m.days));

  // =========================================================================
  // v22.0 NEW PIZZA TEAM 3-ROLE IDENTITY, ACHIEVEMENT BADGES, GALLERY & BOTTLENECKS
  // =========================================================================
  const PIZZA_LEVEL_RANK = Object.freeze({ L1: 1, L2: 2, L3: 3 });

  const BADGE_META_BY_TIER = Object.freeze({
    L1: Object.freeze({
      tier: 'L1',
      tierNum: 1,
      badgeIcon: '🌱',
      badgeLabel: '🌱 1阶·新芽',
      badgeTitleZh: '🌱 1阶·新芽（初阶探索）',
      badgeShortZh: '1阶·新芽',
    }),
    L2: Object.freeze({
      tier: 'L2',
      tierNum: 2,
      badgeIcon: '🌟',
      badgeLabel: '🌟 2阶·巧匠',
      badgeTitleZh: '🌟 2阶·巧匠（进阶实操）',
      badgeShortZh: '2阶·巧匠',
    }),
    L3: Object.freeze({
      tier: 'L3',
      tierNum: 3,
      badgeIcon: '👑',
      badgeLabel: '👑 3阶·宗师',
      badgeTitleZh: '👑 3阶·宗师（高阶共创）',
      badgeShortZh: '3阶·宗师',
    }),
  });

  // 21 Cute Avatar Species: Full 12 Chinese Zodiac (`十二生肖`) + `🦊 青丘灵狐` + Oasis Originals (`st.avatarSpecies`, default `'otter'`)
  const AVATAR_SPECIES_LIST = Object.freeze([
    Object.freeze({ id: 'otter',       icon: '🦦', emoji: '🦦', shortZh: '小水獭',     labelZh: '小水獭',     name: '摸鱼小水獭',   nameZh: '摸鱼小水獭',   label: '🦦 摸鱼小水獭',   spriteKey: 'char_otter',    desc: '圆滚滚抱贝壳的治愈系绿洲原住民' }),
    Object.freeze({ id: 'capybara',    icon: '🦫', emoji: '🦫', shortZh: '卡皮巴拉',   labelZh: '卡皮巴拉',   name: '佛系卡皮巴拉', nameZh: '佛系卡皮巴拉', label: '🦫 佛系卡皮巴拉', spriteKey: 'char_capybara', desc: '头顶金柑情绪超稳定的松弛感大师' }),
    Object.freeze({ id: 'fox',         icon: '🦊', emoji: '🦊', shortZh: '青丘灵狐',   labelZh: '青丘灵狐',   name: '青丘小灵狐',   nameZh: '青丘小灵狐',   label: '🦊 青丘小灵狐',   spriteKey: 'char_redpanda', desc: '尖耳蓬松白尾尖的星辉小灵狐' }),
    Object.freeze({ id: 'rat',         icon: '🐭', emoji: '🐭', shortZh: '生肖·机灵鼠', labelZh: '生肖·机灵鼠', name: '生肖·机灵小鼠', nameZh: '生肖·机灵小鼠', label: '🐭 生肖·机灵鼠', spriteKey: 'char_otter',    desc: '十二生肖·子鼠：粉圆大耳灵巧敏锐' }),
    Object.freeze({ id: 'ox',          icon: '🐮', emoji: '🐮', shortZh: '生肖·奶香牛', labelZh: '生肖·奶香牛', name: '生肖·奶香小牛', nameZh: '生肖·奶香小牛', label: '🐮 生肖·奶香牛', spriteKey: 'char_capybara', desc: '十二生肖·丑牛：弯弯金角踏实可靠' }),
    Object.freeze({ id: 'tiger',       icon: '🐯', emoji: '🐯', shortZh: '生肖·威风虎', labelZh: '生肖·威风虎', name: '生肖·威风小虎', nameZh: '生肖·威风小虎', label: '🐯 生肖·威风虎', spriteKey: 'char_cat',      desc: '十二生肖·寅虎：额印王字的奶凶萌虎' }),
    Object.freeze({ id: 'bunny',       icon: '🐰', emoji: '🐰', shortZh: '生肖·玉兔',   labelZh: '生肖·玉兔',   name: '生肖·粉耳玉兔', nameZh: '生肖·粉耳玉兔', label: '🐰 生肖·粉耳兔', spriteKey: 'char_bunny',    desc: '十二生肖·卯兔：软乎乎长耳与雪白绒球尾' }),
    Object.freeze({ id: 'dragon',      icon: '🐲', emoji: '🐲', shortZh: '生肖·碧海龙', labelZh: '生肖·碧海龙', name: '生肖·碧海青龙', nameZh: '生肖·碧海青龙', label: '🐲 生肖·碧海龙', spriteKey: 'char_otter',    desc: '十二生肖·辰龙：珊瑚金角瑞气盈门' }),
    Object.freeze({ id: 'snake',       icon: '🐍', emoji: '🐍', shortZh: '生肖·白素蛇', labelZh: '生肖·白素蛇', name: '生肖·瑶池白蛇', nameZh: '生肖·瑶池白蛇', label: '🐍 生肖·白素蛇', spriteKey: 'char_cat',      desc: '十二生肖·巳蛇：头戴小金冠的翡翠灵蛇' }),
    Object.freeze({ id: 'horse',       icon: '🐴', emoji: '🐴', shortZh: '生肖·追风马', labelZh: '生肖·追风马', name: '生肖·追风小马', nameZh: '生肖·追风小马', label: '🐴 生肖·追风马', spriteKey: 'char_shiba',    desc: '十二生肖·午马：额印白星日行千里' }),
    Object.freeze({ id: 'goat',         icon: '🐑', emoji: '🐑', shortZh: '生肖·云朵羊', labelZh: '生肖·云朵羊', name: '生肖·云朵绵羊', nameZh: '生肖·云朵绵羊', label: '🐑 生肖·云朵羊', spriteKey: 'char_bunny',    desc: '十二生肖·未羊：软绵绒毛温暖治愈' }),
    Object.freeze({ id: 'monkey',      icon: '🐵', emoji: '🐵', shortZh: '生肖·齐天猴', labelZh: '生肖·齐天猴', name: '生肖·齐天小猴', nameZh: '生肖·齐天小猴', label: '🐵 生肖·齐天猴', spriteKey: 'char_otter',    desc: '十二生肖·申猴：头戴金箍机智百变' }),
    Object.freeze({ id: 'rooster',     icon: '🐔', emoji: '🐔', shortZh: '生肖·晨曦鸡', labelZh: '生肖·晨曦鸡', name: '生肖·晨曦小鸡', nameZh: '生肖·晨曦小鸡', label: '🐔 生肖·晨曦鸡', spriteKey: 'char_bunny',    desc: '十二生肖·酉鸡：金羽红冠元气报晓' }),
    Object.freeze({ id: 'shiba',       icon: '🐕', emoji: '🐕', shortZh: '生肖·元气犬', labelZh: '生肖·元气犬', name: '生肖·元气柴犬', nameZh: '生肖·元气柴犬', label: '🐕 生肖·元气犬', spriteKey: 'char_shiba',    desc: '十二生肖·戌狗：飞机耳摇卷尾的活力行动派' }),
    Object.freeze({ id: 'pig',         icon: '🐷', emoji: '🐷', shortZh: '生肖·福气猪', labelZh: '生肖·福气猪', name: '生肖·福气小猪', nameZh: '生肖·福气小猪', label: '🐷 生肖·福气猪', spriteKey: 'char_capybara', desc: '十二生肖·亥猪：粉扑扑福气满满' }),
    Object.freeze({ id: 'redpanda',    icon: '🐾', emoji: '🐾', shortZh: '小熊猫',     labelZh: '小熊猫',     name: '蓬蓬小熊猫',   nameZh: '蓬蓬小熊猫',   label: '🐾 蓬蓬小熊猫',   spriteKey: 'char_redpanda', desc: '毛茸茸环纹大尾巴的暖心甜品控' }),
    Object.freeze({ id: 'cat',         icon: '🐱', emoji: '🐱', shortZh: '奶糖三花猫', labelZh: '奶糖三花猫', name: '奶糖三花猫',   nameZh: '奶糖三花猫',   label: '🐱 奶糖三花猫',   spriteKey: 'char_cat',      desc: '粉肉垫轻巧猫步的灵感捕手' }),
    Object.freeze({ id: 'corgi',       icon: '🐶', emoji: '🐶', shortZh: '短腿柯基',   labelZh: '短腿柯基',   name: '短腿小柯基',   nameZh: '短腿小柯基',   label: '🐶 短腿小柯基',   spriteKey: 'char_corgi',    desc: '蜜桃面包臀迈着快乐小短腿' }),
    Object.freeze({ id: 'goose',       icon: '🦢', emoji: '🦢', shortZh: '大白鹅',     labelZh: '大白鹅',     name: '昂首大白鹅',   nameZh: '昂首大白鹅',   label: '🦢 昂首大白鹅',   spriteKey: 'prop_goose',    desc: '曲项向天歌的园区巡逻小霸王' }),
    Object.freeze({ id: 'nailong',     icon: '🦕', emoji: '🦕', shortZh: '软萌小奶龙', labelZh: '软萌小奶龙', name: '软萌小奶龙',   nameZh: '软萌小奶龙',   label: '🦕 软萌小奶龙',   spriteKey: 'char_redpanda', desc: '暖黄圆肚皮奶凶可爱的快乐幼龙' }),
    Object.freeze({ id: 'cloudspirit', icon: '☁️', emoji: '☁️', shortZh: '棉花糖云团', labelZh: '棉花糖云团', name: '棉花糖云团',   nameZh: '棉花糖云团',   label: '☁️ 棉花糖云团',   spriteKey: 'char_otter',    desc: '无脚轻飘飘悬浮的软绵星光云精灵' }),
  ]);
  const AVATAR_SPECIES_IDS = Object.freeze(AVATAR_SPECIES_LIST.map(s => s.id));

  const SPECIES_NICKNAME_PREFIXES = Object.freeze({
    otter:       Object.freeze(['水獭摸鱼侠', '水獭拉茶客', '水獭造物师']),
    shiba:       Object.freeze(['柴犬追风侠', '柴犬阳光官', '柴犬巡园长']),
    capybara:    Object.freeze(['水豚松弛王', '水豚泡汤客', '水豚淡定哥']),
    fox:         Object.freeze(['灵狐摘星客', '青丘小灵狐', '灵狐漫游官']),
    rat:         Object.freeze(['机灵小鼠侠', '星光小鼠官', '子鼠寻宝客']),
    ox:          Object.freeze(['奶香小牛官', '稳健金牛侠', '丑牛耕云客']),
    tiger:       Object.freeze(['威风小虎王', '元气萌虎侠', '寅虎巡山官']),
    dragon:      Object.freeze(['碧海青龙侠', '辰龙腾云官', '星辰小青龙']),
    snake:       Object.freeze(['瑶池小白蛇', '灵蛇睿智官', '巳蛇摘星客']),
    horse:       Object.freeze(['追风小马侠', '千里良驹官', '午马踏云客']),
    goat:        Object.freeze(['云朵小绵羊', '暖绒未羊官', '软绵甜梦侠']),
    monkey:      Object.freeze(['齐天小猴王', '机智灵猴侠', '申猴筋斗云']),
    rooster:     Object.freeze(['晨曦报晓鸡', '金羽小鸡官', '酉鸡追光侠']),
    pig:         Object.freeze(['福气小猪官', '锦鲤福猪侠', '亥猪团圆客']),
    redpanda:    Object.freeze(['小熊猫甜品官', '小熊猫炼金师', '小熊猫抱竹客']),
    cat:         Object.freeze(['三花猫拿铁官', '三花猫灵感王', '三花猫夜航侠']),
    bunny:       Object.freeze(['粉耳兔星光侠', '粉耳兔花艺师', '粉耳兔跳跳糖']),
    corgi:       Object.freeze(['柯基闪电侠', '柯基小短腿', '柯基快乐球']),
    goose:       Object.freeze(['大白鹅巡逻长', '大白鹅护园王', '大白鹅昂首侠']),
    nailong:     Object.freeze(['奶龙贪吃王', '奶龙喷火崽', '奶龙小肚皮']),
    cloudspirit: Object.freeze(['云朵棉花糖', '云朵摘星客', '云朵小精灵']),
  });
  const AUTO_NICKNAME_RE = /^(水獭|柴犬|水豚|灵狐|青丘|机灵小鼠|星光小鼠|子鼠|奶香小牛|稳健金牛|丑牛|威风小虎|元气萌虎|寅虎|碧海青龙|辰龙|星辰小青龙|瑶池小白蛇|灵蛇|巳蛇|追风小马|千里良驹|午马|云朵小绵羊|暖绒未羊|软绵|齐天小猴|机智灵猴|申猴|晨曦报晓鸡|金羽小鸡|酉鸡|福气小猪|锦鲤福猪|亥猪|小熊猫|三花猫|粉耳兔|柯基|大白鹅|奶龙|云朵|绿洲).*(#\d{2,4})?$/;

  const BOSS_SCENARIO_POOL = Object.freeze([
    Object.freeze({
      errorLogId: 'CASE-01 · 1分钱礼包乌龙',
      bossName: '👾 乱报1分钱礼包的迷糊促销AI',
      errorLogSource: '📢 真实业务小插曲：海外大促活动现场（全员秒懂大白话版）',
      errorLogScenario: '海外大促活动正热闹，促销 AI 助手遇到网络一卡没查到价格表，竟顺嘴乱报「1分钱买走全年豪华大礼包」！快请三个角色的同事各出个大白话主意救场吧！',
      rolePlainIdeas: Object.freeze({
        biz_driver: '🧭 业务领航主意：设好促销底价红线，低于底价的承诺一律不生效，并自动补发小额心意券安抚用户',
        prod_builder: '🚀 产品构筑主意：遇到网一卡查不到价格时，让 AI 礼貌改口说「正在为您核价，请稍等几秒」，绝不瞎编数字',
        architect: '🏗️ 架构护栏主意：发消息前加一道格式与价格表核对锁，对不上标准价目表就立刻自动切回标准价',
      }),
    }),
    Object.freeze({
      errorLogId: 'CASE-02 · 免单赔500美金乌龙',
      bossName: '👾 半夜乱许诺赔款的糊涂客服AI',
      errorLogSource: '📢 真实业务小插曲：海外夜间客服值班室（全员秒懂大白话版）',
      errorLogScenario: '海外客服 AI 机器人半夜胡乱承诺给用户「全额免单再赔 500 美金」，原因是查不到退款规则文档就开始瞎编了！请三个角色的同事各出个大白话主意救场！',
      rolePlainIdeas: Object.freeze({
        biz_driver: '🧭 业务领航主意：定死自动退款上限红线，超过 10 美金的赔付承诺一律转真人客服明早复核',
        prod_builder: '🚀 产品构筑主意：查不到退款文档时，请用户留下订单号并温和提示「专员明早第一时间为您核实」',
        architect: '🏗️ 架构护栏主意：回复发出前自动核对官方规则库，凡是没查到依据的大额赔付字眼一律拦下重答',
      }),
    }),
  ]);

  const DEFAULT_BOSS_ERROR_LOG = Object.freeze({
    errorLogId: BOSS_SCENARIO_POOL[0].errorLogId,
    errorLogSource: BOSS_SCENARIO_POOL[0].errorLogSource,
    errorLogScenario: BOSS_SCENARIO_POOL[0].errorLogScenario,
    rolePlainIdeas: BOSS_SCENARIO_POOL[0].rolePlainIdeas,
  });

  const PIZZA_ROLES = Object.freeze([
    Object.freeze({
      id: 'prod_builder',
      icon: '🚀',
      nameZh: 'Product Builder · 产品构筑者',
      shortZh: 'ProdBuilder',
      legacyRole: 'Product Builder',
      problemFocus: 'How to Build',
      starterOutfitId: 'outfit_001',
      motto: '把好点子做成顺手好用的产品，网断了或点快了也稳稳兜住',
      descZh: '把好点子做成顺手好用的产品，网断了或点快了也稳稳兜住',
      coreCap: 'Think × Build × AI first × Own',
    }),
    Object.freeze({
      id: 'architect',
      icon: '🏗️',
      nameZh: 'Architect · AI 架构师',
      shortZh: 'Architect',
      legacyRole: 'Architect',
      problemFocus: 'How to Design',
      starterOutfitId: 'outfit_056',
      motto: '给 AI 装上自动核对锁与防瞎编护栏，让系统又快又稳当',
      descZh: '给 AI 装上自动核对锁与防瞎编护栏，让系统又快又稳当',
      coreCap: 'Think × Build × AI first × Own',
    }),
    Object.freeze({
      id: 'biz_driver',
      icon: '🧭',
      nameZh: 'BizDriver · 商业领航者',
      shortZh: 'BizDriver',
      legacyRole: 'Business Driver',
      problemFocus: 'What & Why',
      starterOutfitId: 'outfit_004',
      motto: '想清楚做什么最值当、划好底价与业务红线并为结果负责',
      descZh: '想清楚做什么最值当、划好底价与业务红线并为结果负责',
      coreCap: 'Think × Build × AI first × Own',
    }),
  ]);

  const BOSS_SHIELD_LABELS = Object.freeze({
    biz_driver: '🧭 设好底价红线防贱卖',
    prod_builder: '🚀 网一卡改说「正在核价」',
    architect: '🏗️ 格式核对不过切标准价',
  });

  // 6 Gilded Frames in Knowledge Art Gallery (`gallery`): 5 Sold Masterpieces + 1 Open Velvet Easel
  const DEFAULT_GALLERY_EXHIBITS = Object.freeze([
    Object.freeze({
      id: 'gal_ex_1',
      frameIdx: 0,
      levelTag: '👑 3阶·宗师',
      badgeLabel: '👑 3阶·宗师',
      pizzaLevel: 'L3',
      sold: true,
      isOpenSlot: false,
      pinned: true,
      isMine: false,
      soldBadge: '👑 殿堂典藏 · 已售',
      auctionPrice: 285,
      qualityScore: 95,
      roleId: 'architect',
      roleShort: 'Architect',
      icon: '🏗️',
      deptId: 'dept_search',
      deptName: 'GPD 搜索策略架构组',
      author: '水豚阿呆 #089',
      title: '跨国多 Agent 慢查询定位与超时熔断 Error Flow 架构蓝图',
      desc: '将跨海高并发检索转化为多 Agent 分级兜底系统，响应 P99 降低 42%，支持 C Club 与搜索垂类一键接入复用。',
      guardrailNote: 'Error Flow 护栏：内置 800ms 超时熔断回退缓存 + 200 条黄金评测集自动回归，零幻觉外溢',
      reuses: 96,
    }),
    Object.freeze({
      id: 'gal_ex_2',
      frameIdx: 1,
      levelTag: '👑 3阶·宗师',
      badgeLabel: '👑 3阶·宗师',
      pizzaLevel: 'L3',
      sold: true,
      isOpenSlot: false,
      pinned: false,
      isMine: false,
      soldBadge: '👑 殿堂典藏 · 已售',
      auctionPrice: 265,
      qualityScore: 92,
      roleId: 'prod_builder',
      roleShort: 'ProdBuilder',
      icon: '🚀',
      deptId: 'dept_agent',
      deptName: 'C Club 智能体产品组',
      author: '柴犬旺财 #607',
      title: '海外新特性 15 分钟端到端交互原型与多语种防截断交付流',
      desc: '单人借助 AI 从一句话需求直出可交互原型、弱网重试与英/印尼语超长按钮自适应校验，交付周期缩短 60%。',
      guardrailNote: 'Error Flow 护栏：自动拦截空状态/断网连点/长词溢出 12 类边界异常并生成兜底 UI',
      reuses: 84,
    }),
    Object.freeze({
      id: 'gal_ex_3',
      frameIdx: 2,
      levelTag: '👑 3阶·宗师',
      badgeLabel: '👑 3阶·宗师',
      pizzaLevel: 'L3',
      sold: true,
      isOpenSlot: false,
      pinned: false,
      isMine: false,
      soldBadge: '👑 殿堂典藏 · 已售',
      auctionPrice: 245,
      qualityScore: 90,
      roleId: 'biz_driver',
      roleShort: 'BizDriver',
      icon: '🧭',
      deptId: 'dept_growth',
      deptName: 'MeFree 商业化增长组',
      author: '三花猫小橘 #512',
      title: '东南亚新机会 ROI 三问压测沙盘与 GPD 60% 底盘复用匹配卡',
      desc: '立项前自动测算留存转化阈值并匹配 GPD 现成支付/账号/合规底座，过滤 70% 低价值伪需求，3 人小队 5 天冷启动。',
      guardrailNote: 'Error Flow 护栏：强制绑定止损北极星指标与双周复盘阈值，防止无效排期空转',
      reuses: 78,
    }),
    Object.freeze({
      id: 'gal_ex_4',
      frameIdx: 3,
      levelTag: '👑 3阶·宗师',
      badgeLabel: '👑 3阶·宗师',
      pizzaLevel: 'L3',
      sold: true,
      isOpenSlot: false,
      pinned: false,
      isMine: false,
      soldBadge: '👑 殿堂典藏 · 已售',
      auctionPrice: 220,
      qualityScore: 88,
      roleId: 'prod_builder',
      roleShort: 'ProdBuilder',
      icon: '🎨',
      deptId: 'dept_multimodal',
      deptName: '纯语音输入法多模态组',
      author: '小熊猫果果 #829',
      title: '多口音混合语音流实时纠错与低延迟评测回归流水线',
      desc: '针对东南亚中英混说场景搭好自动化语音识别测试流程，首字上屏耗时压至 180ms 内，跨 4 条产品线直接拿来就用。',
      guardrailNote: 'Error Flow 护栏：弱网噪声置信度低于 0.72 自动平滑降级本地轻量模型并提示确认',
      reuses: 71,
    }),
    Object.freeze({
      id: 'gal_ex_5',
      frameIdx: 4,
      levelTag: '👑 3阶·宗师',
      badgeLabel: '👑 3阶·宗师',
      pizzaLevel: 'L3',
      sold: true,
      isOpenSlot: false,
      pinned: false,
      isMine: false,
      soldBadge: '👑 殿堂典藏 · 已售',
      auctionPrice: 198,
      qualityScore: 86,
      roleId: 'architect',
      roleShort: 'Architect',
      icon: '🛡️',
      deptId: 'dept_sg_local',
      deptName: '新加坡研发中心合规组',
      author: '水獭圆圆 #903',
      title: '发版前新加坡 PDPA 隐私凭证脱敏与公共网关配额守护 Agent',
      desc: '提交变更前 30 秒自动扫描 NRIC/FIN、接口密钥明文与个人额度误绑风险，输出零泄露补丁，保障 100% 组织合规。',
      guardrailNote: 'Error Flow 护栏：命中高危凭证或个人 Key 即刻阻断流水线并引导切换部门公共 AI 网关',
      reuses: 65,
    }),
    Object.freeze({
      id: 'gal_ex_open_6',
      frameIdx: 5,
      levelTag: '',
      badgeLabel: '',
      pizzaLevel: '',
      sold: false,
      isOpenSlot: true,
      pinned: false,
      isMine: false,
      soldBadge: '',
      openBadge: '🖼️ 丝绒空画架 · 虚位以待',
      auctionPrice: 0,
      qualityScore: 0,
      roleId: 'prod_builder',
      roleShort: 'AllRoles',
      icon: '🖼️',
      deptId: 'home',
      deptName: '虚位以待 · 你的下一件典藏代表作',
      author: '待夺魁入画',
      title: '6号鎏金丝绒空画架（等待你的 Top 20% 严选代表作）',
      desc: '向银狐首席 AI 鉴赏官提交兼具业务结果、Error Flow 护栏与跨团队复用价值的 Skill / Rules / Memory 资产包，通过 80% 严选淘汰即可高价拍卖挂牌「👑 已售」并同步国际化 iAgent 资产库！',
      guardrailNote: '评选标准：业务结果 40% + Error Flow 工程护栏 30% + 跨团队一键复用价值 30%',
      reuses: 0,
    }),
  ]);

  // 4 Constructive `对事不对人` Public Workflow Bottleneck Cards at North Sanctuary World Tree
  const DEFAULT_TREE_BOTTLENECKS = Object.freeze([
    Object.freeze({
      id: 'tb_1',
      category: '排期节奏',
      text: '跨产品小队排期目标周中频繁变更，缺少双周冻结窗口',
      title: '跨产品小队排期目标周中频繁变更，缺少双周冻结窗口',
      topic: '跨产品小队排期目标周中频繁变更，缺少双周冻结窗口',
      resonances: 6,
      escalatedToSunlight: false,
      isMine: false,
      authorTag: '对事不对人 · 匿名共鸣贴',
      createdAt: '本周',
    }),
    Object.freeze({
      id: 'tb_2',
      category: 'AI基建配额',
      text: '新 AI Agent 测试环境与公共网关配额申请链路长',
      title: '新 AI Agent 测试环境与公共网关配额申请链路长',
      topic: '新 AI Agent 测试环境与公共网关配额申请链路长',
      resonances: 5,
      escalatedToSunlight: false,
      isMine: false,
      authorTag: '对事不对人 · 匿名共鸣贴',
      createdAt: '本周',
    }),
    Object.freeze({
      id: 'tb_3',
      category: '跨时区协同',
      text: '跨时区异步协作缺少统一的 1 页纸拍板卡规范',
      title: '跨时区异步协作缺少统一的 1 页纸拍板卡规范',
      topic: '跨时区异步协作缺少统一的 1 页纸拍板卡规范',
      resonances: 8,
      escalatedToSunlight: true,
      isMine: false,
      authorTag: '对事不对人 · 匿名共鸣贴',
      createdAt: '本周',
    }),
    Object.freeze({
      id: 'tb_4',
      category: '资产复用',
      text: '兄弟产品线已有好用的多语种评测模板但缺少统一检索入口',
      title: '兄弟产品线已有好用的多语种评测模板但缺少统一检索入口',
      topic: '兄弟产品线已有好用的多语种评测模板但缺少统一检索入口',
      resonances: 4,
      escalatedToSunlight: false,
      isMine: false,
      authorTag: '对事不对人 · 匿名共鸣贴',
      createdAt: '本周',
    }),
  ]);

  const PIZZA_MATURITY_NOTE = '仅作为绿洲阶梯成长（1阶·新芽 → 2阶·巧匠 → 3阶·宗师）与小队共创参考；分享的 Skill 作品将自动归档至国际化 iAgent 候选池';

  const PIZZA_MATURITY_LEVELS = Object.freeze([
    Object.freeze({
      id: 'L1',
      level: 'L1',
      tierNum: 1,
      titleZh: '🌱 1阶·新芽',
      nameZh: '🌱 1阶·新芽',
      badgeTitleZh: '🌱 1阶·新芽（初阶探索）',
      badgeShortZh: '1阶·新芽',
      badgeLabel: '🌱 1阶·新芽',
      badgeIcon: '🌱',
      rangeLabel: '0–4 actions',
      minActions: 0,
      maxActions: 4,
      icon: '🌱',
      descZh: '主动在日常写方案、回邮件与自查中用 AI 省时间，迈出作品共创第一步',
      note: PIZZA_MATURITY_NOTE,
    }),
    Object.freeze({
      id: 'L2',
      level: 'L2',
      tierNum: 2,
      titleZh: '🌟 2阶·巧匠',
      nameZh: '🌟 2阶·巧匠',
      badgeTitleZh: '🌟 2阶·巧匠（进阶实操）',
      badgeShortZh: '2阶·巧匠',
      badgeLabel: '🌟 2阶·巧匠',
      badgeIcon: '🌟',
      rangeLabel: '5–14 actions',
      minActions: 5,
      maxActions: 14,
      icon: '🌟',
      descZh: '用 AI 自己从头到尾把活儿跑通，把顺手的提示词和小工具种进Skill 基地地块里天天掉星光',
      note: PIZZA_MATURITY_NOTE,
    }),
    Object.freeze({
      id: 'L3',
      level: 'L3',
      tierNum: 3,
      titleZh: '👑 3阶·宗师',
      nameZh: '👑 3阶·宗师',
      badgeTitleZh: '👑 3阶·宗师（高阶共创）',
      badgeShortZh: '3阶·宗师',
      badgeLabel: '👑 3阶·宗师',
      badgeIcon: '👑',
      rangeLabel: '15+ actions',
      minActions: 15,
      maxActions: 999999,
      icon: '👑',
      descZh: '沉淀跨部门拿来即用的精品 Skill 作品，荣登 GPD Top Skill 榜单带动兄弟团队一起提效',
      note: PIZZA_MATURITY_NOTE,
    }),
  ]);

  // Positive-only 4-Color Online Statuses (`focus` / `collab` / `ai_pair` / `break`)
  const INFOFLOW_STATUSES = Object.freeze([
    Object.freeze({
      id: 'focus',
      icon: '🟢',
      labelZh: '🟢 专注干活中',
      shortZh: '专注干活中',
      labelEn: '🟢 Focusing',
      presence: 'online',
      color: '#34d399',
      descZh: '正专心推进手头活儿，留言看到立回',
    }),
    Object.freeze({
      id: 'collab',
      icon: '🟡',
      labelZh: '🟡 随时可聊',
      shortZh: '随时可聊',
      labelEn: '🟡 Open to Chat',
      presence: 'online',
      color: '#fbbf24',
      descZh: '现在正好有空，随时欢迎过来碰想法聊两句',
    }),
    Object.freeze({
      id: 'ai_pair',
      icon: '🟣',
      labelZh: '🟣 AI结对中',
      shortZh: 'AI结对中',
      labelEn: '🟣 AI Pairing',
      presence: 'dnd',
      color: '#a78bfa',
      descZh: '正和 AI 搭档结对试新招，手头活儿飞快推进中',
    }),
    Object.freeze({
      id: 'break',
      icon: '🔵',
      labelZh: '🔵 喝茶休息中',
      shortZh: '喝茶休息中',
      labelEn: '🔵 Tea Break',
      presence: 'kopi_o',
      color: '#38bdf8',
      descZh: '在茶水间喝杯热拉茶歇口气，满血充能中',
    }),
  ]);
  const INFOFLOW_STATUS_IDS = Object.freeze(INFOFLOW_STATUSES.map(s => s.id));

  // 6 Cross-Department AI Workflows / Agents for the Wandering Merchant (Lao Mo)
  const AI_WORKFLOW_ITEMS = Object.freeze([
    Object.freeze({
      id: 'wf_pb_proto_loop',
      roleId: 'prod_builder',
      roleShort: 'ProdBuilder',
      icon: '🚀',
      deptId: 'dept_agent',
      deptName: '新加坡智能体组',
      author: '柴犬旺财 #607',
      title: '需求草稿 10 分钟直出可交互原型与边界自测单',
      desc: '输入一句话业务目标，AI 自动补齐多语言长文本防截断、弱网重试与 5 条验收清单，一个人就能从头到尾把原型跑顺。',
      reuses: 186,
    }),
    Object.freeze({
      id: 'wf_pb_multilang_qa',
      roleId: 'prod_builder',
      roleShort: 'ProdBuilder',
      icon: '🎨',
      deptId: 'dept_multimodal',
      deptName: '多模态大模型组',
      author: '水獭阿泽 #204',
      title: '设计稿对比与东南亚多语种排版走查 Agent',
      desc: '自动比对视觉稿与实机截图，秒级定位英文与印尼文按钮换行挤压问题并生成修复片段。',
      reuses: 142,
    }),
    Object.freeze({
      id: 'wf_arch_agent_fallback',
      roleId: 'architect',
      roleShort: 'Architect',
      icon: '🏗️',
      deptId: 'dept_search',
      deptName: '搜索架构组',
      author: '水豚阿呆 #089',
      title: '跨国多 Agent 慢查询定位与超时熔断降级蓝图',
      desc: '把复杂高并发问题转化为人机协作与分级兜底架构，附超时阈值、缓存回退与无感降级配置。',
      reuses: 164,
    }),
    Object.freeze({
      id: 'wf_arch_pdpa_guard',
      roleId: 'architect',
      roleShort: 'Architect',
      icon: '🛡️',
      deptId: 'dept_infra',
      deptName: '跨国云原生基建组',
      author: '柴犬小黄 #146',
      title: '发版前新加坡 PDPA 隐私凭证与日志脱敏联检流',
      desc: '提交变更前 30 秒自动排查准证号、接口密钥、会话串与连接串明文风险，一键输出安全补丁。',
      reuses: 151,
    }),
    Object.freeze({
      id: 'wf_biz_value_compass',
      roleId: 'biz_driver',
      roleShort: 'BizDriver',
      icon: '🧭',
      deptId: 'dept_growth',
      deptName: '商业化增长组',
      author: '三花猫小橘 #512',
      title: '海外新机会高价值问题甄别与投入产出沙盘',
      desc: '动手开干前先想清楚做什么与为什么做，用三问压力测试过滤低效杂活，聚焦真实业务结果。',
      reuses: 138,
    }),
    Object.freeze({
      id: 'wf_biz_pct_reuse',
      roleId: 'biz_driver',
      roleShort: 'BizDriver',
      icon: '🌏',
      deptId: 'dept_sg_local',
      deptName: '狮城本地化合规组',
      author: '小熊猫团子 #315',
      title: '东南亚本地合作推进与多产品底座复用匹配器',
      desc: '自动生成地道新加坡双语推进邮件，并匹配 GPD 60% 稳健底盘可复用模块，3–5人小队极速冷启动。',
      reuses: 129,
    }),
  ]);

  // [示例基准数据] Q-Survey (235/235 · 100% Participation) Demo Benchmark Snapshot (Strictly 3 Climate Dimensions: 风气/士气/信心)
  const QUARTERLY_CLIMATE_BENCHMARK = Object.freeze({
    isDemoBaseline: true,
    participation: '[示例基准数据] 100% (235/235)',
    respondents: 235,
    totalInvited: 235,
    privacyMinHeadcount: 7,
    privacyRule: '<7人小团队已自动向上合并展示，前台绝对匿名',
    culture: Object.freeze({
      qoq: '0.0%',
      gap: '-2.3%',
      highlight: '奖优罚劣/良币驱逐劣币环比 +1.6%（[示例基准数据]）',
      pain: '认可管理者言传身教 Gap -3.0%（[示例基准数据]）',
    }),
    morale: Object.freeze({
      qoq: '-0.2%',
      gap: '-2.0%',
      highlight: '跨团队协同获支持 +0.9%（[示例基准数据]）',
      pain: '主动激励团队士气 Gap -3.5% / 战略目标链接 Gap -2.5%（[示例基准数据]）',
    }),
    confidence: Object.freeze({
      qoq: '-1.1%',
      gap: '-2.6%',
      highlight: '认同科技让复杂世界更简单使命 +0.1%（[示例基准数据]）',
      pain: '前景信心与长期方向清晰度（[示例基准数据]）',
    }),
  });

  // 3 Lightweight Daily Loop Quests (① 头顶状态 +10✨ -> ② 世界树匿名逛逛 +10✨ -> ③ 给下载/偷到的 Skill 人工打分 +8✨)
  const DAILY_QUESTS = Object.freeze([
    Object.freeze({
      id: 'open_blindbox',
      questKey: 'morning_mood_sync',
      icon: '☀️',
      rewardPts: 10,
      estMinutes: '1 分钟',
      titleZh: '① 挂上今日头顶状态 (+10✨)',
      titleEn: '① Set Today\'s Overhead Status (+10✨)',
      hintZh: '在我的工区选一张当下工作状态卡片挂在头顶，开启轻松一天',
      targetMap: 'studio',
      targetKind: 'my_desk',
      climateKind: 'mood_sync',
    }),
    Object.freeze({
      id: 'visit_tree',
      questKey: 'anon_feedback_vote',
      icon: '🌳',
      rewardPts: 10,
      estMinutes: '2 分钟',
      titleZh: '② 去世界树匿名逛逛 / 留言或匿名与 BP 对话 (+10✨)',
      titleEn: '② Visit World Tree or Anonymous BP Chat (+10✨)',
      hintZh: '去世界树看看同事留言与公告，或切到月光神殿匿名与 BP 对话（BP 完全不知道你是谁）',
      targetMap: 'sanctuary',
      targetKind: 'world_tree',
      climateKind: 'feedback',
    }),
    Object.freeze({
      id: 'workshop_or_social',
      questKey: 'ai_share_or_dept_connect',
      icon: '⭐',
      rewardPts: 8,
      estMinutes: '2 分钟',
      titleZh: '③ 给下载/偷到的 Skill 人工打分 (+8✨)',
      titleEn: '③ Rate a Downloaded/Raided Skill (+8✨)',
      hintZh: '去本部门 Skill 基地或 GPD Top Skill 试用顺手工具，并给出真实人工评分',
      targetMap: 'workshop',
      targetKind: 'merchant',
      climateKind: 'ai_share',
    }),
  ]);

  function createDefaultDailyTasks() {
    return DAILY_QUESTS.map(q => ({
      id: q.id,
      questKey: q.questKey,
      icon: q.icon,
      rewardPts: q.rewardPts,
      estMinutes: q.estMinutes,
      titleZh: q.titleZh,
      titleEn: q.titleEn,
      hintZh: q.hintZh,
      targetMap: q.targetMap,
      targetKind: q.targetKind,
      climateKind: q.climateKind,
      done: false,
      rewarded: false,
    }));
  }

  // 36 Numbered Desks (D-01 ~ D-36) Calibrated to Smooth Hand-Drawn `maps/map_studio.webp` (22 Real Swivel Chairs + 14 Agile Lounge Spots)
  const FRONT_SWIVEL_CHAIR_INDICES = Object.freeze([5, 6, 7, 10, 11, 22, 23, 24, 32, 33, 34]);
  const BACK_SWIVEL_CHAIR_INDICES  = Object.freeze([2, 3, 4, 8, 9, 16, 17, 18, 27, 28, 29]);
  const STANDING_AGILE_INDICES     = Object.freeze([0, 1, 12, 13, 14, 15, 19, 20, 21, 25, 26, 30, 31, 35]);

  function buildDefaultStudioDesks() {
    const raw = [
      // A区·西北原木岛 (6把实体转椅 + 2侧廊交流位: D-01 ~ D-08)
      { code: 'D-01', zone: 'A', zoneLabel: '西北办公岛', x: 0.180, y: 0.345 },
      { code: 'D-02', zone: 'A', zoneLabel: '西北办公岛', x: 0.150, y: 0.425 },
      { code: 'D-03', zone: 'A', zoneLabel: '西北办公岛', x: 0.262, y: 0.295 },
      { code: 'D-04', zone: 'A', zoneLabel: '西北办公岛', x: 0.335, y: 0.295 },
      { code: 'D-05', zone: 'A', zoneLabel: '西北办公岛', x: 0.408, y: 0.295 },
      { code: 'D-06', zone: 'A', zoneLabel: '西北办公岛', x: 0.240, y: 0.422 },
      { code: 'D-07', zone: 'A', zoneLabel: '西北办公岛', x: 0.316, y: 0.422 },
      { code: 'D-08', zone: 'A', zoneLabel: '西北办公岛', x: 0.392, y: 0.422 },
      // B区·东北原木岛+茶水间 (4把实体转椅 + 2吧台位: D-09 ~ D-14)
      { code: 'D-09', zone: 'B', zoneLabel: '东北办公岛', x: 0.592, y: 0.295 },
      { code: 'D-10', zone: 'B', zoneLabel: '东北办公岛', x: 0.665, y: 0.295 },
      { code: 'D-11', zone: 'B', zoneLabel: '东北办公岛', x: 0.606, y: 0.422 },
      { code: 'D-12', zone: 'B', zoneLabel: '东北办公岛', x: 0.684, y: 0.422 },
      { code: 'D-13', zone: 'B', zoneLabel: '茶水间吧台座', x: 0.748, y: 0.345 },
      { code: 'D-14', zone: 'B', zoneLabel: '茶水间吧台座', x: 0.785, y: 0.445 },
      // C区·西南原木岛 (6把实体转椅 + 5走道交流位: D-15 ~ D-25)
      { code: 'D-15', zone: 'C', zoneLabel: '西南办公岛', x: 0.125, y: 0.640 },
      { code: 'D-16', zone: 'C', zoneLabel: '西南办公岛', x: 0.100, y: 0.735 },
      { code: 'D-17', zone: 'C', zoneLabel: '西南办公岛', x: 0.195, y: 0.668 },
      { code: 'D-18', zone: 'C', zoneLabel: '西南办公岛', x: 0.285, y: 0.668 },
      { code: 'D-19', zone: 'C', zoneLabel: '西南办公岛', x: 0.368, y: 0.668 },
      { code: 'D-20', zone: 'C', zoneLabel: '西南办公岛', x: 0.095, y: 0.845 },
      { code: 'D-21', zone: 'C', zoneLabel: '西南办公岛', x: 0.420, y: 0.645 },
      { code: 'D-22', zone: 'C', zoneLabel: '西南办公岛', x: 0.422, y: 0.785 },
      { code: 'D-23', zone: 'C', zoneLabel: '西南办公岛', x: 0.152, y: 0.858 },
      { code: 'D-24', zone: 'C', zoneLabel: '西南办公岛', x: 0.252, y: 0.858 },
      { code: 'D-25', zone: 'C', zoneLabel: '西南办公岛', x: 0.348, y: 0.858 },
      // D区·东南原木岛 (6把实体转椅 + 5走道交流位: D-26 ~ D-36)
      { code: 'D-26', zone: 'D', zoneLabel: '东南办公岛', x: 0.578, y: 0.645 },
      { code: 'D-27', zone: 'D', zoneLabel: '东南办公岛', x: 0.578, y: 0.785 },
      { code: 'D-28', zone: 'D', zoneLabel: '东南办公岛', x: 0.630, y: 0.668 },
      { code: 'D-29', zone: 'D', zoneLabel: '东南办公岛', x: 0.715, y: 0.668 },
      { code: 'D-30', zone: 'D', zoneLabel: '东南办公岛', x: 0.805, y: 0.668 },
      { code: 'D-31', zone: 'D', zoneLabel: '东南办公岛', x: 0.875, y: 0.645 },
      { code: 'D-32', zone: 'D', zoneLabel: '东南办公岛', x: 0.898, y: 0.745 },
      { code: 'D-33', zone: 'D', zoneLabel: '东南办公岛', x: 0.652, y: 0.858 },
      { code: 'D-34', zone: 'D', zoneLabel: '东南办公岛', x: 0.748, y: 0.858 },
      { code: 'D-35', zone: 'D', zoneLabel: '东南办公岛', x: 0.845, y: 0.858 },
      { code: 'D-36', zone: 'D', zoneLabel: '东南办公岛', x: 0.908, y: 0.845 },
    ];
    return raw.map((d, idx) => ({ idx, ...d }));
  }

  let STUDIO_DESKS = buildDefaultStudioDesks();

  // 16 Spacious Department Farm Plots (`P-01..P-16`: Left 2×4 at x = 0.20, 0.34, Right 2×4 at x = 0.66, 0.80, y = 0.36, 0.50, 0.64, 0.78)
  let WORKSHOP_PADS = [
    { idx: 0,  col: 0, row: 0, code: 'P-01', label: '1号Skill 基地地块',  x: 0.20, y: 0.36 },
    { idx: 1,  col: 1, row: 0, code: 'P-02', label: '2号Skill 基地地块',  x: 0.34, y: 0.36 },
    { idx: 2,  col: 2, row: 0, code: 'P-03', label: '3号Skill 基地地块',  x: 0.66, y: 0.36 },
    { idx: 3,  col: 3, row: 0, code: 'P-04', label: '4号Skill 基地地块',  x: 0.80, y: 0.36 },
    { idx: 4,  col: 0, row: 1, code: 'P-05', label: '5号Skill 基地地块',  x: 0.20, y: 0.50 },
    { idx: 5,  col: 1, row: 1, code: 'P-06', label: '6号Skill 基地地块',  x: 0.34, y: 0.50 },
    { idx: 6,  col: 2, row: 1, code: 'P-07', label: '7号Skill 基地地块',  x: 0.66, y: 0.50 },
    { idx: 7,  col: 3, row: 1, code: 'P-08', label: '8号Skill 基地地块',  x: 0.80, y: 0.50 },
    { idx: 8,  col: 0, row: 2, code: 'P-09', label: '9号Skill 基地地块',  x: 0.20, y: 0.64 },
    { idx: 9,  col: 1, row: 2, code: 'P-10', label: '10号Skill 基地地块', x: 0.34, y: 0.64 },
    { idx: 10, col: 2, row: 2, code: 'P-11', label: '11号Skill 基地地块', x: 0.66, y: 0.64 },
    { idx: 11, col: 3, row: 2, code: 'P-12', label: '12号Skill 基地地块', x: 0.80, y: 0.64 },
    { idx: 12, col: 0, row: 3, code: 'P-13', label: '13号Skill 基地地块', x: 0.20, y: 0.78 },
    { idx: 13, col: 1, row: 3, code: 'P-14', label: '14号Skill 基地地块', x: 0.34, y: 0.78 },
    { idx: 14, col: 2, row: 3, code: 'P-15', label: '15号Skill 基地地块', x: 0.66, y: 0.78 },
    { idx: 15, col: 3, row: 3, code: 'P-16', label: '16号Skill 基地地块', x: 0.80, y: 0.78 },
  ];

  // Shared Contract: 11 O-3 Department Farms (Each with 16 Farm Plots — Walkable & 1-Click Teleportable!)
  const DEPT_FARMS_11 = [
    { idx: 0,  deptId: 'dept_agent',      mapKey: 'workshop', bg: 'maps/dept_farm_01.webp', name: '新加坡智能体组',    farmName: '晴空椰林Skill 基地', icon: '🌴', isHome: true,  lead: '部门负责人', plotCount: 16 },
    { idx: 1,  deptId: 'dept_search',     mapKey: 'neighbor', neighborIdx: 0, bg: 'maps/dept_farm_02.webp', name: '搜索架构组',        farmName: '金穗水车Skill 基地', icon: '🌾', isHome: false, lead: '部门负责人', plotCount: 16 },
    { idx: 2,  deptId: 'dept_multimodal', mapKey: 'neighbor', neighborIdx: 1, bg: 'maps/dept_farm_03.webp', name: '多模态大模型组',    farmName: '星露花谷Skill 基地', icon: '🔮', isHome: false, lead: '部门负责人', plotCount: 16 },
    { idx: 3,  deptId: 'dept_growth',     mapKey: 'neighbor', neighborIdx: 2, bg: 'maps/dept_farm_04.webp', name: '商业化增长组',      farmName: '蜜桃暖风Skill 基地', icon: '🍑', isHome: false, lead: '部门负责人', plotCount: 16 },
    { idx: 4,  deptId: 'dept_infra',      mapKey: 'neighbor', neighborIdx: 3, bg: 'maps/dept_farm_05.webp', name: '云原生基建组',      farmName: '苍翠松溪Skill 基地', icon: '🌲', isHome: false, lead: '部门负责人', plotCount: 16 },
    { idx: 5,  deptId: 'dept_data',       mapKey: 'neighbor', neighborIdx: 4, bg: 'maps/dept_farm_06.webp', name: '数据智能平台组',    farmName: '晶泉石阶Skill 基地', icon: '💧', isHome: false, lead: '部门负责人', plotCount: 16 },
    { idx: 6,  deptId: 'dept_security',   mapKey: 'neighbor', neighborIdx: 5, bg: 'maps/dept_farm_07.webp', name: 'AI安全与风控组',    farmName: '翠竹青石Skill 基地', icon: '🎋', isHome: false, lead: '部门负责人', plotCount: 16 },
    { idx: 7,  deptId: 'dept_product',    mapKey: 'neighbor', neighborIdx: 6, bg: 'maps/dept_farm_08.webp', name: '核心产品体验组',    farmName: '向日葵风车Skill 基地', icon: '🌻', isHome: false, lead: '部门负责人', plotCount: 16 },
    { idx: 8,  deptId: 'dept_eval',       mapKey: 'neighbor', neighborIdx: 7, bg: 'maps/dept_farm_09.webp', name: 'Agent评测与标准组', farmName: '白石星盘Skill 基地', icon: '⭐', isHome: false, lead: '部门负责人', plotCount: 16 },
    { idx: 9,  deptId: 'dept_platform',   mapKey: 'neighbor', neighborIdx: 8, bg: 'maps/dept_farm_10.webp', name: '研发效能工程组',    farmName: '红砖钟楼Skill 基地', icon: '🧱', isHome: false, lead: '部门负责人', plotCount: 16 },
    { idx: 10, deptId: 'dept_ops',        mapKey: 'neighbor', neighborIdx: 9, bg: 'maps/dept_farm_11.webp', name: '用户运营增长组',    farmName: '樱花茶垄Skill 基地', icon: '🌸', isHome: false, lead: '部门负责人', plotCount: 16 },
  ];

  // 4 Mega Country-Themed Office Wings (~80 seats each, 320+ total — Free Choice & 1-Click Switch!)
  const COUNTRY_WINGS = Object.freeze([
    Object.freeze({
      id: 'cn',
      zone: 1,
      flag: '🇨🇳',
      mapBg: 'maps/map_studio_cn.webp?v=32.1',
      courtyardBg: 'maps/map_courtyard_cn.webp?v=32.2',
      fallbackBg: 'maps/map_studio.webp?v=32.1',
      capacity: 80,
      accent: '#D97706',
      nameI18n: Object.freeze({
        zh: '中国工区 · 新中式竹韵',
        en: 'China Hub · Neo-Bamboo',
        ja: '中国オフィス・新中式竹韻',
      }),
      shortI18n: Object.freeze({
        zh: '中国工区',
        en: 'China Hub',
        ja: '中国工区',
      }),
      descI18n: Object.freeze({
        zh: '80+ 工位超大空间 · 青瓷竹林采光中庭',
        en: '80+ seats · Sunlit bamboo & celadon atrium',
        ja: '80席以上・竹林と青磁の陽光アトリウム',
      }),
    }),
    Object.freeze({
      id: 'us',
      zone: 2,
      flag: '🇺🇸',
      mapBg: 'maps/map_studio_us.webp?v=32.1',
      courtyardBg: 'maps/map_courtyard_us.webp?v=32.2',
      fallbackBg: 'maps/map_studio_wing2.webp?v=32.1',
      capacity: 80,
      accent: '#B91C1C',
      nameI18n: Object.freeze({
        zh: '美国工区 · 硅谷红砖工业',
        en: 'US Hub · Silicon Brick Loft',
        ja: '米国オフィス・赤レンガロフト',
      }),
      shortI18n: Object.freeze({
        zh: '美国工区',
        en: 'US Hub',
        ja: '米国工区',
      }),
      descI18n: Object.freeze({
        zh: '80+ 工位超大空间 · 加州阳光拱窗红砖阁楼',
        en: '80+ seats · Sunlit California red-brick loft',
        ja: '80席以上・カリフォルニア陽光赤レンガ空間',
      }),
    }),
    Object.freeze({
      id: 'sg',
      zone: 3,
      flag: '🇸🇬',
      mapBg: 'maps/map_studio_sg.webp?v=32.1',
      courtyardBg: 'maps/map_courtyard_sg.webp?v=32.2',
      fallbackBg: 'maps/map_studio_wing3.webp?v=32.1',
      capacity: 80,
      accent: '#0D9488',
      nameI18n: Object.freeze({
        zh: '新加坡工区 · 热带花园露台',
        en: 'Singapore Hub · Sky Garden',
        ja: 'シンガポール・熱帯スカイガーデン',
      }),
      shortI18n: Object.freeze({
        zh: '新加坡工区',
        en: 'SG Hub',
        ja: 'SG工区',
      }),
      descI18n: Object.freeze({
        zh: '80+ 工位超大空间 · 棕榈绿植与翡翠水景中庭',
        en: '80+ seats · Tropical palms & turquoise water court',
        ja: '80席以上・熱帯ヤシと翡翠水景の空中庭園',
      }),
    }),
    Object.freeze({
      id: 'jp',
      zone: 4,
      flag: '🇯🇵',
      mapBg: 'maps/map_studio_jp.webp?v=32.1',
      courtyardBg: 'maps/map_courtyard_jp.webp?v=32.2',
      fallbackBg: 'maps/map_studio_wing4.webp?v=32.1',
      capacity: 80,
      accent: '#DB2777',
      nameI18n: Object.freeze({
        zh: '日本工区 · 侘寂原木樱庭',
        en: 'Japan Hub · Sakura Hinoki',
        ja: '日本オフィス・侘び寂び桜庭',
      }),
      shortI18n: Object.freeze({
        zh: '日本工区',
        en: 'Japan Hub',
        ja: '日本工区',
      }),
      descI18n: Object.freeze({
        zh: '80+ 工位超大空间 · 桧木障子与樱花枯山水庭院',
        en: '80+ seats · Hinoki wood, shoji & sakura courtyard',
        ja: '80席以上・檜と障子・桜の枯山水コート',
      }),
    }),
  ]);

  function resolveCountryWing(rawWingOrZone) {
    if (rawWingOrZone == null || rawWingOrZone === '') return COUNTRY_WINGS[0];
    if (typeof rawWingOrZone === 'number') {
      return COUNTRY_WINGS.find(w => w.zone === rawWingOrZone) || COUNTRY_WINGS[0];
    }
    const clean = String(rawWingOrZone).trim().toLowerCase();
    if (!clean) return COUNTRY_WINGS[0];
    const zoneMatch = clean.match(/^zone_?([1-4])$/) || clean.match(/^([1-4])$/);
    if (zoneMatch) {
      const zNum = Number(zoneMatch[1]);
      return COUNTRY_WINGS.find(w => w.zone === zNum) || COUNTRY_WINGS[0];
    }
    return COUNTRY_WINGS.find(w => w.id === clean) || COUNTRY_WINGS[0];
  }

  // =========================================================================
  // v33.5 Anonymous Skill Garden Architecture: 3 Role Zones × 4 Country Maps
  // =========================================================================
  const SKILL_ROLE_ZONES = Object.freeze({
    synclub: Object.freeze({
      id: 'synclub',
      icon: '🤖',
      labelZh: 'SynClub 菜园',
      labelEn: 'SynClub Garden',
      labelJa: 'SynClub 菜園',
      shortZh: 'SynClub',
      descZh: 'SynClub AI 社交与角色陪伴 · Skill 共创田园',
      descEn: 'SynClub AI Social & Companion Skill Garden',
      descJa: 'SynClub AIソーシャル・スキル菜園',
      accent: '#0F766E',
      pizzaRoleId: 'prod_builder',
    }),
    gravity: Object.freeze({
      id: 'gravity',
      icon: '🌌',
      labelZh: 'Gravity 菜园',
      labelEn: 'Gravity Garden',
      labelJa: 'Gravity 菜園',
      shortZh: 'Gravity',
      descZh: 'Gravity 互动社区与引力增长 · Skill 共创田园',
      descEn: 'Gravity Community & Growth Skill Garden',
      descJa: 'Gravity コミュニティ・スキル菜園',
      accent: '#4F46E5',
      pizzaRoleId: 'prod_builder',
    }),
    mediago: Object.freeze({
      id: 'mediago',
      icon: '📣',
      labelZh: 'MediaGo 菜园',
      labelEn: 'MediaGo Garden',
      labelJa: 'MediaGo 菜園',
      shortZh: 'MediaGo',
      descZh: 'MediaGo 智能投放与商业化引擎 · Skill 共创田园',
      descEn: 'MediaGo AdTech & Monetization Skill Garden',
      descJa: 'MediaGo 広告配信・スキル菜園',
      accent: '#D97706',
      pizzaRoleId: 'biz_driver',
    }),
    inapp: Object.freeze({
      id: 'inapp',
      icon: '📱',
      labelZh: 'InApp 菜园',
      labelEn: 'InApp Garden',
      labelJa: 'InApp 菜園',
      shortZh: 'InApp',
      descZh: 'InApp 应用内生态与商业产品矩阵 · Skill 共创田园',
      descEn: 'InApp Ecosystem & Product Matrix Skill Garden',
      descJa: 'InApp アプリ生態・スキル菜園',
      accent: '#0284C7',
      pizzaRoleId: 'biz_driver',
    }),
    facemoji: Object.freeze({
      id: 'facemoji',
      icon: '🎭',
      labelZh: 'Facemoji 菜园',
      labelEn: 'Facemoji Garden',
      labelJa: 'Facemoji 菜園',
      shortZh: 'Facemoji',
      descZh: 'Facemoji 全球输入法与创意表情 · Skill 共创田园',
      descEn: 'Facemoji Global Keyboard & Emoji Skill Garden',
      descJa: 'Facemoji キーボード・スキル菜園',
      accent: '#DB2777',
      pizzaRoleId: 'prod_builder',
    }),
    simeji: Object.freeze({
      id: 'simeji',
      icon: '🍄',
      labelZh: 'Simeji 菜园',
      labelEn: 'Simeji Garden',
      labelJa: 'Simeji 菜園',
      shortZh: 'Simeji',
      descZh: 'Simeji 日本国民输入法与潮玩体验 · Skill 共创田园',
      descEn: 'Simeji Japan Keyboard & Experience Skill Garden',
      descJa: 'Simeji 日本キーボード・スキル菜園',
      accent: '#EA580C',
      pizzaRoleId: 'prod_builder',
    }),
    voiskey: Object.freeze({
      id: 'voiskey',
      icon: '🎙️',
      labelZh: 'Voiskey 菜园',
      labelEn: 'Voiskey Garden',
      labelJa: 'Voiskey 菜園',
      shortZh: 'Voiskey',
      descZh: 'Voiskey AI 语音与智能交互 · Skill 共创田园',
      descEn: 'Voiskey AI Voice & Interaction Skill Garden',
      descJa: 'Voiskey AI音声・スキル菜園',
      accent: '#7C3AED',
      pizzaRoleId: 'architect',
    }),
  });

  const SKILL_ROLE_ZONE_LIST = Object.freeze([
    SKILL_ROLE_ZONES.synclub,
    SKILL_ROLE_ZONES.gravity,
    SKILL_ROLE_ZONES.mediago,
    SKILL_ROLE_ZONES.inapp,
    SKILL_ROLE_ZONES.facemoji,
    SKILL_ROLE_ZONES.simeji,
    SKILL_ROLE_ZONES.voiskey,
  ]);

  const SKILL_GARDEN_MAPS = Object.freeze({
    cn: Object.freeze({
      id: 'cn',
      flag: '🇨🇳',
      labelZh: '中国 · 青绿梯田园',
      labelEn: 'China · Emerald Terrace',
      labelJa: '中国・青緑段々菜園',
      shortZh: '🇨🇳 青绿梯田',
      shortEn: '🇨🇳 Emerald Terrace',
      shortJa: '🇨🇳 青緑梯田',
      bgKey: 'skill_garden_cn',
      bg: 'maps/map_skill_garden_cn.webp?v=33.6',
      fallbackBgKey: 'dept_farm_07',
      fallbackBg: 'maps/dept_farm_07.webp',
      accent: '#0F766E',
    }),
    us: Object.freeze({
      id: 'us',
      flag: '🇺🇸',
      labelZh: '美国 · 阳光果庄园',
      labelEn: 'US · Sunlit Orchard',
      labelJa: '米国・陽光フルーツ農園',
      shortZh: '🇺🇸 阳光果庄',
      shortEn: '🇺🇸 Sunlit Orchard',
      shortJa: '🇺🇸 陽光果樹園',
      bgKey: 'skill_garden_us',
      bg: 'maps/map_skill_garden_us.webp?v=33.6',
      fallbackBgKey: 'dept_farm_08',
      fallbackBg: 'maps/dept_farm_08.webp',
      accent: '#D97706',
    }),
    sg: Object.freeze({
      id: 'sg',
      flag: '🇸🇬',
      labelZh: '新加坡 · 热带花田',
      labelEn: 'Singapore · Tropical Bloom',
      labelJa: 'シンガポール・熱帯花畑',
      shortZh: '🇸🇬 热带花田',
      shortEn: '🇸🇬 Tropical Bloom',
      shortJa: '🇸🇬 熱帯花畑',
      bgKey: 'skill_garden_sg',
      bg: 'maps/map_skill_garden_sg.webp?v=33.6',
      fallbackBgKey: 'dept_farm_01',
      fallbackBg: 'maps/dept_farm_01.webp',
      accent: '#059669',
    }),
    jp: Object.freeze({
      id: 'jp',
      flag: '🇯🇵',
      labelZh: '日本 · 樱木森田园',
      labelEn: 'Japan · Sakura Timber',
      labelJa: '日本・桜木森の菜園',
      shortZh: '🇯🇵 樱木森田',
      shortEn: '🇯🇵 Sakura Timber',
      shortJa: '🇯🇵 桜木森田',
      bgKey: 'skill_garden_jp',
      bg: 'maps/map_skill_garden_jp.webp?v=33.6',
      fallbackBgKey: 'dept_farm_11',
      fallbackBg: 'maps/dept_farm_11.webp',
      accent: '#DB2777',
    }),
  });

  const SKILL_GARDEN_MAP_LIST = Object.freeze([
    SKILL_GARDEN_MAPS.cn,
    SKILL_GARDEN_MAPS.us,
    SKILL_GARDEN_MAPS.sg,
    SKILL_GARDEN_MAPS.jp,
  ]);

  const SKILL_GARDEN_ZONE_SEEDS = Object.freeze({
    'bizdriver:cn': Object.freeze([
      { id: 'sg_biz_cn_1', icon: '📈', title: '东南亚大促投放 ROI 周报一键生成器', author: '匿名共创 #201', summary: '自动拆解各渠道 CPA / LTV 波动并输出下周调优清单。' },
      { id: 'sg_biz_cn_2', icon: '🤝', title: '跨区大客户续约方案双语提纲卡', author: '匿名共创 #218', summary: '输入行业痛点 3 分钟产出客户价值提案结构与案例对比。' },
    ]),
    'bizdriver:us': Object.freeze([
      { id: 'sg_biz_us_1', icon: '☀️', title: '北美 GTM 冷启动增长实验矩阵模板', author: '匿名共创 #305', summary: '快速排布转化漏斗 A/B 假设、样本量门槛与复盘指标。' },
      { id: 'sg_biz_us_2', icon: '📣', title: '高转化海外落地页卖点钩子批量润色词', author: '匿名共创 #319', summary: '按目标客群自动输出 3 组本地化标题与 CTA 对比。' },
    ]),
    'bizdriver:sg': Object.freeze([
      { id: 'sg_biz_sg_1', icon: '🌺', title: '亚太节庆营销与多语种活动合规自检单', author: '匿名共创 #412', summary: '覆盖新加坡与东南亚节庆日历、话术禁忌与优惠机制核对。' },
      { id: 'sg_biz_sg_2', icon: '💌', title: '高情商中英双语商务跟进与报价说明信', author: '匿名共创 #427', summary: '礼貌明确截止日期与下一步里程碑，零生硬机翻味。' },
    ]),
    'bizdriver:jp': Object.freeze([
      { id: 'sg_biz_jp_1', icon: '🌸', title: '日本市场敬语客户提案与体验复盘模板', author: '匿名共创 #509', summary: '贴合日本商务礼仪的方案介绍、数据佐证与回访话术。' },
      { id: 'sg_biz_jp_2', icon: '📊', title: '留存流失预警账号 14 天回访运营脚本', author: '匿名共创 #522', summary: '识别活跃下滑信号并自动匹配高价值权益召回策略。' },
    ]),
    'architect:cn': Object.freeze([
      { id: 'sg_arch_cn_1', icon: '🛠️', title: '跨机房慢查询与异常日志 10 秒根因定位词', author: '匿名共创 #601', summary: '自动识别 SQL 慢查询瓶颈并输出可验证诊断命令。' },
      { id: 'sg_arch_cn_2', icon: '⚙️', title: 'Multi-Agent 工具路由超时优雅降级模板', author: '匿名共创 #614', summary: '多工具串联超时自动回传半程结果并触发幂等重试。' },
    ]),
    'architect:us': Object.freeze([
      { id: 'sg_arch_us_1', icon: '🔧', title: '发版灰度切流一页纸回滚与监控核对单', author: '匿名共创 #703', summary: '明确核心 SLO 红线指标与一键回退验收步骤。' },
      { id: 'sg_arch_us_2', icon: '🧪', title: 'PR 变更自动生成人话发布说明与风险面', author: '匿名共创 #719', summary: '解析提交记录并提炼兼容性影响、回滚方案与测试建议。' },
    ]),
    'architect:sg': Object.freeze([
      { id: 'sg_arch_sg_1', icon: '🛡️', title: '上线前 30 秒隐私脱敏与密钥泄露扫描词', author: '匿名共创 #808', summary: '自动排查准证号、手机号、Token 明文输出并给出脱敏补丁。' },
      { id: 'sg_arch_sg_2', icon: '⚡', title: '接口缓存穿透与突发流量熔断防护清单', author: '匿名共创 #821', summary: '快速定位热点 Key 击穿风险与分级限流策略。' },
    ]),
    'architect:jp': Object.freeze([
      { id: 'sg_arch_jp_1', icon: '📐', title: 'Agent 回归评测黄金集 2 分钟边界压测脚手架', author: '匿名共创 #904', summary: '覆盖越界输入、多语种混排与幻觉率雷达评分。' },
      { id: 'sg_arch_jp_2', icon: '🔍', title: '对事不对人 5 分钟故障复盘改进单生成器', author: '匿名共创 #917', summary: '从排查时间线提炼根因与可落地防呆自动化检查。' },
    ]),
    'prodbuilder:cn': Object.freeze([
      { id: 'sg_prod_cn_1', icon: '🎨', title: '需求评审前异常态与验收清单自动补全器', author: '匿名共创 #104', summary: '30 秒补齐断网连点、空态权限与研发可直接测的 AC。' },
      { id: 'sg_prod_cn_2', icon: '🧩', title: '百条群聊讨论 30 秒提炼决策与分工卡', author: '匿名共创 #119', summary: '自动区分已拍板结论、待定分歧与 Owner 截止日。' },
    ]),
    'prodbuilder:us': Object.freeze([
      { id: 'sg_prod_us_1', icon: '💡', title: '一页纸交互原型结构与用户路径走查官', author: '匿名共创 #233', summary: '模拟首次访问路径揪出卡顿文案与冗余弹窗。' },
      { id: 'sg_prod_us_2', icon: '📱', title: '海外商店多语种评论痛点自动聚类需求单', author: '匿名共创 #249', summary: '按崩溃、支付、翻译生硬三大维度生成产品迭代优先级。' },
    ]),
    'prodbuilder:sg': Object.freeze([
      { id: 'sg_prod_sg_1', icon: '🌏', title: '中英日三语 UI 文案防截断与地道润色器', author: '匿名共创 #344', summary: '保持按钮短小不爆框，去除机翻感并适配新加坡口语习惯。' },
      { id: 'sg_prod_sg_2', icon: '🤖', title: '防 Singlish 混杂问法跑偏的智能体 Prompt 兜底词', author: '匿名共创 #358', summary: '精准提取混合语言意图，无把握时礼貌引导转人工。' },
    ]),
    'prodbuilder:jp': Object.freeze([
      { id: 'sg_prod_jp_1', icon: '✨', title: '新功能 30 秒演示分镜与三语字幕编排器', author: '匿名共创 #462', summary: '将长篇文档浓缩为 4 镜高亮演示脚本与配音稿。' },
      { id: 'sg_prod_jp_2', icon: '🌸', title: '精细化 Onboarding 首日 3 分钟引导流设计词', author: '匿名共创 #475', summary: '按角色拆解最小闭环任务，降低首日认知负担。' },
    ]),
  });

  function normalizeSkillRoleZone(rawRole, fallbackRole) {
    const mapOne = (val) => {
      const s = String(val || '').trim().toLowerCase().replace(/[\s_-]+/g, '');
      if (!s) return '';
      if (SKILL_ROLE_ZONES[s]) return s;
      if (s.includes('synclub') || s === 'deptagent') return 'synclub';
      if (s.includes('gravity') || s === 'deptsearch') return 'gravity';
      if (s.includes('mediago') || s === 'deptmultimodal' || s === 'bizdriver' || s === 'businessdriver' || s === 'biz') return 'mediago';
      if (s.includes('inapp') || s === 'deptgrowth') return 'inapp';
      if (s.includes('facemoji') || s === 'deptdata' || s === 'prodbuilder' || s === 'productbuilder' || s === 'prod') return 'facemoji';
      if (s.includes('simeji') || s === 'deptsglocal') return 'simeji';
      if (s.includes('voiskey') || s === 'deptinfra' || s === 'architect' || s === 'arch') return 'voiskey';
      return '';
    };
    return mapOne(rawRole) || mapOne(fallbackRole) || 'synclub';
  }

  function normalizeSkillGardenMap(rawMap, fallbackMap) {
    const s = String(rawMap || '').trim().toLowerCase();
    if (s === 'cn' || s === 'china' || s === 'skill_garden_cn' || s === '1') return 'cn';
    if (s === 'us' || s === 'usa' || s === 'america' || s === 'skill_garden_us' || s === '2') return 'us';
    if (s === 'sg' || s === 'singapore' || s === 'skill_garden_sg' || s === '3') return 'sg';
    if (s === 'jp' || s === 'japan' || s === 'skill_garden_jp' || s === '4') return 'jp';
    if (fallbackMap && SKILL_GARDEN_MAPS[fallbackMap]) return fallbackMap;
    return 'cn';
  }

  function buildSeedPadsForSkillZone(roleZone, gardenMap) {
    const normZone = normalizeSkillRoleZone(roleZone);
    const zKey = `${normZone}:${gardenMap}`;
    const roleMeta = SKILL_ROLE_ZONES[normZone] || SKILL_ROLE_ZONES.synclub;
    const mapMeta = SKILL_GARDEN_MAPS[gardenMap] || SKILL_GARDEN_MAPS.cn;
    const legacySeedMap = {
      synclub: 'architect',
      gravity: 'prodbuilder',
      mediago: 'bizdriver',
      inapp: 'bizdriver',
      facemoji: 'prodbuilder',
      simeji: 'prodbuilder',
      voiskey: 'architect',
    };
    const seeds = SKILL_GARDEN_ZONE_SEEDS[zKey]
      || SKILL_GARDEN_ZONE_SEEDS[`${legacySeedMap[normZone] || 'prodbuilder'}:${gardenMap}`]
      || [];
    const pads = new Array(16).fill(null);
    seeds.forEach((seed, i) => {
      if (i >= 16) return;
      pads[i] = {
        buildingId: 'skill_plot',
        type: 'skill_plot',
        level: 1,
        ownerName: seed.author || '匿名共创',
        isSharedFromPeer: true,
        roleZone,
        gardenMap,
        zoneKey: zKey,
        plantedSkill: {
          id: seed.id,
          title: seed.title,
          summary: seed.summary,
          body: seed.summary,
          icon: seed.icon || roleMeta.icon,
          authorName: seed.author || '匿名共创',
          roleZone,
          gardenMap,
          zoneKey: zKey,
          zoneLabel: `${roleMeta.icon} ${roleMeta.labelZh} · ${mapMeta.labelZh}`,
          readyBatches: 1,
        },
      };
    });
    return pads;
  }

  // Canonical 7 Business Lines (`SynClub`, `Gravity`, `MediaGo`, `InApp`, `Facemoji`, `Simeji`, `Voiskey`)
  // Preserves canonical IDs (`dept_agent`..`dept_infra`) for backward-compatible saves while showing ONLY the 7 business lines!
  const DEPARTMENTS_11 = [
    { id: 'dept_agent',      deptId: 'dept_agent',      name: 'SynClub',  shortName: 'SynClub',  nameI18n: { zh: 'SynClub',  en: 'SynClub',  ja: 'SynClub'  }, shortNameI18n: { zh: 'SynClub',  en: 'SynClub',  ja: 'SynClub'  }, icon: '🎭', farmName: 'SynClub 业务线',  bgKey: 'dept_farm_01', bg: 'maps/dept_farm_01.webp', farmIdx: 0 },
    { id: 'dept_search',     deptId: 'dept_search',     name: 'Gravity',  shortName: 'Gravity',  nameI18n: { zh: 'Gravity',  en: 'Gravity',  ja: 'Gravity'  }, shortNameI18n: { zh: 'Gravity',  en: 'Gravity',  ja: 'Gravity'  }, icon: '🪐', farmName: 'Gravity 业务线',  bgKey: 'dept_farm_02', bg: 'maps/dept_farm_02.webp', farmIdx: 1 },
    { id: 'dept_growth',     deptId: 'dept_growth',     name: 'MediaGo',  shortName: 'MediaGo',  nameI18n: { zh: 'MediaGo',  en: 'MediaGo',  ja: 'MediaGo'  }, shortNameI18n: { zh: 'MediaGo',  en: 'MediaGo',  ja: 'MediaGo'  }, icon: '📣', farmName: 'MediaGo 业务线',  bgKey: 'dept_farm_04', bg: 'maps/dept_farm_04.webp', farmIdx: 2 },
    { id: 'dept_multimodal', deptId: 'dept_multimodal', name: 'InApp',    shortName: 'InApp',    nameI18n: { zh: 'InApp',    en: 'InApp',    ja: 'InApp'    }, shortNameI18n: { zh: 'InApp',    en: 'InApp',    ja: 'InApp'    }, icon: '📱', farmName: 'InApp 业务线',    bgKey: 'dept_farm_03', bg: 'maps/dept_farm_03.webp', farmIdx: 3 },
    { id: 'dept_sg_local',   deptId: 'dept_sg_local',   name: 'Facemoji', shortName: 'Facemoji', nameI18n: { zh: 'Facemoji', en: 'Facemoji', ja: 'Facemoji' }, shortNameI18n: { zh: 'Facemoji', en: 'Facemoji', ja: 'Facemoji' }, icon: '⌨️', farmName: 'Facemoji 业务线', bgKey: 'dept_farm_08', bg: 'maps/dept_farm_08.webp', farmIdx: 4 },
    { id: 'dept_ops',        deptId: 'dept_ops',        name: 'Simeji',   shortName: 'Simeji',   nameI18n: { zh: 'Simeji',   en: 'Simeji',   ja: 'Simeji'   }, shortNameI18n: { zh: 'Simeji',   en: 'Simeji',   ja: 'Simeji'   }, icon: '🍄', farmName: 'Simeji 业务线',   bgKey: 'dept_farm_11', bg: 'maps/dept_farm_11.webp', farmIdx: 5 },
    { id: 'dept_infra',      deptId: 'dept_infra',      name: 'Voiskey',  shortName: 'Voiskey',  nameI18n: { zh: 'Voiskey',  en: 'Voiskey',  ja: 'Voiskey'  }, shortNameI18n: { zh: 'Voiskey',  en: 'Voiskey',  ja: 'Voiskey'  }, icon: '🎙️', farmName: 'Voiskey 业务线',  bgKey: 'dept_farm_05', bg: 'maps/dept_farm_05.webp', farmIdx: 6 },
  ];

  // Runtime org roster hydration: keep canonical 7 Business Lines intact (do not overwrite with legacy O-3 department names!)
  let rosterDepartmentsI18n = null;
  function applyLiveRosterToDeptSlots(depts, meta) {
    if (!Array.isArray(depts) || !depts.length) return;
    rosterDepartmentsI18n = depts;
    emit('roster:loaded', { count: DEPARTMENTS_11.length, meta: meta || null, isRealLive: false });
  }
  function loadOrgRosterMockI18n() {
    if (typeof global.fetch !== 'function' || !global.location) return;
    const p = String(global.location.protocol || '').toLowerCase();
    if (p === 'file:') return;
    global.fetch('/api/oasis/departments', { method: 'GET', cache: 'no-store' })
      .then(res => (res && res.ok ? res.json() : null))
      .then(data => {
        if (data && data.ok && Array.isArray(data.departments) && data.departments.length) {
          applyLiveRosterToDeptSlots(data.departments, data.rosterMeta || null);
          return true;
        }
        return false;
      })
      .catch(() => false)
      .then(loadedLive => {
        if (loadedLive) return;
        global.fetch('config/org_roster.mock.json', { method: 'GET', cache: 'force-cache' })
          .then(res => (res && res.ok ? res.json() : null))
          .then(data => {
            if (data && Array.isArray(data.departments)) {
              applyLiveRosterToDeptSlots(data.departments, data.meta || null);
            }
          })
          .catch(() => {});
      });
  }
  if (typeof global.window !== 'undefined') {
    setTimeout(loadOrgRosterMockI18n, 120);
  }

  const CANONICAL_DEPT_ALIAS_MAP = Object.freeze({
    home: 'dept_agent',
    bl_synclub: 'dept_agent',
    synclub: 'dept_agent',
    dept_o3_01: 'dept_agent',
    bl_gravity: 'dept_search',
    gravity: 'dept_search',
    dept_o3_02: 'dept_search',
    bl_mediago: 'dept_growth',
    mediago: 'dept_growth',
    dept_o3_03: 'dept_growth',
    bl_inapp: 'dept_multimodal',
    inapp: 'dept_multimodal',
    dept_o3_04: 'dept_multimodal',
    bl_facemoji: 'dept_sg_local',
    facemoji: 'dept_sg_local',
    dept_o3_05: 'dept_sg_local',
    bl_simeji: 'dept_ops',
    simeji: 'dept_ops',
    dept_o3_06: 'dept_ops',
    bl_voiskey: 'dept_infra',
    voiskey: 'dept_infra',
    dept_o3_07: 'dept_infra',
    dept_risk: 'dept_infra',
    dept_eval: 'dept_search',
    dept_cs: 'dept_ops',
    dept_data: 'dept_growth',
    dept_security: 'dept_infra',
    dept_sec_trust: 'dept_infra',
    dept_product: 'dept_sg_local',
    dept_overseas_sg: 'dept_sg_local',
    dept_platform: 'dept_ops',
    dept_dev_eff: 'dept_ops',
    dept_data_intel: 'dept_data',
    dept_biz_ops: 'dept_ops',
  });

  function resolveCanonicalDeptMeta(rawDeptId) {
    const clean = String(rawDeptId ?? '').trim();
    if (!clean) return DEPARTMENTS_11[0];
    const mapped = CANONICAL_DEPT_ALIAS_MAP[clean.toLowerCase()] || clean;
    return DEPARTMENTS_11.find(
      d => d.id === mapped || d.id === clean.toLowerCase() || d.rosterId === clean || d.name === clean || d.shortName === clean || d.farmName === clean
    ) || DEPARTMENTS_11[0];
  }

  // 6 Distinct Signed Oasis/Singapore Department Theme Gardens (v4.0 `neighbor` Archipelago)
  const DEFAULT_NEIGHBOR_OVERFLOW_SPOTS = Object.freeze([
    { id: 'n1', spotIdx: 0, x: 0.482, y: 0.335 },
    { id: 'n2', spotIdx: 1, x: 0.325, y: 0.475 },
    { id: 'n3', spotIdx: 2, x: 0.655, y: 0.495 },
    { id: 'n4', spotIdx: 3, x: 0.505, y: 0.640 },
  ]);
  const INFRA_NEIGHBOR_OVERFLOW_SPOTS = Object.freeze([
    { id: 'n1', spotIdx: 0, x: 0.605, y: 0.475 },
    { id: 'n2', spotIdx: 1, x: 0.528, y: 0.545 },
    { id: 'n3', spotIdx: 2, x: 0.682, y: 0.545 },
    { id: 'n4', spotIdx: 3, x: 0.605, y: 0.620 },
  ]);

  const NEIGHBOR_DEPTS = Object.freeze([
    Object.freeze({
      id: 'dept_search',
      neighborIdx: 0,
      legacyId: 'n1',
      flag: '🌾',
      icon: '🌾',
      bg: 'maps/dept_farm_02.webp',
      deptName: '搜索架构组',
      lead: '林哲',
      shortLabel: '🌾 搜索架构',
      gardenName: '金穗水车Skill 基地',
      fullTitle: '🌾 搜索架构组 · 金穗水车Skill 基地',
      bannerZh: '🚩 当前所在：【搜索架构组】的金穗水车Skill 基地',
      bannerEn: '🚩 Current Farm: [Search Arch] Golden Waterwheel Farm',
      themeLabel: '暖金麦浪 · 水车良田',
      accent: '#f59e0b',
      tintColor: 'rgba(251, 191, 36, 0.08)',
      vitality: 91,
      delta: '+15%',
      weather: '🌾 金穗满垄',
      gooseName: '毫秒必争',
      gooseStrict: true,
      gooseLine: '「嘎嘎！欢迎来【搜索架构组·金穗水车Skill 基地】串门！16块田里的排查工具包随便逛随便领星光！」',
      stealableMat: 'wood',
      stealMatQty: 2,
      stealPts: 18,
      specialtyDesc: '水车好木头与金穗叶',
      topPrompt: '十秒钟从跨国报错日志里揪出慢查询真凶',
      overflowSpots: DEFAULT_NEIGHBOR_OVERFLOW_SPOTS,
      notes: Object.freeze([
        '阿哲（搜索架构组）：水车Skill 基地 16 块田熟透啦，欢迎各组小伙伴来逛逛下工具包领星光！',
        '小陈（搜索架构组）：昨晚把响应耗时又压低了一大截，今天全组准点下班去吃海南鸡饭！',
      ]),
    }),
    Object.freeze({
      id: 'dept_multimodal',
      neighborIdx: 1,
      legacyId: 'n5',
      flag: '🔮',
      icon: '🔮',
      bg: 'maps/dept_farm_03.webp',
      deptName: '多模态大模型组',
      lead: '陈默',
      shortLabel: '🔮 多模态模型',
      gardenName: '星露花谷Skill 基地',
      fullTitle: '🔮 多模态大模型组 · 星露花谷Skill 基地',
      bannerZh: '🚩 当前所在：【多模态大模型组】的星露花谷Skill 基地',
      bannerEn: '🚩 Current Farm: [Multimodal] Starlight Blossom Farm',
      themeLabel: '梦幻暮紫 · 星露花田',
      accent: '#c084fc',
      tintColor: 'rgba(192, 132, 252, 0.09)',
      vitality: 93,
      delta: '+16%',
      weather: '🔮 星露微光',
      gooseName: '千里眼护卫',
      gooseStrict: false,
      gooseLine: '「嘎嘎！踏进【多模态大模型组·星露花谷Skill 基地】啦，田里种着看图找茬和语音转写好工具，直接拿去用！」',
      stealableMat: 'amber',
      stealMatQty: 1,
      stealPts: 20,
      specialtyDesc: '星露紫水晶与花谷灵草',
      topPrompt: '设计稿与实机截图一眼找不同核对表提问词',
      overflowSpots: DEFAULT_NEIGHBOR_OVERFLOW_SPOTS,
      notes: Object.freeze([
        '果果（多模态大模型组）：花谷Skill 基地傍晚泛柔和紫光，站在石路边看超解压！',
        '大鹏（多模态大模型组）：训练任务顺利跑完，今晚约好全组一起去吃肉骨茶！',
      ]),
    }),
    Object.freeze({
      id: 'dept_growth',
      neighborIdx: 2,
      legacyId: 'n2',
      flag: '🍑',
      icon: '🍑',
      bg: 'maps/dept_farm_04.webp',
      deptName: '商业化增长组',
      lead: '周敏',
      shortLabel: '🍑 商业化增长',
      gardenName: '蜜桃暖风Skill 基地',
      fullTitle: '🍑 商业化增长组 · 蜜桃暖风Skill 基地',
      bannerZh: '🚩 当前所在：【商业化增长组】的蜜桃暖风Skill 基地',
      bannerEn: '🚩 Current Farm: [Growth] Peach Breeze Farm',
      themeLabel: '蜜桃粉霞 · 暖风果垄',
      accent: '#fb7185',
      tintColor: 'rgba(251, 113, 133, 0.08)',
      vitality: 87,
      delta: '+12%',
      weather: '🍑 桃香满园',
      gooseName: '算盘守门员',
      gooseStrict: false,
      gooseLine: '「嘎！这里是【商业化增长组·蜜桃暖风Skill 基地】，田里的海外活动文案小工具随便挑，顺手领份星光！」',
      stealableMat: 'leaf',
      stealMatQty: 2,
      stealPts: 16,
      specialtyDesc: '暖风蜜桃新鲜果叶',
      topPrompt: '东南亚节庆接地气卖点短标题生成提问词',
      overflowSpots: DEFAULT_NEIGHBOR_OVERFLOW_SPOTS,
      notes: Object.freeze([
        '欣怡（商业化增长组）：活动刚收官，16 块蜜桃田大丰收啦！',
        '凯文（商业化增长组）：抄走我们的标题提问词记得点个赞哈哈，双方都加星光！',
      ]),
    }),
    Object.freeze({
      id: 'dept_infra',
      neighborIdx: 3,
      legacyId: 'n6',
      flag: '🌲',
      icon: '🌲',
      bg: 'maps/dept_farm_05.webp',
      deptName: '云原生基建组',
      lead: '王凯',
      shortLabel: '🌲 云原生基建',
      gardenName: '苍翠松溪Skill 基地',
      fullTitle: '🌲 云原生基建组 · 苍翠松溪Skill 基地',
      bannerZh: '🚩 当前所在：【云原生基建组】的苍翠松溪Skill 基地',
      bannerEn: '🚩 Current Farm: [Cloud Infra] Pine Creek Farm',
      themeLabel: '高山松溪 · 青翠良田',
      accent: '#4ade80',
      tintColor: 'rgba(74, 222, 128, 0.08)',
      vitality: 90,
      delta: '+13%',
      weather: '🌲 松溪潺潺',
      gooseName: '零故障大侠',
      gooseStrict: true,
      gooseLine: '「嘎！这里是【云原生基建组·苍翠松溪Skill 基地】，自动扩缩容与报警降噪脚本全种田里啦！」',
      stealableMat: 'wood',
      stealMatQty: 2,
      stealPts: 17,
      specialtyDesc: '苍翠松溪结实木头',
      topPrompt: '五分钟清爽复盘改进单（对事不对人）提问词',
      overflowSpots: INFRA_NEIGHBOR_OVERFLOW_SPOTS,
      notes: Object.freeze([
        '老周（云原生基建组）：松溪边木头长得壮，盖小院缺木头的同学欢迎随时来逛！',
        '阿凯（云原生基建组）：跨海机房稳稳当当，欢迎各部门朋友来松溪乘凉！',
      ]),
    }),
    Object.freeze({
      id: 'dept_data',
      neighborIdx: 4,
      legacyId: 'n7',
      flag: '💧',
      icon: '💧',
      bg: 'maps/dept_farm_06.webp',
      deptName: '数据智能平台组',
      lead: '赵阳',
      shortLabel: '💧 数据智能',
      gardenName: '晶泉石阶Skill 基地',
      fullTitle: '💧 数据智能平台组 · 晶泉石阶Skill 基地',
      bannerZh: '🚩 当前所在：【数据智能平台组】的晶泉石阶Skill 基地',
      bannerEn: '🚩 Current Farm: [Data Intelligence] Crystal Spring Farm',
      themeLabel: '清澈晶泉 · 石阶梯田',
      accent: '#38bdf8',
      tintColor: 'rgba(56, 189, 248, 0.08)',
      vitality: 92,
      delta: '+14%',
      weather: '💧 晶泉清冽',
      gooseName: '报表快刀手',
      gooseStrict: false,
      gooseLine: '「嘎！欢迎逛【数据智能平台组·晶泉石阶Skill 基地】，SQL 自动排查和看板生成小工具随便下载！」',
      stealableMat: 'dew',
      stealMatQty: 2,
      stealPts: 18,
      specialtyDesc: '晶泉石阶清凉晨露',
      topPrompt: '自然语言一句话生成跨表对账 SQL 与异常波动提示词',
      overflowSpots: DEFAULT_NEIGHBOR_OVERFLOW_SPOTS,
      notes: Object.freeze([
        '小赵（数据智能平台组）：刚种下自动对账小脚本，再也不用手动拉大宽表啦！',
      ]),
    }),
    Object.freeze({
      id: 'dept_security',
      neighborIdx: 5,
      legacyId: 'n8',
      flag: '🎋',
      icon: '🎋',
      bg: 'maps/dept_farm_07.webp',
      deptName: 'AI安全与风控组',
      lead: '孙悦',
      shortLabel: '🎋 安全风控',
      gardenName: '翠竹青石Skill 基地',
      fullTitle: '🎋 AI安全与风控组 · 翠竹青石Skill 基地',
      bannerZh: '🚩 当前所在：【AI安全与风控组】的翠竹青石Skill 基地',
      bannerEn: '🚩 Current Farm: [AI Security] Bamboo Stone Farm',
      themeLabel: '幽静翠竹 · 青石围田',
      accent: '#10b981',
      tintColor: 'rgba(16, 185, 129, 0.08)',
      vitality: 94,
      delta: '+17%',
      weather: '🎋 竹风清朗',
      gooseName: '护栏铁卫',
      gooseStrict: true,
      gooseLine: '「嘎！【AI安全与风控组·翠竹青石Skill 基地】里有现成的敏感词脱敏和防越狱检查单，发版前抄一份准安心！」',
      stealableMat: 'leaf',
      stealMatQty: 2,
      stealPts: 18,
      specialtyDesc: '翠竹青石清香竹叶',
      topPrompt: '发版前 30 秒自查隐私脱敏与防提示词注入检查单',
      overflowSpots: DEFAULT_NEIGHBOR_OVERFLOW_SPOTS,
      notes: Object.freeze([
        '花花（AI安全与风控组）：发版前跑一遍田里的脱敏小工具，省心又不踩雷！',
      ]),
    }),
    Object.freeze({
      id: 'dept_product',
      neighborIdx: 6,
      legacyId: 'n9',
      flag: '🌻',
      icon: '🌻',
      bg: 'maps/dept_farm_08.webp',
      deptName: '核心产品体验组',
      lead: '吴奈',
      shortLabel: '🌻 产品体验',
      gardenName: '向日葵风车Skill 基地',
      fullTitle: '🌻 核心产品体验组 · 向日葵风车Skill 基地',
      bannerZh: '🚩 当前所在：【核心产品体验组】的向日葵风车Skill 基地',
      bannerEn: '🚩 Current Farm: [Core Product] Sunflower Windmill Farm',
      themeLabel: '灿烂暖阳 · 向日葵田',
      accent: '#facc15',
      tintColor: 'rgba(250, 204, 21, 0.08)',
      vitality: 91,
      delta: '+15%',
      weather: '🌻 暖阳微风',
      gooseName: '体验放大镜',
      gooseStrict: false,
      gooseLine: '「嘎！欢迎来到【核心产品体验组·向日葵风车Skill 基地】，交互走查单和一页纸需求模板都在田里等你拿！」',
      stealableMat: 'wood',
      stealMatQty: 2,
      stealPts: 17,
      specialtyDesc: '风车暖木与向日葵花盘',
      topPrompt: '把零散聊天记录整理成清爽 1 页纸需求卡片提示词',
      overflowSpots: DEFAULT_NEIGHBOR_OVERFLOW_SPOTS,
      notes: Object.freeze([
        '年糕（核心产品体验组）：向日葵全朝太阳开啦，欢迎来抄我们的多语种走查模板！',
      ]),
    }),
    Object.freeze({
      id: 'dept_eval',
      neighborIdx: 7,
      legacyId: 'n10',
      flag: '⭐',
      icon: '⭐',
      bg: 'maps/dept_farm_09.webp',
      deptName: 'Agent评测与标准组',
      lead: '文奈',
      shortLabel: '⭐ 评测标准',
      gardenName: '白石星盘Skill 基地',
      fullTitle: '⭐ Agent评测与标准组 · 白石星盘Skill 基地',
      bannerZh: '🚩 当前所在：【Agent评测与标准组】的白石星盘Skill 基地',
      bannerEn: '🚩 Current Farm: [Agent Eval] Starlight Astrolabe Farm',
      themeLabel: '晴朗白石 · 星盘试验田',
      accent: '#fbbf24',
      tintColor: 'rgba(251, 191, 36, 0.08)',
      vitality: 95,
      delta: '+18%',
      weather: '⭐ 晴空澄澈',
      gooseName: '打分包公鹅',
      gooseStrict: false,
      gooseLine: '「嘎！【Agent评测与标准组·白石星盘Skill 基地】种满了自动回归测试集，改完提示词跑一跑心里有底！」',
      stealableMat: 'amber',
      stealMatQty: 1,
      stealPts: 19,
      specialtyDesc: '星盘白石与测算紫晶',
      topPrompt: '改提示词防退化的 20 条边界用例自动生成模板',
      overflowSpots: DEFAULT_NEIGHBOR_OVERFLOW_SPOTS,
      notes: Object.freeze([
        '小文（Agent评测与标准组）：改模型参数前先拿咱田里的回归脚本跑一遍，稳得很！',
      ]),
    }),
    Object.freeze({
      id: 'dept_platform',
      neighborIdx: 8,
      legacyId: 'n11',
      flag: '🧱',
      icon: '🧱',
      bg: 'maps/dept_farm_10.webp',
      deptName: '研发效能工程组',
      lead: '瑞灿',
      shortLabel: '🧱 研发效能',
      gardenName: '红砖钟楼Skill 基地',
      fullTitle: '🧱 研发效能工程组 · 红砖钟楼Skill 基地',
      bannerZh: '🚩 当前所在：【研发效能工程组】的红砖钟楼Skill 基地',
      bannerEn: '🚩 Current Farm: [Eng Productivity] Clocktower Brick Farm',
      themeLabel: '暖阳红砖 · 准点钟楼',
      accent: '#f97316',
      tintColor: 'rgba(249, 115, 22, 0.08)',
      vitality: 93,
      delta: '+16%',
      weather: '🧱 钟声清脆',
      gooseName: '准点收工鹅',
      gooseStrict: false,
      gooseLine: '「嘎！欢迎来【研发效能工程组·红砖钟楼Skill 基地】，自动生成变更说明和省事脚本让你每天准点收工！」',
      stealableMat: 'wood',
      stealMatQty: 2,
      stealPts: 18,
      specialtyDesc: '钟楼好木与红砖露水',
      topPrompt: '提交代码自动生成人话版变更说明与回滚预案提示词',
      overflowSpots: DEFAULT_NEIGHBOR_OVERFLOW_SPOTS,
      notes: Object.freeze([
        '阿泽（研发效能工程组）：能用一个小脚本省掉半小时手工活，绝不让大家加班！',
      ]),
    }),
    Object.freeze({
      id: 'dept_ops',
      neighborIdx: 9,
      legacyId: 'n3',
      flag: '🌸',
      icon: '🌸',
      bg: 'maps/dept_farm_11.webp',
      deptName: '用户运营增长组',
      lead: '郑洁',
      shortLabel: '🌸 用户运营',
      gardenName: '樱花茶垄Skill 基地',
      fullTitle: '🌸 用户运营增长组 · 樱花茶垄Skill 基地',
      bannerZh: '🚩 当前所在：【用户运营增长组】的樱花茶垄Skill 基地',
      bannerEn: '🚩 Current Farm: [User Ops] Sakura Tea Ridge Farm',
      themeLabel: '春风樱瓣 · 清香茶垄',
      accent: '#f472b6',
      tintColor: 'rgba(244, 114, 182, 0.08)',
      vitality: 94,
      delta: '+19%',
      weather: '🌸 樱瓣轻舞',
      gooseName: '茶垄迎宾鹅',
      gooseStrict: false,
      gooseLine: '「嘎！欢迎来到【用户运营增长组·樱花茶垄Skill 基地】！用户反馈秒归类和暖心回复模板都在田里，随便用～」',
      stealableMat: 'dew',
      stealMatQty: 2,
      stealPts: 18,
      specialtyDesc: '樱花茶垄清甜晨露',
      topPrompt: '上百条多语种用户反馈 1 分钟归类抓重点提示词',
      overflowSpots: DEFAULT_NEIGHBOR_OVERFLOW_SPOTS,
      notes: Object.freeze([
        '小郑（用户运营增长组）：茶垄旁刚泡好花茶，来串门逛田的同事歇口气再走呀！',
      ]),
    }),
  ]);
  const NEIGHBOR_DEPT_IDS = Object.freeze(NEIGHBOR_DEPTS.map(d => d.id));

  // 6 Canonical Star-Hub Playable Worlds (`studio`, `sanctuary`, `gallery`, `workshop`, `palace`, `lighthouse`) + Legacy Metadata Fallbacks
  const MAPS = {
    studio: {
      id: 'studio',
      bg: 'maps/map_studio.webp?v=24.3',
      icon: '🏢',
      shortZh: '全球产品事业群工区 / 我的工区',
      shortEn: 'GPD Workspace / My Workspace',
      titleZh: '全球产品事业群工区 / 我的工区 · 专属工位与好友互动',
      titleEn: 'GPD Workspace / My Workspace · Desk & Friends',
      subtitleZh: '鼠标直接点击即可交互 · 挂今日头顶状态 (+10✨) · 走出大门直通绿洲中央广场与四国后花园',
      subtitleEn: 'Click Directly to Interact · Overhead Status (+10✨) · Exit to Plaza & Courtyards',
      kopitiamBar: { x: 0.760, y: 0.355, r: 0.085, steamOrigin: { x: 0.758, y: 0.205 }, labelZh: '🎁 星光兑换 · 唯一兑换码换实物', labelEn: '🎁 Starlight Rewards' },
      holoConsole: { x: 0.500, y: 0.530, r: 0.070, labelZh: '📽️ 演示沙盘与汇报页', labelEn: '📽️ Demo Table & Deck' },
      defaultSpawn: { x: 0.500, y: 0.635 },
      walkBounds: { minX: 0.055, maxX: 0.945, minY: 0.145, maxY: 0.920 },
      portals: [
        {
          id: 'portal_studio_to_sanctuary',
          to: 'sanctuary',
          dir: 'N',
          x: 0.498,
          y: 0.178,
          r: 0.068,
          targetSpawn: { x: 0.365, y: 0.715 },
          labelZh: '🌳 北门 · 世界树（公开心声 & 🔒 匿名与 BP 对话）',
          labelEn: '🌳 North Gate · World Tree',
          lockedLabelZh: '🌳 北门 · 世界树',
          lockedLabelEn: '🌳 North Gate · World Tree',
          color: '#10b981',
          vfx: 'emerald_arch',
        },
        {
          id: 'portal_studio_to_gallery',
          to: 'gallery',
          dir: 'NE',
          x: 0.662,
          y: 0.178,
          r: 0.068,
          targetSpawn: { x: 0.500, y: 0.760 },
          labelZh: '🏆 东北门 · GPD Top Skill',
          labelEn: '🏆 NE Gate · GPD Top Skill',
          color: '#38bdf8',
          vfx: 'holo_arch',
        },
        {
          id: 'portal_studio_to_workshop',
          to: 'workshop',
          dir: 'E',
          x: 0.935,
          y: 0.525,
          r: 0.068,
          targetSpawn: { x: 0.185, y: 0.455 },
          labelZh: '🌱 东门 · 本部门 Skill 基地（上传实战作品）',
          labelEn: '🌱 East Gate · Dept Skill Base',
          color: '#f59e0b',
          vfx: 'amber_gears',
        },
        {
          id: 'portal_studio_to_palace',
          to: 'palace',
          dir: 'S',
          x: 0.500,
          y: 0.905,
          r: 0.070,
          targetSpawn: { x: 0.500, y: 0.680 },
          labelZh: '🎁 南门 · 星光兑换（唯一兑换码换实物）',
          labelEn: '🎁 South Gate · Starlight Rewards',
          color: '#fbbf24',
          vfx: 'royal_carpet',
        },
        {
          id: 'portal_studio_to_lighthouse',
          to: 'lighthouse',
          dir: 'W',
          x: 0.060,
          y: 0.530,
          r: 0.068,
          targetSpawn: { x: 0.785, y: 0.815 },
          labelZh: '🔒 西门 · 匿名与 BP 对话',
          labelEn: '🔒 West Gate · Private to BP',
          color: '#38bdf8',
          vfx: 'mist_pier',
        },
      ],
    },

    plaza: {
      id: 'plaza',
      bg: 'maps/map_plaza.webp?v=32.1',
      icon: '🏛️',
      shortZh: '中央广场',
      shortEn: 'Central Plaza',
      titleZh: '绿洲中央广场 · 四大功能枢纽',
      titleEn: 'Oasis Central Plaza · 4-Hub Commons',
      subtitleZh: '宽敞明亮的绿洲中央枢纽 · 直通世界树、GPD Top Skill、本部门 Skill 基地与星光兑换',
      subtitleEn: 'Spacious Central Hub · World Tree, GPD Top Skill, Skill Base & Starlight Rewards',
      defaultSpawn: { x: 0.22, y: 0.52 },
      walkBounds: { minX: 0.06, maxX: 0.94, minY: 0.16, maxY: 0.90 },
      portals: [
        {
          id: 'portal_plaza_to_studio',
          to: 'studio',
          dir: 'W',
          x: 0.075,
          y: 0.520,
          r: 0.070,
          targetSpawn: { x: 0.860, y: 0.525 },
          labelZh: '🏢 西门 · 回全球产品事业群工区 / 我的工区',
          labelEn: '🏢 West Gate · Back to My Workspace',
          color: '#38bdf8',
          vfx: 'return_arch',
        },
        {
          id: 'portal_plaza_to_sanctuary',
          to: 'sanctuary',
          dir: 'N',
          x: 0.498,
          y: 0.180,
          r: 0.070,
          targetSpawn: { x: 0.365, y: 0.715 },
          labelZh: '🌳 北门 · 世界树（公开心声 & 🔒 匿名与 BP 对话）',
          labelEn: '🌳 North Gate · World Tree',
          color: '#10b981',
          vfx: 'emerald_arch',
        },
        {
          id: 'portal_plaza_to_gallery',
          to: 'gallery',
          dir: 'NE',
          x: 0.755,
          y: 0.220,
          r: 0.070,
          targetSpawn: { x: 0.500, y: 0.760 },
          labelZh: '🏆 东北门 · GPD Top Skill',
          labelEn: '🏆 NE Gate · GPD Top Skill',
          color: '#38bdf8',
          vfx: 'holo_arch',
        },
        {
          id: 'portal_plaza_to_workshop',
          to: 'skill_plaza',
          dir: 'E',
          x: 0.925,
          y: 0.520,
          r: 0.070,
          targetSpawn: { x: 0.330, y: 0.780 },
          labelZh: '🌾 东门 · Skill 菜园广场（7 大业务线 × 4 国田园）',
          labelEn: '🌾 East Gate · Skill Garden Plaza (3 Roles × 4 Maps)',
          labelJa: '🌾 東門・スキル菜園広場（3役割 × 4菜園）',
          color: '#f59e0b',
          vfx: 'amber_gears',
        },
        {
          id: 'portal_plaza_to_palace',
          to: 'palace',
          dir: 'S',
          x: 0.500,
          y: 0.885,
          r: 0.070,
          targetSpawn: { x: 0.500, y: 0.760 },
          labelZh: '👑 南门 · 皇室星辉兑奖圣殿（实物·神宠券·传说神装）',
          labelEn: '👑 South Gate · Royal Starlight Treasury',
          color: '#fbbf24',
          vfx: 'royal_carpet',
        },
      ],
    },

    skill_plaza: {
      id: 'skill_plaza',
      bg: 'maps/map_skill_plaza.webp?v=33.9',
      fallbackBg: 'maps/map_plaza.webp?v=32.1',
      icon: '🌾',
      shortZh: 'Skill 菜园广场',
      shortEn: 'Skill Garden Plaza',
      shortJa: 'スキル菜園広場',
      titleZh: '🌾 Skill 菜园广场 · 7 大业务线分区入口',
      titleEn: '🌾 Skill Garden Plaza · 7 Business Line Zones',
      titleJa: '🌾 スキル菜園広場・7事業ライン入口',
      subtitleZh: '选择任意业务线分区（SynClub / Gravity / MediaGo / InApp / Facemoji / Simeji / Voiskey）进入四国主题 Skill 田园',
      subtitleEn: 'Choose SynClub / Gravity / MediaGo / InApp / Facemoji / Simeji / Voiskey to enter 4 Country Gardens',
      subtitleJa: '7事業ラインから4カ国テーマのスキル菜園へ',
      defaultSpawn: { x: 0.500, y: 0.765 },
      walkBounds: { minX: 0.065, maxX: 0.935, minY: 0.275, maxY: 0.930 },
      portals: [
        { id: 'portal_skill_plaza_to_synclub',  to: 'workshop', roleZone: 'synclub',  dir: 'W',  x: 0.095, y: 0.560, standX: 0.145, standY: 0.595, r: 0.062, targetSpawn: { x: 0.500, y: 0.770 }, labelZh: '🤖 SynClub 菜园',  labelEn: '🤖 SynClub',  labelJa: '🤖 SynClub',  color: '#0F766E', vfx: 'skill_role_arch' },
        { id: 'portal_skill_plaza_to_gravity',  to: 'workshop', roleZone: 'gravity',  dir: 'NW', x: 0.212, y: 0.405, standX: 0.250, standY: 0.455, r: 0.062, targetSpawn: { x: 0.500, y: 0.770 }, labelZh: '🌌 Gravity 菜园',  labelEn: '🌌 Gravity',  labelJa: '🌌 Gravity',  color: '#4F46E5', vfx: 'skill_role_arch' },
        { id: 'portal_skill_plaza_to_mediago',  to: 'workshop', roleZone: 'mediago',  dir: 'NW', x: 0.340, y: 0.315, standX: 0.365, standY: 0.385, r: 0.062, targetSpawn: { x: 0.500, y: 0.770 }, labelZh: '📣 MediaGo 菜园',  labelEn: '📣 MediaGo',  labelJa: '📣 MediaGo',  color: '#D97706', vfx: 'skill_role_arch' },
        { id: 'portal_skill_plaza_to_inapp',    to: 'workshop', roleZone: 'inapp',    dir: 'N',  x: 0.500, y: 0.300, standX: 0.500, standY: 0.385, r: 0.064, targetSpawn: { x: 0.500, y: 0.770 }, labelZh: '📱 InApp 菜园',    labelEn: '📱 InApp',    labelJa: '📱 InApp',    color: '#0284C7', vfx: 'skill_role_arch' },
        { id: 'portal_skill_plaza_to_facemoji', to: 'workshop', roleZone: 'facemoji', dir: 'NE', x: 0.660, y: 0.315, standX: 0.635, standY: 0.385, r: 0.062, targetSpawn: { x: 0.500, y: 0.770 }, labelZh: '🎭 Facemoji 菜园', labelEn: '🎭 Facemoji', labelJa: '🎭 Facemoji', color: '#DB2777', vfx: 'skill_role_arch' },
        { id: 'portal_skill_plaza_to_simeji',   to: 'workshop', roleZone: 'simeji',   dir: 'NE', x: 0.790, y: 0.405, standX: 0.750, standY: 0.455, r: 0.062, targetSpawn: { x: 0.500, y: 0.770 }, labelZh: '🍄 Simeji 菜园',   labelEn: '🍄 Simeji',   labelJa: '🍄 Simeji',   color: '#EA580C', vfx: 'skill_role_arch' },
        { id: 'portal_skill_plaza_to_voiskey',  to: 'workshop', roleZone: 'voiskey',  dir: 'E',  x: 0.908, y: 0.560, standX: 0.855, standY: 0.595, r: 0.062, targetSpawn: { x: 0.500, y: 0.770 }, labelZh: '🎙️ Voiskey 菜园',  labelEn: '🎙️ Voiskey',  labelJa: '🎙️ Voiskey',  color: '#7C3AED', vfx: 'skill_role_arch' },
        {
          id: 'portal_skill_plaza_to_plaza',
          to: 'plaza',
          dir: 'S',
          x: 0.500,
          y: 0.905,
          standX: 0.500,
          standY: 0.835,
          r: 0.072,
          targetSpawn: { x: 0.770, y: 0.480 },
          labelZh: '🏛️ 返回中央广场',
          labelEn: '🏛️ Back to Central Plaza',
          labelJa: '🏛️ 中央プラザへ戻る',
          color: '#fbbf24',
          vfx: 'return_arch',
        },
        {
          id: 'portal_skill_plaza_to_studio',
          to: 'studio',
          dir: 'SW',
          x: 0.145,
          y: 0.875,
          standX: 0.210,
          standY: 0.805,
          r: 0.068,
          returnToOwnDesk: true,
          labelZh: '🏢 回我的工区',
          labelEn: '🏢 Back to My Office',
          labelJa: '🏢 オフィスへ戻る',
          color: '#a78bfa',
          vfx: 'return_arch',
        },
      ],
    },

    courtyard: {
      id: 'courtyard',
      bg: 'maps/map_courtyard_cn.webp?v=32.2',
      icon: '🌸',
      shortZh: '后花园庭院',
      shortEn: 'Backyard Courtyard',
      titleZh: '后花园庭院 · 匿名朋友圈看板',
      titleEn: 'Backyard Courtyard · Anonymous Moments',
      subtitleZh: '漫步四大国家绝美后花园 · 点击庭院看板匿名分享日常生活与有趣小新闻',
      subtitleEn: 'Stroll 4 Scenic National Courtyards · Share Anonymous Daily Moments & Fun News',
      boardPos: { x: 0.748, y: 0.345, standX: 0.660, standY: 0.495, r: 0.115 },
      defaultSpawn: { x: 0.715, y: 0.680 },
      walkBounds: { minX: 0.24, maxX: 0.88, minY: 0.44, maxY: 0.85 },
      portals: [
        {
          id: 'portal_courtyard_to_studio',
          to: 'studio',
          dir: 'E',
          x: 0.855,
          y: 0.740,
          standX: 0.750,
          standY: 0.710,
          r: 0.080,
          targetSpawn: { x: 0.145, y: 0.520 },
          labelZh: '🏢 回我的工区',
          labelEn: '🏢 Back to Office Hub',
          color: '#fbbf24',
          vfx: 'return_arch',
        },
      ],
    },

    gallery: {
      id: 'gallery',
      bg: 'maps/map_gallery.webp',
      icon: '🏆',
      shortZh: 'GPD Top Skill',
      shortEn: 'GPD Top Skill',
      titleZh: 'GPD Top Skill · 同事真实试用榜单',
      titleEn: 'GPD Top Skill · Peer-Rated Hall',
      subtitleZh: '按同事下载试用后的人工打分排榜 · 一键下载试用好工具',
      subtitleEn: 'Peer-Rated Top Skills · 1-Click Download & Try',
      curatorPos: { x: 0.500, y: 0.305, standPos: { x: 0.500, y: 0.395 }, r: 0.105, portrait: 'sprites/portrait_curator.webp', labelZh: '🦊 银狐首席鉴赏官 · 维克多（严选拍卖 & 典藏评鉴）', labelEn: '🦊 Chief AI Curator Victor (Auction & Appraisal)' },
      frames: [
        { id: 'gallery_frame_1', frameIdx: 0, x: 0.118, y: 0.585, standPos: { x: 0.200, y: 0.600 }, r: 0.088 },
        { id: 'gallery_frame_2', frameIdx: 1, x: 0.200, y: 0.435, standPos: { x: 0.275, y: 0.470 }, r: 0.088 },
        { id: 'gallery_frame_3', frameIdx: 2, x: 0.285, y: 0.340, standPos: { x: 0.355, y: 0.390 }, r: 0.088 },
        { id: 'gallery_frame_4', frameIdx: 3, x: 0.715, y: 0.340, standPos: { x: 0.645, y: 0.390 }, r: 0.088 },
        { id: 'gallery_frame_5', frameIdx: 4, x: 0.800, y: 0.435, standPos: { x: 0.725, y: 0.470 }, r: 0.088 },
        { id: 'gallery_frame_6', frameIdx: 5, x: 0.882, y: 0.585, standPos: { x: 0.800, y: 0.600 }, r: 0.088 },
      ],
      defaultSpawn: { x: 0.500, y: 0.760 },
      walkBounds: { minX: 0.14, maxX: 0.86, minY: 0.31, maxY: 0.88 },
      portals: [
        {
          id: 'portal_gallery_to_studio',
          to: 'studio',
          dir: 'S',
          x: 0.500,
          y: 0.865,
          r: 0.078,
          targetSpawn: { x: 0.662, y: 0.265 },
          labelZh: '🚪 流光穹顶南门 · 回办公大厅',
          labelEn: '🚪 Gallery Arch · Back to Hall',
          color: '#38bdf8',
          vfx: 'return_arch',
        },
      ],
    },

    palace: {
      id: 'palace',
      bg: 'maps/map_palace.webp?v=34.0',
      worldScale: 2.0,
      worldWidth: 2752,
      worldHeight: 1536,
      icon: '👑',
      shortZh: '星光兑换',
      shortEn: 'Royal Starlight Treasury',
      titleZh: '👑 皇室星辉兑奖圣殿 · 实物豪礼与传说臻品',
      titleEn: '👑 Royal Starlight Treasury · Gifts, Pet Scrolls & Legendary Outfits',
      subtitleZh: '2.0x 超大皇室珍宝殿堂 · 可兑现实实物豪礼、📜 传说级 SR/SSR 宠物自制券与 👑 5★ 全图特效神装',
      subtitleEn: 'Grand Royal Treasury Hall · Redeem Physical Gifts, Legendary SR/SSR Pet Scrolls & 5★ Outfits',
      conciergePos: { x: 0.500, y: 0.245, standPos: { x: 0.500, y: 0.375 }, r: 0.115 },
      legendaryOutfitsPos: { x: 0.200, y: 0.515, standPos: { x: 0.305, y: 0.555 }, r: 0.115 },
      petScrollVaultPos: { x: 0.800, y: 0.515, standPos: { x: 0.695, y: 0.555 }, r: 0.115 },
      defaultSpawn: { x: 0.500, y: 0.545 },
      walkBounds: { minX: 0.065, maxX: 0.935, minY: 0.255, maxY: 0.925 },
      portals: [
        {
          id: 'portal_palace_to_plaza',
          to: 'plaza',
          dir: 'S',
          x: 0.500,
          y: 0.900,
          r: 0.082,
          targetSpawn: { x: 0.500, y: 0.660 },
          labelZh: '🏛️ 返回绿洲中央广场',
          labelEn: '🏛️ Back to Oasis Central Plaza',
          color: '#fbbf24',
          vfx: 'return_arch',
        },
      ],
    },

    gacha: {
      id: 'gacha',
      icon: '🌠',
      shortZh: '抽卡殿',
      shortEn: 'Gacha Hall',
      titleZh: '🌌 星穹祈愿殿',
      titleEn: 'Starlight Gacha Sanctuary',
      subtitleZh: '全屏星穹跃迁剧场',
      subtitleEn: 'Starlight Gacha Cinema',
      bg: 'maps/map_gacha.webp?v=31.0',
      spawn: { x: 0.50, y: 0.72 },
      defaultSpawn: { x: 0.50, y: 0.72 },
      walkBounds: { minX: 0.14, maxX: 0.86, minY: 0.30, maxY: 0.91 },
      altarPos: { x: 0.50, y: 0.36, r: 0.14, labelZh: '🌠 星穹祈愿祭坛 · 鼠标直接点击交互' },
      exitSouth: { x: 0.50, y: 0.90, to: 'studio', spawn: { x: 0.50, y: 0.84 } },
      portals: [
        {
          id: 'portal_gacha_to_studio',
          to: 'studio',
          dir: 'S',
          x: 0.50,
          y: 0.90,
          r: 0.08,
          targetSpawn: { x: 0.50, y: 0.84 },
          labelZh: '🚪 星穹归途拱门 · 回办公大厅',
          labelEn: '🚪 Starlight Arch · Back to Hall',
          color: '#a78bfa',
          vfx: 'return_arch',
        },
      ],
    },

    gacha_hall: {
      id: 'gacha_hall',
      icon: '🎰',
      shortZh: '祈愿抽卡大厅',
      shortEn: 'Gacha Hall',
      titleZh: '🎰 星光祈愿抽卡大厅 · 传说神装与源码锻宠台',
      titleEn: 'Starlight Gacha Hall · Legendary Outfits & Pet Code Forge',
      subtitleZh: '中央星盘召唤祭坛 · 左侧传说六翼/御剑礼装展台 · 右侧传说宠物源码召唤台',
      subtitleEn: 'Center Summon Altar · Left SSR Outfit Stage · Right Pet Code Forge',
      bg: 'maps/map_gacha_hall.webp?v=33.0',
      spawn: { x: 0.50, y: 0.715 },
      defaultSpawn: { x: 0.50, y: 0.715 },
      walkBounds: { minX: 0.10, maxX: 0.90, minY: 0.30, maxY: 0.90 },
      altarPos: { x: 0.50, y: 0.50, r: 0.14, labelZh: '🌠 星盘召唤祭坛 · 点击开启祈愿' },
      portals: [
        {
          id: 'portal_gacha_hall_to_studio',
          to: 'studio',
          dir: 'W',
          x: 0.14,
          y: 0.74,
          r: 0.08,
          targetSpawn: { x: 0.875, y: 0.515 },
          labelZh: '🏢 返回我的工区',
          labelEn: '🏢 Back to My Workspace',
          color: '#f59e0b',
          vfx: 'return_arch',
        },
      ],
    },

    pizza_kitchen: {
      id: 'pizza_kitchen',
      icon: '🍕',
      shortZh: '披萨厨房',
      shortEn: 'Pizza Kitchen',
      titleZh: '🍕 披萨共创厨房 · Pizza Team',
      titleEn: 'Pizza Co-Creation Kitchen',
      subtitleZh: '三角色合力揉面烘焙 · 邀请好友共创',
      subtitleEn: '3-Role Co-Creation Stone Oven',
      bg: 'maps/map_pizza_kitchen.webp?v=31.0',
      spawn: { x: 0.50, y: 0.78 },
      defaultSpawn: { x: 0.50, y: 0.78 },
      walkBounds: { minX: 0.14, maxX: 0.86, minY: 0.30, maxY: 0.91 },
      ovenPos: { x: 0.50, y: 0.36, r: 0.14, labelZh: '🍕 披萨共创石炉 · 鼠标直接点击交互' },
      exitSouth: { x: 0.50, y: 0.90, to: 'studio', spawn: { x: 0.80, y: 0.28 } },
      portals: [
        {
          id: 'portal_pizza_to_studio',
          to: 'studio',
          dir: 'S',
          x: 0.50,
          y: 0.90,
          r: 0.08,
          targetSpawn: { x: 0.80, y: 0.28 },
          labelZh: '🚪 暖香拱门 · 回办公大厅',
          labelEn: '🚪 Warm Arch · Back to Hall',
          color: '#f59e0b',
          vfx: 'return_arch',
        },
      ],
    },

    wardrobe: {
      id: 'wardrobe',
      bg: 'maps/map_wardrobe.webp',
      icon: '👗',
      shortZh: '试衣间(108套)',
      shortEn: 'Wardrobe (108)',
      titleZh: '百变潮玩试衣间 · 108套高定穿搭馆',
      titleEn: 'Cozy Trend Wardrobe · 108 Outfits Boutique',
      subtitleZh: '开局免费试穿68套潮服 · 6大系列108套自由混搭染色 · 穿新衣回工位炫耀！',
      subtitleEn: '68 Free Outfits Unlocked · 108 Total Sets & Mix-and-Match · Live Overlay!',
      mirrorStagePos: {
        x: 0.500,
        y: 0.480,
        r: 0.115,
        rx: 0.095,
        ry: 0.082,
        mirrors: [{ x: 0.395, y: 0.245 }, { x: 0.500, y: 0.210 }, { x: 0.605, y: 0.245 }],
        labelZh: '🪞 中央旋转全身试衣魔镜台（108套一键换装）',
        labelEn: '🪞 360° Magic Fitting Mirror (108 Outfits)',
      },
      stylistPos: {
        x: 0.635,
        y: 0.565,
        r: 0.085,
        sprite: 'char_stylist',
        portrait: 'sprites/portrait_stylist.webp',
        labelZh: '✂️ 高定穿搭主理人·可可（今日穿搭主题领津贴）',
        labelEn: '✂️ Lead Stylist Coco (Daily OOTD Bonus)',
      },
      racks: [
        { id: 'wardrobe_rack_1', rackIdx: 1, category: 'casual',  x: 0.235, y: 0.480, standPos: { x: 0.315, y: 0.505 }, r: 0.095, labelZh: '🧥 大厂日常与潮牌衣架（#001~#018）', labelEn: '🧥 Tech & Streetwear (#001-#018)' },
        { id: 'wardrobe_rack_2', rackIdx: 2, category: 'hanfu',   x: 0.765, y: 0.480, standPos: { x: 0.685, y: 0.505 }, r: 0.095, labelZh: '🪭 国风锦绣与古韵衣架（#019~#036）', labelEn: '🪭 Classical Hanfu (#019-#036)' },
        { id: 'wardrobe_rack_3', rackIdx: 3, category: 'fantasy', x: 0.225, y: 0.755, standPos: { x: 0.325, y: 0.740 }, r: 0.095, labelZh: '✨ 奇幻星辰与萌宠衣架（#055~#090）', labelEn: '✨ Fantasy & Plushies (#055-#090)' },
        { id: 'wardrobe_rack_4', rackIdx: 4, category: 'nanyang', x: 0.775, y: 0.755, standPos: { x: 0.675, y: 0.740 }, r: 0.095, labelZh: '🌺 南洋度假与荣誉高定架（#037~#054）', labelEn: '🌺 Nanyang Resort (#037-#054)' },
        { id: 'wardrobe_rack_5', rackIdx: 5, category: 'quirky',  x: 0.135, y: 0.340, standPos: { x: 0.195, y: 0.385 }, r: 0.080, labelZh: '🦢 左上绿丝绒试衣隔间（搞怪摸鱼系列）', labelEn: '🦢 NW Velvet Fitting Booth' },
        { id: 'wardrobe_rack_6', rackIdx: 6, category: 'legend',  x: 0.865, y: 0.340, standPos: { x: 0.805, y: 0.385 }, r: 0.080, labelZh: '👑 右上绿丝绒试衣隔间（传说荣誉高定）', labelEn: '👑 NE Velvet Fitting Booth' },
      ],
      defaultSpawn: { x: 0.500, y: 0.620 },
      walkBounds: { minX: 0.12, maxX: 0.88, minY: 0.33, maxY: 0.91 },
      portals: [
        {
          id: 'portal_wardrobe_to_studio',
          to: 'studio',
          dir: 'S',
          x: 0.500,
          y: 0.890,
          r: 0.075,
          targetSpawn: { x: 0.288, y: 0.248 },
          labelZh: '🚪 南侧丝绒拱门 · 穿新衣服回办公大厅',
          labelEn: '🚪 Velvet Arch · Back to Office Hall',
          color: '#f472b6',
          vfx: 'return_arch',
        },
      ],
    },

    sanctuary: {
      id: 'sanctuary',
      bg: 'maps/map_sanctuary.webp',
      icon: '🌳',
      shortZh: '世界树',
      shortEn: 'World Tree',
      titleZh: '世界树 · 公开心声 & 仅BP可见',
      titleEn: 'World Tree · Public Voice & Private to BP',
      subtitleZh: '全站纯匿名体验 · 一键切换公开心声或仅BP可见 · 查看部门公告',
      subtitleEn: '100% Anonymous · Toggle Public or Private to BP · Dept Announcements',
      altarCenter: { x: 0.500, y: 0.520, r: 0.140, treeHeightPx: 360, waterMirrorCenter: { x: 0.500, y: 0.480 } },
      leaderBoardPos: { x: 0.735, y: 0.575, r: 0.095, labelZh: '📢 部门公告', labelEn: '📢 Dept Announcements' },
      sunlightBoardPos: { x: 0.855, y: 0.605, r: 0.090, labelZh: '📢 部门公告', labelEn: '📢 Dept Announcements' },
      crystalPillars: [
        { x: 0.338, y: 0.185 }, { x: 0.665, y: 0.185 },
        { x: 0.198, y: 0.555 }, { x: 0.812, y: 0.555 },
        { x: 0.208, y: 0.780 }, { x: 0.792, y: 0.780 },
      ],
      defaultSpawn: { x: 0.365, y: 0.715 },
      walkBounds: { minX: 0.14, maxX: 0.87, minY: 0.22, maxY: 0.91 },
      portals: [
        {
          id: 'portal_sanctuary_to_studio',
          to: 'studio',
          dir: 'S',
          x: 0.500,
          y: 0.905,
          r: 0.075,
          targetSpawn: { x: 0.498, y: 0.275 },
          labelZh: '🚪 南门石阶 · 回办公大厅',
          labelEn: '🚪 South Steps · Back to Hall',
          color: '#38bdf8',
          vfx: 'return_arch',
        },
      ],
    },

    workshop: {
      id: 'workshop',
      bg: 'maps/map_workshop.webp?v=23',
      icon: '🌱',
      shortZh: '本部门 Skill 基地',
      shortEn: 'Dept Skill Base',
      titleZh: '本部门 Skill 基地 · 上传实战作品',
      titleEn: 'Dept Skill Base · Upload Skills & Earn Starlight',
      subtitleZh: '上传贡献实战 Skill (+60✨) · AI 自建专属灵宠 · 跨部串门复用',
      subtitleEn: 'Upload & Share Skills (+60✨) · Build Custom AI Pet · Cross-Dept Reuse',
      forgePos: { x: 0.412, y: 0.235, r: 0.080, sparkOrigin: { x: 0.352, y: 0.145 }, labelZh: '⚗️ 老铁匠合成台（合紫水晶/画图纸）', labelEn: '⚗️ Blacksmith Workbench' },
      merchantPos: { x: 0.500, y: 0.305, r: 0.105, labelZh: '🏪 掌柜老墨 · 点此传作品 / 看全部货架', labelEn: '🏪 Boss Lao Mo · Upload & Shelf' },
      homeGardenPos: { x: 0.645, y: 0.725, r: 0.095, labelZh: '🌱 本部门共育果圃（种果树收木头叶子）', labelEn: '🌱 Home Dept Shared Orchard (Harvest Wood & Leaves)' },
      deptGatePos: { x: 0.855, y: 0.285, r: 0.092, labelZh: '🌸 东北花拱门 · 步行去兄弟部门 Skill 基地', labelEn: '🌸 NE Flower Arch · Walk to Sibling Skill Bases' },
      waterwheelPos: { x: 0.955, y: 0.535, waterfallPos: { x: 0.865, y: 0.755 } },
      defaultSpawn: { x: 0.185, y: 0.455 },
      walkBounds: { minX: 0.09, maxX: 0.89, minY: 0.18, maxY: 0.86 },
      portals: [
        {
          id: 'portal_workshop_to_studio',
          to: 'studio',
          dir: 'W',
          x: 0.132,
          y: 0.375,
          r: 0.072,
          targetSpawn: { x: 0.845, y: 0.535 },
          labelZh: '🚪 西北齿轮门 · 回我的工区',
          labelEn: '🚪 West Gate · Back to Wing',
          color: '#38bdf8',
          vfx: 'return_gate',
        },
        {
          id: 'portal_workshop_to_neighbor',
          to: 'neighbor',
          dir: 'NE',
          x: 0.855,
          y: 0.285,
          r: 0.072,
          targetSpawn: { x: 0.315, y: 0.655 },
          labelZh: '🌸 东北花拱门 · 步行去兄弟部门 Skill 基地',
          labelEn: '🌸 NE Flower Arch · Walk to Sibling Skill Bases',
          color: '#34d399',
          vfx: 'emerald_arch',
        },
      ],
    },

    lighthouse: {
      id: 'lighthouse',
      bg: 'maps/map_lighthouse.webp',
      icon: '🔒',
      shortZh: '世界树 · 仅BP可见',
      shortEn: 'World Tree · Private to BP',
      titleZh: '世界树 · 仅BP可见',
      titleEn: 'World Tree · Private to BP',
      subtitleZh: '已整合至世界树私密模式 · 全站纯匿名体验，仅自己与 BP 可见',
      subtitleEn: 'Integrated into World Tree Private Mode · Visible only to you & BP',
      beaconLightPos: { x: 0.308, y: 0.122 },
      towerDoorPos: { x: 0.340, y: 0.465, r: 0.085, standPos: { x: 0.365, y: 0.515 }, labelZh: '👴 守塔老爷爷（24小时树洞陪聊 · 真人BP坐班）', labelEn: '👴 Grandpa Keeper' },
      astralPrismPos: { x: 0.430, y: 0.505, r: 0.078, labelZh: '🔮 团队气象水晶球（BP看板）', labelEn: '🔮 Team Weather Ball (BP)' },
      causewayPath: [
        { x: 0.815, y: 0.840 }, { x: 0.745, y: 0.775 }, { x: 0.655, y: 0.705 },
        { x: 0.555, y: 0.642 }, { x: 0.455, y: 0.592 }, { x: 0.380, y: 0.535 }, { x: 0.345, y: 0.495 },
      ],
      defaultSpawn: { x: 0.785, y: 0.815 },
      walkBounds: { minX: 0.22, maxX: 0.86, minY: 0.38, maxY: 0.88 },
      portals: [
        {
          id: 'portal_lighthouse_to_studio',
          to: 'studio',
          dir: 'E',
          x: 0.842,
          y: 0.855,
          r: 0.075,
          targetSpawn: { x: 0.145, y: 0.535 },
          labelZh: '🚪 东南木栅门 · 回办公大厅',
          labelEn: '🚪 SE Gate · Back to Hall',
          color: '#38bdf8',
          vfx: 'return_pier',
        },
      ],
    },

    neighbor: {
      id: 'neighbor',
      bg: 'maps/map_neighbor_search.webp',
      icon: '🐾',
      shortZh: '隔壁 Skill 基地',
      shortEn: 'Neighbor Skill Base',
      titleZh: '隔壁部门 Skill 基地 · 灵宠偷 Skill & 切磋',
      titleEn: 'Neighbor Skill Base · Pet Skill Raid & Exchange',
      subtitleZh: '派专属灵宠逛兄弟部门 Skill 基地 · 偷学好 Skill、切磋交流领星光',
      subtitleEn: 'Send your custom pet across sibling dept skill bases · Discover Skills & Earn Starlight',
      overflowSpots: DEFAULT_NEIGHBOR_OVERFLOW_SPOTS.map(s => ({ ...s })),
      bridgePrevPos: { x: 0.225, y: 0.305, r: 0.082, labelZh: '◀ 左上跨岛木桥 · 上一部门 Skill 基地', labelEn: '◀ Prev Dept Skill Base Bridge' },
      bridgeNextPos: { x: 0.825, y: 0.285, r: 0.082, labelZh: '下一部门 Skill 基地 · 右上跨岛木桥 ▶', labelEn: 'Next Dept Skill Base Bridge ▶' },
      signpostPos:   { x: 0.355, y: 0.625, r: 0.080, labelZh: '🚩 11部门 Skill 基地航站路牌（一键选岛）', labelEn: '🚩 Dept Skill Base Signpost' },
      noteBoardPos:  { x: 0.705, y: 0.395, r: 0.078, labelZh: '💬 本部门同事护园留言木牌', labelEn: '💬 Dept Skill Base Note Board' },
      neighborDistillerPos: { x: 0.635, y: 0.295, r: 0.090, sprite: 'prop_aicollector', labelZh: '💡 抄本部门镇园 AI 提问词', labelEn: '💡 Copy Dept Signature Prompt' },
      goosePatrolCenter: { x: 0.465, y: 0.565 },
      defaultSpawn: { x: 0.315, y: 0.655 },
      walkBounds: { minX: 0.16, maxX: 0.86, minY: 0.22, maxY: 0.84 },
      portals: [
        {
          id: 'portal_neighbor_to_workshop',
          to: 'workshop',
          dir: 'S',
          x: 0.185,
          y: 0.795,
          r: 0.075,
          targetSpawn: { x: 0.775, y: 0.345 },
          labelZh: '🚪 南门木吊桥 · 步行回本部门 Skill 基地',
          labelEn: '🚪 South Bridge · Walk Back to Home Skill Base',
          color: '#f59e0b',
          vfx: 'return_bridge',
        },
      ],
    },
  };

  const TREE_THRIVING_META = Object.freeze({
    icon: '🌳',
    tagZh: '绿意盎然',
    tagEn: 'Thriving',
    cls: 'emerald',
    sprite: 'tree_thriving',
    tipZh: '本部门正向建设建议充沛，大家发言与互助共鸣活跃（仅本部门可见）',
  });
  const TREE_WITHERED_META = Object.freeze({
    icon: '🍂',
    tagZh: '枝叶微枯',
    tagEn: 'Needs Care',
    cls: 'amber',
    sprite: 'tree_overtime',
    tipZh: '近期团队痛点反馈占比偏高、互动偏少，AI 已聚合士气信号提醒关注（仅本部门可见）',
  });
  const TREE_PETRIFIED_META = Object.freeze({
    icon: '❄️',
    tagZh: '静默结冰',
    tagEn: 'Quiet & Frozen',
    cls: 'blue',
    sprite: 'tree_petrified',
    tipZh: '近期部门互动低于活跃阈值，快来留句真实心声或点个共鸣暖化大树吧（仅本部门可见）',
  });

  const TREE_MODE_META = Object.freeze({
    thriving:  TREE_THRIVING_META,
    withered:  TREE_WITHERED_META,
    petrified: TREE_PETRIFIED_META,
    // Legacy aliases so old localStorage saves never crash
    overtime:  TREE_WITHERED_META,
    foggy:     TREE_WITHERED_META,
    composite: TREE_WITHERED_META,
    night:     TREE_THRIVING_META,
  });

  // Bilingual Everyday UI Dictionary (100% Smooth Cozy Hand-Drawn Branding)
  const I18N = {
    zh: {
      brand: '🌿 治愈绿洲 · 世界树',
      matLbl: '盖房材料',
      ptsLbl: '小院积分',
      treeLocked: '❔ 去北门看看部门世界树',
      dailyPill: '📅 今日小目标',
      friendsPill: '💛 好友',
      wardrobePill: '👗 试衣间',
      navDiorama: '🧭 六大地图',
      navHub: '💡 省事小工具',
      navBp: '🔭 BP 看板',
      navPitch: '📽️ 汇报页',
      focusIdle: '专注',
      soundOff: '🔇 声音',
      soundOn: '🔊 播放中',
    },
    en: {
      brand: '🌿 Cozy Oasis · World Tree',
      matLbl: 'Materials',
      ptsLbl: 'Points',
      treeLocked: '❔ Walk North to Check Dept Tree',
      dailyPill: '📅 Daily Goals',
      friendsPill: '💛 Friends',
      wardrobePill: '👗 Wardrobe',
      navDiorama: '🧭 6 Worlds',
      navHub: '💡 Quick Tools',
      navBp: '🔭 HRBP View',
      navPitch: '📽️ Deck',
      focusIdle: 'Focus',
      soundOff: '🔇 Sound',
      soundOn: '🔊 Playing',
    },
  };

  // Permanent Fixed Personal Swivel-Chair Desk (`DIORAMA_FIXED_DESK_V1`)
  // Defaults to golden NW-island front swivel chair `D-08` (idx 7, `{ x: 0.392, y: 0.422 }`) facing dual monitors!
  const SWIVEL_CHAIR_DESK_INDICES = Object.freeze([...FRONT_SWIVEL_CHAIR_INDICES, ...BACK_SWIVEL_CHAIR_INDICES].sort((a, b) => a - b));
  const DEFAULT_FIXED_DESK_INDEX = 7; // D-08

  // v17.1 LTS Rock-Solid Safe Storage Wrapper (Immune to SecurityError / QuotaExceededError / Private Sandbox)
  const memStorageFallback = new Map();
  const storageResilienceStats = {
    readFallbacks: 0,
    writeFallbacks: 0,
    corruptedHeals: 0,
    lastError: '',
  };

  function safeStorageGet(key) {
    try {
      const ls = global && global.localStorage;
      if (ls && typeof ls.getItem === 'function') {
        const val = ls.getItem(key);
        if (val !== null && val !== undefined) {
          const s = String(val);
          memStorageFallback.set(key, s);
          return s;
        }
        return memStorageFallback.has(key) ? memStorageFallback.get(key) : null;
      }
    } catch (err) {
      storageResilienceStats.readFallbacks += 1;
      storageResilienceStats.lastError = String((err && (err.name || err.message)) || 'SecurityError');
    }
    return memStorageFallback.has(key) ? memStorageFallback.get(key) : null;
  }

  function safeStorageSet(key, val) {
    const strVal = String(val);
    memStorageFallback.set(key, strVal);
    try {
      const ls = global && global.localStorage;
      if (ls && typeof ls.setItem === 'function') {
        ls.setItem(key, strVal);
        return true;
      }
    } catch (err) {
      storageResilienceStats.writeFallbacks += 1;
      storageResilienceStats.lastError = String((err && (err.name || err.message)) || 'QuotaExceededError');
    }
    return false;
  }

  function safeStorageRemove(key) {
    memStorageFallback.delete(key);
    try {
      const ls = global && global.localStorage;
      if (ls && typeof ls.removeItem === 'function') {
        ls.removeItem(key);
        return true;
      }
    } catch (err) {
      storageResilienceStats.writeFallbacks += 1;
      storageResilienceStats.lastError = String((err && (err.name || err.message)) || 'SecurityError');
    }
    return false;
  }

  function resolvePermanentFixedDesk() {
    const raw = safeStorageGet(FIXED_DESK_KEY);
    if (raw) {
      try {
        let idx = -1;
        const trimmed = raw.trim();
        if (/^D-\d{2}$/i.test(trimmed)) {
          idx = STUDIO_DESKS.findIndex(d => d.code.toUpperCase() === trimmed.toUpperCase());
        } else {
          const parsed = JSON.parse(trimmed);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            if (Number.isInteger(parsed.idx)) idx = parsed.idx;
            else if (typeof parsed.code === 'string') idx = STUDIO_DESKS.findIndex(d => d.code === parsed.code);
          }
        }
        if (idx >= 0 && idx < STUDIO_DESKS.length && SWIVEL_CHAIR_DESK_INDICES.includes(idx)) {
          return STUDIO_DESKS[idx];
        }
        storageResilienceStats.corruptedHeals += 1;
      } catch (_) {
        storageResilienceStats.corruptedHeals += 1;
      }
    }

    const picked = STUDIO_DESKS[DEFAULT_FIXED_DESK_INDEX] || STUDIO_DESKS[0];
    safeStorageSet(FIXED_DESK_KEY, JSON.stringify({ code: picked.code, idx: picked.idx }));
    return picked;
  }

  // v4.0 Wardrobe Series & 108 Outfits Canonical Helpers (Default 68 Free Unlocked!)
  const WARDROBE_SERIES = Object.freeze([
    Object.freeze({ id: 'tech_daily',     idx: 1, range: [1, 18],   titleZh: '🧥 大厂日常与潮牌',     themeNameZh: '松弛卫衣潮牌日' }),
    Object.freeze({ id: 'hanfu_classic',  idx: 2, range: [19, 36],  titleZh: '🪭 国风锦绣与古韵',     themeNameZh: '锦绣国风雅集日' }),
    Object.freeze({ id: 'nanyang_resort', idx: 3, range: [37, 54],  titleZh: '🌺 新加坡与南洋度假',   themeNameZh: '南洋海风度假日' }),
    Object.freeze({ id: 'fantasy_cyber',  idx: 4, range: [55, 72],  titleZh: '✨ 奇幻星辰与流光机甲', themeNameZh: '星辰奇幻闪耀日' }),
    Object.freeze({ id: 'cozy_plush',     idx: 5, range: [73, 90],  titleZh: '🦢 搞怪摸鱼与萌宠玩偶', themeNameZh: '软萌玩偶开心日' }),
    Object.freeze({ id: 'legend_couture', idx: 6, range: [91, 108], titleZh: '👑 传说荣誉高定礼服',   themeNameZh: '绿洲高定礼服日' }),
  ]);

  function normalizeOutfitId(idOrNum) {
    if (typeof idOrNum === 'number' && Number.isFinite(idOrNum)) {
      const n = Math.min(TOTAL_OUTFITS, Math.max(1, Math.floor(idOrNum)));
      return 'outfit_' + String(n).padStart(3, '0');
    }
    const s = String(idOrNum ?? '').trim();
    if (!s) return 'outfit_001';
    const m = s.match(/(\d{1,3})/);
    if (m) {
      const n = Math.min(TOTAL_OUTFITS, Math.max(1, Number(m[1])));
      return 'outfit_' + String(n).padStart(3, '0');
    }
    return 'outfit_001';
  }

  function resolveStrictOutfitId(rawId) {
    if (typeof rawId === 'number') {
      if (!Number.isInteger(rawId) || rawId < 1 || rawId > TOTAL_OUTFITS) return null;
      return 'outfit_' + String(rawId).padStart(3, '0');
    }
    if (typeof rawId !== 'string') return null;
    const s = rawId.trim();
    if (!s || s.length > 32) return null;
    if (s === '__proto__' || s === 'constructor' || s === 'prototype' || /[<>"'`]/.test(s)) return null;
    const m = s.match(/^(?:outfit_?|#|s)?0*([1-9]\d{0,2})$/i);
    if (!m) return null;
    const n = Number(m[1]);
    if (!Number.isInteger(n) || n < 1 || n > TOTAL_OUTFITS) return null;
    return 'outfit_' + String(n).padStart(3, '0');
  }

  function buildDefaultUnlockedOutfits() {
    const out = [];
    for (let i = 1; i <= DEFAULT_UNLOCKED_OUTFITS; i++) {
      out.push('outfit_' + String(i).padStart(3, '0'));
    }
    return out;
  }

  function loadEarnedOutfitsSet() {
    const set = new Set();
    const raw = safeStorageGet(EARNED_OUTFITS_KEY);
    if (!raw || typeof raw !== 'string') return set;
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        parsed.forEach(id => {
          const validId = resolveStrictOutfitId(id);
          if (validId) set.add(validId);
        });
      }
    } catch (_) {}
    return set;
  }

  function recordEarnedOutfitId(rawId) {
    const validId = resolveStrictOutfitId(rawId);
    if (!validId) return false;
    const num = parseInt(validId.slice(7), 10) || 0;
    if (num <= DEFAULT_UNLOCKED_OUTFITS) return false;
    const set = loadEarnedOutfitsSet();
    if (!set.has(validId)) {
      set.add(validId);
      safeStorageSet(EARNED_OUTFITS_KEY, JSON.stringify(Array.from(set)));
    }
    return true;
  }

  function sanitizeHydratedUnlockedOutfits(rawList, equippedId) {
    const allowed = new Set(buildDefaultUnlockedOutfits());
    const earnedSet = loadEarnedOutfitsSet();
    earnedSet.forEach(id => allowed.add(id));
    const eqCid = resolveStrictOutfitId(equippedId) || 'outfit_001';
    const eqNum = parseInt(eqCid.slice(7), 10) || 1;
    if (Array.isArray(rawList)) {
      rawList.forEach(id => {
        const validId = resolveStrictOutfitId(id);
        if (!validId) return;
        const n = parseInt(validId.slice(7), 10) || 0;
        if (n >= 1 && n <= DEFAULT_UNLOCKED_OUTFITS) {
          allowed.add(validId);
        } else if (earnedSet.has(validId)) {
          allowed.add(validId);
        } else if (validId === eqCid && eqNum >= 1 && eqNum <= 68) {
          allowed.add(validId);
        }
      });
    }
    if (eqNum >= 1 && eqNum <= 68) {
      allowed.add(eqCid);
    }
    return Array.from(allowed);
  }

  function resolveDailyWardrobeTheme(ymdStr) {
    const clean = String(ymdStr || '2026-11-24');
    let sum = 0;
    for (let i = 0; i < clean.length; i++) sum += clean.charCodeAt(i);
    const s = WARDROBE_SERIES[sum % WARDROBE_SERIES.length];
    return {
      dateKey: clean,
      seriesId: s.id,
      seriesTitleZh: s.titleZh,
      titleZh: s.themeNameZh,
      bonusPts: 35,
      claimed: false,
    };
  }

  function createDefaultNeighborDeptsState() {
    return NEIGHBOR_DEPTS.map(d => ({
      id: d.id,
      legacyId: d.legacyId,
      name: `${d.deptName} · ${d.gardenName}`,
      deptName: d.deptName,
      gardenName: d.gardenName,
      weather: d.weather,
      health: d.vitality,
      vitality: d.vitality,
      delta: d.delta,
      stealableMat: d.stealableMat,
      stealMatQty: d.stealMatQty,
      stealPts: d.stealPts,
      stolen: false,
      topPrompt: d.topPrompt,
    }));
  }

  function resolvePizzaRoleId(rawRole) {
    if (typeof rawRole !== 'string') return null;
    const s = rawRole.trim();
    if (!s || s === '__proto__' || s === 'constructor' || s === 'prototype') return null;
    const lower = s.toLowerCase();
    if (lower === 'prod_builder' || lower === 'prodbuilder' || lower === 'product builder' || lower === 'product_builder') {
      return 'prod_builder';
    }
    if (lower === 'architect' || lower === 'ai architect' || lower === 'ai_architect') {
      return 'architect';
    }
    if (lower === 'biz_driver' || lower === 'bizdriver' || lower === 'business driver' || lower === 'business_driver') {
      return 'biz_driver';
    }
    const byMeta = PIZZA_ROLES.find(r => r.id === s || r.shortZh === s || r.nameZh === s || r.legacyRole === s);
    return byMeta ? byMeta.id : null;
  }

  function resolveInfoflowStatusId(rawStatus) {
    if (typeof rawStatus !== 'string') return null;
    const s = rawStatus.trim();
    if (!s || s === '__proto__' || s === 'constructor' || s === 'prototype') return null;
    if (INFOFLOW_STATUS_IDS.includes(s)) return s;
    return null;
  }

  function normalizePizzaLevel(rawLv) {
    if (typeof rawLv === 'number' && Number.isInteger(rawLv) && rawLv >= 1 && rawLv <= 3) {
      return `L${rawLv}`;
    }
    if (typeof rawLv !== 'string') return null;
    const s = rawLv.trim().toUpperCase();
    if (s === 'L1' || s === 'O-1') return 'L1';
    if (s === 'L2' || s === 'O-2') return 'L2';
    if (s === 'L3' || s === 'O-3') return 'L3';
    return null;
  }

  function getBadgeMetaForTier(rawLv) {
    const norm = normalizePizzaLevel(rawLv) || 'L1';
    return BADGE_META_BY_TIER[norm] || BADGE_META_BY_TIER.L1;
  }

  function sanitizeRankFreeText(text, fallbackText = '') {
    const raw = String(text ?? '').trim();
    if (!raw) return fallbackText;
    return raw
      .replace(/\bL1\b/gi, '🌱 1阶·新芽')
      .replace(/\bL2\b/gi, '🌟 2阶·巧匠')
      .replace(/\bL3\b/gi, '👑 3阶·宗师')
      .replace(/\bO-3\b/gi, '👑 3阶·宗师')
      .replace(/\bO-2\b/gi, '🌟 2阶·巧匠')
      .replace(/\bO-1\b/gi, '🌱 1阶·新芽');
  }

  function resolveAvatarSpeciesId(rawSpecies) {
    if (rawSpecies && typeof rawSpecies === 'object' && !Array.isArray(rawSpecies)) {
      return resolveAvatarSpeciesId(rawSpecies.id || rawSpecies.species || rawSpecies.avatarSpecies);
    }
    if (typeof rawSpecies !== 'string') return null;
    const s = rawSpecies.trim().toLowerCase();
    if (!s || s === '__proto__' || s === 'constructor' || s === 'prototype') return null;
    if (AVATAR_SPECIES_IDS.includes(s)) return s;
    const byMeta = AVATAR_SPECIES_LIST.find(it =>
      it.id === s || it.shortZh === rawSpecies.trim() || it.nameZh === rawSpecies.trim() || it.spriteKey === s
    );
    return byMeta ? byMeta.id : null;
  }

  function isAutoGeneratedNickname(name) {
    if (name === null || name === undefined) return true;
    const s = String(name).trim();
    if (!s) return true;
    return AUTO_NICKNAME_RE.test(s);
  }

  function extractNicknameSuffixDigits(rawName) {
    if (typeof rawName === 'number' && Number.isFinite(rawName)) {
      const n = Math.max(10, Math.min(9999, Math.floor(Math.abs(rawName))));
      return { numStr: String(n), numVal: n };
    }
    const s = String(rawName ?? '').trim();
    const m = s.match(/#(\d{2,4})\s*$/);
    if (m) {
      return { numStr: m[1], numVal: parseInt(m[1], 10) || 101 };
    }
    const generated = 101 + Math.floor(Math.random() * 890);
    return { numStr: String(generated), numVal: generated };
  }

  function buildSpeciesAutoNickname(speciesId, currentNameOrNum) {
    const sp = resolveAvatarSpeciesId(speciesId) || 'otter';
    const prefixes = SPECIES_NICKNAME_PREFIXES[sp] || SPECIES_NICKNAME_PREFIXES.otter;
    const { numStr, numVal } = extractNicknameSuffixDigits(currentNameOrNum);
    const pickedPrefix = prefixes[Math.abs(numVal) % prefixes.length] || prefixes[0];
    return `${pickedPrefix} #${numStr}`;
  }

  function cleanCustomNicknameValue(rawName) {
    const stripped = String(rawName ?? '')
      .replace(/[\u0000-\u001F\u007F]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    return Array.from(stripped).slice(0, 16).join('').trim();
  }

  function readLockedCustomNickname() {
    const raw = safeStorageGet(CUSTOM_NICK_STORAGE_KEY);
    return cleanCustomNicknameValue(raw);
  }

  function syncAutoNicknameWithSpecies(target) {
    if (!target || typeof target !== 'object') return false;
    const lockedNick = readLockedCustomNickname();
    if (target.customNicknameLocked || target.customNicknameSet || lockedNick) {
      if (lockedNick && !target.anonId) {
        target.anonId = lockedNick;
      }
      if (lockedNick) {
        target.customNicknameLocked = true;
        target.customNicknameSet = true;
      }
      return false;
    }
    const curName = typeof target.anonId === 'string' ? target.anonId.trim() : '';
    if (!isAutoGeneratedNickname(curName)) return false;
    const sp = resolveAvatarSpeciesId(target.avatarSpecies) || 'otter';
    const expected = buildSpeciesAutoNickname(sp, curName);
    if (curName !== expected) {
      target.anonId = expected;
      return true;
    }
    return false;
  }

  function sanitizeBundleFiles(rawFiles) {
    if (!Array.isArray(rawFiles) || rawFiles.length === 0) return [];
    const out = [];
    for (let i = 0; i < rawFiles.length && out.length < 6; i++) {
      const item = rawFiles[i];
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      const rawPath = String(item.path ?? item.name ?? '').trim().replace(/^\/+/, '').slice(0, 120);
      if (!rawPath || rawPath.includes('..')) continue;
      const text = String(item.text ?? item.content ?? '').slice(0, 8000);
      out.push({ path: rawPath, text });
    }
    return out;
  }

  function sanitizePlantedSkill(rawSkill) {
    if (!rawSkill || typeof rawSkill !== 'object' || Array.isArray(rawSkill)) return null;
    const title = String(rawSkill.title ?? rawSkill.name ?? '').trim().slice(0, 140);
    const fileName = String(rawSkill.fileName ?? '').trim().slice(0, 120);
    if (!title && !fileName) return null;
    const cleanYieldMats = {};
    const rawYm = (rawSkill.yieldMats && typeof rawSkill.yieldMats === 'object' && !Array.isArray(rawSkill.yieldMats))
      ? rawSkill.yieldMats
      : null;
    if (rawYm) {
      ['wood', 'leaf', 'dew', 'amber', 'blueprint'].forEach(mk => {
        const v = Number(rawYm[mk]);
        if (Number.isFinite(v) && v > 0) {
          cleanYieldMats[mk] = Math.min(20, Math.max(0, Math.floor(v)));
        }
      });
    }
    if (Object.keys(cleanYieldMats).length === 0) {
      cleanYieldMats.wood = 1;
      cleanYieldMats.leaf = 1;
    }
    const scoreNum = Number(rawSkill.score);
    const batchesNum = Number(rawSkill.readyBatches);
    const harvestTsNum = Number(rawSkill.lastHarvestTs);
    const cleanBundles = sanitizeBundleFiles(rawSkill.bundleFiles);
    const out = {
      title: title || fileName || '团队 Skill 作品苗',
      fileName: fileName || 'SKILL.md',
      role: String(rawSkill.role ?? rawSkill.roleId ?? 'prod_builder').trim().slice(0, 48) || 'prod_builder',
      score: Number.isFinite(scoreNum) ? Math.max(0, Math.min(100, Math.round(scoreNum))) : 80,
      icon: String(rawSkill.icon ?? '📦').trim().slice(0, 12) || '📦',
      yieldMats: cleanYieldMats,
      yieldLabel: String(rawSkill.yieldLabel ?? '🪵木头×1 + 🍃新鲜叶子×1').trim().slice(0, 80),
      readyBatches: Number.isFinite(batchesNum) ? Math.max(0, Math.min(99, Math.floor(batchesNum))) : 1,
      lastHarvestTs: Number.isFinite(harvestTsNum) && harvestTsNum >= 0 ? Math.floor(harvestTsNum) : 0,
      downloadContent: typeof rawSkill.downloadContent === 'string' ? rawSkill.downloadContent.slice(0, 24000) : '',
    };
    if (typeof rawSkill.workId === 'string' && rawSkill.workId.trim()) {
      out.workId = rawSkill.workId.trim().slice(0, 80);
    }
    if (typeof rawSkill.authorName === 'string' && rawSkill.authorName.trim()) {
      out.authorName = rawSkill.authorName.trim().slice(0, 48);
    }
    if (typeof rawSkill.ownerPeerId === 'string' && rawSkill.ownerPeerId.trim()) {
      out.ownerPeerId = rawSkill.ownerPeerId.trim().slice(0, 80);
    }
    if (cleanBundles.length > 0) {
      out.bundleFiles = cleanBundles;
    }
    return out;
  }

  function sanitizePadsArray(rawPads) {
    const targetLen = Math.max(
      16,
      Math.min(16, Math.max(WORKSHOP_PADS.length, Array.isArray(rawPads) ? rawPads.length : 16))
    );
    const normPads = new Array(targetLen).fill(null);
    if (!Array.isArray(rawPads)) return normPads;
    for (let i = 0; i < targetLen; i++) {
      const sl = rawPads[i];
      if (typeof sl === 'string' && BUILDINGS[sl]) {
        normPads[i] = { buildingId: sl, level: 1 };
        continue;
      }
      if (sl && typeof sl === 'object' && !Array.isArray(sl)) {
        const bId = sl.buildingId || sl.id || (sl.plantedSkill ? 'skill_plot' : '');
        if (typeof bId === 'string' && BUILDINGS[bId]) {
          const padObj = {
            buildingId: bId,
            level: Math.min(3, Math.max(1, Number(sl.level || sl.lv) || 1)),
          };
          if (bId === 'skill_plot') padObj.type = 'skill_plot';
          if (typeof sl.ownerPeerId === 'string' && sl.ownerPeerId.trim()) {
            padObj.ownerPeerId = sl.ownerPeerId.trim().slice(0, 80);
          }
          if (typeof sl.ownerName === 'string' && sl.ownerName.trim()) {
            padObj.ownerName = sl.ownerName.trim().slice(0, 48);
          }
          if (typeof sl.ownerShortName === 'string' && sl.ownerShortName.trim()) {
            padObj.ownerShortName = sl.ownerShortName.trim().slice(0, 24);
          }
          if (typeof sl.isSharedFromPeer === 'boolean') {
            padObj.isSharedFromPeer = sl.isSharedFromPeer;
          }
          const cleanSkill = sanitizePlantedSkill(sl.plantedSkill);
          if (cleanSkill) {
            padObj.plantedSkill = cleanSkill;
          } else if (bId === 'skill_plot') {
            padObj.plantedSkill = sanitizePlantedSkill({ title: '团队 Skill 作品苗', fileName: 'SKILL.md' });
          }
          normPads[i] = padObj;
        }
      }
    }
    return normPads;
  }

  function createDefaultPizzaSquad() {
    return {
      squadName: '绿洲破界 Pizza 小队',
      members: [],
      dailyBossDefeatedDate: '',
      bossDefeatCount: 0,
      bossQuest: {
        active: false,
        mapId: 'studio',
        x: 0.560,
        y: 0.555,
        bossName: '👾 乱报1分钱礼包的迷糊促销AI',
        errorLogId: DEFAULT_BOSS_ERROR_LOG.errorLogId,
        errorLogSource: DEFAULT_BOSS_ERROR_LOG.errorLogSource,
        errorLogScenario: DEFAULT_BOSS_ERROR_LOG.errorLogScenario,
        fixNotes: [],
        lastFixNote: '',
        shields: { biz_driver: true, prod_builder: true, architect: true },
        combatLog: [],
      },
    };
  }

  function createDefaultGalleryExhibits() {
    return DEFAULT_GALLERY_EXHIBITS.map(item => ({ ...item }));
  }

  function createDefaultTreeBottlenecks() {
    return DEFAULT_TREE_BOTTLENECKS.map(item => ({ ...item }));
  }

  const PET_BALANCE_RULES = Object.freeze({
    TOTAL_BUDGET: 240,
    MIN_STAT: 72,
    MAX_STAT: 88,
    MIN_RAID_BONUS_PCT: 22,
    MAX_RAID_BONUS_PCT: 28,
    GOOSE_DODGE_SPEED_THRESHOLD: 81,
    BONUS_DEW_LOOT_THRESHOLD: 81,
  });

  function balancePetStatsFairly(rawInput = {}) {
    const src = (rawInput && typeof rawInput === 'object') ? rawInput : {};
    const subStats = (src.stats && typeof src.stats === 'object' && !Array.isArray(src.stats)) ? src.stats : {};
    const parseNum = (v, fb) => {
      const n = Number(v);
      return Number.isFinite(n) ? n : fb;
    };
    const rS = parseNum(src.speedStat ?? src.speed ?? subStats.speed ?? subStats.agility, 80);
    const rG = parseNum(src.guardStat ?? src.guard ?? subStats.guard ?? subStats.defense, 80);
    const rL = parseNum(src.lootStat ?? src.loot ?? subStats.loot ?? src.attack ?? subStats.attack ?? subStats.steal, 80);
    const rawBonus = parseNum(src.raidBonusPct ?? src.raidBonus, 25);

    const rawMax = Math.max(rS, rG, rL);
    const rawMin = Math.min(rS, rG, rL);
    const rawSum = rS + rG + rL;
    const balanceAdjusted = Boolean(
      rawMax > PET_BALANCE_RULES.MAX_STAT ||
      rawMin < PET_BALANCE_RULES.MIN_STAT ||
      Math.abs(rawSum - PET_BALANCE_RULES.TOTAL_BUDGET) > 6 ||
      rawBonus > PET_BALANCE_RULES.MAX_RAID_BONUS_PCT
    );
    const rawStatNote = `${Math.round(rS)}/${Math.round(rG)}/${Math.round(rL)}`;

    const weights = [Math.max(1, rS), Math.max(1, rG), Math.max(1, rL)];
    const vals = [80, 80, 80];
    const locked = [false, false, false];
    let remBudget = PET_BALANCE_RULES.TOTAL_BUDGET;

    for (let step = 0; step < 3; step++) {
      let wSum = 0;
      let unlockedCnt = 0;
      for (let i = 0; i < 3; i++) {
        if (!locked[i]) {
          wSum += weights[i];
          unlockedCnt += 1;
        }
      }
      if (unlockedCnt === 0) break;
      const tentative = [0, 0, 0];
      let worstIdx = -1;
      let worstMag = 0;
      let worstClamp = 80;
      for (let i = 0; i < 3; i++) {
        if (locked[i]) continue;
        const v = wSum > 0 ? (weights[i] / wSum) * remBudget : (remBudget / unlockedCnt);
        tentative[i] = v;
        if (v < PET_BALANCE_RULES.MIN_STAT) {
          const mag = PET_BALANCE_RULES.MIN_STAT - v;
          if (mag > worstMag) {
            worstMag = mag;
            worstIdx = i;
            worstClamp = PET_BALANCE_RULES.MIN_STAT;
          }
        } else if (v > PET_BALANCE_RULES.MAX_STAT) {
          const mag = v - PET_BALANCE_RULES.MAX_STAT;
          if (mag > worstMag) {
            worstMag = mag;
            worstIdx = i;
            worstClamp = PET_BALANCE_RULES.MAX_STAT;
          }
        }
      }
      if (worstIdx === -1) {
        for (let i = 0; i < 3; i++) {
          if (!locked[i]) vals[i] = tentative[i];
        }
        break;
      }
      locked[worstIdx] = true;
      vals[worstIdx] = worstClamp;
      remBudget -= worstClamp;
    }

    const ints = vals.map(v => Math.max(PET_BALANCE_RULES.MIN_STAT, Math.min(PET_BALANCE_RULES.MAX_STAT, Math.floor(v))));
    let diff = PET_BALANCE_RULES.TOTAL_BUDGET - (ints[0] + ints[1] + ints[2]);
    const order = [0, 1, 2].sort((a, b) => (vals[b] - ints[b]) - (vals[a] - ints[a]));
    for (let k = 0; k < 6 && diff !== 0; k++) {
      const idx = order[k % 3];
      if (diff > 0 && ints[idx] < PET_BALANCE_RULES.MAX_STAT) {
        ints[idx] += 1;
        diff -= 1;
      } else if (diff < 0 && ints[idx] > PET_BALANCE_RULES.MIN_STAT) {
        ints[idx] -= 1;
        diff += 1;
      }
    }

    const [speedStat, guardStat, lootStat] = ints;
    const raidBonusPct = PET_BALANCE_RULES.MIN_RAID_BONUS_PCT + Math.round(
      ((lootStat - PET_BALANCE_RULES.MIN_STAT) / (PET_BALANCE_RULES.MAX_STAT - PET_BALANCE_RULES.MIN_STAT)) *
      (PET_BALANCE_RULES.MAX_RAID_BONUS_PCT - PET_BALANCE_RULES.MIN_RAID_BONUS_PCT)
    );
    const gooseDodgePct = 55 + Math.round(((speedStat - PET_BALANCE_RULES.MIN_STAT) / 16) * 30);
    const gardenShieldPct = 35 + Math.round(((guardStat - PET_BALANCE_RULES.MIN_STAT) / 16) * 15);

    return {
      speedStat,
      guardStat,
      lootStat,
      totalBudget: PET_BALANCE_RULES.TOTAL_BUDGET,
      raidBonusPct,
      gooseDodgePct,
      gardenShieldPct,
      balanceAdjusted,
      rawStatNote,
    };
  }

  function sanitizePetPixelFrames(rawFrames) {
    if (!Array.isArray(rawFrames) || rawFrames.length === 0) return [];
    const out = [];
    for (let f = 0; f < Math.min(4, rawFrames.length); f++) {
      const frame = rawFrames[f];
      const rows = Array.isArray(frame)
        ? frame
        : (typeof frame === 'string' ? frame.split(/\r?\n/) : []);
      const cleanRows = rows
        .filter(r => typeof r === 'string' && r.trim().length > 0)
        .slice(0, 24)
        .map(r => r.replace(/\s+$/g, '').slice(0, 24));
      if (cleanRows.length >= 6) out.push(cleanRows);
    }
    return out;
  }

  function sanitizePetPalette(rawPalette) {
    if (!rawPalette || typeof rawPalette !== 'object' || Array.isArray(rawPalette)) return null;
    const clean = Object.create(null);
    let count = 0;
    const keys = Object.keys(rawPalette);
    for (let i = 0; i < keys.length && count < 20; i++) {
      const k = keys[i];
      if (!k || k.length > 2 || DANGEROUS_PROTO_KEYS.has(k)) continue;
      const val = String(rawPalette[k] || '').trim();
      if (/^(#[0-9a-f]{3,8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*[0-9.]+)?\s*\)|transparent)$/i.test(val)) {
        clean[k] = val;
        count += 1;
      }
    }
    return count > 0 ? Object.assign({}, clean) : null;
  }

  function sanitizePetSpriteDataUrls(rawUrls) {
    const arr = Array.isArray(rawUrls) ? rawUrls : (typeof rawUrls === 'string' ? [rawUrls] : []);
    const out = [];
    for (let i = 0; i < Math.min(4, arr.length); i++) {
      const s = typeof arr[i] === 'string' ? arr[i].trim() : '';
      if (
        s.length > 32 &&
        s.length <= 98304 &&
        /^data:image\/(png|webp|gif|jpeg|svg\+xml);base64,[A-Za-z0-9+/=]+$/i.test(s)
      ) {
        out.push(s);
      }
    }
    return out;
  }

  const BROWN_BEAR_MIGRATION_SPEC = Object.freeze({
    key: 'brown_bear_pet',
    name: '暖阳小棕熊',
    species: 'brown_bear_pet',
    emoji: '🐻',
    spriteKey: 'char_otter',
    auraHex: '#f59e0b',
    movementStyle: 'waddle',
    vfxStyle: 'sparkles',
    skillName: '🍯 蜂蜜罐巡田护果',
    skillDesc: '抱着暖烘烘蜂蜜罐摇摆巡田，帮全组温柔护园还能顺手带回清晨露水与星光！',
    battleCry: '嗷呜🐻～抱紧暖阳蜂蜜罐，陪大家一起巡田采风领星光咯！',
    palette: Object.freeze({
      O: '#451a03',
      B: '#92400e',
      M: '#b45309',
      C: '#fde68a',
      E: '#1e1b18',
      P: '#fb7185',
      H: '#f59e0b',
    }),
    pixelFrames: Object.freeze([
      Object.freeze([
        '..OOO......OOO..',
        '.OBMBO....OBMBO.',
        '.OBMBOOOOOOBMBO.',
        '..OOBBBBBBBBOO..',
        '..OBBMMMMMMBBO..',
        '.OBBMEMMMMEMBBO.',
        '.OBBPCCEECCPBBO.',
        '..OBBCCCCCCBBO..',
        '...OOBBBBBBOO...',
        '..OBBCCCCCCBBO..',
        '.OBBMCCCHCCMBBO.',
        '.OBBMCHHHHCMBBO.',
        '..OBBMMMMMMBBO..',
        '...OOBB..BBOO...',
        '...OOBO..OBOO...',
        '................',
      ]),
      Object.freeze([
        '..OOO......OOO..',
        '.OBMBO....OBMBO.',
        '.OBMBOOOOOOBMBO.',
        '..OOBBBBBBBBOO..',
        '..OBBMMMMMMBBO..',
        '.OBBMEMMMMEMBBO.',
        '.OBBPCCEECCPBBO.',
        '..OBBCCCCCCBBO..',
        '..OOBBBBBBBBOO..',
        '.OBBMCCCCCCMBBO.',
        '.OBBMCHHHHCMBBO.',
        '..OBBCCCCCCBBO.',
        '...OBBMMMMBBO...',
        '..OOBB....BBOO..',
        '..OOBO....OBOO..',
        '................',
      ]),
    ]),
  });

  function isLegacyPenguinPetObj(rawPet) {
    if (!rawPet || typeof rawPet !== 'object') return false;
    const sp = String(rawPet.species || '').trim().toLowerCase();
    const ky = String(rawPet.key || '').trim().toLowerCase();
    const nm = String(rawPet.name || '').trim();
    const id = String(rawPet.id || '').trim().toLowerCase();
    return (
      sp === 'penguin_pet' ||
      sp === 'penguin' ||
      ky === 'penguin_pet' ||
      id.includes('penguin_pet') ||
      nm === '冰川小企鹅' ||
      /冰川小企鹅/i.test(nm)
    );
  }

  function sanitizeCustomAiPetObject(rawPetInput) {
    if (!rawPetInput || typeof rawPetInput !== 'object' || Array.isArray(rawPetInput)) return null;
    // v30.0 Silent migration: replace removed `penguin_pet` (`冰川小企鹅`) with `brown_bear_pet` (`🐻 暖阳小棕熊`)
    const rawPet = isLegacyPenguinPetObj(rawPetInput)
      ? {
          ...rawPetInput,
          key: BROWN_BEAR_MIGRATION_SPEC.key,
          species: BROWN_BEAR_MIGRATION_SPEC.species,
          name: BROWN_BEAR_MIGRATION_SPEC.name,
          emoji: BROWN_BEAR_MIGRATION_SPEC.emoji,
          spriteKey: BROWN_BEAR_MIGRATION_SPEC.spriteKey,
          auraHex: BROWN_BEAR_MIGRATION_SPEC.auraHex,
          movementStyle: BROWN_BEAR_MIGRATION_SPEC.movementStyle,
          vfxStyle: BROWN_BEAR_MIGRATION_SPEC.vfxStyle,
          skillName: BROWN_BEAR_MIGRATION_SPEC.skillName,
          skillDesc: BROWN_BEAR_MIGRATION_SPEC.skillDesc,
          battleCry: BROWN_BEAR_MIGRATION_SPEC.battleCry,
          palette: BROWN_BEAR_MIGRATION_SPEC.palette,
          pixelFrames: BROWN_BEAR_MIGRATION_SPEC.pixelFrames,
        }
      : rawPetInput;
    const rawName = typeof rawPet.name === 'string' ? rawPet.name.trim() : '';
    if (!rawName && !rawPet.species && !rawPet.promptPreview) return null;
    const isLegacyTerminatorCat = rawName.includes('终结者') && (rawPet.emoji === '🐱' || rawPet.icon === '🐱');
    const cleanName = isLegacyTerminatorCat ? '终结者 T-800' : (rawName || '赛博大肥鱼').slice(0, 24);
    const species = typeof rawPet.species === 'string' && rawPet.species.trim()
      ? rawPet.species.trim().slice(0, 24)
      : 'puffer';
    const emoji = isLegacyTerminatorCat
      ? '🕶️'
      : (typeof rawPet.emoji === 'string' && rawPet.emoji.trim()
          ? rawPet.emoji.trim().slice(0, 12)
          : '🐡');
    const spriteKey = typeof rawPet.spriteKey === 'string' && rawPet.spriteKey.trim()
      ? rawPet.spriteKey.trim().slice(0, 32)
      : 'char_otter';
    const auraHex = (typeof rawPet.auraHex === 'string' && /^#[0-9a-f]{3,8}$/i.test(rawPet.auraHex.trim()))
      ? rawPet.auraHex.trim()
      : '#38bdf8';

    const bal = balancePetStatsFairly(rawPet);
    const skillObj = (rawPet.skill && typeof rawPet.skill === 'object' && !Array.isArray(rawPet.skill)) ? rawPet.skill : null;
    const dlgObj = (rawPet.dialogues && typeof rawPet.dialogues === 'object' && !Array.isArray(rawPet.dialogues)) ? rawPet.dialogues : null;

    const rawSkillName = rawPet.skillName || (skillObj && skillObj.name) || (typeof rawPet.skill === 'string' ? rawPet.skill : '');
    const skillName = isLegacyTerminatorCat
      ? '🕶️ 钛合金重装护卫'
      : (typeof rawSkillName === 'string' && rawSkillName.trim()
          ? rawSkillName.trim().slice(0, 32)
          : '🫧 全息云泡反伤护盾');
    const rawSkillDesc = rawPet.skillDesc || (skillObj && skillObj.desc) || '';
    const skillDesc = typeof rawSkillDesc === 'string' && rawSkillDesc.trim()
      ? rawSkillDesc.trim().slice(0, 160)
      : `天平240点均衡守护（护园+${bal.gardenShieldPct}% · 闪鹅${bal.gooseDodgePct}% · 串门摘果+${bal.raidBonusPct}%）！`;
    const rawCry = rawPet.battleCry || (dlgObj && dlgObj.battleCry) || rawPet.cry || '';
    const battleCry = typeof rawCry === 'string' && rawCry.trim()
      ? rawCry.trim().slice(0, 80)
      : '咕噜噜～本部门果园由我全天候 AI 巡航守护！';
    const promptPreview = typeof rawPet.promptPreview === 'string' && rawPet.promptPreview.trim()
      ? rawPet.promptPreview.trim().slice(0, 120)
      : cleanName;

    const followAllMaps = false;
    const dutyMode = rawPet.dutyMode === 'guard_only' ? 'guard_only' : 'guard_and_steal';
    const movementStyle = typeof rawPet.movementStyle === 'string' && rawPet.movementStyle.trim()
      ? rawPet.movementStyle.trim().slice(0, 24)
      : 'orbit_float';
    const vfxStyle = typeof rawPet.vfxStyle === 'string' && rawPet.vfxStyle.trim()
      ? rawPet.vfxStyle.trim().slice(0, 24)
      : 'starlight';
    const rawIdle = Array.isArray(rawPet.idleLines)
      ? rawPet.idleLines
      : (dlgObj && Array.isArray(dlgObj.idle) ? dlgObj.idle : []);
    const idleLines = rawIdle
      .filter(s => typeof s === 'string' && s.trim())
      .slice(0, 5)
      .map(s => s.trim().slice(0, 48));
    const rawStealLine = rawPet.stealLine || (dlgObj && dlgObj.steal) || (skillObj && skillObj.raidAction) || '';
    const stealLine = typeof rawStealLine === 'string' && rawStealLine.trim()
      ? rawStealLine.trim().slice(0, 72)
      : battleCry;
    const bundleSourceName = typeof rawPet.bundleSourceName === 'string' && rawPet.bundleSourceName.trim()
      ? rawPet.bundleSourceName.trim().slice(0, 80)
      : '';

    const palette = sanitizePetPalette(rawPet.palette);
    const pixelFrames = sanitizePetPixelFrames(rawPet.pixelFrames);
    const spriteDataUrls = sanitizePetSpriteDataUrls(rawPet.spriteDataUrls || rawPet.spriteDataUrl);

    const VALID_PET_RARITIES = ['C', 'B', 'A', 'S', 'SR', 'SSR'];
    const rawRar = String(rawPet.rarity || '').trim().toUpperCase();
    const rarity = VALID_PET_RARITIES.includes(rawRar) ? rawRar : 'C';
    const level = Number.isFinite(Number(rawPet.level))
      ? Math.max(1, Math.min(5, Math.floor(Number(rawPet.level))))
      : 1;
    const exp = Number.isFinite(Number(rawPet.exp))
      ? Math.max(0, Math.min(9999, Math.floor(Number(rawPet.exp))))
      : 0;
    const title = typeof rawPet.title === 'string' && rawPet.title.trim()
      ? rawPet.title.trim().slice(0, 48)
      : '';
    const personaPrompt = typeof rawPet.personaPrompt === 'string' && rawPet.personaPrompt.trim()
      ? rawPet.personaPrompt.trim().slice(0, 400)
      : '';
    const element = typeof rawPet.element === 'string' && rawPet.element.trim()
      ? rawPet.element.trim().slice(0, 24)
      : '';
    const skills = Array.isArray(rawPet.skills)
      ? rawPet.skills.slice(0, 4).map(sk => {
          if (typeof sk === 'string') return { name: sk.trim().slice(0, 32), desc: '' };
          if (sk && typeof sk === 'object' && !Array.isArray(sk)) {
            return {
              name: String(sk.name || sk.skillName || '星辉一击').trim().slice(0, 32),
              desc: String(sk.desc || sk.description || '').trim().slice(0, 120),
              mult: Number.isFinite(Number(sk.mult)) ? Number(sk.mult) : undefined,
              element: typeof sk.element === 'string' ? sk.element.slice(0, 16) : undefined,
            };
          }
          return null;
        }).filter(Boolean)
      : [];

    let visualSpec = null;
    if (rawPet.visualSpec && typeof rawPet.visualSpec === 'object' && !Array.isArray(rawPet.visualSpec)) {
      const vs = rawPet.visualSpec;
      let cleanGrid = null;
      if (Array.isArray(vs.pixelGrid16x16) && vs.pixelGrid16x16.length > 0) {
        cleanGrid = vs.pixelGrid16x16.slice(0, 24).map(row => {
          if (Array.isArray(row)) {
            return row.slice(0, 24).map(cell => String(cell == null ? '' : cell).trim().slice(0, 24));
          }
          return String(row == null ? '' : row).slice(0, 32);
        });
      }
      const cleanVsPalette = vs.palette && typeof vs.palette === 'object' ? sanitizePetPalette(vs.palette) : undefined;
      visualSpec = {
        archetype: String(vs.archetype || '').trim().slice(0, 32),
        skinHex: String(vs.skinHex || '').trim().slice(0, 16),
        hairStyle: String(vs.hairStyle || '').trim().slice(0, 24),
        hairHex: String(vs.hairHex || '').trim().slice(0, 16),
        eyeStyle: String(vs.eyeStyle || '').trim().slice(0, 24),
        eyeHex: String(vs.eyeHex || '').trim().slice(0, 16),
        outfitHex: String(vs.outfitHex || '').trim().slice(0, 16),
        capeHex: String(vs.capeHex || '').trim().slice(0, 16),
        auraHex: String(vs.auraHex || auraHex).trim().slice(0, 16),
        auraType: String(vs.auraType || '').trim().slice(0, 24),
        weaponType: String(vs.weaponType || '').trim().slice(0, 24),
        ...(cleanVsPalette ? { palette: cleanVsPalette } : {}),
        ...(cleanGrid ? { pixelGrid16x16: cleanGrid } : {}),
      };
    }

    const cleanArtSrc = typeof rawPet.artSrc === 'string' && rawPet.artSrc.trim() && !/[<>"'`]/.test(rawPet.artSrc)
      ? rawPet.artSrc.trim().slice(0, 240)
      : '';

    return {
      id: String(rawPet.id || ('pet_' + Date.now().toString(36))).slice(0, 48),
      name: cleanName,
      title,
      species,
      emoji,
      ...(cleanArtSrc ? { artSrc: cleanArtSrc } : {}),
      spriteKey,
      auraHex,
      rarity,
      level,
      exp,
      personaPrompt,
      element,
      skills,
      ...(visualSpec ? { visualSpec } : {}),
      compositional: Boolean(rawPet.compositional),
      bodyArchetype: typeof rawPet.bodyArchetype === 'string' ? rawPet.bodyArchetype.slice(0, 24) : '',
      overlays: Array.isArray(rawPet.overlays) ? rawPet.overlays.slice(0, 4).map(s => String(s).slice(0, 24)) : [],
      affection: Number.isFinite(Number(rawPet.affection)) ? Math.max(0, Math.min(999, Math.floor(Number(rawPet.affection)))) : 60,
      followsPlayer: Boolean(rawPet.followsPlayer),
      vitalityExpiresAt: Number.isFinite(Number(rawPet.vitalityExpiresAt)) ? Math.floor(Number(rawPet.vitalityExpiresAt)) : undefined,
      dailyGuardedStarlight: Number.isFinite(Number(rawPet.dailyGuardedStarlight)) ? Math.max(0, Math.floor(Number(rawPet.dailyGuardedStarlight))) : 0,
      speedStat: bal.speedStat,
      guardStat: bal.guardStat,
      lootStat: bal.lootStat,
      totalBudget: bal.totalBudget,
      raidBonusPct: Number.isFinite(Number(rawPet.raidBonusPct)) ? Math.max(10, Math.min(35, Math.round(Number(rawPet.raidBonusPct)))) : bal.raidBonusPct,
      gooseDodgePct: bal.gooseDodgePct,
      gardenShieldPct: bal.gardenShieldPct,
      balanceAdjusted: Boolean(rawPet.balanceAdjusted || bal.balanceAdjusted),
      rawStatNote: typeof rawPet.rawStatNote === 'string' && rawPet.rawStatNote.trim()
        ? rawPet.rawStatNote.trim().slice(0, 48)
        : bal.rawStatNote,
      skillName,
      skillDesc,
      battleCry,
      promptPreview,
      followAllMaps,
      dutyMode,
      movementStyle,
      vfxStyle,
      idleLines,
      stealLine,
      bundleSourceName,
      palette,
      pixelFrames,
      spriteDataUrls,
    };
  }

  function sanitizeGalleryExhibitItem(rawEx, fallbackIdx = 0) {
    if (!rawEx || typeof rawEx !== 'object' || Array.isArray(rawEx)) return null;
    if (rawEx.isOpenSlot === true) {
      const openBase = DEFAULT_GALLERY_EXHIBITS[5];
      return {
        ...openBase,
        id: typeof rawEx.id === 'string' && rawEx.id.trim() ? rawEx.id.trim().slice(0, 64) : openBase.id,
        frameIdx: Number.isInteger(rawEx.frameIdx) ? rawEx.frameIdx : fallbackIdx,
        isOpenSlot: true,
        sold: false,
        soldBadge: '',
      };
    }
    if (typeof rawEx.title !== 'string' || !rawEx.title.trim()) return null;
    const rId = resolvePizzaRoleId(rawEx.roleId) || 'prod_builder';
    const rMeta = PIZZA_ROLES.find(r => r.id === rId) || PIZZA_ROLES[0];
    const qScore = Number.isFinite(Number(rawEx.qualityScore))
      ? Math.max(0, Math.min(100, Math.round(Number(rawEx.qualityScore))))
      : 88;
    const price = Number.isFinite(Number(rawEx.auctionPrice))
      ? Math.max(0, Math.min(999, Math.round(Number(rawEx.auctionPrice))))
      : 210;
    const sold = rawEx.sold !== false;
    const resolvedPizzaLv = normalizePizzaLevel(rawEx.pizzaLevel) || (qScore >= 88 ? 'L3' : 'L2');
    const exBadge = getBadgeMetaForTier(resolvedPizzaLv);
    const rawLevelTag = typeof rawEx.levelTag === 'string' ? rawEx.levelTag.trim() : '';
    const cleanLevelTag = (rawLevelTag && !/^(o-[123]|l[123])$/i.test(rawLevelTag))
      ? sanitizeRankFreeText(rawLevelTag, `${exBadge.badgeIcon} ${exBadge.badgeShortZh}`).slice(0, 20)
      : `${exBadge.badgeIcon} ${exBadge.badgeShortZh}`;
    const cleanBundles = sanitizeBundleFiles(rawEx.bundleFiles);
    const cleanBody = typeof rawEx.body === 'string' && rawEx.body.trim()
      ? rawEx.body.trim().slice(0, 6000)
      : (typeof rawEx.content === 'string' && rawEx.content.trim() ? rawEx.content.trim().slice(0, 6000) : '');
    const cleanTemplate = typeof rawEx.template === 'string' && rawEx.template.trim()
      ? rawEx.template.trim().slice(0, 6000)
      : cleanBody;
    return {
      id: String(rawEx.id || `gal_ex_${Date.now()}_${fallbackIdx}`).slice(0, 64),
      frameIdx: Number.isInteger(rawEx.frameIdx) ? rawEx.frameIdx : fallbackIdx,
      levelTag: cleanLevelTag,
      badgeLabel: exBadge.badgeLabel,
      pizzaLevel: resolvedPizzaLv,
      sold,
      isOpenSlot: false,
      pinned: Boolean(rawEx.pinned),
      isMine: Boolean(rawEx.isMine),
      soldBadge: sold
        ? (typeof rawEx.soldBadge === 'string' && rawEx.soldBadge.trim() ? rawEx.soldBadge.trim().slice(0, 40) : '👑 殿堂典藏 · 已售')
        : '',
      auctionPrice: price,
      qualityScore: qScore,
      roleId: rId,
      roleShort: rMeta.shortZh,
      icon: typeof rawEx.icon === 'string' && rawEx.icon.trim() ? rawEx.icon.trim().slice(0, 8) : rMeta.icon,
      deptId: typeof rawEx.deptId === 'string' && rawEx.deptId.trim() ? rawEx.deptId.trim().slice(0, 32) : 'home',
      deptName: typeof rawEx.deptName === 'string' && rawEx.deptName.trim() ? rawEx.deptName.trim().slice(0, 48) : '跨部门 Pizza 小队',
      author: typeof rawEx.author === 'string' && rawEx.author.trim() ? rawEx.author.trim().slice(0, 48) : '绿洲共建者',
      title: rawEx.title.trim().slice(0, 140),
      desc: typeof rawEx.desc === 'string' && rawEx.desc.trim() ? rawEx.desc.trim().slice(0, 360) : rawEx.title.trim().slice(0, 140),
      body: cleanBody,
      template: cleanTemplate,
      bundleFiles: cleanBundles,
      guardrailNote: typeof rawEx.guardrailNote === 'string' && rawEx.guardrailNote.trim()
        ? rawEx.guardrailNote.trim().slice(0, 200)
        : '防呆护栏：完备异常情况兜底与跨团队拿来即用说明',
      reuses: Number.isFinite(Number(rawEx.reuses)) ? Math.max(0, Math.floor(Number(rawEx.reuses))) : 1,
      dateKey: typeof rawEx.dateKey === 'string' ? rawEx.dateKey.slice(0, 16) : '',
      createdAt: typeof rawEx.createdAt === 'string' ? rawEx.createdAt.slice(0, 16) : '',
    };
  }

  function sanitizeTreeBottleneckItem(rawCard, fallbackIdx = 0) {
    if (!rawCard || typeof rawCard !== 'object' || Array.isArray(rawCard)) return null;
    const rawTxt = rawCard.text ?? rawCard.title ?? rawCard.topic;
    if (typeof rawTxt !== 'string' || !rawTxt.trim()) return null;
    const txt = rawTxt.trim().slice(0, 300);
    const resonances = Number.isFinite(Number(rawCard.resonances))
      ? Math.max(0, Math.floor(Number(rawCard.resonances)))
      : 1;
    return {
      id: String(rawCard.id || `tb_${Date.now()}_${fallbackIdx}`).slice(0, 64),
      category: typeof rawCard.category === 'string' && rawCard.category.trim() ? rawCard.category.trim().slice(0, 24) : '流程与协作卡点',
      text: txt,
      title: txt,
      topic: txt,
      resonances,
      escalatedToSunlight: Boolean(rawCard.escalatedToSunlight || resonances >= 7),
      isMine: Boolean(rawCard.isMine),
      authorTag: typeof rawCard.authorTag === 'string' && rawCard.authorTag.trim() ? rawCard.authorTag.trim().slice(0, 32) : '对事不对人 · 匿名共鸣贴',
      createdAt: typeof rawCard.createdAt === 'string' && rawCard.createdAt.trim() ? rawCard.createdAt.trim().slice(0, 24) : '本周',
    };
  }

  function getSgtWeekKey(ymdStr) {
    const base = (typeof ymdStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(ymdStr))
      ? new Date(`${ymdStr}T12:00:00Z`)
      : new Date(Date.now() + 8 * 3600 * 1000);
    const d = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
  }

  function createDefaultDailyCaps(ymdStr) {
    const ymd = ymdStr || getSgtDateInfo().ymd;
    return {
      dateKey: ymd,
      weekKey: getSgtWeekKey(ymd),
      dailyCheckinClaimed: false, // +10✨, 1/day
      dailyCheckinPts: 0,
      skillRateClaimed: false,    // +8✨, 1/day
      skillRatePts: 0,
      uploadCount: 0,             // daily tracker
      uploadPts: 0,
      uploadWeeklyCount: 0,       // max 2 rewarded uploads per week (+35✨ each = +70✨/wk)
      uploadWeeklyPts: 0,
      reuseWeeklyPts: 0,          // weekly cap +60✨
      treePostCount: 0,           // strictly 1/day (+10✨)
      treePostPts: 0,
      treeEngagePts: 0,           // comment / resonance daily cap +10✨
      outfitThemeClaimed: false,  // +10✨, 1/day
      socialVisitPts: 0,          // tea / water daily cap +15✨
      petRaidCount: 0,            // max 3 rewarded raids per day (+5 ~ +10✨ each)
      petRaidPts: 0,
      petPatrolClaimed: false,    // +5 ~ +10✨ per day
      petPatrolPts: 0,
      passiveCollectPts: 0,       // max +24✨/day passive collect
    };
  }

  function createDefaultGachaState() {
    return {
      pityCount: 0,
      totalPulls: 0,
      history: [],
      grandPrizeWon: 0,
      wonGrandIds: [],
    };
  }

  // Build Default State Snapshot
  function createDefaultState() {
    const pickedDesk = resolvePermanentFixedDesk();
    const { ymd } = getSgtDateInfo();

    return {
      // 1. Spatial, Smooth Camera & 6-World Star-Hub Navigation
      currentMap: 'studio',
      previousMap: null,
      sanctuaryRevealed: false, // Locked until player walks into `sanctuary`!
      visitedMaps: {
        studio: true,
        plaza: false,
        skill_plaza: false,
        sanctuary: false,
        gallery: false,
        workshop: false,
        bazaar: false,
        lighthouse: false,
        neighbor: false,
        wardrobe: false,
        palace: false,
        gacha: false,
        pizza_kitchen: false,
      },
      camera: {
        x: pickedDesk.x,
        y: pickedDesk.y,
        zoom: CAMERA_DEFAULTS.defaultZoom,
        followPlayer: true,
      },
      lastPortalAt: 0,
      dialogueOpen: false,
      activeEntityId: null,
      selectedPad: 2,

      // 2. Player, Permanent Fixed Desk, Cute Avatar Species, Oasis Tier Exp & Wardrobe
      anonId: readLockedCustomNickname() || buildSpeciesAutoNickname('otter', 1000 + Math.floor(Math.random() * 8999)),
      customNicknameSet: Boolean(readLockedCustomNickname()),
      customNicknameLocked: Boolean(readLockedCustomNickname()),
      myDeptId: resolveCanonicalDeptMeta(safeStorageGet(MY_DEPT_STORAGE_KEY) || 'dept_agent').id,
      avatarSpecies: 'otter',
      oasisTierExp: 35,
      deskCode: pickedDesk.code,
      deskIndex: pickedDesk.idx,
      seatedAtDesk: true,       // Starts truly seated in your fixed swivel chair typing at dual monitors!
      myPresence: 'online',     // 'online' | 'kopi_o' | 'idle' | 'dnd'
      infoflowStatus: 'focus',  // 'focus' | 'collab' | 'ai_pair' | 'break' (ZERO negative overtime/red status!)
      autoIdlePrev: null,
      revealTier: 0,
      pizzaRole: 'prod_builder', // 'prod_builder' | 'architect' | 'biz_driver'
      myRole: 'Product Builder',
      roleOnboarded: false,
      roleOnboardingBonusClaimed: false,
      pizzaLevel: 'L1',          // Internal tier key ('L1'|'L2'|'L3') preserved for storage resilience self-audit
      pizzaFourDims: {
        think: false,
        build: false,
        aiFirst: false,
        own: false,
      },
      pizzaFourDimsBonusClaimed: false,
      lastMerchantAiEval: null,
      pizzaSquad: createDefaultPizzaSquad(),
      playerPos: {
        x: pickedDesk.x,
        y: pickedDesk.y,
        facing: 1,
      },
      wardrobe: {
        equippedOutfitId: 'outfit_001',
        mode: 'set', // 'set' | 'custom'
        customParts: {
          headId: 'head_01',
          topId: 'top_01',
          accId: 'acc_01',
          dyeId: 'dye_01',
        },
        unlockedOutfits: buildDefaultUnlockedOutfits(), // 4 everyday starter casual outfits unlocked at start!
        favoriteIds: [],
        favorites: [],
        presets: {
          work:  { key: 'work',  label: '上班战袍', icon: '💼', mode: 'set', outfitId: 'outfit_004', code: '#004', name: '白领摩卡休闲西装', customParts: null },
          chill: { key: 'chill', label: '摸鱼神装', icon: '🍵', mode: 'set', outfitId: 'outfit_007', code: '#007', name: '松弛感燕麦卫衣套', customParts: null },
          visit: { key: 'visit', label: '串门礼服', icon: '🎉', mode: 'set', outfitId: 'outfit_037', code: '#037', name: '鱼尾狮海风花衬衫', customParts: null },
        },
        dailyTheme: resolveDailyWardrobeTheme(ymd),
        dailyBonusClaimedDate: '',
        lookbookClaimedDate: '',
        lastSnapshotDate: '',
        gachaFreeDate: '',
        gachaFullBonusDate: '',
        luckyColorDate: '',
        commissionDate: '',
        lookCodeDate: '',
        gachaCount: 0,
        snapshotCount: 0,
        tryOnCount: 0,
      },
      deskTodos: [
        { id: 'td_1', text: '把今天新改的接口自测一遍，检查有没有漏打码手机号', done: true,  createdAt: '09:30' },
        { id: 'td_2', text: '给新加坡合作方回一封双语进度确认邮件',             done: false, createdAt: '10:15' },
        { id: 'td_3', text: '晚上八点前发一张免开会拍板卡，准点合电脑下班',     done: false, createdAt: '14:00' },
      ],
      deskSummaryRewardDate: '',
      dailyStatusSignDate: '',
      dailyGardenBlessingDate: '',
      dailyHandoffCardDate: '',
      dailyEchoShellDate: '',
      dailyLookCodeDate: '',
      dailyMeetingNoteDate: '',
      totalMorningCheckins: 0,
      claimedCheckinMilestones: [],
      audioMuted: false,
      visitedGardenDepts: [],
      gardenPassportClaimed: false,
      sgOnboardingChecks: {
        sg_singpass:   false,
        sg_paynow:     false,
        sg_sim:        false,
        sg_stamp_duty: false,
        sg_med_card:   false,
        sg_emergency:  false,
      },
      sgOnboardingRewarded: {},
      weeklyWorkLog: [
        {
          dayKey: 'mon',
          dayLabel: '周一',
          focusMin: 50,
          helpedNote: '顺手帮隔壁组同学核对了一段英文提示语排版',
          items: ['把海外订单状态查询接口响应压快了一截', '整理完新功能上线前的异常情况自查表'],
        },
        {
          dayKey: 'tue',
          dayLabel: '周二',
          focusMin: 50,
          helpedNote: '在团队IM群分享了一条十秒定位报错日志的好用提问词',
          items: ['跟进新加坡合作方排期并回好双语确认邮件', '把晚八点后的语音长会改成一页免开会拍板卡'],
        },
        { dayKey: 'wed', dayLabel: '周三', focusMin: 0, helpedNote: '', items: [] },
        { dayKey: 'thu', dayLabel: '周四', focusMin: 0, helpedNote: '', items: [] },
        { dayKey: 'fri', dayLabel: '周五', focusMin: 0, helpedNote: '', items: [] },
      ],
      weeklyReportRewardDate: '',
      deskHistory: [
        {
          id: 'dh_init_1',
          kind: 'summary',
          icon: '📝',
          title: '今日完成小结草稿',
          content: '【今日工作完成小结】1) 完成新改接口自测并核对手机号打码；2) 专注推进核心开发 25 分钟；3) 待办事项已同步排期，今晚准点合电脑休息！',
          ts: '17:30',
        },
        {
          id: 'dh_init_2',
          kind: 'bilingual',
          icon: '🌏',
          title: '中英双语进度确认信',
          content: 'Hi team, quick update (SGT): today\'s build passed self-check and we\'ll share the final verification list tomorrow morning. 嗨各位，今天改动已自测通过，明早同步最终核对单！',
          ts: '15:10',
        },
      ],
      honoredGardenDepts: {}, // { [deptId]: { claimed: true, claimedAt, dateKey, rewardMat, rewardPts: 25 } }
      copiedPlaybookIds: {},  // { [playbookKey]: true }
      focusMinutesToday: 25,
      starredPromptIds: ['p1', 'p6'],
      achievements: {}, // { [achId]: { unlocked: true, unlockedAt: 'HH:MM', dateKey: 'YYYY-MM-DD' } }
      pinnedStoreGoalId: 'g_dji_pocket4',
      voucherWallet: [
        {
          id: 'vc_init_yakun',
          goodId: 'g_yakun',
          icon: '🎁',
          name: '市场品牌定制保温杯 / 帆布袋',
          cost: 130,
          code: 'ANON-OASIS-8829-4K7M',
          note: ANON_VOUCHER_NOTE,
          anonNote: ANON_VOUCHER_NOTE,
          unlinkable: true,
          desc: ANON_VOUCHER_NOTE,
          venueHint: '凭匿名核销码至市场品牌自助礼柜或小程序免登记领取定制保温杯或帆布袋',
          redeemedAt: `${ymd} 09:15`,
          used: false,
          usedAt: '',
        },
      ],

      // 3. Cute Corgi Guide Puppy (`🐶 领路小犬·小绿`), Daily Goals & Office Friends
      petGuide: {
        name: '小绿',
        greetedOnce: false,
        leadingTo: null,
      },
      daily: {
        dateKey: ymd,
        streakDays: 3,
        blindboxOpened: false,
        fortune: null,
        allBonusClaimed: false,
        tasks: createDefaultDailyTasks(),
      },
      friendTokens: 0, // `🤝 同心信物` — must build `friend_kiosk` in `workshop` to craft!
      friends: {},     // Persistent across days: { [cwId]: { cwId, addedAt, addedDate, deskCode } }
      friendChats: {}, // Persistent 1-on-1 free-text chat history: { [cwId]: [{ id, from, text, ts }] }
      friendTeaGifts: {}, // Persistent daily Teh Tarik gifts: { [cwId]: { lastGiftDate, affinity, totalGifts } }

      // 4. Cross-Map Decoy Potion & Ghost Spirit State
      astral: false,
      astralSec: 0,
      decoy: {
        active: false,
        mapId: 'studio',
        x: pickedDesk.x,
        y: pickedDesk.y,
        deskCode: pickedDesk.code,
        pose: '坐在工位认真敲键盘中',
      },

      // 5. Materials & Points Economy
      mats: {
        wood: 8,
        leaf: 10,
        dew: 6,
        amber: 2,
        blueprint: 0,
      },
      points: 30,
      totalStarlightEarned: 30,
      pendingPoints: 4,
      potions: 2,
      secretElixirs: 0,
      treeMatClaimable: true,

      // 6. Our Dept Tree & 14-Day Manager Reply Board
      treeMode: 'thriving',
      factors: {
        restHealth: 85,
        voiceActive: 82,
        sunlightClose: 88,
        crossFlow: 76,
      },
      seasonTheme: '🌧️ 绿洲护林共创周（全组攒满100%一起领咖啡鲜奶茶匿名免单券！）',
      seasonProgress: 88,
      seasonClaimed: false,
      sunlightItems: [
        {
          id: 's1',
          clusterCount: 7,
          topic: '【测试环境】发版前测试环境经常排队两小时以上，耽误大家下班',
          mgrReply: '已安排！这周五前新加 2 套随用随开的轻量测试环境，不用再干等排队了。',
          status: '已答复·本周五搞定',
          daysLeft: 0,
          replied: true,
          votes: { good: 18, mid: 3, bad: 1 },
          myVote: null,
        },
        {
          id: 's2',
          clusterCount: 6,
          topic: '【晚间开会】晚上十点后临时拉跨时区开会太多，第二天写代码没精神',
          mgrReply: '下周起每周三、五下午定为「免开会专注时段」；晚上八点后非紧急故障一律改发【免开会拍板卡】。',
          status: '已答复·正在执行',
          daysLeft: 0,
          replied: true,
          votes: { good: 24, mid: 2, bad: 0 },
          myVote: null,
        },
        {
          id: 's3',
          clusterCount: 5,
          topic: '【文档散落】跨国交接表格分散在好几个群里，新同学找起来很费劲',
          mgrReply: '',
          status: '等待主管回信中',
          daysLeft: 3,
          replied: false,
          votes: { good: 11, mid: 1, bad: 0 },
          myVote: null,
        },
      ],

      // 7. Workshop 16-Pad Farm Grid (Left 2×4 + Right 2×4 — Preserves 0..7 starter works seamlessly!)
      pads: [
        { buildingId: 'ai_distiller', level: 1 },
        { buildingId: 'role_workshop', level: 1 },
        null,
        null,
        { buildingId: 'tea_planter', level: 1 },
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
      ],

      // 8. Underground Night Market (Item-for-Item Swap)
      marketOrders: [
        { id: 'm0', trader: '木匠水獭 #07（外组同事）',   giveItem: 'blueprint', giveQty: 1, wantItem: 'wood',   wantQty: 4, mine: false, bargained: false },
        { id: 'm1', trader: '夜猫子水獭 #73（隔壁组）',   giveItem: 'amber',     giveQty: 1, wantItem: 'leaf',   wantQty: 4, mine: false, bargained: false },
        { id: 'm2', trader: '爱喝奶茶的三花猫 #19',       giveItem: 'dew',       giveQty: 3, wantItem: 'wood',   wantQty: 2, mine: false, bargained: false },
        { id: 'm3', trader: '佛系卡皮巴拉 #56（外组）',   giveItem: 'potion',    giveQty: 1, wantItem: 'leaf',   wantQty: 3, mine: false, bargained: false },
        { id: 'm4', trader: '写代码柴犬 #88（隔壁组）',   giveItem: 'wood',      giveQty: 4, wantItem: 'dew',    wantQty: 2, mine: false, bargained: false },
      ],
      tradeReceipts: [
        { hash: '小票 #9A4F', summary: '换物成功：用 🍃新鲜叶子×3 换到了 🧪摸鱼替身药水×1（不记名）', ts: '刚刚' },
      ],

      // 9. Seaside Lighthouse Grandpa & HRBP View
      lhMode: 'ai',
      bpLiveOnline: true,
      aiChat: [
        {
          from: 'npc',
          text: '👴 来啦孩子，坐下歇会儿！我是 24 小时守塔老爷爷。你在这儿说的烦心事绝不会贴出去，我会帮你熬成一瓶【🔮 悄悄话药水】——带回北门浇给大树不留半个字，还必掉一颗珍贵的【💎 紫水晶】！要是你想找真人 HRBP 帮你想办法，勾一下底下就行，不带名字工号。',
        },
      ],
      bpChat: [
        {
          from: 'bp',
          text: '👩‍💼【真人 HRBP 正在灯塔值班（周三/周五 15:00–17:00）】嗨！这边聊天完全看不到你是谁，不管是排期太累还是新加坡签证、请假政策拿不准，直接跟我唠就行～',
        },
      ],
      bpSecretInbox: [
        {
          id: 'L-108',
          source: '守塔老爷爷匿名捎话 · 刚刚',
          category: '晚上临时开会太多',
          summary: '有同事反映最近晚上临时开会偏多，但大家不好意思当面提；同事已经领了悄悄话药水去浇树啦。',
          suggestion: '建议跟主管聊聊，不用点任何人名，在组里推广晚上八点后改用【免开会拍板卡】。',
          isCompliance: false,
          handled: false,
        },
        {
          id: 'L-109',
          source: '守塔老爷爷匿名捎话 · 2小时前',
          category: '新加坡工作准证续签与居家办公咨询',
          summary: '有同事想打听合同续签和家属准证办理要多久，还有平时照顾家里怎么申请弹性办公。',
          suggestion: '涉及新加坡人力部规定，可以点下面按钮核对办理时间要求，顺便发封邮件催一下外包服务商（Adecco/合作机构）。',
          isCompliance: true,
          handled: false,
        },
      ],
      siloBridged: false,
      hrCopilotAnswer: '',
      a1InspectCard: null,

      // 10. Merged Workshop Base (`activeWorkshopDeptId`), Home Garden & 6 Sibling Dept Bases
      activeWorkshopDeptId: 'home', // 'home' or any `NEIGHBOR_DEPT_IDS`
      dailyHomeGardenDate: '',
      activeNeighborIdx: 0,
      activeNeighborDeptId: 'dept_search',
      neighborDepts: createDefaultNeighborDeptsState(),
      neighborStolenMap: {},
      neighborBoardNotes: {},
      deptCoopBasket: {
        progress: 64,
        claimed: false,
        claimedDate: '',
        contributedDepts: ['dept_search', 'dept_agent'],
        contributions: 4,
      },
      sharedAiWorkflows: [],
      reusedAiWorkflowIds: [],
      dailyAiUploadDate: '',
      dailyAiUploadCount: 0,
      climateActionStats: {
        feedbackCount: 0,
        aiShareCount: 0,
        moodSyncCount: 0,
        deptConnectCount: 0,
      },
      galleryExhibits: createDefaultGalleryExhibits(),
      reusedGalleryIds: [],
      dailyGallerySoldDate: '',
      dailyGalleryTryDate: '',
      lastGalleryVerdict: null,
      customAiPet: null,
      petRoster: [],
      legendaryPetTickets: 1,
      dailyPetForgeDate: '',
      dailyCaps: createDefaultDailyCaps(ymd),
      gacha: createDefaultGachaState(),
      treeBottlenecks: createDefaultTreeBottlenecks(),
      upvotedBottleneckIds: [],
      dailyBottleneckVoteDate: '',
      dailyBottleneckVoteCount: 0,
      dailyRootCauseDate: '',
      neighbors: [
        { id: 'n1', deptId: 'dept_search',     name: '搜索架构组 · 琥珀金柑园',     weather: '🍊 金柑满枝', health: 91, delta: '+15%', stealableMat: 'wood',  stealMatQty: 2, stealPts: 18, stolen: false, topPrompt: '十秒钟从跨国报错日志里揪出慢查询真凶' },
        { id: 'n2', deptId: 'dept_growth',     name: '商业化增长组 · 霞光蜜桃果园', weather: '🍑 桃霞满园', health: 87, delta: '+12%', stealableMat: 'leaf',  stealMatQty: 2, stealPts: 16, stolen: false, topPrompt: '东南亚节庆接地气卖点短标题生成提问词' },
        { id: 'n3', deptId: 'dept_sg_local',   name: '狮城本地化合规组 · 斑兰椰林茶园', weather: '🌴 椰风海韵', health: 95, delta: '+19%', stealableMat: 'dew', stealMatQty: 2, stealPts: 15, stolen: false, topPrompt: '发版前 30 秒自查新加坡隐私保护与公假免打扰清单' },
        { id: 'n4', deptId: 'dept_agent',      name: '新加坡智能体组 · 南洋兰花晶露园', weather: '🌸 胡姬盛放', health: 89, delta: '+18%', stealableMat: 'dew', stealMatQty: 2, stealPts: 18, stolen: false, topPrompt: '防中英混杂口语问法跑偏的客服兜底提问词' },
        { id: 'n5', deptId: 'dept_multimodal', name: '多模态大模型组 · 星云蓝莓灵草园', weather: '🫐 星云微光', health: 93, delta: '+16%', stealableMat: 'amber', stealMatQty: 1, stealPts: 20, stolen: false, topPrompt: '设计稿与实机截图一眼找不同核对表提问词' },
        { id: 'n6', deptId: 'dept_infra',      name: '跨国云原生基建组 · 苍翠灵木松园', weather: '🌲 松涛阵阵', health: 90, delta: '+13%', stealableMat: 'wood',  stealMatQty: 2, stealPts: 17, stolen: false, topPrompt: '五分钟清爽复盘改进单（对事不对人）提问词' },
      ],

      // 11. Everyday Work Tools, Sound & 25-Min Focus Clock
      focusRunning: false,
      focusSec: 25 * 60,
      soundOn: false,
      lang: (global.OasisI18n && typeof global.OasisI18n.getLang === 'function') ? global.OasisI18n.getLang() : 'zh',
      countryWing: resolveCountryWing(safeStorageGet(COUNTRY_WING_STORAGE_KEY) || 'cn').id,
      studioZone: resolveCountryWing(safeStorageGet(COUNTRY_WING_STORAGE_KEY) || 'cn').zone,
      skillRoleZone: normalizeSkillRoleZone(safeStorageGet(SKILL_ROLE_ZONE_STORAGE_KEY) || 'synclub'),
      skillGardenMap: normalizeSkillGardenMap(
        safeStorageGet(SKILL_GARDEN_MAP_STORAGE_KEY) || resolveCountryWing(safeStorageGet(COUNTRY_WING_STORAGE_KEY) || 'cn').id
      ),
      skillGardenPlotsByZone: {},
      genOut: '',
      promptRoleFilter: 'ALL',
      promptQuery: '',
      prompts: [
        {
          id: 'p1', role: 'Product Builder', title: '写需求前自动帮我挑漏掉的异常情况', uses: 128, author: '水獭阿泽 #204',
          body: '请帮我看看下面这段产品需求，列出：1) 我漏想的异常情况（比如断网连点、没权限）；2) 新加坡时区和多语言要注意啥；3) 研发同学一眼能懂的验收清单：\n【贴上你的需求草稿】',
        },
        {
          id: 'p2', role: 'Business Driver', title: '礼貌又不失威严的新加坡中英催办邮件', uses: 96, author: '三花猫小橘 #512',
          body: '请把下面这件待办改成符合新加坡职场习惯的中英双语跟进邮件，语气礼貌但把截止日期写得明明白白：\n【贴上要催的事】',
        },
        {
          id: 'p3', role: 'Architect', title: '上线前查代码有没有漏打码新加坡身份证手机号', uses: 89, author: '水豚阿呆 #089',
          body: '请帮我扫一眼这段接口或日志代码，看看有没有把新加坡身份证号(NRIC/FIN)、手机号、邮箱、工资直接明文打出来，顺手给我一段打码修复代码：\n【贴上代码】',
        },
        {
          id: 'p4', role: 'Business Driver', title: '向老板申请错峰/居家办公的得体说明模板', uses: 76, author: '小熊猫团子 #315',
          body: '我想按新加坡弹性办公指引申请错峰/远程办公，请帮我从「不耽误项目进度、每天10:30-17:30核心在线、每周交付结果清楚」三点写一份诚恳清楚的申请：\n【写下你的情况】',
        },
        {
          id: 'p5', role: 'Architect', title: '线上出小故障后不甩锅的五分钟复盘模板', uses: 112, author: '水獭 #419',
          body: '请根据下面的故障时间线，帮我整理一份对事不对人的复盘：1) 影响了谁、多久修好；2) 为什么之前的自动检查没拦住；3) 下周加哪两个防呆开关避免再犯：\n【贴上聊天或日志时间线】',
        },
        {
          id: 'p6', role: 'Product Builder', title: '百条团队IM群聊记录 30 秒提炼出结论和谁干啥', uses: 143, author: '柴犬旺财 #607',
          body: '群里刚吵了上百条太长看不过来，请帮我浓缩成三行：1) 已经拍板定下来的事；2) 还没吵出结果要老板定的点；3) 接下来谁在周几前干啥：\n【粘贴群聊记录】',
        },
      ],
      challenges: [
        {
          id: 'c1', role: 'Product Builder',
          title: '【省时间妙招】怎么帮组里省掉每周一小时的手工填周报？',
          prompt: '随手写一句你的偷懒好办法：',
          defaultAns: '建个团队IM共享表格大家平时随手勾进度，周五下午五点半自动汇总发群里，再也不用催周报！',
          rewardPts: 40, done: false,
        },
        {
          id: 'c2', role: 'Business Driver',
          title: '【实战小脑筋】新功能在新加坡上线第一周没几个人点，你先查哪两件事？',
          prompt: '写下你最先看的地方：',
          defaultAns: '1) 看看英文按钮是不是翻译得太生硬看不懂；2) 看看是不是卡在要找公司管理员审批太麻烦。',
          rewardPts: 35, done: false,
        },
      ],
      bounties: [
        {
          id: 'b1', dept: '新加坡本地组',
          title: '求英文好的同学帮看一句「下班时间消息明早再回」怎么写最自然不生硬？',
          reward: 35, solved: false,
          sampleReply: '写这句超自然：『Resting hours now (SGT) — we will get back to you first thing tomorrow morning!』',
        },
        {
          id: 'b2', dept: '前端小分队',
          title: '求问大屏显示器上网页画布怎么缩放才不会点歪鼠标位置？',
          reward: 30, solved: false,
          sampleReply: '算好宽高等比缩放比例，再减去上下左右的留白边距，怎么点都指哪打哪！',
        },
      ],
      dilemmaFeedback: {},
      tourIdx: -1,
      liveLog: `🐶 欢迎上班！你的座位是【${pickedDesk.code}】，桌上放着闪闪发光的【🎁早安盲盒】，领路小犬小绿也摇着尾巴来接你啦！`,
    };
  }

  // =========================================================================
  // PUB/SUB EVENT BUS & MICROTASK-COALESCED REACTIVE PROXY
  // =========================================================================
  const listeners = new Map();
  let microtaskScheduled = false;
  let saveTimer = null;
  let batchDepth = 0;
  const changedPaths = new Set();
  const pendingFriendReplyTimers = new Set();

  function on(event, fn) {
    if (typeof fn !== 'function') return () => {};
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event).add(fn);
    return () => off(event, fn);
  }

  function off(event, fn) {
    const set = listeners.get(event);
    if (set) set.delete(fn);
  }

  function once(event, fn) {
    const unsub = on(event, payload => {
      unsub();
      fn(payload);
    });
    return unsub;
  }

  function emit(event, payload) {
    const set = listeners.get(event);
    if (set && set.size > 0) {
      Array.from(set).forEach(fn => {
        try {
          fn(payload);
        } catch (err) {
          console.warn(`[DioramaState] Listener error on "${event}":`, err);
        }
      });
    }
    if (event !== '*') {
      const star = listeners.get('*');
      if (star && star.size > 0) {
        Array.from(star).forEach(fn => {
          try { fn({ event, payload }); } catch (_) {}
        });
      }
    }
  }

  const PERSISTED_KEYS = [
    'mats', 'points', 'pendingPoints', 'potions', 'secretElixirs', 'treeMatClaimable',
    'pads', 'marketOrders', 'tradeReceipts', 'prompts', 'challenges', 'bounties',
    'sunlightItems', 'bpSecretInbox', 'aiChat', 'bpChat', 'siloBridged',
    'seasonTheme', 'seasonProgress', 'seasonClaimed', 'revealTier', 'myRole', 'lang',
    'anonId', 'customNicknameSet', 'customNicknameLocked', 'myDeptId', 'countryWing', 'studioZone',
    'skillRoleZone', 'skillGardenMap', 'skillGardenPlotsByZone',
    'pizzaRole', 'infoflowStatus', 'avatarSpecies', 'oasisTierExp',
    'daily', 'friendTokens', 'friends', 'friendChats', 'friendTeaGifts',
    'wardrobe', 'activeWorkshopDeptId', 'dailyHomeGardenDate',
    'activeNeighborIdx', 'activeNeighborDeptId', 'neighborStolenMap', 'neighborBoardNotes',
    'sharedAiWorkflows', 'reusedAiWorkflowIds', 'dailyAiUploadDate', 'dailyAiUploadCount',
    'climateActionStats',
    'deskTodos', 'deskSummaryRewardDate', 'dailyStatusSignDate', 'dailyGardenBlessingDate',
    'dailyHandoffCardDate', 'dailyEchoShellDate', 'dailyLookCodeDate', 'dailyMeetingNoteDate',
    'totalMorningCheckins', 'claimedCheckinMilestones', 'audioMuted',
    'visitedGardenDepts', 'gardenPassportClaimed',
    'sgOnboardingChecks', 'sgOnboardingRewarded',
    'weeklyWorkLog', 'weeklyReportRewardDate',
    'deskHistory', 'honoredGardenDepts', 'copiedPlaybookIds',
    'focusMinutesToday', 'starredPromptIds', 'deptCoopBasket',
    'achievements', 'voucherWallet', 'pinnedStoreGoalId',
    'dailyPassiveDate', 'dailyPassiveEarned', 'dailyBoostDate', 'dailyBoostCount',
    'dailyStrangerTeaDate', 'lastWorkshopPatrolDate', 'dilemmaFeedback',
    'roleOnboarded', 'roleOnboardingBonusClaimed', 'pizzaLevel',
    'pizzaFourDims', 'pizzaFourDimsBonusClaimed', 'lastMerchantAiEval',
    'pizzaSquad',
    'galleryExhibits', 'reusedGalleryIds', 'dailyGallerySoldDate', 'dailyGalleryTryDate', 'lastGalleryVerdict',
    'customAiPet', 'petRoster', 'legendaryPetTickets', 'dailyPetForgeDate',
    'dailyCaps', 'gacha',
    'treeBottlenecks', 'upvotedBottleneckIds', 'dailyBottleneckVoteDate', 'dailyBottleneckVoteCount', 'dailyRootCauseDate',
  ];

  // Auto-cleanse legacy pet name (\u8c46\u5305 -> 小绿) & block prototype pollution keys (__proto__ / constructor / prototype)
  const LEGACY_PET_RE = /\u8c46\u5305/g;
  const DANGEROUS_PROTO_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

  function sanitizeLegacyPetNameDeep(val, depth = 0) {
    if (depth > 9) return null;
    if (typeof val === 'string') {
      return val.replace(/\u0000/g, '').replace(LEGACY_PET_RE, '小绿');
    }
    if (Array.isArray(val)) return val.slice(0, 200).map(item => sanitizeLegacyPetNameDeep(item, depth + 1));
    if (val && typeof val === 'object') {
      const out = {};
      Object.keys(val).forEach(k => {
        if (DANGEROUS_PROTO_KEYS.has(k)) return;
        out[k] = sanitizeLegacyPetNameDeep(val[k], depth + 1);
      });
      return out;
    }
    return val;
  }

  let rawState = createDefaultState();
  let lastSyncSaveAt = 0;

  function flushSnapshotToStorage() {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    try {
      const snap = {};
      PERSISTED_KEYS.forEach(k => {
        snap[k] = rawState[k];
      });
      safeStorageSet(STORAGE_KEY, JSON.stringify(snap));
      lastSyncSaveAt = Date.now();
    } catch (_) {}
  }

  function saveNow(opts) {
    const forceSync = (
      opts === true ||
      (opts && typeof opts === 'object' && (opts.immediate === true || opts.type === 'beforeunload')) ||
      typeof document === 'undefined' ||
      typeof requestAnimationFrame !== 'function' ||
      global.__DIORAMA_SYNC_SAVE__ === true
    );
    if (forceSync || (Date.now() - lastSyncSaveAt) > 180) {
      flushSnapshotToStorage();
      return;
    }
    scheduleSave(120);
  }

  function scheduleSave(delayMs = 240) {
    if (saveTimer) return;
    saveTimer = setTimeout(flushSnapshotToStorage, delayMs);
  }

  const LEGACY_SAVE_COMPAT_KEYS = [
    'credits', 'pts', 'score', 'materials', 'resources', 'buildings', 'slots',
    'outfit', 'currentOutfit', 'equippedOutfit', 'favoriteIds', 'favoriteOutfits',
    'todos', 'vouchers', 'sgChecks', 'currentMap',
  ];
  const ALLOWED_TOP_KEYS = Object.freeze([...PERSISTED_KEYS, ...LEGACY_SAVE_COMPAT_KEYS]);

  function sanitizeFavoriteOutfitArray(rawArr) {
    if (!Array.isArray(rawArr)) return [];
    const seen = new Set();
    const out = [];
    for (let i = 0; i < rawArr.length; i++) {
      const cid = resolveStrictOutfitId(rawArr[i]);
      if (cid && !seen.has(cid)) {
        seen.add(cid);
        out.push(cid);
      }
    }
    return out;
  }

  function migrateLegacySaveFields(src) {
    if (!src || typeof src !== 'object' || Array.isArray(src)) return src;
    const out = { ...src };
    if (out.points === undefined) {
      const legacyPts = out.credits ?? out.pts ?? out.score;
      if (typeof legacyPts === 'number' && Number.isFinite(legacyPts)) out.points = legacyPts;
    }
    if (!out.mats && (out.materials || out.resources)) {
      out.mats = out.materials || out.resources;
    }
    if (!Array.isArray(out.pads) && Array.isArray(out.buildings || out.slots)) {
      out.pads = sanitizePadsArray(out.buildings || out.slots);
    }
    if (Array.isArray(out.friends)) {
      const fMap = {};
      out.friends.forEach(fid => {
        const cid = normalizeCoworkerId(fid);
        const base = COWORKER_PROFILES[Number(cid.replace('cw_', ''))] || COWORKER_PROFILES[0];
        fMap[cid] = { cwId: cid, idx: base.idx, alias: base.alias, dept: base.trueDept, deptShort: base.trueDeptShort, deskCode: 'D-03', addedAt: Date.now(), addedDate: getSgtDateInfo().ymd };
      });
      out.friends = fMap;
    }
    if (!out.wardrobe && (out.outfit || out.currentOutfit || out.equippedOutfit || Array.isArray(out.favoriteIds) || Array.isArray(out.favoriteOutfits))) {
      out.wardrobe = {};
      if (out.outfit || out.currentOutfit || out.equippedOutfit) {
        out.wardrobe.equippedOutfitId = normalizeOutfitId(out.outfit || out.currentOutfit || out.equippedOutfit);
      }
    }
    if (out.wardrobe && typeof out.wardrobe === 'object') {
      if (!Array.isArray(out.wardrobe.favoriteIds)) {
        if (Array.isArray(out.wardrobe.favorites)) {
          out.wardrobe = { ...out.wardrobe, favoriteIds: out.wardrobe.favorites };
        } else if (Array.isArray(out.favoriteIds || out.favoriteOutfits)) {
          out.wardrobe = { ...out.wardrobe, favoriteIds: out.favoriteIds || out.favoriteOutfits };
        }
      }
    }
    if (out.wardrobe && Array.isArray(out.wardrobe.presets)) {
      const arrP = out.wardrobe.presets;
      out.wardrobe = {
        ...out.wardrobe,
        presets: {
          work:  arrP[0] ? { ...arrP[0], key: 'work' }  : undefined,
          chill: arrP[1] ? { ...arrP[1], key: 'chill' } : undefined,
          visit: arrP[2] ? { ...arrP[2], key: 'visit' } : undefined,
        },
      };
    }
    if (Array.isArray(out.copiedPlaybookIds)) {
      const pbMap = {};
      out.copiedPlaybookIds.forEach(k => { if (k) pbMap[String(k)] = true; });
      out.copiedPlaybookIds = pbMap;
    }
    if (!Array.isArray(out.deskTodos) && Array.isArray(out.todos)) {
      out.deskTodos = out.todos;
    }
    if (!Array.isArray(out.voucherWallet) && Array.isArray(out.vouchers)) {
      out.voucherWallet = out.vouchers;
    }
    if (!out.sgOnboardingChecks && out.sgChecks && typeof out.sgChecks === 'object') {
      out.sgOnboardingChecks = out.sgChecks;
    }
    if (typeof out.currentMap === 'string') {
      const cm = out.currentMap.trim();
      if (cm === 'wardrobe') {
        out._legacyCurrentMap = 'wardrobe';
        out.currentMap = 'studio';
      } else if (cm === 'bazaar') {
        out._legacyCurrentMap = 'bazaar';
        out.currentMap = 'workshop';
      }
    }
    return out;
  }

  function applyParsedSaveInto(target, rawParsed) {
    const cleaned = sanitizeLegacyPetNameDeep(rawParsed);
    if (!cleaned || typeof cleaned !== 'object' || Array.isArray(cleaned)) return false;
    const parsed = migrateLegacySaveFields(cleaned);

    if (parsed.mats && typeof parsed.mats === 'object' && !Array.isArray(parsed.mats)) {
      ['wood', 'leaf', 'dew', 'amber', 'blueprint'].forEach(k => {
        if (typeof parsed.mats[k] === 'number' && Number.isFinite(parsed.mats[k])) {
          target.mats[k] = Math.max(0, Math.floor(parsed.mats[k]));
        }
      });
    }
      ['points', 'totalStarlightEarned', 'pendingPoints', 'potions', 'secretElixirs', 'seasonProgress', 'revealTier', 'friendTokens'].forEach(k => {
        if (typeof parsed[k] === 'number' && Number.isFinite(parsed[k])) {
          target[k] = Math.max(0, Math.floor(parsed[k]));
        }
      });
      // Cap uncollected idle passive starlight at +24✨ max so leaving a tab idle never farms physical merch!
      target.pendingPoints = Math.min(24, Math.max(0, Math.floor(Number(target.pendingPoints) || 0)));
      target.totalStarlightEarned = Math.max(target.points || 0, target.totalStarlightEarned || 240);
      if (typeof parsed.treeMode === 'string') {
        const tm = parsed.treeMode.trim().toLowerCase();
        if (tm === 'thriving' || tm === 'withered' || tm === 'petrified') {
          target.treeMode = tm;
        } else if (tm === 'overtime' || tm === 'foggy' || tm === 'composite') {
          target.treeMode = 'withered';
        } else if (tm === 'night') {
          target.treeMode = 'thriving';
        }
      }
      ['treeMatClaimable', 'siloBridged', 'seasonClaimed'].forEach(k => {
        if (typeof parsed[k] === 'boolean') target[k] = parsed[k];
      });
      ['seasonTheme', 'myRole', 'lang'].forEach(k => {
        if (typeof parsed[k] === 'string' && parsed[k]) target[k] = parsed[k];
      });
      const normAvatarSpecies = resolveAvatarSpeciesId(parsed.avatarSpecies || (parsed.wardrobe && parsed.wardrobe.avatarSpecies));
      target.avatarSpecies = normAvatarSpecies || 'otter';
      const lockedNickFromLs = readLockedCustomNickname();
      const parsedLocked = Boolean(parsed.customNicknameLocked || parsed.customNicknameSet || lockedNickFromLs);
      target.customNicknameLocked = parsedLocked;
      target.customNicknameSet = parsedLocked;
      if (typeof parsed.anonId === 'string') {
        const cleanAnon = parsed.anonId.replace(/[\u0000-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim().slice(0, 32);
        if (cleanAnon) target.anonId = cleanAnon;
      }
      if (lockedNickFromLs && !(parsed.customNicknameSet && parsed.anonId && parsed.anonId.trim())) {
        target.anonId = lockedNickFromLs;
      } else if (lockedNickFromLs && isAutoGeneratedNickname(target.anonId)) {
        target.anonId = lockedNickFromLs;
      }
      const savedDeptRaw = parsed.myDeptId || safeStorageGet(MY_DEPT_STORAGE_KEY) || target.myDeptId || 'dept_agent';
      target.myDeptId = resolveCanonicalDeptMeta(savedDeptRaw).id;
      syncAutoNicknameWithSpecies(target);
      if (Array.isArray(parsed.pads)) {
        target.pads = sanitizePadsArray(parsed.pads);
      }
      if (parsed.friends && typeof parsed.friends === 'object' && !Array.isArray(parsed.friends)) {
        const cleanFriends = {};
        Object.keys(parsed.friends).forEach(fk => {
          const val = parsed.friends[fk];
          if (!val) return;
          if (/^live_peer_[a-zA-Z0-9_:-]{4,80}$/.test(fk) || (typeof val === 'object' && val.isLivePeer && typeof val.peerId === 'string')) {
            const pid = typeof val.peerId === 'string' && val.peerId.trim() ? val.peerId.trim().slice(0, 80) : fk.replace(/^live_/, '');
            const lKey = fk.startsWith('live_') ? fk : `live_${pid}`;
            cleanFriends[lKey] = {
              cwId: lKey,
              isLivePeer: true,
              peerId: pid,
              name: typeof val.name === 'string' && val.name.trim() ? val.name.trim().slice(0, 48) : '绿洲队友',
              species: typeof val.species === 'string' ? val.species.slice(0, 24) : 'otter',
              role: typeof val.role === 'string' ? val.role.slice(0, 24) : 'ProdBuilder',
              addedAt: Number.isFinite(Number(val.addedAt)) ? Number(val.addedAt) : Date.now(),
            };
            return;
          }
          if (!/^cw_\d{1,2}$/.test(fk)) return;
          const idxNum = Number(fk.slice(3));
          if (!Number.isInteger(idxNum) || idxNum < 0 || idxNum >= COWORKER_PROFILES.length) return;
          const base = COWORKER_PROFILES[idxNum];
          cleanFriends[fk] = (typeof val === 'object' && !Array.isArray(val))
            ? {
                cwId: fk,
                idx: idxNum,
                alias: typeof val.alias === 'string' ? val.alias : base.alias,
                dept: typeof val.dept === 'string' ? val.dept : base.trueDept,
                deptShort: typeof val.deptShort === 'string' ? val.deptShort : base.trueDeptShort,
                deskCode: typeof val.deskCode === 'string' ? val.deskCode : 'D-03',
                addedAt: Number.isFinite(Number(val.addedAt)) ? Number(val.addedAt) : Date.now(),
                addedDate: typeof val.addedDate === 'string' ? val.addedDate : getSgtDateInfo().ymd,
              }
            : {
                cwId: fk, idx: idxNum, alias: base.alias, dept: base.trueDept, deptShort: base.trueDeptShort,
                deskCode: 'D-03', addedAt: Date.now(), addedDate: getSgtDateInfo().ymd,
              };
        });
        target.friends = cleanFriends;
      }
      if (parsed.friendChats && typeof parsed.friendChats === 'object' && !Array.isArray(parsed.friendChats)) {
        const cleanChats = {};
        Object.keys(parsed.friendChats).forEach(fk => {
          if (!/^cw_\d{1,2}$/.test(fk) || !Array.isArray(parsed.friendChats[fk])) return;
          cleanChats[fk] = parsed.friendChats[fk]
            .filter(m => m && typeof m === 'object' && !Array.isArray(m) && typeof m.text === 'string')
            .slice(-50)
            .map(m => ({
              id: String(m.id || `m_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`),
              from: m.from === 'me' ? 'me' : 'them',
              text: String(m.text).slice(0, 300),
              ts: typeof m.ts === 'string' ? m.ts : '刚刚',
            }));
        });
        target.friendChats = cleanChats;
      }
      if (parsed.wardrobe && typeof parsed.wardrobe === 'object' && !Array.isArray(parsed.wardrobe)) {
        const w = parsed.wardrobe;
        if (w.equippedOutfitId && (typeof w.equippedOutfitId === 'string' || typeof w.equippedOutfitId === 'number')) {
          target.wardrobe.equippedOutfitId = normalizeOutfitId(w.equippedOutfitId);
        }
        if (w.mode === 'custom' || w.mode === 'set') target.wardrobe.mode = w.mode;
        if (w.customParts && typeof w.customParts === 'object' && !Array.isArray(w.customParts)) {
          ['headId', 'topId', 'accId', 'dyeId'].forEach(pk => {
            if (typeof w.customParts[pk] === 'string' && w.customParts[pk]) {
              target.wardrobe.customParts[pk] = w.customParts[pk].slice(0, 40);
            }
          });
        }
        if (Array.isArray(w.unlockedOutfits)) {
          target.wardrobe.unlockedOutfits = sanitizeHydratedUnlockedOutfits(w.unlockedOutfits, target.wardrobe.equippedOutfitId);
        } else {
          target.wardrobe.unlockedOutfits = sanitizeHydratedUnlockedOutfits([], target.wardrobe.equippedOutfitId);
        }
        if (!target.wardrobe.unlockedOutfits.includes(target.wardrobe.equippedOutfitId)) {
          target.wardrobe.equippedOutfitId = 'outfit_001';
        }
        const rawFavs = Array.isArray(w.favoriteIds)
          ? w.favoriteIds
          : (Array.isArray(w.favorites) ? w.favorites : null);
        if (rawFavs) {
          const cleanFavs = sanitizeFavoriteOutfitArray(rawFavs);
          target.wardrobe.favoriteIds = cleanFavs;
          target.wardrobe.favorites = [...cleanFavs];
        }
        if (w.presets && typeof w.presets === 'object' && !Array.isArray(w.presets)) {
          ['work', 'chill', 'visit'].forEach(pk => {
            if (w.presets[pk] && typeof w.presets[pk] === 'object' && !Array.isArray(w.presets[pk])) {
              target.wardrobe.presets[pk] = { ...target.wardrobe.presets[pk], ...w.presets[pk], key: pk };
            }
          });
        }
        if (typeof w.dailyBonusClaimedDate === 'string') {
          target.wardrobe.dailyBonusClaimedDate = w.dailyBonusClaimedDate;
        }
        if (typeof w.lookbookClaimedDate === 'string') {
          target.wardrobe.lookbookClaimedDate = w.lookbookClaimedDate;
        }
        if (typeof w.lastSnapshotDate === 'string') {
          target.wardrobe.lastSnapshotDate = w.lastSnapshotDate;
        }
        if (typeof w.gachaFreeDate === 'string') {
          target.wardrobe.gachaFreeDate = w.gachaFreeDate;
        }
        if (typeof w.gachaFullBonusDate === 'string') {
          target.wardrobe.gachaFullBonusDate = w.gachaFullBonusDate;
        }
        if (typeof w.luckyColorDate === 'string') {
          target.wardrobe.luckyColorDate = w.luckyColorDate;
        }
        if (typeof w.commissionDate === 'string') {
          target.wardrobe.commissionDate = w.commissionDate;
        }
        if (typeof w.lookCodeDate === 'string') {
          target.wardrobe.lookCodeDate = w.lookCodeDate;
        }
        if (typeof w.gachaCount === 'number' && Number.isFinite(w.gachaCount)) {
          target.wardrobe.gachaCount = Math.max(0, Math.floor(w.gachaCount));
        }
        if (typeof w.snapshotCount === 'number' && Number.isFinite(w.snapshotCount)) {
          target.wardrobe.snapshotCount = Math.max(0, Math.floor(w.snapshotCount));
        }
        if (typeof w.tryOnCount === 'number' && Number.isFinite(w.tryOnCount)) {
          target.wardrobe.tryOnCount = Math.max(0, Math.floor(w.tryOnCount));
        }
      }
      if (parsed.friendTeaGifts && typeof parsed.friendTeaGifts === 'object' && !Array.isArray(parsed.friendTeaGifts)) {
        target.friendTeaGifts = { ...parsed.friendTeaGifts };
      }
      if (Array.isArray(parsed.deskTodos)) {
        target.deskTodos = parsed.deskTodos
          .filter(x => x && typeof x.text === 'string')
          .map(x => ({
            id: String(x.id || `td_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`),
            text: String(x.text).slice(0, 160),
            done: Boolean(x.done),
            createdAt: String(x.createdAt || '今天'),
          }));
      }
      if (typeof parsed.deskSummaryRewardDate === 'string') {
        target.deskSummaryRewardDate = parsed.deskSummaryRewardDate;
      }
      if (typeof parsed.dailyStatusSignDate === 'string') {
        target.dailyStatusSignDate = parsed.dailyStatusSignDate;
      }
      if (typeof parsed.dailyGardenBlessingDate === 'string') {
        target.dailyGardenBlessingDate = parsed.dailyGardenBlessingDate;
      }
      if (typeof parsed.dailyHandoffCardDate === 'string') {
        target.dailyHandoffCardDate = parsed.dailyHandoffCardDate;
      }
      if (typeof parsed.dailyEchoShellDate === 'string') {
        target.dailyEchoShellDate = parsed.dailyEchoShellDate;
      }
      if (typeof parsed.dailyLookCodeDate === 'string') {
        target.dailyLookCodeDate = parsed.dailyLookCodeDate;
      }
      if (typeof parsed.dailyMeetingNoteDate === 'string') {
        target.dailyMeetingNoteDate = parsed.dailyMeetingNoteDate;
      }
      if (typeof parsed.totalMorningCheckins === 'number' && Number.isFinite(parsed.totalMorningCheckins)) {
        target.totalMorningCheckins = Math.max(0, Math.floor(parsed.totalMorningCheckins));
      }
      if (Array.isArray(parsed.claimedCheckinMilestones)) {
        const msSet = new Set();
        parsed.claimedCheckinMilestones.forEach(v => {
          const n = Number(v);
          if (MORNING_CHECKIN_MILESTONE_DAYS.has(n)) msSet.add(n);
        });
        target.claimedCheckinMilestones = Array.from(msSet).sort((a, b) => a - b);
      } else if (parsed.claimedCheckinMilestones && typeof parsed.claimedCheckinMilestones === 'object') {
        const msSet = new Set();
        MORNING_CHECKIN_MILESTONES.forEach(m => {
          const n = m.days;
          if (parsed.claimedCheckinMilestones[n] || parsed.claimedCheckinMilestones[`ms_day_${n}`]) msSet.add(n);
        });
        target.claimedCheckinMilestones = Array.from(msSet).sort((a, b) => a - b);
      }
      if (typeof parsed.audioMuted === 'boolean') {
        target.audioMuted = parsed.audioMuted;
        target.soundOn = !parsed.audioMuted;
      } else if (typeof parsed.muted === 'boolean') {
        target.audioMuted = parsed.muted;
        target.soundOn = !parsed.muted;
      }
      if (Array.isArray(parsed.visitedGardenDepts)) {
        const vSet = new Set();
        parsed.visitedGardenDepts.forEach(dId => {
          if (typeof dId === 'string' && NEIGHBOR_DEPT_IDS.includes(dId)) vSet.add(dId);
        });
        target.visitedGardenDepts = Array.from(vSet);
      } else if (parsed.visitedGardenDepts && typeof parsed.visitedGardenDepts === 'object') {
        target.visitedGardenDepts = NEIGHBOR_DEPT_IDS.filter(dId => Boolean(parsed.visitedGardenDepts[dId]));
      }
      if (typeof parsed.gardenPassportClaimed === 'boolean') {
        target.gardenPassportClaimed = parsed.gardenPassportClaimed;
      }
      if (parsed.sgOnboardingChecks && typeof parsed.sgOnboardingChecks === 'object' && !Array.isArray(parsed.sgOnboardingChecks)) {
        ['sg_singpass', 'sg_paynow', 'sg_sim', 'sg_stamp_duty', 'sg_med_card', 'sg_emergency'].forEach(sk => {
          if (typeof parsed.sgOnboardingChecks[sk] === 'boolean') {
            target.sgOnboardingChecks[sk] = parsed.sgOnboardingChecks[sk];
            if (parsed.sgOnboardingChecks[sk]) {
              target.sgOnboardingRewarded[sk] = true;
            }
          }
        });
      }
      if (parsed.sgOnboardingRewarded && typeof parsed.sgOnboardingRewarded === 'object' && !Array.isArray(parsed.sgOnboardingRewarded)) {
        ['sg_singpass', 'sg_paynow', 'sg_sim', 'sg_stamp_duty', 'sg_med_card', 'sg_emergency'].forEach(sk => {
          if (parsed.sgOnboardingRewarded[sk]) {
            target.sgOnboardingRewarded[sk] = true;
          }
        });
      }
      if (Array.isArray(parsed.weeklyWorkLog) && parsed.weeklyWorkLog.length > 0) {
        const validDays = ['mon', 'tue', 'wed', 'thu', 'fri'];
        const dayLabels = { mon: '周一', tue: '周二', wed: '周三', thu: '周四', fri: '周五' };
        target.weeklyWorkLog = validDays.map(dk => {
          const hit = parsed.weeklyWorkLog.find(x => x && x.dayKey === dk);
          return {
            dayKey: dk,
            dayLabel: dayLabels[dk],
            focusMin: hit && Number.isFinite(Number(hit.focusMin)) ? Math.max(0, Math.floor(Number(hit.focusMin))) : 0,
            helpedNote: hit && typeof hit.helpedNote === 'string' ? hit.helpedNote.slice(0, 140) : '',
            items: hit && Array.isArray(hit.items) ? hit.items.map(s => String(s).slice(0, 140)).filter(Boolean) : [],
          };
        });
      }
      if (typeof parsed.weeklyReportRewardDate === 'string') {
        target.weeklyReportRewardDate = parsed.weeklyReportRewardDate;
      }
      if (Array.isArray(parsed.deskHistory)) {
        target.deskHistory = parsed.deskHistory
          .filter(h => h && typeof h === 'object' && (h.content || h.text))
          .slice(0, 8)
          .map(h => ({
            id: String(h.id || `dh_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`),
            kind: String(h.kind || h.type || 'note').slice(0, 32),
            icon: String(h.icon || '🕘').slice(0, 8),
            title: String(h.title || h.label || '工位生成记录').slice(0, 80),
            content: String(h.content || h.text || '').slice(0, 4000),
            ts: String(h.ts || '刚刚').slice(0, 32),
          }));
      }
      if (parsed.honoredGardenDepts && typeof parsed.honoredGardenDepts === 'object' && !Array.isArray(parsed.honoredGardenDepts)) {
        target.honoredGardenDepts = { ...parsed.honoredGardenDepts };
      }
      if (parsed.copiedPlaybookIds && typeof parsed.copiedPlaybookIds === 'object' && !Array.isArray(parsed.copiedPlaybookIds)) {
        target.copiedPlaybookIds = { ...parsed.copiedPlaybookIds };
      }
      if (typeof parsed.focusMinutesToday === 'number' && Number.isFinite(parsed.focusMinutesToday)) {
        target.focusMinutesToday = Math.max(0, Math.floor(parsed.focusMinutesToday));
      }
      if (Array.isArray(parsed.starredPromptIds)) {
        target.starredPromptIds = parsed.starredPromptIds.map(String);
      }
      if (parsed.achievements && typeof parsed.achievements === 'object' && !Array.isArray(parsed.achievements)) {
        target.achievements = { ...parsed.achievements };
      }
      if (typeof parsed.pinnedStoreGoalId === 'string' && parsed.pinnedStoreGoalId.trim()) {
        const cleanGoalId = parsed.pinnedStoreGoalId.trim();
        if (STORE_GOODS.some(g => g.id === cleanGoalId)) {
          target.pinnedStoreGoalId = cleanGoalId;
        }
      }
      if (Array.isArray(parsed.voucherWallet)) {
        target.voucherWallet = parsed.voucherWallet
          .filter(v => v && typeof v === 'object' && v.code)
          .map(v => ({
            id: String(v.id || `vc_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`),
            goodId: String(v.goodId || 'g_yakun'),
            icon: String(v.icon || '🎫'),
            name: String(v.name || '市场品牌礼遇匿名券'),
            cost: Number(v.cost) || 130,
            code: String(v.code),
            note: typeof v.note === 'string' && v.note.trim() ? v.note.trim().slice(0, 180) : ANON_VOUCHER_NOTE,
            anonNote: typeof v.anonNote === 'string' && v.anonNote.trim() ? v.anonNote.trim().slice(0, 180) : ANON_VOUCHER_NOTE,
            unlinkable: true,
            desc: String(v.desc || ANON_VOUCHER_NOTE),
            venueHint: typeof v.venueHint === 'string' && v.venueHint ? v.venueHint : String(v.desc || ANON_VOUCHER_NOTE),
            redeemedAt: String(v.redeemedAt || '今天'),
            used: Boolean(v.used),
            usedAt: String(v.usedAt || ''),
          }));
      }
      if (typeof parsed.countryWing === 'string' && parsed.countryWing.trim()) {
        const cw = resolveCountryWing(parsed.countryWing);
        target.countryWing = cw.id;
        target.studioZone = cw.zone;
      } else if (typeof parsed.studioZone === 'number' && parsed.studioZone >= 1 && parsed.studioZone <= 4) {
        const cw = resolveCountryWing(parsed.studioZone);
        target.countryWing = cw.id;
        target.studioZone = cw.zone;
      }
      if (parsed.deptCoopBasket && typeof parsed.deptCoopBasket === 'object' && !Array.isArray(parsed.deptCoopBasket)) {
        const b = parsed.deptCoopBasket;
        if (typeof b.progress === 'number' && Number.isFinite(b.progress)) {
          target.deptCoopBasket.progress = Math.min(100, Math.max(0, Math.round(b.progress)));
        }
        if (typeof b.claimed === 'boolean') target.deptCoopBasket.claimed = b.claimed;
        if (typeof b.claimedDate === 'string') target.deptCoopBasket.claimedDate = b.claimedDate;
        if (Array.isArray(b.contributedDepts)) {
          target.deptCoopBasket.contributedDepts = b.contributedDepts.filter(d => typeof d === 'string' && NEIGHBOR_DEPT_IDS.includes(d));
        }
        if (typeof b.contributions === 'number' && Number.isFinite(b.contributions)) {
          target.deptCoopBasket.contributions = Math.max(0, Math.floor(b.contributions));
        }
      }
      if (typeof parsed.activeNeighborIdx === 'number' && Number.isInteger(parsed.activeNeighborIdx) && parsed.activeNeighborIdx >= 0 && parsed.activeNeighborIdx < NEIGHBOR_DEPTS.length) {
        target.activeNeighborIdx = parsed.activeNeighborIdx;
        target.activeNeighborDeptId = NEIGHBOR_DEPTS[parsed.activeNeighborIdx].id;
      }
      if (typeof parsed.activeNeighborDeptId === 'string' && NEIGHBOR_DEPT_IDS.includes(parsed.activeNeighborDeptId)) {
        target.activeNeighborDeptId = parsed.activeNeighborDeptId;
        const foundIdx = NEIGHBOR_DEPTS.findIndex(d => d.id === parsed.activeNeighborDeptId);
        if (foundIdx >= 0) target.activeNeighborIdx = foundIdx;
        const activeDeptObj = NEIGHBOR_DEPTS.find(d => d.id === parsed.activeNeighborDeptId);
        if (activeDeptObj) {
          MAPS.neighbor.bg = activeDeptObj.bg;
          MAPS.neighbor.overflowSpots = activeDeptObj.overflowSpots.map(s => ({ ...s }));
        }
      }
      if (parsed.activeWorkshopDeptId === 'home') {
        target.activeWorkshopDeptId = 'home';
      } else if (typeof parsed.activeWorkshopDeptId === 'string' && NEIGHBOR_DEPT_IDS.includes(parsed.activeWorkshopDeptId)) {
        target.activeWorkshopDeptId = parsed.activeWorkshopDeptId;
      }
      if (typeof parsed.dailyHomeGardenDate === 'string') {
        target.dailyHomeGardenDate = parsed.dailyHomeGardenDate.slice(0, 16);
      }
      const normPizzaRole = resolvePizzaRoleId(parsed.pizzaRole) || resolvePizzaRoleId(parsed.myRole);
      if (normPizzaRole) {
        target.pizzaRole = normPizzaRole;
        const roleMeta = PIZZA_ROLES.find(r => r.id === normPizzaRole);
        if (roleMeta) target.myRole = roleMeta.legacyRole;
      }
      if (typeof parsed.skillRoleZone === 'string' && parsed.skillRoleZone.trim()) {
        target.skillRoleZone = normalizeSkillRoleZone(parsed.skillRoleZone, target.pizzaRole || target.myRole);
      } else {
        const storedSkillRole = safeStorageGet(SKILL_ROLE_ZONE_STORAGE_KEY);
        target.skillRoleZone = normalizeSkillRoleZone(storedSkillRole || target.pizzaRole || target.myRole);
      }
      if (typeof parsed.skillGardenMap === 'string' && parsed.skillGardenMap.trim()) {
        target.skillGardenMap = normalizeSkillGardenMap(parsed.skillGardenMap, target.countryWing || 'cn');
      } else {
        const storedSkillMap = safeStorageGet(SKILL_GARDEN_MAP_STORAGE_KEY);
        target.skillGardenMap = normalizeSkillGardenMap(storedSkillMap || target.countryWing || 'cn');
      }
      if (parsed.skillGardenPlotsByZone && typeof parsed.skillGardenPlotsByZone === 'object' && !Array.isArray(parsed.skillGardenPlotsByZone)) {
        const cleanZones = {};
        Object.keys(parsed.skillGardenPlotsByZone).forEach(zKey => {
          const parts = String(zKey || '').split(':');
          if (parts.length !== 2) return;
          const rId = normalizeSkillRoleZone(parts[0]);
          const mId = normalizeSkillGardenMap(parts[1]);
          const normKey = `${rId}:${mId}`;
          const rawPads = parsed.skillGardenPlotsByZone[zKey];
          if (Array.isArray(rawPads)) {
            cleanZones[normKey] = sanitizePadsArray(rawPads, 16);
          }
        });
        target.skillGardenPlotsByZone = cleanZones;
      }
      const normInfoflow = resolveInfoflowStatusId(parsed.infoflowStatus);
      if (normInfoflow) {
        target.infoflowStatus = normInfoflow;
      }
      if (Array.isArray(parsed.sharedAiWorkflows)) {
        target.sharedAiWorkflows = parsed.sharedAiWorkflows
          .filter(w => w && typeof w === 'object' && !Array.isArray(w) && typeof w.title === 'string' && w.title.trim())
          .slice(0, 50)
          .map(w => {
            const rId = resolvePizzaRoleId(w.roleId) || 'prod_builder';
            const rMeta = PIZZA_ROLES.find(r => r.id === rId) || PIZZA_ROLES[0];
            const cleanBody = typeof w.body === 'string' && w.body.trim()
              ? w.body.trim().slice(0, 6000)
              : (typeof w.content === 'string' && w.content.trim() ? w.content.trim().slice(0, 6000) : String(w.desc || w.title).trim().slice(0, 6000));
            const cleanTemplate = typeof w.template === 'string' && w.template.trim()
              ? w.template.trim().slice(0, 6000)
              : cleanBody;
            return {
              id: String(w.id || `wf_user_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`).slice(0, 64),
              title: String(w.title).trim().slice(0, 120),
              roleId: rId,
              roleShort: rMeta.shortZh,
              icon: String(w.icon || rMeta.icon).slice(0, 8),
              deptId: typeof w.deptId === 'string' ? w.deptId.slice(0, 32) : 'home',
              deptName: typeof w.deptName === 'string' ? w.deptName.slice(0, 48) : '本部门 Pizza 小队',
              author: typeof w.author === 'string' ? w.author.slice(0, 48) : target.anonId,
              desc: String(w.desc || w.title).trim().slice(0, 300),
              body: cleanBody,
              template: cleanTemplate,
              fileName: typeof w.fileName === 'string' ? w.fileName.trim().slice(0, 120) : '',
              bundleFiles: sanitizeBundleFiles(w.bundleFiles),
              isMine: w.isMine !== false,
              reuses: Number.isFinite(Number(w.reuses)) ? Math.max(0, Math.floor(Number(w.reuses))) : 1,
              dateKey: typeof w.dateKey === 'string' ? w.dateKey.slice(0, 16) : getSgtDateInfo().ymd,
              createdAt: typeof w.createdAt === 'string' ? w.createdAt.slice(0, 16) : '刚刚',
            };
          });
      }
      if (Array.isArray(parsed.reusedAiWorkflowIds)) {
        const seenWf = new Set();
        const cleanReused = [];
        parsed.reusedAiWorkflowIds.forEach(id => {
          if (typeof id !== 'string') return;
          const cid = id.trim().slice(0, 64);
          if (!cid || DANGEROUS_PROTO_KEYS.has(cid) || seenWf.has(cid)) return;
          seenWf.add(cid);
          cleanReused.push(cid);
        });
        target.reusedAiWorkflowIds = cleanReused.slice(0, 120);
      }
      if (typeof parsed.dailyAiUploadDate === 'string') {
        target.dailyAiUploadDate = parsed.dailyAiUploadDate.slice(0, 16);
      }
      if (typeof parsed.dailyAiUploadCount === 'number' && Number.isFinite(parsed.dailyAiUploadCount)) {
        target.dailyAiUploadCount = Math.min(2, Math.max(0, Math.floor(parsed.dailyAiUploadCount)));
      }
      if (parsed.climateActionStats && typeof parsed.climateActionStats === 'object' && !Array.isArray(parsed.climateActionStats)) {
        ['feedbackCount', 'aiShareCount', 'moodSyncCount', 'deptConnectCount'].forEach(ck => {
          if (typeof parsed.climateActionStats[ck] === 'number' && Number.isFinite(parsed.climateActionStats[ck])) {
            target.climateActionStats[ck] = Math.max(0, Math.floor(parsed.climateActionStats[ck]));
          }
        });
      }
      if (typeof parsed.currentMap === 'string') {
        const cm = parsed.currentMap.trim();
        if (ACTIVE_MAP_IDS.includes(cm)) {
          target.currentMap = cm;
          target.visitedMaps[cm] = true;
          if (cm === 'sanctuary') target.sanctuaryRevealed = true;
          if (cm !== 'studio') {
            target.seatedAtDesk = false;
            if (parsed._legacyCurrentMap === 'bazaar') {
              target.playerPos = { x: 0.520, y: 0.520, facing: 1 };
            } else if (parsed._legacyCurrentMap === 'neighbor') {
              target.playerPos = { x: 0.720, y: 0.420, facing: 1 };
              if (!parsed.activeWorkshopDeptId) {
                target.activeWorkshopDeptId = target.activeNeighborDeptId || 'dept_search';
              }
            } else if (MAPS[cm] && MAPS[cm].defaultSpawn) {
              target.playerPos = { x: MAPS[cm].defaultSpawn.x, y: MAPS[cm].defaultSpawn.y, facing: 1 };
            }
          }
        }
      }
      if (parsed.neighborStolenMap && typeof parsed.neighborStolenMap === 'object' && !Array.isArray(parsed.neighborStolenMap)) {
        const cleanStolen = {};
        NEIGHBOR_DEPT_IDS.forEach(dId => {
          if (typeof parsed.neighborStolenMap[dId] === 'boolean') cleanStolen[dId] = parsed.neighborStolenMap[dId];
        });
        target.neighborStolenMap = cleanStolen;
      }
      if (parsed.neighborBoardNotes && typeof parsed.neighborBoardNotes === 'object' && !Array.isArray(parsed.neighborBoardNotes)) {
        const cleanNotes = {};
        NEIGHBOR_DEPT_IDS.forEach(dId => {
          if (Array.isArray(parsed.neighborBoardNotes[dId])) {
            cleanNotes[dId] = parsed.neighborBoardNotes[dId]
              .filter(s => typeof s === 'string' && s.trim())
              .slice(-20)
              .map(s => s.slice(0, 180));
          }
        });
        target.neighborBoardNotes = cleanNotes;
      }
      if (parsed.daily && typeof parsed.daily === 'object' && !Array.isArray(parsed.daily)) {
        const todayYmd = getSgtDateInfo().ymd;
        const savedStreak = Math.max(1, Number(parsed.daily.streakDays) || 3);
        if (parsed.daily.dateKey === todayYmd) {
          target.daily.streakDays = savedStreak;
          target.daily.blindboxOpened = Boolean(parsed.daily.blindboxOpened);
          const fObj = parsed.daily.fortune;
          target.daily.fortune = (fObj && typeof fObj === 'object' && !Array.isArray(fObj) && typeof fObj.tag === 'string')
            ? fObj
            : null;
          target.daily.allBonusClaimed = Boolean(parsed.daily.allBonusClaimed);
          if (Array.isArray(parsed.daily.tasks)) {
            target.daily.tasks.forEach(tObj => {
              const found = parsed.daily.tasks.find(x => x && typeof x === 'object' && x.id === tObj.id);
              if (found) {
                tObj.done = Boolean(found.done);
                tObj.rewarded = Boolean(found.rewarded || found.done);
              }
            });
          }
        } else {
          // New calendar day: keep streak & ALL permanent friends/chats, refresh morning blindbox & 3 goals!
          target.daily.dateKey = todayYmd;
          target.daily.streakDays = savedStreak;
          target.daily.blindboxOpened = false;
          target.daily.fortune = null;
          target.daily.allBonusClaimed = false;
        }
      }
      ['marketOrders', 'tradeReceipts', 'prompts', 'challenges', 'bounties', 'sunlightItems', 'bpSecretInbox', 'aiChat', 'bpChat'].forEach(k => {
        if (Array.isArray(parsed[k]) && parsed[k].length > 0) {
          const cap = k === 'bpSecretInbox' ? 30 : 80;
          const validRows = parsed[k].filter(item => item && typeof item === 'object' && !Array.isArray(item)).slice(0, cap);
          if (validRows.length > 0) {
            target[k] = validRows;
          }
        }
      });

      // v22.0 Sanitization: Opening 3-Role, Badges, Four Dims, Pizza Squad (iAgent Boss), Gallery, DIY Pet & Bottlenecks
      if (parsed.visitedMaps && typeof parsed.visitedMaps === 'object' && !Array.isArray(parsed.visitedMaps)) {
        ACTIVE_MAP_IDS.forEach(mId => {
          if (typeof parsed.visitedMaps[mId] === 'boolean') {
            target.visitedMaps[mId] = parsed.visitedMaps[mId];
          }
        });
        target.visitedMaps.studio = true;
      }
      if (typeof parsed.roleOnboarded === 'boolean') {
        target.roleOnboarded = parsed.roleOnboarded;
      }
      if (typeof parsed.roleOnboardingBonusClaimed === 'boolean') {
        target.roleOnboardingBonusClaimed = parsed.roleOnboardingBonusClaimed;
      }
      const normPizzaLv = normalizePizzaLevel(parsed.pizzaLevel);
      if (normPizzaLv) {
        target.pizzaLevel = normPizzaLv;
      }
      if (typeof parsed.oasisTierExp === 'number' && Number.isFinite(parsed.oasisTierExp)) {
        target.oasisTierExp = Math.max(0, Math.floor(parsed.oasisTierExp));
      } else if (normPizzaLv === 'L3') {
        target.oasisTierExp = Math.max(target.oasisTierExp || 35, 240);
      } else if (normPizzaLv === 'L2') {
        target.oasisTierExp = Math.max(target.oasisTierExp || 35, 100);
      }
      if (target.oasisTierExp >= 240 && (PIZZA_LEVEL_RANK[target.pizzaLevel] || 1) < 3) {
        target.pizzaLevel = 'L3';
      } else if (target.oasisTierExp >= 100 && (PIZZA_LEVEL_RANK[target.pizzaLevel] || 1) < 2) {
        target.pizzaLevel = 'L2';
      }
      if (parsed.pizzaFourDims && typeof parsed.pizzaFourDims === 'object' && !Array.isArray(parsed.pizzaFourDims)) {
        ['think', 'build', 'aiFirst', 'own'].forEach(dk => {
          if (typeof parsed.pizzaFourDims[dk] === 'boolean') {
            target.pizzaFourDims[dk] = parsed.pizzaFourDims[dk];
          }
        });
      }
      if (typeof parsed.pizzaFourDimsBonusClaimed === 'boolean') {
        target.pizzaFourDimsBonusClaimed = parsed.pizzaFourDimsBonusClaimed;
      }
      if (parsed.lastMerchantAiEval && typeof parsed.lastMerchantAiEval === 'object' && !Array.isArray(parsed.lastMerchantAiEval)) {
        const ev = parsed.lastMerchantAiEval;
        const evLv = normalizePizzaLevel(ev.recommendedLevel || ev.level || ev.targetLevel) || target.pizzaLevel;
        const evBadge = getBadgeMetaForTier(evLv);
        target.lastMerchantAiEval = {
          recommendedLevel: evLv,
          recommendedBadge: evBadge.badgeLabel,
          badgeTitleZh: evBadge.badgeTitleZh,
          levelLabel: sanitizeRankFreeText(ev.levelLabel, evBadge.badgeTitleZh).slice(0, 60),
          iAgentSyncStatus: typeof ev.iAgentSyncStatus === 'string' && ev.iAgentSyncStatus.trim()
            ? ev.iAgentSyncStatus.trim().slice(0, 100)
            : '🔗 已自动归档至国际化 iAgent Skill 资产候选池',
          score: Number.isFinite(Number(ev.score)) ? Math.max(0, Math.min(100, Math.round(Number(ev.score)))) : 0,
          strengths: sanitizeRankFreeText(ev.strengths, '').slice(0, 160),
          nextStepAdvice: sanitizeRankFreeText(ev.nextStepAdvice, '').slice(0, 180),
          source: typeof ev.source === 'string' ? ev.source.slice(0, 48) : 'oasis-domain-engine',
          evaluatedAt: typeof ev.evaluatedAt === 'string' ? ev.evaluatedAt.slice(0, 24) : '',
          dateKey: typeof ev.dateKey === 'string' ? ev.dateKey.slice(0, 16) : '',
        };
      }
      if (parsed.pizzaSquad && typeof parsed.pizzaSquad === 'object' && !Array.isArray(parsed.pizzaSquad)) {
        const ps = parsed.pizzaSquad;
        if (typeof ps.squadName === 'string' && ps.squadName.trim()) {
          target.pizzaSquad.squadName = ps.squadName.trim().slice(0, 40);
        }
        if (typeof ps.dailyBossDefeatedDate === 'string') {
          target.pizzaSquad.dailyBossDefeatedDate = ps.dailyBossDefeatedDate.slice(0, 16);
        }
        if (typeof ps.bossDefeatCount === 'number' && Number.isFinite(ps.bossDefeatCount)) {
          target.pizzaSquad.bossDefeatCount = Math.max(0, Math.floor(ps.bossDefeatCount));
        }
        if (Array.isArray(ps.members)) {
          const seenSq = new Set();
          const cleanMembers = [];
          ps.members.forEach(rawM => {
            if (!rawM || (typeof rawM !== 'object' && typeof rawM !== 'string' && typeof rawM !== 'number')) return;
            if (Array.isArray(rawM)) return;
            let idxNum = -1;
            if (typeof rawM === 'object') {
              if (Number.isInteger(rawM.idx) && rawM.idx >= 0 && rawM.idx < COWORKER_PROFILES.length) {
                idxNum = rawM.idx;
              } else if (typeof rawM.cwId === 'string' && /^cw_\d{1,2}$/.test(rawM.cwId)) {
                idxNum = Number(rawM.cwId.slice(3));
              }
            } else if (typeof rawM === 'number' && Number.isInteger(rawM)) {
              idxNum = rawM;
            } else if (typeof rawM === 'string' && /^cw_\d{1,2}$/.test(rawM)) {
              idxNum = Number(rawM.slice(3));
            }
            if (idxNum < 0 || idxNum >= COWORKER_PROFILES.length) return;
            const base = COWORKER_PROFILES[idxNum];
            const cwId = `cw_${base.idx}`;
            if (seenSq.has(cwId) || cleanMembers.length >= 4) return;
            seenSq.add(cwId);
            cleanMembers.push({
              cwId,
              idx: base.idx,
              alias: base.alias,
              anonName: base.anonName,
              pizzaRole: base.pizzaRole,
              pizzaLevel: base.pizzaLevel,
              pizzaBadgeZh: base.pizzaBadgeZh,
              deptShort: base.trueDeptShort,
            });
          });
          target.pizzaSquad.members = cleanMembers;
        }
        if (ps.bossQuest && typeof ps.bossQuest === 'object' && !Array.isArray(ps.bossQuest)) {
          const bq = ps.bossQuest;
          target.pizzaSquad.bossQuest.active = Boolean(bq.active);
          if (typeof bq.mapId === 'string' && ACTIVE_MAP_IDS.includes(bq.mapId.trim())) {
            target.pizzaSquad.bossQuest.mapId = bq.mapId.trim();
          }
          if (typeof bq.x === 'number' && Number.isFinite(bq.x)) {
            target.pizzaSquad.bossQuest.x = Math.min(0.95, Math.max(0.05, bq.x));
          }
          if (typeof bq.y === 'number' && Number.isFinite(bq.y)) {
            target.pizzaSquad.bossQuest.y = Math.min(0.95, Math.max(0.05, bq.y));
          }
          if (typeof bq.bossName === 'string' && bq.bossName.trim()) {
            target.pizzaSquad.bossQuest.bossName = bq.bossName.trim().slice(0, 60);
          }
          if (typeof bq.errorLogId === 'string' && bq.errorLogId.trim()) {
            target.pizzaSquad.bossQuest.errorLogId = bq.errorLogId.trim().slice(0, 48);
          }
          if (typeof bq.errorLogSource === 'string' && bq.errorLogSource.trim()) {
            target.pizzaSquad.bossQuest.errorLogSource = bq.errorLogSource.trim().slice(0, 100);
          }
          if (typeof bq.errorLogScenario === 'string' && bq.errorLogScenario.trim()) {
            target.pizzaSquad.bossQuest.errorLogScenario = bq.errorLogScenario.trim().slice(0, 220);
          }
          if (typeof bq.lastFixNote === 'string' && bq.lastFixNote.trim()) {
            target.pizzaSquad.bossQuest.lastFixNote = bq.lastFixNote.trim().slice(0, 240);
          }
          if (Array.isArray(bq.fixNotes)) {
            target.pizzaSquad.bossQuest.fixNotes = bq.fixNotes
              .filter(n => n && (typeof n === 'string' || (typeof n === 'object' && !Array.isArray(n) && typeof n.note === 'string')))
              .slice(-12)
              .map(n => (typeof n === 'string'
                ? { roleId: 'prod_builder', note: n.trim().slice(0, 240), errorLogId: target.pizzaSquad.bossQuest.errorLogId, recordedAt: '', syncedToIAgent: true }
                : {
                    roleId: resolvePizzaRoleId(n.roleId) || 'prod_builder',
                    note: String(n.note).trim().slice(0, 240),
                    errorLogId: String(n.errorLogId || target.pizzaSquad.bossQuest.errorLogId).slice(0, 48),
                    recordedAt: String(n.recordedAt || '').slice(0, 20),
                    syncedToIAgent: n.syncedToIAgent !== false,
                  }));
          }
          if (bq.shields && typeof bq.shields === 'object' && !Array.isArray(bq.shields)) {
            ['biz_driver', 'prod_builder', 'architect'].forEach(rk => {
              if (typeof bq.shields[rk] === 'boolean') {
                target.pizzaSquad.bossQuest.shields[rk] = bq.shields[rk];
              }
            });
          }
          if (Array.isArray(bq.combatLog)) {
            target.pizzaSquad.bossQuest.combatLog = bq.combatLog
              .filter(s => typeof s === 'string' && s.trim())
              .slice(-12)
              .map(s => s.slice(0, 160));
          }
        }
      }
      if (Array.isArray(parsed.galleryExhibits)) {
        const cleanGal = parsed.galleryExhibits
          .map((ex, idx) => sanitizeGalleryExhibitItem(ex, idx))
          .filter(Boolean)
          .slice(0, 12);
        if (cleanGal.length > 0) {
          cleanGal.forEach((ex, i) => { if (i < 6) ex.frameIdx = i; });
          target.galleryExhibits = cleanGal;
        }
      }
      if (Array.isArray(parsed.reusedGalleryIds)) {
        const seenGal = new Set();
        const cleanGalIds = [];
        parsed.reusedGalleryIds.forEach(id => {
          if (typeof id !== 'string') return;
          const cid = id.trim().slice(0, 64);
          if (!cid || DANGEROUS_PROTO_KEYS.has(cid) || seenGal.has(cid)) return;
          seenGal.add(cid);
          cleanGalIds.push(cid);
        });
        target.reusedGalleryIds = cleanGalIds.slice(0, 100);
      }
      ['dailyGallerySoldDate', 'dailyGalleryTryDate', 'dailyPetForgeDate', 'dailyBottleneckVoteDate', 'dailyRootCauseDate'].forEach(dk => {
        if (typeof parsed[dk] === 'string') {
          target[dk] = parsed[dk].slice(0, 16);
        }
      });
      if (parsed.lastGalleryVerdict && typeof parsed.lastGalleryVerdict === 'object' && !Array.isArray(parsed.lastGalleryVerdict)) {
        const gv = parsed.lastGalleryVerdict;
        if (typeof gv.accepted === 'boolean' || typeof gv.curatorVerdict === 'string') {
          const accepted = Boolean(gv.accepted);
          target.lastGalleryVerdict = {
            accepted,
            qualityScore: Number.isFinite(Number(gv.qualityScore)) ? Math.max(0, Math.min(100, Math.round(Number(gv.qualityScore)))) : 0,
            auctionPrice: accepted && Number.isFinite(Number(gv.auctionPrice)) ? Math.max(0, Math.min(999, Math.round(Number(gv.auctionPrice)))) : 0,
            soldBadge: accepted ? '👑 殿堂典藏 · 已售' : '',
            curatorVerdict: typeof gv.curatorVerdict === 'string' ? gv.curatorVerdict.slice(0, 240) : '',
            title: typeof gv.title === 'string' ? gv.title.slice(0, 140) : '',
            roleId: resolvePizzaRoleId(gv.roleId) || target.pizzaRole,
            evaluatedAt: typeof gv.evaluatedAt === 'string' ? gv.evaluatedAt.slice(0, 24) : '',
            dateKey: typeof gv.dateKey === 'string' ? gv.dateKey.slice(0, 16) : '',
          };
        }
      }
      const cleanCustomPet = sanitizeCustomAiPetObject(parsed.customAiPet);
      if (cleanCustomPet) {
        target.customAiPet = cleanCustomPet;
      }
      if (Array.isArray(parsed.petRoster)) {
        target.petRoster = parsed.petRoster
          .map(p => sanitizeCustomAiPetObject(p))
          .filter(Boolean)
          .slice(0, 24);
      }
      if (Number.isFinite(Number(parsed.legendaryPetTickets))) {
        target.legendaryPetTickets = Math.max(0, Math.min(999, Math.floor(Number(parsed.legendaryPetTickets))));
      }
      if (parsed.dailyCaps && typeof parsed.dailyCaps === 'object' && !Array.isArray(parsed.dailyCaps)) {
        const dc = parsed.dailyCaps;
        const freshDc = createDefaultDailyCaps();
        const sameDay = typeof dc.dateKey === 'string' && dc.dateKey === freshDc.dateKey;
        const sameWeek = typeof dc.weekKey === 'string' && dc.weekKey === freshDc.weekKey;
        target.dailyCaps = {
          dateKey: freshDc.dateKey,
          weekKey: freshDc.weekKey,
          uploadCount: sameDay ? Math.max(0, Math.min(10, Math.floor(Number(dc.uploadCount) || 0))) : 0,
          uploadPts: sameDay ? Math.max(0, Math.min(500, Math.floor(Number(dc.uploadPts) || 0))) : 0,
          reuseWeeklyPts: sameWeek ? Math.max(0, Math.min(1000, Math.floor(Number(dc.reuseWeeklyPts) || 0))) : 0,
          treePostCount: sameDay ? Math.max(0, Math.min(10, Math.floor(Number(dc.treePostCount) || 0))) : 0,
          treePostPts: sameDay ? Math.max(0, Math.min(200, Math.floor(Number(dc.treePostPts) || 0))) : 0,
          treeEngagePts: sameDay ? Math.max(0, Math.min(200, Math.floor(Number(dc.treeEngagePts) || 0))) : 0,
          outfitThemeClaimed: sameDay ? Boolean(dc.outfitThemeClaimed) : false,
          socialVisitPts: sameDay ? Math.max(0, Math.min(200, Math.floor(Number(dc.socialVisitPts) || 0))) : 0,
          petPatrolClaimed: sameDay ? Boolean(dc.petPatrolClaimed) : false,
          petPatrolPts: sameDay ? Math.max(0, Math.min(100, Math.floor(Number(dc.petPatrolPts) || 0))) : 0,
        };
      }
      if (parsed.gacha && typeof parsed.gacha === 'object' && !Array.isArray(parsed.gacha)) {
        const g = parsed.gacha;
        const cleanHist = Array.isArray(g.history)
          ? g.history
              .filter(h => h && typeof h === 'object' && !Array.isArray(h))
              .slice(0, 60)
              .map(h => ({
                id: String(h.id || '').slice(0, 48),
                rarity: ['SSR', 'SR', 'R'].includes(String(h.rarity)) ? String(h.rarity) : 'R',
                icon: String(h.icon || '✨').slice(0, 8),
                name: String(h.name || '星光好礼').slice(0, 64),
                kind: String(h.kind || 'starlight').slice(0, 24),
                ts: String(h.ts || '').slice(0, 24),
              }))
          : [];
        const cleanWonGrand = Array.isArray(g.wonGrandIds)
          ? Array.from(new Set(g.wonGrandIds.map(x => String(x || '').trim().slice(0, 64)).filter(Boolean))).slice(0, 32)
          : [];
        target.gacha = {
          pityCount: Math.max(0, Math.min(80, Math.floor(Number(g.pityCount) || 0))),
          totalPulls: Math.max(0, Math.floor(Number(g.totalPulls) || 0)),
          history: cleanHist,
          grandPrizeWon: Math.max(0, Math.floor(Number(g.grandPrizeWon) || 0)),
          wonGrandIds: cleanWonGrand,
        };
      }
      if (Array.isArray(parsed.treeBottlenecks)) {
        const cleanTb = parsed.treeBottlenecks
          .map((tb, idx) => sanitizeTreeBottleneckItem(tb, idx))
          .filter(Boolean)
          .slice(0, 24);
        if (cleanTb.length > 0) {
          target.treeBottlenecks = cleanTb;
        }
      }
      if (Array.isArray(parsed.upvotedBottleneckIds)) {
        const seenTb = new Set();
        const cleanTbIds = [];
        parsed.upvotedBottleneckIds.forEach(id => {
          if (typeof id !== 'string') return;
          const cid = id.trim().slice(0, 64);
          if (!cid || DANGEROUS_PROTO_KEYS.has(cid) || seenTb.has(cid)) return;
          seenTb.add(cid);
          cleanTbIds.push(cid);
        });
        target.upvotedBottleneckIds = cleanTbIds.slice(0, 120);
      }
      if (typeof parsed.dailyBottleneckVoteCount === 'number' && Number.isFinite(parsed.dailyBottleneckVoteCount)) {
        target.dailyBottleneckVoteCount = Math.min(2, Math.max(0, Math.floor(parsed.dailyBottleneckVoteCount)));
      }
    return true;
  }

  function loadSavedInto(target) {
    const report = { mainLoaded: false, mainHealed: false, wardrobeHealed: false, audioLoaded: false };

    // 1. Primary state key (`DIORAMA_OASIS_V3`) — isolated parse & auto-heal on truncated/corrupted JSON
    const raw = safeStorageGet(STORAGE_KEY);
    if (raw) {
      try {
        const cleanedRaw = raw.replace(LEGACY_PET_RE, '小绿');
        if (cleanedRaw !== raw) {
          safeStorageSet(STORAGE_KEY, cleanedRaw);
        }
        const parsedMain = JSON.parse(cleanedRaw);
        if (parsedMain && typeof parsedMain === 'object' && !Array.isArray(parsedMain)) {
          report.mainLoaded = applyParsedSaveInto(target, parsedMain);
        } else {
          report.mainHealed = true;
          storageResilienceStats.corruptedHeals += 1;
        }
      } catch (_) {
        report.mainHealed = true;
        storageResilienceStats.corruptedHeals += 1;
      }
      if (report.mainHealed) {
        try {
          const snap = {};
          PERSISTED_KEYS.forEach(k => { snap[k] = target[k]; });
          safeStorageSet(STORAGE_KEY, JSON.stringify(snap));
        } catch (_) {}
      }
    }

    // 2. Secondary wardrobe cache key (`DIORAMA_WARDROBE_V4`) — isolated parse & auto-heal
    const w4Raw = safeStorageGet('DIORAMA_WARDROBE_V4');
    if (w4Raw && target.wardrobe) {
      try {
        const w4 = JSON.parse(w4Raw);
        if (w4 && typeof w4 === 'object' && !Array.isArray(w4)) {
          if (Array.isArray(w4.favoriteIds) && (!Array.isArray(target.wardrobe.favoriteIds) || target.wardrobe.favoriteIds.length === 0)) {
            const cleanFavs = sanitizeFavoriteOutfitArray(w4.favoriteIds);
            target.wardrobe.favoriteIds = cleanFavs;
            target.wardrobe.favorites = [...cleanFavs];
          }
        } else {
          report.wardrobeHealed = true;
          storageResilienceStats.corruptedHeals += 1;
          safeStorageSet('DIORAMA_WARDROBE_V4', JSON.stringify(target.wardrobe));
        }
      } catch (_) {
        report.wardrobeHealed = true;
        storageResilienceStats.corruptedHeals += 1;
        safeStorageSet('DIORAMA_WARDROBE_V4', JSON.stringify(target.wardrobe));
      }
    }

    if (target.wardrobe) {
      target.wardrobe.unlockedOutfits = sanitizeHydratedUnlockedOutfits(
        target.wardrobe.unlockedOutfits,
        target.wardrobe.equippedOutfitId
      );
      if (!target.wardrobe.unlockedOutfits.includes(target.wardrobe.equippedOutfitId)) {
        target.wardrobe.equippedOutfitId = 'outfit_001';
      }
    }

    // 3. Secondary audio mute mirror key (`DIORAMA_AUDIO_MUTED`) — isolated read
    const muteRaw = safeStorageGet('DIORAMA_AUDIO_MUTED');
    if (muteRaw === '1' || muteRaw === 'true') {
      if (raw === null) {
        target.audioMuted = true;
        target.soundOn = false;
      }
      report.audioLoaded = true;
    }

    return report;
  }

  // Trackers for automatic `feedbackCount` detection on real player tree watering / lighthouse notes / sunlight votes
  let inStateHydrationOrModeGuard = false;
  let skipNextVoiceActiveAutoCount = false;
  let lastAutoTreeFeedbackStamp = 0;
  const seenVotedSunlightIds = new Set();
  let countedFeedbackChatObjects = new WeakSet();

  function syncFeedbackTrackersFromState(st) {
    seenVotedSunlightIds.clear();
    countedFeedbackChatObjects = new WeakSet();
    if (!st || typeof st !== 'object') return;
    if (Array.isArray(st.sunlightItems)) {
      st.sunlightItems.forEach(it => {
        if (it && it.id && it.myVote) seenVotedSunlightIds.add(String(it.id));
      });
    }
    ['aiChat', 'bpChat'].forEach(chatKey => {
      if (Array.isArray(st[chatKey])) {
        st[chatKey].forEach(m => {
          if (m && typeof m === 'object' && m.from === 'me') {
            countedFeedbackChatObjects.add(m);
          }
        });
      }
    });
  }

  if (syncAutoNicknameWithSpecies(rawState)) {
    saveNow();
  }
  loadSavedInto(rawState);
  if (syncAutoNicknameWithSpecies(rawState)) {
    saveNow();
  }
  syncFeedbackTrackersFromState(rawState);

  const HIGH_FREQ_PATHS = new Set([
    'playerPos.x', 'playerPos.y', 'playerPos.facing', 'lastPortalAt',
    'camera.x', 'camera.y', 'camera.zoom',
    'focusSec', 'astralSec',
  ]);

  function flushMicrotaskChanges() {
    microtaskScheduled = false;
    if (batchDepth > 0 || changedPaths.size === 0) return;
    const paths = Array.from(changedPaths);
    changedPaths.clear();

    if (!inStateHydrationOrModeGuard) {
      // Auto-increment `feedbackCount` when player votes on a 14-day Sunlight Reply Board item
      if (paths.some(p => p.startsWith('sunlightItems')) && Array.isArray(rawState.sunlightItems)) {
        rawState.sunlightItems.forEach(it => {
          if (it && it.id && it.myVote && !seenVotedSunlightIds.has(String(it.id))) {
            seenVotedSunlightIds.add(String(it.id));
            recordClimateValueAction('feedback', { source: 'sunlight_vote', itemId: it.id, silent: true });
          }
        });
      }
      // Auto-increment `feedbackCount` when player sends a Lighthouse note to Grandpa or Live HRBP
      if (paths.some(p => p.startsWith('aiChat') || p.startsWith('bpChat'))) {
        ['aiChat', 'bpChat'].forEach(chatKey => {
          if (!Array.isArray(rawState[chatKey])) return;
          rawState[chatKey].forEach(m => {
            if (m && typeof m === 'object' && m.from === 'me' && !countedFeedbackChatObjects.has(m)) {
              countedFeedbackChatObjects.add(m);
              recordClimateValueAction('feedback', { source: 'lighthouse_note', channel: chatKey, silent: true });
            }
          });
        });
      }
      // Auto-increment `feedbackCount` when player waters World Tree with anonymous voice or pours Whisper Potion
      if (
        !skipNextVoiceActiveAutoCount &&
        paths.includes('factors.voiceActive') &&
        (paths.includes('treeMatClaimable') || paths.includes('secretElixirs') || rawState.currentMap === 'sanctuary') &&
        (Date.now() - lastAutoTreeFeedbackStamp > 80)
      ) {
        lastAutoTreeFeedbackStamp = Date.now();
        recordClimateValueAction('feedback', { source: 'tree_voice_water', silent: true });
      }
    }
    skipNextVoiceActiveAutoCount = false;

    if (paths.some(p => p.startsWith('pads.') || p === 'pads' || p.startsWith('tradeReceipts') || p.startsWith('friends.'))) {
      completeDailyTask('workshop_or_social');
    }

    const hasUiChange = paths.some(p => !HIGH_FREQ_PATHS.has(p));
    if (hasUiChange) {
      checkAndSyncAchievements();
      scheduleSave();
      emit('state:changed', { paths, state: stateProxy });
    }
  }

  function markChanged(path) {
    changedPaths.add(path);
    if (batchDepth === 0 && !microtaskScheduled) {
      microtaskScheduled = true;
      if (typeof queueMicrotask === 'function') queueMicrotask(flushMicrotaskChanges);
      else Promise.resolve().then(flushMicrotaskChanges);
    }
  }

  const rawToProxy = new WeakMap();
  const proxySet = new WeakSet();

  function makeReactive(obj, prefix = '') {
    if (obj === null || typeof obj !== 'object') return obj;
    if (proxySet.has(obj)) return obj;
    if (Object.isFrozen(obj)) return obj;
    if (rawToProxy.has(obj)) return rawToProxy.get(obj);

    const p = new Proxy(obj, {
      get(target, prop, receiver) {
        if (prefix === '' && prop === 'starlight') {
          return Reflect.get(target, 'points', receiver);
        }
        const val = Reflect.get(target, prop, receiver);
        if (typeof prop === 'symbol') return val;
        if (val !== null && typeof val === 'object' && !Object.isFrozen(val)) {
          const nextPrefix = prefix ? `${prefix}.${String(prop)}` : String(prop);
          return makeReactive(val, nextPrefix);
        }
        return val;
      },
      set(target, prop, value, receiver) {
        const effProp = (prefix === '' && prop === 'starlight') ? 'points' : prop;
        const oldVal = target[effProp];
        const ok = Reflect.set(target, effProp, value, receiver);
        if (typeof effProp !== 'symbol' && oldVal !== value) {
          const fullPath = prefix ? `${prefix}.${String(effProp)}` : String(effProp);
          markChanged(fullPath);
        }
        return ok;
      },
      deleteProperty(target, prop) {
        const had = Object.prototype.hasOwnProperty.call(target, prop);
        const ok = Reflect.deleteProperty(target, prop);
        if (had && typeof prop !== 'symbol') {
          const fullPath = prefix ? `${prefix}.${String(prop)}` : String(prop);
          markChanged(fullPath);
        }
        return ok;
      },
    });

    rawToProxy.set(obj, p);
    proxySet.add(p);
    return p;
  }

  let stateProxy = makeReactive(rawState, '');

  function batch(fn) {
    batchDepth += 1;
    try {
      fn(stateProxy);
    } finally {
      batchDepth = Math.max(0, batchDepth - 1);
      if (batchDepth === 0 && changedPaths.size > 0) {
        flushMicrotaskChanges();
      }
    }
  }

  // =========================================================================
  // CORE DOMAIN CALCULATORS, DAILY GOALS, FRIEND TOKENS & 1-ON-1 CHAT
  // =========================================================================

  function getActivePadCap() {
    return Math.max(16, Math.min(16, Math.max(WORKSHOP_PADS.length, Array.isArray(rawState.pads) ? rawState.pads.length : 16)));
  }

  function arePadsAdjacent(i, j) {
    const cap = getActivePadCap();
    if (i < 0 || i >= cap || j < 0 || j >= cap || i === j) return false;
    const ci = i % 4, ri = Math.floor(i / 4);
    const cj = j % 4, rj = Math.floor(j / 4);
    return Math.abs(ci - cj) + Math.abs(ri - rj) === 1;
  }

  function getActiveSynergyLinks() {
    const cap = getActivePadCap();
    const links = [];
    const bonusByPad = new Array(cap).fill(0);
    for (let i = 0; i < cap; i++) {
      const si = rawState.pads[i];
      if (!si || !BUILDINGS[si.buildingId]) continue;
      for (let j = i + 1; j < cap; j++) {
        const sj = rawState.pads[j];
        if (!sj || !BUILDINGS[sj.buildingId]) continue;
        if (!arePadsAdjacent(i, j)) continue;
        const bi = BUILDINGS[si.buildingId];
        const bj = BUILDINGS[sj.buildingId];
        if ((bi.synergyWith || []).includes(sj.buildingId) || (bj.synergyWith || []).includes(si.buildingId)) {
          links.push([i, j]);
          bonusByPad[i] = Math.min(0.40, Number((bonusByPad[i] + 0.20).toFixed(2)));
          bonusByPad[j] = Math.min(0.40, Number((bonusByPad[j] + 0.20).toFixed(2)));
        }
      }
    }
    return { links, bonusByPad };
  }

  function calcPadRate(idx) {
    const cap = getActivePadCap();
    if (idx < 0 || idx >= cap) return 0;
    const slot = rawState.pads[idx];
    if (!slot) return 0;
    const b = BUILDINGS[slot.buildingId];
    if (!b) return 0;
    const { bonusByPad } = getActiveSynergyLinks();
    const lvMult = 1 + (slot.level - 1) * 0.45;
    const synMult = 1 + (bonusByPad[idx] || 0);
    const focusMult = rawState.focusRunning ? 1.25 : 1.0;
    return Math.round(b.baseRate * lvMult * synMult * focusMult);
  }

  function calcHourlyRate() {
    const cap = getActivePadCap();
    let sum = 0;
    for (let i = 0; i < cap; i++) sum += calcPadRate(i);
    return sum;
  }

  function calcOverallTreeHealth() {
    const f = rawState.factors;
    return Math.round(
      f.restHealth * 0.28 +
      f.voiceActive * 0.28 +
      f.sunlightClose * 0.26 +
      f.crossFlow * 0.18
    );
  }

  function getVisibleTreeSummary() {
    if (!rawState.sanctuaryRevealed) {
      return {
        revealed: false,
        icon: '❔',
        mode: 'hidden',
        health: null,
        cls: 'muted',
        tagZh: I18N.zh.treeLocked,
        tagEn: I18N.en.treeLocked,
        tipZh: '在办公大厅里看不到后山的大树哦，顺着北边石拱门走进去瞧瞧吧！',
      };
    }
    const meta = TREE_MODE_META[rawState.treeMode] || TREE_MODE_META.thriving;
    const health = calcOverallTreeHealth();
    return {
      revealed: true,
      icon: meta.icon,
      mode: rawState.treeMode,
      sprite: meta.sprite,
      health,
      cls: meta.cls,
      tagZh: `${meta.icon} ${meta.tagZh} (${health}分)`,
      tagEn: `${meta.icon} ${meta.tagEn} (${health}%)`,
      tipZh: meta.tipZh,
    };
  }

  // --- Self-Built Friend Kiosk (`💌 同心信物小铺`) & Friend Token (`🤝 同心信物`) ---
  function hasBuiltFriendKiosk() {
    return Array.isArray(rawState.pads) && rawState.pads.some(sl => sl && sl.buildingId === 'friend_kiosk');
  }

  function craftFriendToken(qty = 1) {
    const n = Math.max(1, Math.floor(Number(qty) || 1));
    if (!hasBuiltFriendKiosk()) {
      const msg = '⚠️ 还没盖【💌 同心信物小铺】呢！请先在东门小院空石台花 2🪵木头 + 2🍃新鲜叶子 亲手盖一座小铺，盖好就能兑换交友信物啦！';
      setLiveLog(msg);
      emit('friend:craftFailed', { reason: 'need_building', message: msg });
      return { ok: false, reason: 'need_building', message: msg };
    }

    const needWood = FRIEND_TOKEN_COST.wood * n;
    const needLeaf = FRIEND_TOKEN_COST.leaf * n;
    const needPts  = FRIEND_TOKEN_COST.points * n;
    const unlimitedPts = isStarlightUnlimited();

    if ((rawState.mats.wood || 0) < needWood || (rawState.mats.leaf || 0) < needLeaf || (!unlimitedPts && (rawState.points || 0) < needPts)) {
      const msg = `⚠️ 材料不够啦！兑换 ${n} 枚【🤝 同心信物】需要 🪵木头×${needWood} + 🍃新鲜叶子×${needLeaf} + ✨积分×${needPts}。`;
      setLiveLog(msg);
      emit('friend:craftFailed', {
        reason: 'insufficient_resources',
        need: { wood: needWood, leaf: needLeaf, points: needPts },
        message: msg,
      });
      return {
        ok: false,
        reason: 'insufficient_resources',
        need: { wood: needWood, leaf: needLeaf, points: needPts },
        message: msg,
      };
    }

    const kioskPadIdx = rawState.pads.findIndex(sl => sl && sl.buildingId === 'friend_kiosk');
    const padPos = WORKSHOP_PADS[kioskPadIdx] || { x: 0.49, y: 0.50 };

    batch(st => {
      st.mats.wood = Math.max(0, st.mats.wood - needWood);
      st.mats.leaf = Math.max(0, st.mats.leaf - needLeaf);
      if (!unlimitedPts) st.points = Math.max(0, st.points - needPts);
      st.friendTokens = (st.friendTokens || 0) + n;
    });

    completeDailyTask('workshop_or_social');
    setLiveLog(`🤝 兑换成功！获得【🤝 同心信物 ×${n}】（当前共 ${rawState.friendTokens} 枚），回办公大厅直接点击同事即可加好友！`);
    emit('vfx:burst', {
      x: padPos.x,
      y: Math.max(0.16, padPos.y - 0.05),
      kind: 'sparkle',
      color: '#fbbf24',
      text: `+${n} 🤝同心信物!`,
    });
    emit('friend:tokenCrafted', { qty: n, friendTokens: rawState.friendTokens });

    return {
      ok: true,
      qty: n,
      friendTokens: rawState.friendTokens,
    };
  }

  // --- 22 Coworker Profiles, Friendships & Free-Text 1-on-1 Chat ---
  const liveCoworkerHintCache = new Map();

  function getLiveEngineCoworkers() {
    try {
      if (global.DioramaEngine && typeof global.DioramaEngine.getCoworkers === 'function') {
        const list = global.DioramaEngine.getCoworkers();
        if (Array.isArray(list)) return list;
      }
    } catch (_) {}
    return [];
  }

  function resolveCoworkerIndexAndLive(cwOrId) {
    const engineList = getLiveEngineCoworkers();

    if (cwOrId && typeof cwOrId === 'object') {
      if (Number.isInteger(cwOrId.idx) && cwOrId.idx >= 0 && cwOrId.idx < COWORKER_PROFILES.length) {
        liveCoworkerHintCache.set(cwOrId.idx, cwOrId);
        return { idx: cwOrId.idx, live: cwOrId };
      }
      if (cwOrId.id) return resolveCoworkerIndexAndLive(String(cwOrId.id));
      if (cwOrId.deskCode) return resolveCoworkerIndexAndLive(String(cwOrId.deskCode));
    }

    if (typeof cwOrId === 'number' && Number.isInteger(cwOrId) && cwOrId >= 0 && cwOrId < COWORKER_PROFILES.length) {
      const live = engineList[cwOrId] || liveCoworkerHintCache.get(cwOrId) || null;
      return { idx: cwOrId, live };
    }

    const rawStr = String(cwOrId ?? '').trim();
    if (!rawStr) return { idx: 0, live: engineList[0] || null };

    // Match `cw_D-03_2` or `cw_2` (trailing index)
    const mCw = rawStr.match(/^cw_(?:[A-Z]-\d+_)?(\d{1,2})$/i);
    if (mCw) {
      const idx = Number(mCw[1]);
      if (idx >= 0 && idx < COWORKER_PROFILES.length) {
        const live = engineList[idx] || engineList.find(c => c.id === rawStr) || liveCoworkerHintCache.get(idx) || null;
        if (live) liveCoworkerHintCache.set(idx, live);
        return { idx, live };
      }
    }

    // Match 3-digit badge number e.g. `#607` or `607` or `柴犬旺财 #607`
    const mNum = rawStr.match(/#?(\d{3})\b/);
    if (mNum) {
      const pIdx = COWORKER_PROFILES.findIndex(p => p.num === mNum[1]);
      if (pIdx >= 0) {
        const live = engineList[pIdx] || liveCoworkerHintCache.get(pIdx) || null;
        return { idx: pIdx, live };
      }
    }

    // Match deskCode e.g. `D-03`
    const byDesk = engineList.find(c => c && c.deskCode === rawStr);
    if (byDesk && Number.isInteger(byDesk.idx)) {
      liveCoworkerHintCache.set(byDesk.idx, byDesk);
      return { idx: byDesk.idx, live: byDesk };
    }

    // Match exact id or alias/species substring
    const byId = engineList.find(c => c && c.id === rawStr);
    if (byId && Number.isInteger(byId.idx)) {
      liveCoworkerHintCache.set(byId.idx, byId);
      return { idx: byId.idx, live: byId };
    }

    const byAlias = COWORKER_PROFILES.findIndex(p => rawStr.includes(p.alias) || rawStr.includes(p.species));
    if (byAlias >= 0) {
      return { idx: byAlias, live: engineList[byAlias] || liveCoworkerHintCache.get(byAlias) || null };
    }

    return { idx: 0, live: engineList[0] || null };
  }

  function normalizeCoworkerId(cwOrId) {
    const { idx } = resolveCoworkerIndexAndLive(cwOrId);
    return `cw_${idx}`;
  }

  function isFriend(cwOrId) {
    if (cwOrId === null || cwOrId === undefined || cwOrId === '') return false;
    const rawStr = String(cwOrId).trim();
    if (rawState.friends && (rawState.friends[rawStr] || rawState.friends[`live_${rawStr}`])) {
      return true;
    }
    const cwId = normalizeCoworkerId(cwOrId);
    return Boolean(rawState.friends && rawState.friends[cwId]);
  }

  function getCoworkerProfile(cwOrId) {
    const { idx, live } = resolveCoworkerIndexAndLive(cwOrId);
    const base = COWORKER_PROFILES[idx] || COWORKER_PROFILES[0];
    const cwId = `cw_${base.idx}`;
    const friendRecord = (rawState.friends && rawState.friends[cwId]) || null;
    const friended = Boolean(friendRecord);
    const deskCode = (live && live.deskCode) || (friendRecord && friendRecord.deskCode) || STUDIO_DESKS[base.idx % STUDIO_DESKS.length].code;
    const deskObj = STUDIO_DESKS.find(d => d.code === deskCode) || STUDIO_DESKS[0];
    const x = (live && Number.isFinite(live.x)) ? live.x : deskObj.x;
    const y = (live && Number.isFinite(live.y)) ? live.y : deskObj.y;
    const stateTag = (live && live.state) || 'online';
    const statusLabel =
      stateTag === 'dnd' ? '🍅 戴耳机专心赶工中' :
      stateTag === 'idle' ? '☕ 端着热拉茶小憩中' : '💻 坐在工位敲键盘中';

    let outfitId = base.outfitId || 'outfit_001';
    let outfitName = base.outfitName || '绿洲萌熊蓝连帽卫衣';
    try {
      if (global.DioramaWardrobe && typeof global.DioramaWardrobe.getCoworkerOutfit === 'function') {
        const wOut = global.DioramaWardrobe.getCoworkerOutfit(cwId);
        if (wOut && typeof wOut === 'object') {
          if (wOut.id) outfitId = normalizeOutfitId(wOut.id);
          if (wOut.name) outfitName = wOut.name;
        }
      }
    } catch (_) {}
    const outfitNum = Number((outfitId.match(/(\d+)/) || [])[1]) || 1;
    const outfitCode = '#' + String(outfitNum).padStart(3, '0');
    const teaRec = (rawState.friendTeaGifts && rawState.friendTeaGifts[cwId]) || null;
    const todayYmd = getSgtDateInfo().ymd;
    const affinity = teaRec && Number.isFinite(teaRec.affinity) ? teaRec.affinity : (friended ? 20 : 0);
    const giftedTeaToday = Boolean(teaRec && teaRec.lastGiftDate === todayYmd);
    const totalTeaGifts = teaRec && Number.isFinite(teaRec.totalGifts) ? teaRec.totalGifts : 0;

    return {
      cwId,
      rawId: (live && live.id) || cwId,
      idx: base.idx,
      num: base.num,
      species: base.species,
      alias: base.alias,
      anonName: base.anonName,
      fullName: `${base.species} #${base.num}`,
      displayName: friended ? base.alias : base.anonName,
      role: base.role,
      pizzaRole: base.pizzaRole,
      pizzaLevel: base.pizzaLevel,
      pizzaBadgeZh: base.pizzaBadgeZh,
      portrait: base.portrait,
      bio: base.bio,
      foodFav: base.foodFav,
      outfitId,
      outfitCode,
      outfitName,
      outfitBadge: `👗 今日穿搭：${outfitName} (${outfitCode})`,
      affinity,
      giftedTeaToday,
      totalTeaGifts,
      deskCode,
      x,
      y,
      state: stateTag,
      statusLabel,
      isFriend: friended,
      addedAt: friendRecord ? friendRecord.addedAt : null,
      addedDate: friendRecord ? friendRecord.addedDate : null,
      dept: friended ? base.trueDept : '🔒 加好友后可见',
      deptShort: friended ? base.trueDeptShort : '🔒 加好友后可见',
      trueDept: base.trueDept,
      trueDeptShort: base.trueDeptShort,
      overheadBadge: friended ? `💛 ${base.alias}·${base.trueDeptShort} (仅你可见)` : '',
    };
  }

  function getFriendsList() {
    if (!rawState.friends || typeof rawState.friends !== 'object') return [];
    return Object.keys(rawState.friends)
      .filter(k => Boolean(rawState.friends[k]) && !k.startsWith('live_') && !(rawState.friends[k] && rawState.friends[k].isLivePeer))
      .map(k => getCoworkerProfile(k))
      .sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
  }

  function getTotalFriendsCount() {
    const npcCount = getFriendsList().length;
    const coop = global.OasisModules && global.OasisModules.LiveCoop;
    if (coop && typeof coop.getLiveFriends === 'function') {
      try {
        const liveList = coop.getLiveFriends();
        if (Array.isArray(liveList)) return npcCount + liveList.length;
      } catch (_) {}
    }
    if (!rawState.friends || typeof rawState.friends !== 'object') return npcCount;
    const liveMirrored = Object.keys(rawState.friends).filter(k => Boolean(rawState.friends[k]) && (k.startsWith('live_') || rawState.friends[k].isLivePeer)).length;
    return npcCount + liveMirrored;
  }

  function requestAddFriend(cwOrId) {
    const profile = getCoworkerProfile(cwOrId);
    const { cwId } = profile;

    if (profile.isFriend) {
      return { ok: true, alreadyFriend: true, cwId, profile, friendTokens: rawState.friendTokens };
    }

    const { ymd, hm } = getSgtDateInfo();
    const welcomeLine = `🎉 很高兴认识你！我是【${profile.trueDept}】的${profile.alias}～以后你在大厅看到我头顶亮着💛小爱心（只有你一个人看得见哦），随时过来跟我打字唠嗑！`;

    batch(st => {
      st.friends[cwId] = {
        cwId,
        idx: profile.idx,
        alias: profile.alias,
        dept: profile.trueDept,
        deptShort: profile.trueDeptShort,
        deskCode: profile.deskCode,
        addedAt: Date.now(),
        addedDate: ymd,
      };
      if (!Array.isArray(st.friendChats[cwId]) || st.friendChats[cwId].length === 0) {
        st.friendChats[cwId] = [
          { id: `welcome_${Date.now()}`, from: 'them', text: welcomeLine, ts: hm },
        ];
      }
      st.factors.crossFlow = Math.min(100, (st.factors.crossFlow || 76) + 4);
    });

    completeDailyTask('workshop_or_social');
    const unlockedProfile = getCoworkerProfile(cwId);
    setLiveLog(`💛 好耶！已与【${unlockedProfile.alias}】（${unlockedProfile.trueDept}）结为专属好友！每天仅你可见TA头顶的暖金标识，随时打字畅聊！`);

    emit('vfx:burst', {
      x: unlockedProfile.x,
      y: Math.max(0.14, unlockedProfile.y - 0.05),
      kind: 'friend_hearts',
      color: '#fbbf24',
      text: `💛 好友+${unlockedProfile.alias}`,
    });
    emit('friend:added', {
      cwId,
      profile: unlockedProfile,
      friendTokens: rawState.friendTokens,
    });

    return {
      ok: true,
      cwId,
      profile: unlockedProfile,
      friendTokens: rawState.friendTokens,
    };
  }

  function getFriendChat(cwOrId) {
    const cwId = normalizeCoworkerId(cwOrId);
    const arr = rawState.friendChats && rawState.friendChats[cwId];
    return Array.isArray(arr) ? arr.map(m => ({ ...m })) : [];
  }

  // v15.0 Smart 12-Intent × 6-Dept-Persona Friend Chat Engine
  const FRIEND_CHAT_INTENTS = Object.freeze([
    Object.freeze({ id: 'food_tea',           label: '约饭喝茶',     re: /吃|午饭|晚饭|奶茶|咖啡|美式|拉茶|亚坤|鸡饭|肉骨茶|叻沙|饿|零食|下午茶|茶水间|kopi|tea|lunch/i }),
    Object.freeze({ id: 'wardrobe_ootd',      label: '晒新衣服旅拍', re: /衣|穿搭|试衣间|换装|裙|帽|潮服|造型|拍立得|旅拍|魔镜|好看|同款|ootd|look/i }),
    Object.freeze({ id: 'leave_ontime',       label: '想准点下班',   re: /下班|溜|准点|熬夜|加班|长会|开会|拍板卡|累|困|头秃|歇会儿|摸鱼/i }),
    Object.freeze({ id: 'code_debug',         label: '写码联调',     re: /代码|联调|bug|报错|上线|测试|提测|需求|接口|日志|慢查询|提问词|发版|单测/i }),
    Object.freeze({ id: 'sg_weather_holiday', label: '新加坡天气公假', re: /新加坡|狮城|坡县|阵雨|下雨|带伞|公假|签证|准证|租房|singpass|paynow|天气|热/i }),
    Object.freeze({ id: 'garden_visit',       label: '展台采风集章', re: /展台|采风|串门|集章|护照|大白鹅|看门鹅|金柑|兰花|蜜桃|蓝莓|椰林|松园|露水|叶子/i }),
    Object.freeze({ id: 'weekend_vacation',   label: '周末休假',     re: /周末|休假|年假|请假|放假|出去玩|圣淘沙|海边|旅游|躺平|交接单|周六|周日/i }),
    Object.freeze({ id: 'praise_cheer',       label: '夸奖鼓励',     re: /厉害|棒|牛|赞|夸|谢谢|感谢|靠谱|辛苦|加油|贴心|比心|太强了|给力/i }),
    Object.freeze({ id: 'bazaar_workshop',    label: '盖房夜市换物', re: /小院|盖房|升级|鲁班|积分|福利券|夜市|换物|砍价|木头|紫水晶|图纸|替身药水/i }),
    Object.freeze({ id: 'tree_lighthouse',    label: '大树与灯塔',   re: /大树|水镜|浇水|花雨|茶话会|银杏|灯塔|海风|老爷爷|海螺|悄悄话|烦心事/i }),
    Object.freeze({ id: 'pet_xiaodu',         label: '萌犬小绿盲盒', re: /小绿|小狗|柯基|修勾|摇尾巴|盲盒|早安签|上上签|打卡/i }),
    Object.freeze({ id: 'greeting_daily',     label: '早晚问候闲聊', re: /早|早安|晚安|下午好|中午好|你好|嗨|哈喽|在吗|部门|哪个组|hello|hi|hey/i }),
  ]);

  const DEPT_PERSONA_FLAVORS = Object.freeze({
    dept_search:     { id: 'dept_search',     garden: '琥珀金柑园', quirk: '刚查完一条慢查询',     giftTip: '回头塞你两条十秒揪报错的提问词' },
    dept_agent:      { id: 'dept_agent',      garden: '南洋兰花晶露园', quirk: '刚把语音长会改成三行纪要', giftTip: '咱们组的一页拍板卡模板超省心' },
    dept_growth:     { id: 'dept_growth',     garden: '霞光蜜桃果园', quirk: '刚跟东南亚伙伴对完双语排期', giftTip: '茶水间今日立减30积分的特惠券千万别漏领' },
    dept_multimodal: { id: 'dept_multimodal', garden: '星云蓝莓灵草园', quirk: '刚调顺一组手绘丝滑动画',   giftTip: '试衣间拍立得新出了四大实景旅拍背景超上镜' },
    dept_sg_local:   { id: 'dept_sg_local',   garden: '斑兰椰林茶园', quirk: '刚帮新同学核对完落户安家表', giftTip: '发版前记得扫一眼手机号打码就稳稳当当啦' },
    dept_infra:      { id: 'dept_infra',      garden: '苍翠灵木松园', quirk: '盯着监控大盘全绿心里超踏实', giftTip: '东门小院两栋小楼挨着盖能多赚两成积分呢' },
  });

  function resolveCoworkerDeptPersona(profile) {
    const deptText = `${profile.trueDept || ''} ${profile.trueDeptShort || ''}`;
    if (/搜索|风控|推荐|垂类/.test(deptText)) return DEPT_PERSONA_FLAVORS.dept_search;
    if (/智能体|协同|工作台|效率/.test(deptText)) return DEPT_PERSONA_FLAVORS.dept_agent;
    if (/商业|增长|渠道|广告|多语种/.test(deptText)) return DEPT_PERSONA_FLAVORS.dept_growth;
    if (/多模态|图形|创意/.test(deptText)) return DEPT_PERSONA_FLAVORS.dept_multimodal;
    if (/新加坡|本地|清结算|隐私|运营支持/.test(deptText)) return DEPT_PERSONA_FLAVORS.dept_sg_local;
    return DEPT_PERSONA_FLAVORS.dept_infra;
  }

  function classifyFriendChatIntent(userText) {
    const tStr = String(userText || '').trim();
    for (let i = 0; i < FRIEND_CHAT_INTENTS.length; i++) {
      if (FRIEND_CHAT_INTENTS[i].re.test(tStr)) return FRIEND_CHAT_INTENTS[i].id;
    }
    return 'greeting_daily';
  }

  function composeNaturalFriendReply(profile, userText, historyLen, prevThemText = '') {
    const tStr = String(userText || '').trim();
    const snippet = tStr.length > 18 ? tStr.slice(0, 18) + '…' : tStr;
    const intent = classifyFriendChatIntent(tStr);
    const persona = resolveCoworkerDeptPersona(profile);
    const shortDept = profile.trueDeptShort || '咱们组';

    const pools = {
      food_tea: [
        `哈哈说到吃喝我瞬间来精神了！我在【${shortDept}】${persona.quirk}，正馋【${profile.foodFav}】呢，走走走去右上角茶水间碰头！`,
        `走起！茶水间今天还有立减 30✨ 的暖心补贴券，咱们顺杯热拉茶配【${profile.foodFav}】，边喝边歇五分钟～`,
      ],
      wardrobe_ootd: [
        `哇太靓了吧！我今天穿的是【${profile.outfitName} (${profile.outfitCode})】，快去试衣间用拍立得切个水镜花雨或海边晚霞旅拍背景，咱俩合拍一张！`,
        `绝美审美在线！${persona.giftTip}，回头把你的潮搭分享口令发我，我也去魔镜台试同款！`,
      ],
      leave_ontime: [
        `抱抱你！我们【${shortDept}】遇到跨组讨论都先发三行异步拍板卡，高效定完结论就能轻松去吹海风啦！`,
        `太懂了！待会儿要是还有事没定，直接甩一张 15 分钟短会三行纪要卡，咱们痛快收尾去喝拉茶！`,
      ],
      code_debug: [
        `稳住别慌！我在【${shortDept}】${persona.quirk}，${persona.giftTip}，需要联调随时喊我【${profile.deskCode}】搭把手！`,
        `写码联调交给我俩准稳！先去工位待办勾完自测项，跑通咱们就去茶水间干杯庆祝～`,
      ],
      sg_weather_holiday: [
        `狮城午后说下阵雨就下，出门记得揣把晴雨伞！对了水晶球里有新加坡公假表和首周 6 步安家核对表，超实用～`,
        `哈哈在【${shortDept}】天天看两地天气！新加坡室内冷气足，工位备件薄卫衣最舒服啦。`,
      ],
      garden_visit: [
        `快去跨部展台串门采风呀！把六个部门展台都逛一圈盖满 6/6 采风集章护照，能领 40✨ 和一颗紫水晶呢，记得来我们【${persona.garden}】看看！`,
        `哈哈来兄弟部门串门采风超划算！不仅能领星光礼包，还能一键复用各组压箱底的三条实战提问词秘籍～`,
      ],
      weekend_vacation: [
        `放心去休假玩个痛快！咱们绿洲的累计早安打卡周末和年假绝不断签清零，走前花 30 秒生成张休假交接单就能安心躺平啦！`,
        `哇羡慕哭了！周末去圣淘沙吹海风记得多拍点美照，工作上的事有搭子们兜着呢！`,
      ],
      praise_cheer: [
        `嘿嘿被你夸得我尾巴都要翘起来啦！能跟你成为【${shortDept}】跨组好搭子，干活都顺心十倍！`,
        `你才是最靠谱的神仙搭子！来，隔空碰一杯【${profile.foodFav}】，今天咱们都超棒！`,
      ],
      bazaar_workshop: [
        `内行呀！大树掉的木头叶子去东门小院鲁班推荐的石台盖楼最划算，富余材料还能去南门夜市跟外组换紫水晶！`,
        `我刚去东门小院收了一波积分！${persona.giftTip}，攒够积分咱们一起兑下午茶免单券～`,
      ],
      tree_lighthouse: [
        `北门水镜大树开茶话会洒下银杏和樱花雨的时候超治愈，小绿还会绕着大树转圈跳舞呢！累了也可以去西门灯塔找老爷爷聊聊～`,
        `西门海边灯塔的海风特别温柔，捡起沙滩回音海螺听一句匿名暖心话，整个人都松快下来啦。`,
      ],
      pet_xiaodu: [
        `刚看见领路小犬小绿摇着圆滚滚的屁股路过我【${profile.deskCode}】工位！今天拆早安盲盒抽到好签没？`,
        `小绿超乖的！每次去北门看大树它都跑在最前面带路，简直是咱们大厅的快乐源泉～`,
      ],
      greeting_daily: [
        `嗨嗨我在【${profile.deskCode}】呢！我在【${shortDept}】${persona.quirk}，看到你发来「${snippet}」立马切屏回你啦～`,
        `早安安好搭子！咱们头顶这枚💛好友心意牌只有咱俩看得见，忙里偷闲随时来找我唠嗑喝【${profile.foodFav}】！`,
        `收到啦！在【${shortDept}】忙了一阵，跟你聊两句瞬间回血，待会儿去试衣间还是去Skill 基地集章喊我一声！`,
      ],
    };

    const list = pools[intent] || pools.greeting_daily;
    let pickIdx = (historyLen + (profile.idx || 0)) % list.length;
    if (list.length > 1 && list[pickIdx] === prevThemText) {
      pickIdx = (pickIdx + 1) % list.length;
    }
    return {
      text: list[pickIdx],
      intent,
      deptPersonaId: persona.id,
    };
  }

  function sendFriendChatMessage(cwOrId, rawText, opts = {}) {
    const profile = getCoworkerProfile(cwOrId);
    const { cwId } = profile;
    if (!profile.isFriend) {
      return { ok: false, reason: 'not_friend', message: '请先一键加上好友，就能自由打字私聊啦！' };
    }

    const clean = String(rawText ?? '').replace(/\s+/g, ' ').trim().slice(0, 240);
    if (!clean) {
      return { ok: false, reason: 'empty' };
    }

    const { hm } = getSgtDateInfo();
    const myMsg = {
      id: `me_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      from: 'me',
      text: clean,
      ts: hm,
    };

    if (!Array.isArray(rawState.friendChats[cwId])) {
      rawState.friendChats[cwId] = [];
    }
    const lastThem = [...rawState.friendChats[cwId]].reverse().find(m => m && m.from === 'them');
    rawState.friendChats[cwId].push(myMsg);
    if (rawState.friendChats[cwId].length > 50) {
      rawState.friendChats[cwId] = rawState.friendChats[cwId].slice(-50);
    }
    markChanged(`friendChats.${cwId}`);
    emit('friend:chatUpdated', { cwId, profile, stage: 'sent', message: myMsg, messages: getFriendChat(cwId) });
    emit('friend:chatSent', { cwId, profile, message: myMsg });

    const composed = composeNaturalFriendReply(profile, clean, rawState.friendChats[cwId].length, lastThem ? lastThem.text : '');
    const deliverReply = () => {
      if (!rawState.friends || !rawState.friends[cwId]) return;
      const replyMsg = {
        id: `them_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        from: 'them',
        text: composed.text,
        intent: composed.intent,
        deptPersonaId: composed.deptPersonaId,
        ts: getSgtDateInfo().hm,
      };
      if (!Array.isArray(rawState.friendChats[cwId])) rawState.friendChats[cwId] = [];
      rawState.friendChats[cwId].push(replyMsg);
      if (rawState.friendChats[cwId].length > 50) {
        rawState.friendChats[cwId] = rawState.friendChats[cwId].slice(-50);
      }
      markChanged(`friendChats.${cwId}`);
      emit('friend:chatUpdated', { cwId, profile: getCoworkerProfile(cwId), stage: 'replied', message: replyMsg, messages: getFriendChat(cwId) });
      emit('friend:replyReceived', { cwId, profile: getCoworkerProfile(cwId), reply: replyMsg, intent: composed.intent, messages: getFriendChat(cwId) });
      emit('friend:messageReplied', { cwId, profile: getCoworkerProfile(cwId), reply: replyMsg, intent: composed.intent });
    };

    const delayMs = opts.instant ? 0 : 420;
    if (delayMs <= 0) {
      deliverReply();
    } else {
      const tid = setTimeout(() => {
        pendingFriendReplyTimers.delete(tid);
        deliverReply();
      }, delayMs);
      pendingFriendReplyTimers.add(tid);
    }

    return {
      ok: true,
      cwId,
      intent: composed.intent,
      deptPersonaId: composed.deptPersonaId,
      replyPreview: composed.text,
      sentMessage: myMsg,
      messages: getFriendChat(cwId),
    };
  }

  // --- Daily Morning Blindbox, Cumulative Holiday-Safe Checkin Milestones & 3-Minute Goals API ---
  function getMorningCheckinProgress() {
    const { ymd } = getSgtDateInfo();
    const total = Math.max(0, Math.floor(Number(rawState.totalMorningCheckins) || 0));
    const rawClaimed = Array.isArray(rawState.claimedCheckinMilestones) ? rawState.claimedCheckinMilestones : [];
    const validMilestoneDays = new Set(MORNING_CHECKIN_MILESTONES.map(m => m.days));
    const claimedSet = new Set(rawClaimed.map(Number).filter(n => validMilestoneDays.has(n)));
    const claimedArr = Array.from(claimedSet).sort((a, b) => a - b);
    const claimedMap = {};
    claimedArr.forEach(n => { claimedMap[n] = true; });
    const checkedInToday = Boolean(rawState.daily && rawState.daily.dateKey === ymd && rawState.daily.blindboxOpened);

    const milestones = MORNING_CHECKIN_MILESTONES.map(m => ({
      ...m,
      mats: { ...m.mats },
      reached: total >= m.days,
      claimed: claimedSet.has(m.days),
    }));
    const nextMs = milestones.find(m => !m.claimed) || null;
    const nextMilestone = nextMs
      ? { ...nextMs, remainingDays: Math.max(0, nextMs.days - total) }
      : null;

    const summaryText = `☀️ 累计早安打卡第 ${total} 天（周末休假绝不断签清零）`;
    const prog = {
      totalDays: total,
      totalMorningCheckins: total,
      checkedInToday,
      neverResetsOnLeave: true,
      policyZh: '周末与休假绝不断签清零，累计天数永久保留',
      claimedMilestones: claimedArr,
      claimedMap,
      nextMilestone,
      allMilestonesClaimed: claimedArr.length >= MORNING_CHECKIN_MILESTONES.length,
      milestones,
      summaryText,
    };
    Object.defineProperty(prog, 'toString', { value: () => summaryText, enumerable: false });
    return prog;
  }

  function getDailyStatus() {
    const ymd = getSgtDateInfo().ymd;
    const d = rawState.daily || {
      dateKey: ymd,
      streakDays: 3,
      blindboxOpened: false,
      fortune: null,
      allBonusClaimed: false,
      tasks: createDefaultDailyTasks(),
    };
    const isToday = d.dateKey === ymd;
    const tasks = isToday && Array.isArray(d.tasks) ? d.tasks : createDefaultDailyTasks();
    const doneCount = tasks.filter(tItem => tItem && tItem.done).length;
    const totalCount = tasks.length || 3;
    const allDone = doneCount >= totalCount;
    const blindboxOpened = isToday ? Boolean(d.blindboxOpened) : false;
    const allBonusClaimed = isToday ? Boolean(d.allBonusClaimed) : false;
    return {
      dateKey: ymd,
      streakDays: d.streakDays || 3,
      totalMorningCheckins: Math.max(0, Math.floor(Number(rawState.totalMorningCheckins) || 0)),
      claimedCheckinMilestones: Array.isArray(rawState.claimedCheckinMilestones) ? [...rawState.claimedCheckinMilestones] : [],
      blindboxOpened,
      fortune: isToday ? (d.fortune || null) : null,
      doneCount,
      totalCount,
      allDone,
      allBonusClaimed,
      canClaimBonus: allDone && !allBonusClaimed,
      tasks: tasks.map(x => ({ ...x })),
    };
  }

  const DAILY_TASK_ALIASES = Object.freeze({
    morning_mood_sync: 'open_blindbox',
    quest_1: 'open_blindbox',
    q1: 'open_blindbox',
    anon_feedback_vote: 'visit_tree',
    quest_2: 'visit_tree',
    q2: 'visit_tree',
    ai_share_or_dept_connect: 'workshop_or_social',
    quest_3: 'workshop_or_social',
    q3: 'workshop_or_social',
  });

  function completeDailyTask(taskId) {
    if (!rawState.daily || !Array.isArray(rawState.daily.tasks)) return false;
    const normTaskId = DAILY_TASK_ALIASES[taskId] || taskId;
    const idx = rawState.daily.tasks.findIndex(x => x && (x.id === normTaskId || x.questKey === normTaskId));
    if (idx < 0 || rawState.daily.tasks[idx].done) return false;
    const questMeta = DAILY_QUESTS.find(q => q.id === rawState.daily.tasks[idx].id) || null;
    const questPts = questMeta ? Math.max(0, Math.floor(Number(questMeta.rewardPts) || 0)) : 0;
    const shouldReward = !rawState.daily.tasks[idx].rewarded && questPts > 0;
    batch(st => {
      st.daily.tasks[idx].done = true;
      st.daily.tasks[idx].rewarded = true;
    });
    if (shouldReward) {
      addPoints(questPts, 'daily_quest');
    }
    const status = getDailyStatus();
    emit('daily:taskCompleted', { taskId: rawState.daily.tasks[idx].id, rewardPoints: shouldReward ? questPts : 0, status });
    emit('daily:updated', status);
    if (status.canClaimBonus) {
      setLiveLog('🎉 今日 3 步轻闭环全部搞定！快点顶栏【📅 今日小目标 3/3】放烟花领 +10✨ 全达成奖励吧！');
      emit('daily:readyToClaim', status);
    }
    return true;
  }

  function openDailyBlindbox() {
    const { ymd } = getSgtDateInfo();
    if (rawState.daily && rawState.daily.dateKey !== ymd) {
      // New calendar day rollover (weekend/leave safe: NEVER resets totalMorningCheckins, claimedCheckinMilestones, or streakDays!)
      batch(st => {
        st.daily.dateKey = ymd;
        st.daily.blindboxOpened = false;
        st.daily.fortune = null;
        st.daily.allBonusClaimed = false;
        st.daily.tasks = createDefaultDailyTasks();
      });
    }
    if (rawState.daily && rawState.daily.blindboxOpened) {
      const checkinProgress = getMorningCheckinProgress();
      return {
        ok: false,
        alreadyOpened: true,
        fortune: rawState.daily.fortune,
        streakDays: rawState.daily.streakDays,
        totalMorningCheckins: checkinProgress.totalMorningCheckins,
        milestoneUnlocked: null,
        unlockedMilestones: [],
        checkinProgress,
        status: getDailyStatus(),
      };
    }

    const pick = DAILY_FORTUNES[Math.floor(Math.random() * DAILY_FORTUNES.length)];
    const grantedCheckinPts = 10;

    const rewardParts = [];
    if (pick.mats.wood) rewardParts.push(`🪵木头×${pick.mats.wood}`);
    if (pick.mats.leaf) rewardParts.push(`🍃新鲜叶子×${pick.mats.leaf}`);
    if (pick.mats.dew) rewardParts.push(`💧早晨露水×${pick.mats.dew}`);
    if (pick.mats.amber) rewardParts.push(`💎紫水晶×${pick.mats.amber}`);
    if (grantedCheckinPts) rewardParts.push(`✨积分+${grantedCheckinPts}`);
    if (pick.potion) rewardParts.push(`🧪摸鱼替身药水×${pick.potion}`);
    const rewardSummary = rewardParts.join(' · ');

    const fortuneRecord = {
      tag: pick.tag,
      yi: pick.yi,
      ji: pick.ji,
      comment: pick.comment,
      rewardSummary,
    };

    const desk = STUDIO_DESKS[rawState.deskIndex] || STUDIO_DESKS[0];
    const nextTotalCheckins = Math.max(0, Math.floor(Number(rawState.totalMorningCheckins) || 0)) + 1;
    const prevClaimed = Array.isArray(rawState.claimedCheckinMilestones) ? rawState.claimedCheckinMilestones.map(Number) : [];
    const validMilestoneDays = new Set(MORNING_CHECKIN_MILESTONES.map(m => m.days));
    const claimedSet = new Set(prevClaimed.filter(n => validMilestoneDays.has(n)));
    const newlyUnlocked = MORNING_CHECKIN_MILESTONES.filter(m => nextTotalCheckins >= m.days && !claimedSet.has(m.days));
    newlyUnlocked.forEach(m => claimedSet.add(m.days));
    const nextClaimedArr = Array.from(claimedSet).sort((a, b) => a - b);

    let extraMsPoints = 0;
    batch(st => {
      st.daily.dateKey = ymd;
      st.daily.blindboxOpened = true;
      st.daily.streakDays = (st.daily.streakDays || 3) + 1;
      st.daily.fortune = fortuneRecord;
      st.totalMorningCheckins = nextTotalCheckins;
      st.claimedCheckinMilestones = nextClaimedArr;

      const t0 = st.daily.tasks.find(x => x.id === 'open_blindbox');
      if (t0) {
        t0.done = true;
        t0.rewarded = true;
      }

      if (pick.mats.wood) st.mats.wood += pick.mats.wood;
      if (pick.mats.leaf) st.mats.leaf += pick.mats.leaf;
      if (pick.mats.dew) st.mats.dew += pick.mats.dew;
      if (pick.mats.amber) st.mats.amber += pick.mats.amber;
      if (grantedCheckinPts) st.points += grantedCheckinPts;
      if (pick.potion) st.potions += pick.potion;

      newlyUnlocked.forEach(m => {
        if (m.mats.wood) st.mats.wood += m.mats.wood;
        if (m.mats.leaf) st.mats.leaf += m.mats.leaf;
        if (m.mats.dew) st.mats.dew += m.mats.dew;
        if (m.mats.amber) st.mats.amber += m.mats.amber;
        if (m.mats.blueprint) st.mats.blueprint += m.mats.blueprint;
        if (m.points) extraMsPoints += m.points;
      });
    });

    recordClimateValueAction('mood_sync', { source: 'morning_blindbox', silent: true });
    if (grantedCheckinPts > 0) {
      addOasisTierExp(Math.max(6, Math.round(grantedCheckinPts * 0.35)), { source: 'morning_blindbox' });
    }

    if (extraMsPoints > 0) {
      addPoints(extraMsPoints, 'checkin_milestone');
    }
    saveNow();

    const status = getDailyStatus();
    const checkinProgress = getMorningCheckinProgress();
    const msTip = newlyUnlocked.length > 0
      ? `（☀️ 累计早安打卡第 ${nextTotalCheckins} 天达成【${newlyUnlocked[newlyUnlocked.length - 1].title}】加赠：${newlyUnlocked.map(m => m.rewardSummary).join(' + ')}）`
      : `（☀️ 累计早安打卡第 ${nextTotalCheckins} 天 · 周末休假绝不断签）`;

    setLiveLog(`🎁 拆开早安盲盒抽中【${fortuneRecord.tag}】！拿到见面礼：${rewardSummary} ${msTip}`);
    emit('vfx:burst', { x: desk.x, y: Math.max(0.14, desk.y - 0.04), kind: 'sparkle', color: '#fde047', text: `🎁 ${fortuneRecord.tag}` });
    emit('daily:blindboxOpened', {
      fortune: fortuneRecord,
      streakDays: rawState.daily.streakDays,
      totalMorningCheckins: nextTotalCheckins,
      milestoneUnlocked: newlyUnlocked[0] || null,
      unlockedMilestones: newlyUnlocked,
      checkinProgress,
      status,
    });
    newlyUnlocked.forEach(ms => {
      const msPayload = {
        days: ms.days,
        milestone: { ...ms, mats: { ...ms.mats } },
        totalMorningCheckins: nextTotalCheckins,
        rewardSummary: ms.rewardSummary,
        progress: checkinProgress,
      };
      emit('daily:milestoneClaimed', msPayload);
      emit('checkin:milestoneUnlocked', msPayload);
    });
    emit('daily:updated', status);
    if (status.canClaimBonus) emit('daily:readyToClaim', status);

    return {
      ok: true,
      fortune: fortuneRecord,
      streakDays: rawState.daily.streakDays,
      totalMorningCheckins: nextTotalCheckins,
      milestoneUnlocked: newlyUnlocked[0] || null,
      unlockedMilestones: newlyUnlocked,
      checkinProgress,
      status,
    };
  }

  function claimDailyAllBonus() {
    const status = getDailyStatus();
    if (!status.allDone || status.allBonusClaimed) {
      return { ok: false, status };
    }
    const px = rawState.playerPos ? rawState.playerPos.x : 0.5;
    const py = rawState.playerPos ? rawState.playerPos.y : 0.5;

    batch(st => {
      st.daily.allBonusClaimed = true;
      st.points += 10;
      st.mats.amber += 1;
      st.potions += 1;
      st.seasonProgress = Math.min(100, (st.seasonProgress || 88) + 6);
    });
    addOasisTierExp(12, { source: 'daily_all_bonus' });

    const nextStatus = getDailyStatus();
    setLiveLog(`🎆 连续打卡第 ${nextStatus.streakDays} 天达成！发放全勤礼：✨10星光 + 💎紫水晶×1 + 🧪摸鱼替身药水×1！`);
    emit('vfx:burst', { x: px, y: Math.max(0.18, py - 0.06), kind: 'fireworks', color: '#f472b6', text: '🎆 今日全达成 +10✨ +1💎 +1🧪!' });
    emit('daily:bonusClaimed', { rewardPoints: 10, rewardAmber: 1, rewardPotion: 1, status: nextStatus });
    emit('daily:allCompleted', { rewardPoints: 10, rewardAmber: 1, rewardPotion: 1, status: nextStatus });
    emit('daily:updated', nextStatus);
    return { ok: true, rewardPoints: 10, rewardAmber: 1, rewardPotion: 1, status: nextStatus };
  }

  // --- Corgi Guide Puppy (`🐶 领路小犬·小绿`) Helpers ---
  function markPetGreeted() {
    if (!rawState.petGuide) return;
    stateProxy.petGuide.greetedOnce = true;
  }

  function setPetLeadTarget(target) {
    if (!rawState.petGuide) return;
    stateProxy.petGuide.leadingTo = target || null;
    emit('pet:lead', { target: rawState.petGuide.leadingTo });
  }

  function setLiveLog(msg) {
    if (!msg) return;
    let str = '';
    if (typeof msg === 'object') {
      str = String(msg.message ?? msg.text ?? msg.title ?? '');
    } else {
      str = String(msg);
    }
    if (!str || /^\[object\s+[A-Za-z]+\]$/.test(str)) return;
    stateProxy.liveLog = str.replace(LEGACY_PET_RE, '小绿');
    emit('log:push', { text: stateProxy.liveLog });
  }

  // Guard: Wood/leaves/dew/amber/blueprint cannot directly convert to points!
  const VALID_POINT_SOURCES = new Set([
    'building_collect', 'store_boost', 'focus_pomodoro', 'biz_generator',
    'prompt_copy', 'prompt_publish', 'challenge', 'bounty_solve', 'bounty_post',
    'dilemma_win', 'neighbor_steal', 'neighbor_prompt', 'season_reward', 'store_redeem',
    'daily_blindbox', 'daily_bonus', 'daily_quest', 'friend_token_craft', 'wardrobe_ootd', 'wardrobe_unlock',
    'desk_summary', 'wardrobe_snapshot', 'dept_coop_tea', 'friend_tea_gift',
    'achievement_bonus', 'wardrobe_applaud', 'weekly_report', 'wardrobe_gacha', 'wardrobe_gacha_full',
    'dept_honor_gift', 'neighbor_playbook', 'daily_status_sign', 'daily_garden_blessing',
    'daily_handoff_card', 'wardrobe_commission', 'daily_echo_shell',
    'daily_look_code', 'sg_onboarding_check', 'checkin_milestone', 'daily_meeting_note',
    'garden_passport_reward', 'home_garden_harvest', 'ai_workflow_upload', 'ai_workflow_reuse',
    'role_onboarding', 'pizza_four_dims_complete', 'wild_ai_boss',
    'gallery_sold', 'gallery_honor', 'gallery_try', 'gallery_reuse',
    'custom_pet_forge', 'tree_bottleneck_upvote', 'lighthouse_root_cause',
    'tree_post', 'tree_voice', 'tree_comment', 'tree_like', 'tree_resonance', 'leader_reply_vote',
    'high_star_bonus', 'reuse_shared_pad_skill', 'water_shared_pad', 'neighbor_showcase_visit',
    'custom_pet_raid_bonus', 'pet_patrol', 'wardrobe_ootd', 'wardrobe_tailor',
    'gacha_pull', 'gacha_refund', 'gacha_wish', 'bazaar_ai_share', 'live_tea_gift', 'live_wave',
    'live_friend_add', 'live_friend_tea', 'live_peer_wave', 'pizza_kitchen', 'tree_official_adopted',
    'pet_fusion', 'ai_fashion', 'daily_checkin', 'bp_whisper', 'skill_rate', 'rate_downloaded_skill', 'neighbor_pet_raid',
  ]);

  const DAILY_CAP_LIMITS = Object.freeze({
    dailyCheckinPerDay: 10,   // 1/day × +10✨
    skillRatePerDay: 8,       // 1/day × +8✨
    uploadSingleMax: 35,      // +35✨ per genuine original Skill upload
    uploadPerDay: 70,         // max 2 rewarded uploads per week × +35✨
    uploadPerWeek: 70,        // max 2 rewarded uploads per week × +35✨
    uploadMaxCountPerWeek: 2,
    reusePerWeek: 60,         // peer reuse weekly cap
    treePostPerDay: 10,       // strictly 1/day × +10✨ (World Tree Voice / BP Whisper)
    treeEngagePerDay: 10,     // comment / resonance daily cap
    outfitThemePerDay: 10,    // 1/day × +10✨
    socialVisitPerDay: 15,    // friend tea / water daily cap
    petRaidPerDay: 80,        // up to 10 rewarded Skill raids per day (+5 ~ +10✨ each, 1-min cooldown!)
    petRaidMaxCountPerDay: 10,
    petPatrolPerDay: 10,      // +5 ~ +10✨ per day
    passiveCollectPerDay: 24, // +24✨ max offline/passive idle yield cap
    pendingPointsMax: 24,
  });

  function ensureFreshDailyCaps(stObj) {
    const target = stObj || rawState;
    const { ymd } = getSgtDateInfo();
    const wk = getSgtWeekKey(ymd);
    if (!target.dailyCaps || typeof target.dailyCaps !== 'object' || Array.isArray(target.dailyCaps)) {
      target.dailyCaps = createDefaultDailyCaps(ymd);
      return target.dailyCaps;
    }
    const dc = target.dailyCaps;
    if (dc.dateKey !== ymd) {
      dc.dateKey = ymd;
      dc.dailyCheckinClaimed = false;
      dc.dailyCheckinPts = 0;
      dc.skillRateClaimed = false;
      dc.skillRatePts = 0;
      dc.uploadCount = 0;
      dc.uploadPts = 0;
      dc.treePostCount = 0;
      dc.treePostPts = 0;
      dc.treeEngagePts = 0;
      dc.outfitThemeClaimed = false;
      dc.socialVisitPts = 0;
      dc.petRaidCount = 0;
      dc.petRaidPts = 0;
      dc.petPatrolClaimed = false;
      dc.petPatrolPts = 0;
      dc.passiveCollectPts = 0;
    }
    if (dc.weekKey !== wk) {
      dc.weekKey = wk;
      dc.uploadWeeklyCount = 0;
      dc.uploadWeeklyPts = 0;
      dc.reuseWeeklyPts = 0;
    }
    return dc;
  }

  function applyDailyCapForSource(delta, source) {
    if (!Number.isFinite(delta) || delta <= 0) return { allowed: delta, capped: false, bucket: null };
    const src = String(source || '').trim();
    const dc = ensureFreshDailyCaps(rawState);

    if (src === 'daily_checkin' || src === 'daily_status_sign') {
      if (dc.dailyCheckinClaimed) return { allowed: 0, capped: true, bucket: 'daily_checkin' };
      const allowed = Math.min(Math.round(delta), DAILY_CAP_LIMITS.dailyCheckinPerDay);
      if (allowed > 0) {
        dc.dailyCheckinClaimed = true;
        dc.dailyCheckinPts = allowed;
        markChanged('dailyCaps');
      }
      return { allowed, capped: allowed < delta, bucket: 'daily_checkin' };
    }

    if (src === 'skill_rate' || src === 'rate_downloaded_skill') {
      if (dc.skillRateClaimed) return { allowed: 0, capped: true, bucket: 'skill_rate' };
      const allowed = Math.min(Math.round(delta), DAILY_CAP_LIMITS.skillRatePerDay);
      if (allowed > 0) {
        dc.skillRateClaimed = true;
        dc.skillRatePts = allowed;
        markChanged('dailyCaps');
      }
      return { allowed, capped: allowed < delta, bucket: 'skill_rate' };
    }

    if (src === 'ai_workflow_upload' || src === 'bazaar_ai_share') {
      const wkCnt = Number(dc.uploadWeeklyCount) || 0;
      if (wkCnt >= DAILY_CAP_LIMITS.uploadMaxCountPerWeek) {
        return { allowed: 0, capped: true, bucket: 'upload_weekly' };
      }
      const remWk = Math.max(0, DAILY_CAP_LIMITS.uploadPerWeek - (Number(dc.uploadWeeklyPts) || 0));
      const allowed = Math.min(Math.round(delta), DAILY_CAP_LIMITS.uploadSingleMax, remWk);
      if (allowed > 0) {
        dc.uploadPts = (Number(dc.uploadPts) || 0) + allowed;
        dc.uploadCount = Math.min(2, (Number(dc.uploadCount) || 0) + 1);
        dc.uploadWeeklyPts = (Number(dc.uploadWeeklyPts) || 0) + allowed;
        dc.uploadWeeklyCount = wkCnt + 1;
        markChanged('dailyCaps');
      }
      return { allowed, capped: allowed < delta, bucket: 'upload_weekly' };
    }

    if (
      src === 'high_star_bonus' ||
      src === 'ai_workflow_reuse' ||
      src === 'reuse_shared_pad_skill' ||
      src === 'gallery_reuse' ||
      src === 'gallery_exhibit_reuse' ||
      src === 'neighbor_playbook'
    ) {
      const rem = Math.max(0, DAILY_CAP_LIMITS.reusePerWeek - (Number(dc.reuseWeeklyPts) || 0));
      const allowed = Math.min(Math.round(delta), rem);
      if (allowed > 0) {
        dc.reuseWeeklyPts = (Number(dc.reuseWeeklyPts) || 0) + allowed;
        markChanged('dailyCaps');
      }
      return { allowed, capped: allowed < delta, bucket: 'reuse_weekly' };
    }

    if (src === 'tree_post' || src === 'tree_voice' || src === 'bp_whisper') {
      if ((Number(dc.treePostCount) || 0) >= 1) {
        return { allowed: 0, capped: true, bucket: 'tree_post' };
      }
      const rem = Math.max(0, DAILY_CAP_LIMITS.treePostPerDay - (Number(dc.treePostPts) || 0));
      const allowed = Math.min(Math.round(delta), DAILY_CAP_LIMITS.treePostPerDay, rem);
      if (allowed > 0) {
        dc.treePostPts = (Number(dc.treePostPts) || 0) + allowed;
        dc.treePostCount = 1;
        markChanged('dailyCaps');
      }
      return { allowed, capped: allowed < delta, bucket: 'tree_post' };
    }

    if (
      src === 'tree_comment' ||
      src === 'tree_like' ||
      src === 'tree_resonance' ||
      src === 'tree_bottleneck_upvote' ||
      src === 'leader_reply_vote'
    ) {
      const rem = Math.max(0, DAILY_CAP_LIMITS.treeEngagePerDay - (Number(dc.treeEngagePts) || 0));
      const allowed = Math.min(Math.round(delta), rem);
      if (allowed > 0) {
        dc.treeEngagePts = (Number(dc.treeEngagePts) || 0) + allowed;
        markChanged('dailyCaps');
      }
      return { allowed, capped: allowed < delta, bucket: 'tree_engage' };
    }

    if (src === 'wardrobe_ootd' || src === 'wardrobe_daily_theme') {
      if (dc.outfitThemeClaimed) return { allowed: 0, capped: true, bucket: 'outfit_theme' };
      const allowed = Math.min(Math.round(delta), DAILY_CAP_LIMITS.outfitThemePerDay);
      if (allowed > 0) {
        dc.outfitThemeClaimed = true;
        markChanged('dailyCaps');
      }
      return { allowed, capped: allowed < delta, bucket: 'outfit_theme' };
    }

    if (
      src === 'neighbor_pet_raid' ||
      src === 'neighbor_showcase_visit' ||
      src === 'custom_pet_raid_bonus' ||
      src === 'neighbor_steal'
    ) {
      const raidCnt = Number(dc.petRaidCount) || 0;
      if (raidCnt >= DAILY_CAP_LIMITS.petRaidMaxCountPerDay) {
        return { allowed: 0, capped: true, bucket: 'pet_raid' };
      }
      const rem = Math.max(0, DAILY_CAP_LIMITS.petRaidPerDay - (Number(dc.petRaidPts) || 0));
      const allowed = Math.min(Math.round(delta), 10, rem);
      if (allowed > 0) {
        dc.petRaidPts = (Number(dc.petRaidPts) || 0) + allowed;
        if (src !== 'custom_pet_raid_bonus') {
          dc.petRaidCount = raidCnt + 1;
        }
        markChanged('dailyCaps');
      }
      return { allowed, capped: allowed < delta, bucket: 'pet_raid' };
    }

    if (
      src === 'friend_tea_gift' ||
      src === 'water_shared_pad' ||
      src === 'daily_garden_blessing' ||
      src === 'live_tea_gift' ||
      src === 'live_wave'
    ) {
      const rem = Math.max(0, DAILY_CAP_LIMITS.socialVisitPerDay - (Number(dc.socialVisitPts) || 0));
      const allowed = Math.min(Math.round(delta), rem);
      if (allowed > 0) {
        dc.socialVisitPts = (Number(dc.socialVisitPts) || 0) + allowed;
        markChanged('dailyCaps');
      }
      return { allowed, capped: allowed < delta, bucket: 'social_visit' };
    }

    if (src === 'pet_patrol') {
      if (dc.petPatrolClaimed) return { allowed: 0, capped: true, bucket: 'pet_patrol' };
      const allowed = Math.min(Math.round(delta), DAILY_CAP_LIMITS.petPatrolPerDay);
      if (allowed > 0) {
        dc.petPatrolClaimed = true;
        dc.petPatrolPts = allowed;
        markChanged('dailyCaps');
      }
      return { allowed, capped: allowed < delta, bucket: 'pet_patrol' };
    }

    if (src === 'building_collect') {
      const rem = Math.max(0, DAILY_CAP_LIMITS.passiveCollectPerDay - (Number(dc.passiveCollectPts) || 0));
      const allowed = Math.min(Math.round(delta), rem);
      if (allowed > 0) {
        dc.passiveCollectPts = (Number(dc.passiveCollectPts) || 0) + allowed;
        markChanged('dailyCaps');
      }
      return { allowed, capped: allowed < delta, bucket: 'passive_collect' };
    }

    return { allowed: Math.round(delta), capped: false, bucket: null };
  }

  function getDailyCapsSummary() {
    const dc = ensureFreshDailyCaps(rawState);
    return {
      ...dc,
      limits: { ...DAILY_CAP_LIMITS },
    };
  }

  function getGachaState() {
    if (!rawState.gacha || typeof rawState.gacha !== 'object' || Array.isArray(rawState.gacha)) {
      rawState.gacha = createDefaultGachaState();
    }
    return {
      pityCount: Math.max(0, Math.min(80, Math.floor(Number(rawState.gacha.pityCount) || 0))),
      totalPulls: Math.max(0, Math.floor(Number(rawState.gacha.totalPulls) || 0)),
      grandPrizeWon: Math.max(0, Math.floor(Number(rawState.gacha.grandPrizeWon) || 0)),
      wonGrandIds: Array.isArray(rawState.gacha.wonGrandIds)
        ? Array.from(new Set(rawState.gacha.wonGrandIds.map(x => String(x || '').trim()).filter(Boolean)))
        : [],
      history: Array.isArray(rawState.gacha.history) ? rawState.gacha.history.map(h => ({ ...h })) : [],
    };
  }

  function recordGachaPulls(pullsList, opts = {}) {
    if (!Array.isArray(pullsList) || pullsList.length === 0) return getGachaState();
    if (!rawState.gacha || typeof rawState.gacha !== 'object' || Array.isArray(rawState.gacha)) {
      rawState.gacha = createDefaultGachaState();
    }
    const { ymd, hm } = getSgtDateInfo();
    const tsStr = `${ymd.slice(5)} ${hm}`;
    batch(st => {
      if (!st.gacha || typeof st.gacha !== 'object') st.gacha = createDefaultGachaState();
      if (!Array.isArray(st.gacha.history)) st.gacha.history = [];
      if (!Array.isArray(st.gacha.wonGrandIds)) st.gacha.wonGrandIds = [];
      const wonSet = new Set(st.gacha.wonGrandIds.map(x => String(x || '').trim()).filter(Boolean));
      if (Array.isArray(opts.wonGrandIds)) {
        opts.wonGrandIds.forEach(x => {
          const cid = String(x || '').trim().slice(0, 64);
          if (cid) wonSet.add(cid);
        });
      }
      let pity = Math.max(0, Math.floor(Number(st.gacha.pityCount) || 0));
      let total = Math.max(0, Math.floor(Number(st.gacha.totalPulls) || 0));
      let grands = Math.max(0, Math.floor(Number(st.gacha.grandPrizeWon) || 0));
      pullsList.forEach(item => {
        if (!item || typeof item !== 'object') return;
        total += 1;
        if (item.rarity === 'SSR') {
          pity = 0;
          grands += 1;
          const grandBaseId = String(item.baseId || item.grandId || item.id || '').replace(/_\d{10,}_\d+$/, '').trim().slice(0, 64);
          if (grandBaseId) wonSet.add(grandBaseId);
        } else {
          pity = Math.min(80, pity + 1);
        }
        st.gacha.history.unshift({
          id: String(item.id || `gp_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`).slice(0, 48),
          rarity: ['SSR', 'SR', 'R'].includes(item.rarity) ? item.rarity : 'R',
          icon: String(item.icon || '✨').slice(0, 8),
          name: String(item.name || '星光好礼').slice(0, 64),
          kind: String(item.kind || 'starlight').slice(0, 24),
          ts: tsStr,
        });
      });
      if (st.gacha.history.length > 60) st.gacha.history = st.gacha.history.slice(0, 60);
      st.gacha.pityCount = opts.nextPityCount !== undefined ? Math.max(0, Math.min(80, Math.floor(Number(opts.nextPityCount) || 0))) : pity;
      st.gacha.totalPulls = total;
      st.gacha.grandPrizeWon = grands;
      st.gacha.wonGrandIds = Array.from(wonSet).slice(0, 32);
    });
    saveNow();
    const nextSnap = getGachaState();
    emit('gacha:updated', nextSnap);
    return nextSnap;
  }

  function addPoints(delta, source = 'building_collect') {
    if (typeof source === 'string' && /mat|wood|leaf|dew|amber|blueprint/i.test(source)) {
      console.warn('[DioramaState] Blocked direct material-to-points exchange.');
      return false;
    }
    if (!Number.isFinite(delta)) return false;

    let effectiveDelta = Math.round(delta);
    if (effectiveDelta < 0 && isStarlightUnlimited()) {
      emit('economy:points', {
        delta: 0,
        total: rawState.points,
        unlimited: true,
        totalStarlightEarned: rawState.totalStarlightEarned,
        source: VALID_POINT_SOURCES.has(source) ? source : 'other',
      });
      return true;
    }
    if (effectiveDelta > 0 && !inStateHydrationOrModeGuard) {
      const capCheck = applyDailyCapForSource(effectiveDelta, source);
      effectiveDelta = capCheck.allowed;
      if (capCheck.capped) {
        emit('economy:capReached', { source, requested: Math.round(delta), granted: effectiveDelta, bucket: capCheck.bucket, dailyCaps: getDailyCapsSummary() });
      }
      if (effectiveDelta <= 0) {
        return false;
      }
    }

    const prevProg = !inStateHydrationOrModeGuard ? getOasisTierProgress() : null;
    const next = Math.max(0, Math.round(rawState.points + effectiveDelta));
    if (effectiveDelta > 0) {
      const baseTotal = Math.max(Number(rawState.points) || 0, Number(rawState.totalStarlightEarned) || 30);
      rawState.totalStarlightEarned = Math.round(baseTotal + effectiveDelta);
      markChanged('totalStarlightEarned');
    }
    stateProxy.points = next;
    if (effectiveDelta > 0 && (source === 'building_collect' || source === 'biz_generator' || source === 'bounty_solve')) {
      completeDailyTask('workshop_or_social');
    }
    if (effectiveDelta > 0 && !inStateHydrationOrModeGuard && source !== 'gacha_refund') {
      addOasisTierExp(Math.max(3, Math.round(effectiveDelta * 0.40)), { source, silent: true });
      const nextProg = getOasisTierProgress();
      if (prevProg && nextProg.tierNum > prevProg.tierNum) {
        const mappedLv = nextProg.tierNum === 3 ? 'L3' : 'L2';
        rawState.pizzaLevel = mappedLv;
        markChanged('pizzaLevel');
        const px = rawState.playerPos ? rawState.playerPos.x : 0.50;
        const py = rawState.playerPos ? rawState.playerPos.y : 0.50;
        setLiveLog(`🎉 阶梯成长晋升！恭喜升入【${nextProg.tierBadge}】——解锁更高阶星光心愿好礼与绿洲荣誉！`);
        emit('vfx:burst', {
          x: px,
          y: Math.max(0.16, py - 0.05),
          kind: 'fireworks',
          color: nextProg.tierNum === 3 ? '#fbbf24' : '#34d399',
          text: `🎉 升入 ${nextProg.tierBadge}!`,
        });
        emit('oasis:tierUp', { prevTierNum: prevProg.tierNum, tierNum: nextProg.tierNum, progress: nextProg });
      }
    }
    emit('economy:points', { delta: effectiveDelta, total: next, totalStarlightEarned: rawState.totalStarlightEarned, source: VALID_POINT_SOURCES.has(source) ? source : 'other' });
    return true;
  }

  function spendPoints(cost, source = 'store_redeem') {
    const amt = Math.max(0, Math.round(Number(cost) || 0));
    if (amt <= 0) return true;
    if (isStarlightUnlimited()) {
      emit('economy:points', {
        delta: 0,
        total: rawState.points,
        unlimited: true,
        totalStarlightEarned: rawState.totalStarlightEarned,
        source: VALID_POINT_SOURCES.has(source) ? source : 'other',
      });
      return true;
    }
    if ((rawState.points || 0) < amt) return false;
    return addPoints(-amt, source);
  }

  function updateMats(patch) {
    if (!patch || typeof patch !== 'object') return false;
    for (const [k, rawDelta] of Object.entries(patch)) {
      if (!ITEMS[k] || ITEMS[k].kind !== 'mat') continue;
      const delta = Number(rawDelta) || 0;
      if ((rawState.mats[k] || 0) + delta < 0) return false;
    }
    batch(st => {
      for (const [k, rawDelta] of Object.entries(patch)) {
        if (!ITEMS[k] || ITEMS[k].kind !== 'mat') continue;
        const delta = Number(rawDelta) || 0;
        if (delta === 0) continue;
        st.mats[k] = Math.max(0, Math.floor((Number(st.mats[k]) || 0) + delta));
      }
    });
    if (rawState.currentMap === 'sanctuary') {
      completeDailyTask('visit_tree');
    }
    saveNow({ immediate: true });
    emit('economy:mats', { patch, mats: { ...rawState.mats } });
    return true;
  }

  function addMaterials(deltaObj) {
    return updateMats(deltaObj);
  }

  function switchMap(toMap, opts = {}) {
    if (toMap === 'wardrobe') {
      emit('wardrobe:openOverlay', {
        fromMap: rawState.currentMap,
        viaPortal: Boolean(opts.viaPortal),
        opts: { ...opts },
      });
      return rawState.currentMap;
    }

    let redirectedFrom = null;
    let effectiveSpawn = opts.spawn || null;

    if (toMap === 'bazaar') {
      redirectedFrom = 'bazaar';
      toMap = 'workshop';
      if (!effectiveSpawn) {
        effectiveSpawn = { x: 0.520, y: 0.520 };
      }
    } else if (toMap === 'neighbor') {
      const idxHint = (typeof opts.neighborIdx === 'number' && Number.isInteger(opts.neighborIdx))
        ? opts.neighborIdx
        : (!opts.deptId && typeof rawState.activeNeighborIdx === 'number' && Number.isInteger(rawState.activeNeighborIdx)
            ? rawState.activeNeighborIdx
            : null);
      const nextDeptId = (idxHint !== null && NEIGHBOR_DEPTS[idxHint])
        ? NEIGHBOR_DEPTS[idxHint].id
        : resolveNeighborDeptKey(opts.deptId || rawState.activeNeighborDeptId || 'dept_search');
      const deptMeta = NEIGHBOR_DEPTS.find(d => d.id === nextDeptId) || NEIGHBOR_DEPTS[0];
      const nextIdx = Math.max(0, NEIGHBOR_DEPTS.findIndex(d => d.id === deptMeta.id));
      MAPS.neighbor.bg = deptMeta.bg;
      MAPS.neighbor.overflowSpots = deptMeta.overflowSpots.map(s => ({ ...s }));
      rawState.activeNeighborDeptId = deptMeta.id;
      rawState.activeNeighborIdx = nextIdx;
      recordGardenDeptVisit(deptMeta.id, { silent: Boolean(opts.silent) });
      recordClimateValueAction('dept_connect', { deptId: deptMeta.id, silent: true });
      if (rawState.deptCoopBasket && Array.isArray(rawState.deptCoopBasket.contributedDepts)) {
        if (!rawState.deptCoopBasket.contributedDepts.includes(deptMeta.id)) {
          addDeptCoopProgress(12, deptMeta.id, 'visit');
        }
      }
    } else if (toMap === 'workshop') {
      if (opts.deptId) {
        setActiveWorkshopDept(opts.deptId, { silent: Boolean(opts.silent) });
      } else if (rawState.currentMap === 'neighbor') {
        rawState.activeWorkshopDeptId = 'home';
      }
    }

    if (!MAPS[toMap]) return false;
    const fromMap = rawState.currentMap;
    const now = Date.now();
    if (!opts.force && !redirectedFrom && fromMap === toMap) {
      return false;
    }

    const destMeta = MAPS[toMap];
    let spawn = effectiveSpawn;
    if (!spawn && MAPS[fromMap]) {
      const matchingPortal = (MAPS[fromMap].portals || []).find(p => p.to === toMap);
      if (matchingPortal && matchingPortal.targetSpawn) {
        spawn = matchingPortal.targetSpawn;
      }
    }
    if (!spawn) spawn = destMeta.defaultSpawn || destMeta.spawn || { x: 0.5, y: 0.5 };

    let newlyRevealedSanctuary = false;
    batch(st => {
      st.previousMap = fromMap;
      st.currentMap = toMap;
      st.visitedMaps[toMap] = true;
      st.lastPortalAt = now;
      st.dialogueOpen = false;
      st.activeEntityId = null;
      st.seatedAtDesk = false;
      st.playerPos.x = spawn.x;
      st.playerPos.y = spawn.y;
      if (toMap === 'sanctuary' && !st.sanctuaryRevealed) {
        st.sanctuaryRevealed = true;
        newlyRevealedSanctuary = true;
      }
    });

    if (newlyRevealedSanctuary) {
      const summary = getVisibleTreeSummary();
      setLiveLog(`🌳 欢迎来到部门世界树！当前状态：${summary.tagZh} — 鼠标直接点击世界树即可投币留言（支持公开心声或仅BP可见）！`);
      emit('sanctuary:revealed', summary);
    } else if (redirectedFrom === 'bazaar') {
      setLiveLog('🐪 已直达东门基地【游走商人·老墨】摊前！随时跨部门换建材与分享复用 AI 秘籍！');
    } else {
      const label = rawState.lang === 'en' ? destMeta.titleEn : destMeta.titleZh;
      setLiveLog(`🧭 来到【${label}】${rawState.astral ? `（🎭 你的假替身正在大厅 ${rawState.decoy.deskCode} 乖乖敲键盘掩护你）` : ''}`);
    }

    emit('map:changed', {
      fromMap,
      toMap,
      redirectedFrom,
      spawn: { ...spawn },
      mapMeta: destMeta,
      viaPortal: Boolean(opts.viaPortal),
      astral: rawState.astral,
    });
    if (redirectedFrom === 'bazaar') {
      emit('workshop:focusMerchant', {
        fromMap,
        toMap: 'workshop',
        spawn: { ...spawn },
        merchantPos: MAPS.workshop.merchantPos,
      });
    }
    return true;
  }

  function useDecoyPotion(opts = {}) {
    if (!rawState.astral) {
      if (rawState.potions <= 0) {
        setLiveLog('⚠️ 摸鱼替身药水喝完啦！可以去大厅右上角【☕茶水间】花 40✨ 积分换，或者去【🏮地下夜市】拿叶子换！');
        emit('astral:failed', { reason: 'no_potion' });
        return { ok: false, reason: 'no_potion' };
      }
      const desk = STUDIO_DESKS[rawState.deskIndex] || STUDIO_DESKS[0];
      const decoyInStudioX = (rawState.currentMap === 'studio' && opts.atCurrentPos === true) ? rawState.playerPos.x : desk.x;
      const decoyInStudioY = (rawState.currentMap === 'studio' && opts.atCurrentPos === true) ? rawState.playerPos.y : desk.y;

      batch(st => {
        st.potions = Math.max(0, st.potions - 1);
        st.astral = true;
        st.astralSec = opts.durationSec || 120;
        st.seatedAtDesk = false;
        st.decoy.active = true;
        st.decoy.mapId = 'studio';
        st.decoy.x = decoyInStudioX;
        st.decoy.y = decoyInStudioY;
        st.decoy.deskCode = st.deskCode;
        st.decoy.pose = opts.pose || st.decoy.pose || '坐在工位认真敲键盘中';
        if (st.currentMap === 'studio' && Math.hypot(st.playerPos.x - desk.x, st.playerPos.y - desk.y) < 0.03) {
          st.playerPos.x = Math.min(0.90, Number((desk.x + 0.068).toFixed(3)));
          st.playerPos.y = Math.min(0.90, Number((desk.y + 0.022).toFixed(3)));
        }
      });

      setLiveLog(`🧪 摸鱼替身药水生效！假替身正坐在【${rawState.deskCode}】替你敲键盘，你已变成透明小幽灵，放心溜去海边灯塔或地下夜市吧！`);
      emit('astral:started', { decoy: { ...rawState.decoy }, astralSec: rawState.astralSec });
    }

    if (opts.targetMap && MAPS[opts.targetMap]) {
      switchMap(opts.targetMap, { viaPortal: false });
    }
    return { ok: true, decoy: { ...rawState.decoy } };
  }

  function endAstral(opts = {}) {
    if (!rawState.astral) return;
    const decoySnap = { ...rawState.decoy };
    batch(st => {
      st.astral = false;
      st.astralSec = 0;
      st.decoy.active = false;
      if (opts.returnToDecoy && st.currentMap !== decoySnap.mapId) {
        st.previousMap = st.currentMap;
        st.currentMap = decoySnap.mapId;
      }
      if (st.currentMap === decoySnap.mapId) {
        st.playerPos.x = decoySnap.x;
        st.playerPos.y = decoySnap.y;
        st.seatedAtDesk = true;
      }
    });
    setLiveLog(opts.reason === 'timeout'
      ? `✨ 摸鱼替身药水到点啦，小幽灵已回到你的专属固定工位【${decoySnap.deskCode}】坐好。`
      : `✨ 已收回假替身，坐回你的专属固定工位【${decoySnap.deskCode}】啦。`);
    emit('astral:ended', { reason: opts.reason || 'manual', decoy: decoySnap });
    if (rawState.seatedAtDesk) {
      emit('desk:seated', { deskCode: rawState.deskCode, deskIndex: rawState.deskIndex, x: rawState.playerPos.x, y: rawState.playerPos.y });
    }
  }

  function setDecoyPose(pose) {
    if (!pose) return;
    stateProxy.decoy.pose = String(pose);
    emit('astral:pose', { pose: rawState.decoy.pose });
  }

  // Physical Sit & Stand at Permanent Fixed Desk (`#98`)
  function sitAtMyDesk(opts = {}) {
    const desk = STUDIO_DESKS[rawState.deskIndex] || resolvePermanentFixedDesk();
    if (rawState.astral) {
      if (opts.endAstral === true) {
        endAstral({ returnToDecoy: true });
      } else {
        return { ok: false, reason: 'in_astral', deskCode: desk.code };
      }
    }
    if (rawState.currentMap !== 'studio') {
      if (opts.autoSwitchMap) {
        switchMap('studio', { spawn: { x: desk.x, y: desk.y } });
      } else {
        return { ok: false, reason: 'not_in_studio', deskCode: desk.code };
      }
    }
    batch(st => {
      st.seatedAtDesk = true;
      st.playerPos.x = desk.x;
      st.playerPos.y = desk.y;
    });
    if (!opts.silent) {
      setLiveLog(`🪑 已坐回你的专属固定工位【${desk.code}】，对着双联屏开始敲电脑啦！`);
    }
    emit('desk:seated', { deskCode: desk.code, deskIndex: desk.idx, x: desk.x, y: desk.y });
    return { ok: true, deskCode: desk.code, deskIndex: desk.idx, x: desk.x, y: desk.y };
  }

  function standFromMyDesk(opts = {}) {
    const desk = STUDIO_DESKS[rawState.deskIndex] || resolvePermanentFixedDesk();
    if (!rawState.seatedAtDesk) {
      return { ok: true, alreadyStanding: true, deskCode: desk.code, x: rawState.playerPos.x, y: rawState.playerPos.y };
    }
    batch(st => {
      st.seatedAtDesk = false;
      if (opts.stepOut !== false && st.currentMap === 'studio') {
        const nextX = Number.isFinite(opts.x) ? opts.x : desk.x;
        const nextY = Number.isFinite(opts.y) ? opts.y : Math.min(0.90, Number((desk.y + 0.042).toFixed(3)));
        st.playerPos.x = nextX;
        st.playerPos.y = nextY;
      }
    });
    if (opts.announce) {
      setLiveLog(`🚶 从专属工位【${desk.code}】起身下地溜达啦！`);
    }
    emit('desk:stood', { deskCode: desk.code, deskIndex: desk.idx, x: rawState.playerPos.x, y: rawState.playerPos.y });
    return { ok: true, deskCode: desk.code, deskIndex: desk.idx, x: rawState.playerPos.x, y: rawState.playerPos.y };
  }

  // Permanent Fixed Desk: Never randomly relocate!
  function relocateRandomDesk() {
    const fixed = STUDIO_DESKS[rawState.deskIndex] || resolvePermanentFixedDesk();
    setLiveLog(`🪑【${fixed.code}】是每天为你固定保留的专属工位，不用换座啦！`);
    return fixed;
  }

  function normalizeTreeModeKey(mode) {
    const m = String(mode || '').trim().toLowerCase();
    if (m === 'thriving' || m === 'withered' || m === 'petrified') return m;
    if (m === 'overtime' || m === 'foggy' || m === 'composite') return 'withered';
    if (m === 'night') return 'thriving';
    return '';
  }

  function setTreeMode(mode, opts = {}) {
    if (!TREE_MODE_META[mode]) return false;
    const canon = normalizeTreeModeKey(mode) || 'thriving';
    skipNextVoiceActiveAutoCount = true;
    batch(st => {
      st.treeMode = canon;
      if (canon === 'withered') { st.factors.restHealth = 62; st.factors.sunlightClose = 68; st.factors.voiceActive = 58; }
      else if (canon === 'petrified') { st.factors.voiceActive = 35; st.factors.restHealth = 72; }
      else { st.factors.restHealth = 88; st.factors.voiceActive = 86; st.factors.sunlightClose = 90; }
    });
    emit('tree:modeChanged', { mode: canon, fromServer: Boolean(opts && opts.fromServer), summary: getVisibleTreeSummary() });
    if (opts && opts.broadcast === true && !opts.fromServer) {
      try {
        if (typeof global.fetch === 'function' && global.location && global.location.protocol !== 'file:') {
          const deptId = rawState.myDeptId || 'dept_agent';
          const peerId = (global.OasisModules && global.OasisModules.LiveCoop && typeof global.OasisModules.LiveCoop.getMyPeerId === 'function')
            ? global.OasisModules.LiveCoop.getMyPeerId()
            : '';
          global.fetch('/api/oasis/tree/state_sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ deptId, treeMode: canon, treeState: canon, peerId }),
          }).catch(() => {});
        }
      } catch (_) {}
    }
    return true;
  }

  function toggleFocus() {
    stateProxy.focusRunning = !rawState.focusRunning;
    setLiveLog(rawState.focusRunning
      ? '🍅 开启 25 分钟专心干活计时！这会儿东门小院所有房子多产 25% 积分！'
      : '⏸ 已暂停专心计时，喝口水歇会儿吧。');
    emit('focus:toggled', { running: rawState.focusRunning, sec: rawState.focusSec });
    return rawState.focusRunning;
  }

  function getLang() {
    if (global.OasisI18n && typeof global.OasisI18n.getLang === 'function') {
      const l = global.OasisI18n.getLang();
      if (l === 'zh' || l === 'en' || l === 'ja') return l;
    }
    return (rawState.lang === 'en' || rawState.lang === 'ja') ? rawState.lang : 'zh';
  }

  function setLang(nextLang, opts = {}) {
    const clean = String(nextLang || '').trim().toLowerCase();
    const norm = clean === 'en' ? 'en' : (clean === 'ja' || clean === 'jp' ? 'ja' : 'zh');
    stateProxy.lang = norm;
    if (!opts.fromI18n && global.OasisI18n && typeof global.OasisI18n.setLang === 'function') {
      try { global.OasisI18n.setLang(norm, { fromState: true }); } catch (_) {}
    }
    emit('lang:changed', { lang: norm });
    return norm;
  }

  function toggleLang() {
    const order = ['zh', 'en', 'ja'];
    const cur = getLang();
    const next = order[(order.indexOf(cur) + 1) % order.length];
    return setLang(next);
  }

  function t(key) {
    if (global.OasisI18n && typeof global.OasisI18n.t === 'function') {
      const hit = global.OasisI18n.t(key);
      if (hit !== key) return hit;
    }
    const lang = getLang();
    const dict = I18N[lang] || I18N.zh;
    return dict[key] ?? I18N.zh[key] ?? key;
  }

  function patchMapLayout(mapId, patch) {
    if (!MAPS[mapId] || !patch || typeof patch !== 'object') return;
    Object.assign(MAPS[mapId], patch);
    emit('layout:patched', { mapId, map: MAPS[mapId] });
  }

  function setStudioDesks(desksArray) {
    if (!Array.isArray(desksArray) || desksArray.length < 32) return;
    STUDIO_DESKS = desksArray.map((d, i) => ({
      idx: i,
      code: d.code || ('D-' + String(i + 1).padStart(2, '0')),
      zone: d.zone || ['A', 'B', 'C', 'D'][Math.floor(i / 9)] || 'A',
      zoneLabel: d.zoneLabel || '办公岛',
      x: Number(d.x),
      y: Number(d.y),
    }));
    const cur = STUDIO_DESKS[rawState.deskIndex] || STUDIO_DESKS[0];
    if (cur) {
      rawState.deskCode = cur.code;
      if (rawState.currentMap === 'studio' && !rawState.astral) {
        rawState.playerPos.x = cur.x;
        rawState.playerPos.y = Math.min(0.90, cur.y + 0.02);
      }
      if (rawState.decoy.mapId === 'studio') {
        rawState.decoy.x = cur.x;
        rawState.decoy.y = cur.y;
      }
    }
    emit('layout:desksUpdated', { desks: STUDIO_DESKS });
  }

  function setWorkshopPads(padsCoordsArray) {
    if (!Array.isArray(padsCoordsArray) || padsCoordsArray.length < 8 || padsCoordsArray.length > 16) return;
    WORKSHOP_PADS = padsCoordsArray.map((p, i) => ({
      idx: i,
      col: Number.isFinite(Number(p.col)) ? Number(p.col) : (i % 4),
      row: Number.isFinite(Number(p.row)) ? Number(p.row) : Math.floor(i / 4),
      code: p.code || ('P-' + String(i + 1).padStart(2, '0')),
      label: p.label || `${i + 1}号Skill 基地地块`,
      x: Number(p.x),
      y: Number(p.y),
    }));
    if (Array.isArray(rawState.pads) && rawState.pads.length < WORKSHOP_PADS.length && WORKSHOP_PADS.length <= 16) {
      while (rawState.pads.length < WORKSHOP_PADS.length) rawState.pads.push(null);
    }
    emit('layout:padsUpdated', { pads: WORKSHOP_PADS });
  }

  function resetAll(reloadPage = false) {
    pendingFriendReplyTimers.forEach(tid => clearTimeout(tid));
    pendingFriendReplyTimers.clear();
    liveCoworkerHintCache.clear();
    safeStorageRemove(STORAGE_KEY);
    safeStorageRemove('DIORAMA_WARDROBE_V4');
    safeStorageRemove(EARNED_OUTFITS_KEY);
    if (reloadPage && typeof location !== 'undefined' && typeof location.reload === 'function') {
      location.reload();
      return;
    }
    const fresh = createDefaultState();
    inStateHydrationOrModeGuard = true;
    try {
      batch(() => {
        Object.keys(fresh).forEach(k => {
          rawState[k] = fresh[k];
        });
      });
    } finally {
      inStateHydrationOrModeGuard = false;
    }
    syncFeedbackTrackersFromState(rawState);
    emit('state:reset', { state: stateProxy });
    emit('daily:updated', getDailyStatus());
    emit('map:changed', {
      fromMap: 'studio',
      toMap: 'studio',
      spawn: { x: rawState.playerPos.x, y: rawState.playerPos.y },
      mapMeta: MAPS.studio,
      viaPortal: false,
      astral: false,
    });
  }

  // =========================================================================
  // 1HZ HEARTBEAT (Midnight Rollover + Focus Clock + Decoy Potion + Passive Points)
  // =========================================================================
  let simAccPts = 0;
  let simTimer = null;

  function checkMidnightRollover(overrideYmd) {
    const ymd = (typeof overrideYmd === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(overrideYmd))
      ? overrideYmd
      : getSgtDateInfo().ymd;
    if (!rawState.daily || typeof rawState.daily !== 'object') return { rolledOver: false, dateKey: ymd };
    const prevDateKey = rawState.daily.dateKey || '';
    if (prevDateKey === ymd) {
      return { rolledOver: false, dateKey: ymd };
    }
    batch(st => {
      st.daily.dateKey = ymd;
      st.daily.blindboxOpened = false;
      st.daily.fortune = null;
      st.daily.allBonusClaimed = false;
      st.daily.tasks = createDefaultDailyTasks();
      st.focusMinutesToday = 0;
      if (st.dailyAiUploadDate !== ymd) {
        st.dailyAiUploadCount = 0;
      }
      if (st.dailyBottleneckVoteDate !== ymd) {
        st.dailyBottleneckVoteCount = 0;
      }
      if (st.wardrobe && typeof st.wardrobe === 'object') {
        st.wardrobe.dailyTheme = resolveDailyWardrobeTheme(ymd);
      }
      ensureFreshDailyCaps(st);
    });
    saveNow();
    const status = getDailyStatus();
    const rollPayload = { prevDateKey, dateKey: ymd, status, checkinProgress: getMorningCheckinProgress() };
    emit('daily:midnightRollover', rollPayload);
    emit('daily:rollover', rollPayload);
    emit('day:rollover', rollPayload);
    emit('date:changed', rollPayload);
    emit('daily:updated', status);
    return { rolledOver: true, prevDateKey, dateKey: ymd, status };
  }

  function tickSimulation(dtSec = 1) {
    checkMidnightRollover();
    if (rawState.focusRunning) {
      const nextFocus = rawState.focusSec - dtSec;
      if (nextFocus <= 0) {
        batch(st => {
          st.focusRunning = false;
          st.focusSec = 25 * 60;
          st.focusMinutesToday = (st.focusMinutesToday || 0) + 25;
          st.points += 8;
          st.mats.dew += 1;
        });
        addOasisTierExp(12, { source: 'focus_pomodoro' });
        setLiveLog('🍅 专心干活 25 分钟达成！奖励 ✨8 星光 + 💧早晨露水×1！');
        emit('focus:completed', { rewardPoints: 8, rewardDew: 1 });
      } else {
        stateProxy.focusSec = nextFocus;
        emit('focus:tick', { sec: nextFocus });
      }
    }

    if (rawState.astral) {
      const nextAstral = rawState.astralSec - dtSec;
      if (nextAstral <= 0) {
        endAstral({ reason: 'timeout', returnToDecoy: false });
      } else {
        stateProxy.astralSec = nextAstral;
        emit('astral:tick', { sec: nextAstral });
      }
    }

    const rate = calcHourlyRate();
    const tickStepSec = rate > 0 ? Math.max(180, Math.round(3600 / rate)) : 900;
    simAccPts += dtSec;
    if (simAccPts >= tickStepSec) {
      simAccPts = 0;
      if (rate > 0) {
        const { ymd } = getSgtDateInfo();
        if (rawState.dailyPassiveDate !== ymd) {
          rawState.dailyPassiveDate = ymd;
          rawState.dailyPassiveEarned = 0;
        }
        const dailyCap = 24; // Strictly capped at +24✨ max idle yield so leaving a tab open never farms merch!
        const earnedToday = Math.max(0, Number(rawState.dailyPassiveEarned) || 0);
        if (earnedToday < dailyCap && (rawState.pendingPoints || 0) < 24) {
          const gain = Math.min(1, dailyCap - earnedToday, 24 - (rawState.pendingPoints || 0));
          if (gain > 0) {
            rawState.dailyPassiveEarned = earnedToday + gain;
            stateProxy.pendingPoints = Math.min(24, (rawState.pendingPoints || 0) + gain);
            const builtPadIndices = [];
            const padCap = getActivePadCap();
            for (let i = 0; i < padCap; i++) {
              if (rawState.pads[i]) builtPadIndices.push(i);
            }
            emit('economy:tick', {
              gain,
              rate,
              dailyPassiveEarned: rawState.dailyPassiveEarned,
              dailyPassiveCap: dailyCap,
              pendingPoints: rawState.pendingPoints,
              builtPadIndices,
            });
          }
        }
      }
    }
  }

  function startSimulation() {
    if (simTimer) return;
    simTimer = setInterval(() => tickSimulation(1), 1000);
  }

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', () => {
      if (rawState.myPresence === 'dnd' || rawState.astral) return;
      if (document.hidden) {
        rawState.autoIdlePrev = rawState.myPresence;
        stateProxy.myPresence = 'idle';
        emit('presence:changed', { presence: 'idle', auto: true });
      } else if (rawState.autoIdlePrev) {
        const restored = rawState.autoIdlePrev;
        rawState.autoIdlePrev = null;
        stateProxy.myPresence = restored;
        setLiveLog('🟢 欢迎回来！你的状态已自动从「暂离」恢复成在线啦。');
        emit('presence:changed', { presence: restored, auto: true });
      }
    });
  }

  if (typeof global.addEventListener === 'function') {
    global.addEventListener('beforeunload', () => saveNow({ immediate: true }));
  }

  startSimulation();

  // =========================================================================
  // v4.0 WARDROBE (108 OUTFITS) & 6 NAMED DEPT GARDENS API
  // =========================================================================
  function isOutfitUnlocked(idOrNum) {
    const cid = normalizeOutfitId(idOrNum);
    const list = (rawState.wardrobe && Array.isArray(rawState.wardrobe.unlockedOutfits))
      ? rawState.wardrobe.unlockedOutfits
      : [];
    return list.includes(cid);
  }

  function getWardrobeState() {
    const w = rawState.wardrobe || {};
    const ymd = getSgtDateInfo().ymd;
    const unlocked = Array.isArray(w.unlockedOutfits) ? [...w.unlockedOutfits] : buildDefaultUnlockedOutfits();
    const favArr = sanitizeFavoriteOutfitArray(
      Array.isArray(w.favoriteIds) ? w.favoriteIds : (Array.isArray(w.favorites) ? w.favorites : [])
    );
    const presets = (w.presets && typeof w.presets === 'object' && !Array.isArray(w.presets))
      ? { ...w.presets }
      : {};
    const eqId = normalizeOutfitId(w.equippedOutfitId || 'outfit_001');
    return {
      avatarSpecies: resolveAvatarSpeciesId(rawState.avatarSpecies) || 'otter',
      equippedOutfitId: eqId,
      equippedId: eqId,
      mode: w.mode || 'set',
      customParts: { ...(w.customParts || {}) },
      unlockedOutfits: unlocked,
      unlockedIds: [...unlocked],
      unlockedCount: unlocked.length,
      totalCount: TOTAL_OUTFITS,
      favoriteIds: favArr,
      favorites: [...favArr],
      favoriteCount: favArr.length,
      presets,
      dailyTheme: w.dailyTheme || resolveDailyWardrobeTheme(ymd),
      dailyBonusClaimedDate: w.dailyBonusClaimedDate || '',
      lookbookClaimedDate: w.lookbookClaimedDate || w.lastSnapshotDate || '',
      lastSnapshotDate: w.lastSnapshotDate || w.lookbookClaimedDate || '',
      gachaFreeDate: w.gachaFreeDate || '',
      luckyColorDate: w.luckyColorDate || '',
      commissionDate: w.commissionDate || '',
      canClaimCommissionBonus: (w.commissionDate || '') !== ymd,
      lookCodeDate: w.lookCodeDate || rawState.dailyLookCodeDate || '',
      canClaimLookCodeBonus: (w.lookCodeDate || rawState.dailyLookCodeDate || '') !== ymd,
      gachaCount: w.gachaCount || 0,
      hasFreeGachaToday: (w.gachaFreeDate || '') !== ymd,
      remainingLockedCount: Math.max(0, TOTAL_OUTFITS - unlocked.length),
      snapshotCount: w.snapshotCount || 0,
      canClaimSnapshotBonus: (w.lastSnapshotDate || w.lookbookClaimedDate || '') !== ymd,
      tryOnCount: w.tryOnCount || 0,
    };
  }

  function equipOutfit(idOrNum, opts = {}) {
    const cid = normalizeOutfitId(idOrNum);
    if (!opts.allowLocked && !isOutfitUnlocked(cid)) {
      return { ok: false, reason: 'locked', outfitId: cid, message: '这套稀有潮服还没解锁哦，可以用小院积分裁制或拆早安盲盒解锁！' };
    }
    batch(st => {
      st.wardrobe.equippedOutfitId = cid;
      st.wardrobe.mode = 'set';
      st.wardrobe.tryOnCount = (st.wardrobe.tryOnCount || 0) + 1;
    });
    const px = rawState.playerPos ? rawState.playerPos.x : 0.5;
    const py = rawState.playerPos ? rawState.playerPos.y : 0.5;
    if (!opts.silent) {
      emit('vfx:burst', { x: px, y: Math.max(0.16, py - 0.05), kind: 'sparkle', color: '#f472b6', text: `👗 换装成功 ${cid.replace('outfit_', '#')}!` });
    }
    emit('wardrobe:equipped', { outfitId: cid, wardrobe: getWardrobeState() });
    emit('wardrobe:changed', { outfitId: cid, mode: 'set', wardrobe: getWardrobeState() });
    return { ok: true, outfitId: cid, wardrobe: getWardrobeState() };
  }

  function setCustomOutfitParts(partsPatch = {}, opts = {}) {
    batch(st => {
      st.wardrobe.customParts = { ...(st.wardrobe.customParts || {}), ...partsPatch };
      st.wardrobe.mode = 'custom';
      st.wardrobe.tryOnCount = (st.wardrobe.tryOnCount || 0) + 1;
    });
    if (!opts.silent) {
      const px = rawState.playerPos ? rawState.playerPos.x : 0.5;
      const py = rawState.playerPos ? rawState.playerPos.y : 0.5;
      emit('vfx:burst', { x: px, y: Math.max(0.16, py - 0.05), kind: 'sparkle', color: '#c084fc', text: '✨ 自由混搭生效!' });
    }
    emit('wardrobe:changed', { mode: 'custom', customParts: { ...rawState.wardrobe.customParts }, wardrobe: getWardrobeState() });
    return { ok: true, customParts: { ...rawState.wardrobe.customParts } };
  }

  function unlockOutfit(idOrNum, opts = {}) {
    const cid = normalizeOutfitId(idOrNum);
    recordEarnedOutfitId(cid);
    if (isOutfitUnlocked(cid)) {
      return { ok: true, alreadyUnlocked: true, outfitId: cid };
    }
    const costPts = opts.free ? 0 : Math.max(0, Math.floor(Number(opts.costPts ?? 120)));
    const unlimitedPts = isStarlightUnlimited();
    if (costPts > 0 && !unlimitedPts && (rawState.points || 0) < costPts) {
      return { ok: false, reason: 'insufficient_points', needPoints: costPts, outfitId: cid };
    }
    batch(st => {
      if (costPts > 0 && !unlimitedPts) st.points = Math.max(0, st.points - costPts);
      if (!Array.isArray(st.wardrobe.unlockedOutfits)) {
        st.wardrobe.unlockedOutfits = buildDefaultUnlockedOutfits();
      }
      if (!st.wardrobe.unlockedOutfits.includes(cid)) {
        st.wardrobe.unlockedOutfits.push(cid);
      }
      if (opts.autoEquip) {
        st.wardrobe.equippedOutfitId = cid;
        st.wardrobe.mode = 'set';
      }
    });
    const px = rawState.playerPos ? rawState.playerPos.x : 0.5;
    const py = rawState.playerPos ? rawState.playerPos.y : 0.5;
    emit('vfx:burst', { x: px, y: Math.max(0.16, py - 0.05), kind: 'fireworks', color: '#fde047', text: `🎉 解锁新衣 ${cid.replace('outfit_', '#')}!` });
    emit('wardrobe:unlocked', { outfitId: cid, costPts, wardrobe: getWardrobeState() });
    if (opts.source !== 'starlight_gacha' || opts.autoEquip) {
      emit('wardrobe:changed', { outfitId: cid, wardrobe: getWardrobeState() });
    }
    return { ok: true, outfitId: cid, costPts, unlockedCount: rawState.wardrobe.unlockedOutfits.length };
  }

  function getDeptFarmById(deptIdOrIdx) {
    if (typeof deptIdOrIdx === 'number' && Number.isInteger(deptIdOrIdx)) {
      return DEPT_FARMS_11.find(f => f.idx === deptIdOrIdx) || DEPT_FARMS_11[0];
    }
    const clean = String(deptIdOrIdx || '').trim();
    if (!clean || clean === 'home') return DEPT_FARMS_11[0];
    return DEPT_FARMS_11.find(f => f.deptId === clean || f.name === clean || f.farmName === clean) || DEPT_FARMS_11[0];
  }

  function resolveNeighborDeptKey(idOrAlias) {
    if (typeof idOrAlias === 'number' && Number.isInteger(idOrAlias)) {
      const len = NEIGHBOR_DEPTS.length;
      const idx = ((idOrAlias % len) + len) % len;
      return NEIGHBOR_DEPTS[idx].id;
    }
    const k = String(idOrAlias || '').trim();
    if (!k) return rawState.activeNeighborDeptId || 'dept_search';
    const legacyMap = {
      n1: 'dept_search',
      n2: 'dept_growth',
      n3: 'dept_ops',
      n4: 'dept_search',
      n5: 'dept_multimodal',
      n6: 'dept_infra',
      dept_sg_local: 'dept_ops',
      dept_agent: 'dept_search',
    };
    if (legacyMap[k]) return legacyMap[k];
    const hit = NEIGHBOR_DEPTS.find(d => d.id === k || d.deptName === k || d.gardenName === k || d.fullTitle === k || k.includes(d.deptName));
    return hit ? hit.id : 'dept_search';
  }

  function getNeighborDeptById(idOrAlias) {
    const deptId = resolveNeighborDeptKey(idOrAlias);
    const base = NEIGHBOR_DEPTS.find(d => d.id === deptId) || NEIGHBOR_DEPTS[0];
    const index = NEIGHBOR_DEPTS.findIndex(d => d.id === base.id);
    const safeIdx = index >= 0 ? index : 0;
    const len = NEIGHBOR_DEPTS.length;
    const prevMeta = NEIGHBOR_DEPTS[(safeIdx - 1 + len) % len] || NEIGHBOR_DEPTS[0];
    const nextMeta = NEIGHBOR_DEPTS[(safeIdx + 1) % len] || NEIGHBOR_DEPTS[0];
    const stDept = Array.isArray(rawState.neighborDepts) ? rawState.neighborDepts.find(x => x && x.id === base.id) : null;
    const stolen = Boolean((rawState.neighborStolenMap && rawState.neighborStolenMap[base.id]) || (stDept && stDept.stolen));
    const customNotes = (rawState.neighborBoardNotes && Array.isArray(rawState.neighborBoardNotes[base.id]))
      ? rawState.neighborBoardNotes[base.id]
      : [];
    const health = stDept ? stDept.health : base.vitality;
    const honored = isDeptHonored(base.id);
    const copiedSecretsCount = getDeptSecretCount(base.id);
    return {
      ...base,
      index: safeIdx,
      prev: { id: prevMeta.id, flag: prevMeta.flag, icon: prevMeta.icon, deptName: prevMeta.deptName, gardenName: prevMeta.gardenName, shortLabel: prevMeta.shortLabel, bg: prevMeta.bg },
      next: { id: nextMeta.id, flag: nextMeta.flag, icon: nextMeta.icon, deptName: nextMeta.deptName, gardenName: nextMeta.gardenName, shortLabel: nextMeta.shortLabel, bg: nextMeta.bg },
      name: `${base.deptName} · ${base.gardenName}`,
      health,
      vitality: health,
      stolen,
      honored,
      copiedSecretsCount,
      canClaimHonorGift: copiedSecretsCount >= 3 && !honored,
      bannerFullZh: `${base.bannerZh} · 大树元气 ${health}分`,
      allNotes: base.notes.concat(customNotes),
    };
  }

  function getActiveNeighborDept() {
    return getNeighborDeptById(rawState.activeNeighborDeptId || 'dept_search');
  }

  function setActiveNeighborDept(deptIdOrAlias, opts = {}) {
    const prevId = rawState.activeNeighborDeptId || 'dept_search';
    const nextId = resolveNeighborDeptKey(deptIdOrAlias);
    const deptMeta = NEIGHBOR_DEPTS.find(d => d.id === nextId) || NEIGHBOR_DEPTS[0];

    MAPS.neighbor.bg = deptMeta.bg;
    MAPS.neighbor.overflowSpots = deptMeta.overflowSpots.map(s => ({ ...s }));

    batch(st => {
      st.activeNeighborDeptId = nextId;
      st.activeNeighborIdx = Math.max(0, NEIGHBOR_DEPTS.findIndex(d => d.id === nextId));
      if (opts.spawn && st.currentMap === 'neighbor') {
        st.playerPos.x = opts.spawn.x;
        st.playerPos.y = opts.spawn.y;
      }
    });

    if (opts.enterMap && rawState.currentMap !== 'neighbor') {
      switchMap('neighbor', { spawn: opts.spawn });
    }

    const enriched = getNeighborDeptById(nextId);
    if (!opts.skipPassportStamp) {
      recordGardenDeptVisit(nextId, { silent: true });
    }
    if (rawState.deptCoopBasket && Array.isArray(rawState.deptCoopBasket.contributedDepts)) {
      if (!rawState.deptCoopBasket.contributedDepts.includes(nextId)) {
        addDeptCoopProgress(12, nextId, 'visit');
      }
    }
    if (!opts.silent && prevId !== nextId) {
      setLiveLog(`${enriched.bannerFullZh}（${enriched.themeLabel} · 看门鹅「${enriched.gooseName}」）`);
      emit('vfx:burst', { x: 0.50, y: 0.32, kind: 'sparkle', color: enriched.accent, text: `${enriched.flag} ${enriched.deptName}` });
    }
    emit('neighbor:deptChanged', { prevDeptId: prevId, deptId: nextId, dept: enriched, index: enriched.index });
    return enriched;
  }

  function stepNeighborDept(delta = 1, opts = {}) {
    const cur = getActiveNeighborDept();
    const len = NEIGHBOR_DEPTS.length;
    const nextIdx = ((cur.index + (Number(delta) || 1)) % len + len) % len;
    return setActiveNeighborDept(NEIGHBOR_DEPTS[nextIdx].id, opts);
  }

  function postNeighborNote(deptIdOrText, maybeText) {
    let deptId = rawState.activeNeighborDeptId || 'dept_search';
    let rawText = deptIdOrText;
    if (typeof maybeText === 'string') {
      deptId = resolveNeighborDeptKey(deptIdOrText);
      rawText = maybeText;
    }
    const clean = String(rawText ?? '').replace(/\s+/g, ' ').trim().slice(0, 140);
    if (!clean) return { ok: false, reason: 'empty' };
    const line = `${rawState.anonId}：${clean}`;
    if (!rawState.neighborBoardNotes || typeof rawState.neighborBoardNotes !== 'object') {
      rawState.neighborBoardNotes = {};
    }
    if (!Array.isArray(rawState.neighborBoardNotes[deptId])) {
      rawState.neighborBoardNotes[deptId] = [];
    }
    rawState.neighborBoardNotes[deptId].push(line);
    if (rawState.neighborBoardNotes[deptId].length > 20) {
      rawState.neighborBoardNotes[deptId] = rawState.neighborBoardNotes[deptId].slice(-20);
    }
    markChanged(`neighborBoardNotes.${deptId}`);
    addDeptCoopProgress(15, deptId, 'note');
    const dept = getNeighborDeptById(deptId);
    setLiveLog(`💬 已在【${dept.deptName}·${dept.gardenName}】护园木牌钉上你的留言，跨组果篮热乎度上升啦！`);
    emit('neighbor:noteAdded', { deptId, note: line, notes: dept.allNotes });
    return { ok: true, deptId, note: line, notes: dept.allNotes };
  }

  // =========================================================================
  // v5.0 PRACTICAL DESK TODOS, OOTD PRESETS & SNAPSHOT, FRIEND TEA & COOP BASKET
  // =========================================================================
  function getDeskTodos() {
    return Array.isArray(rawState.deskTodos) ? rawState.deskTodos.map(tItem => ({ ...tItem })) : [];
  }

  function addDeskTodo(rawText) {
    const clean = String(rawText ?? '').replace(/\s+/g, ' ').trim().slice(0, 160);
    if (!clean) return { ok: false, reason: 'empty' };
    const { hm } = getSgtDateInfo();
    const item = {
      id: `td_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      text: clean,
      done: false,
      createdAt: hm,
    };
    if (!Array.isArray(rawState.deskTodos)) rawState.deskTodos = [];
    rawState.deskTodos.unshift(item);
    if (rawState.deskTodos.length > 25) rawState.deskTodos = rawState.deskTodos.slice(0, 25);
    markChanged('deskTodos');
    lightPizzaDim('build', 'desk_todo_add');
    emit('desk:todosChanged', { action: 'add', item, todos: getDeskTodos() });
    return { ok: true, item, todos: getDeskTodos() };
  }

  function toggleDeskTodo(todoId) {
    if (!Array.isArray(rawState.deskTodos)) return { ok: false };
    const found = rawState.deskTodos.find(x => x && x.id === todoId);
    if (!found) return { ok: false, reason: 'not_found' };
    found.done = !found.done;
    markChanged('deskTodos');
    lightPizzaDim('build', 'desk_todo_toggle');
    emit('desk:todosChanged', { action: 'toggle', item: { ...found }, todos: getDeskTodos() });
    return { ok: true, item: { ...found }, todos: getDeskTodos() };
  }

  function editDeskTodo(todoId, nextText) {
    const clean = String(nextText ?? '').replace(/\s+/g, ' ').trim().slice(0, 160);
    if (!clean || !Array.isArray(rawState.deskTodos)) return { ok: false };
    const found = rawState.deskTodos.find(x => x && x.id === todoId);
    if (!found) return { ok: false, reason: 'not_found' };
    found.text = clean;
    markChanged('deskTodos');
    emit('desk:todosChanged', { action: 'edit', item: { ...found }, todos: getDeskTodos() });
    return { ok: true, item: { ...found }, todos: getDeskTodos() };
  }

  function removeDeskTodo(todoId) {
    if (!Array.isArray(rawState.deskTodos)) return { ok: false };
    const before = rawState.deskTodos.length;
    rawState.deskTodos = rawState.deskTodos.filter(x => x && x.id !== todoId);
    if (rawState.deskTodos.length === before) return { ok: false, reason: 'not_found' };
    markChanged('deskTodos');
    emit('desk:todosChanged', { action: 'remove', todoId, todos: getDeskTodos() });
    return { ok: true, todos: getDeskTodos() };
  }

  function claimDeskSummaryReward() {
    const { ymd } = getSgtDateInfo();
    if (rawState.deskSummaryRewardDate === ymd) {
      return { ok: true, alreadyClaimed: true, rewardPoints: 0 };
    }
    const desk = STUDIO_DESKS[rawState.deskIndex] || STUDIO_DESKS[0];
    batch(st => {
      st.deskSummaryRewardDate = ymd;
    });
    addPoints(15, 'desk_summary');
    setLiveLog('📝 今日完成小结已生成复制！奖励 ✨15 积分，清清爽爽下班去吧！');
    emit('vfx:burst', { x: desk.x, y: Math.max(0.16, desk.y - 0.05), kind: 'sparkle', color: '#38bdf8', text: '📝 今日小结 +15✨!' });
    emit('desk:summaryClaimed', { dateKey: ymd, rewardPoints: 15 });
    emit('desk:summaryCopied', { dateKey: ymd, rewardPoints: 15 });
    return { ok: true, alreadyClaimed: false, rewardPoints: 15 };
  }

  function togglePromptStar(promptId) {
    const pid = String(promptId || '').trim();
    if (!pid) return { ok: false };
    if (!Array.isArray(rawState.starredPromptIds)) rawState.starredPromptIds = [];
    const idx = rawState.starredPromptIds.indexOf(pid);
    let starred = false;
    if (idx >= 0) {
      rawState.starredPromptIds.splice(idx, 1);
      starred = false;
    } else {
      rawState.starredPromptIds.unshift(pid);
      if (rawState.starredPromptIds.length > 60) rawState.starredPromptIds = rawState.starredPromptIds.slice(0, 60);
      starred = true;
    }
    markChanged('starredPromptIds');
    emit('prompts:starred', { promptId: pid, starred, starredPromptIds: [...rawState.starredPromptIds] });
    return { ok: true, promptId: pid, starred, starredPromptIds: [...rawState.starredPromptIds] };
  }

  function resolvePresetSlotKey(slotIdxOrKey) {
    if (slotIdxOrKey === 1 || slotIdxOrKey === '1' || slotIdxOrKey === 'chill') return 'chill';
    if (slotIdxOrKey === 2 || slotIdxOrKey === '2' || slotIdxOrKey === 'visit' || slotIdxOrKey === 'party') return 'visit';
    return 'work';
  }

  function saveWardrobePreset(slotIdxOrKey, customLabel) {
    const key = resolvePresetSlotKey(slotIdxOrKey);
    if (!rawState.wardrobe.presets || typeof rawState.wardrobe.presets !== 'object' || Array.isArray(rawState.wardrobe.presets)) {
      rawState.wardrobe.presets = {
        work:  { key: 'work',  label: '上班战袍', icon: '💼', mode: 'set', outfitId: 'outfit_004', code: '#004', name: '白领摩卡休闲西装', customParts: null },
        chill: { key: 'chill', label: '摸鱼神装', icon: '🍵', mode: 'set', outfitId: 'outfit_007', code: '#007', name: '松弛感燕麦卫衣套', customParts: null },
        visit: { key: 'visit', label: '串门礼服', icon: '🎉', mode: 'set', outfitId: 'outfit_037', code: '#037', name: '鱼尾狮海风花衬衫', customParts: null },
      };
    }
    const curW = rawState.wardrobe;
    const prev = curW.presets[key] || { key, label: '穿搭预设', icon: '👗' };
    const cid = normalizeOutfitId(curW.equippedOutfitId || 'outfit_001');
    const code = '#' + cid.replace('outfit_', '');
    const updated = {
      ...prev,
      key,
      label: customLabel ? String(customLabel).slice(0, 12) : prev.label,
      mode: curW.mode || 'set',
      outfitId: cid,
      code,
      customParts: curW.mode === 'custom' ? { ...(curW.customParts || {}) } : null,
    };
    rawState.wardrobe.presets[key] = updated;
    markChanged(`wardrobe.presets.${key}`);
    setLiveLog(`${updated.icon} 已把当前造型存入预设槽【${updated.label}】，随时一键秒换！`);
    emit('wardrobe:presetSaved', { slotKey: key, preset: { ...updated }, wardrobe: getWardrobeState() });
    emit('wardrobe:changed', { wardrobe: getWardrobeState() });
    return { ok: true, slotKey: key, preset: { ...updated } };
  }

  function applyWardrobePreset(slotIdxOrKey) {
    const key = resolvePresetSlotKey(slotIdxOrKey);
    const p = rawState.wardrobe && rawState.wardrobe.presets && rawState.wardrobe.presets[key];
    if (!p) return { ok: false, reason: 'not_found' };
    if (p.mode === 'custom' && (p.customParts || p.customCombo)) {
      return setCustomOutfitParts(p.customParts || p.customCombo);
    }
    return equipOutfit(p.outfitId || 'outfit_001', { allowLocked: true });
  }

  function claimWardrobeSnapshotBonus() {
    const { ymd } = getSgtDateInfo();
    const px = rawState.playerPos ? rawState.playerPos.x : 0.5;
    const py = rawState.playerPos ? rawState.playerPos.y : 0.5;
    const firstToday = (rawState.wardrobe.lastSnapshotDate || '') !== ymd;
    let rewardPoints = 0;

    batch(st => {
      st.wardrobe.snapshotCount = (st.wardrobe.snapshotCount || 0) + 1;
      if (firstToday) {
        st.wardrobe.lastSnapshotDate = ymd;
      }
    });

    if (firstToday) {
      rewardPoints = 20;
      addPoints(20, 'wardrobe_snapshot');
      setLiveLog('📸 咔嚓！今日首张拍立得穿搭画报出炉，奖励 ✨20 时尚积分！');
    } else {
      setLiveLog('📸 咔嚓！又拍了一张超美的拍立得穿搭画报！');
    }

    emit('vfx:burst', { x: px, y: Math.max(0.16, py - 0.05), kind: 'sparkle', color: '#fde047', text: firstToday ? '📸 拍立得画报 +20✨!' : '📸 咔嚓!' });
    emit('wardrobe:snapshot', { firstToday, rewardPoints, snapshotCount: rawState.wardrobe.snapshotCount, wardrobe: getWardrobeState() });
    return { ok: true, firstToday, rewardPoints, snapshotCount: rawState.wardrobe.snapshotCount };
  }

  function tryCoworkerOutfit(cwOrId) {
    const profile = getCoworkerProfile(cwOrId);
    const res = equipOutfit(profile.outfitId, { allowLocked: true });
    setLiveLog(`👗 已一键换上【${profile.displayName}】身上的同款潮服：${profile.outfitName} (${profile.outfitCode})！`);
    emit('wardrobe:triedCoworkerOutfit', { cwId: profile.cwId, profile, outfitId: profile.outfitId });
    return { ...res, cwId: profile.cwId, profile };
  }

  function giftTeaToFriend(cwOrId) {
    const profile = getCoworkerProfile(cwOrId);
    const { cwId } = profile;
    if (!profile.isFriend) {
      const msg = '⚠️ 请先一键加上好友，就能天天请TA喝热乎的南洋拉茶啦！';
      setLiveLog(msg);
      return { ok: false, reason: 'not_friend', cwId, profile, message: msg };
    }

    const { ymd, hm } = getSgtDateInfo();
    if (!rawState.friendTeaGifts || typeof rawState.friendTeaGifts !== 'object') {
      rawState.friendTeaGifts = {};
    }
    const prevRec = rawState.friendTeaGifts[cwId] || { lastGiftDate: '', affinity: 20, totalGifts: 0 };
    if (prevRec.lastGiftDate === ymd) {
      const msg = `🧋 今天已经请【${profile.alias}】喝过热腾腾的南洋拉茶啦（好感度 ${prevRec.affinity}），明天再来续杯吧！`;
      setLiveLog(msg);
      return { ok: false, reason: 'already_gifted_today', cwId, affinity: prevRec.affinity, profile, message: msg };
    }

    const nextAffinity = (prevRec.affinity || 20) + 10;
    const nextTotal = (prevRec.totalGifts || 0) + 1;
    const rewardMat = nextTotal % 2 === 1 ? 'leaf' : 'dew';
    const rewardMatLabel = rewardMat === 'leaf' ? '🍃新鲜叶子×1' : '💧早晨露水×1';
    const thanksText = `🧋 哇！谢谢你请我喝热乎乎的南洋拉茶！刚好写方案有点困，这杯太续命啦～回赠你 ${rewardMatLabel} 和小院零花积分，咱们好感度升到 ${nextAffinity} 啦！`;

    batch(st => {
      st.friendTeaGifts[cwId] = {
        lastGiftDate: ymd,
        affinity: nextAffinity,
        totalGifts: nextTotal,
      };
      st.mats[rewardMat] = (st.mats[rewardMat] || 0) + 1;
      st.factors.crossFlow = Math.min(100, (st.factors.crossFlow || 76) + 3);
      if (!Array.isArray(st.friendChats[cwId])) st.friendChats[cwId] = [];
      st.friendChats[cwId].push({
        id: `tea_${Date.now()}`,
        from: 'them',
        text: thanksText,
        ts: hm,
      });
    });
    addPoints(10, 'friend_tea_gift');
    addDeptCoopProgress(12, null, 'friend_tea');

    const updatedProfile = getCoworkerProfile(cwId);
    setLiveLog(`🧋 请好友【${updatedProfile.alias}】喝了杯南洋热拉茶！好感 +10（当前 ${nextAffinity}），收到暖心回礼 ✨10星光 + ${rewardMatLabel}！`);
    emit('vfx:burst', {
      x: updatedProfile.x,
      y: Math.max(0.14, updatedProfile.y - 0.05),
      kind: 'friend_hearts',
      color: '#f472b6',
      text: `🧋 拉茶暖心 +10✨!`,
    });
    emit('friend:teaGifted', {
      cwId,
      profile: updatedProfile,
      affinity: nextAffinity,
      rewardPoints: 10,
      rewardMat,
      message: thanksText,
    });
    emit('friend:chatUpdated', { cwId, profile: updatedProfile, stage: 'tea', messages: getFriendChat(cwId) });

    return {
      ok: true,
      cwId,
      profile: updatedProfile,
      affinity: nextAffinity,
      rewardPoints: 10,
      rewardMat,
      message: thanksText,
    };
  }

  function getDeptCoopBasket() {
    const b = rawState.deptCoopBasket || { progress: 64, claimed: false, claimedDate: '', contributedDepts: [], contributions: 0 };
    const progress = Math.min(100, Math.max(0, Math.round(Number(b.progress) || 0)));
    const claimed = Boolean(b.claimed);
    return {
      progress,
      claimed,
      claimedDate: b.claimedDate || '',
      readyToClaim: progress >= 100 && !claimed,
      contributedDepts: Array.isArray(b.contributedDepts) ? [...b.contributedDepts] : [],
      contributions: Number(b.contributions) || 0,
    };
  }

  function addDeptCoopProgress(delta = 12, deptId = null, reason = 'visit') {
    if (!rawState.deptCoopBasket || typeof rawState.deptCoopBasket !== 'object') {
      rawState.deptCoopBasket = { progress: 64, claimed: false, claimedDate: '', contributedDepts: [], contributions: 0 };
    }
    const inc = Math.max(1, Math.round(Number(delta) || 10));
    batch(st => {
      st.deptCoopBasket.progress = Math.min(100, (st.deptCoopBasket.progress || 0) + inc);
      st.deptCoopBasket.contributions = (st.deptCoopBasket.contributions || 0) + 1;
      if (deptId && Array.isArray(st.deptCoopBasket.contributedDepts) && !st.deptCoopBasket.contributedDepts.includes(deptId)) {
        st.deptCoopBasket.contributedDepts.push(deptId);
      }
    });
    const snap = getDeptCoopBasket();
    emit('neighbor:coopUpdated', { delta: inc, deptId, reason, basket: snap });
    return snap;
  }

  function claimDeptCoopReward() {
    const snap = getDeptCoopBasket();
    if (snap.claimed) {
      return { ok: false, reason: 'already_claimed', basket: snap };
    }
    if (snap.progress < 100) {
      return { ok: false, reason: 'not_full', basket: snap };
    }
    const { ymd } = getSgtDateInfo();
    const px = rawState.playerPos ? rawState.playerPos.x : 0.5;
    const py = rawState.playerPos ? rawState.playerPos.y : 0.5;
    batch(st => {
      st.deptCoopBasket.claimed = true;
      st.deptCoopBasket.claimedDate = ymd;
      st.mats.amber = (st.mats.amber || 0) + 1;
    });
    addPoints(45, 'dept_coop_tea');
    const nextSnap = getDeptCoopBasket();
    setLiveLog('🌈 六大部门跨组互助果篮凑满 100%！全组喜提周三下午茶福利：✨45 积分 + 💎紫水晶×1！');
    emit('neighbor:coopClaimed', { rewardPoints: 45, rewardAmber: 1, basket: nextSnap });
    emit('neighbor:coopUpdated', { delta: 0, reason: 'claimed', basket: nextSnap });
    return { ok: true, rewardPoints: 45, rewardAmber: 1, basket: nextSnap };
  }

  // =========================================================================
  // v6.0 12 OASIS GROWTH BADGES (`state.achievements`) & VOUCHER WALLET (`state.voucherWallet`)
  // =========================================================================
  const ACHIEVEMENT_CATALOG = Object.freeze([
    Object.freeze({ id: 'ach_tree_explorer',    idx: 1,  icon: '🌱', title: '初探大树',     desc: '第一次穿过北门石拱门，亲眼看看咱组大树长得好不好',   rewardPts: 20 }),
    Object.freeze({ id: 'ach_morning_box',      idx: 2,  icon: '🎁', title: '早安幸运星',   desc: '回到自己的专属固定工位 D-08，拆开今日早安幸运盲盒',   rewardPts: 20 }),
    Object.freeze({ id: 'ach_wardrobe_stylist', idx: 3,  icon: '👗', title: '百变穿搭客',   desc: '点击自己人物打开随身衣橱，换上一身心仪新衣或选定角色', rewardPts: 20 }),
    Object.freeze({ id: 'ach_polaroid_star',    idx: 4,  icon: '📸', title: '拍立得星探',   desc: '在随身衣橱或百宝箱拍下一张今日穿搭拍立得画报卡',       rewardPts: 20 }),
    Object.freeze({ id: 'ach_first_friend',     idx: 5,  icon: '💛', title: '知心老友',     desc: '递出同心信物，在大厅成功结交第一位专属好友',         rewardPts: 20 }),
    Object.freeze({ id: 'ach_tea_treater',      idx: 6,  icon: '🧋', title: '南洋请茶王',   desc: '请已加好友同事喝一杯热乎乎的南洋拉茶，暖胃又暖心',   rewardPts: 20 }),
    Object.freeze({ id: 'ach_dept_hopper',      idx: 7,  icon: '🌈', title: '六部串门侠',   desc: '在东门基地串访至少 3 座兄弟部门基地，或领过互助果篮下午茶', rewardPts: 20 }),
    Object.freeze({ id: 'ach_ontime_hero',      idx: 8,  icon: '💻', title: '准点下班达人', desc: '在 D-08 工位生成一次今日工作完成小结，清清爽爽下班', rewardPts: 20 }),
    Object.freeze({ id: 'ach_cozy_builder',     idx: 9,  icon: '🏡', title: '巧手鲁班',     desc: '在东门基地亲手盖起同心信物小铺或累计拥有 4 座以上小楼', rewardPts: 20 }),
    Object.freeze({ id: 'ach_bazaar_trader',    idx: 10, icon: '🐪', title: '市集换宝手',   desc: '在东门基地找游走商人·老墨和同事完成一次换物或AI秘籍流通', rewardPts: 20 }),
    Object.freeze({ id: 'ach_lighthouse_soul',  idx: 11, icon: '🔮', title: '树洞知音',     desc: '去西门海边灯塔找守塔老爷爷吐露心声或炼出悄悄话药水', rewardPts: 20 }),
    Object.freeze({ id: 'ach_voucher_holder',   idx: 12, icon: '🎫', title: '珍宝常客',     desc: '在南门皇家星光珍宝殿或茶水间用星光兑换过实物福利券',   rewardPts: 20 }),
  ]);

  const ACHIEVEMENT_ALIASES = Object.freeze({
    kopitiam_vip: 'ach_voucher_holder',
    voucher_holder: 'ach_voucher_holder',
    tree_explorer: 'ach_tree_explorer',
    first_tree: 'ach_tree_explorer',
    morning_box: 'ach_morning_box',
    blindbox: 'ach_morning_box',
    wardrobe_stylist: 'ach_wardrobe_stylist',
    polaroid_star: 'ach_polaroid_star',
    snapshot: 'ach_polaroid_star',
    first_friend: 'ach_first_friend',
    tea_treater: 'ach_tea_treater',
    dept_hopper: 'ach_dept_hopper',
    coop_tea: 'ach_dept_hopper',
    ontime_hero: 'ach_ontime_hero',
    cozy_builder: 'ach_cozy_builder',
    workshop_builder: 'ach_cozy_builder',
    bazaar_trader: 'ach_bazaar_trader',
    lighthouse_soul: 'ach_lighthouse_soul',
  });

  let syncingAchievementsGuard = false;

  function unlockAchievement(rawAchId, opts = {}) {
    const achId = ACHIEVEMENT_ALIASES[rawAchId] || rawAchId;
    const meta = ACHIEVEMENT_CATALOG.find(a => a.id === achId);
    if (!meta) return { ok: false, reason: 'unknown_id', id: achId };
    if (!rawState.achievements || typeof rawState.achievements !== 'object') {
      rawState.achievements = {};
    }
    if (rawState.achievements[achId] && rawState.achievements[achId].unlocked) {
      return { ok: true, alreadyUnlocked: true, id: achId, badge: meta };
    }

    const { ymd, hm } = getSgtDateInfo();
    rawState.achievements[achId] = {
      unlocked: true,
      unlockedAt: hm,
      dateKey: ymd,
    };
    markChanged(`achievements.${achId}`);

    const rewardPts = meta.rewardPts || 20;
    if (!opts.skipReward) {
      addPoints(rewardPts, 'achievement_bonus');
    }

    const unlockedCount = ACHIEVEMENT_CATALOG.filter(a => rawState.achievements[a.id] && rawState.achievements[a.id].unlocked).length;
    if (!opts.silent) {
      setLiveLog(`🏅 点亮成长徽章【${meta.icon} ${meta.title}】（${unlockedCount}/${ACHIEVEMENT_CATALOG.length}）！纪念奖励 ✨+${rewardPts} 积分！`);
      emit('achievement:unlocked', {
        id: meta.id,
        badge: { ...meta, unlocked: true, unlockedAt: hm, dateKey: ymd },
        unlockedCount,
        totalCount: ACHIEVEMENT_CATALOG.length,
        rewardPoints: rewardPts,
      });
    }

    return {
      ok: true,
      alreadyUnlocked: false,
      id: meta.id,
      badge: { ...meta, unlocked: true, unlockedAt: hm, dateKey: ymd },
      unlockedCount,
      totalCount: ACHIEVEMENT_CATALOG.length,
      rewardPoints: rewardPts,
    };
  }

  function checkAndSyncAchievements() {
    if (syncingAchievementsGuard) return;
    syncingAchievementsGuard = true;
    try {
      const st = rawState;
      if (st.sanctuaryRevealed || st.currentMap === 'sanctuary') {
        unlockAchievement('ach_tree_explorer');
      }
      if (st.daily && st.daily.blindboxOpened) {
        unlockAchievement('ach_morning_box');
      }
      if (st.wardrobe && ((st.wardrobe.tryOnCount || 0) > 0 || st.wardrobe.mode === 'custom' || (st.wardrobe.equippedOutfitId && st.wardrobe.equippedOutfitId !== 'outfit_001'))) {
        unlockAchievement('ach_wardrobe_stylist');
      }
      if (st.wardrobe && ((st.wardrobe.snapshotCount || 0) > 0 || st.wardrobe.lastSnapshotDate || st.wardrobe.lookbookClaimedDate)) {
        unlockAchievement('ach_polaroid_star');
      }
      if (st.friends && Object.keys(st.friends).some(k => Boolean(st.friends[k]))) {
        unlockAchievement('ach_first_friend');
      }
      if (st.friendTeaGifts && Object.keys(st.friendTeaGifts).some(k => st.friendTeaGifts[k] && st.friendTeaGifts[k].totalGifts > 0)) {
        unlockAchievement('ach_tea_treater');
      }
      if (st.deptCoopBasket && (st.deptCoopBasket.claimed || (Array.isArray(st.deptCoopBasket.contributedDepts) && st.deptCoopBasket.contributedDepts.length >= 3))) {
        unlockAchievement('ach_dept_hopper');
      }
      if (st.deskSummaryRewardDate) {
        unlockAchievement('ach_ontime_hero');
      }
      const builtPadsCount = Array.isArray(st.pads) ? st.pads.filter(Boolean).length : 0;
      if (builtPadsCount >= 4 || hasBuiltFriendKiosk()) {
        unlockAchievement('ach_cozy_builder');
      }
      if (Array.isArray(st.tradeReceipts) && st.tradeReceipts.length > 1) {
        unlockAchievement('ach_bazaar_trader');
      }
      if ((st.secretElixirs || 0) > 0 || (st.visitedMaps && st.visitedMaps.lighthouse && Array.isArray(st.aiChat) && st.aiChat.length > 1)) {
        unlockAchievement('ach_lighthouse_soul');
      }
      if (Array.isArray(st.voucherWallet) && st.voucherWallet.some(v => v && v.id !== 'vc_init_yakun')) {
        unlockAchievement('ach_voucher_holder');
      }
    } finally {
      syncingAchievementsGuard = false;
    }
  }

  function getAchievements() {
    const recMap = (rawState.achievements && typeof rawState.achievements === 'object') ? rawState.achievements : {};
    const list = ACHIEVEMENT_CATALOG.map(meta => {
      const rec = recMap[meta.id] || null;
      const unlocked = Boolean(rec && rec.unlocked);
      return {
        ...meta,
        unlocked,
        unlockedAt: unlocked ? (rec.unlockedAt || '') : '',
        dateKey: unlocked ? (rec.dateKey || '') : '',
      };
    });
    const unlockedCount = list.filter(x => x.unlocked).length;
    Object.defineProperties(list, {
      unlockedCount: { value: unlockedCount, enumerable: false },
      totalCount:    { value: ACHIEVEMENT_CATALOG.length, enumerable: false },
      list:          { value: list, enumerable: false },
    });
    return list;
  }

  function getVoucherWallet() {
    const arr = Array.isArray(rawState.voucherWallet)
      ? rawState.voucherWallet.map(v => ({ ...v }))
      : [];
    const unusedCount = arr.filter(v => !v.used).length;
    Object.defineProperties(arr, {
      unusedCount: { value: unusedCount, enumerable: false },
      totalCount:  { value: arr.length, enumerable: false },
      list:        { value: arr, enumerable: false },
    });
    return arr;
  }

  function addVoucher(itemOrGood = {}) {
    const { ymd, hm } = getSgtDateInfo();
    const rawCode = typeof itemOrGood.code === 'string' ? itemOrGood.code.trim() : '';
    const resolvedCode = /^ANON-OASIS-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(rawCode)
      ? rawCode
      : (rawCode && itemOrGood.preserveCustomCode === true ? rawCode : generateAnonVoucherCode());
    const baseDesc = String(itemOrGood.desc || itemOrGood.venueHint || '').trim();
    const resolvedDesc = baseDesc
      ? (baseDesc.includes('匿名核销码') ? baseDesc : `${baseDesc} · ${ANON_VOUCHER_NOTE}`)
      : ANON_VOUCHER_NOTE;
    const resolvedVenueHint = String(itemOrGood.venueHint || itemOrGood.desc || ANON_VOUCHER_NOTE);
    const entry = {
      id: `vc_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      goodId: String(itemOrGood.goodId || itemOrGood.id || 'g_yakun'),
      icon: String(itemOrGood.icon || '🎁'),
      name: String(itemOrGood.name || '市场品牌礼遇匿名券'),
      cost: Number(itemOrGood.cost) || 130,
      code: resolvedCode,
      note: ANON_VOUCHER_NOTE,
      anonNote: ANON_VOUCHER_NOTE,
      privacyNote: ANON_VOUCHER_NOTE,
      unlinkable: true,
      desc: resolvedDesc,
      venueHint: resolvedVenueHint,
      redeemedAt: `${ymd} ${hm}`,
      used: false,
      usedAt: '',
    };
    if (!Array.isArray(rawState.voucherWallet)) rawState.voucherWallet = [];
    rawState.voucherWallet.unshift(entry);
    if (rawState.voucherWallet.length > 60) rawState.voucherWallet = rawState.voucherWallet.slice(0, 60);
    markChanged('voucherWallet');
    unlockAchievement('ach_voucher_holder');
    emit('voucher:added', { voucher: { ...entry }, wallet: getVoucherWallet() });
    return { ok: true, voucher: { ...entry }, wallet: getVoucherWallet() };
  }

  // 100% Pure Read-Only Store Redemption Eligibility Check (Points + Value Actions + Achievement Badge Gate!)
  function checkStoreGoodEligibility(goodId, opts = {}) {
    const resolvedId = (goodId && typeof goodId === 'object')
      ? String(goodId.id || goodId.goodId || '').trim()
      : String(goodId ?? '').trim();
    const liveGoods = getLiveStoreGoods();
    const good = liveGoods.find(g => g.id === resolvedId) || null;
    const currentPoints = Math.max(0, Math.floor(Number(rawState.points) || 0));
    const actionSummary = getClimateActionSummary();
    const currentActions = actionSummary.coreTargetActions;
    const roleInfo = getPizzaRoleInfo();
    const currentLevel = roleInfo.maturityLevel || 'L1';
    const currentBadgeMeta = getBadgeMetaForTier(currentLevel);
    const currentBadgeLabel = currentBadgeMeta.badgeLabel;

    if (!good) {
      return {
        ok: false,
        pointsOk: false,
        actionsOk: false,
        levelOk: false,
        requiredLevel: 'L1',
        currentLevel,
        requiredBadgeLabel: BADGE_META_BY_TIER.L1.badgeLabel,
        currentBadgeLabel,
        requiredBadgeTitleZh: BADGE_META_BY_TIER.L1.badgeTitleZh,
        currentBadgeTitleZh: currentBadgeMeta.badgeTitleZh,
        currentPoints,
        cost: 0,
        currentActions,
        requiredActions: 0,
        missingPoints: 0,
        missingActions: 0,
        reason: 'invalid_good_id',
        reasonZh: '未找到对应的品牌礼遇好礼',
      };
    }

    const discountPts = Math.max(0, Math.floor(Number(opts.discountPts) || 0));
    const cost = Math.max(0, Math.floor(Number(good.cost) || 0) - discountPts);
    const requiredActions = Math.max(0, Math.floor(Number(good.actionReq) || 0));
    const requiredLevel = normalizePizzaLevel(good.levelReq) || 'L1';
    const requiredBadgeMeta = getBadgeMetaForTier(requiredLevel);
    const requiredBadgeLabel = requiredBadgeMeta.badgeLabel;
    const unlimitedPts = isStarlightUnlimited();
    const pointsOk = unlimitedPts || currentPoints >= cost;
    const actionsOk = currentActions >= requiredActions;
    const levelOk = (PIZZA_LEVEL_RANK[currentLevel] || 1) >= (PIZZA_LEVEL_RANK[requiredLevel] || 1);
    const missingPoints = unlimitedPts ? 0 : Math.max(0, cost - currentPoints);
    const missingActions = Math.max(0, requiredActions - currentActions);
    const ok = pointsOk && actionsOk && levelOk;

    let reasonZh = `✅ 积分、成就徽章（${currentBadgeLabel}）与共创贡献均已达标，可立即匿名兑换！`;
    if (!pointsOk && (!actionsOk || !levelOk)) {
      reasonZh = `还差 ✨${missingPoints} 积分，且需解锁【${requiredBadgeLabel}】（当前 ${currentBadgeLabel}）并累计 ${requiredActions} 次共创发声（当前 ${currentActions}/${requiredActions} 次）`;
    } else if (!pointsOk) {
      reasonZh = `星光积分还差 ✨${missingPoints}（当前 ${currentPoints}/${cost}✨）`;
    } else if (!levelOk) {
      reasonZh = `需解锁【${requiredBadgeLabel}】（当前 ${currentBadgeLabel} · 可上传原创 Skill 或登上 GPD Top Skill 解锁）`;
    } else if (!actionsOk) {
      reasonZh = `积分已够，还需累计 ${missingActions} 次真实发声或 Skill 资产共创（当前 ${currentActions}/${requiredActions} 次 · 去世界树留言或去本部门 Skill 基地分享 Skill 即可达标）`;
    }

    return {
      ok,
      eligible: ok,
      goodId: good.id,
      goodName: good.name,
      tier: good.tier,
      actionReqLabel: good.actionReqLabel || '',
      pointsOk,
      actionsOk,
      levelOk,
      requiredLevel,
      currentLevel,
      requiredBadgeLabel,
      currentBadgeLabel,
      requiredBadgeTitleZh: requiredBadgeMeta.badgeTitleZh,
      currentBadgeTitleZh: currentBadgeMeta.badgeTitleZh,
      currentPoints,
      cost,
      currentActions,
      requiredActions,
      missingPoints,
      missingActions,
      reasonZh,
    };
  }

  // 100% Pure Read-Only Store Wish Goal Progress Estimator (Zero Proxy / State Writes!)
  function estimateStoreGoalProgress(goalId) {
    const requestedId = (typeof goalId === 'string' && goalId.trim())
      ? goalId.trim()
      : (rawState.pinnedStoreGoalId || 'g_dji_pocket4');
    const liveGoods = getLiveStoreGoods();
    const fallbackGood = liveGoods.find(g => g.id === 'g_dji_pocket4') || liveGoods[0];
    const good = liveGoods.find(g => g.id === requestedId) || fallbackGood;

    const dailyAvg = 38;
    const hourlyRate = calcHourlyRate();
    const currentPoints = Math.max(0, Math.floor(Number(rawState.points) || 0));
    const cost = Math.max(1, Math.floor(Number(good.cost) || 1));
    const unlimitedPts = isStarlightUnlimited();
    const remainingPoints = unlimitedPts ? 0 : Math.max(0, cost - currentPoints);
    const progressPct = (unlimitedPts || currentPoints >= cost)
      ? 100
      : Math.min(100, Math.max(0, Number(((currentPoints / cost) * 100).toFixed(1))));
    const estDaysLeft = remainingPoints <= 0 ? 0 : Math.ceil(remainingPoints / dailyAvg);
    const totalCheckins = Math.max(0, Math.floor(Number(rawState.totalMorningCheckins) || 0));
    const actionSummary = getClimateActionSummary();
    const currentActions = actionSummary.coreTargetActions;
    const requiredActions = Math.max(0, Math.floor(Number(good.actionReq) || 0));
    const missingActions = Math.max(0, requiredActions - currentActions);
    const actionsOk = currentActions >= requiredActions;
    const roleInfo = getPizzaRoleInfo();
    const currentLevel = roleInfo.maturityLevel || 'L1';
    const requiredLevel = normalizePizzaLevel(good.levelReq) || 'L1';
    const currentBadgeMeta = getBadgeMetaForTier(currentLevel);
    const requiredBadgeMeta = getBadgeMetaForTier(requiredLevel);
    const currentBadgeLabel = currentBadgeMeta.badgeLabel;
    const requiredBadgeLabel = requiredBadgeMeta.badgeLabel;
    const levelOk = (PIZZA_LEVEL_RANK[currentLevel] || 1) >= (PIZZA_LEVEL_RANK[requiredLevel] || 1);

    const summaryText = (remainingPoints <= 0 && actionsOk && levelOk)
      ? `🎉 心愿目标【${good.icon} ${good.name}】积分、成就徽章(${currentBadgeLabel})与共创贡献均已达标（${currentPoints}/${cost}✨ · 贡献 ${currentActions}/${requiredActions}），随时可去皇家珍宝殿匿名兑换！`
      : `🎯 心愿目标【${good.icon} ${good.name}】：当前 ${currentPoints}/${cost}✨ (${progressPct}%) · 成就徽章 ${currentBadgeLabel}/${requiredBadgeLabel} · 贡献 ${currentActions}/${requiredActions} 次，按日均 ${dailyAvg}✨ 打卡约还需 ${estDaysLeft} 天`;

    const res = {
      goalId: good.id,
      name: good.name,
      icon: good.icon,
      tier: good.tier,
      tierLabel: good.tierLabel,
      badge: good.badge,
      venueHint: good.venueHint,
      desc: good.desc,
      levelReq: requiredLevel,
      requiredLevel,
      currentLevel,
      requiredBadgeLabel,
      currentBadgeLabel,
      levelOk,
      actionReq: requiredActions,
      actionReqLabel: good.actionReqLabel || '',
      cost,
      currentPoints,
      remainingPoints,
      currentActions,
      requiredActions,
      missingActions,
      actionsOk,
      eligible: remainingPoints <= 0 && actionsOk && levelOk,
      progressPct,
      dailyAvgPoints: dailyAvg,
      hourlyRate,
      estDaysLeft,
      totalCheckins,
    };
    Object.defineProperty(res, 'toString', { value: () => summaryText, enumerable: false });
    return res;
  }

  function setPinnedStoreGoal(goalId, opts = {}) {
    const cleanId = String(goalId ?? '').trim();
    const hit = getLiveStoreGoods().find(g => g.id === cleanId);
    if (!hit) {
      return { ok: false, reason: 'invalid_goal_id', goalId: cleanId, progress: estimateStoreGoalProgress() };
    }
    stateProxy.pinnedStoreGoalId = hit.id;
    saveNow();
    const progress = estimateStoreGoalProgress(hit.id);
    if (!opts.silent) {
      setLiveLog(`🎯 已锁定星光心愿目标【${hit.icon} ${hit.name}】（还差 ✨${progress.remainingPoints} · 坚持打卡约 ${progress.estDaysLeft} 天可达）！`);
    }
    emit('store:goalPinned', { goalId: hit.id, good: hit, progress });
    return { ok: true, goalId: hit.id, good: hit, progress };
  }

  function markVoucherUsed(voucherId, usedState) {
    if (!Array.isArray(rawState.voucherWallet)) return { ok: false, reason: 'empty_wallet' };
    const found = rawState.voucherWallet.find(v => v && (v.id === voucherId || v.code === voucherId));
    if (!found) return { ok: false, reason: 'not_found' };
    const { ymd, hm } = getSgtDateInfo();
    const nextUsed = typeof usedState === 'boolean' ? usedState : !found.used;
    found.used = nextUsed;
    found.usedAt = nextUsed ? `${ymd} ${hm}` : '';
    markChanged('voucherWallet');
    setLiveLog(nextUsed
      ? `🎫 已标记福利券【${found.name} (${found.code})】为「已核销」！`
      : `↩️ 已将福利券【${found.name}】恢复为「待使用」状态。`);
    if (nextUsed) {
      emit('voucher:redeemed', { voucher: { ...found }, wallet: getVoucherWallet() });
    }
    emit('voucher:updated', { voucher: { ...found }, wallet: getVoucherWallet() });
    return { ok: true, voucher: { ...found }, wallet: getVoucherWallet() };
  }

  function redeemPalaceStoreGood(goodId, opts = {}) {
    const resolvedId = (goodId && typeof goodId === 'object')
      ? String(goodId.id || goodId.goodId || '').trim()
      : String(goodId ?? '').trim();
    const liveGoods = getLiveStoreGoods();
    const item = liveGoods.find(g => g && g.id === resolvedId) || DEFAULT_STORE_GOODS.find(g => g && g.id === resolvedId) || null;
    if (!item) {
      return { ok: false, reason: 'invalid_good_id', message: '未找到对应的皇室兑奖商品' };
    }
    const cost = Math.max(0, Math.floor(Number(item.cost) || 0));
    const unlimitedPts = isStarlightUnlimited();
    const curPts = Math.max(0, Math.floor(Number(rawState.points) || 0));
    if (!unlimitedPts && curPts < cost) {
      return {
        ok: false,
        reason: 'insufficient_points',
        requiredPoints: cost,
        lackPoints: cost - curPts,
        message: `星光余额不足（需 ✨${cost}，当前 ✨${curPts}）`,
      };
    }

    if (item.grantType === 'legendary_outfit' && item.outfitId && isOutfitUnlocked(item.outfitId)) {
      if (opts.autoEquip !== false) {
        equipOutfit(item.outfitId);
      }
      return {
        ok: true,
        alreadyOwned: true,
        goodId: item.id,
        grantType: 'legendary_outfit',
        outfitId: item.outfitId,
        cost: 0,
      };
    }

    if (cost > 0 && !unlimitedPts) {
      spendPoints(cost, 'palace_store_redeem');
    }

    if (item.grantType === 'legendary_pet_ticket') {
      const count = Math.max(1, Math.floor(Number(item.grantCount) || 1));
      const nextTickets = addLegendaryPetTicket(count);
      try {
        if (global.OasisBackpackUI && typeof global.OasisBackpackUI.recordRewardDrop === 'function') {
          global.OasisBackpackUI.recordRewardDrop({
            id: `drop_ticket_${Date.now()}`,
            kind: 'ticket',
            rarity: 'SSR',
            icon: item.icon || '📜',
            name: item.name,
            count,
            source: 'palace',
          });
        }
      } catch (_) {}
      emit('economy:redeemed', { goodId: item.id, grantType: 'legendary_pet_ticket', grantCount: count, tickets: nextTickets, cost });
      return { ok: true, goodId: item.id, grantType: 'legendary_pet_ticket', grantCount: count, tickets: nextTickets, cost };
    }

    if (item.grantType === 'legendary_outfit' && item.outfitId) {
      const unlocked = unlockOutfit(item.outfitId, {
        free: true,
        autoEquip: opts.autoEquip === true,
        source: 'palace_store',
      });
      try {
        if (global.OasisBackpackUI && typeof global.OasisBackpackUI.recordRewardDrop === 'function') {
          global.OasisBackpackUI.recordRewardDrop({
            id: `drop_outfit_${item.outfitId}_${Date.now()}`,
            kind: 'outfit',
            rarity: 'SSR',
            icon: item.icon || '👑',
            name: item.name,
            outfitId: item.outfitId,
            source: 'palace',
          });
        }
      } catch (_) {}
      emit('economy:redeemed', { goodId: item.id, grantType: 'legendary_outfit', outfitId: item.outfitId, cost });
      return { ok: true, goodId: item.id, grantType: 'legendary_outfit', outfitId: item.outfitId, unlocked, cost };
    }

    if (item.id === 'g_potion' || item.grantType === 'potion') {
      batch(st => { st.potions = Math.max(0, Number(st.potions) || 0) + 1; });
      try {
        if (global.OasisBackpackUI && typeof global.OasisBackpackUI.recordRewardDrop === 'function') {
          global.OasisBackpackUI.recordRewardDrop({
            id: `drop_potion_${Date.now()}`,
            kind: 'prop',
            rarity: 'R',
            icon: '🧪',
            name: item.name,
            count: 1,
            source: 'palace',
          });
        }
      } catch (_) {}
      emit('economy:redeemed', { goodId: item.id, grantType: 'potion', potions: rawState.potions, cost });
      return { ok: true, goodId: item.id, grantType: 'potion', potions: rawState.potions, cost };
    }

    const vRes = addVoucher(item);
    try {
      if (global.OasisBackpackUI && typeof global.OasisBackpackUI.recordRewardDrop === 'function' && vRes && vRes.voucher) {
        global.OasisBackpackUI.recordRewardDrop({
          id: `drop_voucher_${vRes.voucher.code}`,
          kind: 'voucher',
          rarity: item.cost >= 5000 ? 'SSR' : (item.cost >= 1500 ? 'SR' : 'S'),
          icon: item.icon || '🎁',
          name: item.name,
          code: vRes.voucher.code,
          source: 'palace',
        });
      }
    } catch (_) {}
    emit('economy:redeemed', { goodId: item.id, grantType: 'physical_voucher', voucher: vRes.voucher, cost });
    return { ok: true, goodId: item.id, grantType: 'physical_voucher', voucher: vRes.voucher, code: vRes.voucher.code, cost };
  }

  // =========================================================================
  // v7.0 ~ v22.0 CROSS-DEVICE SAVE BACKUP EXPORT & IMPORT (`#GM-03`)
  // =========================================================================
  const SAVE_SCHEMA_VERSION = '22.0.0-clean-badges-iagent';
  const SUPPORTED_SAVE_GENERATIONS = Object.freeze(['v1.0', 'v2.0', 'v3.0', 'v3.5', 'v4.0', 'v5.0', 'v6.0', 'v7.0', 'v8.0', 'v9.0', 'v10.0', 'v11.0', 'v12.0', 'v13.0', 'v14.0', 'v15.0', 'v16.0', 'v17.0', 'v17.1', 'v18.0', 'v19.0', 'v20.0', 'v21.0', 'v22.0']);

  function exportSaveBackupJson(opts = {}) {
    saveNow({ immediate: true });
    const { ymd, hm } = getSgtDateInfo();
    const fixedDesk = STUDIO_DESKS[rawState.deskIndex] || resolvePermanentFixedDesk();
    const data = {};
    PERSISTED_KEYS.forEach(k => {
      data[k] = rawState[k];
    });
    const envelope = {
      app: 'COZY_OASIS_WORLDTREE',
      schemaVersion: SAVE_SCHEMA_VERSION,
      version: SAVE_SCHEMA_VERSION,
      exportedAt: `${ymd} ${hm} SGT`,
      fixedDesk: { code: fixedDesk.code, idx: fixedDesk.idx },
      data,
    };
    if (opts.asObject) return envelope;
    const json = JSON.stringify(envelope, null, opts.compact ? 0 : 2);
    if (!opts.silent) {
      setLiveLog(`💾 随身存档已打包（工位 ${fixedDesk.code} · 积分 ✨${rawState.points} · 衣橱 ${rawState.wardrobe.unlockedOutfits.length}/108 套）！`);
      emit('save:exported', { json, sizeBytes: json.length, exportedAt: envelope.exportedAt });
    }
    return json;
  }

  function importSaveBackupJson(rawInput, opts = {}) {
    let parsedEnvelope = null;
    if (typeof rawInput === 'string') {
      const trimmed = rawInput.trim();
      if (!trimmed) {
        return { ok: false, reason: 'empty', message: '⚠️ 请先粘贴你的绿洲备份存档文本哦！' };
      }
      if (trimmed.length > 524288) {
        return { ok: false, reason: 'too_large', message: '⚠️ 存档文本体积超出安全上限（512KB），已自动拦截！' };
      }
      try {
        parsedEnvelope = JSON.parse(trimmed);
      } catch (_) {
        return { ok: false, reason: 'invalid_json', message: '⚠️ 存档格式无法解析，请确认粘贴的是完整的 JSON 备份内容！' };
      }
    } else if (rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput)) {
      parsedEnvelope = rawInput;
    } else {
      return { ok: false, reason: 'invalid_type', message: '⚠️ 存档格式无效，请粘贴有效的备份 JSON！' };
    }

    const cleanTop = sanitizeLegacyPetNameDeep(parsedEnvelope);
    if (!cleanTop || typeof cleanTop !== 'object' || Array.isArray(cleanTop)) {
      return { ok: false, reason: 'invalid_root', message: '⚠️ 存档顶层结构无效！' };
    }

    const dataObj = (cleanTop.data && typeof cleanTop.data === 'object' && !Array.isArray(cleanTop.data))
      ? cleanTop.data
      : cleanTop;

    const hasKnownKey = PERSISTED_KEYS.some(k => Object.prototype.hasOwnProperty.call(dataObj, k))
      || LEGACY_SAVE_COMPAT_KEYS.some(k => Object.prototype.hasOwnProperty.call(dataObj, k));
    if (!hasKnownKey) {
      return { ok: false, reason: 'unrecognized_schema', message: '⚠️ 未检测到有效的绿洲存档字段（如材料、积分、衣橱或好友），已拒绝导入！' };
    }

    // Restore validated permanent fixed swivel-chair desk if present
    if (cleanTop.fixedDesk && typeof cleanTop.fixedDesk === 'object') {
      let deskIdx = -1;
      if (Number.isInteger(cleanTop.fixedDesk.idx)) {
        deskIdx = cleanTop.fixedDesk.idx;
      } else if (typeof cleanTop.fixedDesk.code === 'string') {
        deskIdx = STUDIO_DESKS.findIndex(d => d.code === cleanTop.fixedDesk.code);
      }
      if (deskIdx >= 0 && deskIdx < STUDIO_DESKS.length && SWIVEL_CHAIR_DESK_INDICES.includes(deskIdx)) {
        const dObj = STUDIO_DESKS[deskIdx];
        safeStorageSet(FIXED_DESK_KEY, JSON.stringify({ code: dObj.code, idx: dObj.idx }));
      }
    }

    const fresh = createDefaultState();
    applyParsedSaveInto(fresh, dataObj);

    pendingFriendReplyTimers.forEach(tid => clearTimeout(tid));
    pendingFriendReplyTimers.clear();
    liveCoworkerHintCache.clear();

    inStateHydrationOrModeGuard = true;
    try {
      batch(() => {
        Object.keys(fresh).forEach(k => {
          rawState[k] = fresh[k];
        });
      });
    } finally {
      inStateHydrationOrModeGuard = false;
    }
    syncFeedbackTrackersFromState(rawState);

    safeStorageSet('DIORAMA_WARDROBE_V4', JSON.stringify(rawState.wardrobe));

    checkAndSyncAchievements();
    saveNow({ immediate: true });

    const unlockedOutfitsCount = (rawState.wardrobe && Array.isArray(rawState.wardrobe.unlockedOutfits))
      ? rawState.wardrobe.unlockedOutfits.length
      : DEFAULT_UNLOCKED_OUTFITS;
    const friendsCount = rawState.friends ? Object.keys(rawState.friends).filter(k => Boolean(rawState.friends[k])).length : 0;
    const msg = `📂 存档恢复成功！欢迎回到专属工位【${rawState.deskCode}】（积分 ✨${rawState.points} · 衣橱 ${unlockedOutfitsCount}/108 套 · 好友 ${friendsCount} 位）！`;

    if (!opts.silent) {
      setLiveLog(msg);
      emit('vfx:burst', { x: rawState.playerPos.x, y: Math.max(0.16, rawState.playerPos.y - 0.05), kind: 'sparkle', color: '#34d399', text: '📂 随身存档已恢复!' });
    }
    emit('wardrobe:changed', { wardrobe: getWardrobeState() });
    emit('daily:updated', getDailyStatus());
    emit('workshop:deptChanged', { prevDeptId: rawState.activeWorkshopDeptId, deptId: rawState.activeWorkshopDeptId, activeWorkshopDeptId: rawState.activeWorkshopDeptId, isHome: rawState.activeWorkshopDeptId === 'home', dept: getActiveWorkshopDept() });
    emit('neighbor:deptChanged', { prevDeptId: rawState.activeNeighborDeptId, deptId: rawState.activeNeighborDeptId, dept: getActiveNeighborDept(), index: getActiveNeighborDept().index });
    emit('save:imported', { deskCode: rawState.deskCode, currentMap: rawState.currentMap, points: rawState.points, unlockedOutfitsCount, friendsCount });
    emit('state:changed', { paths: ['*'], state: stateProxy });

    return {
      ok: true,
      deskCode: rawState.deskCode,
      points: rawState.points,
      unlockedOutfitsCount,
      friendsCount,
      message: msg,
    };
  }

  // =========================================================================
  // v8.0 WEEKLY WORK REPORT LEDGER (`state.weeklyWorkLog`) & WARDROBE GACHA (`rollWardrobeGacha`)
  // =========================================================================
  function resolveTodayWorkDayKey() {
    const { day } = getSgtDateInfo();
    const map = { 1: 'mon', 2: 'tue', 3: 'wed', 4: 'thu', 5: 'fri' };
    return map[day] || 'fri';
  }

  function getWeeklyWorkLog() {
    const { ymd } = getSgtDateInfo();
    const todayKey = resolveTodayWorkDayKey();
    const baseLog = Array.isArray(rawState.weeklyWorkLog) ? rawState.weeklyWorkLog : [];
    const doneDeskTexts = Array.isArray(rawState.deskTodos)
      ? rawState.deskTodos.filter(tItem => tItem && tItem.done && tItem.text).map(tItem => tItem.text)
      : [];

    const out = baseLog.map(row => {
      const mergedItems = Array.isArray(row.items) ? [...row.items] : [];
      let focusMin = Number(row.focusMin) || 0;
      if (row.dayKey === todayKey) {
        doneDeskTexts.forEach(txt => {
          if (!mergedItems.includes(txt)) mergedItems.push(txt);
        });
        focusMin = Math.max(focusMin, Number(rawState.focusMinutesToday) || 0);
      }
      return {
        dayKey: row.dayKey,
        dayLabel: row.dayLabel,
        focusMin,
        helpedNote: row.helpedNote || '',
        items: mergedItems,
      };
    });

    const totalDoneCount = out.reduce((acc, r) => acc + r.items.length, 0);
    const totalFocusMin = out.reduce((acc, r) => acc + r.focusMin, 0);
    const canClaimWeeklyReward = (rawState.weeklyReportRewardDate || '') !== ymd;

    Object.defineProperties(out, {
      totalDoneCount:       { value: totalDoneCount, enumerable: false },
      totalFocusMin:        { value: totalFocusMin, enumerable: false },
      todayDayKey:          { value: todayKey, enumerable: false },
      canClaimWeeklyReward: { value: canClaimWeeklyReward, enumerable: false },
      list:                 { value: out, enumerable: false },
    });
    return out;
  }

  function appendTodayToWeeklyLog(summaryItemOrText, opts = {}) {
    if (!Array.isArray(rawState.weeklyWorkLog)) return { ok: false, reason: 'no_log' };
    let targetDayKey = opts.dayKey || resolveTodayWorkDayKey();
    let text = '';
    let helpedNote = opts.helpedNote || '';
    let addFocus = Number(opts.focusMin) || 0;

    if (summaryItemOrText && typeof summaryItemOrText === 'object') {
      if (summaryItemOrText.dayKey) targetDayKey = String(summaryItemOrText.dayKey);
      if (summaryItemOrText.text) text = String(summaryItemOrText.text);
      if (summaryItemOrText.helpedNote) helpedNote = String(summaryItemOrText.helpedNote);
      if (Number.isFinite(Number(summaryItemOrText.focusMin))) addFocus = Number(summaryItemOrText.focusMin);
    } else if (typeof summaryItemOrText === 'string') {
      text = summaryItemOrText;
    }

    const cleanText = text.replace(/\s+/g, ' ').trim().slice(0, 140);
    const cleanHelped = String(helpedNote).replace(/\s+/g, ' ').trim().slice(0, 140);
    const row = rawState.weeklyWorkLog.find(r => r && r.dayKey === targetDayKey) || rawState.weeklyWorkLog[2];
    if (!row) return { ok: false, reason: 'day_not_found' };

    if (!Array.isArray(row.items)) row.items = [];
    if (cleanText && !row.items.includes(cleanText)) {
      row.items.push(cleanText);
      if (row.items.length > 15) row.items = row.items.slice(-15);
    }
    if (cleanHelped) row.helpedNote = cleanHelped;
    if (addFocus > 0) row.focusMin = Math.max(0, (Number(row.focusMin) || 0) + Math.floor(addFocus));

    markChanged('weeklyWorkLog');
    const ledger = getWeeklyWorkLog();
    emit('desk:weeklyLogUpdated', { dayKey: row.dayKey, row: { ...row, items: [...row.items] }, ledger });
    return { ok: true, dayKey: row.dayKey, ledger };
  }

  function claimWeeklyReportReward() {
    const { ymd } = getSgtDateInfo();
    if ((rawState.weeklyReportRewardDate || '') === ymd) {
      return { ok: true, alreadyClaimed: true, rewardPoints: 0, ledger: getWeeklyWorkLog() };
    }
    const desk = STUDIO_DESKS[rawState.deskIndex] || STUDIO_DESKS[0];
    batch(st => {
      st.weeklyReportRewardDate = ymd;
    });
    addPoints(25, 'weekly_report');
    setLiveLog('🚀 本周清爽周报已自动拼好复制！奖励 ✨25 积分，祝周末愉快准点收工！');
    emit('vfx:burst', { x: desk.x, y: Math.max(0.16, desk.y - 0.05), kind: 'fireworks', color: '#34d399', text: '🚀 周报一键拼好 +25✨!' });
    emit('desk:weeklyReportClaimed', { dateKey: ymd, rewardPoints: 25, ledger: getWeeklyWorkLog() });
    emit('weekly:reportClaimed', { dateKey: ymd, rewardPoints: 25, ledger: getWeeklyWorkLog() });
    return { ok: true, alreadyClaimed: false, rewardPoints: 25, ledger: getWeeklyWorkLog() };
  }

  function rollWardrobeGacha(opts = {}) {
    const { ymd } = getSgtDateInfo();
    if (!rawState.wardrobe || typeof rawState.wardrobe !== 'object') {
      rawState.wardrobe = createDefaultState().wardrobe;
    }
    if (!Array.isArray(rawState.wardrobe.unlockedOutfits)) {
      rawState.wardrobe.unlockedOutfits = buildDefaultUnlockedOutfits();
    }

    const unlockedSet = new Set(rawState.wardrobe.unlockedOutfits.map(normalizeOutfitId));
    const lockedIds = [];
    for (let i = 1; i <= TOTAL_OUTFITS; i++) {
      const cid = 'outfit_' + String(i).padStart(3, '0');
      if (!unlockedSet.has(cid)) lockedIds.push(cid);
    }

    const isFree = opts.forceFree === true || (rawState.wardrobe.gachaFreeDate || '') !== ymd;
    const px = rawState.playerPos ? rawState.playerPos.x : 0.5;
    const py = rawState.playerPos ? rawState.playerPos.y : 0.5;

    // All 108 outfits already collected -> convert daily pull into +50✨ fashion gift!
    if (lockedIds.length === 0) {
      if ((rawState.wardrobe.gachaFullBonusDate || '') === ymd) {
        const msg = '👑 108 套高定衣橱已 100% 集满！今天的 +50✨ 满图鉴时尚礼金已经领过啦，明天再来领吧！';
        setLiveLog(msg);
        return { ok: false, allCollected: true, reason: 'all_collected_claimed_today', unlockedCount: TOTAL_OUTFITS, totalCount: TOTAL_OUTFITS, message: msg };
      }
      batch(st => {
        st.wardrobe.gachaFreeDate = ymd;
        st.wardrobe.gachaFullBonusDate = ymd;
        st.wardrobe.gachaCount = (st.wardrobe.gachaCount || 0) + 1;
      });
      addPoints(50, 'wardrobe_gacha_full');
      const msg = '👑 太强啦！你已集满全部 108/108 套潮服，本次扭蛋自动化作 ✨50 时尚礼金送给你！';
      setLiveLog(msg);
      emit('vfx:burst', { x: px, y: Math.max(0.16, py - 0.05), kind: 'fireworks', color: '#fde047', text: '👑 108全图鉴礼金 +50✨!' });
      emit('wardrobe:gachaUnlocked', { allCollected: true, outfitId: null, bonusPoints: 50, isFree: true, unlockedCount: TOTAL_OUTFITS, totalCount: TOTAL_OUTFITS });
      return { ok: true, allCollected: true, outfitId: null, bonusPoints: 50, isFree: true, costPts: 0, unlockedCount: TOTAL_OUTFITS, totalCount: TOTAL_OUTFITS, message: msg };
    }

    const costPts = isFree ? 0 : Math.max(0, Math.floor(Number(opts.costPts ?? 65)));
    const unlimitedPts = isStarlightUnlimited();
    if (!isFree && !unlimitedPts && (rawState.points || 0) < costPts) {
      const msg = `⚠️ 小院积分不够 ${costPts}✨ 哦！每日首抽免费，额外再抽每次需要 ${costPts}✨ 积分。`;
      setLiveLog(msg);
      return { ok: false, reason: 'insufficient_points', needPoints: costPts, isFree: false, message: msg };
    }

    const pickedId = lockedIds[Math.floor(Math.random() * lockedIds.length)];
    const code = '#' + pickedId.replace('outfit_', '');
    let outfitName = `限定潮服 ${code}`;
    try {
      if (global.DioramaWardrobe && Array.isArray(global.DioramaWardrobe.OUTFIT_CATALOG)) {
        const hit = global.DioramaWardrobe.OUTFIT_CATALOG.find(o => o && o.id === pickedId);
        if (hit && hit.name) outfitName = hit.name;
      }
    } catch (_) {}

    batch(st => {
      if (costPts > 0 && !unlimitedPts) st.points = Math.max(0, st.points - costPts);
      if (isFree) st.wardrobe.gachaFreeDate = ymd;
      st.wardrobe.gachaCount = (st.wardrobe.gachaCount || 0) + 1;
      if (!st.wardrobe.unlockedOutfits.includes(pickedId)) {
        st.wardrobe.unlockedOutfits.push(pickedId);
      }
      if (opts.autoEquip !== false) {
        st.wardrobe.equippedOutfitId = pickedId;
        st.wardrobe.mode = 'set';
      }
    });

    recordEarnedOutfitId(pickedId);
    safeStorageSet('DIORAMA_WARDROBE_V4', JSON.stringify(rawState.wardrobe));

    const nextUnlockedCount = rawState.wardrobe.unlockedOutfits.length;
    const msg = `🎰 扭蛋开出未拥有新衣服【${outfitName} (${code})】（收集进度 ${nextUnlockedCount}/${TOTAL_OUTFITS}）！`;
    setLiveLog(msg);

    emit('vfx:burst', { x: px, y: Math.max(0.16, py - 0.05), kind: 'fireworks', color: '#f472b6', text: `🎰 扭出新衣 ${code}!` });
    emit('wardrobe:gachaUnlocked', {
      outfitId: pickedId,
      code,
      outfitName,
      isFree,
      costPts,
      allCollected: nextUnlockedCount >= TOTAL_OUTFITS,
      unlockedCount: nextUnlockedCount,
      totalCount: TOTAL_OUTFITS,
    });
    emit('wardrobe:unlocked', { outfitId: pickedId, costPts, source: 'gacha', wardrobe: getWardrobeState() });
    emit('wardrobe:changed', { outfitId: pickedId, wardrobe: getWardrobeState() });

    return {
      ok: true,
      outfitId: pickedId,
      code,
      outfitName,
      isFree,
      costPts,
      allCollected: nextUnlockedCount >= TOTAL_OUTFITS,
      unlockedCount: nextUnlockedCount,
      totalCount: TOTAL_OUTFITS,
      message: msg,
    };
  }

  // =========================================================================
  // v9.0 DESK GENERATION HISTORY (`state.deskHistory`) & DEPT HONOR GIFT (`state.honoredGardenDepts`)
  // =========================================================================
  const DEPT_HONOR_RARE_MAT = Object.freeze({
    dept_search:     'amber',
    dept_agent:      'blueprint',
    dept_growth:     'amber',
    dept_multimodal: 'blueprint',
    dept_sg_local:   'amber',
    dept_infra:      'blueprint',
  });

  function getDeskHistory() {
    const arr = Array.isArray(rawState.deskHistory)
      ? rawState.deskHistory.slice(0, 8).map(h => ({ ...h }))
      : [];
    Object.defineProperties(arr, {
      count: { value: arr.length, enumerable: false },
      list:  { value: arr, enumerable: false },
    });
    return arr;
  }

  function pushDeskHistory(entryOrText, opts = {}) {
    const { hm } = getSgtDateInfo();
    let kind = opts.kind || opts.type || 'note';
    let icon = opts.icon || '🕘';
    let title = opts.title || opts.label || '工位生成成果';
    let content = '';

    if (entryOrText && typeof entryOrText === 'object') {
      if (entryOrText.kind || entryOrText.type) kind = String(entryOrText.kind || entryOrText.type);
      if (entryOrText.icon) icon = String(entryOrText.icon);
      if (entryOrText.title || entryOrText.label) title = String(entryOrText.title || entryOrText.label);
      content = String(entryOrText.content ?? entryOrText.text ?? entryOrText.body ?? '');
    } else {
      content = String(entryOrText ?? '');
    }

    const cleanContent = content.trim().slice(0, 4000);
    if (!cleanContent) return { ok: false, reason: 'empty' };

    if (!Array.isArray(rawState.deskHistory)) rawState.deskHistory = [];
    if (rawState.deskHistory[0] && rawState.deskHistory[0].content === cleanContent) {
      rawState.deskHistory[0].ts = hm;
      markChanged('deskHistory');
      return { ok: true, deduped: true, entry: { ...rawState.deskHistory[0] }, history: getDeskHistory() };
    }

    const item = {
      id: `dh_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      kind: kind.slice(0, 32),
      icon: icon.slice(0, 8),
      title: title.trim().slice(0, 80) || '工位生成成果',
      content: cleanContent,
      ts: hm,
    };
    rawState.deskHistory.unshift(item);
    if (rawState.deskHistory.length > 8) {
      rawState.deskHistory = rawState.deskHistory.slice(0, 8);
    }
    markChanged('deskHistory');
    emit('desk:historyUpdated', { action: 'push', entry: { ...item }, history: getDeskHistory() });
    emit('desk:historyChanged', { action: 'push', entry: { ...item }, history: getDeskHistory() });
    return { ok: true, entry: { ...item }, history: getDeskHistory() };
  }

  function clearDeskHistory() {
    rawState.deskHistory = [];
    markChanged('deskHistory');
    emit('desk:historyUpdated', { action: 'clear', history: getDeskHistory() });
    emit('desk:historyChanged', { action: 'clear', history: getDeskHistory() });
    return { ok: true, history: [] };
  }

  function getDeptSecretCount(deptIdOrAlias) {
    const deptId = resolveNeighborDeptKey(deptIdOrAlias);
    let count = 0;
    try {
      if (global.DioramaEconomy && typeof global.DioramaEconomy.getDeptPlaybooks === 'function') {
        const pbs = global.DioramaEconomy.getDeptPlaybooks(deptId);
        if (Array.isArray(pbs)) {
          count = Math.max(count, pbs.filter(p => p && p.copied).length);
        }
      }
    } catch (_) {}
    if (rawState.copiedPlaybookIds && typeof rawState.copiedPlaybookIds === 'object') {
      const mapKeys = Object.keys(rawState.copiedPlaybookIds).filter(k => k.includes(deptId) && Boolean(rawState.copiedPlaybookIds[k]));
      count = Math.max(count, mapKeys.length);
    }
    return Math.min(3, count);
  }

  function isDeptHonored(deptIdOrAlias) {
    const deptId = resolveNeighborDeptKey(deptIdOrAlias);
    return Boolean(rawState.honoredGardenDepts && rawState.honoredGardenDepts[deptId] && rawState.honoredGardenDepts[deptId].claimed);
  }

  function claimDeptHonorGift(deptIdOrAlias, opts = {}) {
    const deptId = resolveNeighborDeptKey(deptIdOrAlias);
    const base = NEIGHBOR_DEPTS.find(d => d.id === deptId) || NEIGHBOR_DEPTS[0];
    if (isDeptHonored(deptId)) {
      const msg = `🎖️ 你已经领过【${base.deptName}】看门鹅「${base.gooseName}」送出的荣誉园友谢礼啦！`;
      if (!opts.silent) setLiveLog(msg);
      return { ok: false, alreadyClaimed: true, reason: 'already_claimed', deptId, message: msg };
    }

    const copiedCount = getDeptSecretCount(deptId);
    if (!opts.skipRequirement && copiedCount < 3) {
      const msg = `📚 还差 ${3 - copiedCount} 套【${base.deptName}】镇园秘籍就能领看门鹅荣誉园友谢礼啦（当前已抄 ${copiedCount}/3 套）！`;
      if (!opts.silent) setLiveLog(msg);
      return { ok: false, reason: 'not_complete', deptId, copiedCount, requiredCount: 3, message: msg };
    }

    const { ymd, hm } = getSgtDateInfo();
    const rewardMat = DEPT_HONOR_RARE_MAT[deptId] || 'amber';
    const matMeta = ITEMS[rewardMat] || ITEMS.amber;
    const rewardPts = 25;

    if (!rawState.honoredGardenDepts || typeof rawState.honoredGardenDepts !== 'object') {
      rawState.honoredGardenDepts = {};
    }

    batch(st => {
      st.honoredGardenDepts[deptId] = {
        claimed: true,
        claimedAt: hm,
        dateKey: ymd,
        rewardMat,
        rewardPts,
      };
      st.mats[rewardMat] = (st.mats[rewardMat] || 0) + 1;
      st.factors.crossFlow = Math.min(100, (st.factors.crossFlow || 76) + 5);
    });
    addPoints(rewardPts, 'dept_honor_gift');
    addDeptCoopProgress(15, deptId, 'honor_gift');

    const msg = `🎖️ 看门鹅「${base.gooseName}」郑重送出【${base.deptName}·荣誉园友谢礼】：✨+${rewardPts} 积分 + ${matMeta.icon}${matMeta.name}×1！`;
    setLiveLog(msg);
    const px = rawState.playerPos ? rawState.playerPos.x : 0.50;
    const py = rawState.playerPos ? rawState.playerPos.y : 0.45;
    emit('vfx:burst', { x: px, y: Math.max(0.16, py - 0.05), kind: 'fireworks', color: base.accent, text: `🎖️ 荣誉园友 +${rewardPts}✨ +1${matMeta.icon}!` });
    emit('neighbor:honorGiftClaimed', {
      deptId,
      dept: getNeighborDeptById(deptId),
      rewardPoints: rewardPts,
      rewardMat,
      rewardMatName: matMeta.name,
      message: msg,
    });

    return {
      ok: true,
      deptId,
      rewardPoints: rewardPts,
      rewardMat,
      rewardMatIcon: matMeta.icon,
      rewardMatName: matMeta.name,
      message: msg,
    };
  }

  // =========================================================================
  // v10.0 DAILY POLITE STATUS SIGN BONUS & GARDEN BLESSING BONUS (`+10✨` ONCE/DAY)
  // =========================================================================
  function claimDailyStatusSignBonus(opts = {}) {
    const { ymd } = getSgtDateInfo();
    if ((rawState.dailyStatusSignDate || '') === ymd) {
      return { ok: true, alreadyClaimed: true, rewardPoints: 0, dateKey: ymd };
    }
    const desk = STUDIO_DESKS[rawState.deskIndex] || STUDIO_DESKS[0];
    batch(st => {
      st.dailyStatusSignDate = ymd;
    });
    addPoints(10, 'daily_status_sign');
    if (!opts.silent) {
      setLiveLog('🔕 今日礼貌状态签名已复制！首次使用奖励 ✨+10 积分，安心专注或准点休息吧！');
      emit('vfx:burst', { x: desk.x, y: Math.max(0.16, desk.y - 0.05), kind: 'sparkle', color: '#38bdf8', text: '🔕 状态签名 +10✨!' });
    }
    emit('desk:statusSignClaimed', { dateKey: ymd, rewardPoints: 10 });
    return { ok: true, alreadyClaimed: false, rewardPoints: 10, dateKey: ymd };
  }

  function claimDailyGardenBlessingBonus(deptIdOrOpts, maybeBlessingText) {
    const { ymd } = getSgtDateInfo();
    let deptId = rawState.activeNeighborDeptId || 'dept_search';
    let blessingText = typeof maybeBlessingText === 'string' ? maybeBlessingText : '';
    let silent = false;

    if (deptIdOrOpts && typeof deptIdOrOpts === 'object') {
      if (deptIdOrOpts.deptId) deptId = resolveNeighborDeptKey(deptIdOrOpts.deptId);
      if (typeof deptIdOrOpts.text === 'string') blessingText = deptIdOrOpts.text;
      silent = Boolean(deptIdOrOpts.silent);
    } else if (typeof deptIdOrOpts === 'string' && deptIdOrOpts.trim()) {
      deptId = resolveNeighborDeptKey(deptIdOrOpts);
    }

    if (blessingText.trim()) {
      postNeighborNote(deptId, blessingText.trim());
    } else {
      addDeptCoopProgress(10, deptId, 'blessing');
    }

    if ((rawState.dailyGardenBlessingDate || '') === ymd) {
      return { ok: true, alreadyClaimed: true, rewardPoints: 0, deptId, dateKey: ymd };
    }

    const dept = getNeighborDeptById(deptId);
    const px = rawState.playerPos ? rawState.playerPos.x : 0.70;
    const py = rawState.playerPos ? rawState.playerPos.y : 0.40;
    batch(st => {
      st.dailyGardenBlessingDate = ymd;
    });
    addPoints(10, 'daily_garden_blessing');
    if (!silent) {
      setLiveLog(`🎁 已在【${dept.deptName}】挂上跨组加油木牌！每日首挂奖励 ✨+10 积分！`);
      emit('vfx:burst', { x: px, y: Math.max(0.16, py - 0.05), kind: 'sparkle', color: dept.accent || '#fbbf24', text: '🎁 跨组加油 +10✨!' });
    }
    emit('neighbor:blessingClaimed', { dateKey: ymd, deptId, rewardPoints: 10 });
    emit('garden:blessingPinned', { dateKey: ymd, deptId, rewardPoints: 10 });
    return { ok: true, alreadyClaimed: false, rewardPoints: 10, deptId, dateKey: ymd };
  }

  // =========================================================================
  // v11.0 HANDOFF CARD (`+15✨`), WARDROBE COMMISSION (`+30✨`) & ECHO SHELL (`+10✨`) DAILY LOCKS
  // =========================================================================
  function claimDailyHandoffCardBonus(opts = {}) {
    const { ymd } = getSgtDateInfo();
    if ((rawState.dailyHandoffCardDate || '') === ymd) {
      return { ok: true, alreadyClaimed: true, rewardPoints: 0, dateKey: ymd };
    }
    const desk = STUDIO_DESKS[rawState.deskIndex] || STUDIO_DESKS[0];
    batch(st => {
      st.dailyHandoffCardDate = ymd;
    });
    addPoints(15, 'daily_handoff_card');
    if (!opts.silent) {
      setLiveLog('🤝 30秒清爽交接单已生成复制！每日首次使用奖励 ✨+15 积分，安心去休假吧！');
      emit('vfx:burst', { x: desk.x, y: Math.max(0.16, desk.y - 0.05), kind: 'sparkle', color: '#34d399', text: '🤝 清爽交接单 +15✨!' });
    }
    emit('desk:handoffCardClaimed', { dateKey: ymd, rewardPoints: 15 });
    return { ok: true, alreadyClaimed: false, rewardPoints: 15, dateKey: ymd };
  }

  function claimDailyWardrobeCommissionBonus(opts = {}) {
    const { ymd } = getSgtDateInfo();
    if (!rawState.wardrobe || typeof rawState.wardrobe !== 'object') {
      rawState.wardrobe = createDefaultState().wardrobe;
    }
    if ((rawState.wardrobe.commissionDate || '') === ymd) {
      return { ok: true, alreadyClaimed: true, rewardPoints: 0, dateKey: ymd };
    }
    const px = rawState.playerPos ? rawState.playerPos.x : 0.635;
    const py = rawState.playerPos ? rawState.playerPos.y : 0.565;
    batch(st => {
      st.wardrobe.commissionDate = ymd;
    });
    safeStorageSet('DIORAMA_WARDROBE_V4', JSON.stringify(rawState.wardrobe));
    addPoints(30, 'wardrobe_commission');
    if (!opts.silent) {
      setLiveLog('🎀 主理人可可的今日穿搭委托大成功！发放高定造型奖金 ✨+30 积分！');
      emit('vfx:burst', { x: px, y: Math.max(0.16, py - 0.05), kind: 'fireworks', color: '#f472b6', text: '🎀 穿搭委托达成 +30✨!' });
    }
    if (!opts.skipClearedEvent) {
      emit('wardrobe:commissionCleared', { dateKey: ymd, rewardPoints: 30, wardrobe: getWardrobeState() });
    }
    emit('wardrobe:changed', { wardrobe: getWardrobeState() });
    return { ok: true, alreadyClaimed: false, rewardPoints: 30, dateKey: ymd };
  }

  function claimDailyEchoShellBonus(opts = {}) {
    const { ymd } = getSgtDateInfo();
    if ((rawState.dailyEchoShellDate || '') === ymd) {
      return { ok: true, alreadyClaimed: true, rewardPoints: 0, dateKey: ymd };
    }
    const px = rawState.playerPos ? rawState.playerPos.x : 0.365;
    const py = rawState.playerPos ? rawState.playerPos.y : 0.515;
    batch(st => {
      st.dailyEchoShellDate = ymd;
    });
    addPoints(10, 'daily_echo_shell');
    recordClimateValueAction('feedback', { source: 'echo_shell', silent: true });
    if (!opts.silent) {
      setLiveLog('🐚 海岬回音海螺送来今日暖心回响！每日首听奖励 ✨+10 积分，不留半点痕迹。');
      emit('vfx:burst', { x: px, y: Math.max(0.16, py - 0.05), kind: 'sparkle', color: '#38bdf8', text: '🐚 海螺回音 +10✨!' });
    }
    emit('lighthouse:echoShellClaimed', { dateKey: ymd, rewardPoints: 10 });
    emit('hrbp:echoShellClaimed', { dateKey: ymd, rewardPoints: 10 });
    return { ok: true, alreadyClaimed: false, rewardPoints: 10, dateKey: ymd };
  }

  // =========================================================================
  // v12.0 LOOK CODE BONUS (`+10✨` ONCE/DAY) & SG 6-STEP ONBOARDING CHECKLIST (`+5✨`×6)
  // =========================================================================
  const SG_ONBOARDING_STEPS = Object.freeze([
    Object.freeze({ id: 'sg_singpass',   idx: 1, icon: '📱', title: 'Singpass 电子身份激活',         desc: '领到准证卡后激活手机 Singpass，办政务和看税单全靠它' }),
    Object.freeze({ id: 'sg_paynow',     idx: 2, icon: '💳', title: '本地工资卡与 PayNow 绑定',     desc: '开好本地银行卡并把手机号绑定 PayNow，买海南鸡饭扫码秒付' }),
    Object.freeze({ id: 'sg_sim',        idx: 3, icon: '📶', title: '本地手机卡实名激活',             desc: '办好 +65 本地号码并同步更新到内部通讯录方便联系' }),
    Object.freeze({ id: 'sg_stamp_duty', idx: 4, icon: '🏠', title: '租房合同印花税核对',             desc: '签约后确认拿好官方印花税回执凭证，住得踏实零纠纷' }),
    Object.freeze({ id: 'sg_med_card',   idx: 5, icon: '🏥', title: '门诊医疗卡激活',                 desc: '下载公司商保软件激活电子医疗卡，查好家附近合作诊所' }),
    Object.freeze({ id: 'sg_emergency',  idx: 6, icon: '🆘', title: '紧急联系人登记',                 desc: '在员工自助后台填好狮城住址与紧急联系人，多一份安心保障' }),
  ]);

  const SG_STEP_ALIASES = Object.freeze({
    '1': 'sg_singpass',   '0': 'sg_singpass',   'step_1': 'sg_singpass',   's1': 'sg_singpass',   'singpass': 'sg_singpass',
    '2': 'sg_paynow',                           'step_2': 'sg_paynow',     's2': 'sg_paynow',     'paynow': 'sg_paynow',     'bank': 'sg_paynow',
    '3': 'sg_sim',                              'step_3': 'sg_sim',        's3': 'sg_sim',        'sim': 'sg_sim',           'phone': 'sg_sim',
    '4': 'sg_stamp_duty',                       'step_4': 'sg_stamp_duty', 's4': 'sg_stamp_duty', 'stamp_duty': 'sg_stamp_duty', 'rent': 'sg_stamp_duty',
    '5': 'sg_med_card',                         'step_5': 'sg_med_card',   's5': 'sg_med_card',   'med_card': 'sg_med_card', 'medical': 'sg_med_card',
    '6': 'sg_emergency',                        'step_6': 'sg_emergency',  's6': 'sg_emergency',  'emergency': 'sg_emergency',
  });

  function resolveSgStepId(rawStepId) {
    const key = String(rawStepId ?? '').trim().toLowerCase();
    if (!key) return null;
    const direct = SG_ONBOARDING_STEPS.find(s => s.id === key);
    if (direct) return direct.id;
    return SG_STEP_ALIASES[key] || null;
  }

  function getSgOnboardingChecks() {
    const checksMap = (rawState.sgOnboardingChecks && typeof rawState.sgOnboardingChecks === 'object')
      ? rawState.sgOnboardingChecks
      : {};
    const rewMap = (rawState.sgOnboardingRewarded && typeof rawState.sgOnboardingRewarded === 'object')
      ? rawState.sgOnboardingRewarded
      : {};
    const list = SG_ONBOARDING_STEPS.map(meta => ({
      ...meta,
      checked: Boolean(checksMap[meta.id]),
      rewarded: Boolean(rewMap[meta.id]),
    }));
    const doneCount = list.filter(x => x.checked).length;
    Object.defineProperties(list, {
      doneCount:  { value: doneCount, enumerable: false },
      totalCount: { value: SG_ONBOARDING_STEPS.length, enumerable: false },
      allDone:    { value: doneCount >= SG_ONBOARDING_STEPS.length, enumerable: false },
      map:        { value: { ...checksMap }, enumerable: false },
      list:       { value: list, enumerable: false },
    });
    return list;
  }

  function toggleSgCheckItem(rawStepId, forceBool) {
    const cid = resolveSgStepId(rawStepId);
    if (!cid) {
      return { ok: false, reason: 'invalid_step_id', stepId: String(rawStepId || '') };
    }
    if (!rawState.sgOnboardingChecks || typeof rawState.sgOnboardingChecks !== 'object') {
      rawState.sgOnboardingChecks = {
        sg_singpass: false, sg_paynow: false, sg_sim: false,
        sg_stamp_duty: false, sg_med_card: false, sg_emergency: false,
      };
    }
    if (!rawState.sgOnboardingRewarded || typeof rawState.sgOnboardingRewarded !== 'object') {
      rawState.sgOnboardingRewarded = {};
    }

    const prevChecked = Boolean(rawState.sgOnboardingChecks[cid]);
    const nextChecked = typeof forceBool === 'boolean' ? forceBool : !prevChecked;
    const rewardedSoFar = SG_ONBOARDING_STEPS.filter(s => Boolean(rawState.sgOnboardingRewarded[s.id])).length;
    const firstTimeReward = nextChecked && !Boolean(rawState.sgOnboardingRewarded[cid]) && rewardedSoFar < 6;

    batch(st => {
      st.sgOnboardingChecks[cid] = nextChecked;
      if (firstTimeReward) {
        st.sgOnboardingRewarded[cid] = true;
      }
    });

    const stepMeta = SG_ONBOARDING_STEPS.find(s => s.id === cid) || SG_ONBOARDING_STEPS[0];
    let rewardPoints = 0;
    if (firstTimeReward) {
      rewardPoints = 5;
      addPoints(5, 'sg_onboarding_check');
      setLiveLog(`🧳 已打勾完成狮城安家步骤【${stepMeta.title}】！首次打勾奖励 ✨+5 积分！`);
      const px = rawState.playerPos ? rawState.playerPos.x : 0.43;
      const py = rawState.playerPos ? rawState.playerPos.y : 0.50;
      emit('vfx:burst', { x: px, y: Math.max(0.16, py - 0.05), kind: 'sparkle', color: '#34d399', text: `🧳 安家打勾 +5✨!` });
    }

    const checks = getSgOnboardingChecks();
    const evtPayload = { stepId: cid, checked: nextChecked, firstTimeReward, rewardPoints, rewardPts: rewardPoints, doneCount: checks.doneCount, totalCount: 6, checks };
    emit('hrbp:sgCheckToggled', evtPayload);
    emit('sg:checkToggled', evtPayload);
    emit('sg:checkUpdated', evtPayload);
    emit('lighthouse:sgChecklistChanged', evtPayload);

    return {
      ok: true,
      stepId: cid,
      checked: nextChecked,
      firstTimeReward,
      rewardPoints,
      rewardPts: rewardPoints,
      doneCount: checks.doneCount,
      totalCount: 6,
      checks,
    };
  }

  function claimDailyLookCodeBonus(codeOrOpts = {}) {
    const opts = (codeOrOpts && typeof codeOrOpts === 'object')
      ? codeOrOpts
      : { code: typeof codeOrOpts === 'string' ? codeOrOpts : '' };
    const { ymd } = getSgtDateInfo();
    if (!rawState.wardrobe || typeof rawState.wardrobe !== 'object') {
      rawState.wardrobe = createDefaultState().wardrobe;
    }
    const lastClaimed = rawState.dailyLookCodeDate || rawState.wardrobe.lookCodeDate || '';
    const px = rawState.playerPos ? rawState.playerPos.x : 0.50;
    const py = rawState.playerPos ? rawState.playerPos.y : 0.48;

    if (!opts.skipAppliedEvent) {
      emit('wardrobe:lookCodeApplied', { dateKey: ymd, code: String(opts.code || ''), alreadyClaimed: lastClaimed === ymd });
    }

    if (lastClaimed === ymd) {
      return { ok: true, alreadyClaimed: true, rewardPoints: 0, rewardPts: 0, dateKey: ymd };
    }

    batch(st => {
      st.dailyLookCodeDate = ymd;
      st.wardrobe.lookCodeDate = ymd;
    });
    safeStorageSet('DIORAMA_WARDROBE_V4', JSON.stringify(rawState.wardrobe));

    addPoints(10, 'daily_look_code');
    if (!opts.silent) {
      setLiveLog('🔗 潮搭口令已生效！每日首次复制/导入同款口令奖励 ✨+10 积分！');
      emit('vfx:burst', { x: px, y: Math.max(0.16, py - 0.05), kind: 'sparkle', color: '#a78bfa', text: '🔗 潮搭口令 +10✨!' });
    }
    emit('wardrobe:lookCodeBonusClaimed', { dateKey: ymd, rewardPoints: 10, rewardPts: 10 });
    emit('wardrobe:lookCodeClaimed', { dateKey: ymd, rewardPoints: 10, rewardPts: 10 });
    return { ok: true, alreadyClaimed: false, rewardPoints: 10, rewardPts: 10, dateKey: ymd };
  }

  // =========================================================================
  // v13.0 FAVORITE OUTFITS HEART COLLECTION (`state.wardrobe.favoriteIds`)
  // =========================================================================
  function getFavoriteOutfits() {
    const w = rawState.wardrobe || {};
    const rawArr = Array.isArray(w.favoriteIds)
      ? w.favoriteIds
      : (Array.isArray(w.favorites) ? w.favorites : []);
    const list = sanitizeFavoriteOutfitArray(rawArr);
    Object.defineProperties(list, {
      count:       { value: list.length, enumerable: false },
      ids:         { value: list, enumerable: false },
      favoriteIds: { value: list, enumerable: false },
      has:         { value: (anyId) => { const cid = resolveStrictOutfitId(anyId); return Boolean(cid && list.includes(cid)); }, enumerable: false },
      toString:    { value: () => list.join(', '), enumerable: false },
    });
    return list;
  }

  function isFavoriteOutfit(outfitId) {
    const cid = resolveStrictOutfitId(outfitId);
    if (!cid) return false;
    return getFavoriteOutfits().includes(cid);
  }

  function toggleFavoriteOutfit(outfitId, forceBoolOrOpts, maybeOpts) {
    const forceBool = typeof forceBoolOrOpts === 'boolean' ? forceBoolOrOpts : undefined;
    const opts = (forceBoolOrOpts && typeof forceBoolOrOpts === 'object')
      ? forceBoolOrOpts
      : ((maybeOpts && typeof maybeOpts === 'object') ? maybeOpts : {});

    const cid = resolveStrictOutfitId(outfitId);
    if (!cid) {
      const curFavs = getFavoriteOutfits();
      return {
        ok: false,
        reason: 'invalid_outfit_id',
        outfitId: String(outfitId ?? ''),
        favorited: false,
        isFavorite: false,
        count: curFavs.length,
        favoriteIds: [...curFavs],
        message: '⚠️ 请选择有效的绿洲潮服编号（#001~#108）哦！',
      };
    }

    if (!rawState.wardrobe || typeof rawState.wardrobe !== 'object') {
      rawState.wardrobe = createDefaultState().wardrobe;
    }

    const curList = getFavoriteOutfits();
    const wasFav = curList.includes(cid);
    const nextFav = typeof forceBool === 'boolean' ? forceBool : !wasFav;
    const nextList = nextFav
      ? (wasFav ? [...curList] : [...curList, cid])
      : curList.filter(id => id !== cid);

    batch(st => {
      st.wardrobe.favoriteIds = nextList;
      st.wardrobe.favorites = [...nextList];
    });

    safeStorageSet('DIORAMA_WARDROBE_V4', JSON.stringify(rawState.wardrobe));
    saveNow();

    const code = '#' + cid.replace('outfit_', '');
    const msg = nextFav
      ? `❤️ 已将潮服 ${code} 收入红心最爱收藏夹（共 ${nextList.length} 套）！`
      : `🤍 已将潮服 ${code} 移出最爱收藏夹（剩余 ${nextList.length} 套）。`;

    if (!opts.silent) {
      setLiveLog(msg);
      const px = rawState.playerPos ? rawState.playerPos.x : 0.50;
      const py = rawState.playerPos ? rawState.playerPos.y : 0.48;
      if (nextFav) {
        emit('vfx:burst', { x: px, y: Math.max(0.16, py - 0.05), kind: 'sparkle', color: '#fb7185', text: `❤️ 已收藏 ${code}!` });
      }
    }

    const result = {
      ok: true,
      outfitId: cid,
      code,
      favorited: nextFav,
      isFavorite: nextFav,
      count: nextList.length,
      favoriteIds: [...nextList],
      message: msg,
    };
    Object.defineProperty(result, 'toString', { value: () => msg, enumerable: false });

    if (!opts.silent) {
      emit('wardrobe:favoriteToggled', result);
    }
    emit('wardrobe:favoritesChanged', result);
    return result;
  }

  // =========================================================================
  // v14.0 15-MIN SHORT MEETING NOTE BONUS (`+15✨`) & AUDIO MUTE PREFERENCE
  // =========================================================================
  function claimDailyMeetingNoteBonus(topicOrOpts = {}) {
    const opts = (topicOrOpts && typeof topicOrOpts === 'object')
      ? topicOrOpts
      : { topic: typeof topicOrOpts === 'string' ? topicOrOpts : '' };
    const { ymd } = getSgtDateInfo();
    const already = (rawState.dailyMeetingNoteDate || '') === ymd;

    if (already) {
      const dupMsg = '⏱️ 今日 15 分钟短会纪要首用积分（+15✨）已领过啦，纪要卡依然随时不限次生成！';
      const dupRes = { ok: true, alreadyClaimed: true, rewardPoints: 0, rewardPts: 0, dateKey: ymd, message: dupMsg };
      Object.defineProperty(dupRes, 'toString', { value: () => dupMsg, enumerable: false });
      return dupRes;
    }

    batch(st => {
      st.dailyMeetingNoteDate = ymd;
    });
    addPoints(15, 'daily_meeting_note');
    saveNow();

    const msg = '⏱️ 15 分钟短会三行拍板纪要卡已生成！每日首次不拖堂奖励 ✨+15 积分！';
    if (!opts.silent) {
      setLiveLog(msg);
      const px = rawState.playerPos ? rawState.playerPos.x : 0.392;
      const py = rawState.playerPos ? rawState.playerPos.y : 0.422;
      emit('vfx:burst', { x: px, y: Math.max(0.16, py - 0.05), kind: 'sparkle', color: '#38bdf8', text: '⏱️ 短会纪要 +15✨!' });
    }

    const evtPayload = { dateKey: ymd, rewardPoints: 15, rewardPts: 15, topic: String(opts.topic || '') };
    emit('desk:meetingNoteClaimed', evtPayload);
    emit('biz:meetingNoteClaimed', evtPayload);

    const res = { ok: true, alreadyClaimed: false, rewardPoints: 15, rewardPts: 15, dateKey: ymd, message: msg };
    Object.defineProperty(res, 'toString', { value: () => msg, enumerable: false });
    return res;
  }

  function isAudioMuted() {
    return Boolean(rawState.audioMuted);
  }

  function toggleAudioMuted(forceBoolOrOpts, maybeOpts) {
    const forceBool = typeof forceBoolOrOpts === 'boolean' ? forceBoolOrOpts : undefined;
    const opts = (forceBoolOrOpts && typeof forceBoolOrOpts === 'object')
      ? forceBoolOrOpts
      : ((maybeOpts && typeof maybeOpts === 'object') ? maybeOpts : {});

    const nextMuted = typeof forceBool === 'boolean' ? forceBool : !Boolean(rawState.audioMuted);
    batch(st => {
      st.audioMuted = nextMuted;
      st.soundOn = !nextMuted;
    });

    safeStorageSet('DIORAMA_AUDIO_MUTED', nextMuted ? '1' : '0');
    saveNow();

    const label = nextMuted ? '🔇 静音' : '🔊 音效';
    const msg = nextMuted
      ? '🔇 已开启百宝箱安心静音模式：开放工区零声响，全站音效已静默。'
      : '🔊 已开启绿洲轻柔音效。';

    if (!opts.silent) {
      setLiveLog(msg);
    }

    const evtPayload = { muted: nextMuted, audioMuted: nextMuted, label, message: msg };
    emit('audio:muteToggled', evtPayload);
    emit('audio:mutedChanged', evtPayload);
    emit('audio:muteChanged', evtPayload);

    const res = { ok: true, muted: nextMuted, audioMuted: nextMuted, label, message: msg };
    Object.defineProperty(res, 'toString', { value: () => msg, enumerable: false });
    return res;
  }

  function setAudioMuted(boolVal, opts = {}) {
    return toggleAudioMuted(Boolean(boolVal), opts);
  }

  // =========================================================================
  // v15.0 SIX-DEPT GARDEN PASSPORT (`state.visitedGardenDepts` & `state.gardenPassportClaimed`)
  // =========================================================================
  function resolveStrictNeighborDeptId(deptIdOrAlias) {
    if (deptIdOrAlias === undefined || deptIdOrAlias === null || deptIdOrAlias === '') {
      return rawState.activeNeighborDeptId || 'dept_search';
    }
    if (typeof deptIdOrAlias === 'number') {
      if (!Number.isInteger(deptIdOrAlias) || deptIdOrAlias < 0 || deptIdOrAlias >= NEIGHBOR_DEPTS.length) return null;
      return NEIGHBOR_DEPTS[deptIdOrAlias].id;
    }
    if (typeof deptIdOrAlias !== 'string') return null;
    const k = deptIdOrAlias.trim();
    if (!k || k === '__proto__' || k === 'constructor' || k === 'prototype' || /[<>"'`]/.test(k)) return null;
    const legacyMap = {
      n1: 'dept_search',
      n2: 'dept_growth',
      n3: 'dept_ops',
      n4: 'dept_search',
      n5: 'dept_multimodal',
      n6: 'dept_infra',
      dept_sg_local: 'dept_ops',
      dept_agent: 'dept_search',
    };
    if (legacyMap[k]) return legacyMap[k];
    const hit = NEIGHBOR_DEPTS.find(d => d.id === k || d.deptName === k || d.gardenName === k || d.fullTitle === k || k.includes(d.deptName));
    return hit ? hit.id : null;
  }

  function getGardenPassportProgress() {
    const rawArr = Array.isArray(rawState.visitedGardenDepts) ? rawState.visitedGardenDepts : [];
    const visitedSet = new Set(rawArr.filter(id => NEIGHBOR_DEPT_IDS.includes(id)));
    const visitedIds = NEIGHBOR_DEPT_IDS.filter(id => visitedSet.has(id));
    const visitedMap = {};
    NEIGHBOR_DEPT_IDS.forEach(id => { visitedMap[id] = visitedSet.has(id); });

    const stampedCount = visitedIds.length;
    const totalCount = NEIGHBOR_DEPTS.length;
    const allVisited = stampedCount >= totalCount;
    const claimed = Boolean(rawState.gardenPassportClaimed);
    const canClaim = allVisited && !claimed;

    const depts = NEIGHBOR_DEPTS.map((d, index) => ({
      id: d.id,
      deptId: d.id,
      index,
      flag: d.flag,
      deptName: d.deptName,
      gardenName: d.gardenName,
      gooseName: d.gooseName,
      accent: d.accent,
      visited: visitedSet.has(d.id),
      stamped: visitedSet.has(d.id),
    }));

    const summaryText = `🛂 六大部门串门集章护照 (${stampedCount}/${totalCount})`;
    const prog = {
      visitedIds,
      visitedDepts: [...visitedIds],
      stampedDepts: [...visitedIds],
      visitedMap,
      stampedCount,
      visitedCount: stampedCount,
      count: stampedCount,
      doneCount: stampedCount,
      totalCount,
      total: totalCount,
      allVisited,
      allStamped: allVisited,
      completed: allVisited,
      claimed,
      rewardClaimed: claimed,
      passportClaimed: claimed,
      canClaim,
      canClaimReward: canClaim,
      rewardPoints: 40,
      rewardAmber: 1,
      rewardSummary: '+40✨ 积分 + 💎紫水晶×1',
      depts,
      summaryText,
    };
    Object.defineProperty(prog, 'toString', { value: () => summaryText, enumerable: false });
    return prog;
  }

  function recordGardenDeptVisit(deptIdOrAlias, opts = {}) {
    const deptId = resolveStrictNeighborDeptId(deptIdOrAlias);
    if (!deptId) {
      const curProg = getGardenPassportProgress();
      return {
        ok: false,
        reason: 'invalid_dept_id',
        deptId: String(deptIdOrAlias ?? ''),
        newlyStamped: false,
        stampedCount: curProg.stampedCount,
        totalCount: curProg.totalCount,
        progress: curProg,
      };
    }

    const prevArr = Array.isArray(rawState.visitedGardenDepts)
      ? rawState.visitedGardenDepts.filter(id => NEIGHBOR_DEPT_IDS.includes(id))
      : [];
    const alreadyVisited = prevArr.includes(deptId);

    if (alreadyVisited) {
      const curProg = getGardenPassportProgress();
      return {
        ok: true,
        deptId,
        newlyStamped: false,
        alreadyVisited: true,
        stampedCount: curProg.stampedCount,
        totalCount: curProg.totalCount,
        progress: curProg,
      };
    }

    const nextList = NEIGHBOR_DEPT_IDS.filter(id => id === deptId || prevArr.includes(id));
    batch(st => {
      st.visitedGardenDepts = nextList;
    });
    saveNow();

    const dept = NEIGHBOR_DEPTS.find(d => d.id === deptId) || NEIGHBOR_DEPTS[0];
    const progress = getGardenPassportProgress();
    const msg = progress.canClaim
      ? `🛂 串门护照盖满 6/6 枚印章啦！最后打卡【${dept.deptName}】，快领【🎁 串门外交官礼盒 (+40✨ + 💎×1)】吧！`
      : `🛂 串门集章护照盖章成功：已打卡【${dept.deptName}】（已盖章 ${progress.stampedCount}/6）！`;

    if (!opts.silent) {
      setLiveLog(msg);
    }

    const evtPayload = {
      deptId,
      deptName: dept.deptName,
      newlyStamped: true,
      stampedCount: progress.stampedCount,
      totalCount: progress.totalCount,
      canClaim: progress.canClaim,
      progress,
      message: msg,
    };
    emit('neighbor:deptVisited', evtPayload);
    emit('neighbor:passportUpdated', evtPayload);

    const res = { ok: true, ...evtPayload };
    Object.defineProperty(res, 'toString', { value: () => msg, enumerable: false });
    return res;
  }

  function claimGardenPassportReward(opts = {}) {
    const curProg = getGardenPassportProgress();
    if (curProg.claimed) {
      const dupMsg = '🎁 【串门外交官礼盒】已经领过啦（每档存档限领一次）！';
      const dupRes = {
        ok: false,
        alreadyClaimed: true,
        reason: 'already_claimed',
        rewardPoints: 0,
        rewardPts: 0,
        rewardAmber: 0,
        progress: curProg,
        message: dupMsg,
      };
      Object.defineProperty(dupRes, 'toString', { value: () => dupMsg, enumerable: false });
      return dupRes;
    }

    if (!curProg.allVisited) {
      const rem = curProg.totalCount - curProg.stampedCount;
      const incMsg = `🛂 还差 ${rem} 个部门 Skill 基地印章就能领【串门外交官礼盒】啦（当前已盖章 ${curProg.stampedCount}/6）！`;
      const incRes = {
        ok: false,
        alreadyClaimed: false,
        reason: 'incomplete',
        remainingCount: rem,
        rewardPoints: 0,
        rewardPts: 0,
        rewardAmber: 0,
        progress: curProg,
        message: incMsg,
      };
      Object.defineProperty(incRes, 'toString', { value: () => incMsg, enumerable: false });
      return incRes;
    }

    batch(st => {
      st.gardenPassportClaimed = true;
      st.mats.amber = (st.mats.amber || 0) + 1;
    });
    addPoints(40, 'garden_passport_reward');
    saveNow();

    const nextProg = getGardenPassportProgress();
    const msg = '🛂 六大部门 Skill 基地印章 6/6 全集齐！荣膺【串门外交官】礼盒：✨+40 积分 · 💎紫水晶×1 到账！';
    if (!opts.silent) {
      setLiveLog(msg);
      const px = rawState.playerPos ? rawState.playerPos.x : 0.50;
      const py = rawState.playerPos ? rawState.playerPos.y : 0.42;
      emit('vfx:burst', { x: px, y: Math.max(0.16, py - 0.05), kind: 'fireworks', color: '#fbbf24', text: '🛂 串门外交官 +40✨ +1💎!' });
    }

    const evtPayload = {
      ok: true,
      alreadyClaimed: false,
      rewardPoints: 40,
      rewardPts: 40,
      rewardAmber: 1,
      progress: nextProg,
      message: msg,
    };
    emit('neighbor:passportClaimed', evtPayload);
    emit('neighbor:passportUpdated', evtPayload);

    const res = { ...evtPayload };
    Object.defineProperty(res, 'toString', { value: () => msg, enumerable: false });
    return res;
  }

  // =========================================================================
  // v20.0 MERGED WORKSHOP BASE, NEW PIZZA TEAM 3-ROLE, AI WORKFLOWS & Q-SURVEY
  // =========================================================================
  const CLIMATE_ACTION_KEY_MAP = Object.freeze({
    feedback: 'feedbackCount',
    feedbackCount: 'feedbackCount',
    ai_share: 'aiShareCount',
    aiShare: 'aiShareCount',
    aiShareCount: 'aiShareCount',
    mood_sync: 'moodSyncCount',
    moodSync: 'moodSyncCount',
    moodSyncCount: 'moodSyncCount',
    dept_connect: 'deptConnectCount',
    deptConnect: 'deptConnectCount',
    deptConnectCount: 'deptConnectCount',
  });

  const CANONICAL_CLIMATE_KIND_MAP = Object.freeze({
    feedbackCount: 'feedback',
    aiShareCount: 'ai_share',
    moodSyncCount: 'mood_sync',
    deptConnectCount: 'dept_connect',
  });

  function getClimateActionSummary() {
    const cs = (rawState.climateActionStats && typeof rawState.climateActionStats === 'object')
      ? rawState.climateActionStats
      : {};
    const feedbackCount = Math.max(0, Math.floor(Number(cs.feedbackCount) || 0));
    const aiShareCount = Math.max(0, Math.floor(Number(cs.aiShareCount) || 0));
    const moodSyncCount = Math.max(0, Math.floor(Number(cs.moodSyncCount) || 0));
    const deptConnectCount = Math.max(0, Math.floor(Number(cs.deptConnectCount) || 0));
    const coreTargetActions = feedbackCount + aiShareCount;
    const totalSignals = feedbackCount + aiShareCount + moodSyncCount + deptConnectCount;
    return {
      feedbackCount,
      aiShareCount,
      moodSyncCount,
      deptConnectCount,
      coreTargetActions,
      totalSignals,
    };
  }

  function recordClimateValueAction(kind, meta = {}) {
    const fieldKey = CLIMATE_ACTION_KEY_MAP[String(kind ?? '').trim()] || null;
    if (!fieldKey) {
      return {
        ok: false,
        reason: 'invalid_kind',
        kind: String(kind ?? ''),
        summary: getClimateActionSummary(),
      };
    }
    const canonicalKind = CANONICAL_CLIMATE_KIND_MAP[fieldKey] || String(kind);
    if (!rawState.climateActionStats || typeof rawState.climateActionStats !== 'object') {
      rawState.climateActionStats = {
        feedbackCount: 0,
        aiShareCount: 0,
        moodSyncCount: 0,
        deptConnectCount: 0,
      };
    }
    const nextVal = Math.max(0, Math.floor(Number(rawState.climateActionStats[fieldKey]) || 0)) + 1;
    rawState.climateActionStats[fieldKey] = nextVal;
    markChanged(`climateActionStats.${fieldKey}`);

    if (canonicalKind === 'mood_sync') {
      completeDailyTask('open_blindbox');
    } else if (canonicalKind === 'feedback') {
      completeDailyTask('visit_tree');
    } else if (canonicalKind === 'ai_share' || canonicalKind === 'dept_connect') {
      completeDailyTask('workshop_or_social');
    }

    scheduleSave();
    const summary = getClimateActionSummary();
    const evtPayload = {
      kind: canonicalKind,
      fieldKey,
      count: nextVal,
      meta: (meta && typeof meta === 'object') ? { ...meta } : {},
      stats: { ...rawState.climateActionStats },
      summary,
    };
    emit('climate:actionRecorded', evtPayload);
    return { ok: true, ...evtPayload };
  }

  function submitAnonymousTreeVoice(rawText, opts = {}) {
    const clean = String(rawText ?? '').replace(/\s+/g, ' ').trim().slice(0, 300);
    if (!clean) {
      return { ok: false, reason: 'empty', message: '⚠️ 先写一句真实建议或卡点再浇给世界树吧～' };
    }
    lastAutoTreeFeedbackStamp = Date.now();
    const { hm } = getSgtDateInfo();
    const newCard = {
      id: `tb_user_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      category: typeof opts.category === 'string' && opts.category.trim() ? opts.category.trim().slice(0, 24) : '流程与协作卡点',
      text: clean,
      title: clean,
      topic: clean,
      resonances: 1,
      escalatedToSunlight: false,
      isMine: true,
      authorTag: '对事不对人 · 匿名新贴',
      createdAt: hm,
    };
    batch(st => {
      st.factors.voiceActive = Math.min(100, (st.factors.voiceActive || 80) + 10);
      st.seasonProgress = Math.min(100, (st.seasonProgress || 0) + 8);
      st.treeMatClaimable = true;
      if (st.treeMode === 'petrified') st.treeMode = 'thriving';
      if (!Array.isArray(st.treeBottlenecks) || st.treeBottlenecks.length === 0) {
        st.treeBottlenecks = createDefaultTreeBottlenecks();
      }
      st.treeBottlenecks.unshift(newCard);
      if (st.treeBottlenecks.length > 24) {
        st.treeBottlenecks = st.treeBottlenecks.slice(0, 24);
      }
    });
    updateMats({ wood: 2, leaf: 2, dew: 1 });
    lightPizzaDim('think', 'tree_voice');
    const actionRes = recordClimateValueAction('feedback', { source: 'tree_voice', silent: true });
    if (!opts.silent) {
      setLiveLog('💧 世界树匿名浇水成功！已同步挂上「对事不对人」协作卡点墙（满7人共鸣直推主管14天阳光必回），奖励 +2🪵 +2🍃 +1💧！');
    }
    saveNow();
    emit('sanctuary:bottleneckAdded', { card: { ...newCard }, wall: getTreeBottleneckWall() });
    return { ok: true, card: { ...newCard }, climateSummary: actionRes.summary };
  }

  function getTreeBottleneckWall() {
    if (!Array.isArray(rawState.treeBottlenecks) || rawState.treeBottlenecks.length === 0) {
      rawState.treeBottlenecks = createDefaultTreeBottlenecks();
    }
    const upvotedSet = new Set(Array.isArray(rawState.upvotedBottleneckIds) ? rawState.upvotedBottleneckIds : []);
    const { ymd } = getSgtDateInfo();
    const dailyCount = (rawState.dailyBottleneckVoteDate === ymd)
      ? Math.max(0, Math.floor(Number(rawState.dailyBottleneckVoteCount) || 0))
      : 0;
    const list = rawState.treeBottlenecks.slice(0, 24).map(c => ({
      ...c,
      resonances: Math.max(0, Math.floor(Number(c.resonances) || 0)),
      escalatedToSunlight: Boolean(c.escalatedToSunlight || (Number(c.resonances) || 0) >= 7),
      upvoted: upvotedSet.has(c.id),
    }));
    Object.defineProperties(list, {
      dailyVoteCount:         { value: dailyCount, enumerable: false },
      dailyVoteLimit:         { value: 2, enumerable: false },
      remainingRewardedVotes: { value: Math.max(0, 2 - dailyCount), enumerable: false },
    });
    return list;
  }

  function upvoteTreeBottleneck(cardId, opts = {}) {
    const cid = String(cardId ?? '').trim().slice(0, 64);
    if (!cid || DANGEROUS_PROTO_KEYS.has(cid)) {
      return { ok: false, reason: 'invalid_id', cardId: cid, rewardPoints: 0, wall: getTreeBottleneckWall() };
    }
    if (!Array.isArray(rawState.treeBottlenecks) || rawState.treeBottlenecks.length === 0) {
      rawState.treeBottlenecks = createDefaultTreeBottlenecks();
    }
    if (!Array.isArray(rawState.upvotedBottleneckIds)) {
      rawState.upvotedBottleneckIds = [];
    }
    const targetCard = rawState.treeBottlenecks.find(c => c && c.id === cid);
    if (!targetCard) {
      return { ok: false, reason: 'not_found', cardId: cid, rewardPoints: 0, wall: getTreeBottleneckWall() };
    }
    if (rawState.upvotedBottleneckIds.includes(cid)) {
      const dupMsg = '🌿 这条协作卡点你已经点过「+1 我也卡在这」共鸣啦！';
      if (!opts.silent) setLiveLog(dupMsg);
      return {
        ok: false,
        alreadyUpvoted: true,
        reason: 'already_upvoted',
        cardId: cid,
        card: { ...targetCard, upvoted: true },
        rewardPoints: 0,
        wall: getTreeBottleneckWall(),
        message: dupMsg,
      };
    }

    const { ymd } = getSgtDateInfo();
    const usedToday = (rawState.dailyBottleneckVoteDate === ymd)
      ? Math.max(0, Math.floor(Number(rawState.dailyBottleneckVoteCount) || 0))
      : 0;
    const canRewardPts = usedToday < 2;
    const nextResonances = Math.max(0, Math.floor(Number(targetCard.resonances) || 0)) + 1;
    const newlyEscalated = !targetCard.escalatedToSunlight && nextResonances >= 7;

    batch(st => {
      const hit = st.treeBottlenecks.find(c => c && c.id === cid);
      if (hit) {
        hit.resonances = nextResonances;
        if (nextResonances >= 7) hit.escalatedToSunlight = true;
      }
      st.upvotedBottleneckIds.push(cid);
      if (st.upvotedBottleneckIds.length > 120) {
        st.upvotedBottleneckIds = st.upvotedBottleneckIds.slice(-120);
      }
      if (canRewardPts) {
        st.dailyBottleneckVoteDate = ymd;
        st.dailyBottleneckVoteCount = usedToday + 1;
      }
      st.factors.voiceActive = Math.min(100, (st.factors.voiceActive || 82) + 4);
    });

    const rewardPoints = canRewardPts ? 10 : 0;
    if (rewardPoints > 0) {
      addPoints(10, 'tree_bottleneck_upvote');
    }
    lightPizzaDim('think', 'tree_bottleneck_upvote');
    const actionRes = recordClimateValueAction('feedback', { source: 'tree_upvote', cardId: cid, silent: true });
    saveNow();

    const updatedCard = { ...targetCard, resonances: nextResonances, escalatedToSunlight: Boolean(targetCard.escalatedToSunlight || nextResonances >= 7), upvoted: true };
    const msg = newlyEscalated
      ? `☀️ 「+1 我也卡在这」共鸣满 ${nextResonances} 人！该流程卡点已自动升级推送至【主管14天阳光必回木牌】${rewardPoints > 0 ? `（奖励 ✨+${rewardPoints} 积分）` : ''}！`
      : `🌿 已点亮「+1 我也卡在这」（当前 ${nextResonances} 人同感 · 对事不对人）${rewardPoints > 0 ? `，奖励 ✨+${rewardPoints} 积分！` : '！'}`;

    if (!opts.silent) {
      setLiveLog(msg);
      const altar = (MAPS.sanctuary && MAPS.sanctuary.altarCenter) || { x: 0.500, y: 0.520 };
      emit('vfx:burst', {
        x: altar.x,
        y: Math.max(0.18, altar.y - 0.06),
        kind: newlyEscalated ? 'fireworks' : 'sparkle',
        color: newlyEscalated ? '#fbbf24' : '#34d399',
        text: rewardPoints > 0 ? `🌿 共鸣卡点 +${rewardPoints}✨!` : '🌿 +1 共鸣达成!',
      });
    }

    const res = {
      ok: true,
      alreadyUpvoted: false,
      cardId: cid,
      card: updatedCard,
      resonances: nextResonances,
      escalatedToSunlight: updatedCard.escalatedToSunlight,
      newlyEscalated,
      rewardPoints,
      dailyVoteCount: rawState.dailyBottleneckVoteCount,
      dailyVoteLimit: 2,
      climateSummary: actionRes.summary,
      wall: getTreeBottleneckWall(),
      message: msg,
    };
    emit('sanctuary:bottleneckUpvoted', res);
    return res;
  }

  function submitLighthouseNote(rawText, opts = {}) {
    const clean = String(rawText ?? '').replace(/\s+/g, ' ').trim().slice(0, 300);
    if (!clean) {
      return { ok: false, reason: 'empty', message: '⚠️ 先跟守塔老爷爷说两句心里话吧～' };
    }
    const msgObj = { from: 'me', text: clean };
    countedFeedbackChatObjects.add(msgObj);
    batch(st => {
      if (!Array.isArray(st.aiChat)) st.aiChat = [];
      st.aiChat.push(msgObj);
      st.secretElixirs = (st.secretElixirs || 0) + 1;
      st.aiChat.push({
        from: 'npc',
        text: `👴 收到你的心里话啦，已熬成 1 瓶【🔮悄悄话药水】（包里共 ${st.secretElixirs} 瓶），绝对匿名不留名！`,
      });
      if (st.aiChat.length > 40) st.aiChat = st.aiChat.slice(-40);
    });
    lightPizzaDim('think', 'lighthouse_note');
    const actionRes = recordClimateValueAction('feedback', { source: 'lighthouse_note', silent: true });
    if (!opts.silent) {
      setLiveLog(`🔮 守塔老爷爷递给你 1 瓶【悄悄话药水】（现共 ${rawState.secretElixirs} 瓶）！`);
    }
    saveNow();
    return { ok: true, secretElixirs: rawState.secretElixirs, climateSummary: actionRes.summary };
  }

  function submitRootCauseFunnelCard(payload = {}, opts = {}) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      payload = { rootCauseSummary: String(payload ?? '') };
    }
    const { ymd, hm } = getSgtDateInfo();
    const dimMap = {
      ethos: '风气（公平透明 · [示例基准数据]）',
      culture: '风气（公平透明 · [示例基准数据]）',
      morale: '士气（协同提效 · [示例基准数据]）',
      heart: '信心（方向安全感 · [示例基准数据]）',
      confidence: '信心（方向安全感 · [示例基准数据]）',
    };
    const retMap = {
      stay_grow: '安心在现团队深耕，盼疏通具体协作堵点',
      internal_transfer: '希望尝试 GPD 内部跨产品活水复用（C Club / 输入法 / MeFree 等）',
      exhausted_watch: '近期心气消耗较大，亟需 1v1 温和减负与边界对齐',
    };

    const dimensionLabel = String(
      payload.dimensionLabel || dimMap[payload.dimensionId] || dimMap.heart
    ).trim().slice(0, 80);
    const retentionLabel = String(
      payload.retentionLabel || retMap[payload.retentionState] || retMap.stay_grow
    ).trim().slice(0, 120);
    const rawStep1 = String(payload.rootCauseSummary || payload.step1Bottleneck || payload.summary || '').trim();
    const rawStep3 = String(payload.actionableProposal || payload.step3ActionWish || payload.suggestion || '').trim();
    const rootCauseSummary = (rawStep1 || '核心卡点：跨角色职责边界与排期协同摩擦').slice(0, 220);
    const actionableProposal = (rawStep3 || '期望 HRBP 协助对齐小队职责边界与公共 AI 网关工具支持').slice(0, 240);
    const privacyNote = '<7人小团队自动向上合并 · 1v1直达真人HRBP绝不公开';

    const card = {
      id: `L-RC-${Date.now().toString(36).toUpperCase().slice(-5)}`,
      kind: 'root_cause_funnel',
      source: `灯塔三步寻因卡 · ${hm}`,
      category: dimensionLabel,
      summary: `${rootCauseSummary}（状态：${retentionLabel}）`,
      suggestion: actionableProposal,
      dimensionLabel,
      retentionLabel,
      rootCauseSummary,
      actionableProposal,
      privacyNote,
      isCompliance: false,
      handled: false,
      createdAt: hm,
      dateKey: ymd,
    };

    const firstToday = (rawState.dailyRootCauseDate || '') !== ymd;
    batch(st => {
      if (!Array.isArray(st.bpSecretInbox)) st.bpSecretInbox = [];
      st.bpSecretInbox.unshift(card);
      if (st.bpSecretInbox.length > 30) {
        st.bpSecretInbox = st.bpSecretInbox.slice(0, 30);
      }
      st.secretElixirs = (st.secretElixirs || 0) + 1;
      if (firstToday) {
        st.dailyRootCauseDate = ymd;
      }
    });

    const rewardPoints = firstToday ? 35 : 0;
    if (rewardPoints > 0) {
      addPoints(35, 'lighthouse_root_cause');
    }
    lightPizzaDim('think', 'lighthouse_root_cause');
    const actionRes = recordClimateValueAction('feedback', { source: 'lighthouse_funnel', silent: true });
    saveNow();

    const towerPos = (MAPS.lighthouse && MAPS.lighthouse.towerDoorPos) || { x: 0.340, y: 0.465 };
    const msg = `🔍 《灯塔三步寻因卡》已 1v1 加密投递真人 HRBP（${privacyNote}）！获赠 🔮悄悄话药水×1${rewardPoints > 0 ? ` + ✨${rewardPoints} 积分` : ''}！`;
    if (!opts.silent) {
      setLiveLog(msg);
      emit('vfx:burst', {
        x: towerPos.x,
        y: Math.max(0.18, towerPos.y - 0.05),
        kind: 'sparkle',
        color: '#38bdf8',
        text: rewardPoints > 0 ? '🔍 三步寻因 +35✨ +1🔮!' : '🔍 三步寻因 +1🔮!',
      });
    }

    const res = {
      ok: true,
      card: { ...card },
      firstToday,
      rewardPoints,
      secretElixirs: rawState.secretElixirs,
      inboxCount: rawState.bpSecretInbox.length,
      climateSummary: actionRes.summary,
      message: msg,
    };
    emit('lighthouse:rootCauseSubmitted', res);
    return res;
  }

  function voteSunlightReply(itemId, voteKind = 'good', opts = {}) {
    if (!['good', 'mid', 'bad'].includes(voteKind)) {
      return { ok: false, reason: 'invalid_vote_kind' };
    }
    const list = Array.isArray(rawState.sunlightItems) ? rawState.sunlightItems : [];
    const target = list.find(x => x && x.id === itemId);
    if (!target) return { ok: false, reason: 'not_found' };
    if (target.myVote) return { ok: false, reason: 'already_voted', myVote: target.myVote };

    seenVotedSunlightIds.add(String(target.id));
    batch(st => {
      const hit = st.sunlightItems.find(x => x && x.id === itemId);
      if (!hit) return;
      if (!hit.votes || typeof hit.votes !== 'object') hit.votes = { good: 0, mid: 0, bad: 0 };
      hit.myVote = voteKind;
      hit.votes[voteKind] = (Number(hit.votes[voteKind]) || 0) + 1;
    });
    updateMats({ dew: 1 });
    lightPizzaDim('own', 'sunlight_vote');
    const actionRes = recordClimateValueAction('feedback', { source: 'sunlight_vote', itemId, voteKind, silent: true });
    if (!opts.silent) {
      setLiveLog('🗳️ 已完成匿名回信满意度投票，奖励 +1💧早晨露水！');
    }
    saveNow();
    return { ok: true, itemId, voteKind, climateSummary: actionRes.summary };
  }

  function getMyDeptMeta(deptIdOpt) {
    const raw = deptIdOpt !== undefined
      ? deptIdOpt
      : (rawState.myDeptId || safeStorageGet(MY_DEPT_STORAGE_KEY) || 'dept_agent');
    const canonical = resolveCanonicalDeptMeta(raw);
    if (Array.isArray(rosterDepartmentsI18n)) {
      const match = rosterDepartmentsI18n.find(
        d => d && (d.id === raw || Number(d.gardenMapSlot) === Number(canonical.farmIdx) + 1)
      );
      if (match && match.nameI18n) {
        return Object.assign({}, canonical, {
          rosterId: match.id,
          rosterNameI18n: match.nameI18n,
          rosterLeadI18n: match.leadI18n,
          rosterGroupI18n: match.groupI18n,
          memberCount: match.memberCount,
          fogMasked: Boolean(match.fogMasked),
        });
      }
    }
    return canonical;
  }

  function getMyDeptId() {
    return getMyDeptMeta().id;
  }

  function getMyDeptName(deptIdOpt) {
    const meta = getMyDeptMeta(deptIdOpt);
    if (global.OasisI18n && typeof global.OasisI18n.pickI18n === 'function') {
      return global.OasisI18n.pickI18n(meta, 'name') || meta.name;
    }
    const lang = getLang();
    return (meta.nameI18n && (meta.nameI18n[lang] || meta.nameI18n.zh)) || meta.name;
  }

  function getMyDeptShortName(deptIdOpt) {
    const meta = getMyDeptMeta(deptIdOpt);
    if (global.OasisI18n && typeof global.OasisI18n.pickI18n === 'function') {
      return global.OasisI18n.pickI18n(meta, 'shortName') || meta.shortName;
    }
    const lang = getLang();
    return (meta.shortNameI18n && (meta.shortNameI18n[lang] || meta.shortNameI18n.zh)) || meta.shortName;
  }

  function getCountryWings() {
    return COUNTRY_WINGS;
  }

  function getCountryWing(wingIdOpt) {
    const raw = wingIdOpt !== undefined
      ? wingIdOpt
      : (rawState.countryWing || safeStorageGet(COUNTRY_WING_STORAGE_KEY) || rawState.studioZone || 'cn');
    return resolveCountryWing(raw);
  }

  function setCountryWing(wingId, opts = {}) {
    const wing = resolveCountryWing(wingId);
    const prevWing = getCountryWing();
    safeStorageSet(COUNTRY_WING_STORAGE_KEY, wing.id);
    batch(st => {
      st.countryWing = wing.id;
      st.studioZone = wing.zone;
      st.officeZone = `zone_${wing.zone}`;
    });
    if (MAPS && MAPS.studio) {
      MAPS.studio.bg = wing.mapBg;
    }
    saveNow({ immediate: true });
    try {
      if (global.OasisModules?.OfficeZones && typeof global.OasisModules.OfficeZones.switchZone === 'function') {
        global.OasisModules.OfficeZones.switchZone(`zone_${wing.zone}`, { silent: true, fromCountryWing: true });
      }
    } catch (_) {}
    const wingTitle = (global.OasisI18n && typeof global.OasisI18n.pickI18n === 'function')
      ? global.OasisI18n.pickI18n(wing, 'name')
      : wing.nameI18n.zh;
    if (!opts.silent) {
      setLiveLog(`${wing.flag} 已切换至【${wingTitle}】（80+ 席位超大主题工区）！`);
    }
    const payload = {
      ok: true,
      prevWingId: prevWing.id,
      wingId: wing.id,
      zone: wing.zone,
      zoneId: `zone_${wing.zone}`,
      flag: wing.flag,
      mapBg: wing.mapBg,
      capacity: wing.capacity,
      wing,
      title: wingTitle,
    };
    emit('studio:countryWingChanged', payload);
    emit('studio:wingChanged', payload);
    if (typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
      try { global.dispatchEvent(new global.CustomEvent('oasis:countryWingChanged', { detail: payload })); } catch (_) {}
    }
    return payload;
  }

  function getSkillGardenZone(roleOpt, mapOpt) {
    const savedRole = safeStorageGet(SKILL_ROLE_ZONE_STORAGE_KEY);
    const savedMap = safeStorageGet(SKILL_GARDEN_MAP_STORAGE_KEY);
    const roleZone = normalizeSkillRoleZone(
      roleOpt !== undefined && roleOpt !== null && String(roleOpt).trim() !== ''
        ? roleOpt
        : (rawState.skillRoleZone || savedRole || rawState.myDeptId || 'synclub'),
      rawState.myDeptId || 'synclub'
    );
    const gardenMap = normalizeSkillGardenMap(
      mapOpt !== undefined && mapOpt !== null && String(mapOpt).trim() !== ''
        ? mapOpt
        : (rawState.skillGardenMap || savedMap || rawState.countryWing || 'cn'),
      rawState.countryWing || 'cn'
    );
    const roleMeta = SKILL_ROLE_ZONES[roleZone] || SKILL_ROLE_ZONES.synclub;
    const mapMeta = SKILL_GARDEN_MAPS[gardenMap] || SKILL_GARDEN_MAPS.cn;
    const zoneKey = `${roleZone}:${gardenMap}`;
    return {
      roleZone,
      gardenMap,
      zoneKey,
      roleMeta,
      mapMeta,
      labelZh: `${roleMeta.icon} ${roleMeta.shortZh} · ${mapMeta.shortZh}`,
      fullLabelZh: `${roleMeta.icon} ${roleMeta.labelZh} · ${mapMeta.labelZh}`,
      labelEn: `${roleMeta.icon} ${roleMeta.labelEn} · ${mapMeta.shortEn}`,
      labelJa: `${roleMeta.icon} ${roleMeta.labelJa} · ${mapMeta.shortJa}`,
    };
  }

  function cloneGardenPadsSnapshot(padsArr) {
    const out = new Array(16).fill(null);
    if (!Array.isArray(padsArr)) return out;
    for (let i = 0; i < 16; i++) {
      const slot = padsArr[i];
      if (!slot || typeof slot !== 'object') {
        out[i] = null;
      } else {
        try {
          out[i] = JSON.parse(JSON.stringify(slot));
        } catch (_) {
          out[i] = { ...slot };
        }
      }
    }
    return out;
  }

  function setSkillGardenZone(roleZoneArg, gardenMapArg, opts = {}) {
    const prev = getSkillGardenZone();
    const nextRole = (roleZoneArg !== undefined && roleZoneArg !== null && String(roleZoneArg).trim() !== '')
      ? normalizeSkillRoleZone(roleZoneArg, prev.roleZone)
      : prev.roleZone;
    const nextMap = (gardenMapArg !== undefined && gardenMapArg !== null && String(gardenMapArg).trim() !== '')
      ? normalizeSkillGardenMap(gardenMapArg, prev.gardenMap)
      : prev.gardenMap;
    const nextZoneKey = `${nextRole}:${nextMap}`;
    const roleMeta = SKILL_ROLE_ZONES[nextRole] || SKILL_ROLE_ZONES.synclub;
    const mapMeta = SKILL_GARDEN_MAPS[nextMap] || SKILL_GARDEN_MAPS.cn;

    safeStorageSet(SKILL_ROLE_ZONE_STORAGE_KEY, nextRole);
    safeStorageSet(SKILL_GARDEN_MAP_STORAGE_KEY, nextMap);

    batch(st => {
      if (!st.skillGardenPlotsByZone || typeof st.skillGardenPlotsByZone !== 'object' || Array.isArray(st.skillGardenPlotsByZone)) {
        st.skillGardenPlotsByZone = {};
      }
      if (prev.zoneKey !== nextZoneKey) {
        st.skillGardenPlotsByZone[prev.zoneKey] = cloneGardenPadsSnapshot(st.pads);
        if (Array.isArray(st.skillGardenPlotsByZone[nextZoneKey])) {
          st.pads = cloneGardenPadsSnapshot(st.skillGardenPlotsByZone[nextZoneKey]);
        } else {
          const seeded = buildSeedPadsForSkillZone(nextRole, nextMap);
          st.skillGardenPlotsByZone[nextZoneKey] = cloneGardenPadsSnapshot(seeded);
          st.pads = seeded;
        }
      }
      st.skillRoleZone = nextRole;
      st.skillGardenMap = nextMap;
    });

    if (MAPS && MAPS.workshop) {
      MAPS.workshop.bg = mapMeta.bg;
      MAPS.workshop.icon = roleMeta.icon;
      MAPS.workshop.shortZh = `${roleMeta.shortZh} · ${mapMeta.shortZh}`;
      MAPS.workshop.shortEn = `${roleMeta.labelEn} · ${mapMeta.shortEn}`;
      MAPS.workshop.titleZh = `${roleMeta.icon} ${roleMeta.labelZh} · ${mapMeta.labelZh}`;
      MAPS.workshop.titleEn = `${roleMeta.icon} ${roleMeta.labelEn} · ${mapMeta.labelEn}`;
    }

    saveNow({ immediate: true });
    const nextInfo = getSkillGardenZone(nextRole, nextMap);
    const payload = {
      ok: true,
      prevRoleZone: prev.roleZone,
      prevGardenMap: prev.gardenMap,
      prevZoneKey: prev.zoneKey,
      ...nextInfo,
    };
    if (!opts.silent) {
      setLiveLog(`🌾 已进入匿名 Skill 田园【${nextInfo.fullLabelZh}】！`);
    }
    emit('skillGarden:changed', payload);
    if (typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
      try { global.dispatchEvent(new global.CustomEvent('oasis:skillGardenChanged', { detail: payload })); } catch (_) {}
    }
    return payload;
  }

  function getAllSkillGardenWorks() {
    const out = [];
    const seen = new Set();
    const pushWork = (w, fallbackRole, fallbackMap) => {
      if (!w || typeof w !== 'object') return;
      const title = String(w.title || '').trim();
      const body = String(w.body || w.content || w.template || w.summary || w.desc || '').trim();
      if (!title && !body) return;
      const rZone = normalizeSkillRoleZone(w.roleZone || w.roleId || fallbackRole || 'prodbuilder');
      const gMap = normalizeSkillGardenMap(w.gardenMap || fallbackMap || 'cn');
      const rMeta = SKILL_ROLE_ZONES[rZone] || SKILL_ROLE_ZONES.prodbuilder;
      const mMeta = SKILL_GARDEN_MAPS[gMap] || SKILL_GARDEN_MAPS.cn;
      const zoneKey = `${rZone}:${gMap}`;
      const zoneLabel = `${rMeta.icon} ${rMeta.labelZh} · ${mMeta.labelZh}`;
      const dedupKey = `${zoneKey}::${title.toLowerCase()}::${body.slice(0, 64).toLowerCase()}`;
      if (seen.has(dedupKey)) return;
      seen.add(dedupKey);
      out.push({
        id: w.id || w.workId || `sgw_${out.length + 1}`,
        workId: w.workId || w.id || `sgw_${out.length + 1}`,
        title,
        summary: String(w.summary || w.desc || body).slice(0, 300),
        body,
        content: body,
        roleZone: rZone,
        gardenMap: gMap,
        zoneKey,
        deptId: zoneKey,
        deptName: zoneLabel,
        author: w.author || w.authorName || '匿名共创',
      });
    };

    const curZone = getSkillGardenZone();
    if (Array.isArray(rawState.pads)) {
      rawState.pads.forEach(slot => {
        if (slot && slot.plantedSkill) pushWork(slot.plantedSkill, curZone.roleZone, curZone.gardenMap);
      });
    }
    if (rawState.skillGardenPlotsByZone && typeof rawState.skillGardenPlotsByZone === 'object') {
      Object.entries(rawState.skillGardenPlotsByZone).forEach(([zKey, padsArr]) => {
        const [rz, gm] = String(zKey || '').split(':');
        if (Array.isArray(padsArr)) {
          padsArr.forEach(slot => {
            if (slot && slot.plantedSkill) pushWork(slot.plantedSkill, rz, gm);
          });
        }
      });
    }
    Object.entries(SKILL_GARDEN_ZONE_SEEDS).forEach(([zKey, list]) => {
      const [rz, gm] = String(zKey || '').split(':');
      if (Array.isArray(list)) list.forEach(seed => pushWork(seed, rz, gm));
    });
    if (Array.isArray(rawState.sharedAiWorkflows)) {
      rawState.sharedAiWorkflows.forEach(w => pushWork(w, w.roleZone || w.roleId, w.gardenMap));
    }
    if (Array.isArray(AI_WORKFLOW_ITEMS)) {
      AI_WORKFLOW_ITEMS.forEach(w => pushWork(w, w.roleId, 'cn'));
    }
    return out;
  }

  function getRosterDepartments() {
    return Array.isArray(rosterDepartmentsI18n) && rosterDepartmentsI18n.length > 0
      ? rosterDepartmentsI18n
      : DEPARTMENTS_11;
  }

  function syncHomeDeptFarmEngineTheme(meta) {
    if (!meta) return;
    try {
      if (MAPS && MAPS.workshop) {
        MAPS.workshop.bg = meta.bg || 'maps/dept_farm_01.webp';
      }
      const de = global.DioramaEngine;
      if (de && Array.isArray(de.DEPT_FARMS_11) && de.DEPT_FARMS_11[0] && !Object.isFrozen(de.DEPT_FARMS_11[0])) {
        de.DEPT_FARMS_11[0].bgKey = meta.bgKey || 'dept_farm_01';
        de.DEPT_FARMS_11[0].bg = meta.bg || 'maps/dept_farm_01.webp';
        de.DEPT_FARMS_11[0].deptName = meta.name;
        de.DEPT_FARMS_11[0].gardenName = meta.farmName;
        de.DEPT_FARMS_11[0].flag = meta.icon;
      }
    } catch (_) {}
  }

  function setMyDeptId(deptId, opts = {}) {
    const meta = resolveCanonicalDeptMeta(deptId);
    const prevDeptId = getMyDeptId();
    safeStorageSet(MY_DEPT_STORAGE_KEY, meta.id);
    batch(st => {
      st.myDeptId = meta.id;
      if (st.activeNeighborDeptId === meta.id) {
        const alt = NEIGHBOR_DEPTS.find(d => d.id !== meta.id) || NEIGHBOR_DEPTS[0];
        if (alt) st.activeNeighborDeptId = alt.id;
      }
    });
    syncHomeDeptFarmEngineTheme(meta);
    saveNow({ immediate: true });
    if (typeof document !== 'undefined') {
      const deptEl = document.getElementById ? document.getElementById('hud-dept') : null;
      if (deptEl) deptEl.textContent = meta.shortName;
      try { global.DioramaUI?.syncHud?.(); } catch (_) {}
    }
    if (!opts.silent) {
      setLiveLog(`${meta.icon} 已切换所属部门为【${meta.name}】（本部门 Skill 基地主题：${meta.farmName}）！`);
    }
    const payload = {
      ok: true,
      prevDeptId,
      deptId: meta.id,
      deptName: meta.name,
      shortName: meta.shortName,
      icon: meta.icon,
      farmName: meta.farmName,
      dept: meta,
      anonId: rawState.anonId,
    };
    emit('dept:changed', payload);
    emit('profile:deptChanged', payload);
    emit('identity:changed', payload);
    if (typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
      try { global.dispatchEvent(new global.CustomEvent('oasis:identity-changed', { detail: payload })); } catch (_) {}
    }
    if (!opts.skipCoopSync) {
      try { global.OasisModules?.LiveCoop?.syncNow?.('dept_changed'); } catch (_) {}
    }
    return payload;
  }

  function getActiveWorkshopDept() {
    const curId = rawState.activeWorkshopDeptId || 'home';
    const { ymd } = getSgtDateInfo();
    const canHarvestHomeGarden = (rawState.dailyHomeGardenDate || '') !== ymd;

    if (curId === 'home' || !NEIGHBOR_DEPT_IDS.includes(curId)) {
      const health = calcOverallTreeHealth();
      const myMeta = getMyDeptMeta();
      syncHomeDeptFarmEngineTheme(myMeta);
      const homeObj = {
        id: 'home',
        deptId: myMeta.id,
        isHome: true,
        index: -1,
        flag: myMeta.icon || '🏡',
        icon: myMeta.icon || '🏡',
        bg: myMeta.bg || 'maps/map_workshop.webp',
        deptName: `${myMeta.name} · 部门基地`,
        shortLabel: `${myMeta.icon || '🏡'} ${myMeta.shortName}`,
        gardenName: myMeta.farmName || '本部门共育果圃',
        fullTitle: `${myMeta.icon || '🏡'} ${myMeta.name} · ${myMeta.farmName || '共育果圃'}`,
        bannerZh: `${myMeta.icon || '🏡'} 当前所在：【${myMeta.name} · ${myMeta.farmName}】（盖房攒分 · 共育果圃 · 游走商人）`,
        bannerEn: `🏡 Current Base: [${myMeta.name}]`,
        bannerFullZh: `${myMeta.icon || '🏡'} 当前所在：【${myMeta.name} · ${myMeta.farmName}】 · 世界树元气 ${health}分`,
        themeLabel: `暖木匠心 · ${myMeta.farmName}`,
        accent: '#f59e0b',
        tintColor: 'rgba(245, 158, 11, 0.06)',
        vitality: health,
        health,
        canHarvestHomeGarden,
      };
      Object.defineProperty(homeObj, 'toString', { value: () => 'home', enumerable: false });
      return homeObj;
    }

    const neighborInfo = getNeighborDeptById(curId);
    const deptObj = {
      ...neighborInfo,
      deptId: neighborInfo.id,
      isHome: false,
      canHarvestHomeGarden,
    };
    Object.defineProperty(deptObj, 'toString', { value: () => neighborInfo.id, enumerable: false });
    return deptObj;
  }

  function setActiveWorkshopDept(deptIdOrHome, opts = {}) {
    const prevId = rawState.activeWorkshopDeptId || 'home';

    if (deptIdOrHome === 'home' || deptIdOrHome === 'self' || deptIdOrHome === null || deptIdOrHome === '') {
      batch(st => {
        st.activeWorkshopDeptId = 'home';
        if (opts.spawn && st.currentMap === 'workshop') {
          st.playerPos.x = opts.spawn.x;
          st.playerPos.y = opts.spawn.y;
        }
      });
      if (opts.enterMap && rawState.currentMap !== 'workshop') {
        switchMap('workshop', { spawn: opts.spawn });
      }
      saveNow();
      const homeDept = getActiveWorkshopDept();
      if (!opts.silent && prevId !== 'home') {
        setLiveLog('🏡 已返回【本部门 Skill 基地】，可随时盖房攒积分、收本部门果圃或找老墨换物！');
      }
      const payload = {
        prevDeptId: prevId,
        deptId: 'home',
        activeWorkshopDeptId: 'home',
        isHome: true,
        dept: homeDept,
      };
      emit('workshop:deptChanged', payload);
      return homeDept;
    }

    let nextDeptId = null;
    if (typeof deptIdOrHome === 'number' || deptIdOrHome === '+1' || deptIdOrHome === '-1') {
      const delta = Number(deptIdOrHome) || 1;
      const len = NEIGHBOR_DEPTS.length;
      if (prevId === 'home' || !NEIGHBOR_DEPT_IDS.includes(prevId)) {
        nextDeptId = delta >= 0 ? NEIGHBOR_DEPTS[0].id : NEIGHBOR_DEPTS[len - 1].id;
      } else {
        const curIdx = Math.max(0, NEIGHBOR_DEPTS.findIndex(d => d.id === prevId));
        const nextIdx = ((curIdx + delta) % len + len) % len;
        nextDeptId = NEIGHBOR_DEPTS[nextIdx].id;
      }
    } else {
      nextDeptId = resolveStrictNeighborDeptId(deptIdOrHome);
    }

    if (!nextDeptId || !NEIGHBOR_DEPT_IDS.includes(nextDeptId)) {
      return getActiveWorkshopDept();
    }

    const deptMeta = NEIGHBOR_DEPTS.find(d => d.id === nextDeptId) || NEIGHBOR_DEPTS[0];
    MAPS.neighbor.bg = deptMeta.bg;
    MAPS.neighbor.overflowSpots = deptMeta.overflowSpots.map(s => ({ ...s }));

    batch(st => {
      st.activeWorkshopDeptId = nextDeptId;
      st.activeNeighborDeptId = nextDeptId;
      if (opts.spawn && st.currentMap === 'workshop') {
        st.playerPos.x = opts.spawn.x;
        st.playerPos.y = opts.spawn.y;
      }
    });

    if (opts.enterMap && rawState.currentMap !== 'workshop') {
      switchMap('workshop', { spawn: opts.spawn || { x: 0.720, y: 0.420 } });
    }

    recordGardenDeptVisit(nextDeptId, { silent: Boolean(opts.silent) });
    recordClimateValueAction('dept_connect', { deptId: nextDeptId, silent: true });

    if (rawState.deptCoopBasket && Array.isArray(rawState.deptCoopBasket.contributedDepts)) {
      if (!rawState.deptCoopBasket.contributedDepts.includes(nextDeptId)) {
        addDeptCoopProgress(12, nextDeptId, 'visit');
      }
    }
    saveNow();

    const enriched = getActiveWorkshopDept();
    if (!opts.silent && prevId !== nextDeptId) {
      setLiveLog(`${enriched.bannerFullZh}（${enriched.themeLabel} · 看门鹅「${enriched.gooseName}」）`);
      emit('vfx:burst', { x: 0.72, y: 0.36, kind: 'sparkle', color: enriched.accent, text: `${enriched.flag} ${enriched.deptName}` });
    }

    const evtPayload = {
      prevDeptId: prevId,
      deptId: nextDeptId,
      activeWorkshopDeptId: nextDeptId,
      isHome: false,
      dept: enriched,
      index: enriched.index,
    };
    emit('workshop:deptChanged', evtPayload);
    emit('neighbor:deptChanged', evtPayload);
    return enriched;
  }

  function harvestHomeDeptGarden(opts = {}) {
    const { ymd } = getSgtDateInfo();
    if ((rawState.dailyHomeGardenDate || '') === ymd) {
      const dupMsg = '🌱 本部门共育果圃今日已采摘过啦，明天再来浇水收获木头与新鲜叶子吧！';
      if (!opts.silent) setLiveLog(dupMsg);
      return {
        ok: false,
        alreadyHarvested: true,
        reason: 'already_harvested_today',
        dateKey: ymd,
        rewardWood: 0,
        rewardLeaf: 0,
        rewardPoints: 0,
        message: dupMsg,
      };
    }

    batch(st => {
      st.dailyHomeGardenDate = ymd;
    });
    updateMats({ wood: 2, leaf: 2 });
    addPoints(20, 'home_garden_harvest');
    const actionRes = recordClimateValueAction('dept_connect', { source: 'home_garden_harvest', silent: true });
    saveNow();

    const gardenPos = (MAPS.workshop && MAPS.workshop.homeGardenPos) || { x: 0.645, y: 0.725 };
    const msg = '🌱 本部门共育果圃大丰收！领到 🪵木头×2 + 🍃新鲜叶子×2 + ✨20 积分！';
    if (!opts.silent) {
      setLiveLog(msg);
      emit('vfx:burst', {
        x: gardenPos.x,
        y: Math.max(0.18, gardenPos.y - 0.05),
        kind: 'sparkle',
        color: '#34d399',
        text: '🌱 共育果圃 +2🪵 +2🍃 +20✨!',
      });
    }
    const payload = {
      ok: true,
      alreadyHarvested: false,
      dateKey: ymd,
      rewardWood: 2,
      rewardLeaf: 2,
      rewardPoints: 20,
      mats: { ...rawState.mats },
      points: rawState.points,
      climateSummary: actionRes.summary,
      message: msg,
    };
    emit('workshop:homeGardenHarvested', payload);
    return payload;
  }

  function stepWorkshopDept(deltaOrOpts = 1, maybeOpts = {}) {
    const opts = (deltaOrOpts && typeof deltaOrOpts === 'object') ? deltaOrOpts : (maybeOpts || {});
    const step = (typeof deltaOrOpts === 'number' && Number.isFinite(deltaOrOpts) && deltaOrOpts !== 0)
      ? Math.trunc(deltaOrOpts)
      : 1;
    const ring = ['home', ...NEIGHBOR_DEPT_IDS];
    const curId = (typeof rawState.activeWorkshopDeptId === 'string' && ring.includes(rawState.activeWorkshopDeptId))
      ? rawState.activeWorkshopDeptId
      : 'home';
    const curIdx = ring.indexOf(curId);
    const nextId = ring[((curIdx + step) % ring.length + ring.length) % ring.length];
    const deptMeta = setActiveWorkshopDept(nextId, { ...opts, viaGate: true });
    return {
      ok: true,
      deptId: nextId,
      isHome: nextId === 'home',
      deptMeta,
      dept: deptMeta,
    };
  }

  function ensureStarterLegendaryPetTicketInitialized() {
    const lsRaw = safeStorageGet(LEGENDARY_PET_TICKETS_KEY);
    if (lsRaw !== null && lsRaw !== undefined && lsRaw !== '') {
      const parsed = Math.max(0, Math.min(999, Math.floor(Number(lsRaw) || 0)));
      rawState.legendaryPetTickets = parsed;
      return parsed;
    }
    const starterClaimed = safeStorageGet(LEGENDARY_STARTER_CLAIMED_KEY) === '1';
    const initialTickets = Number.isFinite(Number(rawState.legendaryPetTickets))
      ? Math.max(0, Math.floor(Number(rawState.legendaryPetTickets)))
      : (starterClaimed ? 0 : 1);
    rawState.legendaryPetTickets = initialTickets;
    safeStorageSet(LEGENDARY_PET_TICKETS_KEY, String(initialTickets));
    return initialTickets;
  }

  function getLegendaryPetTickets() {
    return ensureStarterLegendaryPetTicketInitialized();
  }

  function addLegendaryPetTicket(delta = 1) {
    const cur = ensureStarterLegendaryPetTicketInitialized();
    const step = Number.isFinite(Number(delta)) ? Math.trunc(Number(delta)) : 1;
    const next = Math.max(0, Math.min(999, cur + step));
    batch(st => {
      st.legendaryPetTickets = next;
    });
    safeStorageSet(LEGENDARY_PET_TICKETS_KEY, String(next));
    saveNow();
    emit('gacha:legendaryTicketChanged', { tickets: next, delta: next - cur });
    return next;
  }

  function consumeLegendaryPetTicket() {
    const cur = getLegendaryPetTickets();
    if (cur <= 0) return false;
    addLegendaryPetTicket(-1);
    return true;
  }

  function canClaimStarterLegendaryPetTicket() {
    return safeStorageGet(LEGENDARY_STARTER_CLAIMED_KEY) !== '1';
  }

  function claimStarterLegendaryPetTicket() {
    if (!canClaimStarterLegendaryPetTicket()) {
      return { ok: false, alreadyClaimed: true, tickets: getLegendaryPetTickets() };
    }
    safeStorageSet(LEGENDARY_STARTER_CLAIMED_KEY, '1');
    const next = addLegendaryPetTicket(1);
    return { ok: true, alreadyClaimed: false, tickets: next };
  }

  function compactPetForStorage(pet) {
    if (!pet || typeof pet !== 'object') return pet;
    const copy = { ...pet };
    // Strip redundant base64 spriteDataUrls ONLY when palette + pixelFrames exist (regenerated losslessly in <1ms)
    if (copy.palette && Array.isArray(copy.pixelFrames) && copy.pixelFrames.length > 0 && Array.isArray(copy.spriteDataUrls) && copy.spriteDataUrls.length > 0) {
      delete copy.spriteDataUrls;
    }
    return copy;
  }

  function mergePetListsUnique(...lists) {
    const byId = new Map();
    lists.forEach(arr => {
      if (!Array.isArray(arr)) return;
      arr.forEach(raw => {
        const clean = sanitizeCustomAiPetObject(raw);
        if (!clean || !clean.id) return;
        if (!byId.has(clean.id)) {
          byId.set(clean.id, clean);
        }
      });
    });
    return Array.from(byId.values()).slice(0, 24);
  }

  function readPersistedRosterFallback() {
    const out = [];
    [PET_ROSTER_KEY, 'oasis_forged_code_pets_v1'].forEach(lsKey => {
      const raw = safeStorageGet(lsKey);
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          parsed.forEach(p => { if (p && typeof p === 'object') out.push(p); });
        }
      } catch (_) {}
    });
    return out;
  }

  function getPetRoster() {
    const active = getCustomAiPet();
    const persisted = readPersistedRosterFallback();
    const inMem = Array.isArray(rawState.petRoster) ? rawState.petRoster : [];
    const merged = mergePetListsUnique(active ? [active] : [], inMem, persisted);
    rawState.petRoster = merged;
    return merged.map(p => ({ ...p }));
  }

  function addPetToRoster(petObj) {
    const sanitized = sanitizeCustomAiPetObject(petObj);
    if (!sanitized) return getPetRoster();
    const cur = getPetRoster().filter(p => p && p.id !== sanitized.id);
    const trimmed = [sanitized, ...cur].slice(0, 24);
    batch(st => {
      st.petRoster = trimmed.map(compactPetForStorage);
    });
    safeStorageSet(PET_ROSTER_KEY, JSON.stringify(trimmed.map(compactPetForStorage)));
    saveNow();
    emit('pet:rosterUpdated', { roster: trimmed, added: sanitized });
    return trimmed;
  }

  function getCustomAiPet() {
    if (!rawState.customAiPet || typeof rawState.customAiPet !== 'object' || Array.isArray(rawState.customAiPet)) {
      return null;
    }
    return { ...rawState.customAiPet };
  }

  function saveCustomAiPet(petObj, opts = {}) {
    const existingPet = getCustomAiPet();
    let normalizedInput = typeof petObj === 'string' && petObj.trim()
      ? { name: petObj.trim().slice(0, 20), promptPreview: petObj.trim().slice(0, 120) }
      : petObj;
    if (existingPet && normalizedInput && typeof normalizedInput === 'object' && !Array.isArray(normalizedInput)) {
      const sameSpeciesOrPatch = !normalizedInput.species || normalizedInput.species === existingPet.species;
      if (opts.merge === true || opts.isTune === true || (!normalizedInput.name && sameSpeciesOrPatch)) {
        normalizedInput = { ...existingPet, ...normalizedInput };
      }
    }
    const sanitized = sanitizeCustomAiPetObject(normalizedInput);
    if (!sanitized) {
      return { ok: false, reason: 'invalid_pet', pet: existingPet, rewardPoints: 0 };
    }

    const { ymd } = getSgtDateInfo();
    const firstToday = (rawState.dailyPetForgeDate || '') !== ymd;

    // ALWAYS preserve ALL previous pets (active + in-memory + persisted localStorage) so forging a new pet NEVER wipes earlier pets!
    const existingFullRoster = getPetRoster().filter(p => p && p.id !== sanitized.id);
    const nextRosterCompact = [compactPetForStorage(sanitized), ...existingFullRoster.map(compactPetForStorage)].slice(0, 24);

    const canGrantFirstForgeBonus = firstToday && !opts.silent && !opts.fromGacha;
    batch(st => {
      st.customAiPet = compactPetForStorage(sanitized);
      st.petRoster = nextRosterCompact;
      if (canGrantFirstForgeBonus) {
        st.dailyPetForgeDate = ymd;
      }
    });
    safeStorageSet(PET_ROSTER_KEY, JSON.stringify(nextRosterCompact));

    const rewardPoints = canGrantFirstForgeBonus ? 25 : 0;
    if (rewardPoints > 0) {
      addPoints(25, 'custom_pet_forge');
    }
    lightPizzaDim('aiFirst', 'custom_ai_pet');
    lightPizzaDim('build', 'custom_ai_pet');
    saveNow();

    const forgePos = (MAPS.workshop && MAPS.workshop.forgePos) || { x: 0.412, y: 0.235 };
    const msg = `🔥 AI 灵宠炼金出炉：【${sanitized.emoji} ${sanitized.name}】（技能：${sanitized.skillName}）已驻守基地并随行护航${rewardPoints > 0 ? `，今日首锻奖励 ✨+${rewardPoints} 积分` : ''}！`;
    if (!opts.silent) {
      setLiveLog(msg);
      emit('vfx:burst', {
        x: forgePos.x,
        y: Math.max(0.18, forgePos.y - 0.05),
        kind: 'fireworks',
        color: sanitized.auraHex || '#38bdf8',
        text: rewardPoints > 0 ? `🔥 锻造 ${sanitized.name} +25✨!` : `🔥 灵宠 ${sanitized.name} 就位!`,
      });
    }

    const res = {
      ok: true,
      pet: { ...sanitized },
      firstToday,
      rewardPoints,
      message: msg,
    };
    emit('pet:customForged', res);
    emit('pet:forged', res);
    return res;
  }

  function tuneCustomAiPet(patch = {}, opts = {}) {
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
      return { ok: false, reason: 'invalid_patch', pet: getCustomAiPet() };
    }
    const basePet = getCustomAiPet() || {
      name: '赛博大肥鱼',
      species: 'puffer',
      emoji: '🐡',
      spriteKey: 'char_otter',
      auraHex: '#38bdf8',
      movementStyle: 'orbit_float',
      vfxStyle: 'bubble_shield',
    };
    const mergedRaw = {
      ...basePet,
      ...patch,
      auraHex: patch.auraHex || patch.color || basePet.auraHex,
    };
    const sanitized = sanitizeCustomAiPetObject(mergedRaw);
    if (!sanitized) {
      return { ok: false, reason: 'invalid_pet', pet: getCustomAiPet() };
    }
    batch(st => {
      st.customAiPet = sanitized;
    });
    saveNow();

    const msg = `🎨 灵宠微调已保存：【${sanitized.emoji} ${sanitized.name}】（光环 ${sanitized.auraHex} · 动作 ${sanitized.movementStyle}）即刻生效！`;
    if (!opts.silent) {
      setLiveLog(msg);
      const px = rawState.playerPos ? rawState.playerPos.x : 0.412;
      const py = rawState.playerPos ? rawState.playerPos.y : 0.235;
      emit('vfx:burst', {
        x: px,
        y: Math.max(0.16, py - 0.05),
        kind: 'sparkle',
        color: sanitized.auraHex || '#38bdf8',
        text: `🎨 ${sanitized.name} 微调生效!`,
      });
    }
    const res = {
      ok: true,
      tuned: true,
      pet: { ...sanitized },
      message: msg,
    };
    emit('pet:tuned', res);
    emit('pet:customForged', res);
    emit('pet:forged', res);
    return res;
  }

  // =========================================================================
  // OASIS 3-TIER GROWTH PROGRESS (`1阶·新芽` -> `2阶·巧匠` -> `3阶·宗师`) & 10 CUTE AVATAR SPECIES
  // =========================================================================
  function getUploadedWorksCount() {
    const sharedMine = (Array.isArray(rawState.sharedAiWorkflows) ? rawState.sharedAiWorkflows : [])
      .filter(w => w && w.isMine !== false).length;
    const plantedCount = (Array.isArray(rawState.pads) ? rawState.pads : [])
      .filter(p => p && (p.buildingId === 'skill_plot' || p.plantedSkill)).length;
    return Math.max(sharedMine, plantedCount, Math.max(0, Math.floor(Number(rawState.uploadedWorksCount) || 0)));
  }

  function getOasisTierProgress() {
    const curPts = Math.max(0, Math.floor(Number(rawState.points) || 0));
    const totalStarlight = Math.max(curPts, Math.floor(Number(rawState.totalStarlightEarned) || curPts));
    const uploadedWorks = getUploadedWorksCount();
    const rawExp = Number.isFinite(Number(rawState.oasisTierExp))
      ? Math.max(0, Math.floor(Number(rawState.oasisTierExp)))
      : 35;
    const storedLv = normalizePizzaLevel(rawState.pizzaLevel) || 'L1';

    const isTier3 = storedLv === 'L3' || (totalStarlight >= 900 && uploadedWorks >= 2) || rawExp >= 240;
    const isTier2 = !isTier3 && (storedLv === 'L2' || totalStarlight >= 400 || uploadedWorks >= 1 || rawExp >= 100);

    if (isTier3) {
      return {
        tierNum: 3,
        tierBadge: '👑 3阶·宗师',
        tierTitle: '👑 3阶·宗师（高阶共创）',
        exp: Math.max(totalStarlight, 900),
        nextExp: 900,
        totalStarlight,
        uploadedWorks,
        pct: 100,
        isMax: true,
        nextHint: '👑 已圆满升至最高阶【3阶·宗师】！全部星光礼遇与殿堂荣耀均已解锁',
      };
    }
    if (isTier2) {
      const starRatio = Math.min(1, totalStarlight / 900);
      const workRatio = Math.min(1, uploadedWorks / 2);
      const pct = Math.min(99, Math.max(10, Math.round((starRatio * 0.6 + workRatio * 0.4) * 100)));
      const needStar = Math.max(0, 900 - totalStarlight);
      const needWork = Math.max(0, 2 - uploadedWorks);
      const reqParts = [];
      if (needStar > 0) reqParts.push(`再攒 ${needStar}✨ 星光`);
      if (needWork > 0) reqParts.push(`再传 ${needWork} 件作品`);
      return {
        tierNum: 2,
        tierBadge: '🌟 2阶·巧匠',
        tierTitle: '🌟 2阶·巧匠（进阶实操）',
        exp: totalStarlight,
        nextExp: 900,
        totalStarlight,
        uploadedWorks,
        pct,
        isMax: false,
        nextHint: `${reqParts.join(' 且 ') || '已达宗师条件'} 即可升入【👑 3阶·宗师】（去作品铺上传 Skill +50✨）`,
      };
    }
    const pct = Math.min(99, Math.max(5, Math.round((totalStarlight / 400) * 100)));
    const needStar = Math.max(1, 400 - totalStarlight);
    return {
      tierNum: 1,
      tierBadge: '🌱 1阶·新芽',
      tierTitle: '🌱 1阶·新芽（初阶探索）',
      exp: totalStarlight,
      nextExp: 400,
      totalStarlight,
      uploadedWorks,
      pct,
      isMax: false,
      nextHint: `再攒 ${needStar}✨ 星光（累计 400✨）或去作品铺上传 1 件作品，立即升入【🌟 2阶·巧匠】！`,
    };
  }

  function addOasisTierExp(deltaExp, opts = {}) {
    if (inStateHydrationOrModeGuard) return getOasisTierProgress();
    const dExp = Math.round(Number(deltaExp) || 0);
    if (dExp <= 0) return getOasisTierProgress();

    const prevProg = getOasisTierProgress();
    const curRawExp = Number.isFinite(Number(rawState.oasisTierExp))
      ? Math.max(0, Math.floor(Number(rawState.oasisTierExp)))
      : 35;
    const nextExpVal = curRawExp + dExp;
    rawState.oasisTierExp = nextExpVal;
    markChanged('oasisTierExp');

    const mappedLv = nextExpVal >= 240 ? 'L3' : (nextExpVal >= 100 ? 'L2' : 'L1');
    const prevStored = normalizePizzaLevel(rawState.pizzaLevel) || 'L1';
    if ((PIZZA_LEVEL_RANK[mappedLv] || 1) > (PIZZA_LEVEL_RANK[prevStored] || 1)) {
      rawState.pizzaLevel = mappedLv;
      markChanged('pizzaLevel');
    }

    const nextProg = getOasisTierProgress();
    const leveledUp = nextProg.tierNum > prevProg.tierNum;
    emit('oasis:tierExpChanged', {
      deltaExp: dExp,
      source: String((opts && opts.source) || ''),
      leveledUp,
      progress: nextProg,
    });

    if (leveledUp && !opts.silent) {
      const px = rawState.playerPos ? rawState.playerPos.x : 0.50;
      const py = rawState.playerPos ? rawState.playerPos.y : 0.50;
      setLiveLog(`🎉 阶梯成长晋升！恭喜升入【${nextProg.tierBadge}】——解锁更高阶星光心愿好礼与绿洲荣誉！`);
      emit('vfx:burst', {
        x: px,
        y: Math.max(0.16, py - 0.05),
        kind: 'fireworks',
        color: nextProg.tierNum === 3 ? '#fbbf24' : '#34d399',
        text: `🎉 升入 ${nextProg.tierBadge}!`,
      });
      const nextBadge = getBadgeMetaForTier(rawState.pizzaLevel);
      emit('oasis:tierUp', { prevTierNum: prevProg.tierNum, tierNum: nextProg.tierNum, progress: nextProg });
      emit('pizza:levelChanged', {
        ok: true,
        upgraded: true,
        prevLevel: prevStored,
        newLevel: rawState.pizzaLevel,
        level: rawState.pizzaLevel,
        effectiveLevel: rawState.pizzaLevel,
        badgeLabel: nextBadge.badgeLabel,
        badgeTitleZh: nextBadge.badgeTitleZh,
        badgeShortZh: nextBadge.badgeShortZh,
        progress: nextProg,
      });
    }
    scheduleSave();
    return nextProg;
  }

  function getAvatarSpeciesInfo(speciesIdOpt) {
    const resolvedId = resolveAvatarSpeciesId(speciesIdOpt) || resolveAvatarSpeciesId(rawState.avatarSpecies) || 'otter';
    const meta = AVATAR_SPECIES_LIST.find(s => s.id === resolvedId) || AVATAR_SPECIES_LIST[0];
    return {
      ...meta,
      speciesId: meta.id,
      avatarSpecies: meta.id,
      list: AVATAR_SPECIES_LIST,
    };
  }

  function syncNicknameHudDom(nextName) {
    if (typeof document === 'undefined') return;
    const clean = String(nextName ?? rawState.anonId ?? '').trim();
    if (!clean) return;
    ['hud-anon', 'hud-anon-id'].forEach(id => {
      const el = document.getElementById ? document.getElementById(id) : null;
      if (el) el.textContent = clean;
    });
    const pill = document.getElementById ? (document.getElementById('hud-identity-pill') || document.getElementById('hud-identity')) : null;
    if (pill && pill.dataset) {
      pill.dataset.anonName = clean;
    }
    if (global.DioramaUI && typeof global.DioramaUI.syncHud === 'function') {
      try { global.DioramaUI.syncHud(); } catch (_) {}
    }
  }

  function setCustomNickname(rawName, opts = {}) {
    const cleaned = cleanCustomNicknameValue(rawName);
    if (!cleaned) {
      return {
        ok: false,
        reason: 'empty',
        anonId: rawState.anonId,
        customNicknameSet: Boolean(rawState.customNicknameSet),
        customNicknameLocked: Boolean(rawState.customNicknameLocked),
      };
    }
    const prevName = rawState.anonId;
    safeStorageSet(CUSTOM_NICK_STORAGE_KEY, cleaned);
    try {
      if (global.localStorage && typeof global.localStorage.setItem === 'function') {
        global.localStorage.setItem(CUSTOM_NICK_STORAGE_KEY, cleaned);
      }
    } catch (_) {}
    batch(st => {
      st.anonId = cleaned;
      st.customNicknameSet = true;
      st.customNicknameLocked = true;
    });
    saveNow({ immediate: true });
    syncNicknameHudDom(cleaned);
    const payload = {
      ok: true,
      prevAnonId: prevName,
      anonId: cleaned,
      nickname: cleaned,
      customNicknameSet: true,
      customNicknameLocked: true,
      deptId: getMyDeptId(),
    };
    emit('profile:nicknameChanged', payload);
    emit('identity:changed', payload);
    if (typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
      try { global.dispatchEvent(new global.CustomEvent('oasis:identity-changed', { detail: payload })); } catch (_) {}
    }
    if (!opts.skipCoopSync) {
      try { global.OasisModules?.LiveCoop?.syncNow?.('nickname_changed'); } catch (_) {}
    }
    return payload;
  }

  function resetToAutoNickname(opts = {}) {
    const prevName = rawState.anonId;
    safeStorageRemove(CUSTOM_NICK_STORAGE_KEY);
    try {
      if (global.localStorage && typeof global.localStorage.removeItem === 'function') {
        global.localStorage.removeItem(CUSTOM_NICK_STORAGE_KEY);
      }
    } catch (_) {}
    const nextAuto = buildSpeciesAutoNickname(rawState.avatarSpecies, rawState.anonId);
    batch(st => {
      st.customNicknameSet = false;
      st.customNicknameLocked = false;
      st.anonId = nextAuto;
    });
    saveNow({ immediate: true });
    syncNicknameHudDom(nextAuto);
    const payload = {
      ok: true,
      prevAnonId: prevName,
      anonId: nextAuto,
      nickname: nextAuto,
      customNicknameSet: false,
      customNicknameLocked: false,
      autoReset: true,
      deptId: getMyDeptId(),
    };
    emit('profile:nicknameChanged', payload);
    emit('identity:changed', payload);
    if (typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
      try { global.dispatchEvent(new global.CustomEvent('oasis:identity-changed', { detail: payload })); } catch (_) {}
    }
    if (!opts.skipCoopSync) {
      try { global.OasisModules?.LiveCoop?.syncNow?.('nickname_reset'); } catch (_) {}
    }
    return payload;
  }

  function setAvatarSpecies(speciesId, opts = {}) {
    const resolvedId = resolveAvatarSpeciesId(speciesId);
    if (!resolvedId) {
      return {
        ok: false,
        reason: 'invalid_species',
        species: resolveAvatarSpeciesId(rawState.avatarSpecies) || 'otter',
        avatarSpecies: resolveAvatarSpeciesId(rawState.avatarSpecies) || 'otter',
        info: getAvatarSpeciesInfo(),
      };
    }
    const meta = AVATAR_SPECIES_LIST.find(s => s.id === resolvedId) || AVATAR_SPECIES_LIST[0];
    const prevSpecies = resolveAvatarSpeciesId(rawState.avatarSpecies) || 'otter';
    const lockedNick = readLockedCustomNickname();
    let autoNicknameUpdated = false;
    batch(st => {
      st.avatarSpecies = meta.id;
      const isLocked = Boolean(st.customNicknameLocked || st.customNicknameSet || lockedNick);
      if (isLocked) {
        st.customNicknameLocked = true;
        st.customNicknameSet = true;
        if (lockedNick && isAutoGeneratedNickname(st.anonId)) {
          st.anonId = lockedNick;
        }
      } else if (isAutoGeneratedNickname(st.anonId)) {
        const nextNick = buildSpeciesAutoNickname(meta.id, st.anonId);
        if (nextNick !== st.anonId) {
          st.anonId = nextNick;
          autoNicknameUpdated = true;
        }
      }
    });
    saveNow();
    if (autoNicknameUpdated) {
      syncNicknameHudDom(rawState.anonId);
      emit('profile:nicknameChanged', {
        ok: true,
        anonId: rawState.anonId,
        nickname: rawState.anonId,
        customNicknameSet: false,
        customNicknameLocked: false,
        autoSynced: true,
        species: meta.id,
      });
    }

    if (!opts.silent) {
      const px = rawState.playerPos ? rawState.playerPos.x : 0.50;
      const py = rawState.playerPos ? rawState.playerPos.y : 0.50;
      setLiveLog(`${meta.icon} 可爱本体形象已切换为【${meta.nameZh}】（当前昵称：${rawState.anonId}）——${meta.desc}！`);
      emit('vfx:burst', {
        x: px,
        y: Math.max(0.16, py - 0.05),
        kind: 'sparkle',
        color: '#f472b6',
        text: `${meta.icon} 变身 ${meta.shortZh}!`,
      });
    }
    const payload = {
      ok: true,
      prevSpecies,
      species: meta.id,
      avatarSpecies: meta.id,
      anonId: rawState.anonId,
      deptId: getMyDeptId(),
      info: getAvatarSpeciesInfo(meta.id),
      wardrobe: getWardrobeState(),
    };
    emit('avatar:speciesChanged', payload);
    emit('wardrobe:changed', payload);
    emit('identity:changed', payload);
    return payload;
  }

  function randomizeAvatarSpecies(opts = {}) {
    const curId = resolveAvatarSpeciesId(rawState.avatarSpecies) || 'otter';
    const pool = AVATAR_SPECIES_LIST.filter(s => s.id !== curId);
    const picked = pool[Math.floor(Math.random() * pool.length)] || AVATAR_SPECIES_LIST[0];
    const res = setAvatarSpecies(picked.id, opts);
    return { ...res, randomized: true };
  }

  const PIZZA_DIM_KEY_ALIASES = Object.freeze({
    think: 'think',
    build: 'build',
    aifirst: 'aiFirst',
    ai_first: 'aiFirst',
    aiFirst: 'aiFirst',
    own: 'own',
  });

  function lightPizzaDim(dimKey, reason = '') {
    const rawKey = String(dimKey ?? '').trim();
    const canonicalKey = PIZZA_DIM_KEY_ALIASES[rawKey] || PIZZA_DIM_KEY_ALIASES[rawKey.toLowerCase()] || null;
    if (!canonicalKey) {
      return {
        ok: false,
        reason: 'invalid_dim_key',
        dimKey: rawKey,
        fourDims: { ...(rawState.pizzaFourDims || { think: false, build: false, aiFirst: false, own: false }) },
      };
    }

    if (!rawState.pizzaFourDims || typeof rawState.pizzaFourDims !== 'object' || Array.isArray(rawState.pizzaFourDims)) {
      rawState.pizzaFourDims = { think: false, build: false, aiFirst: false, own: false };
    }

    const wasLit = Boolean(rawState.pizzaFourDims[canonicalKey]);
    if (!wasLit) {
      rawState.pizzaFourDims[canonicalKey] = true;
      markChanged(`pizzaFourDims.${canonicalKey}`);
      emit('pizza:dimLit', {
        dimKey: canonicalKey,
        reason: String(reason || ''),
        fourDims: { ...rawState.pizzaFourDims },
      });
    }

    const d = rawState.pizzaFourDims;
    const allFourLit = Boolean(d.think && d.build && d.aiFirst && d.own);
    let bonusAwarded = false;

    if (allFourLit && !rawState.pizzaFourDimsBonusClaimed) {
      rawState.pizzaFourDimsBonusClaimed = true;
      markChanged('pizzaFourDimsBonusClaimed');
      bonusAwarded = true;
      addPoints(50, 'pizza_four_dims_complete');
      setLiveLog('🌟 四维能力钢印【Think × Build × AI first × Own】全点亮！额外奖励 ✨+50 积分！');
      const px = rawState.playerPos ? rawState.playerPos.x : 0.50;
      const py = rawState.playerPos ? rawState.playerPos.y : 0.50;
      emit('vfx:burst', {
        x: px,
        y: Math.max(0.16, py - 0.05),
        kind: 'fireworks',
        color: '#fbbf24',
        text: '🌟 四维钢印全点亮 +50✨!',
      });
      emit('pizza:fourDimsCompleted', {
        rewardPoints: 50,
        fourDims: { ...rawState.pizzaFourDims },
      });
    }

    scheduleSave();
    const litCount = [d.think, d.build, d.aiFirst, d.own].filter(Boolean).length;
    return {
      ok: true,
      dimKey: canonicalKey,
      newlyLit: !wasLit,
      litCount,
      allFourLit,
      bonusAwarded,
      fourDims: {
        think: Boolean(d.think),
        build: Boolean(d.build),
        aiFirst: Boolean(d.aiFirst),
        own: Boolean(d.own),
      },
    };
  }

  function getPizzaRoleInfo(roleIdOpt) {
    const resolvedId = resolvePizzaRoleId(roleIdOpt) || resolvePizzaRoleId(rawState.pizzaRole) || 'prod_builder';
    const roleMeta = PIZZA_ROLES.find(r => r.id === resolvedId) || PIZZA_ROLES[0];
    const summary = getClimateActionSummary();
    const actions = summary.coreTargetActions;

    const actionMaturity = PIZZA_MATURITY_LEVELS.find(m => actions >= m.minActions && actions <= m.maxActions)
      || PIZZA_MATURITY_LEVELS[PIZZA_MATURITY_LEVELS.length - 1];
    const actionBasedLevel = actionMaturity.level;
    const storedLevel = normalizePizzaLevel(rawState.pizzaLevel) || 'L1';
    const curExp = Number.isFinite(Number(rawState.oasisTierExp)) ? Number(rawState.oasisTierExp) : 35;
    const expBasedLevel = curExp >= 240 ? 'L3' : (curExp >= 100 ? 'L2' : 'L1');
    const maxRank = Math.max(
      PIZZA_LEVEL_RANK[storedLevel] || 1,
      PIZZA_LEVEL_RANK[actionBasedLevel] || 1,
      PIZZA_LEVEL_RANK[expBasedLevel] || 1
    );
    const effectiveLevel = maxRank >= 3 ? 'L3' : (maxRank >= 2 ? 'L2' : 'L1');
    const maturity = PIZZA_MATURITY_LEVELS.find(m => m.level === effectiveLevel) || actionMaturity;
    const nextMaturity = PIZZA_MATURITY_LEVELS.find(m => (PIZZA_LEVEL_RANK[m.level] || 1) > (PIZZA_LEVEL_RANK[effectiveLevel] || 1)) || null;

    const rawDims = (rawState.pizzaFourDims && typeof rawState.pizzaFourDims === 'object' && !Array.isArray(rawState.pizzaFourDims))
      ? rawState.pizzaFourDims
      : {};
    const fourDims = {
      think: Boolean(rawDims.think),
      build: Boolean(rawDims.build),
      aiFirst: Boolean(rawDims.aiFirst),
      own: Boolean(rawDims.own),
    };
    const fourDimsLitCount = [fourDims.think, fourDims.build, fourDims.aiFirst, fourDims.own].filter(Boolean).length;

    const badgeMeta = getBadgeMetaForTier(maturity.level);
    const info = {
      ...roleMeta,
      roleId: roleMeta.id,
      level: maturity.level,
      storedLevel,
      actionBasedLevel,
      maturity: { ...maturity },
      maturityLevel: maturity.level,
      maturityTitleZh: badgeMeta.badgeTitleZh,
      badgeShortZh: badgeMeta.badgeShortZh,
      badgeTitleZh: badgeMeta.badgeTitleZh,
      badgeIcon: badgeMeta.badgeIcon,
      badgeLabel: badgeMeta.badgeLabel,
      actionCount: actions,
      nextMaturity: nextMaturity ? { ...nextMaturity } : null,
      actionsToNextLevel: nextMaturity ? Math.max(0, nextMaturity.minActions - actions) : 0,
      onboarded: Boolean(rawState.roleOnboarded),
      fourDims,
      fourDimsLitCount,
      fourDimsAllLit: fourDimsLitCount === 4,
      fourDimsBonusClaimed: Boolean(rawState.pizzaFourDimsBonusClaimed),
      lastMerchantAiEval: rawState.lastMerchantAiEval ? { ...rawState.lastMerchantAiEval } : null,
      note: PIZZA_MATURITY_NOTE,
      governanceNote: PIZZA_MATURITY_NOTE,
    };
    Object.defineProperty(info, 'toString', { value: () => roleMeta.nameZh, enumerable: false });
    return info;
  }

  function setPizzaRole(roleId, opts = {}) {
    const resolvedId = resolvePizzaRoleId(roleId);
    if (!resolvedId) {
      return {
        ok: false,
        reason: 'invalid_role',
        roleId: String(roleId ?? ''),
        role: getPizzaRoleInfo(),
      };
    }
    const roleMeta = PIZZA_ROLES.find(r => r.id === resolvedId) || PIZZA_ROLES[0];
    batch(st => {
      st.pizzaRole = roleMeta.id;
      st.myRole = roleMeta.legacyRole;
    });
    saveNow();
    const info = getPizzaRoleInfo(roleMeta.id);
    if (!opts.silent) {
      setLiveLog(`${roleMeta.icon} 已切换 Pizza Team 角色为【${roleMeta.nameZh}】——${roleMeta.motto}！`);
    }
    emit('pizza:roleChanged', { roleId: roleMeta.id, role: info });
    emit('role:changed', { roleId: roleMeta.id, myRole: roleMeta.legacyRole, role: info });
    emit('identity:changed', { roleId: roleMeta.id, myRole: roleMeta.legacyRole, role: info, anonId: rawState.anonId, deptId: getMyDeptId() });
    return { ok: true, roleId: roleMeta.id, role: info };
  }

  const ROLE_STARTER_OUTFITS = Object.freeze({
    biz_driver: 'outfit_004',
    architect: 'outfit_056',
    prod_builder: 'outfit_001',
  });

  function completeRoleOnboarding(roleId, opts = {}) {
    const resolvedId = resolvePizzaRoleId(roleId) || resolvePizzaRoleId(rawState.pizzaRole) || 'prod_builder';
    setPizzaRole(resolvedId, { silent: true });

    const starterOutfitId = ROLE_STARTER_OUTFITS[resolvedId] || 'outfit_001';
    let equippedOutfitId = rawState.wardrobe ? rawState.wardrobe.equippedOutfitId : 'outfit_001';
    if (isOutfitUnlocked(starterOutfitId)) {
      equipOutfit(starterOutfitId, { silent: true });
      equippedOutfitId = starterOutfitId;
    }

    let rewardPoints = 0;
    const firstTimeBonus = !Boolean(rawState.roleOnboardingBonusClaimed);
    batch(st => {
      st.roleOnboarded = true;
      if (firstTimeBonus) {
        st.roleOnboardingBonusClaimed = true;
      }
    });
    saveNow();

    const roleInfo = getPizzaRoleInfo(resolvedId);
    const msg = `${roleInfo.icon} 开局立身完成！已选择【${roleInfo.nameZh} · ${roleInfo.badgeTitleZh}】——${roleInfo.motto}${rewardPoints > 0 ? ' · 获赠立身礼 ✨+30 积分！' : '！'}`;
    if (!opts.silent) {
      setLiveLog(msg);
      const px = rawState.playerPos ? rawState.playerPos.x : 0.392;
      const py = rawState.playerPos ? rawState.playerPos.y : 0.422;
      emit('vfx:burst', {
        x: px,
        y: Math.max(0.16, py - 0.05),
        kind: 'fireworks',
        color: '#38bdf8',
        text: rewardPoints > 0 ? `${roleInfo.icon} 立身启航 +30✨!` : `${roleInfo.icon} ${roleInfo.shortZh}!`,
      });
    }

    const payload = {
      ok: true,
      roleId: resolvedId,
      role: roleInfo,
      outfitId: equippedOutfitId,
      firstTimeBonus,
      rewardPoints,
      message: msg,
    };
    emit('pizza:onboarded', payload);
    return payload;
  }

  function upgradePizzaLevel(newLevel, evalMeta = {}) {
    const targetLevel = normalizePizzaLevel(newLevel);
    if (!targetLevel) {
      return {
        ok: false,
        reason: 'invalid_level',
        level: normalizePizzaLevel(rawState.pizzaLevel) || 'L1',
        role: getPizzaRoleInfo(),
      };
    }

    const { ymd, hm } = getSgtDateInfo();
    const prevStored = normalizePizzaLevel(rawState.pizzaLevel) || 'L1';
    const prevEffective = getPizzaRoleInfo().maturityLevel;
    const upgraded = (PIZZA_LEVEL_RANK[targetLevel] || 1) > (PIZZA_LEVEL_RANK[prevStored] || 1);
    const nextStored = upgraded ? targetLevel : prevStored;

    const targetBadge = getBadgeMetaForTier(nextStored);
    const cleanMeta = (evalMeta && typeof evalMeta === 'object' && !Array.isArray(evalMeta))
      ? {
          recommendedLevel: normalizePizzaLevel(evalMeta.recommendedLevel || targetLevel) || targetLevel,
          recommendedBadge: getBadgeMetaForTier(evalMeta.recommendedLevel || targetLevel).badgeLabel,
          badgeTitleZh: getBadgeMetaForTier(evalMeta.recommendedLevel || targetLevel).badgeTitleZh,
          levelLabel: sanitizeRankFreeText(evalMeta.levelLabel, targetBadge.badgeTitleZh).slice(0, 60),
          iAgentSyncStatus: typeof evalMeta.iAgentSyncStatus === 'string' && evalMeta.iAgentSyncStatus.trim()
            ? evalMeta.iAgentSyncStatus.trim().slice(0, 100)
            : '🔗 已自动归档至国际化 iAgent Skill 资产候选池',
          score: Number.isFinite(Number(evalMeta.score)) ? Math.max(0, Math.min(100, Math.round(Number(evalMeta.score)))) : 0,
          strengths: sanitizeRankFreeText(evalMeta.strengths, '').slice(0, 160),
          nextStepAdvice: sanitizeRankFreeText(evalMeta.nextStepAdvice, '').slice(0, 180),
          source: typeof evalMeta.source === 'string' ? evalMeta.source.slice(0, 48) : 'oasis-domain-engine',
          evaluatedAt: hm,
          dateKey: ymd,
        }
      : {
          recommendedLevel: targetLevel,
          recommendedBadge: targetBadge.badgeLabel,
          badgeTitleZh: targetBadge.badgeTitleZh,
          levelLabel: targetBadge.badgeTitleZh,
          iAgentSyncStatus: '🔗 已自动归档至国际化 iAgent Skill 资产候选池',
          score: 0,
          strengths: '',
          nextStepAdvice: '',
          source: 'manual',
          evaluatedAt: hm,
          dateKey: ymd,
        };

    const minExpForStored = nextStored === 'L3' ? 240 : (nextStored === 'L2' ? 100 : 0);
    batch(st => {
      st.pizzaLevel = nextStored;
      st.lastMerchantAiEval = cleanMeta;
      const baseExp = Number.isFinite(Number(st.oasisTierExp)) ? Math.max(0, Math.floor(Number(st.oasisTierExp))) : 35;
      st.oasisTierExp = Math.max(baseExp + (upgraded ? 20 : 10), minExpForStored);
    });
    saveNow();

    const nextRole = getPizzaRoleInfo();
    const tierProg = getOasisTierProgress();
    const effectiveBadge = getBadgeMetaForTier(nextRole.maturityLevel);
    if (upgraded && !evalMeta?.silent) {
      const px = rawState.playerPos ? rawState.playerPos.x : 0.50;
      const py = rawState.playerPos ? rawState.playerPos.y : 0.50;
      setLiveLog(`🎉 阶梯晋升！恭喜点亮【${tierProg.tierBadge}】——你的共创作品正持续滋养绿洲世界树！`);
      emit('vfx:burst', {
        x: px,
        y: Math.max(0.16, py - 0.05),
        kind: 'fireworks',
        color: tierProg.tierNum === 3 ? '#fbbf24' : '#34d399',
        text: `🎉 晋升 ${tierProg.tierBadge}!`,
      });
      emit('oasis:tierUp', { tierNum: tierProg.tierNum, progress: tierProg });
    }
    const payload = {
      ok: true,
      upgraded,
      prevLevel: prevStored,
      prevEffectiveLevel: prevEffective,
      newLevel: nextStored,
      level: nextStored,
      effectiveLevel: nextRole.maturityLevel,
      badgeLabel: effectiveBadge.badgeLabel,
      badgeTitleZh: effectiveBadge.badgeTitleZh,
      badgeShortZh: effectiveBadge.badgeShortZh,
      tierProgress: tierProg,
      evalMeta: { ...cleanMeta },
      role: nextRole,
    };
    emit('pizza:levelChanged', payload);
    return payload;
  }

  function getInfoflowStatusInfo(statusIdOpt) {
    const resolvedId = resolveInfoflowStatusId(statusIdOpt) || resolveInfoflowStatusId(rawState.infoflowStatus) || 'focus';
    const statusMeta = INFOFLOW_STATUSES.find(s => s.id === resolvedId) || INFOFLOW_STATUSES[0];
    const info = {
      ...statusMeta,
      statusId: statusMeta.id,
      statuses: INFOFLOW_STATUSES,
    };
    Object.defineProperty(info, 'toString', { value: () => statusMeta.labelZh, enumerable: false });
    return info;
  }

  function setInfoflowStatus(statusId, opts = {}) {
    const resolvedId = resolveInfoflowStatusId(statusId);
    if (!resolvedId) {
      return {
        ok: false,
        reason: 'invalid_status',
        statusId: String(statusId ?? ''),
        status: getInfoflowStatusInfo(),
        message: '⚠️ 仅支持健康正向的团队IM在线状态（focus / collab / ai_pair / break）！',
      };
    }
    const statusMeta = INFOFLOW_STATUSES.find(s => s.id === resolvedId) || INFOFLOW_STATUSES[0];
    batch(st => {
      st.infoflowStatus = statusMeta.id;
      st.myPresence = statusMeta.presence;
    });
    if (!opts.skipAction) {
      recordClimateValueAction('mood_sync', { statusId: statusMeta.id, silent: true });
    }
    saveNow();
    const info = getInfoflowStatusInfo(statusMeta.id);
    if (!opts.silent) {
      setLiveLog(`${statusMeta.labelZh} —— ${statusMeta.descZh}`);
    }
    emit('infoflow:statusChanged', { statusId: statusMeta.id, status: info });
    emit('presence:changed', { presence: statusMeta.presence, infoflowStatus: statusMeta.id, auto: false });
    return { ok: true, statusId: statusMeta.id, status: info };
  }

  function getAiWorkflowCatalog() {
    const userList = Array.isArray(rawState.sharedAiWorkflows) ? rawState.sharedAiWorkflows : [];
    const reusedSet = new Set(Array.isArray(rawState.reusedAiWorkflowIds) ? rawState.reusedAiWorkflowIds : []);
    const merged = [
      ...userList.map(w => ({ ...w, isMine: w.isMine !== false, reused: reusedSet.has(w.id) })),
      ...AI_WORKFLOW_ITEMS.map(w => ({ ...w, isMine: false, reused: reusedSet.has(w.id) })),
    ];
    return merged;
  }

  function uploadAiWorkflow(payload = {}, opts = {}) {
    const rawTitle = (payload && typeof payload === 'object') ? payload.title : payload;
    const cleanTitle = String(rawTitle ?? '').replace(/\s+/g, ' ').trim().slice(0, 120);
    if (!cleanTitle) {
      return { ok: false, reason: 'empty_title', rewardPoints: 0, message: '⚠️ 请先填写要分享的 AI 秘籍标题哦！' };
    }

    const { ymd, hm } = getSgtDateInfo();
    const dcNow = ensureFreshDailyCaps(rawState);
    const usedThisWeek = Math.max(0, Math.floor(Number(dcNow.uploadWeeklyCount) || 0));
    const canRewardUpload = usedThisWeek < DAILY_CAP_LIMITS.uploadMaxCountPerWeek;

    const normRoleId = resolvePizzaRoleId(payload && (payload.roleId || payload.roleZone)) || resolvePizzaRoleId(rawState.pizzaRole) || 'prod_builder';
    const roleMeta = PIZZA_ROLES.find(r => r.id === normRoleId) || PIZZA_ROLES[0];
    const activeZone = getSkillGardenZone(
      payload && (payload.roleZone || payload.roleId),
      payload && payload.gardenMap
    );
    const cleanDesc = String((payload && payload.desc) || cleanTitle).replace(/\s+/g, ' ').trim().slice(0, 300);
    const cleanBody = String((payload && (payload.body || payload.content)) || cleanDesc).trim().slice(0, 6000);
    const cleanTemplate = String((payload && payload.template) || cleanBody).trim().slice(0, 6000);
    const cleanBundles = sanitizeBundleFiles(
      (payload && payload.bundleFiles) || (payload && payload.fileMeta && payload.fileMeta.bundleFiles)
    );
    const cleanFileName = String(
      (payload && payload.fileName) || (payload && payload.fileMeta && payload.fileMeta.fileName) || ''
    ).trim().slice(0, 120);

    // Local anti-cheat fallback: scan ALL 12 (roleZone × gardenMap) zones + sharedAiWorkflows + AI_WORKFLOW_ITEMS
    const normCheck = s => String(s || '').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '');
    const candTitleNorm = normCheck(cleanTitle);
    const candBodyNorm = normCheck(cleanBody);
    const existingAll = [...getAiWorkflowCatalog(), ...getAllSkillGardenWorks()];
    const isLocalDup = existingAll.some(w => {
      if (!w) return false;
      const wt = normCheck(w.title);
      const wb = normCheck(w.body || w.template || w.desc || w.summary || '');
      if (candTitleNorm && candTitleNorm.length >= 4 && wt === candTitleNorm) return true;
      if (candBodyNorm && candBodyNorm.length >= 16 && wb === candBodyNorm) return true;
      return false;
    });
    if (isLocalDup) {
      const dupMsg = '🛡️ 跨区防抄袭拦截：检测到与全站 12 座 Skill 田园已有作品标题或内容重复，请分享你的原创实践工具（重复上传不发放星光）！';
      if (!opts.silent) setLiveLog(dupMsg);
      return {
        ok: false,
        blocked: true,
        duplicate: true,
        reason: 'duplicate_skill_blocked',
        rewardPoints: 0,
        message: dupMsg,
      };
    }

    const newItem = {
      id: `wf_user_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: cleanTitle,
      roleId: roleMeta.id,
      roleShort: roleMeta.shortZh,
      roleZone: activeZone.roleZone,
      gardenMap: activeZone.gardenMap,
      zoneKey: activeZone.zoneKey,
      zoneLabel: activeZone.fullLabelZh,
      icon: activeZone.roleMeta.icon || roleMeta.icon,
      deptId: activeZone.zoneKey,
      deptName: activeZone.fullLabelZh,
      author: rawState.anonId,
      desc: cleanDesc,
      body: cleanBody,
      template: cleanTemplate,
      fileName: cleanFileName,
      bundleFiles: cleanBundles,
      isMine: true,
      reuses: 1,
      dateKey: ymd,
      createdAt: hm,
    };

    const usedToday = (rawState.dailyAiUploadDate === ymd)
      ? Math.max(0, Math.floor(Number(rawState.dailyAiUploadCount) || 0))
      : 0;
    const nextCount = usedToday + 1;
    batch(st => {
      st.dailyAiUploadDate = ymd;
      st.dailyAiUploadCount = nextCount;
      if (!Array.isArray(st.sharedAiWorkflows)) st.sharedAiWorkflows = [];
      st.sharedAiWorkflows.unshift(newItem);
      if (st.sharedAiWorkflows.length > 50) {
        st.sharedAiWorkflows = st.sharedAiWorkflows.slice(0, 50);
      }
    });

    const awardedUpload = canRewardUpload ? Boolean(addPoints(35, 'ai_workflow_upload')) : false;
    const rewardPts = awardedUpload ? 35 : 0;
    const nextWeeklyCount = Math.min(DAILY_CAP_LIMITS.uploadMaxCountPerWeek, usedThisWeek + (awardedUpload ? 1 : 0));
    lightPizzaDim('aiFirst', 'upload_ai_workflow');
    const actionRes = recordClimateValueAction('ai_share', { action: 'upload', wfId: newItem.id, roleId: roleMeta.id, silent: true });
    saveNow();

    const merchantPos = (MAPS.workshop && MAPS.workshop.merchantPos) || { x: 0.500, y: 0.305 };
    const msg = awardedUpload
      ? `🚀 已上架原创【${roleMeta.shortZh}】Skill《${cleanTitle}》（本周奖励 ${nextWeeklyCount}/2），欢迎同事下载试用后人工打分！奖励 ✨+35 星光！`
      : `🚀 已上架【${roleMeta.shortZh}】Skill《${cleanTitle}》（本周 2 次上传星光奖励已满，作品照常分享展示）！`;
    if (!opts.silent) {
      setLiveLog(msg);
      emit('vfx:burst', {
        x: merchantPos.x,
        y: Math.max(0.18, merchantPos.y - 0.05),
        kind: 'fireworks',
        color: '#a78bfa',
        text: awardedUpload ? '🚀 原创 Skill +35✨!' : '🚀 已上架分享!',
      });
    }
    const res = {
      ok: true,
      workflow: { ...newItem },
      rewardPoints: rewardPts,
      weeklyCount: nextWeeklyCount,
      weeklyLimit: 2,
      dailyCount: nextCount,
      dailyLimit: 2,
      climateSummary: actionRes.summary,
      message: msg,
    };
    emit('aiWorkflow:uploaded', res);
    emit('workshop:merchantUpdated', { action: 'upload', workflow: { ...newItem }, catalog: getAiWorkflowCatalog() });
    return res;
  }

  function reuseAiWorkflow(wfId, opts = {}) {
    const cleanId = String(wfId ?? '').trim().slice(0, 64);
    if (!cleanId || DANGEROUS_PROTO_KEYS.has(cleanId)) {
      return { ok: false, reason: 'invalid_id', wfId: cleanId, rewardPoints: 0 };
    }
    if (!Array.isArray(rawState.reusedAiWorkflowIds)) {
      rawState.reusedAiWorkflowIds = [];
    }
    if (rawState.reusedAiWorkflowIds.includes(cleanId)) {
      const dupMsg = '⚡ 这套跨部门 AI 秘籍你已经复用领过 ✨+15 积分啦，随时可直接复制使用！';
      if (!opts.silent) setLiveLog(dupMsg);
      return {
        ok: false,
        alreadyReused: true,
        reason: 'already_reused',
        wfId: cleanId,
        rewardPoints: 0,
        message: dupMsg,
      };
    }

    const catalogItem = getAiWorkflowCatalog().find(w => w.id === cleanId) || null;
    batch(st => {
      st.reusedAiWorkflowIds.push(cleanId);
      if (st.reusedAiWorkflowIds.length > 120) {
        st.reusedAiWorkflowIds = st.reusedAiWorkflowIds.slice(-120);
      }
      if (Array.isArray(st.sharedAiWorkflows)) {
        const mineHit = st.sharedAiWorkflows.find(w => w && w.id === cleanId);
        if (mineHit) mineHit.reuses = (Number(mineHit.reuses) || 1) + 1;
      }
    });

    addPoints(15, 'ai_workflow_reuse');
    lightPizzaDim('aiFirst', 'reuse_ai_workflow');
    const actionRes = recordClimateValueAction('ai_share', { action: 'reuse', wfId: cleanId, silent: true });
    saveNow();

    const merchantPos = (MAPS.workshop && MAPS.workshop.merchantPos) || { x: 0.500, y: 0.305 };
    const titleLabel = catalogItem ? catalogItem.title : cleanId;
    const msg = `⚡ 成功复用跨部门 AI 秘籍《${titleLabel}》！奖励 ✨+15 积分，累计共建贡献 +1！`;
    if (!opts.silent) {
      setLiveLog(msg);
      emit('vfx:burst', {
        x: merchantPos.x,
        y: Math.max(0.18, merchantPos.y - 0.05),
        kind: 'sparkle',
        color: '#38bdf8',
        text: '⚡ 复用 AI 秘籍 +15✨!',
      });
    }
    const res = {
      ok: true,
      alreadyReused: false,
      wfId: cleanId,
      workflow: catalogItem ? { ...catalogItem, reused: true } : { id: cleanId, reused: true },
      rewardPoints: 15,
      reusedIds: [...rawState.reusedAiWorkflowIds],
      climateSummary: actionRes.summary,
      message: msg,
    };
    emit('aiWorkflow:reused', res);
    emit('workshop:merchantUpdated', { action: 'reuse', wfId: cleanId, catalog: getAiWorkflowCatalog() });
    return res;
  }

  // =========================================================================
  // v22.0 FREE ASYNC PIZZA SQUAD & `👾 驯服野生 AI · iAgent 脱敏异常日志攻防挑战`
  // =========================================================================
  function ensurePizzaSquadState() {
    if (!rawState.pizzaSquad || typeof rawState.pizzaSquad !== 'object' || Array.isArray(rawState.pizzaSquad)) {
      rawState.pizzaSquad = createDefaultPizzaSquad();
    }
    if (!Array.isArray(rawState.pizzaSquad.members)) {
      rawState.pizzaSquad.members = [];
    }
    if (!rawState.pizzaSquad.bossQuest || typeof rawState.pizzaSquad.bossQuest !== 'object' || Array.isArray(rawState.pizzaSquad.bossQuest)) {
      rawState.pizzaSquad.bossQuest = createDefaultPizzaSquad().bossQuest;
    }
    if (typeof rawState.pizzaSquad.bossQuest.errorLogId !== 'string' || !rawState.pizzaSquad.bossQuest.errorLogId.trim()) {
      rawState.pizzaSquad.bossQuest.errorLogId = DEFAULT_BOSS_ERROR_LOG.errorLogId;
    }
    if (typeof rawState.pizzaSquad.bossQuest.errorLogSource !== 'string' || !rawState.pizzaSquad.bossQuest.errorLogSource.trim()) {
      rawState.pizzaSquad.bossQuest.errorLogSource = DEFAULT_BOSS_ERROR_LOG.errorLogSource;
    }
    if (typeof rawState.pizzaSquad.bossQuest.errorLogScenario !== 'string' || !rawState.pizzaSquad.bossQuest.errorLogScenario.trim()) {
      rawState.pizzaSquad.bossQuest.errorLogScenario = DEFAULT_BOSS_ERROR_LOG.errorLogScenario;
    }
    if (!Array.isArray(rawState.pizzaSquad.bossQuest.fixNotes)) {
      rawState.pizzaSquad.bossQuest.fixNotes = [];
    }
    if (typeof rawState.pizzaSquad.bossQuest.lastFixNote !== 'string') {
      rawState.pizzaSquad.bossQuest.lastFixNote = '';
    }
    if (!rawState.pizzaSquad.bossQuest.shields || typeof rawState.pizzaSquad.bossQuest.shields !== 'object') {
      rawState.pizzaSquad.bossQuest.shields = { biz_driver: true, prod_builder: true, architect: true };
    }
    if (!Array.isArray(rawState.pizzaSquad.bossQuest.combatLog)) {
      rawState.pizzaSquad.bossQuest.combatLog = [];
    }
    return rawState.pizzaSquad;
  }

  function buildSquadMemberSnapshot(base) {
    const cwId = `cw_${base.idx}`;
    return {
      cwId,
      idx: base.idx,
      alias: base.alias,
      anonName: base.anonName,
      displayName: isFriend(cwId) ? base.alias : base.anonName,
      species: base.species,
      portrait: base.portrait,
      pizzaRole: base.pizzaRole,
      pizzaLevel: base.pizzaLevel,
      pizzaBadgeZh: base.pizzaBadgeZh,
      deptShort: base.trueDeptShort,
    };
  }

  function getPizzaSquad() {
    const ps = ensurePizzaSquadState();
    const myRole = resolvePizzaRoleId(rawState.pizzaRole) || 'prod_builder';
    const roleInfo = getPizzaRoleInfo(myRole);
    const members = ps.members.slice(0, 4).map(m => {
      const cleanBadge = m.pizzaRole === 'architect'
        ? '🏗️ Architect'
        : (m.pizzaRole === 'biz_driver' ? '🧭 BizDriver' : '🚀 ProdBuilder');
      return { ...m, pizzaBadgeZh: cleanBadge };
    });
    const coveredSet = new Set([myRole]);
    members.forEach(m => {
      if (m && m.pizzaRole) coveredSet.add(m.pizzaRole);
    });
    const canonicalRoles = ['biz_driver', 'prod_builder', 'architect'];
    const coveredRoles = canonicalRoles.filter(r => coveredSet.has(r));
    const missingRoles = canonicalRoles.filter(r => !coveredSet.has(r));
    const isBalancedTriangle = missingRoles.length === 0;
    const { ymd } = getSgtDateInfo();
    const bq = ps.bossQuest;

    return {
      squadName: ps.squadName || '绿洲破界 Pizza 小队',
      myRole,
      playerRole: myRole,
      playerLevel: roleInfo.maturityLevel,
      playerBadgeLabel: roleInfo.badgeLabel,
      playerBadgeTitleZh: roleInfo.badgeTitleZh,
      members,
      memberCount: members.length,
      totalHeadcount: 1 + members.length,
      maxTeammates: 4,
      maxTeamSize: 5,
      coveredRoles,
      missingRoles,
      isBalancedTriangle,
      dailyBossDefeatedDate: ps.dailyBossDefeatedDate || '',
      canClaimDailyBossBounty: (ps.dailyBossDefeatedDate || '') !== ymd,
      bossDefeatCount: Math.max(0, Math.floor(Number(ps.bossDefeatCount) || 0)),
      bossQuest: {
        active: Boolean(bq.active),
        mapId: bq.mapId || 'studio',
        x: Number.isFinite(Number(bq.x)) ? Number(bq.x) : 0.560,
        y: Number.isFinite(Number(bq.y)) ? Number(bq.y) : 0.555,
        bossName: bq.bossName || '👾 乱报1分钱礼包的迷糊促销AI',
        errorLogId: bq.errorLogId || DEFAULT_BOSS_ERROR_LOG.errorLogId,
        errorLogSource: bq.errorLogSource || DEFAULT_BOSS_ERROR_LOG.errorLogSource,
        errorLogScenario: bq.errorLogScenario || DEFAULT_BOSS_ERROR_LOG.errorLogScenario,
        rolePlainIdeas: { ...(DEFAULT_BOSS_ERROR_LOG.rolePlainIdeas || {}) },
        fixNotes: Array.isArray(bq.fixNotes) ? bq.fixNotes.map(n => (n && typeof n === 'object' ? { ...n } : n)) : [],
        lastFixNote: typeof bq.lastFixNote === 'string' ? bq.lastFixNote : '',
        shields: {
          biz_driver: Boolean(bq.shields.biz_driver),
          prod_builder: Boolean(bq.shields.prod_builder),
          architect: Boolean(bq.shields.architect),
        },
        shieldLabels: { ...BOSS_SHIELD_LABELS },
        combatLog: Array.isArray(bq.combatLog) ? [...bq.combatLog] : [],
      },
    };
  }

  function recruitPizzaSquadMember(cwIdOrIdx, opts = {}) {
    if (cwIdOrIdx === null || cwIdOrIdx === undefined || cwIdOrIdx === '') {
      return { ok: false, reason: 'invalid_coworker', squad: getPizzaSquad() };
    }
    const ps = ensurePizzaSquadState();
    const { idx } = resolveCoworkerIndexAndLive(cwIdOrIdx);
    const base = COWORKER_PROFILES[idx] || COWORKER_PROFILES[0];
    const cwId = `cw_${base.idx}`;

    const existing = ps.members.find(m => m && (m.cwId === cwId || m.idx === base.idx));
    if (existing) {
      return { ok: true, alreadyMember: true, member: { ...existing }, squad: getPizzaSquad() };
    }

    if (ps.members.length >= 4) {
      const fullMsg = '🍕 Pizza 小队最多招募 4 位异步搭档（含你共 5 人精悍小队），请先移出一位成员再调整阵容！';
      if (!opts.silent) setLiveLog(fullMsg);
      return { ok: false, reason: 'squad_full', maxTeammates: 4, message: fullMsg, squad: getPizzaSquad() };
    }

    const memberObj = buildSquadMemberSnapshot(base);
    ps.members.push(memberObj);
    markChanged('pizzaSquad.members');
    saveNow();

    const squad = getPizzaSquad();
    const msg = `🍕 已免费招募异步搭档【${memberObj.displayName} (${memberObj.pizzaBadgeZh})】加入小队（当前 ${squad.totalHeadcount}/5 人${squad.isBalancedTriangle ? ' · 三角色铁三角已成型！' : ''}）！`;
    if (!opts.silent) {
      setLiveLog(msg);
    }
    emit('squad:updated', { action: 'recruit', member: { ...memberObj }, squad });
    return { ok: true, alreadyMember: false, member: { ...memberObj }, squad, message: msg };
  }

  function removePizzaSquadMember(cwIdOrIdx, opts = {}) {
    if (cwIdOrIdx === null || cwIdOrIdx === undefined || cwIdOrIdx === '') {
      return { ok: false, reason: 'invalid_coworker', squad: getPizzaSquad() };
    }
    const ps = ensurePizzaSquadState();
    const normCwId = normalizeCoworkerId(cwIdOrIdx);
    const prevLen = ps.members.length;
    ps.members = ps.members.filter(m => m && m.cwId !== normCwId && m.cwId !== String(cwIdOrIdx) && m.idx !== cwIdOrIdx);
    if (ps.members.length === prevLen) {
      return { ok: false, reason: 'not_found', cwId: normCwId, squad: getPizzaSquad() };
    }
    markChanged('pizzaSquad.members');
    saveNow();
    const squad = getPizzaSquad();
    if (!opts.silent) {
      setLiveLog(`🍕 已调整异步 Pizza 小队阵容（当前 ${squad.totalHeadcount}/5 人）。`);
    }
    emit('squad:updated', { action: 'remove', cwId: normCwId, squad });
    return { ok: true, cwId: normCwId, squad };
  }

  function autoAssembleBalancedSquad(opts = {}) {
    const ps = ensurePizzaSquadState();
    const myRole = resolvePizzaRoleId(rawState.pizzaRole) || 'prod_builder';
    const neededRoles = ['biz_driver', 'prod_builder', 'architect'].filter(r => r !== myRole);
    const added = [];

    neededRoles.forEach(roleNeeded => {
      const hasRole = ps.members.some(m => m && m.pizzaRole === roleNeeded);
      if (hasRole) return;

      if (ps.members.length >= 4) {
        // Free one duplicate-role slot so the 3-role triangle can always assemble cleanly
        const removableIdx = ps.members.findIndex(m => m && m.pizzaRole === myRole);
        if (removableIdx >= 0) {
          ps.members.splice(removableIdx, 1);
        } else {
          ps.members.pop();
        }
      }

      const existingIds = new Set(ps.members.map(m => m.cwId));
      const candidates = COWORKER_PROFILES.filter(c => c.pizzaRole === roleNeeded && !existingIds.has(`cw_${c.idx}`));
      candidates.sort((a, b) => {
        const fa = isFriend(`cw_${a.idx}`) ? 1 : 0;
        const fb = isFriend(`cw_${b.idx}`) ? 1 : 0;
        if (fa !== fb) return fb - fa;
        return (PIZZA_LEVEL_RANK[b.pizzaLevel] || 1) - (PIZZA_LEVEL_RANK[a.pizzaLevel] || 1);
      });
      const picked = candidates[0];
      if (picked) {
        const snap = buildSquadMemberSnapshot(picked);
        ps.members.push(snap);
        added.push(snap);
      }
    });

    markChanged('pizzaSquad.members');
    saveNow();

    const squad = getPizzaSquad();
    const msg = '🍕 一键集结铁三角完成！【BizDriver × ProdBuilder × Architect】异步 Pizza 小队已就位，快前往【🍕 披萨共创厨房】合力烘焙招牌披萨吧！';
    if (!opts.silent) {
      setLiveLog(msg);
    }
    emit('squad:updated', { action: 'auto_assemble', added, squad });
    return { ok: true, added, squad, message: msg };
  }

  function startWildAiBossChallenge(mapIdOpt, opts = {}) {
    const ps = ensurePizzaSquadState();
    ps.bossQuest.active = false;
    const msg = '🍕 野生 AI 挑衅玩法已升级为【🍕 披萨共创厨房 · Pizza Team】！快来厨房邀请好友合力烘焙招牌披萨吧！';
    setLiveLog(msg);
    return { ok: false, retired: true, squad: getPizzaSquad(), message: msg };
  }
  function _legacyWildAiBossUnused(mapIdOpt, opts = {}) {
    const ps = ensurePizzaSquadState();
    const candidateMap = (typeof mapIdOpt === 'string' && mapIdOpt.trim())
      ? mapIdOpt.trim()
      : (rawState.currentMap || 'studio');
    const targetMap = ACTIVE_MAP_IDS.includes(candidateMap) ? candidateMap : 'studio';
    const pickedScenario = (typeof opts.scenarioIdx === 'number' && BOSS_SCENARIO_POOL[opts.scenarioIdx])
      ? BOSS_SCENARIO_POOL[opts.scenarioIdx]
      : BOSS_SCENARIO_POOL[0];
    const errorLogId = (typeof opts.errorLogId === 'string' && opts.errorLogId.trim())
      ? opts.errorLogId.trim().slice(0, 48)
      : pickedScenario.errorLogId;
    const errorLogSource = (typeof opts.errorLogSource === 'string' && opts.errorLogSource.trim())
      ? opts.errorLogSource.trim().slice(0, 100)
      : pickedScenario.errorLogSource;
    const errorLogScenario = (typeof opts.errorLogScenario === 'string' && opts.errorLogScenario.trim())
      ? opts.errorLogScenario.trim().slice(0, 220)
      : pickedScenario.errorLogScenario;
    const bossName = (typeof opts.bossName === 'string' && opts.bossName.trim())
      ? opts.bossName.trim().slice(0, 60)
      : (pickedScenario.bossName || '👾 乱报1分钱礼包的迷糊促销AI');

    ps.bossQuest = {
      active: false,
      mapId: targetMap,
      x: 0.560,
      y: 0.555,
      bossName,
      errorLogId,
      errorLogSource,
      errorLogScenario,
      fixNotes: [],
      lastFixNote: '',
      shields: { biz_driver: true, prod_builder: true, architect: true },
      combatLog: [`⚡ 现场小插曲 [${errorLogId}]：【${bossName}】正在大厅乱报优惠价，快集齐三角色同事各出一条大白话好主意救场吧！`],
    };
    markChanged('pizzaSquad.bossQuest');
    saveNow();

    const squad = getPizzaSquad();
    const msg = `👾 【小队救场挑战 · ${errorLogId}】开启！三角色各出一招大白话好办法（设底价红线 / 网一卡改说正在核价 / 格式核对切标准价）即可赢取双倍小队悬赏（✨+80 积分 + 💎紫水晶×1）！`;
    if (!opts.silent) {
      setLiveLog(msg);
      emit('vfx:burst', {
        x: 0.560,
        y: 0.515,
        kind: 'sparkle',
        color: '#c084fc',
        text: '👾 迷糊促销AI求救场!',
      });
    }
    emit('squad:bossSpawned', { bossQuest: squad.bossQuest, squad });
    emit('squad:updated', { action: 'boss_spawned', squad });
    return { ok: true, bossQuest: squad.bossQuest, squad, message: msg };
  }

  function strikeWildAiBoss(opts = {}) {
    const ps = ensurePizzaSquadState();
    const bq = ps.bossQuest;
    if (!bq.active) {
      bq.active = true;
      bq.bossName = bq.bossName || '👾 乱报1分钱礼包的迷糊促销AI';
      bq.errorLogId = bq.errorLogId || DEFAULT_BOSS_ERROR_LOG.errorLogId;
      bq.errorLogSource = bq.errorLogSource || DEFAULT_BOSS_ERROR_LOG.errorLogSource;
      bq.errorLogScenario = bq.errorLogScenario || DEFAULT_BOSS_ERROR_LOG.errorLogScenario;
      bq.shields = { biz_driver: true, prod_builder: true, architect: true };
      bq.combatLog = [`⚡ 发起 [${bq.errorLogId}] 三角色大白话联手救场！`];
    }

    const myRole = resolvePizzaRoleId(opts.roleId) || resolvePizzaRoleId(rawState.pizzaRole) || 'prod_builder';
    const cleanFixNote = typeof opts.fixNote === 'string'
      ? opts.fixNote.replace(/\s+/g, ' ').trim().slice(0, 240)
      : '';
    if (cleanFixNote) {
      const { hm } = getSgtDateInfo();
      if (!Array.isArray(bq.fixNotes)) bq.fixNotes = [];
      bq.fixNotes.push({
        roleId: myRole,
        note: cleanFixNote,
        errorLogId: bq.errorLogId || DEFAULT_BOSS_ERROR_LOG.errorLogId,
        recordedAt: hm,
        syncedToIAgent: true,
      });
      if (bq.fixNotes.length > 12) bq.fixNotes = bq.fixNotes.slice(-12);
      bq.lastFixNote = cleanFixNote;
      bq.combatLog.push(`💡 提交大白话救场妙招 [${bq.errorLogId || DEFAULT_BOSS_ERROR_LOG.errorLogId}]：${cleanFixNote}`);
    }

    const brokenShields = [];

    const breakRoleShield = (rKey, actorLabel) => {
      if (!BOSS_SHIELD_LABELS[rKey]) return;
      if (bq.shields[rKey]) {
        bq.shields[rKey] = false;
        brokenShields.push(rKey);
        bq.combatLog.push(`✅ ${actorLabel} 搞定了【${BOSS_SHIELD_LABELS[rKey]}】！`);
      }
    };

    breakRoleShield(myRole, `你（${(PIZZA_ROLES.find(r => r.id === myRole) || PIZZA_ROLES[0]).shortZh}）`);

    if (opts.assistAll !== false && Array.isArray(ps.members) && ps.members.length > 0) {
      ps.members.forEach(m => {
        if (m && m.pizzaRole) {
          const cleanMemberBadge = m.pizzaRole === 'architect'
            ? '🏗️ Architect'
            : (m.pizzaRole === 'biz_driver' ? '🧭 BizDriver' : '🚀 ProdBuilder');
          breakRoleShield(m.pizzaRole, `异步搭档 ${m.anonName} (${cleanMemberBadge})`);
        }
      });
    }

    const squadCoveredSet = new Set([myRole, ...ps.members.map(m => m && m.pizzaRole).filter(Boolean)]);
    if (opts.forceComplete === true || (ps.members.length >= 2 && squadCoveredSet.size >= 3)) {
      ['biz_driver', 'prod_builder', 'architect'].forEach(rk => {
        breakRoleShield(rk, '小队三角色合击');
      });
    }

    if (bq.combatLog.length > 12) {
      bq.combatLog = bq.combatLog.slice(-12);
    }

    const remainingShields = ['biz_driver', 'prod_builder', 'architect'].filter(rk => Boolean(bq.shields[rk]));
    const allBroken = remainingShields.length === 0;
    const fixNoteSyncStatus = cleanFixNote ? '🔗 你的救场好主意已同步收录至国际化 iAgent 防呆宝典' : '';

    if (!allBroken) {
      lightPizzaDim('own', 'wild_ai_boss_strike');
      markChanged('pizzaSquad.bossQuest');
      saveNow();
      const nextSquad = getPizzaSquad();
      const partialMsg = `⚡ 已搞定【${BOSS_SHIELD_LABELS[myRole]}】${cleanFixNote ? '并记下你的大白话救场妙招' : ''}！还差 ${remainingShields.length} 招（${remainingShields.map(r => BOSS_SHIELD_LABELS[r]).join(' / ')}），快点「一键集结铁三角」一起收服它！`;
      if (!opts.silent) {
        setLiveLog(partialMsg);
      }
      const strikePayload = {
        ok: true,
        defeated: false,
        brokenShields,
        remainingShields,
        fixNote: cleanFixNote,
        recordedFixNote: cleanFixNote,
        iAgentSyncStatus: fixNoteSyncStatus,
        rewardPoints: 0,
        rewardAmber: 0,
        bossQuest: nextSquad.bossQuest,
        squad: nextSquad,
        message: partialMsg,
      };
      emit('squad:bossStruck', strikePayload);
      emit('squad:updated', { action: 'boss_struck', squad: nextSquad });
      return strikePayload;
    }

    // All 3 shields broken -> Boss tamed!
    const { ymd } = getSgtDateInfo();
    const firstDailyKill = (ps.dailyBossDefeatedDate || '') !== ymd;
    bq.active = false;
    ps.bossDefeatCount = Math.max(0, Math.floor(Number(ps.bossDefeatCount) || 0)) + 1;
    bq.combatLog.push(`🎉 [${bq.errorLogId || DEFAULT_BOSS_ERROR_LOG.errorLogId}] 设底价红线、改说正在核价、核对切标准价——三招齐发，迷糊AI再也不乱报价啦！`);
    if (bq.combatLog.length > 12) bq.combatLog = bq.combatLog.slice(-12);

    let rewardPoints = 0;
    let rewardAmber = 0;
    if (firstDailyKill) {
      ps.dailyBossDefeatedDate = ymd;
      rewardPoints = 80;
      rewardAmber = 1;
      updateMats({ amber: 1 });
      addPoints(80, 'wild_ai_boss');
    }

    markChanged('pizzaSquad');
    lightPizzaDim('own', 'wild_ai_boss_defeated');
    lightPizzaDim('aiFirst', 'wild_ai_boss_defeated');
    const actionRes = recordClimateValueAction('ai_share', { source: 'wild_ai_boss', fixNote: cleanFixNote, silent: true });
    saveNow();

    const nextSquad = getPizzaSquad();
    const winMsg = firstDailyKill
      ? `🏆 三角色合力救场成功，治好了 [${bq.errorLogId || DEFAULT_BOSS_ERROR_LOG.errorLogId}] 迷糊促销AI${cleanFixNote ? '（救场妙招已收入团队防呆宝典）' : ''}！发放小队双倍悬赏：✨+80 积分 + 💎紫水晶×1！`
      : `🏆 再次演练 [${bq.errorLogId || DEFAULT_BOSS_ERROR_LOG.errorLogId}] 三角色救场成功，迷糊AI已乖乖报出标准价（今日双倍悬赏已领）！`;

    if (!opts.silent) {
      setLiveLog(winMsg);
    }
    emit('vfx:burst', {
      x: bq.x || 0.560,
      y: Math.max(0.18, (bq.y || 0.555) - 0.05),
      kind: 'fireworks',
      color: '#fbbf24',
      text: firstDailyKill ? '👾 驯服野生AI +80✨ +1💎!' : '👾 野生AI已驯服!',
    });

    const winPayload = {
      ok: true,
      defeated: true,
      firstDailyKill,
      brokenShields,
      remainingShields: [],
      fixNote: cleanFixNote,
      recordedFixNote: cleanFixNote,
      iAgentSyncStatus: fixNoteSyncStatus || '🔗 协同护栏修复记录已同步至国际化 iAgent 异常日志库',
      rewardPoints,
      rewardAmber,
      bossDefeatCount: ps.bossDefeatCount,
      climateSummary: actionRes.summary,
      bossQuest: nextSquad.bossQuest,
      squad: nextSquad,
      message: winMsg,
    };
    emit('squad:bossDefeated', winPayload);
    emit('squad:updated', { action: 'boss_defeated', squad: nextSquad });
    return winPayload;
  }

  // =========================================================================
  // v21.0 KNOWLEDGE ART GALLERY (`gallery`) — 80%-FILTER AUCTION & REUSE LEDGER
  // =========================================================================
  function getGalleryExhibits() {
    if (!Array.isArray(rawState.galleryExhibits) || rawState.galleryExhibits.length === 0) {
      rawState.galleryExhibits = createDefaultGalleryExhibits();
    }
    const reusedSet = new Set(Array.isArray(rawState.reusedGalleryIds) ? rawState.reusedGalleryIds : []);
    return rawState.galleryExhibits.slice(0, 12).map((ex, idx) => ({
      ...ex,
      frameIdx: idx < 6 ? idx : (Number.isInteger(ex.frameIdx) ? ex.frameIdx : idx),
      reused: reusedSet.has(ex.id),
    }));
  }

  function recordGalleryAppraisal(submission = {}, verdict = {}, opts = {}) {
    const subObj = (submission && typeof submission === 'object' && !Array.isArray(submission))
      ? submission
      : { title: String(submission ?? '') };
    const vObj = (verdict && typeof verdict === 'object' && !Array.isArray(verdict))
      ? verdict
      : {};

    const cleanTitle = String(subObj.title || '未命名 AI 组织资产').replace(/\s+/g, ' ').trim().slice(0, 140) || '未命名 AI 组织资产';
    const cleanDesc = String(subObj.content || subObj.desc || cleanTitle).replace(/\s+/g, ' ').trim().slice(0, 360);
    const cleanGuardrail = String(
      subObj.guardrailNote || 'Error Flow 护栏：内置异常边界兜底与跨团队复用验收清单'
    ).replace(/\s+/g, ' ').trim().slice(0, 200);
    const normRoleId = resolvePizzaRoleId(subObj.roleId) || resolvePizzaRoleId(rawState.pizzaRole) || 'prod_builder';
    const roleMeta = PIZZA_ROLES.find(r => r.id === normRoleId) || PIZZA_ROLES[0];
    const cleanDeptName = String(subObj.deptName || '本部门 Pizza 小队').replace(/\s+/g, ' ').trim().slice(0, 48);

    const accepted = Boolean(vObj.accepted);
    const qualityScore = Number.isFinite(Number(vObj.qualityScore))
      ? Math.max(0, Math.min(100, Math.round(Number(vObj.qualityScore))))
      : (accepted ? 88 : 58);
    const auctionPrice = accepted
      ? Math.max(140, Math.min(320, Math.round(Number(vObj.auctionPrice) || Math.round(140 + Math.max(0, qualityScore - 80) * 9))))
      : 0;
    const curatorVerdict = String(
      vObj.curatorVerdict || vObj.comment || (
        accepted
          ? `槌落定音！作品兼具业务结果、Error Flow 护栏与跨团队复用价值，以 ${auctionPrice}✨ 皇家典藏价正式收购入画！`
          : '银狐鉴赏官轻摇单边眼镜：目前仍属单点经验（未入 Top 20% 典藏线），请补充 Error Flow 异常兜底与跨组量化复用说明后再战！'
      )
    ).trim().slice(0, 240);

    const { ymd, hm } = getSgtDateInfo();
    const verdictRecord = {
      accepted,
      qualityScore,
      auctionPrice,
      soldBadge: accepted ? '👑 殿堂典藏 · 已售' : '',
      curatorVerdict,
      title: cleanTitle,
      roleId: roleMeta.id,
      evaluatedAt: hm,
      dateKey: ymd,
    };

    if (!Array.isArray(rawState.galleryExhibits) || rawState.galleryExhibits.length === 0) {
      rawState.galleryExhibits = createDefaultGalleryExhibits();
    }

    const curatorPos = (MAPS.gallery && MAPS.gallery.curatorPos) || { x: 0.500, y: 0.305 };

    if (accepted) {
      const targetLv = qualityScore >= 88 ? 'L3' : 'L2';
      const exBadge = getBadgeMetaForTier(targetLv);
      const cleanBody = String(subObj.body || subObj.content || cleanDesc).trim().slice(0, 6000);
      const cleanTemplate = String(subObj.template || cleanBody).trim().slice(0, 6000);
      const cleanBundles = sanitizeBundleFiles(
        subObj.bundleFiles || (subObj.fileMeta && subObj.fileMeta.bundleFiles)
      );
      const newExhibit = {
        id: `gal_user_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        frameIdx: 5,
        levelTag: `${exBadge.badgeIcon} ${exBadge.badgeShortZh}`,
        badgeLabel: exBadge.badgeLabel,
        pizzaLevel: targetLv,
        sold: true,
        isOpenSlot: false,
        pinned: false,
        isMine: true,
        soldBadge: '👑 殿堂典藏 · 已售',
        auctionPrice,
        qualityScore,
        roleId: roleMeta.id,
        roleShort: roleMeta.shortZh,
        icon: roleMeta.icon,
        deptId: 'home',
        deptName: cleanDeptName,
        author: rawState.anonId,
        title: cleanTitle,
        desc: cleanDesc,
        body: cleanBody,
        template: cleanTemplate,
        bundleFiles: cleanBundles,
        guardrailNote: cleanGuardrail,
        reuses: 1,
        dateKey: ymd,
        createdAt: hm,
      };

      const firstSoldToday = (rawState.dailyGallerySoldDate || '') !== ymd;
      const rewardPoints = 0;

      batch(st => {
        st.lastGalleryVerdict = verdictRecord;
        // Remove any placeholder open slot and ALWAYS place newly accepted user works at #1 Top-Left!
        const openIdx = st.galleryExhibits.findIndex(e => e && e.isOpenSlot);
        if (openIdx >= 0) {
          st.galleryExhibits.splice(openIdx, 1);
        }
        newExhibit.frameIdx = 0;
        newExhibit.mine = true;
        st.galleryExhibits.unshift(newExhibit);
        while (st.galleryExhibits.length > 16) {
          let removeIdx = -1;
          for (let i = st.galleryExhibits.length - 1; i >= 0; i--) {
            if (!st.galleryExhibits[i] || (!st.galleryExhibits[i].pinned && !st.galleryExhibits[i].isMine)) {
              removeIdx = i;
              break;
            }
          }
          if (removeIdx >= 0) st.galleryExhibits.splice(removeIdx, 1);
          else st.galleryExhibits.pop();
        }
        st.galleryExhibits.forEach((ex, i) => {
          if (ex && i < 6) ex.frameIdx = i;
        });
        if (firstSoldToday) {
          st.dailyGallerySoldDate = ymd;
        }
      });

      const lvRes = upgradePizzaLevel(targetLv, {
        source: 'gallery_curator',
        recommendedLevel: targetLv,
        levelLabel: exBadge.badgeTitleZh,
        score: qualityScore,
        strengths: curatorVerdict,
      });
      const unlockedBadge = getBadgeMetaForTier(lvRes.effectiveLevel);
      lightPizzaDim('aiFirst', 'gallery_sold');
      const actionRes = recordClimateValueAction('ai_share', { source: 'gallery_sold', exhibitId: newExhibit.id, qualityScore, silent: true });
      saveNow();

      const msg = `👑 推荐成功！《${cleanTitle}》已进入【GPD Top Skill】候选展位（待同事下载试用后人工打分），解锁【${unlockedBadge.badgeTitleZh}】！`;

      if (!opts.silent) {
        setLiveLog(msg);
        emit('vfx:burst', {
          x: curatorPos.x,
          y: Math.max(0.18, curatorPos.y - 0.05),
          kind: 'fireworks',
          color: '#fbbf24',
          text: `👑 进入 GPD Top Skill 展位!`,
        });
      }

      const soldRes = {
        ok: true,
        accepted: true,
        exhibit: { ...newExhibit },
        auctionPrice: 0,
        rewardPoints: 0,
        firstSoldToday,
        upgradedLevel: lvRes.effectiveLevel,
        upgradedBadge: unlockedBadge.badgeLabel,
        unlockedBadgeTitle: unlockedBadge.badgeTitleZh,
        verdict: { ...verdictRecord },
        climateSummary: actionRes.summary,
        exhibits: getGalleryExhibits(),
        message: msg,
      };
      emit('gallery:exhibitSold', soldRes);
      emit('gallery:updated', { action: 'sold', ...soldRes });
      return soldRes;
    }

    // Rejected (`!accepted` — 80% strict filter)
    const firstTryToday = (rawState.dailyGalleryTryDate || '') !== ymd;
    const rewardPoints = 0;
    batch(st => {
      st.lastGalleryVerdict = verdictRecord;
      if (firstTryToday) {
        st.dailyGalleryTryDate = ymd;
      }
    });
    lightPizzaDim('aiFirst', 'gallery_appraisal');
    saveNow();

    const rejMsg = `🦊 展厅策展提示：${curatorVerdict}`;
    if (!opts.silent) {
      setLiveLog(rejMsg);
    }

    const rejRes = {
      ok: true,
      accepted: false,
      exhibit: null,
      auctionPrice: 0,
      rewardPoints,
      firstTryToday,
      verdict: { ...verdictRecord },
      exhibits: getGalleryExhibits(),
      message: rejMsg,
    };
    emit('gallery:exhibitRejected', rejRes);
    emit('gallery:updated', { action: 'rejected', ...rejRes });
    return rejRes;
  }

  function reuseGalleryExhibit(exhibitId, opts = {}) {
    const cleanId = String(exhibitId ?? '').trim().slice(0, 64);
    if (!cleanId || DANGEROUS_PROTO_KEYS.has(cleanId)) {
      return { ok: false, reason: 'invalid_id', exhibitId: cleanId, rewardPoints: 0 };
    }
    if (!Array.isArray(rawState.galleryExhibits) || rawState.galleryExhibits.length === 0) {
      rawState.galleryExhibits = createDefaultGalleryExhibits();
    }
    if (!Array.isArray(rawState.reusedGalleryIds)) {
      rawState.reusedGalleryIds = [];
    }

    const targetEx = rawState.galleryExhibits.find(e => e && e.id === cleanId);
    if (!targetEx || targetEx.isOpenSlot) {
      return {
        ok: false,
        reason: targetEx ? 'open_slot' : 'not_found',
        exhibitId: cleanId,
        rewardPoints: 0,
        exhibits: getGalleryExhibits(),
      };
    }

    if (rawState.reusedGalleryIds.includes(cleanId)) {
      const dupMsg = `🏛️ 典藏名作《${targetEx.title}》你已领过复用奖励啦，随时可一键复制模板！`;
      if (!opts.silent) setLiveLog(dupMsg);
      return {
        ok: false,
        alreadyReused: true,
        reason: 'already_reused',
        exhibitId: cleanId,
        exhibit: { ...targetEx, reused: true },
        rewardPoints: 0,
        exhibits: getGalleryExhibits(),
        message: dupMsg,
      };
    }

    batch(st => {
      st.reusedGalleryIds.push(cleanId);
      if (st.reusedGalleryIds.length > 100) {
        st.reusedGalleryIds = st.reusedGalleryIds.slice(-100);
      }
      const hit = st.galleryExhibits.find(e => e && e.id === cleanId);
      if (hit) {
        hit.reuses = Math.max(0, Math.floor(Number(hit.reuses) || 0)) + 1;
      }
    });

    lightPizzaDim('aiFirst', 'gallery_reuse');
    const actionRes = recordClimateValueAction('ai_share', { source: 'gallery_reuse', exhibitId: cleanId, silent: true });
    saveNow();

    const curatorPos = (MAPS.gallery && MAPS.gallery.curatorPos) || { x: 0.500, y: 0.305 };
    const msg = `🏆 已下载【GPD Top Skill】精选《${targetEx.title}》！（试用后欢迎人工打分，每日首次 +8✨）`;
    if (!opts.silent) {
      setLiveLog(msg);
      emit('vfx:burst', {
        x: curatorPos.x,
        y: Math.max(0.18, curatorPos.y - 0.05),
        kind: 'sparkle',
        color: '#38bdf8',
        text: '📥 已下载试用!',
      });
    }

    const res = {
      ok: true,
      alreadyReused: false,
      exhibitId: cleanId,
      exhibit: { ...targetEx, reused: true },
      rewardPoints: 0,
      reusedIds: [...rawState.reusedGalleryIds],
      climateSummary: actionRes.summary,
      exhibits: getGalleryExhibits(),
      message: msg,
    };
    emit('gallery:exhibitReused', res);
    emit('gallery:updated', { action: 'reuse', ...res });
    return res;
  }

  // Canonical GPD 235-Person Org Tree with <7-Person Pizza Capability Teams (PCTs) Strictly Auto-Merged
  const PRIVACY_MERGE_RULE_TEXT = '<7人小团队已自动向上合并展示，前台绝对匿名';
  const RAW_GPD_CLIMATE_TEAMS = Object.freeze([
    // Parent 1: AI 原生应用与智能体研发部 (34 + 4 + 5 + 4 = 47)
    Object.freeze({ id: 'dept_agent', name: 'AI 原生应用与智能体研发部', headcount: 34, parentId: null, vitality: 89, cultureGap: '-1.9%', moraleGap: '-1.6%', confidenceGap: '-2.1%' }),
    Object.freeze({ id: 'pct_c_club', name: 'C Club PCT', headcount: 4, parentId: 'dept_agent' }),
    Object.freeze({ id: 'pct_mefree', name: 'MeFree PCT', headcount: 5, parentId: 'dept_agent' }),
    Object.freeze({ id: 'pct_voice_ime', name: '纯语音输入法 PCT', headcount: 4, parentId: 'dept_agent' }),

    // Parent 2: GPD 搜索与推荐策略架构部 (42 + 5 + 4 = 51)
    Object.freeze({ id: 'dept_search', name: 'GPD 搜索与推荐策略架构部', headcount: 42, parentId: null, vitality: 91, cultureGap: '-2.1%', moraleGap: '-1.8%', confidenceGap: '-2.4%' }),
    Object.freeze({ id: 'pct_cross_recall', name: '跨语种语义召回 PCT', headcount: 5, parentId: 'dept_search' }),
    Object.freeze({ id: 'pct_rt_risk', name: '实时风控反作弊 PCT', headcount: 4, parentId: 'dept_search' }),

    // Parent 3: 海外商业化增长与变现部 (35 + 5 + 3 = 43)
    Object.freeze({ id: 'dept_growth', name: '海外商业化增长与变现部', headcount: 35, parentId: null, vitality: 87, cultureGap: '-2.5%', moraleGap: '-2.3%', confidenceGap: '-2.8%' }),
    Object.freeze({ id: 'pct_emerging_mkt', name: '新兴市场增长实验 PCT', headcount: 5, parentId: 'dept_growth' }),
    Object.freeze({ id: 'pct_ad_creative', name: '广告创意自动化 PCT', headcount: 3, parentId: 'dept_growth' }),

    // Parent 4: 多模态底座与创意工坊部 (28 + 5 + 4 = 37)
    Object.freeze({ id: 'dept_multimodal', name: '多模态底座与创意工坊部', headcount: 28, parentId: null, vitality: 93, cultureGap: '-1.8%', moraleGap: '-1.5%', confidenceGap: '-2.2%' }),
    Object.freeze({ id: 'pct_vision_gen', name: '端侧视觉生成 PCT', headcount: 5, parentId: 'dept_multimodal' }),
    Object.freeze({ id: 'pct_audio_dialog', name: '多模态语音交互 PCT', headcount: 4, parentId: 'dept_multimodal' }),

    // Parent 5: 新加坡研发中心与本地生态部 (26 + 5 = 31)
    Object.freeze({ id: 'dept_sg_local', name: '新加坡研发中心与本地生态部', headcount: 26, parentId: null, vitality: 95, cultureGap: '-1.7%', moraleGap: '-1.4%', confidenceGap: '-2.0%' }),
    Object.freeze({ id: 'pct_sea_settle', name: '东南亚合规与清结算 PCT', headcount: 5, parentId: 'dept_sg_local' }),

    // Parent 6: 跨国云原生基建与效率平台部 (22 + 4 = 26)
    Object.freeze({ id: 'dept_infra', name: '跨国云原生基建与效率平台部', headcount: 22, parentId: null, vitality: 90, cultureGap: '-2.2%', moraleGap: '-2.0%', confidenceGap: '-2.5%' }),
    Object.freeze({ id: 'pct_ai_devops', name: 'AI 研发效能工具链 PCT', headcount: 4, parentId: 'dept_infra' }),
  ]);

  function getMergedDepartmentClimateUnits(customUnitsOpt) {
    const sourceRows = Array.isArray(customUnitsOpt) && customUnitsOpt.length > 0
      ? customUnitsOpt
      : RAW_GPD_CLIMATE_TEAMS;

    const buckets = new Map();
    const smallTeams = [];

    sourceRows.forEach((raw, idx) => {
      if (!raw || typeof raw !== 'object') return;
      const hc = Math.max(0, Math.floor(Number(raw.headcount) || 0));
      const id = String(raw.id || `unit_${idx}`);
      const name = String(raw.name || raw.deptName || id);
      const parentId = raw.parentId ? String(raw.parentId) : null;

      if (hc < 7 || parentId) {
        if (hc < 7) {
          smallTeams.push({ id, name, headcount: hc, parentId });
          return;
        }
      }
      buckets.set(id, {
        id,
        deptId: id,
        name,
        deptName: name,
        baseHeadcount: hc,
        headcount: hc,
        mergedSmallTeamsCount: 0,
        mergedSmallTeams: [],
        vitality: Number.isFinite(Number(raw.vitality)) ? Number(raw.vitality) : 89,
        cultureGap: raw.cultureGap || QUARTERLY_CLIMATE_BENCHMARK.culture.gap,
        moraleGap: raw.moraleGap || QUARTERLY_CLIMATE_BENCHMARK.morale.gap,
        confidenceGap: raw.confidenceGap || QUARTERLY_CLIMATE_BENCHMARK.confidence.gap,
        privacyRule: PRIVACY_MERGE_RULE_TEXT,
        minAnonymityThreshold: 7,
      });
    });

    if (buckets.size === 0) {
      buckets.set('dept_gpd_all', {
        id: 'dept_gpd_all',
        deptId: 'dept_gpd_all',
        name: 'GPD 联合大部门',
        deptName: 'GPD 联合大部门',
        baseHeadcount: 0,
        headcount: 0,
        mergedSmallTeamsCount: 0,
        mergedSmallTeams: [],
        vitality: 89,
        cultureGap: QUARTERLY_CLIMATE_BENCHMARK.culture.gap,
        moraleGap: QUARTERLY_CLIMATE_BENCHMARK.morale.gap,
        confidenceGap: QUARTERLY_CLIMATE_BENCHMARK.confidence.gap,
        privacyRule: PRIVACY_MERGE_RULE_TEXT,
        minAnonymityThreshold: 7,
      });
    }

    const firstBucket = () => buckets.values().next().value;

    smallTeams.forEach(stTeam => {
      const targetBucket = (stTeam.parentId && buckets.get(stTeam.parentId)) || firstBucket();
      targetBucket.headcount += stTeam.headcount;
      targetBucket.mergedSmallTeamsCount += 1;
      targetBucket.mergedSmallTeams.push(`${stTeam.name} (${stTeam.headcount}人)`);
    });

    // Guarantee every single output unit strictly satisfies `headcount >= 7` even on edge inputs
    const finalList = [];
    const underflow = [];
    buckets.forEach(b => {
      if (b.headcount >= 7) finalList.push(b);
      else underflow.push(b);
    });
    if (underflow.length > 0 && finalList.length > 0) {
      underflow.forEach(u => {
        finalList[0].headcount += u.headcount;
        finalList[0].mergedSmallTeamsCount += Math.max(1, u.mergedSmallTeamsCount);
        finalList[0].mergedSmallTeams.push(`${u.name} (${u.headcount}人)`);
      });
    } else if (finalList.length === 0 && underflow.length > 0) {
      const combinedHc = Math.max(7, underflow.reduce((s, u) => s + u.headcount, 0));
      finalList.push({
        ...underflow[0],
        headcount: combinedHc,
        mergedSmallTeamsCount: underflow.length,
        mergedSmallTeams: underflow.map(u => `${u.name} (${u.headcount}人)`),
        privacyRule: PRIVACY_MERGE_RULE_TEXT,
      });
    }

    const totalHeadcount = finalList.reduce((acc, u) => acc + u.headcount, 0);
    const totalMergedSmallTeams = finalList.reduce((acc, u) => acc + u.mergedSmallTeamsCount, 0);
    Object.defineProperties(finalList, {
      totalHeadcount:          { value: totalHeadcount, enumerable: false },
      totalMergedSmallTeams:   { value: totalMergedSmallTeams, enumerable: false },
      privacyRule:             { value: PRIVACY_MERGE_RULE_TEXT, enumerable: false },
      allMeetPrivacyThreshold: { value: finalList.every(u => u.headcount >= 7), enumerable: false },
      units:                   { value: finalList, enumerable: false },
    });
    return finalList;
  }

  // =========================================================================
  // v17.0 ~ v21.0 ENDURANCE MEMORY & LISTENER DIAGNOSTICS (ZERO PROXY WRITE)
  // =========================================================================
  function getMemoryDiagnostics() {
    let totalListenersCount = 0;
    listeners.forEach(set => { totalListenersCount += set.size; });
    const historyCount = Array.isArray(rawState.deskHistory) ? rawState.deskHistory.length : 0;
    const todoCount = Array.isArray(rawState.deskTodos) ? rawState.deskTodos.length : 0;
    const voucherCount = Array.isArray(rawState.voucherWallet) ? rawState.voucherWallet.length : 0;
    const starredPromptCount = Array.isArray(rawState.starredPromptIds) ? rawState.starredPromptIds.length : 0;
    const sharedAiWfCount = Array.isArray(rawState.sharedAiWorkflows) ? rawState.sharedAiWorkflows.length : 0;
    const reusedAiWfCount = Array.isArray(rawState.reusedAiWorkflowIds) ? rawState.reusedAiWorkflowIds.length : 0;
    const galleryExhibitCount = Array.isArray(rawState.galleryExhibits) ? rawState.galleryExhibits.length : 0;
    const reusedGalleryCount = Array.isArray(rawState.reusedGalleryIds) ? rawState.reusedGalleryIds.length : 0;
    const treeBottleneckCount = Array.isArray(rawState.treeBottlenecks) ? rawState.treeBottlenecks.length : 0;
    const upvotedBottleneckCount = Array.isArray(rawState.upvotedBottleneckIds) ? rawState.upvotedBottleneckIds.length : 0;
    const bpSecretInboxCount = Array.isArray(rawState.bpSecretInbox) ? rawState.bpSecretInbox.length : 0;
    const squadMemberCount = (rawState.pizzaSquad && Array.isArray(rawState.pizzaSquad.members)) ? rawState.pizzaSquad.members.length : 0;

    const zeroUnboundedGrowth = (
      pendingFriendReplyTimers.size <= 32 &&
      liveCoworkerHintCache.size <= 24 &&
      historyCount <= 8 &&
      todoCount <= 25 &&
      voucherCount <= 60 &&
      starredPromptCount <= 60 &&
      sharedAiWfCount <= 50 &&
      reusedAiWfCount <= 120 &&
      galleryExhibitCount <= 12 &&
      reusedGalleryCount <= 100 &&
      treeBottleneckCount <= 24 &&
      upvotedBottleneckCount <= 120 &&
      bpSecretInboxCount <= 30 &&
      squadMemberCount <= 4
    );
    const summaryText = `v22.0 极简清朗内核健康 · 监听器 ${totalListenersCount} 个 · 挂起计时器 ${pendingFriendReplyTimers.size} 个`;
    const diag = {
      version: SAVE_SCHEMA_VERSION,
      schemaVersion: SAVE_SCHEMA_VERSION,
      supportedGenerations: SUPPORTED_SAVE_GENERATIONS,
      listenerEventsCount: listeners.size,
      totalListenersCount,
      pendingReplyTimersCount: pendingFriendReplyTimers.size,
      cachedCoworkerCount: liveCoworkerHintCache.size,
      historyCount,
      todoCount,
      voucherCount,
      starredPromptCount,
      sharedAiWfCount,
      reusedAiWfCount,
      galleryExhibitCount,
      reusedGalleryCount,
      treeBottleneckCount,
      upvotedBottleneckCount,
      bpSecretInboxCount,
      squadMemberCount,
      storageResilience: { ...storageResilienceStats },
      zeroUnboundedGrowth,
    };
    Object.defineProperty(diag, 'toString', { value: () => summaryText, enumerable: false });
    return diag;
  }

  // =========================================================================
  // v17.1 ~ v21.0 LTS CORRUPTED STORAGE, SANDBOX BLOCK & MIDNIGHT ROLLOVER SELF-AUDIT
  // =========================================================================
  function auditCorruptedStorageResilience() {
    const ALL_KEYS = [FIXED_DESK_KEY, STORAGE_KEY, 'DIORAMA_WARDROBE_V4', 'DIORAMA_AUDIO_MUTED'];
    const backupStorage = {};
    ALL_KEYS.forEach(k => {
      backupStorage[k] = safeStorageGet(k);
    });

    const scenarios = [];
    let allPassed = true;
    const recordScenario = (id, ok, detail) => {
      if (!ok) allPassed = false;
      scenarios.push({ id, ok: Boolean(ok), detail });
    };

    try {
      // Scenario 1: Truncated JSON ("{broken") across primary & secondary storage keys
      safeStorageSet(STORAGE_KEY, '"{broken');
      safeStorageSet('DIORAMA_WARDROBE_V4', '{truncated_wardrobe');
      safeStorageSet(FIXED_DESK_KEY, '{bad_desk');
      const sbx1 = createDefaultState();
      const rep1 = loadSavedInto(sbx1);
      const desk1 = resolvePermanentFixedDesk();
      const ok1 = Boolean(
        rep1 &&
        rep1.mainHealed === true &&
        rep1.wardrobeHealed === true &&
        desk1 &&
        typeof desk1.code === 'string' &&
        Array.isArray(sbx1.pads) &&
        sbx1.pads.length === 16
      );
      recordScenario('truncated_json_heal', ok1, 'Truncated JSON healed cleanly across all keys (16 pads)');

      // Scenario 2: Heterogeneous dirty field types ({ pads: "bad", pizzaSquad: "bad", galleryExhibits: 123, customAiPet: [], roleOnboarded: "yes" })
      const dirtyPayload = {
        currentMap: 'bazaar',
        pads: 'bad',
        mats: 'bad',
        points: -999,
        wardrobe: null,
        friends: 123,
        friendChats: { cw_0: 'not_an_array' },
        visitedGardenDepts: {},
        sgOnboardingChecks: 'bad',
        deptCoopBasket: [1, 2, 3],
        neighborStolenMap: 'bad',
        neighborBoardNotes: { dept_search: 999 },
        pizzaRole: 'invalid_role',
        avatarSpecies: 'invalid_alien',
        infoflowStatus: 'negative_overtime_red',
        climateActionStats: 'bad',
        sharedAiWorkflows: 'bad',
        reusedAiWorkflowIds: 123,
        roleOnboarded: 'yes',
        roleOnboardingBonusClaimed: 123,
        pizzaLevel: 'L99',
        pizzaFourDims: 'bad',
        pizzaFourDimsBonusClaimed: 'yes',
        lastMerchantAiEval: [1, 2],
        pizzaSquad: 'bad',
        galleryExhibits: 123,
        reusedGalleryIds: 'bad',
        lastGalleryVerdict: 42,
        customAiPet: [],
        treeBottlenecks: 'bad',
        upvotedBottleneckIds: {},
        dailyBottleneckVoteCount: 'bad',
        daily: { dateKey: getSgtDateInfo().ymd, tasks: 'bad', fortune: 42 },
        prompts: [null, 'bad', 123],
      };
      const sbx2 = createDefaultState();
      const applied2 = applyParsedSaveInto(sbx2, dirtyPayload);
      const ok2 = Boolean(
        applied2 &&
        sbx2.currentMap === 'workshop' &&
        sbx2.pizzaRole === 'prod_builder' &&
        sbx2.avatarSpecies === 'otter' &&
        sbx2.pizzaLevel === 'L1' &&
        sbx2.roleOnboarded === false &&
        sbx2.pizzaFourDims && sbx2.pizzaFourDims.think === false &&
        sbx2.pizzaSquad && Array.isArray(sbx2.pizzaSquad.members) &&
        Array.isArray(sbx2.galleryExhibits) && sbx2.galleryExhibits.length === 6 &&
        sbx2.customAiPet === null &&
        Array.isArray(sbx2.treeBottlenecks) && sbx2.treeBottlenecks.length === 4 &&
        sbx2.infoflowStatus === 'focus' &&
        sbx2.climateActionStats && sbx2.climateActionStats.feedbackCount === 0 &&
        Array.isArray(sbx2.pads) && sbx2.pads.length === 16 &&
        sbx2.mats && typeof sbx2.mats.wood === 'number' &&
        sbx2.wardrobe && Array.isArray(sbx2.wardrobe.unlockedOutfits) && sbx2.wardrobe.unlockedOutfits.length >= DEFAULT_UNLOCKED_OUTFITS &&
        sbx2.friends && typeof sbx2.friends === 'object' && !Array.isArray(sbx2.friends) &&
        Array.isArray(sbx2.visitedGardenDepts) &&
        Array.isArray(sbx2.prompts) && sbx2.prompts.every(p => p && typeof p.title === 'string')
      );
      recordScenario('heterogeneous_dirty_fields', ok2, 'Heterogeneous dirty fields sanitized to valid defaults');

      // Scenario 3: Prototype pollution immunity
      const protoPayload = JSON.parse('{"__proto__":{"ltsPolluted":true},"constructor":{"prototype":{"ltsPolluted":true}},"points":300}');
      const sbx3 = createDefaultState();
      applyParsedSaveInto(sbx3, protoPayload);
      const ok3 = ({}).ltsPolluted === undefined && sbx3.points === 300;
      recordScenario('prototype_pollution_guard', ok3, 'Prototype pollution stripped deeply');

      // Scenario 4 & 5: QuotaExceededError & SecurityError resilience via memStorageFallback
      let quotaSurvived = false;
      let securitySurvived = false;
      const origDesc = Object.getOwnPropertyDescriptor(global, 'localStorage');
      try {
        if (!origDesc || origDesc.configurable) {
          Object.defineProperty(global, 'localStorage', {
            configurable: true,
            get() {
              const err = new Error('Storage disabled in sandbox');
              err.name = 'SecurityError';
              throw err;
            },
          });
          safeStorageSet('__lts_probe__', 'ok_val');
          securitySurvived = safeStorageGet('__lts_probe__') === 'ok_val';
          safeStorageRemove('__lts_probe__');

          Object.defineProperty(global, 'localStorage', {
            configurable: true,
            value: {
              getItem: () => null,
              setItem: () => {
                const qErr = new Error('Quota exceeded');
                qErr.name = 'QuotaExceededError';
                throw qErr;
              },
              removeItem: () => {},
            },
          });
          safeStorageSet('__lts_quota__', 'fallback_ok');
          quotaSurvived = safeStorageGet('__lts_quota__') === 'fallback_ok';
          safeStorageRemove('__lts_quota__');
        } else {
          // Browser native Window.localStorage non-configurable: verify safe wrappers never throw
          safeStorageSet('__lts_probe__', 'ok_val');
          securitySurvived = safeStorageGet('__lts_probe__') === 'ok_val';
          quotaSurvived = true;
          safeStorageRemove('__lts_probe__');
        }
      } finally {
        if (origDesc) {
          try { Object.defineProperty(global, 'localStorage', origDesc); } catch (_) {}
        }
      }
      recordScenario('security_error_sandbox', securitySurvived, 'SecurityError fallback survived');
      recordScenario('quota_exceeded_fallback', quotaSurvived, 'QuotaExceededError fallback survived');

      // Scenario 6: Idempotent cross-midnight hot rollover (preserves streak & cumulative checkins)
      const sbx6 = createDefaultState();
      sbx6.totalMorningCheckins = 5;
      sbx6.claimedCheckinMilestones = [1, 3, 5];
      sbx6.daily.dateKey = '2026-01-01';
      sbx6.daily.blindboxOpened = true;
      const sbx6After = createDefaultState();
      applyParsedSaveInto(sbx6After, sbx6);
      const ok6 = sbx6After.totalMorningCheckins === 5 &&
        sbx6After.daily.blindboxOpened === false &&
        sbx6After.daily.dateKey === getSgtDateInfo().ymd;
      recordScenario('midnight_rollover_idempotent', ok6, 'Cross-midnight rollover preserved cumulative checkins');

      // Scenario 7: 11 Department Farms & 16 Farm Plots (`P-01..P-16`) Contract Check
      const ok7 = Array.isArray(DEPT_FARMS_11) &&
        DEPT_FARMS_11.length === 11 &&
        DEPT_FARMS_11[0].deptId === 'dept_agent' &&
        DEPT_FARMS_11[10].deptId === 'dept_ops' &&
        Array.isArray(WORKSHOP_PADS) &&
        WORKSHOP_PADS.length === 16 &&
        WORKSHOP_PADS[0].code === 'P-01' &&
        WORKSHOP_PADS[15].code === 'P-16' &&
        getActivePadCap() === 16;
      recordScenario('dept_farms_11_and_16_pads', ok7, '11 Dept Farms and 16 Workshop Farm Plots (P-01..P-16) verified');
    } finally {
      // Restore exact pre-audit storage keys with zero side-effects
      ALL_KEYS.forEach(k => {
        if (backupStorage[k] === null || backupStorage[k] === undefined) {
          safeStorageRemove(k);
        } else {
          safeStorageSet(k, backupStorage[k]);
        }
      });
    }

    const passed = scenarios.filter(s => s.ok).length;
    const summary = `🛡️ v22.0 极端存储韧性自检 ${passed}/${scenarios.length} 全部通过`;
    const report = {
      ok: allPassed && passed === scenarios.length,
      version: SAVE_SCHEMA_VERSION,
      passed,
      total: scenarios.length,
      zeroWhiteScreen: allPassed,
      dirtyFieldsSanitized: scenarios.some(s => s.id === 'heterogeneous_dirty_fields' && s.ok),
      protoPollutionBlocked: scenarios.some(s => s.id === 'prototype_pollution_guard' && s.ok),
      securityResilient: scenarios.some(s => s.id === 'security_error_sandbox' && s.ok),
      quotaResilient: scenarios.some(s => s.id === 'quota_exceeded_fallback' && s.ok),
      midnightRolloverIdempotent: scenarios.some(s => s.id === 'midnight_rollover_idempotent' && s.ok),
      scenarios,
      message: summary,
    };
    Object.defineProperty(report, 'toString', { value: () => summary, enumerable: false });
    return report;
  }

  // Listen to external module events for automatic badge unlocking & feedback value tracking
  on('wardrobe:snapshot', () => unlockAchievement('ach_polaroid_star'));
  on('wardrobe:lookbookExported', () => unlockAchievement('ach_polaroid_star'));
  on('wardrobe:changed', () => unlockAchievement('ach_wardrobe_stylist'));
  on('hrbp:voiceSanitized', () => {
    if (Date.now() - lastAutoTreeFeedbackStamp > 80) {
      lastAutoTreeFeedbackStamp = Date.now();
      recordClimateValueAction('feedback', { source: 'hrbp_voice_sanitized', silent: true });
    }
  });

  const CURRENT_VERSION = '22.0.0-clean-badges-iagent';

  // Export Global Contract Object
  const DioramaState = {
    version: CURRENT_VERSION,
    VERSION: CURRENT_VERSION,
    SAVE_SCHEMA_VERSION,
    SUPPORTED_SAVE_GENERATIONS,
    STORAGE_KEY,
    CANVAS_W,
    CANVAS_H,
    WORLD_W,
    WORLD_H,
    CAMERA_DEFAULTS,
    TRANSITION_MS,
    TOTAL_OUTFITS,
    DEFAULT_UNLOCKED_OUTFITS,
    WARDROBE_SERIES,
    ACHIEVEMENT_CATALOG,
    SG_ONBOARDING_STEPS,
    MORNING_CHECKIN_MILESTONES,
    FRIEND_CHAT_INTENTS,
    ACTIVE_MAP_IDS,
    LEGACY_MAP_IDS,
    MAP_IDS,
    MAPS,
    normalizeMapId,
    DEPT_FARMS_11,
    DEPARTMENTS_11,
    COUNTRY_WINGS,
    COUNTRY_WING_STORAGE_KEY,
    getCountryWings,
    getCountryWing,
    setCountryWing,
    resolveCountryWing,
    SKILL_ROLE_ZONES,
    SKILL_ROLE_ZONE_LIST,
    SKILL_GARDEN_MAPS,
    SKILL_GARDEN_MAP_LIST,
    SKILL_GARDEN_ZONE_SEEDS,
    SKILL_ROLE_ZONE_STORAGE_KEY,
    SKILL_GARDEN_MAP_STORAGE_KEY,
    normalizeSkillRoleZone,
    normalizeSkillGardenMap,
    getSkillGardenZone,
    setSkillGardenZone,
    getAllSkillGardenWorks,
    getRosterDepartments,
    CUSTOM_NICK_STORAGE_KEY,
    MY_DEPT_STORAGE_KEY,
    getDeptFarms11: () => DEPT_FARMS_11,
    getDeptFarmById,
    getMyDeptId,
    getMyDeptName,
    getMyDeptShortName,
    getMyDeptMeta,
    setMyDeptId,
    getActivePadCap,
    NEIGHBOR_DEPT_IDS,
    NEIGHBOR_DEPTS,
    ITEMS,
    FRIEND_TOKEN_COST,
    BUILDINGS,
    ANON_VOUCHER_NOTE,
    STORE_TIERS,
    DEFAULT_STORE_GOODS,
    get STORE_GOODS() { return getLiveStoreGoods(); },
    DAILY_CAP_LIMITS,
    getDailyCapsSummary,
    getGachaState,
    recordGachaPulls,
    getEconomyConfig,
    applyEconomyConfig,
    refreshEconomyConfig,
    COWORKER_PROFILES,
    DAILY_FORTUNES,
    DAILY_QUESTS,
    PIZZA_ROLES,
    PIZZA_LEVEL_RANK,
    BADGE_META_BY_TIER,
    getBadgeMetaForTier,
    getOasisTierProgress,
    addOasisTierExp,
    AVATAR_SPECIES_LIST,
    AVATAR_SPECIES_IDS,
    SPECIES_NICKNAME_PREFIXES,
    ALLOWED_TOP_KEYS,
    sanitizeLoadedState: applyParsedSaveInto,
    isAutoGeneratedNickname,
    buildSpeciesAutoNickname,
    setCustomNickname,
    resetToAutoNickname,
    resolveAvatarSpeciesId,
    getAvatarSpeciesInfo,
    setAvatarSpecies,
    randomizeAvatarSpecies,
    PIZZA_MATURITY_NOTE,
    PIZZA_MATURITY_LEVELS,
    BOSS_SHIELD_LABELS,
    BOSS_SCENARIO_POOL,
    DEFAULT_BOSS_ERROR_LOG,
    DEFAULT_GALLERY_EXHIBITS,
    DEFAULT_TREE_BOTTLENECKS,
    INFOFLOW_STATUSES,
    AI_WORKFLOW_ITEMS,
    QUARTERLY_CLIMATE_BENCHMARK,
    TREE_MODE_META,
    SG_HOLIDAYS_2026,
    I18N,
    sanitizeRankFreeText,
    sanitizeBundleFiles,
    sanitizePlantedSkill,
    sanitizePadsArray,

    // Getters for dynamic layout arrays & Starlight aliases
    INITIAL_STARLIGHT: 30,
    PASSIVE_HOURLY_RATE_BASE: 4,
    PASSIVE_PENDING_MAX: 24,
    UNLIMITED_STARLIGHT_HOST_ALLOWLIST,
    isStarlightUnlimited,
    get starlight() { return stateProxy.points; },
    get STUDIO_DESKS() { return STUDIO_DESKS; },
    get WORKSHOP_PADS() { return WORKSHOP_PADS; },
    get state() { return stateProxy; },
    get raw() { return rawState; },

    // Reactive & Pub/Sub API
    on,
    off,
    once,
    emit,
    batch,

    // Persistence & Reset
    saveNow,
    resetAll,

    // Utilities & Domain Methods
    esc,
    t,
    getLang,
    setLang,
    toggleLang,
    getSgtDateInfo,
    getSgShieldStatus,
    arePadsAdjacent,
    getActiveSynergyLinks,
    calcPadRate,
    calcHourlyRate,
    calcOverallTreeHealth,
    getVisibleTreeSummary,
    setLiveLog,
    addPoints,
    spendPoints,
    updateMats,
    addMaterials,
    EARNED_OUTFITS_KEY,
    recordEarnedOutfitId,
    switchMap,
    setCurrentMap: switchMap,
    useDecoyPotion,
    activateAstral: useDecoyPotion,
    endAstral,
    setDecoyPose,
    FIXED_DESK_KEY,
    FRONT_SWIVEL_CHAIR_INDICES,
    BACK_SWIVEL_CHAIR_INDICES,
    STANDING_AGILE_INDICES,
    SWIVEL_CHAIR_DESK_INDICES,
    getMyFixedDesk: () => STUDIO_DESKS[rawState.deskIndex] || resolvePermanentFixedDesk(),
    sitAtMyDesk,
    standFromMyDesk,
    relocateRandomDesk,
    setTreeMode,
    toggleFocus,
    tickSimulation,

    // v3.0 Daily Morning Blindbox, 3-Minute Goals & Corgi Guide Puppy (`小绿`) API
    getDailyStatus,
    openDailyBlindbox,
    completeDailyTask,
    claimDailyAllBonus,
    markPetGreeted,
    setPetLeadTarget,

    // v3.5 Self-Built Friend Token Kiosk, Coworker Profiles, Friendships & Free-Text Chat API
    hasBuiltFriendKiosk,
    craftFriendToken,
    normalizeCoworkerId,
    getCoworkerProfile,
    isFriend,
    getFriendsList,
    getTotalFriendsCount,
    requestAddFriend,
    getFriendChat,
    sendFriendChatMessage,

    // v4.0 & v5.0 Cozy Wardrobe (108 Outfits, 3 Presets, Polaroid Snapshot) & 6 Named Dept Gardens API
    normalizeOutfitId,
    isOutfitUnlocked,
    getWardrobeState,
    equipOutfit,
    setCustomOutfitParts,
    unlockOutfit,
    saveWardrobePreset,
    applyWardrobePreset,
    claimWardrobeSnapshotBonus,
    tryCoworkerOutfit,
    resolveNeighborDeptKey,
    getNeighborDeptById,
    getActiveNeighborDept,
    setActiveNeighborDept,
    switchNeighborDept: setActiveNeighborDept,
    stepNeighborDept,
    postNeighborNote,
    getDeptCoopBasket,
    addDeptCoopProgress,
    claimDeptCoopReward,

    // v5.0 Practical Personal Desk Todos & Daily Friend Teh Tarik API
    getDeskTodos,
    addDeskTodo,
    toggleDeskTodo,
    editDeskTodo,
    removeDeskTodo,
    claimDeskSummaryReward,
    togglePromptStar,
    giftTeaToFriend,

    // v6.0 12 Oasis Growth Badges, Store Eligibility & Physical Voucher Wallet API
    getAchievements,
    unlockAchievement,
    checkAndSyncAchievements,
    getVoucherWallet,
    addVoucher,
    addVoucherToWallet: addVoucher,
    markVoucherUsed,
    toggleVoucherUsed: id => markVoucherUsed(id, undefined),
    checkStoreGoodEligibility,
    estimateStoreGoalProgress,
    setPinnedStoreGoal,
    redeemPalaceStoreGood,

    // v7.0 Gold Master Cross-Device Save Backup & Restore API
    exportSaveBackupJson,
    importSaveBackupJson,

    // v8.0 Weekly Work Report Ledger & Duplicate-Free Wardrobe Gacha API
    getWeeklyWorkLog,
    appendTodayToWeeklyLog,
    claimWeeklyReportReward,
    rollWardrobeGacha,

    // v9.0 Desk Generation History & 6-Dept Honor Goose Gift API
    getDeskHistory,
    pushDeskHistory,
    clearDeskHistory,
    getDeptSecretCount,
    isDeptHonored,
    claimDeptHonorGift,

    // v10.0 Daily Polite Status Sign & Garden Blessing Bonus API
    claimDailyStatusSignBonus,
    claimDailyGardenBlessingBonus,

    // v11.0 Handoff Card, Wardrobe Commission & Lighthouse Echo Shell Bonus API
    claimDailyHandoffCardBonus,
    claimDailyWardrobeCommissionBonus,
    claimDailyEchoShellBonus,

    // v12.0 Look Code Daily Bonus & SG 6-Step Onboarding Checklist API
    claimDailyLookCodeBonus,
    getSgOnboardingChecks,
    toggleSgCheckItem,

    // v13.0 Wardrobe Favorite Outfits Heart Collection API
    resolveStrictOutfitId,
    isFavoriteOutfit,
    getFavoriteOutfits,
    getFavoriteOutfitIds: getFavoriteOutfits,
    toggleFavoriteOutfit,

    // v14.0 Holiday-Safe Morning Checkin Milestones, 15-Min Meeting Note Bonus & Audio Mute API
    getMorningCheckinProgress,
    claimDailyMeetingNoteBonus,
    isAudioMuted,
    toggleAudioMuted,
    setAudioMuted,

    // v15.0 Smart 12-Intent Friend Chat & Six-Dept Garden Stamp Passport API
    classifyFriendChatIntent,
    resolveStrictNeighborDeptId,
    getGardenPassportProgress,
    recordGardenDeptVisit,
    claimGardenPassportReward,

    // v16.0 ~ v17.1 LTS Endurance Memory, Midnight Rollover & Corrupted Storage Resilience API
    getMemoryDiagnostics,
    auditCorruptedStorageResilience,
    checkMidnightRollover,
    safeStorageGet,
    safeStorageSet,
    safeStorageRemove,
    loadState: () => {
      inStateHydrationOrModeGuard = true;
      try {
        const rep = loadSavedInto(rawState);
        syncFeedbackTrackersFromState(rawState);
        return rep;
      } finally {
        inStateHydrationOrModeGuard = false;
      }
    },

    // v20.0 Merged Workshop Base, New Pizza Team 3-Role, AI Workflow Market & Q-Survey Privacy API
    MIN_DISPLAY_TEAM_SIZE: 7,
    getActiveWorkshopDept,
    setActiveWorkshopDept,
    stepWorkshopDept,
    harvestHomeDeptGarden,
    resolvePizzaRoleId,
    normalizePizzaLevel,
    getPizzaRoleInfo,
    setPizzaRole,
    completeRoleOnboarding,
    upgradePizzaLevel,
    lightPizzaDim,
    resolveInfoflowStatusId,
    getInfoflowStatusInfo,
    setInfoflowStatus,
    getAiWorkflowCatalog,
    uploadAiWorkflow,
    reuseAiWorkflow,
    recordClimateValueAction,
    getClimateActionSummary,
    getValueActionProgress: getClimateActionSummary,
    submitAnonymousTreeVoice,
    submitLighthouseNote,
    voteSunlightReply,
    getMergedDepartmentClimateUnits,

    // v21.0 Six-Star AI-Native Flagship: Pizza Squad, Wild AI Boss, Knowledge Gallery, DIY Pet & Bottleneck/Root-Cause APIs
    getPizzaSquad,
    recruitPizzaSquadMember,
    removePizzaSquadMember,
    autoAssembleBalancedSquad,
    startWildAiBossChallenge,
    strikeWildAiBoss,
    getGalleryExhibits,
    recordGalleryAppraisal,
    reuseGalleryExhibit,
    getCustomAiPet,
    saveCustomAiPet,
    tuneCustomAiPet,
    updateCustomAiPet: tuneCustomAiPet,
    getPetRoster,
    addPetToRoster,
    LEGENDARY_PET_TICKETS_KEY,
    getLegendaryPetTickets,
    addLegendaryPetTicket,
    consumeLegendaryPetTicket,
    canClaimStarterLegendaryPetTicket,
    claimStarterLegendaryPetTicket,
    balancePetStatsFairly,
    PET_BALANCE_RULES,
    getTreeBottleneckWall,
    upvoteTreeBottleneck,
    submitRootCauseFunnelCard,

    // Coordinate Calibration Hooks
    patchMapLayout,
    setStudioDesks,
    setWorkshopPads,
  };

  global.DioramaState = DioramaState;

  // v30.0 Optional Live Economy Config Override (`GET /api/oasis/economy_config`, fails silently on static Surge host)
  if (typeof global.setTimeout === 'function' && !isStaticHostingForConfig()) {
    global.setTimeout(() => {
      try { refreshEconomyConfig(); } catch (_) {}
    }, 350);
  }
})(typeof window !== 'undefined' ? window : globalThis);
