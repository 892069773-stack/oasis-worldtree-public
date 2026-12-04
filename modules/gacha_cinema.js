/**
 * modules/gacha_cinema.js — 《绿洲工区 · 世界树》原创「摇动世界树 · 命运金果大祈愿」剧场
 * Namespace: `window.OasisModules.GachaCinema`
 *
 * Original World-Tree Gacha Ritual & Cinema System:
 * - Phase A: Interactive Sunlit World-Tree Pull Ritual (`拉绳摇树` click / downward drag, auto-snaps smoothly at 0.72s)
 * - Phase B: Pure CSS/Canvas Shooting-Star & Golden-Card Reveal Animations (ZERO external media files, 0 HTTP 404s!)
 * - 3 Original 5★ Signature Celebrations (Pure 2D Storybook Canvas + Procedural Web Audio):
 *     1. `capybara`   — 🍊 水豚大仙·金果天降 (Zen Fortune: sunglasses capybara on pastel rainbow cloud nods calmly -> giant golden yuzu splits!)
 *     2. `corgi_crit` — 🐶 小绿暴击·紫变金逆转！(Hilarious Fake-Out: calm 4★ purple fruit -> record scratch -> lobby Corgi 小绿 headbutts it to gold!)
 *     3. `tehtaric`   — ☕ 南洋拉茶·金杯倾泻 (Workplace Chill Epic: golden kopitiam teapot slow-mo pours liquid-gold starlight teh tarik -> golden fireworks!)
 * - Tactile 3D Flipping Blind-Box Fruit Card Reveal Stage (`世界树盲盒果实卡`) with staggered wave flip & Volcengine Ark 5★ blessing banner
 * - Zero CSS blur overlay filters, strict `esc()` XSS escaping, honors `DioramaState.isAudioMuted()`, clean legacy alias mapping
 */
(function (global) {
  'use strict';

  const MODULE_VERSION = '33.1.0';
  const STYLE_ID = 'oasis-gacha-cinema-style';
  const HALL_OVERLAY_ID = 'oasis-gacha-hall-overlay';
  const CINEMA_OVERLAY_ID = 'oasis-gacha-cinema-overlay';
  const SSR_CYCLE_STORAGE_KEY = 'oasis_gacha_worldtree_cycle_v2';
  const ARK_BLESSING_TIMEOUT_MS = 2600;

  const SSR_VARIANTS = Object.freeze(['capybara', 'corgi_crit', 'tehtaric']);

  // Silent backwards-compatibility mapping for legacy caller IDs
  const LEGACY_VARIANT_ALIASES = Object.freeze({
    starrail: 'capybara',
    jjk: 'corgi_crit',
    genshin: 'tehtaric',
  });

  function normalizeVariant(raw, fallback = 'capybara') {
    const key = String(raw || '').toLowerCase().trim();
    if (!key) return fallback;
    if (key === 'sr' || key === 'r') return key;
    if (SSR_VARIANTS.includes(key)) return key;
    if (Object.prototype.hasOwnProperty.call(LEGACY_VARIANT_ALIASES, key)) {
      return LEGACY_VARIANT_ALIASES[key];
    }
    return fallback;
  }

  function normalizeSsrStyle(raw) {
    const key = String(raw || '').toLowerCase().trim();
    if (!key || key === 'auto') return 'auto';
    if (SSR_VARIANTS.includes(key)) return key;
    if (Object.prototype.hasOwnProperty.call(LEGACY_VARIANT_ALIASES, key)) {
      return LEGACY_VARIANT_ALIASES[key];
    }
    return 'auto';
  }

  const VARIANT_META = Object.freeze({
    capybara: {
      id: 'capybara',
      emoji: '🍊',
      shortLabel: '🍊 水豚大仙·金果天降',
      shortLabelEn: '🍊 Zen Capybara · Golden Fruit',
      shortLabelJa: '🍊 カピバラ仙人・黄金果実降臨',
      fullTitle: '水豚大仙 · 金果天降',
      fullTitleEn: 'Zen Capybara · Golden Starlight Drop',
      fullTitleJa: 'カピバラ仙人・黄金の星果実',
      subtitle: '墨镜水豚踏彩云缓降，淡定一点头送来满屏金柑好运',
      subtitleEn: 'Sunglasses capybara glides on rainbow clouds bringing golden fortune',
      subtitleJa: 'サングラスのカピバラが虹雲に乗って黄金の幸運をお届け',
      calloutSub: '心静自然出金 · 稳如水豚大仙',
      calloutSubEn: 'Stay chill, strike gold · Capybara Blessing',
      calloutSubJa: '心穏やかに黄金引き・カピバラ仙人の祝福',
      badge: '5★ 绿洲彩蛋 · 佛系赐福',
      badgeEn: '5★ Oasis Special · Zen Blessing',
      badgeJa: '5★ オアシス演出・癒やし祝福',
      accent: '#f59e0b',
      accent2: '#fde047',
      videoSrc: '',
      canvasDurationMs: 2850,
    },
    corgi_crit: {
      id: 'corgi_crit',
      emoji: '🐶',
      shortLabel: '🐶 小绿暴击·紫变金逆转',
      shortLabelEn: '🐶 Corgi Crit · Purple-to-Gold Flip',
      shortLabelJa: '🐶 コーギー会心・紫から金へ大逆転',
      fullTitle: '小绿暴击 · 紫变金逆转！',
      fullTitleEn: 'Xiaodu Corgi Crit · Golden Reversal!',
      fullTitleJa: 'シャオドゥ会心・黄金大逆転！',
      subtitle: '本来只是紫果…小绿闪电头槌护主改命成金卡！',
      subtitleEn: 'Looks like 4★ purple... until Corgi Xiaodu headbutts it into 5★ Gold!',
      subtitleJa: '4★紫かと思いきや…コーギーの頭突きで5★黄金カードへ大逆転！',
      calloutSub: '小绿护主 · 紫变金暴击！',
      calloutSubEn: 'Corgi Crit · Purple to 5★ Gold!',
      calloutSubJa: 'シャオドゥ会心の一撃・5★黄金確定！',
      badge: '5★ 绿洲彩蛋 · 紫变金暴击',
      badgeEn: '5★ Oasis Special · Crit Reversal',
      badgeJa: '5★ オアシス演出・会心逆転',
      accent: '#fb923c',
      accent2: '#fde047',
      videoSrc: '',
      canvasDurationMs: 2920,
    },
    tehtaric: {
      id: 'tehtaric',
      emoji: '☕',
      shortLabel: '☕ 南洋拉茶·流星金卡',
      shortLabelEn: '☕ Nanyang Teh Tarik · Shooting Star',
      shortLabelJa: '☕ 南洋テタレ・流星の黄金カード',
      fullTitle: '南洋拉茶 · 流星金杯倾泻',
      fullTitleEn: 'Nanyang Teh Tarik · Golden Starlight Pour',
      fullTitleJa: '南洋テタレ・黄金スターライトの煌めき',
      subtitle: '金壶高空慢拉星光茶瀑，流星划破夜空绽放满屏金光',
      subtitleEn: 'Liquid-gold starlight pours from above as shooting stars light up the sky',
      subtitleJa: '黄金の星茶が降り注ぎ、流れ星が空いっぱいに輝く',
      calloutSub: '慢拉一杯星光茶 · 倾泻满屏好金运',
      calloutSubEn: 'A warm cup of starlight · Golden luck unlocked',
      calloutSubJa: '星光のミルクティー・黄金の幸運が満ちる',
      badge: '5★ 绿洲彩蛋 · 流星金运',
      badgeEn: '5★ Oasis Special · Shooting Star',
      badgeJa: '5★ オアシス演出・流星ゴールド',
      accent: '#d97706',
      accent2: '#fef08a',
      videoSrc: '',
      canvasDurationMs: 2880,
    },
    sr: {
      id: 'sr',
      emoji: '🪻',
      shortLabel: '🪻 紫兰星果·芬芳绽放',
      shortLabelEn: '🪻 Lavender Star · 4★ Bloom',
      shortLabelJa: '🪻 ラベンダースター・4★開花',
      fullTitle: '紫兰星果 · 芬芳绽放',
      fullTitleEn: 'Lavender Star · 4★ Treasure',
      fullTitleJa: 'ラベンダースター・4★レア獲得',
      subtitle: '薰衣草光晕盘旋落下，四星萌宠与限定穿搭盛放',
      subtitleEn: 'Lavender starlight swirls down with a 4★ outfit or rare pet',
      subtitleJa: 'ラベンダーの星光が舞い降り、4★コーデ・レアペットが登場',
      calloutSub: '紫兰花开 · 四星好礼降临',
      calloutSubEn: 'Lavender Bloom · 4★ Reward',
      calloutSubJa: 'ラベンダー開花・4★報酬獲得',
      badge: '4★ SR · 紫兰星果',
      badgeEn: '4★ SR · Starlight',
      badgeJa: '4★ SR・スターライト',
      accent: '#c084fc',
      accent2: '#f0abfc',
      videoSrc: '',
      canvasDurationMs: 2050,
    },
    r: {
      id: 'r',
      emoji: '🌿',
      shortLabel: '🌿 青叶流星·清爽相逢',
      shortLabelEn: '🌿 Emerald Leaf · Cozy Gift',
      shortLabelJa: '🌿 若葉の流星・ほっこりギフト',
      fullTitle: '青叶流星 · 清爽相逢',
      fullTitleEn: 'Emerald Starlight · 3★ Cozy Drop',
      fullTitleJa: '若葉の流星・3★ギフト獲得',
      subtitle: '世界树嫩叶滚落一颗青蓝星果，轻快弹开今日装扮与补给',
      subtitleEn: 'A fresh dewdrop fruit rolls off the World Tree with cozy accessories',
      subtitleJa: '世界樹の若葉から星の実が転がり、可愛いアイテムをお届け',
      calloutSub: '青叶晨露 · 轻盈好运已入袋',
      calloutSubEn: 'Morning Dew · Cozy Reward Claimed',
      calloutSubJa: '朝露のきらめき・アイテム獲得',
      badge: '3★ R · 青叶流露',
      badgeEn: '3★ R · Cozy Drop',
      badgeJa: '3★ R・若葉ドロップ',
      accent: '#2dd4bf',
      accent2: '#67e8f9',
      videoSrc: '',
      canvasDurationMs: 1550,
    },
  });

  const MVP_SINGLE_COST = 60;
  const MVP_TEN_COST = 540;
  const MVP_PITY_MAX = 70;
  const GACHA_VOUCHER_LS_KEY = 'oasis_gacha_lucky_vouchers_v1';
  const GACHA_PETS_LS_KEY = 'oasis_gacha_unlocked_pets_v1';
  const LEGENDARY_FORGE_OVERLAY_ID = 'oasis-legendary-pet-forge-modal';
  const GACHA_SUMMON_BGM_SRC = 'media/bgm/bgm_gacha_summon_ref.mp3?v=33.1';
  const JJK_GACHA_BGM_SRC = GACHA_SUMMON_BGM_SRC;
  const GACHA_REVEAL_SFX = Object.freeze({
    R: 'media/sfx/gacha_reveal_r.mp3?v=33.1',
    SR: 'media/sfx/gacha_reveal_sr.mp3?v=33.1',
    SSR: 'media/sfx/gacha_reveal_ssr.mp3?v=33.1',
  });
  const GACHA_REVEAL_DUR_SEC = Object.freeze({
    R: 1.55,
    SR: 2.25,
    SSR: 3.35,
  });

  // Upgraded v33.4 Flagship Pool (100% Pure Pulls — Zero Confusing DIY Ticket Drops in Gacha):
  // - 5 Ostentatious 5★ Legendary Outfits (`outfit_091`, `outfit_096`, `outfit_101`, `outfit_107`, `outfit_108`)
  // - Multi-category 5★ SSR / 4★ SR / 3★ R Spirit Pets (`东方瑞兽` / `治愈萌兽` / `星灵奇幻` / `赛博机甲`)
  // - Super-rare 0.6% 5★ Physical Mini-Swag Lucky Ticket (`OASIS-GIFT-XXXX`, hard pity at 70 pulls = 4,200✨!)
  const GACHA_ART_VER = '33.4';
  const PET_CATEGORY_META = Object.freeze({
    '东方瑞兽': Object.freeze({ icon: '🐉', bg: 'linear-gradient(135deg,#FEF08A 0%,#F59E0B 100%)', fg: '#451A03', border: '#D97706' }),
    '治愈萌兽': Object.freeze({ icon: '🐾', bg: 'linear-gradient(135deg,#FED7AA 0%,#FB923C 100%)', fg: '#431407', border: '#EA580C' }),
    '星灵奇幻': Object.freeze({ icon: '✨', bg: 'linear-gradient(135deg,#E9D5FF 0%,#A855F7 100%)', fg: '#2E1065', border: '#9333EA' }),
    '赛博机甲': Object.freeze({ icon: '🤖', bg: 'linear-gradient(135deg,#BAE6FD 0%,#38BDF8 100%)', fg: '#082F49', border: '#0284C7' }),
  });
  function renderPetCategoryPillHtml(category, compact = false) {
    const key = String(category || '').trim();
    const meta = PET_CATEGORY_META[key];
    if (!meta) return '';
    const cls = compact ? 'ogc-pet-cat-pill compact' : 'ogc-pet-cat-pill';
    return `<span class="${cls}" style="background:${meta.bg};color:${meta.fg};border-color:${meta.border}">${meta.icon} ${esc(key)}</span>`;
  }
  const FORGED_CODE_PETS_LS_KEY = 'oasis_forged_code_pets_v1';
  const recentPulledItemIds = [];
  const GACHA_CUTSCENE_ASSETS = Object.freeze({
    gate: `sprites/gacha/anim_starlight_gate.webp?v=${GACHA_ART_VER}`,
    supernova: `sprites/gacha/anim_ssr_supernova.webp?v=${GACHA_ART_VER}`,
  });
  const GACHA_BANNER_KV_ASSETS = Object.freeze({
    outfits: `sprites/gacha/kv_banner_couture.webp?v=${GACHA_ART_VER}`,
    forge_pets: `sprites/gacha/kv_banner_pets.webp?v=${GACHA_ART_VER}`,
    merch_voucher: `sprites/gacha/kv_banner_gifts.webp?v=${GACHA_ART_VER}`,
    standard_all: `sprites/gacha/kv_banner_worldtree.webp?v=${GACHA_ART_VER}`,
  });

  const gachaArtImageCache = new Map();
  let gachaArtPreloadedForBanner = new Set();
  function getGachaArtImage(src) {
    if (!src || typeof src !== 'string' || typeof Image === 'undefined') return null;
    let img = gachaArtImageCache.get(src);
    if (!img) {
      img = new Image();
      img.decoding = 'async';
      img.src = src;
      gachaArtImageCache.set(src, img);
    }
    return (img && img.complete && img.naturalWidth > 0) ? img : null;
  }
  function preloadAllGachaArtworks(poolKeyOpt) {
    if (typeof Image === 'undefined') return;
    const pk = poolKeyOpt && BANNER_POOLS_BY_KEY[poolKeyOpt] ? poolKeyOpt : activeHallPoolKey || 'outfits';
    if (gachaArtPreloadedForBanner.has(pk)) return;
    gachaArtPreloadedForBanner.add(pk);
    Object.values(GACHA_CUTSCENE_ASSETS).forEach(getGachaArtImage);
    if (GACHA_BANNER_KV_ASSETS[pk]) getGachaArtImage(GACHA_BANNER_KV_ASSETS[pk]);
    const p = BANNER_POOLS_BY_KEY[pk];
    if (p) {
      ['SSR', 'SR'].forEach(tier => {
        (p[tier] || []).forEach(it => { if (it && it.artSrc) getGachaArtImage(it.artSrc); });
      });
    }
  }

  // v33.2 All-Inclusive Non-Chuunibyou Item & 4-Banner Catalog with Bespoke WebP Illustrations
  const GACHA_ITEMS = Object.freeze({
    ssr_outfit_091: {
      id: 'outfit_091', kind: 'outfit', outfitId: 'outfit_091', isExclusiveOutfit: true,
      artSrc: `sprites/gacha/item_ssr_swan_wings.webp?v=${GACHA_ART_VER}`,
      name: '🪽 5★ 流光高定 · 晨曦天鹅绒羽翼礼服',
      nameEn: '🪽 5★ Couture · Dawn Swan-Feather Regalia',
      nameJa: '🪽 5★ 限定ドレス・朝焼け白鳥の羽翼礼服',
      icon: '🪽', rarity: 'SSR', stars: 5,
      rewardText: '🪽 5★ 飞行羽翼高定礼服直入衣橱！',
      rewardTextEn: '🪽 5★ Flying Wing Couture Unlocked!',
      rewardTextJa: '🪽 5★ 飛行羽翼ドレスを解放！',
      desc: '5★ 飞行特效高定礼服！穿戴后在全地图轻盈离地飞行漫步，身后舒展巨幅流光白金六翼与晨曦光环！',
    },
    ssr_outfit_096: {
      id: 'outfit_096', kind: 'outfit', outfitId: 'outfit_096', isExclusiveOutfit: true,
      artSrc: `sprites/gacha/item_ssr_starry_cloak.webp?v=${GACHA_ART_VER}`,
      name: '🌌 5★ 流光高定 · 极夜星河织金披风',
      nameEn: '🌌 5★ Couture · Midnight Galaxy Woven-Gold Cloak',
      nameJa: '🌌 5★ 限定礼装・極夜星河の織金マント',
      icon: '🌌', rarity: 'SSR', stars: 5,
      rewardText: '🌌 5★ 极夜星盘悬浮披风直入衣橱！',
      rewardTextEn: '🌌 5★ Levitating Galaxy Cloak Unlocked!',
      rewardTextJa: '🌌 5★ 星盤浮遊マントを解放！',
      desc: '5★ 飞行特效高定礼装！穿戴后悬浮漫步，背后轮转巨型黄金占星罗盘，披风流淌璀璨银河星辉！',
    },
    ssr_outfit_101: {
      id: 'outfit_101', kind: 'outfit', outfitId: 'outfit_101', isExclusiveOutfit: true,
      artSrc: `sprites/gacha/item_ssr_cloud_hanfu.webp?v=${GACHA_ART_VER}`,
      name: '🗡️ 5★ 国风高定 · 云海青莲御剑礼装',
      nameEn: '🗡️ 5★ Couture · Cloud-Lotus Sword-Flight Hanfu',
      nameJa: '🗡️ 5★ 限定漢服・雲海青蓮の御剣礼装',
      icon: '🗡️', rarity: 'SSR', stars: 5,
      rewardText: '🗡️ 5★ 踏剑飞行国风礼装直入衣橱！',
      rewardTextEn: '🗡️ 5★ Sword-Flight Hanfu Unlocked!',
      rewardTextJa: '🗡️ 5★ 御剣飛行礼装を解放！',
      desc: '5★ 御剑飞行特效华服！穿戴后脚踏青霜宝剑腾空飞行，身后五柄莲华灵剑与流光云绶翩然随行！',
    },
    ssr_outfit_107: {
      id: 'outfit_107', kind: 'outfit', outfitId: 'outfit_107', isExclusiveOutfit: true,
      artSrc: `sprites/gacha/item_ssr_aurora_tech.webp?v=${GACHA_ART_VER}`,
      name: '✨ 5★ 未来高定 · 极光流影轻机能套装',
      nameEn: '✨ 5★ Couture · Aurora Prism Flight Suit',
      nameJa: '✨ 5★ 限定スーツ・オーロラプリズム飛行装',
      icon: '✨', rarity: 'SSR', stars: 5,
      rewardText: '✨ 5★ 极光光翼飞行套装直入衣橱！',
      rewardTextEn: '✨ 5★ Aurora Flight Suit Unlocked!',
      rewardTextJa: '✨ 5★ オーロラ光翼スーツを解放！',
      desc: '5★ 极光飞行特效潮服！双肩展开六片虹彩极光能量羽翼，离地悬浮穿梭工区与花园！',
    },
    ssr_outfit_108: {
      id: 'outfit_108', kind: 'outfit', outfitId: 'outfit_108', isExclusiveOutfit: true,
      artSrc: `sprites/gacha/item_ssr_worldtree_crown.webp?v=${GACHA_ART_VER}`,
      name: '🌿 5★ 世界树典藏 · 万象星冕精灵华服',
      nameEn: '🌿 5★ Couture · World-Tree Monarch Fairy Gown',
      nameJa: '🌿 5★ 世界樹典蔵・万象星冠フェアリー礼服',
      icon: '🌿', rarity: 'SSR', stars: 5,
      rewardText: '🌿 5★ 翡翠蝶翼飞行华服直入衣橱！',
      rewardTextEn: '🌿 5★ World-Tree Fairy Wings Unlocked!',
      rewardTextJa: '🌿 5★ 世界樹の蝶翼ドレスを解放！',
      desc: '常驻池镇馆 5★ 典藏！舒展翡翠金脉精灵蝶翼轻盈飞行，周身环绕世界树金叶祝福！',
    },
    ssr_pet_qilin: {
      id: 'ssr_pet_qilin', kind: 'pet', petStar: 5, petCategory: '东方瑞兽', raidBonusPct: 34, petSpecies: 'dragon', petEmoji: '🐉', auraHex: '#f59e0b',
      artSrc: `sprites/gacha/item_ssr_qilin_pet.webp?v=${GACHA_ART_VER}`,
      name: '5★ 东方瑞兽 · 踏云小麒麟',
      nameEn: '5★ Oriental Mythic · Cloud-Strider Qilin',
      nameJa: '5★ 東洋瑞獣・踏雲ちび麒麟',
      icon: '🐉', rarity: 'SSR', stars: 5,
      rewardText: '🐾 东方瑞兽 5★ SSR（战力 235 · 串门采风 +34%✨）',
      desc: '【东方瑞兽】脚踏金纹祥云的 5★ 踏云小麒麟！祥瑞加身，派去隔壁部门 Skill 基地串门享 +34% 星光加成！',
    },
    ssr_pet_koi: {
      id: 'ssr_pet_koi_spirit', kind: 'pet', petStar: 5, petCategory: '东方瑞兽', raidBonusPct: 33, petSpecies: 'puffer', petEmoji: '🎏', auraHex: '#fb7185',
      artSrc: `sprites/gacha/item_ssr_koi_spirit.webp?v=${GACHA_ART_VER}`,
      name: '5★ 东方瑞兽 · 锦鲤福神兽',
      nameEn: '5★ Oriental Mythic · Fortune Koi Spirit',
      nameJa: '5★ 東洋瑞獣・福神錦鯉',
      icon: '🎏', rarity: 'SSR', stars: 5,
      rewardText: '🐾 东方瑞兽 5★ SSR（战力 232 · 串门采风 +33%✨）',
      desc: '【东方瑞兽】流光红金鳞羽的 5★ 锦鲤福神兽！工区许愿头号好运神兽，串门采风享 +33% 星光加成！',
    },
    ssr_pet_unicorn: {
      id: 'ssr_pet_unicorn', kind: 'pet', petStar: 5, petCategory: '星灵奇幻', raidBonusPct: 33, petSpecies: 'deer', petEmoji: '🦄', auraHex: '#c084fc',
      artSrc: `sprites/gacha/item_ssr_unicorn_pet.webp?v=${GACHA_ART_VER}`,
      name: '5★ 星灵奇幻 · 星穹独角兽',
      nameEn: '5★ Astral Fantasy · Astral Unicorn',
      nameJa: '5★ 星霊幻想・星穹ユニコーン',
      icon: '🦄', rarity: 'SSR', stars: 5,
      rewardText: '🐾 星灵奇幻 5★ SSR（战力 234 · 串门采风 +33%✨）',
      desc: '【星灵奇幻】独角流转璀璨星云极光的 5★ 星穹独角兽！优雅灵动，跨部门串门采风享 +33% 星光加成！',
    },
    ssr_pet_phoenix_chick: {
      id: 'ssr_pet_phoenix_chick', kind: 'pet', petStar: 5, petCategory: '星灵奇幻', raidBonusPct: 34, petSpecies: 'owl', petEmoji: '🔥', auraHex: '#f97316',
      artSrc: `sprites/gacha/item_ssr_phoenix_chick.webp?v=${GACHA_ART_VER}`,
      name: '5★ 星灵奇幻 · 晨曦凤凰雏',
      nameEn: '5★ Astral Fantasy · Dawn Phoenix Chick',
      nameJa: '5★ 星霊幻想・朝焼けフェニックス雛',
      icon: '🔥', rarity: 'SSR', stars: 5,
      rewardText: '🐾 星灵奇幻 5★ SSR（战力 235 · 串门采风 +34%✨）',
      desc: '【星灵奇幻】双翼燃起温暖晨曦金焰的 5★ 晨曦凤凰雏！元气守护果园，跨部门采风享 +34% 星光加成！',
    },
    ssr_pet_cyber_shiba: {
      id: 'ssr_pet_cyber_shiba', kind: 'pet', petStar: 5, petCategory: '赛博机甲', raidBonusPct: 34, petSpecies: 'shiba', petEmoji: '🤖', auraHex: '#38bdf8',
      artSrc: `sprites/gacha/item_ssr_cyber_shiba.webp?v=${GACHA_ART_VER}`,
      name: '5★ 赛博机甲 · 星核机械小柴',
      nameEn: '5★ Cyber Mecha · Starcore Mecha Shiba',
      nameJa: '5★ サイバーメカ・星核メカ柴犬',
      icon: '🤖', rarity: 'SSR', stars: 5,
      rewardText: '🐾 赛博机甲 5★ SSR（战力 235 · 串门采风 +34%✨）',
      desc: '【赛博机甲】搭载量子星核动力与全息护目镜的 5★ 星核机械小柴！极客神宠，串门采风享 +34% 星光加成！',
    },
    ssr_pet_golden_retriever: {
      id: 'ssr_pet_golden_retriever', kind: 'pet', petStar: 5, petCategory: '治愈萌兽', raidBonusPct: 32, petSpecies: 'corgi', petEmoji: '🐕', auraHex: '#fbbf24',
      artSrc: `sprites/gacha/item_ssr_golden_retriever.webp?v=${GACHA_ART_VER}`,
      name: '5★ 治愈萌兽 · 流光金毛大圣犬',
      nameEn: '5★ Cozy Companion · Sunbeam Golden Retriever',
      nameJa: '5★ 癒やし萌獣・流光ゴールデンレトリバー',
      icon: '🐕', rarity: 'SSR', stars: 5,
      rewardText: '🐾 治愈萌兽 5★ SSR（战力 230 · 串门采风 +32%✨）',
      desc: '【治愈萌兽】披着暖阳流光的 5★ 流光金毛大圣犬！全工区头号治愈系大暖汪，串门采风享 +32% 星光加成！',
    },
    ssr_pet_star_fox: {
      id: 'ssr_pet_star_fox', kind: 'pet', petStar: 5, petCategory: '东方瑞兽', raidBonusPct: 32, petSpecies: 'red_panda', petEmoji: '🦊', auraHex: '#f59e0b',
      artSrc: `sprites/gacha/item_ssr_star_fox.webp?v=${GACHA_ART_VER}`,
      name: '🦊 5★ 东方瑞兽 · 青丘星辉小灵狐',
      nameEn: '🦊 5★ Oriental Mythic · Starlight Nine-Tail Fox',
      nameJa: '🦊 5★ 東洋瑞獣・星輝の九尾キツネ',
      icon: '🦊', rarity: 'SSR', stars: 5,
      rewardText: '🐾 东方瑞兽 SSR（战力 225 · 串门采风 +32%✨）',
      desc: '【东方瑞兽】灵宠池限定 5★ 星辉灵狐！蓬松星光狐尾相伴，派去隔壁部门 Skill 基地串门享 +32% 星光加成！',
    },
    ssr_pet_capybara: {
      id: 'ssr_pet_zen_capybara', kind: 'pet', petStar: 5, petCategory: '治愈萌兽', raidBonusPct: 30, petSpecies: 'capybara', petEmoji: '🍊', auraHex: '#f59e0b',
      artSrc: `sprites/gacha/item_ssr_capybara.webp?v=${GACHA_ART_VER}`,
      name: '🍊 5★ 治愈萌兽 · 墨镜金柑水豚仙',
      nameEn: '🍊 5★ Cozy Companion · Golden Yuzu Capybara',
      nameJa: '🍊 5★ 癒やし萌獣・金柑サングラスカピバラ',
      icon: '🍊', rarity: 'SSR', stars: 5,
      rewardText: '🐾 治愈萌兽 SSR（战力 225 · 串门采风 +30%✨）',
      desc: '【治愈萌兽】泡着柚子温泉头顶金柑的 5★ 水豚大师！情绪超稳定，跨部门串门采风享 +30% 星光加成！',
    },
    ssr_pet_cloud_deer: {
      id: 'ssr_pet_cloud_deer', kind: 'pet', petStar: 5, petCategory: '星灵奇幻', raidBonusPct: 29, petSpecies: 'otter', petEmoji: '🦌', auraHex: '#38bdf8',
      artSrc: `sprites/gacha/item_ssr_cloud_deer.webp?v=${GACHA_ART_VER}`,
      name: '🦌 5★ 星灵奇幻 · 云梦星角小灵鹿',
      nameEn: '🦌 5★ Astral Fantasy · Cloud-Antler Spirit Fawn',
      nameJa: '🦌 5★ 星霊幻想・雲夢の星角バンビ',
      icon: '🦌', rarity: 'SSR', stars: 5,
      rewardText: '🐾 星灵奇幻 SSR（战力 225 · 串门采风 +29%✨）',
      desc: '【星灵奇幻】鹿角点缀星辰露珠的治愈系 5★ 小灵鹿，与自制灵宠自由切换，串门采风享 +29% 星光加成！',
    },
    ssr_pet_jade_dragon: {
      id: 'ssr_pet_jade_dragon', kind: 'pet', petStar: 5, petCategory: '东方瑞兽', raidBonusPct: 33, petSpecies: 'dragon', petEmoji: '🐉', auraHex: '#2dd4bf',
      artSrc: `sprites/gacha/item_ssr_jade_dragon.webp?v=${GACHA_ART_VER}`,
      name: '🐉 5★ 东方瑞兽 · 苍穹云海小青龙',
      nameEn: '🐉 5★ Oriental Mythic · Azure Cloud-Sea Dragonling',
      nameJa: '🐉 5★ 東洋瑞獣・蒼穹雲海のちび青龍',
      icon: '🐉', rarity: 'SSR', stars: 5,
      rewardText: '🐾 东方瑞兽 SSR（战力 228 · 串门采风 +33%✨）',
      desc: '【东方瑞兽】怀抱璀璨龙珠踏云而来的 5★ 祥瑞小青龙！全工区高人气神兽，隔壁基地采风享 +33% 星光加成！',
    },
    ssr_pet_moon_bunny: {
      id: 'ssr_pet_moon_bunny', kind: 'pet', petStar: 5, petCategory: '东方瑞兽', raidBonusPct: 31, petSpecies: 'bunny', petEmoji: '🐰', auraHex: '#fde047',
      artSrc: `sprites/gacha/item_ssr_moon_bunny.webp?v=${GACHA_ART_VER}`,
      name: '🐰 5★ 东方瑞兽 · 广寒桂影玉兔仙',
      nameEn: '🐰 5★ Oriental Mythic · Moonlit Osmanthus Jade Bunny',
      nameJa: '🐰 5★ 東洋瑞獣・月影金木犀の玉兎',
      icon: '🐰', rarity: 'SSR', stars: 5,
      rewardText: '🐾 东方瑞兽 SSR（战力 225 · 串门采风 +31%✨）',
      desc: '【东方瑞兽】头戴桂花金冠手提星灯的 5★ 月宫玉兔！乖巧治愈，跨部门串门采风享 +31% 星光加成！',
    },
    ssr_gift_headphones: {
      id: 'ssr_lucky_swag_ticket', isPhysicalTicket: true, kind: 'lucky_ticket',
      artSrc: `sprites/gacha/item_ssr_gift_headphones.webp?v=${GACHA_ART_VER}`,
      name: '🎧 5★ 实物大奖礼券 · 旗舰无线降噪耳机礼盒',
      nameEn: '🎧 5★ Physical Gift Voucher · Wireless ANC Headphones',
      nameJa: '🎧 5★ 実物ギフト券・ワイヤレスNCヘッドホン',
      icon: '🎧', rarity: 'SSR', stars: 5,
      rewardText: '🎁 匿名实物礼券码 OASIS-GIFT-XXXX',
      desc: '70 抽硬保底实物大奖！自动签发唯一匿名核销码 OASIS-GIFT-XXXX 存入背包，凭码线下匿名兑换，零工号记录！',
    },
    ssr_gift_keyboard: {
      id: 'ssr_gift_keyboard_ticket', isPhysicalTicket: true, kind: 'lucky_ticket',
      artSrc: `sprites/gacha/item_ssr_gift_keyboard.webp?v=${GACHA_ART_VER}`,
      name: '⌨️ 5★ 实物大奖礼券 · 客制化机械键盘礼盒',
      nameEn: '⌨️ 5★ Physical Gift Voucher · Custom Mechanical Keyboard',
      nameJa: '⌨️ 5★ 実物ギフト券・カスタムメカニカルキーボード',
      icon: '⌨️', rarity: 'SSR', stars: 5,
      rewardText: '🎁 匿名实物礼券码 OASIS-GIFT-XXXX',
      desc: '心意好礼池限定 5★ 实物礼券！自动生成唯一匿名码 OASIS-GIFT-XXXX 存入背包，支持线下兑奖！',
    },
    ssr_gift_pillow: {
      id: 'ssr_gift_ergonomic_pillow_ticket', isPhysicalTicket: true, kind: 'lucky_ticket',
      artSrc: `sprites/gacha/item_ssr_ergonomic_pillow.webp?v=${GACHA_ART_VER}`,
      name: '🛋️ 5★ 实物大奖礼券 · 云感人体工学护腰套装礼盒',
      nameEn: '🛋️ 5★ Physical Gift Voucher · Cloud Ergonomic Cushion Set',
      nameJa: '🛋️ 5★ 実物ギフト券・人間工学ランバークッション礼盒',
      icon: '🛋️', rarity: 'SSR', stars: 5,
      rewardText: '🎁 匿名实物礼券码 OASIS-GIFT-XXXX',
      desc: '工位久坐救星 5★ 护腰记忆棉靠垫与颈枕套装礼券！凭唯一匿名码线下兑换！',
    },
    sr_outfit_velvet: {
      id: 'gacha_sr_outfit_021', kind: 'outfit', outfitId: 'outfit_021', isExclusiveOutfit: true,
      artSrc: `sprites/gacha/item_sr_velvet_dress.webp?v=${GACHA_ART_VER}`,
      name: '👗 4★ 典雅穿搭 · 狮城星耀丝绒晚礼服',
      icon: '👗', rarity: 'SR', stars: 4,
      rewardText: '👗 4★ 限定礼服已收入背包衣橱！',
      desc: '午夜蓝丝绒镶嵌细碎星钻的 4★ 晚礼服，解锁后永久收入随身背包与衣橱！',
    },
    sr_outfit_sakura: {
      id: 'gacha_sr_outfit_025', kind: 'outfit', outfitId: 'outfit_025', isExclusiveOutfit: true,
      artSrc: `sprites/gacha/item_sr_sakura_coat.webp?v=${GACHA_ART_VER}`,
      name: '🌸 4★ 春日穿搭 · 东京落樱轻羽风衣',
      icon: '🌸', rarity: 'SR', stars: 4,
      rewardText: '🌸 4★ 落樱风衣已收入背包衣橱！',
      desc: '温柔樱花粉与象牙白剪裁的 4★ 轻羽风衣，日常通勤与逛庭院都超百搭！',
    },
    sr_outfit_tuxedo: {
      id: 'gacha_sr_outfit_029', kind: 'outfit', outfitId: 'outfit_029', isExclusiveOutfit: true,
      artSrc: `sprites/gacha/item_sr_velvet_dress.webp?v=${GACHA_ART_VER}`,
      name: '🎻 4★ 音乐会穿搭 · 晨星交响首席礼服',
      icon: '🎻', rarity: 'SR', stars: 4,
      rewardText: '🎻 4★ 交响礼服已收入背包衣橱 + 💎紫水晶×1',
      mats: { amber: 1, leaf: 2 },
      desc: '黑金丝绒剪裁配金色领结的 4★ 音乐会礼服，附赠紫水晶建材！',
    },
    sr_outfit_celadon: {
      id: 'gacha_sr_outfit_033', kind: 'outfit', outfitId: 'outfit_033', isExclusiveOutfit: true,
      artSrc: `sprites/gacha/item_sr_celadon_robe.webp?v=${GACHA_ART_VER}`,
      name: '🍵 4★ 雅韵穿搭 · 江南天青汝窑刺绣茶服',
      icon: '🍵', rarity: 'SR', stars: 4, mats: { dew: 2, leaf: 2 },
      rewardText: '🍵 4★ 天青刺绣茶服直入衣橱 + 💧露水×2',
      desc: '温润天青色亚麻丝绸配白梅暗纹刺绣的 4★ 东方茶服，附赠清晨露水与绿叶！',
    },
    sr_outfit_pilot: {
      id: 'gacha_sr_outfit_037', kind: 'outfit', outfitId: 'outfit_037', isExclusiveOutfit: true,
      artSrc: `sprites/gacha/item_sr_pilot_jacket.webp?v=${GACHA_ART_VER}`,
      name: '🧥 4★ 潮酷穿搭 · 加州落日羊羔绒飞行夹克',
      icon: '🧥', rarity: 'SR', stars: 4, mats: { wood: 2, amber: 1 },
      rewardText: '🧥 4★ 落日飞行夹克直入衣橱 + 💎紫水晶×1',
      desc: '焦糖暖棕翻毛领配星辉胸针的 4★ 复古飞行员夹克，利落帅气！',
    },
    sr_outfit_academy: {
      id: 'gacha_sr_outfit_041', kind: 'outfit', outfitId: 'outfit_041', isExclusiveOutfit: true,
      artSrc: `sprites/gacha/item_sr_sakura_coat.webp?v=${GACHA_ART_VER}`,
      name: '🎓 4★ 学院穿搭 · 星辉金章格纹西装外套',
      icon: '🎓', rarity: 'SR', stars: 4, mats: { wood: 2, leaf: 2 },
      rewardText: '🎓 4★ 星辉学院西装直入衣橱！',
      desc: '英伦学院风金章格纹外套，工区开会与后花园漫步皆宜！',
    },
    sr_pet_shiba: {
      id: 'sr_pet_sunny_shiba', kind: 'pet', petStar: 4, petCategory: '治愈萌兽', raidBonusPct: 20, petSpecies: 'shiba', petEmoji: '🐕', auraHex: '#fb923c',
      artSrc: `sprites/gacha/item_sr_shiba_pet.webp?v=${GACHA_ART_VER}`,
      name: '🐕 4★ 治愈萌兽 · 暖阳围巾小柴犬',
      icon: '🐕', rarity: 'SR', stars: 4,
      rewardText: '🐾 4★ 治愈萌兽（串门采风星光 +20%）',
      desc: '【治愈萌兽】系着森系领巾提着果篮的元气小柴犬，去隔壁部门 Skill 基地串门享 +20% 星光加成！',
    },
    sr_pet_panda: {
      id: 'sr_pet_bamboo_panda', kind: 'pet', petStar: 4, petCategory: '治愈萌兽', raidBonusPct: 19, petSpecies: 'red_panda', petEmoji: '🐼', auraHex: '#34d399',
      artSrc: `sprites/gacha/item_sr_redpanda_pet.webp?v=${GACHA_ART_VER}`,
      name: '🐼 4★ 治愈萌兽 · 暖竹背篓小熊猫',
      icon: '🐼', rarity: 'SR', stars: 4, mats: { dew: 2 },
      rewardText: '🐾 4★ 治愈萌兽（串门采风星光 +19%）+ 💧露水×2',
      desc: '【治愈萌兽】背着精致青竹篓采灵叶的蓬松小熊猫，跨部门基地串门采风享 +19% 星光加成！',
    },
    sr_pet_snow_owl: {
      id: 'sr_pet_snow_owl', kind: 'pet', petStar: 4, petCategory: '星灵奇幻', raidBonusPct: 21, petSpecies: 'owl', petEmoji: '🦉', auraHex: '#60a5fa',
      artSrc: `sprites/gacha/item_sr_snow_owl.webp?v=${GACHA_ART_VER}`,
      name: '🦉 4★ 星灵奇幻 · 星占信使小雪鸮',
      icon: '🦉', rarity: 'SR', stars: 4, mats: { amber: 1 },
      rewardText: '🐾 4★ 星灵奇幻（采风星光 +21%）+ 💎紫水晶×1',
      desc: '【星灵奇幻】戴着黄铜占星单片镜与蓝围巾的圆滚滚雪鸮信使，串门采风享 +21% 星光加成！',
    },
    sr_pet_calico_cat: {
      id: 'sr_pet_calico_cat', kind: 'pet', petStar: 4, petCategory: '治愈萌兽', raidBonusPct: 19, petSpecies: 'cat', petEmoji: '🐱', auraHex: '#f472b6',
      artSrc: `sprites/gacha/item_sr_calico_cat.webp?v=${GACHA_ART_VER}`,
      name: '🐱 4★ 治愈萌兽 · 抹茶奶盖三花猫',
      icon: '🐱', rarity: 'SR', stars: 4, mats: { leaf: 3 },
      rewardText: '🐾 4★ 治愈萌兽（采风星光 +19%）+ 🍃绿叶×3',
      desc: '【治愈萌兽】系着抹茶奶油丝带守在暖茶杯旁的三花胖喵，串门采风享 +19% 星光加成！',
    },
    sr_pet_sea_otter: {
      id: 'sr_pet_sea_otter', kind: 'pet', petStar: 4, petCategory: '治愈萌兽', raidBonusPct: 20, petSpecies: 'otter', petEmoji: '🦦', auraHex: '#2dd4bf',
      artSrc: `sprites/gacha/item_sr_sea_otter.webp?v=${GACHA_ART_VER}`,
      name: '🦦 4★ 治愈萌兽 · 幻彩珍珠小海獭',
      icon: '🦦', rarity: 'SR', stars: 4, mats: { dew: 3 },
      rewardText: '🐾 4★ 治愈萌兽（采风星光 +20%）+ 💧露水×3',
      desc: '【治愈萌兽】仰泳在水波上双手捧着虹彩珍珠贝的微笑小海獭，串门采风享 +20% 星光加成！',
    },
    sr_pet_corgi: {
      id: 'sr_pet_starlight_corgi', kind: 'pet', petStar: 4, petCategory: '赛博机甲', raidBonusPct: 21, petSpecies: 'corgi', petEmoji: '🐶', auraHex: '#fbbf24',
      artSrc: `sprites/gacha/item_sr_corgi_pet.webp?v=${GACHA_ART_VER}`,
      name: '🐶 4★ 赛博机甲 · 星际护目镜小柯基',
      icon: '🐶', rarity: 'SR', stars: 4, mats: { wood: 2, leaf: 1 },
      rewardText: '🐾 4★ 赛博机甲（采风星光 +21%）',
      desc: '【赛博机甲】戴着复古飞行护目镜与星图领巾的快乐短腿柯基，串门采风享 +21% 星光加成！',
    },
    sr_pet_white_tiger: {
      id: 'sr_pet_white_tiger', kind: 'pet', petStar: 4, petCategory: '东方瑞兽', raidBonusPct: 22, petSpecies: 'tiger', petEmoji: '🐯', auraHex: '#38bdf8',
      artSrc: `sprites/gacha/item_sr_white_tiger.webp?v=${GACHA_ART_VER}`,
      name: '🐯 4★ 东方瑞兽 · 金铃绒雪小白虎',
      icon: '🐯', rarity: 'SR', stars: 4, mats: { amber: 1, wood: 2 },
      rewardText: '🐾 4★ 东方瑞兽（采风星光 +22%）+ 💎紫水晶×1',
      desc: '【东方瑞兽】脖系金铃铛在雪花里扑蝶的奶凶小白虎幼崽，守护果园与串门采风享 +22% 加成！',
    },
    sr_pet_alpaca: {
      id: 'sr_pet_rainbow_alpaca', kind: 'pet', petStar: 4, petCategory: '治愈萌兽', raidBonusPct: 18, petSpecies: 'goat', petEmoji: '🦙', auraHex: '#e879f9',
      artSrc: `sprites/gacha/item_sr_alpaca_pet.webp?v=${GACHA_ART_VER}`,
      name: '🦙 4★ 治愈萌兽 · 彩虹围巾云朵羊驼',
      icon: '🦙', rarity: 'SR', stars: 4, mats: { leaf: 2, dew: 2 },
      rewardText: '🐾 4★ 治愈萌兽（采风星光 +18%）',
      desc: '【治愈萌兽】蓬松得像棉花糖一样围着马卡龙彩虹围巾的小羊驼，串门采风享 +18% 星光加成！',
    },
    sr_gift_coffee: {
      id: 'sr_gift_coffee_voucher', isPhysicalTicket: true, kind: 'lucky_ticket',
      artSrc: `sprites/gacha/item_sr_coffee_gift.webp?v=${GACHA_ART_VER}`,
      name: '☕ 4★ 暖心礼券 · 精品手冲咖啡下午茶券',
      icon: '☕', rarity: 'SR', stars: 4,
      rewardText: '☕ 匿名咖啡礼券码 OASIS-GIFT-XXXX',
      desc: '心意好礼池专属 4★ 精品咖啡下午茶兑换礼券！自动生成匿名核销码存入背包！',
    },
    sr_gift_totebag: {
      id: 'sr_gift_totebag_voucher', isPhysicalTicket: true, kind: 'lucky_ticket',
      artSrc: `sprites/gacha/item_sr_totebag_gift.webp?v=${GACHA_ART_VER}`,
      name: '👜 4★ 文创礼券 · 绿洲世界树刺绣帆布托特包',
      icon: '👜', rarity: 'SR', stars: 4,
      rewardText: '👜 匿名文创礼券码 OASIS-GIFT-XXXX',
      desc: '心意好礼池专属 4★ 刺绣帆布包兑换礼券！自动签发匿名码存入背包！',
    },
    sr_gift_tumbler: {
      id: 'sr_gift_tumbler_voucher', isPhysicalTicket: true, kind: 'lucky_ticket',
      artSrc: `sprites/gacha/item_sr_tumbler_gift.webp?v=${GACHA_ART_VER}`,
      name: '🥤 4★ 实用礼券 · 森系鎏金随行保温杯礼盒',
      icon: '🥤', rarity: 'SR', stars: 4,
      rewardText: '🥤 匿名保温杯礼券码 OASIS-GIFT-XXXX',
      desc: '森林绿配拉丝金环的不锈钢随行咖啡保温杯礼券，凭匿名兑换码线下领取！',
    },
    sr_gift_deskmat: {
      id: 'sr_gift_deskmat_voucher', isPhysicalTicket: true, kind: 'lucky_ticket',
      artSrc: `sprites/gacha/item_sr_totebag_gift.webp?v=${GACHA_ART_VER}`,
      name: '🖱️ 4★ 桌搭礼券 · 世界树绘本加厚超大桌垫',
      icon: '🖱️', rarity: 'SR', stars: 4,
      rewardText: '🖱️ 匿名桌垫礼券码 OASIS-GIFT-XXXX',
      desc: '暖色绘本风全尺寸防泼水办公桌垫兑换礼券，自动签发唯一匿名核销码！',
    },
    r_tailor_beret: {
      id: 'r_acc_beret', kind: 'accessory', outfitId: 'outfit_005',
      artSrc: `sprites/gacha/item_r_tailor_gem.webp?v=${GACHA_ART_VER}`,
      name: '🎨 3★ 穿搭礼盒 · 暖杏画家贝雷帽 & 织星石',
      icon: '🎨', rarity: 'R', stars: 3, mats: { leaf: 3, dew: 1, amber: 1 },
      rewardText: '🎨 贝雷帽穿搭 + 💎紫水晶×1 · 🍃绿叶×3',
      desc: '绘本风画家贝雷帽穿搭单品，同时附赠紫水晶、绿叶与晨露建材直入背包！',
    },
    r_tailor_scarf: {
      id: 'r_acc_scarf', kind: 'accessory', outfitId: 'outfit_006',
      artSrc: `sprites/gacha/item_r_tailor_gem.webp?v=${GACHA_ART_VER}`,
      name: '🧣 3★ 穿搭礼盒 · 晴空针织围巾 & 线轴',
      icon: '🧣', rarity: 'R', stars: 3, mats: { wood: 2, dew: 2 },
      rewardText: '🧣 针织围巾穿搭 + 🪵木头×2 · 💧露水×2',
      desc: '舒适百搭的晴空蓝针织小围巾，附赠木头与清晨露水建材！',
    },
    r_tailor_shades: {
      id: 'r_acc_sunglasses', kind: 'accessory', outfitId: 'outfit_007',
      artSrc: `sprites/gacha/item_r_tailor_gem.webp?v=${GACHA_ART_VER}`,
      name: '🕶️ 3★ 潮搭礼盒 · 度假风小墨镜 & 星辉扣',
      icon: '🕶️', rarity: 'R', stars: 3, mats: { wood: 2, leaf: 2 },
      rewardText: '🕶️ 度假小墨镜 + 🪵木头×2 · 🍃绿叶×2',
      desc: '松弛感拉满的度假风小墨镜，附赠盖房升级必备的木头与绿叶建材！',
    },
    r_tailor_hoodie: {
      id: 'r_acc_mint_hoodie', kind: 'accessory', outfitId: 'outfit_008',
      artSrc: `sprites/gacha/item_r_tailor_gem.webp?v=${GACHA_ART_VER}`,
      name: '🧢 3★ 通勤穿搭 · 薄荷海盐连帽卫衣',
      icon: '🧢', rarity: 'R', stars: 3, mats: { leaf: 3, wood: 1 },
      rewardText: '🧢 薄荷卫衣穿搭 + 🍃绿叶×3 · 🪵木头×1',
      desc: '清爽薄荷绿宽松连帽卫衣，敲代码与逛花园都超自在！',
    },
    r_tailor_cardigan: {
      id: 'r_acc_waffle_cardigan', kind: 'accessory', outfitId: 'outfit_009',
      artSrc: `sprites/gacha/item_sr_pilot_jacket.webp?v=${GACHA_ART_VER}`,
      name: '🧶 3★ 暖系穿搭 · 焦糖华夫格针织开衫',
      icon: '🧶', rarity: 'R', stars: 3, mats: { wood: 3, dew: 1 },
      rewardText: '🧶 焦糖开衫穿搭 + 🪵木头×3 · 💧露水×1',
      desc: '空调房必备的温暖焦糖色针织开衫，附赠木头与晨露建材！',
    },
    r_tailor_raincoat: {
      id: 'r_acc_sunny_coat', kind: 'accessory', outfitId: 'outfit_010',
      artSrc: `sprites/gacha/item_sr_celadon_robe.webp?v=${GACHA_ART_VER}`,
      name: '🍃 3★ 森系穿搭 · 青柠微风亚麻衬衫',
      icon: '🍃', rarity: 'R', stars: 3, mats: { leaf: 2, dew: 2 },
      rewardText: '🍃 森系亚麻衬衫 + 🍃绿叶×2 · 💧露水×2',
      desc: '透气轻盈的森系青柠亚麻衬衫，附赠世界树新鲜绿叶与露水！',
    },
    r_pet_duckling: {
      id: 'r_pet_dew_duck', kind: 'pet', petStar: 3, petCategory: '治愈萌兽', raidBonusPct: 11, petSpecies: 'otter', petEmoji: '🐤', auraHex: '#38bdf8',
      artSrc: `sprites/gacha/item_r_duckling_pet.webp?v=${GACHA_ART_VER}`,
      name: '🐤 3★ 治愈萌兽 · 荷叶晨露小黄鸭',
      icon: '🐤', rarity: 'R', stars: 3, mats: { dew: 3, leaf: 1 },
      rewardText: '🐾 3★ 治愈萌兽（采风 +11%）+ 💧露水×3',
      desc: '【治愈萌兽】顶着翠绿荷叶帽的圆润小黄鸭，陪你去隔壁基地串门享 +11% 星光加成！',
    },
    r_pet_hamster: {
      id: 'r_pet_acorn_hamster', kind: 'pet', petStar: 3, petCategory: '治愈萌兽', raidBonusPct: 12, petSpecies: 'rat', petEmoji: '🐹', auraHex: '#f59e0b',
      artSrc: `sprites/gacha/item_r_hamster_pet.webp?v=${GACHA_ART_VER}`,
      name: '🐹 3★ 治愈萌兽 · 松果鼓腮金丝熊仓鼠',
      icon: '🐹', rarity: 'R', stars: 3, mats: { wood: 3, leaf: 1 },
      rewardText: '🐾 3★ 治愈萌兽（采风 +12%）+ 🪵木头×3',
      desc: '【治愈萌兽】腮帮塞满橡果坐在树桩上的圆滚滚金丝熊，串门采风享 +12% 星光加成！',
    },
    r_pet_hedgehog: {
      id: 'r_pet_berry_hedgehog', kind: 'pet', petStar: 3, petCategory: '治愈萌兽', raidBonusPct: 11, petSpecies: 'capybara', petEmoji: '🦔', auraHex: '#fb7185',
      artSrc: `sprites/gacha/item_r_hedgehog_pet.webp?v=${GACHA_ART_VER}`,
      name: '🦔 3★ 治愈萌兽 · 红果三叶草小刺猬',
      icon: '🦔', rarity: 'R', stars: 3, mats: { leaf: 3, dew: 1 },
      rewardText: '🐾 3★ 治愈萌兽（采风 +11%）+ 🍃绿叶×3',
      desc: '【治愈萌兽】背着红浆果与幸运三叶草的森林小刺猬，串门采风享 +11% 星光加成！',
    },
    r_pet_frog: {
      id: 'r_pet_leaf_frog', kind: 'pet', petStar: 3, petCategory: '星灵奇幻', raidBonusPct: 12, petSpecies: 'otter', petEmoji: '🐸', auraHex: '#4ade80',
      artSrc: `sprites/gacha/item_r_frog_pet.webp?v=${GACHA_ART_VER}`,
      name: '🐸 3★ 星灵奇幻 · 萤火叶伞旅行小蛙',
      icon: '🐸', rarity: 'R', stars: 3, mats: { dew: 3, wood: 1 },
      rewardText: '🐾 3★ 星灵奇幻（采风 +12%）+ 💧露水×3',
      desc: '【星灵奇幻】举着露珠嫩叶小伞爱寄明信片的旅行青蛙，串门采风享 +12% 星光加成！',
    },
    r_pet_penguin: {
      id: 'r_pet_scarf_penguin', kind: 'pet', petStar: 3, petCategory: '治愈萌兽', raidBonusPct: 13, petSpecies: 'otter', petEmoji: '🐧', auraHex: '#38bdf8',
      artSrc: `sprites/gacha/item_r_penguin_pet.webp?v=${GACHA_ART_VER}`,
      name: '🐧 3★ 治愈萌兽 · 晴空围巾滑雪小企鹅',
      icon: '🐧', rarity: 'R', stars: 3, mats: { dew: 2, amber: 1 },
      rewardText: '🐾 3★ 治愈萌兽（采风 +13%）+ 💎紫水晶×1',
      desc: '【治愈萌兽】围着天蓝毛线围巾在冰晶上滑行的小企鹅，串门采风享 +13% 星光加成！',
    },
    r_garden_bundle: {
      id: 'r_acc_clover_pin', kind: 'accessory', outfitId: 'outfit_002',
      artSrc: `sprites/gacha/item_r_garden_bundle.webp?v=${GACHA_ART_VER}`,
      name: '🌱 3★ 园艺补给 · 世界树丰饶建材福袋',
      icon: '🌱', rarity: 'R', stars: 3, mats: { wood: 4, leaf: 4, dew: 3, blueprint: 1 },
      rewardText: '🌱 🪵木头×4 · 🍃绿叶×4 · 💧露水×3 · 📜图纸×1',
      desc: '装满世界树结实木头、新鲜绿叶、清晨露水与鲁班图纸的丰饶补给包，直入背包建材库！',
    },
    r_blueprint_pack: {
      id: 'r_mat_luban_scroll', kind: 'mat_bundle',
      artSrc: `sprites/gacha/item_ssr_pet_scroll.webp?v=${GACHA_ART_VER}`,
      name: '📐 3★ 工坊补给 · 鲁班精工图纸与紫晶匣',
      icon: '📐', rarity: 'R', stars: 3, mats: { blueprint: 2, amber: 1, wood: 3 },
      rewardText: '📐 📜鲁班图纸×2 · 💎紫水晶×1 · 🪵木头×3',
      desc: '升级 3 级部门 Skill 基地奇观急需的鲁班图纸与紫水晶补给匣！',
    },
    r_tea_gift_pack: {
      id: 'r_mat_spring_tea', kind: 'mat_bundle',
      artSrc: `sprites/gacha/item_sr_tumbler_gift.webp?v=${GACHA_ART_VER}`,
      name: '🍵 3★ 茶歇补给 · 四季春灵叶甘露礼盒',
      icon: '🍵', rarity: 'R', stars: 3, mats: { leaf: 5, dew: 4 },
      rewardText: '🍵 🍃新鲜绿叶×5 · 💧清晨露水×4',
      desc: '温养灵宠升级与浇灌世界树必备的高纯度绿叶与清晨甘露礼盒！',
    },
  });

  // 4 Massively Expanded & Distinct Banner Drop Tables (`outfits` / `forge_pets` / `merch_voucher` / `standard_all`)
  const BANNER_POOLS_BY_KEY = Object.freeze({
    outfits: Object.freeze({
      SSR: Object.freeze([
        GACHA_ITEMS.ssr_outfit_091,
        GACHA_ITEMS.ssr_outfit_096,
        GACHA_ITEMS.ssr_outfit_101,
        GACHA_ITEMS.ssr_outfit_107,
        GACHA_ITEMS.ssr_outfit_108,
      ]),
      SR: Object.freeze([
        GACHA_ITEMS.sr_outfit_velvet,
        GACHA_ITEMS.sr_outfit_sakura,
        GACHA_ITEMS.sr_outfit_tuxedo,
        GACHA_ITEMS.sr_outfit_celadon,
        GACHA_ITEMS.sr_outfit_pilot,
        GACHA_ITEMS.sr_outfit_academy,
      ]),
      R: Object.freeze([
        GACHA_ITEMS.r_tailor_beret,
        GACHA_ITEMS.r_tailor_scarf,
        GACHA_ITEMS.r_tailor_shades,
        GACHA_ITEMS.r_tailor_hoodie,
        GACHA_ITEMS.r_tailor_cardigan,
        GACHA_ITEMS.r_tailor_raincoat,
        GACHA_ITEMS.r_garden_bundle,
      ]),
    }),
    forge_pets: Object.freeze({
      SSR: Object.freeze([
        GACHA_ITEMS.ssr_pet_qilin,
        GACHA_ITEMS.ssr_pet_koi,
        GACHA_ITEMS.ssr_pet_unicorn,
        GACHA_ITEMS.ssr_pet_phoenix_chick,
        GACHA_ITEMS.ssr_pet_cyber_shiba,
        GACHA_ITEMS.ssr_pet_golden_retriever,
        GACHA_ITEMS.ssr_pet_star_fox,
        GACHA_ITEMS.ssr_pet_jade_dragon,
        GACHA_ITEMS.ssr_pet_moon_bunny,
        GACHA_ITEMS.ssr_pet_capybara,
        GACHA_ITEMS.ssr_pet_cloud_deer,
      ]),
      SR: Object.freeze([
        GACHA_ITEMS.sr_pet_shiba,
        GACHA_ITEMS.sr_pet_panda,
        GACHA_ITEMS.sr_pet_snow_owl,
        GACHA_ITEMS.sr_pet_calico_cat,
        GACHA_ITEMS.sr_pet_sea_otter,
        GACHA_ITEMS.sr_pet_corgi,
        GACHA_ITEMS.sr_pet_white_tiger,
        GACHA_ITEMS.sr_pet_alpaca,
      ]),
      R: Object.freeze([
        GACHA_ITEMS.r_pet_duckling,
        GACHA_ITEMS.r_pet_hamster,
        GACHA_ITEMS.r_pet_hedgehog,
        GACHA_ITEMS.r_pet_frog,
        GACHA_ITEMS.r_pet_penguin,
        GACHA_ITEMS.r_tea_gift_pack,
        GACHA_ITEMS.r_garden_bundle,
      ]),
    }),
    merch_voucher: Object.freeze({
      SSR: Object.freeze([
        GACHA_ITEMS.ssr_gift_headphones,
        GACHA_ITEMS.ssr_gift_keyboard,
        GACHA_ITEMS.ssr_gift_pillow,
      ]),
      SR: Object.freeze([
        GACHA_ITEMS.sr_gift_coffee,
        GACHA_ITEMS.sr_gift_totebag,
        GACHA_ITEMS.sr_gift_tumbler,
        GACHA_ITEMS.sr_gift_deskmat,
      ]),
      R: Object.freeze([
        GACHA_ITEMS.r_garden_bundle,
        GACHA_ITEMS.r_blueprint_pack,
        GACHA_ITEMS.r_tea_gift_pack,
        GACHA_ITEMS.r_tailor_beret,
        GACHA_ITEMS.r_tailor_scarf,
      ]),
    }),
    standard_all: Object.freeze({
      SSR: Object.freeze([
        GACHA_ITEMS.ssr_outfit_108,
        GACHA_ITEMS.ssr_outfit_091,
        GACHA_ITEMS.ssr_pet_qilin,
        GACHA_ITEMS.ssr_pet_koi,
        GACHA_ITEMS.ssr_pet_unicorn,
        GACHA_ITEMS.ssr_pet_phoenix_chick,
        GACHA_ITEMS.ssr_pet_cyber_shiba,
        GACHA_ITEMS.ssr_pet_golden_retriever,
        GACHA_ITEMS.ssr_pet_jade_dragon,
        GACHA_ITEMS.ssr_pet_star_fox,
        GACHA_ITEMS.ssr_gift_headphones,
        GACHA_ITEMS.ssr_pet_capybara,
      ]),
      SR: Object.freeze([
        GACHA_ITEMS.sr_outfit_sakura,
        GACHA_ITEMS.sr_outfit_celadon,
        GACHA_ITEMS.sr_pet_snow_owl,
        GACHA_ITEMS.sr_pet_calico_cat,
        GACHA_ITEMS.sr_pet_shiba,
        GACHA_ITEMS.sr_pet_panda,
        GACHA_ITEMS.sr_gift_coffee,
        GACHA_ITEMS.sr_gift_tumbler,
      ]),
      R: Object.freeze([
        GACHA_ITEMS.r_garden_bundle,
        GACHA_ITEMS.r_blueprint_pack,
        GACHA_ITEMS.r_tailor_scarf,
        GACHA_ITEMS.r_tailor_hoodie,
        GACHA_ITEMS.r_pet_duckling,
        GACHA_ITEMS.r_pet_hamster,
        GACHA_ITEMS.r_pet_frog,
        GACHA_ITEMS.r_pet_penguin,
      ]),
    }),
  });

  const SHOWCASE_POOL = Object.freeze({
    SSR: [
      GACHA_ITEMS.ssr_pet_qilin,
      GACHA_ITEMS.ssr_pet_koi,
      GACHA_ITEMS.ssr_pet_unicorn,
      GACHA_ITEMS.ssr_pet_phoenix_chick,
      GACHA_ITEMS.ssr_pet_cyber_shiba,
      GACHA_ITEMS.ssr_pet_golden_retriever,
      GACHA_ITEMS.ssr_gift_headphones,
      GACHA_ITEMS.ssr_outfit_091,
      GACHA_ITEMS.ssr_outfit_096,
      GACHA_ITEMS.ssr_outfit_101,
      GACHA_ITEMS.ssr_outfit_107,
      GACHA_ITEMS.ssr_outfit_108,
      GACHA_ITEMS.ssr_pet_star_fox,
      GACHA_ITEMS.ssr_pet_jade_dragon,
      GACHA_ITEMS.ssr_pet_moon_bunny,
      GACHA_ITEMS.ssr_pet_capybara,
      GACHA_ITEMS.ssr_pet_cloud_deer,
      GACHA_ITEMS.ssr_gift_keyboard,
      GACHA_ITEMS.ssr_gift_pillow,
    ],
    SR: [
      GACHA_ITEMS.sr_pet_shiba,
      GACHA_ITEMS.sr_pet_panda,
      GACHA_ITEMS.sr_pet_snow_owl,
      GACHA_ITEMS.sr_pet_calico_cat,
      GACHA_ITEMS.sr_pet_sea_otter,
      GACHA_ITEMS.sr_pet_corgi,
      GACHA_ITEMS.sr_pet_white_tiger,
      GACHA_ITEMS.sr_pet_alpaca,
      GACHA_ITEMS.sr_outfit_velvet,
      GACHA_ITEMS.sr_outfit_sakura,
      GACHA_ITEMS.sr_outfit_tuxedo,
      GACHA_ITEMS.sr_outfit_celadon,
      GACHA_ITEMS.sr_outfit_pilot,
      GACHA_ITEMS.sr_outfit_academy,
      GACHA_ITEMS.sr_gift_coffee,
      GACHA_ITEMS.sr_gift_totebag,
      GACHA_ITEMS.sr_gift_tumbler,
      GACHA_ITEMS.sr_gift_deskmat,
    ],
    R: [
      GACHA_ITEMS.r_pet_duckling,
      GACHA_ITEMS.r_pet_hamster,
      GACHA_ITEMS.r_pet_hedgehog,
      GACHA_ITEMS.r_pet_frog,
      GACHA_ITEMS.r_pet_penguin,
      GACHA_ITEMS.r_tailor_shades,
      GACHA_ITEMS.r_tailor_beret,
      GACHA_ITEMS.r_tailor_scarf,
      GACHA_ITEMS.r_tailor_hoodie,
      GACHA_ITEMS.r_tailor_cardigan,
      GACHA_ITEMS.r_tailor_raincoat,
      GACHA_ITEMS.r_garden_bundle,
      GACHA_ITEMS.r_blueprint_pack,
      GACHA_ITEMS.r_tea_gift_pack,
    ],
  });

  const FALLBACK_SSR_BLESSINGS = Object.freeze({
    capybara: [
      '水豚大仙淡定一点头，命运金柑稳稳落进你掌心——不卷不急，今天情绪稳定又暴富！',
      '墨镜一戴谁也不爱，唯独偏爱你这发金果！水豚大仙赐你一周方案一遍过！',
      '心静自然出金！踩着彩云路过的水豚大仙把今日份头等奖轻轻放在你工位上啦！',
    ],
    corgi_crit: [
      '本来以为只是紫果，大厅小绿一个闪电头槌直接帮你撞出 5★ 金光！护主改命太顶了！',
      '紫变金暴击触发！小绿绝不允许自家同事当非酋，今天必须给小绿加双份鸡腿！',
      '刚准备叹气就被小绿闪电截胡——一记快乐头槌劈开漫天金烟花，工区欧皇就是你！',
    ],
    tehtaric: [
      '南洋金壶高空慢拉星光茶瀑，绵密金泡炸开满屏好运——这波出金像头道拉茶一样丝滑！',
      '一杯星光拉茶倾泻满屏金烟花！愿你的工作节奏和今日财运一样松弛又漂亮！',
      '南洋夜市暖灯为你点亮！拉茶大师手起杯落，把最醇厚的 5★ 金果好运稳稳递给你！',
    ],
  });

  let initialized = false;
  let preferredSsrStyle = 'auto'; // 'auto' | 'capybara' | 'corgi_crit' | 'tehtaric'
  let activeSession = null;
  let activeHallOpts = null;
  let activeHallBgCtrl = null;
  let activeHallPoolKey = 'outfits';
  let activeHallSyncBalance = null;
  let hallEscListenerBound = false;

  // ---------------------------------------------------------------------------
  // Utilities: XSS Escaping, Math Easing, API Resolution, State Helpers
  // ---------------------------------------------------------------------------
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    const x = clamp(t, 0, 1);
    return 1 - Math.pow(1 - x, 3);
  }

  function easeInOutCubic(t) {
    const x = clamp(t, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function easeOutBack(t) {
    const x = clamp(t, 0, 1);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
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

  function canCallBackendApi() {
    if (typeof global.fetch !== 'function' || !global.location) return false;
    if (global.location.protocol === 'file:') return false;
    const host = String(global.location.hostname || '').trim();
    const isStatic = /\.(surge\.sh|vercel\.app|netlify\.app|github\.io|pages\.dev)$/i.test(host);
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

  function getBgmEngine() {
    return global.OasisBgmEngine
      || (global.OasisModules && (global.OasisModules.BgmEngine || global.OasisModules.OasisBgmEngine))
      || null;
  }

  function isUnlimitedStarlight() {
    try {
      if (global.DioramaState && typeof global.DioramaState.isStarlightUnlimited === 'function') {
        return Boolean(global.DioramaState.isStarlightUnlimited());
      }
    } catch (_) {}
    return false;
  }

  // Single-Owner Audio Contract: NEVER create any BGM <audio> element in gacha_cinema.js!
  // Always delegate BGM start/stop exclusively to OasisBgmEngine and NEVER touch audio.oasis-priority-ult-sfx!
  function ensureJjkGachaBgmPlaying() {
    if (isAudioMuted()) {
      stopGachaSummonBgmCleanly();
      return false;
    }
    const bgmEngine = getBgmEngine();
    if (!bgmEngine) return false;
    try {
      if (typeof bgmEngine.playGachaSummonBgm === 'function') {
        bgmEngine.playGachaSummonBgm();
        return true;
      }
      if (typeof bgmEngine.playGachaHallBgm === 'function') {
        bgmEngine.playGachaHallBgm();
        return true;
      }
    } catch (_) {}
    return false;
  }

  // Safely stop ONLY gacha_* priority reveal SFX while NEVER stopping character ult_* clips!
  function stopGachaPriorityRevealSfxIfActive() {
    const bgmEngine = getBgmEngine();
    if (!bgmEngine || typeof bgmEngine.stopPriorityUltSfx !== 'function') return false;
    try {
      const activeEl = typeof bgmEngine.getActivePrioritySfxElement === 'function'
        ? bgmEngine.getActivePrioritySfxElement()
        : (typeof document !== 'undefined' ? document.querySelector('audio.oasis-priority-ult-sfx') : null);
      if (!activeEl) return false;
      const cameoId = (typeof activeEl.getAttribute === 'function' && activeEl.getAttribute('data-cameo-id')) || '';
      const srcStr = String(activeEl.src || '');
      if (String(cameoId).startsWith('gacha_') || /gacha_reveal_/i.test(srcStr)) {
        bgmEngine.stopPriorityUltSfx();
        return true;
      }
    } catch (_) {}
    return false;
  }

  function stopGachaSummonBgmCleanly() {
    stopGachaPriorityRevealSfxIfActive();
    const bgmEngine = getBgmEngine();
    if (!bgmEngine) return;
    const ds = global.DioramaState || null;
    const curMap = String(
      (ds && typeof ds.getCurrentMap === 'function' ? ds.getCurrentMap() : (ds && ds.state && ds.state.currentMap)) || 'studio'
    ).trim().toLowerCase();
    try {
      if (typeof bgmEngine.stopGachaSummonBgm === 'function') {
        bgmEngine.stopGachaSummonBgm();
      } else if (curMap !== 'gacha_hall' && typeof bgmEngine.stopGachaHallBgm === 'function') {
        bgmEngine.stopGachaHallBgm();
      }
      if (curMap !== 'gacha_hall' && typeof bgmEngine.stopGachaHallBgm === 'function') {
        bgmEngine.stopGachaHallBgm();
      }
    } catch (_) {}
  }

  function restoreMapBgmIfIdle() {
    if (typeof document !== 'undefined') {
      const anyGachaUiOpen = Boolean(
        document.getElementById(HALL_OVERLAY_ID) ||
        document.getElementById(CINEMA_OVERLAY_ID) ||
        document.getElementById(LEGENDARY_FORGE_OVERLAY_ID)
      );
      if (anyGachaUiOpen) return;
    }
    stopGachaSummonBgmCleanly();
  }

  function broadcastGachaRewardsClaimed(resultsList) {
    if (!Array.isArray(resultsList) || resultsList.length === 0) return;
    try {
      const evDetail = { items: resultsList, ts: Date.now(), handled: false };
      if (typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
        global.dispatchEvent(new global.CustomEvent('oasis:gacha-rewards-claimed', {
          detail: evDetail,
        }));
      }
      // Fallback to direct Backpack recording ONLY when no event listener handled the dispatch
      if (!evDetail.handled) {
        if (global.OasisBackpackUI && typeof global.OasisBackpackUI.recordGachaBatch === 'function') {
          global.OasisBackpackUI.recordGachaBatch(resultsList);
        } else if (global.OasisModules?.BackpackUI?.recordGachaBatch) {
          global.OasisModules.BackpackUI.recordGachaBatch(resultsList);
        }
      }
    } catch (_) {}
  }

  function openBackpackFromGacha(preferredTab) {
    stopGachaPriorityRevealSfxIfActive();
    closeCinema(true);
    closeLegendaryPetForgeModal();
    closeHallModal();
    try {
      if (global.OasisBackpackUI && typeof global.OasisBackpackUI.openBackpack === 'function') {
        global.OasisBackpackUI.openBackpack(preferredTab || 'outfits');
        return true;
      }
      const bpMod = global.OasisModules && (global.OasisModules.BackpackUI || global.OasisModules.OasisBackpackUI);
      if (bpMod && typeof bpMod.openBackpack === 'function') {
        bpMod.openBackpack(preferredTab || 'outfits');
        return true;
      }
      const hudBtn = typeof document !== 'undefined'
        ? (document.getElementById('oasis-hud-backpack-btn') || document.querySelector('[data-action="open-backpack"]'))
        : null;
      if (hudBtn && typeof hudBtn.click === 'function') {
        hudBtn.click();
        return true;
      }
    } catch (_) {}
    return false;
  }

  function resolvePreferredBackpackTabForItem(item) {
    const it = item || {};
    if (it.isPhysicalTicket || it.kind === 'lucky_ticket' || it.kind === 'legendary_pet_ticket') return 'vouchers';
    if (it.kind === 'pet') return 'pets';
    if (it.outfitId || it.kind === 'outfit' || it.kind === 'accessory') return 'outfits';
    return 'materials';
  }

  function equipGachaOutfitNow(item) {
    if (!item || !item.outfitId) return false;
    const oid = String(item.outfitId).trim();
    if (!oid) return false;
    try {
      if (global.OasisAiCharStudio && typeof global.OasisAiCharStudio.clearEquippedPlayerAvatar === 'function') {
        if (global.OasisAiCharStudio.getEquippedPlayerAvatar && global.OasisAiCharStudio.getEquippedPlayerAvatar()) {
          global.OasisAiCharStudio.clearEquippedPlayerAvatar();
        }
      }
    } catch (_) {}
    try {
      if (global.DioramaWardrobe && typeof global.DioramaWardrobe.unlockOutfit === 'function') {
        global.DioramaWardrobe.unlockOutfit(oid, { source: 'starlight_gacha' });
      }
      if (global.DioramaState && typeof global.DioramaState.unlockOutfit === 'function') {
        global.DioramaState.unlockOutfit(oid, { free: true, source: 'starlight_gacha' });
      }
      if (global.DioramaWardrobe && typeof global.DioramaWardrobe.equipOutfit === 'function') {
        global.DioramaWardrobe.equipOutfit(oid);
      } else if (global.DioramaState && typeof global.DioramaState.equipOutfit === 'function') {
        global.DioramaState.equipOutfit(oid);
      }
    } catch (_) {}
    try {
      const aliasRaw = global.localStorage && global.localStorage.getItem('oasis_gacha_outfit_aliases_v1');
      const aliasMap = aliasRaw ? JSON.parse(aliasRaw) : {};
      aliasMap[oid] = {
        gachaName: String(item.dispName || item.name || oid).slice(0, 48),
        artSrc: String(item.artSrc || ''),
        rarity: String(item.rarity || 'R'),
        tsMs: Date.now(),
      };
      if (global.localStorage) {
        global.localStorage.setItem('oasis_gacha_outfit_aliases_v1', JSON.stringify(aliasMap));
      }
    } catch (_) {}
    try { global.DioramaUI?.syncHud?.(); } catch (_) {}
    try {
      const disp = String(item.dispName || item.name || oid);
      if (global.DioramaUI && typeof global.DioramaUI.showWhisper === 'function') {
        global.DioramaUI.showWhisper(`👕 已立即穿上【${disp}】！以后随时可在右下角【🎒 背包 → 👑 时装与角色外观】或顶栏【👗 随身换装】切换～`);
      }
    } catch (_) {}
    return true;
  }

  function getRewardDestinationLabel(item, langOpt) {
    const l = langOpt || getLang();
    const it = item || {};
    const idStr = String(it.baseId || it.id || '');
    if (it.kind === 'legendary_pet_ticket' || idStr.includes('legendary_pet_diy_ticket')) {
      return pickTrilingual(
        '📍 去哪里用：右下角【🎒 背包 → 🎟️ 传说券】或右上角【🦊 宠物 → 造宠】',
        '📍 Where to use: Bottom-right [🎒 Bag → 🎟️ Tickets] or Top-right [🦊 Pets]',
        '📍 使い場所：右下【🎒 バッグ → 🎟️ 伝説券】または右上【🦊 ペット】',
        l
      );
    }
    if (it.isPhysicalTicket || it.kind === 'lucky_ticket' || idStr.includes('lucky_swag_ticket')) {
      return pickTrilingual(
        '📍 去哪里领：右下角【🎒 背包 → 🎟️ 实物兑换码】（凭唯一码线下兑奖）',
        '📍 Where to claim: Bottom-right [🎒 Bag → 🎟️ Vouchers]',
        '📍 受取場所：右下【🎒 バッグ → 🎟️ 引換コード】',
        l
      );
    }
    if (it.kind === 'pet') {
      return pickTrilingual(
        '📍 去哪里看：右上角【🦊 宠物】与右下角【🎒 背包 → 🦊 灵宠伙伴】（可一键切出战）',
        '📍 Where to equip: Top-right [🦊 Pets] & Bottom-right [🎒 Bag → 🦊 Pets]',
        '📍 編成場所：右上【🦊 ペット】＆右下【🎒 バッグ → 🦊 霊獣】',
        l
      );
    }
    if (it.kind === 'outfit' || (it.kind === 'accessory' && it.outfitId && !it.mats)) {
      return pickTrilingual(
        '📍 去哪里穿：可点下方【👕 立即穿上】，或随时在右下角【🎒 背包 → 👑 时装与角色外观】/ 顶栏【👗 随身换装】穿戴！',
        '📍 Where to wear: Click [👕 Equip Now] below, or open [🎒 Bag → 👑 Outfits] / top bar [👗 Wardrobe]!',
        '📍 着替え場所：下の【👕 今すぐ着る】または右下【🎒 バッグ → 👑 衣装】で着替え可能！',
        l
      );
    }
    if (it.kind === 'accessory' && it.outfitId && it.mats) {
      return pickTrilingual(
        '📍 去哪里穿：穿搭已入【🎒 背包 → 👑 时装外观】（点下方【👕 立即穿上】），附赠紫水晶等建材已入【💎 建材】！',
        '📍 Where to wear: Outfit saved to [🎒 Bag → 👑 Outfits] (click [👕 Equip Now]); bonus gems in [💎 Materials]!',
        '📍 着替え場所：衣装は【🎒 バッグ → 👑 衣装】（下の【👕 今すぐ着る】）、宝石素材は【💎 素材】に収納！',
        l
      );
    }
    return pickTrilingual(
      '📍 去哪里看：右下角【🎒 背包 → 💎 建材与最近战利品】',
      '📍 Where to view: Bottom-right [🎒 Bag → 💎 Materials]',
      '📍 確認場所：右下【🎒 バッグ → 💎 素材】',
      l
    );
  }

  function isAudioMuted() {
    try {
      if (global.DioramaState && typeof global.DioramaState.isAudioMuted === 'function') {
        return Boolean(global.DioramaState.isAudioMuted());
      }
    } catch (_) {}
    return false;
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

  function pickTrilingual(zh, en, ja, langOpt) {
    const l = langOpt || getLang();
    if (l === 'ja') return ja || en || zh;
    if (l === 'en') return en || zh;
    return zh;
  }

  function localizeItem(item, langOpt) {
    const l = langOpt || getLang();
    if (!item || typeof item !== 'object') return item;
    return {
      ...item,
      dispName: pickTrilingual(item.name, item.nameEn, item.nameJa, l),
      dispReward: pickTrilingual(item.rewardText, item.rewardTextEn, item.rewardTextJa, l),
      dispDesc: pickTrilingual(item.desc, item.descEn, item.descJa, l),
    };
  }

  function localizeVariantMeta(meta, langOpt) {
    const l = langOpt || getLang();
    if (!meta || typeof meta !== 'object') return meta;
    return {
      ...meta,
      dispShort: pickTrilingual(meta.shortLabel, meta.shortLabelEn, meta.shortLabelJa, l),
      dispTitle: pickTrilingual(meta.fullTitle, meta.fullTitleEn, meta.fullTitleJa, l),
      dispSub: pickTrilingual(meta.subtitle, meta.subtitleEn, meta.subtitleJa, l),
      dispCalloutSub: pickTrilingual(meta.calloutSub, meta.calloutSubEn, meta.calloutSubJa, l),
      dispBadge: pickTrilingual(meta.badge, meta.badgeEn, meta.badgeJa, l),
    };
  }

  function generateOasisGiftCode() {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let suffix = '';
    for (let i = 0; i < 4; i++) {
      suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    return `OASIS-GIFT-${suffix}`;
  }

  function issueLuckyGiftVoucher(pick) {
    const code = generateOasisGiftCode();
    try {
      if (global.localStorage) {
        const prev = JSON.parse(global.localStorage.getItem(GACHA_VOUCHER_LS_KEY) || '[]');
        const arr = Array.isArray(prev) ? prev : [];
        arr.unshift({ code, itemId: pick.id, name: pick.name, ts: Date.now() });
        global.localStorage.setItem(GACHA_VOUCHER_LS_KEY, JSON.stringify(arr.slice(0, 30)));
      }
    } catch (_) {}
    try {
      const ds = global.DioramaState;
      if (ds && typeof ds.addVoucher === 'function') {
        ds.addVoucher({
          goodId: pick.id || 'ssr_lucky_swag_ticket',
          icon: '🎟️',
          name: pick.name || '实物小周边幸运礼券',
          tierLabel: '5★ 星光抽卡欧皇礼券',
          code,
          venueHint: '线下凭唯一匿名码找行政/BP 领限定小周边，不记姓名工号',
        });
      } else if (ds && ds.state) {
        if (!Array.isArray(ds.state.voucherWallet)) ds.state.voucherWallet = [];
        ds.state.voucherWallet.unshift({
          id: `vw_gacha_${Date.now()}`,
          goodId: pick.id || 'ssr_lucky_swag_ticket',
          icon: '🎟️',
          name: pick.name || '实物小周边幸运礼券',
          tierLabel: '5★ 星光抽卡欧皇礼券',
          code,
          used: false,
          ts: '刚刚',
        });
      }
    } catch (_) {}
    return code;
  }

  function grantGachaPetReward(pick) {
    const bonusPct = Math.max(10, Math.min(35, Math.round(Number(pick.raidBonusPct) || 15)));
    const petRarity = pick.rarity === 'SSR' ? 'SSR' : (pick.rarity === 'SR' ? 'SR' : 'B');
    const petCategory = String(pick.petCategory || '').trim();
    try {
      if (global.localStorage) {
        const prev = JSON.parse(global.localStorage.getItem(GACHA_PETS_LS_KEY) || '[]');
        const arr = Array.isArray(prev) ? prev : [];
        const filtered = arr.filter(p => p && p.id !== pick.id);
        filtered.unshift({
          id: pick.id,
          name: pick.name,
          rarity: petRarity,
          petCategory,
          element: petCategory,
          level: 1,
          icon: pick.petEmoji || pick.icon || '🐾',
          artSrc: pick.artSrc || '',
          stars: pick.petStar || pick.stars || 4,
          raidBonusPct: bonusPct,
          species: pick.petSpecies || 'capybara',
          auraHex: pick.auraHex || '#f59e0b',
          unlockedAt: Date.now(),
        });
        global.localStorage.setItem(GACHA_PETS_LS_KEY, JSON.stringify(filtered.slice(0, 24)));
      }
    } catch (_) {}

    // Coexist harmoniously with DIY custom pets: add to petRoster and if no custom DIY pet exists, equip as active!
    try {
      const ds = global.DioramaState;
      let synth = null;
      if (global.DioramaAI && typeof global.DioramaAI.synthesizeCompositionalPixelPet === 'function') {
        try { synth = global.DioramaAI.synthesizeCompositionalPixelPet(pick.name || pick.petSpecies || 'capybara'); } catch (_) {}
      }
      const gachaPetObj = {
        id: `gacha_pet_${pick.id}`,
        name: String(pick.name || '星光灵宠').replace(/^(?:[^\s]+\s*)?[345]★\s*[^·]+·\s*/, '').slice(0, 14),
        species: pick.petSpecies || 'capybara',
        emoji: pick.petEmoji || pick.icon || '🐾',
        artSrc: pick.artSrc || '',
        rarity: petRarity,
        petCategory,
        element: petCategory,
        level: 1,
        exp: 0,
        auraHex: pick.auraHex || '#f59e0b',
        speedStat: 82,
        guardStat: 78,
        lootStat: 80,
        raidBonusPct: bonusPct,
        skillName: `星光寻宝 +${bonusPct}%`,
        skillDesc: `隔壁部门 Skill 基地串门采风享 +${bonusPct}% 星光加成（与 DIY 灵宠自由共存）`,
        battleCry: '星光开路，好工具带回家！',
        ...(synth && synth.pixelFrames ? { pixelFrames: synth.pixelFrames, palette: synth.palette } : {}),
      };
      if (ds && typeof ds.addPetToRoster === 'function') {
        ds.addPetToRoster(gachaPetObj);
      }
      if (ds && typeof ds.getCustomAiPet === 'function' && typeof ds.saveCustomAiPet === 'function') {
        const existing = ds.getCustomAiPet();
        if (existing && existing.id && !String(existing.id).startsWith('gacha_pet_')) {
          if ((Number(existing.raidBonusPct) || 10) < bonusPct && typeof ds.tuneCustomAiPet === 'function') {
            ds.tuneCustomAiPet({ raidBonusPct: bonusPct });
          }
        } else {
          const curBonus = existing ? (Number(existing.raidBonusPct) || 0) : 0;
          if (!existing || bonusPct >= curBonus) {
            ds.saveCustomAiPet(gachaPetObj, { silent: true, fromGacha: true });
          }
        }
      }
      if (global.OasisBackpackUI && typeof global.OasisBackpackUI.markNewPetUnseen === 'function') {
        global.OasisBackpackUI.markNewPetUnseen(gachaPetObj.id);
      } else if (typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
        global.dispatchEvent(new global.CustomEvent('oasis:new-pet-obtained', { detail: { id: gachaPetObj.id, name: gachaPetObj.name } }));
      }
    } catch (_) {}
    return bonusPct;
  }

  function getPlayerContext() {
    let playerName = '绿洲探索者';
    let deptName = '全球产品事业群工区';
    let points = 0;
    let pityCount = 0;
    let pityMax = MVP_PITY_MAX;
    let singleCost = MVP_SINGLE_COST;
    let tenCost = MVP_TEN_COST;
    let totalPulls = 0;

    try {
      const st = global.DioramaState;
      if (st) {
        const raw = st.raw || st.state || {};
        if (raw.player && raw.player.nickname) playerName = String(raw.player.nickname);
        else if (raw.nickname) playerName = String(raw.nickname);
        else {
          const domAnon = typeof document !== 'undefined' ? document.getElementById('hud-anon') : null;
          if (domAnon && domAnon.textContent) playerName = domAnon.textContent.trim() || playerName;
        }
        if (typeof st.getMyDeptName === 'function') {
          deptName = String(st.getMyDeptName() || deptName);
        } else {
          const domDept = typeof document !== 'undefined' ? document.getElementById('hud-dept') : null;
          if (domDept && domDept.textContent) deptName = domDept.textContent.trim() || deptName;
        }
        if (Number.isFinite(Number(raw.points))) points = Math.max(0, Math.floor(Number(raw.points)));
        else if (st.state && Number.isFinite(Number(st.state.points))) points = Math.max(0, Math.floor(Number(st.state.points)));

        if (typeof st.getGachaState === 'function') {
          const gs = st.getGachaState() || {};
          pityCount = Math.max(0, Math.min(MVP_PITY_MAX, Math.floor(Number(gs.pityCount) || 0)));
          totalPulls = Math.max(0, Math.floor(Number(gs.totalPulls) || 0));
        }
      }
    } catch (_) {}

    return { playerName, deptName, points, pityCount, pityMax, singleCost, tenCost, totalPulls };
  }

  function nextDeterministicSsrVariant() {
    if (preferredSsrStyle !== 'auto' && SSR_VARIANTS.includes(preferredSsrStyle)) {
      return preferredSsrStyle;
    }
    let idx = 0;
    try {
      const store = global.localStorage || global.sessionStorage;
      if (store) {
        const saved = parseInt(store.getItem(SSR_CYCLE_STORAGE_KEY) || '0', 10);
        idx = Number.isFinite(saved) && saved >= 0 ? saved % SSR_VARIANTS.length : 0;
        store.setItem(SSR_CYCLE_STORAGE_KEY, String((idx + 1) % SSR_VARIANTS.length));
      }
    } catch (_) {
      idx = Math.floor(Date.now() / 1000) % SSR_VARIANTS.length;
    }
    return SSR_VARIANTS[idx];
  }

  function normalizePullItem(raw, index) {
    const item = (raw && typeof raw === 'object') ? raw : {};
    let rarity = String(item.rarity || '').toUpperCase().trim();
    let stars = Number(item.stars);

    if (!['SSR', 'SR', 'R'].includes(rarity)) {
      if (stars >= 5) rarity = 'SSR';
      else if (stars === 4) rarity = 'SR';
      else rarity = 'R';
    }
    if (!Number.isFinite(stars) || stars < 3 || stars > 5) {
      stars = rarity === 'SSR' ? 5 : (rarity === 'SR' ? 4 : 3);
    }
    const rawVar = item.ssrVariant ? normalizeVariant(item.ssrVariant, '') : '';
    const ssrVariant = SSR_VARIANTS.includes(rawVar) ? rawVar : undefined;

    return {
      ...item,
      id: String(item.id || `gacha_fruit_${Date.now()}_${index}`),
      name: String(item.name || (rarity === 'SSR' ? '世界树命运金果礼遇' : rarity === 'SR' ? '紫兰星果臻品' : '青叶晨露补给')),
      icon: String(item.icon || (rarity === 'SSR' ? '🍊' : rarity === 'SR' ? '🪻' : '🌿')),
      rarity,
      stars,
      desc: String(item.desc || '来自世界树枝头的祈愿好礼，已为你妥善收进背包！'),
      rewardText: String(item.rewardText || (rarity === 'SSR' ? '5★ 命运金果大奖' : rarity === 'SR' ? '4★ 紫兰星果好礼' : '3★ 青叶补给')),
      ssrVariant,
    };
  }

  function resolveHighestRarity(items) {
    let best = 'R';
    for (let i = 0; i < items.length; i++) {
      if (items[i].rarity === 'SSR') return 'SSR';
      if (items[i].rarity === 'SR') best = 'SR';
    }
    return best;
  }

  function pickLocalFallbackBlessing(variant, playerName, prizeName) {
    const l = getLang();
    if (l === 'ja') {
      const jaMap = {
        capybara: 'カピバラ仙人が優しく頷き、黄金の幸運果実が舞い降りました！今日も穏やかに最高の一日を！',
        corgi_crit: 'コーギーのシャオドゥが会心の頭突きで紫から5★黄金へ大逆転！素晴らしい引きです！',
        tehtaric: '流れ星とともに黄金のスターライトが注がれました！素敵なアイテムをお楽しみください！',
      };
      return jaMap[normalizeVariant(variant, 'capybara')] || jaMap.capybara;
    }
    if (l === 'en') {
      const enMap = {
        capybara: 'The Zen Capybara nods calmly from a rainbow cloud — a 5★ Golden Treasure lands right on your desk!',
        corgi_crit: 'Purple-to-Gold reversal! Lobby Corgi Xiaodu headbutted your wish straight into a 5★ Golden Prize!',
        tehtaric: 'Shooting stars light up the canopy as golden starlight pours out a 5★ blessing for you!',
      };
      return enMap[normalizeVariant(variant, 'capybara')] || enMap.capybara;
    }
    const canonical = normalizeVariant(variant, 'capybara');
    const list = FALLBACK_SSR_BLESSINGS[canonical] || FALLBACK_SSR_BLESSINGS.capybara;
    const seed = (String(prizeName || '').length + String(playerName || '').length + Math.floor(Date.now() / 4000)) % list.length;
    const base = list[Math.abs(seed) % list.length];
    const cleanName = String(playerName || '').trim();
    if (cleanName && cleanName !== '绿洲探索者') {
      return `${cleanName} · ${base}`;
    }
    return base;
  }

  async function fetchArkGachaBlessing(payload) {
    const fallbackText = pickLocalFallbackBlessing(payload.variant, payload.playerName, payload.prizeName);
    return { text: fallbackText, source: 'curated' };
  }

  // ---------------------------------------------------------------------------
  // Procedural Cozy Web Audio Synthesizer (Marimba, Zen Bell, Record Scratch,
  // Corgi Bark-Chime, Teh Tarik Pour, Harp Glissando & Card Flip SFX)
  // ---------------------------------------------------------------------------
  function createAudioEngine() {
    let ctx = null;
    let masterGain = null;
    let activeNodes = [];

    function ensureContext() {
      if (isAudioMuted()) return null;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!ctx) {
        try {
          ctx = new AudioCtx();
          masterGain = ctx.createGain();
          masterGain.gain.value = 0.34;
          masterGain.connect(ctx.destination);
        } catch (_) {
          return null;
        }
      }
      if (ctx.state === 'suspended') {
        try { ctx.resume().catch(() => {}); } catch (_) {}
      }
      return ctx;
    }

    function trackNode(node) {
      activeNodes.push(node);
      return node;
    }

    function makeNoiseBuffer(audioCtx, durationSec) {
      const sr = audioCtx.sampleRate || 44100;
      const len = Math.max(1, Math.floor(sr * durationSec));
      const buf = audioCtx.createBuffer(1, len, sr);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      return buf;
    }

    function playTone(audioCtx, freq, startOffset, dur, opts = {}) {
      const t0 = audioCtx.currentTime + Math.max(0, startOffset);
      const osc = trackNode(audioCtx.createOscillator());
      const gain = trackNode(audioCtx.createGain());
      osc.type = opts.type || 'sine';
      osc.frequency.setValueAtTime(Math.max(20, freq), t0);
      if (opts.midFreq && opts.midAt) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.midFreq), t0 + opts.midAt);
      }
      if (opts.endFreq) {
        if (opts.expFreq) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endFreq), t0 + dur);
        } else {
          osc.frequency.linearRampToValueAtTime(Math.max(20, opts.endFreq), t0 + dur);
        }
      }
      if (opts.detune) osc.detune.setValueAtTime(opts.detune, t0);

      const peak = opts.gain != null ? opts.gain : 0.14;
      const attack = Math.min(dur * 0.42, opts.attack != null ? opts.attack : 0.015);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(peak, t0 + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      let outNode = osc;
      if (opts.filterFreq) {
        const filter = trackNode(audioCtx.createBiquadFilter());
        filter.type = opts.filterType || 'lowpass';
        filter.frequency.setValueAtTime(opts.filterFreq, t0);
        if (opts.filterEndFreq) {
          filter.frequency.exponentialRampToValueAtTime(Math.max(40, opts.filterEndFreq), t0 + dur);
        }
        filter.Q.value = opts.Q || 2.0;
        osc.connect(filter);
        outNode = filter;
      }
      outNode.connect(gain);
      gain.connect(masterGain);

      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    }

    function playNoiseBurst(audioCtx, startOffset, dur, opts = {}) {
      const t0 = audioCtx.currentTime + Math.max(0, startOffset);
      const src = trackNode(audioCtx.createBufferSource());
      src.buffer = makeNoiseBuffer(audioCtx, dur + 0.06);

      const filter = trackNode(audioCtx.createBiquadFilter());
      filter.type = opts.filterType || 'bandpass';
      filter.frequency.setValueAtTime(opts.startFreq || 1200, t0);
      if (opts.endFreq) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(60, opts.endFreq), t0 + dur);
      }
      filter.Q.value = opts.Q || 1.8;

      const gain = trackNode(audioCtx.createGain());
      const peak = opts.gain != null ? opts.gain : 0.12;
      const attack = Math.min(dur * 0.35, opts.attack != null ? opts.attack : 0.015);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(peak, t0 + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      src.start(t0);
      src.stop(t0 + dur + 0.05);
    }

    // Tactile rope snap + wooden wishing bell chime + leafy rustle
    function playRopePullSnap(isGoldTell) {
      const audioCtx = ensureContext();
      if (!audioCtx) return;

      // Ka-chunk wood tension snap
      playTone(audioCtx, 210, 0.0, 0.09, { type: 'triangle', endFreq: 86, expFreq: true, gain: 0.22, attack: 0.004 });
      playNoiseBurst(audioCtx, 0.02, 0.34, { filterType: 'bandpass', startFreq: 1800, endFreq: 3200, Q: 1.4, gain: 0.09, attack: 0.02 });

      // Lucky wooden bell chime ("叮铃!")
      playTone(audioCtx, 880, 0.04, 0.62, { type: 'sine', gain: 0.14, attack: 0.006 });
      playTone(audioCtx, 1318.51, 0.09, 0.68, { type: 'sine', gain: 0.13, attack: 0.006 });
      playTone(audioCtx, 2637.02, 0.09, 0.32, { type: 'triangle', gain: 0.045, attack: 0.005 });

      // Rising starlight sap sparkle
      const sapNotes = isGoldTell ? [523.25, 659.25, 783.99, 1046.5] : [493.88, 587.33, 739.99];
      sapNotes.forEach((f, idx) => {
        playTone(audioCtx, f, 0.22 + idx * 0.11, 0.48, { type: 'sine', gain: 0.08, attack: 0.01 });
      });
    }

    // Full musical score for Canvas storybook mode (or muted-video fallback)
    function playStoryScore(variant) {
      const audioCtx = ensureContext();
      if (!audioCtx) return;

      if (variant === 'capybara') {
        // 1) Warm wooden marimba pentatonic arpeggio as Capybara floats down (0.0s -> 1.55s)
        const marimba = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 880.0, 1046.5];
        marimba.forEach((f, idx) => {
          const t = 0.08 + idx * 0.17;
          playTone(audioCtx, f, t, 0.36, { type: 'sine', gain: 0.13, attack: 0.005 });
          playTone(audioCtx, f * 2, t, 0.14, { type: 'triangle', gain: 0.04, attack: 0.004 });
        });

        // 2) Brief serene hush (1.50s -> 1.72s), then Zen Temple Chime *DONG!* on the unbothered nod!
        playTone(audioCtx, 261.63, 1.74, 2.2, { type: 'sine', gain: 0.22, attack: 0.008 });
        playTone(audioCtx, 523.25, 1.74, 1.65, { type: 'sine', gain: 0.12, attack: 0.006 });
        playTone(audioCtx, 785.0, 1.74, 1.15, { type: 'triangle', gain: 0.06, attack: 0.005 });
        playTone(audioCtx, 1142.0, 1.75, 0.75, { type: 'sine', gain: 0.04, attack: 0.004 });

        // 3) Golden Yuzu splits into citrus-gold fanfare (2.06s -> 3.6s)
        playNoiseBurst(audioCtx, 2.04, 0.42, { filterType: 'highpass', startFreq: 2600, endFreq: 1400, gain: 0.12, attack: 0.01 });
        const chord = [261.63, 329.63, 392.0, 493.88, 587.33, 783.99, 1046.5];
        chord.forEach((f, idx) => {
          playTone(audioCtx, f, 2.08 + idx * 0.04, 1.65, {
            type: idx < 3 ? 'triangle' : 'sine',
            gain: idx < 3 ? 0.095 : 0.085,
            attack: 0.03,
            detune: idx % 2 === 0 ? 4 : -4,
          });
        });
        [1318.51, 1567.98, 2093.0].forEach((f, idx) => {
          playTone(audioCtx, f, 2.38 + idx * 0.09, 0.72, { type: 'sine', gain: 0.08, attack: 0.01 });
        });
      } else if (variant === 'corgi_crit') {
        // Phase 1 (0.0s -> 0.80s): Calm deceptive 4★ purple chimes
        [440.0, 554.37, 659.25].forEach((f, idx) => {
          playTone(audioCtx, f, 0.06 + idx * 0.22, 0.52, { type: 'sine', gain: 0.10, attack: 0.015 });
        });

        // Phase 2 (0.82s): ABRUPT VINYL RECORD SCRATCH + 0.18s dramatic silence!
        playTone(audioCtx, 920, 0.80, 0.11, { type: 'sawtooth', endFreq: 95, expFreq: true, gain: 0.19, attack: 0.004, filterFreq: 2200, filterEndFreq: 240 });
        playNoiseBurst(audioCtx, 0.80, 0.12, { filterType: 'bandpass', startFreq: 2600, endFreq: 420, Q: 2.2, gain: 0.15, attack: 0.003 });

        // Phase 3 (1.12s -> 1.60s): Playful heroic Corgi double-bark chime ("Woof-Woof!") + lightning zip!
        playTone(audioCtx, 310, 1.12, 0.14, { type: 'triangle', midFreq: 540, midAt: 0.055, endFreq: 240, expFreq: true, gain: 0.20, attack: 0.006, filterFreq: 1600 });
        playTone(audioCtx, 350, 1.30, 0.15, { type: 'triangle', midFreq: 620, midAt: 0.06, endFreq: 260, expFreq: true, gain: 0.21, attack: 0.006, filterFreq: 1800 });
        playNoiseBurst(audioCtx, 1.20, 0.42, { filterType: 'bandpass', startFreq: 900, endFreq: 4200, Q: 2.0, gain: 0.14, attack: 0.05 });

        // Phase 4 (1.64s): COMIC HEADBUTT SHATTER + punchy bass-drop victorious golden fanfare!
        playTone(audioCtx, 165, 1.62, 0.85, { type: 'sine', endFreq: 38, expFreq: true, gain: 0.34, attack: 0.006 });
        playNoiseBurst(audioCtx, 1.62, 0.48, { filterType: 'highpass', startFreq: 3400, endFreq: 1200, Q: 1.0, gain: 0.24, attack: 0.004 });
        [1760, 2217.46, 2637.02, 3135.96].forEach((f, idx) => {
          playTone(audioCtx, f, 1.64 + idx * 0.03, 0.46, { type: 'sine', gain: 0.09, attack: 0.005 });
        });
        const victory = [329.63, 415.30, 493.88, 659.25, 830.61, 987.77, 1318.51];
        victory.forEach((f, idx) => {
          playTone(audioCtx, f, 1.72 + idx * 0.04, 1.95, {
            type: idx < 3 ? 'sawtooth' : 'triangle',
            gain: idx < 3 ? 0.08 : 0.10,
            attack: 0.05,
            filterFreq: 2200,
            filterEndFreq: 950,
            detune: idx % 2 === 0 ? 5 : -5,
          });
        });
      } else if (variant === 'tehtaric') {
        // 1) Soothing sparkling liquid pour shimmer + water-drop plinks (0.0s -> 1.85s)
        playNoiseBurst(audioCtx, 0.05, 1.85, { filterType: 'bandpass', startFreq: 1400, endFreq: 2800, Q: 2.8, gain: 0.09, attack: 0.25 });
        const drops = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66, 880.0, 1108.73];
        drops.forEach((f, idx) => {
          playTone(audioCtx, f, 0.12 + idx * 0.20, 0.32, { type: 'sine', endFreq: f * 1.08, gain: 0.085, attack: 0.006 });
        });

        // 2) Rising golden harp glissando (1.55s -> 2.35s)
        const harp = [293.66, 369.99, 440.0, 554.37, 587.33, 739.99, 880.0, 1108.73, 1174.66, 1479.98, 1760.0];
        harp.forEach((f, idx) => {
          playTone(audioCtx, f, 1.56 + idx * 0.072, 0.92, { type: 'sine', gain: 0.09 + idx * 0.004, attack: 0.008 });
        });

        // 3) Golden Fireworks Fountain Grand Chord (2.34s -> 3.9s)
        playTone(audioCtx, 146.83, 2.34, 1.0, { type: 'sine', endFreq: 48, expFreq: true, gain: 0.24, attack: 0.01 });
        playNoiseBurst(audioCtx, 2.34, 0.55, { filterType: 'highpass', startFreq: 2800, endFreq: 1300, gain: 0.14, attack: 0.01 });
        const dMaj9 = [293.66, 440.0, 587.33, 739.99, 880.0, 1108.73, 1318.51, 1760.0];
        dMaj9.forEach((f, idx) => {
          playTone(audioCtx, f, 2.36 + idx * 0.038, 1.7, {
            type: idx < 2 ? 'triangle' : 'sine',
            gain: idx < 4 ? 0.095 : 0.08,
            attack: 0.025,
            detune: idx % 2 === 0 ? 4 : -4,
          });
        });
      } else if (variant === 'sr') {
        // 4★ Orchid star-fruit melodic bloom
        [440.0, 554.37, 659.25, 880.0, 1108.73].forEach((f, idx) => {
          playTone(audioCtx, f, 0.08 + idx * 0.12, 0.72, { type: 'sine', gain: 0.10, attack: 0.012 });
        });
        [659.25, 880.0, 1108.73, 1318.51].forEach((f, idx) => {
          playTone(audioCtx, f, 0.86 + idx * 0.04, 1.0, { type: 'triangle', gain: 0.085, attack: 0.018 });
        });
      } else {
        // 3★ Dewdrop bounce + crisp mint pop!
        playTone(audioCtx, 420, 0.12, 0.16, { type: 'sine', endFreq: 690, expFreq: true, gain: 0.12, attack: 0.008 });
        [587.33, 783.99, 1046.5].forEach((f, idx) => {
          playTone(audioCtx, f, 0.36 + idx * 0.075, 0.46, { type: 'sine', gain: 0.095, attack: 0.008 });
        });
      }
    }

    function playVideoFinisherChime() {
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      [1046.5, 1318.51, 1567.98, 2093.0].forEach((f, idx) => {
        playTone(audioCtx, f, idx * 0.055, 0.55, { type: 'sine', gain: 0.095, attack: 0.008 });
      });
    }

    function playCardFlipSfx(rarity, gainScale = 1.0) {
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      const g = clamp(Number(gainScale) || 1.0, 0.15, 1.4);
      const norm = String(rarity || 'R').toUpperCase().trim();
      if (norm === 'SSR') {
        // 5★ SSR WebAudio Harmonic Signature: Black-Flash Sub-Drop + Reality Shatter + D->F#->A->D6->F#6->A6 Fanfare!
        playTone(audioCtx, 128, 0.0, 0.55, { type: 'sine', endFreq: 38, expFreq: true, gain: 0.28 * g, attack: 0.005 });
        playNoiseBurst(audioCtx, 0.03, 0.34, { filterType: 'highpass', startFreq: 3800, endFreq: 1400, Q: 1.2, gain: 0.18 * g, attack: 0.005 });
        [293.66, 369.99, 440.0, 587.33, 739.99, 880.0, 1174.66, 1479.98, 1760.0].forEach((f, idx) => {
          playTone(audioCtx, f, 0.12 + idx * 0.065, 1.35, {
            type: idx < 3 ? 'sawtooth' : (idx < 6 ? 'triangle' : 'sine'),
            gain: (idx < 3 ? 0.075 : 0.105) * g,
            attack: 0.018,
            filterFreq: 3400,
            filterEndFreq: 1200,
            detune: idx % 2 === 0 ? 4 : -4,
          });
        });
        [2349.32, 2959.96, 3520.0].forEach((f, idx) => {
          playTone(audioCtx, f, 0.78 + idx * 0.09, 0.65, { type: 'sine', gain: 0.075 * g, attack: 0.006 });
        });
      } else if (norm === 'SR') {
        // 4★ SR WebAudio Harmonic Signature: Metallic Seal-Break + Harp Glissando + Fmaj9 -> G6 -> A6!
        playTone(audioCtx, 155, 0.0, 0.24, { type: 'triangle', endFreq: 56, expFreq: true, gain: 0.18 * g, attack: 0.005 });
        playNoiseBurst(audioCtx, 0.01, 0.22, { filterType: 'bandpass', startFreq: 900, endFreq: 3800, Q: 2.0, gain: 0.11 * g, attack: 0.01 });
        [349.23, 440.0, 523.25, 659.25, 783.99, 880.0, 1046.5, 1318.51, 1567.98, 1760.0].forEach((f, idx) => {
          playTone(audioCtx, f, 0.05 + idx * 0.042, 0.85, {
            type: idx < 4 ? 'triangle' : 'sine',
            gain: 0.085 * g,
            attack: 0.006,
          });
        });
      } else {
        // 3★ R WebAudio Harmonic Signature: Crisp Silk Card-Flip + C6 -> E6 -> G6 Crystal Bell Triad!
        playNoiseBurst(audioCtx, 0.0, 0.15, { filterType: 'bandpass', startFreq: 950, endFreq: 3400, Q: 1.8, gain: 0.08 * g, attack: 0.008 });
        [1046.5, 1318.51, 1567.98].forEach((f, idx) => {
          playTone(audioCtx, f, 0.035 + idx * 0.065, 0.58, { type: 'sine', gain: 0.09 * g, attack: 0.005 });
          playTone(audioCtx, f * 2, 0.035 + idx * 0.065, 0.24, { type: 'triangle', gain: 0.03 * g, attack: 0.004 });
        });
      }
    }

    function stopAll() {
      activeNodes.forEach(n => {
        try { if (typeof n.stop === 'function') n.stop(); } catch (_) {}
        try { if (typeof n.disconnect === 'function') n.disconnect(); } catch (_) {}
      });
      activeNodes = [];
      if (ctx) {
        const ref = ctx;
        ctx = null;
        masterGain = null;
        try { ref.close().catch(() => {}); } catch (_) {}
      }
    }

    return { playRopePullSnap, playStoryScore, playVideoFinisherChime, playCardFlipSfx, stopAll };
  }

  let sharedRevealSynth = null;
  function playCardRevealSfx(rarity, sessionAudio) {
    if (isAudioMuted()) {
      stopGachaPriorityRevealSfxIfActive();
      return null;
    }
    const raw = String(rarity || 'R').toUpperCase().trim();
    const norm = raw === 'SSR' ? 'SSR' : (raw === 'SR' ? 'SR' : 'R');
    const sfxUrl = GACHA_REVEAL_SFX[norm] || GACHA_REVEAL_SFX.R;
    const durationSec = GACHA_REVEAL_DUR_SEC[norm] || 1.55;

    let priorityEl = null;
    const bgmEngine = getBgmEngine();
    if (bgmEngine && typeof bgmEngine.playPriorityUltSfx === 'function') {
      try {
        priorityEl = bgmEngine.playPriorityUltSfx(sfxUrl, {
          cameoId: 'gacha_' + norm,
          durationSec,
        });
      } catch (_) {}
    }

    // Always layer rich WebAudio harmonic signature (0.58x tactile transient layer when MP3 active, 1.0x standalone!)
    try {
      const synth = sessionAudio || sharedRevealSynth || (sharedRevealSynth = createAudioEngine());
      if (synth && typeof synth.playCardFlipSfx === 'function') {
        synth.playCardFlipSfx(norm, priorityEl ? 0.58 : 1.0);
      }
    } catch (_) {}

    return priorityEl;
  }

  // ---------------------------------------------------------------------------
  // Illustrated 2D Storybook Drawing Primitives (Cozy Ghibli / Anime Style)
  // ---------------------------------------------------------------------------
  function drawSparkleStar(ctx, x, y, r, rot, color, alpha) {
    if (alpha <= 0.01 || r <= 0.5) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? r : r * 0.28;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawStylizedLeaf(ctx, x, y, size, rot, color, veinColor, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.quadraticCurveTo(size * 0.85, -size * 0.2, 0, size);
    ctx.quadraticCurveTo(-size * 0.85, -size * 0.2, 0, -size);
    ctx.closePath();
    ctx.fill();
    if (veinColor) {
      ctx.strokeStyle = veinColor;
      ctx.lineWidth = Math.max(1, size * 0.09);
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.72);
      ctx.lineTo(0, size * 0.78);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFluffyCloud(ctx, cx, cy, scale, baseColor, rimColor, alpha) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.globalAlpha = clamp(alpha, 0, 1);

    // Subtle soft pastel underside tint
    if (rimColor) {
      ctx.fillStyle = rimColor;
      ctx.beginPath();
      ctx.ellipse(0, 16, 118, 28, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = baseColor;
    ctx.beginPath();
    ctx.arc(-74, 6, 36, 0, Math.PI * 2);
    ctx.arc(-34, -14, 48, 0, Math.PI * 2);
    ctx.arc(24, -18, 52, 0, Math.PI * 2);
    ctx.arc(76, 4, 38, 0, Math.PI * 2);
    ctx.arc(0, 12, 46, 0, Math.PI * 2);
    ctx.fill();

    // Soft warm top-edge highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(-36, -24, 30, Math.PI * 1.1, Math.PI * 1.85);
    ctx.arc(24, -28, 34, Math.PI * 1.15, Math.PI * 1.88);
    ctx.fill();
    ctx.restore();
  }

  function drawWorldTreeBackdrop(ctx, w, h, tSec, mood, shakeOffset) {
    const sx = shakeOffset ? shakeOffset.x : 0;
    const sy = shakeOffset ? shakeOffset.y : 0;

    // 1. Cozy storybook sky gradient based on scene mood
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    if (mood === 'sunset') {
      bg.addColorStop(0, '#3b2454');
      bg.addColorStop(0.36, '#b45309');
      bg.addColorStop(0.72, '#f59e0b');
      bg.addColorStop(1, '#fef3c7');
    } else if (mood === 'nanyang') {
      bg.addColorStop(0, '#071b24');
      bg.addColorStop(0.45, '#0f363c');
      bg.addColorStop(0.82, '#1d4d44');
      bg.addColorStop(1, '#3b2a19');
    } else if (mood === 'lavender') {
      bg.addColorStop(0, '#191335');
      bg.addColorStop(0.45, '#2e1d57');
      bg.addColorStop(0.85, '#43256d');
      bg.addColorStop(1, '#1e2c2b');
    } else if (mood === 'goldburst') {
      bg.addColorStop(0, '#451a03');
      bg.addColorStop(0.45, '#b45309');
      bg.addColorStop(0.8, '#f59e0b');
      bg.addColorStop(1, '#fef08a');
    } else {
      // Default lush sunlit World Tree canopy (warm emerald-sky morning)
      bg.addColorStop(0, '#0f2d2c');
      bg.addColorStop(0.36, '#1a4a3f');
      bg.addColorStop(0.74, '#2d6a4f');
      bg.addColorStop(1, '#528258');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 2. Soft diagonal dappled sunbeams through canopy leaves
    ctx.save();
    const beamColor = mood === 'lavender'
      ? 'rgba(216, 180, 254, 0.08)'
      : mood === 'nanyang'
        ? 'rgba(253, 224, 71, 0.07)'
        : 'rgba(254, 243, 199, 0.11)';
    ctx.fillStyle = beamColor;
    for (let i = 0; i < 4; i++) {
      const bx = w * (0.14 + i * 0.24) + Math.sin(tSec * 0.4 + i) * 18;
      ctx.beginPath();
      ctx.moveTo(bx - 35, 0);
      ctx.lineTo(bx + 45, 0);
      ctx.lineTo(bx + 195, h);
      ctx.lineTo(bx + 70, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 3. Layered leafy silhouette framing along upper canopy corners
    ctx.save();
    ctx.translate(sx * 0.3, sy * 0.3);
    const leafDark = mood === 'sunset' ? '#2c1e16' : mood === 'nanyang' ? '#082022' : '#0c2720';
    const leafMid = mood === 'sunset' ? '#4e321a' : mood === 'nanyang' ? '#123836' : '#184635';
    const leafWarm = mood === 'sunset' ? '#7c4c1b' : mood === 'lavender' ? '#362759' : '#256045';

    // Top-left & top-right foliage clusters
    const clusters = [
      { x: w * 0.04, y: h * 0.06, r: Math.min(w, h) * 0.19, c: leafDark },
      { x: w * 0.18, y: h * 0.02, r: Math.min(w, h) * 0.17, c: leafMid },
      { x: w * 0.34, y: -h * 0.02, r: Math.min(w, h) * 0.15, c: leafWarm },
      { x: w * 0.96, y: h * 0.06, r: Math.min(w, h) * 0.20, c: leafDark },
      { x: w * 0.82, y: h * 0.02, r: Math.min(w, h) * 0.16, c: leafMid },
      { x: w * 0.68, y: -h * 0.02, r: Math.min(w, h) * 0.13, c: leafWarm },
    ];
    clusters.forEach((cl, idx) => {
      const sway = Math.sin(tSec * 1.2 + idx * 1.1) * 5;
      ctx.fillStyle = cl.c;
      ctx.beginPath();
      ctx.arc(cl.x + sway, cl.y, cl.r, 0, Math.PI * 2);
      ctx.arc(cl.x + sway + cl.r * 0.48, cl.y + cl.r * 0.18, cl.r * 0.72, 0, Math.PI * 2);
      ctx.arc(cl.x + sway - cl.r * 0.44, cl.y + cl.r * 0.22, cl.r * 0.68, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawWorldTreeBranchAndRope(ctx, w, h, opts) {
    const {
      tSec,
      pullStretch, // 0..1 when pulling down
      rebound, // spring oscillation after snap
      sapProgress, // 0..1 rising glowing sap along branch
      sapColor,
      fruitScale, // 0..1 growing fruit on tip
      fruitColor,
      fruitCoreColor,
      ropeVisible,
    } = opts;

    const branchBend = pullStretch * 28 + rebound * 22;
    const tipX = w * 0.50;
    const tipY = h * 0.23 + branchBend;

    ctx.save();
    // Main sturdy branch curving from upper-left to upper-center
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#4a2e1b';
    ctx.lineWidth = Math.max(16, Math.min(w, h) * 0.032);
    ctx.beginPath();
    ctx.moveTo(-24, h * 0.14);
    ctx.quadraticCurveTo(w * 0.23, h * 0.16 + branchBend * 0.45, tipX + 26, tipY);
    ctx.stroke();

    // Warm sunlight highlight on top bark ridge
    ctx.strokeStyle = '#7c4d2b';
    ctx.lineWidth = Math.max(5, Math.min(w, h) * 0.011);
    ctx.beginPath();
    ctx.moveTo(-20, h * 0.132);
    ctx.quadraticCurveTo(w * 0.23, h * 0.151 + branchBend * 0.45, tipX + 22, tipY - 5);
    ctx.stroke();

    // Rising Starlight Sap vein flowing UP the branch!
    if (sapProgress > 0.01) {
      ctx.save();
      ctx.strokeStyle = sapColor || '#fde047';
      ctx.shadowColor = sapColor || '#fde047';
      ctx.shadowBlur = 18;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      const steps = 24;
      const maxStep = Math.ceil(steps * clamp(sapProgress, 0, 1));
      for (let i = 0; i <= maxStep; i++) {
        const u = i / steps;
        const bx = (1 - u) * (1 - u) * (-20) + 2 * (1 - u) * u * (w * 0.23) + u * u * (tipX + 20);
        const by = (1 - u) * (1 - u) * (h * 0.14) + 2 * (1 - u) * u * (h * 0.16 + branchBend * 0.45) + u * u * tipY;
        if (i === 0) ctx.moveTo(bx, by);
        else ctx.lineTo(bx, by);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Little sprouting leaves along the branch
    drawStylizedLeaf(ctx, w * 0.18, h * 0.14 + branchBend * 0.3, 18, -0.5 + rebound * 0.25, '#34d399', '#a7f3d0', 0.95);
    drawStylizedLeaf(ctx, w * 0.31, h * 0.17 + branchBend * 0.6, 20, 0.45 - rebound * 0.22, '#10b981', '#6ee7b7', 0.95);
    drawStylizedLeaf(ctx, tipX + 34, tipY - 8, 17, 0.72 + rebound * 0.3, '#34d399', '#d1fae5', 0.95);
    drawStylizedLeaf(ctx, tipX + 18, tipY - 14, 15, -0.78 - rebound * 0.25, '#22c55e', '#bbf7d0', 0.95);

    // Glowing Wish Fruit budding on the branch tip
    if (fruitScale > 0.02) {
      const fR = 26 * fruitScale;
      ctx.save();
      ctx.translate(tipX + 20, tipY + 18 + fR * 0.55);
      ctx.shadowColor = fruitColor || '#fde047';
      ctx.shadowBlur = 24 * fruitScale;
      const fg = ctx.createRadialGradient(-fR * 0.28, -fR * 0.28, fR * 0.12, 0, 0, fR);
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.4, fruitCoreColor || '#fef08a');
      fg.addColorStop(1, fruitColor || '#f59e0b');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(0, 0, fR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Hanging braided golden wishing rope + carved wooden lucky bell + crimson tassel
    if (ropeVisible) {
      const ropeAnchorX = tipX - 18;
      const ropeAnchorY = tipY + 4;
      const swayAngle = Math.sin(tSec * 2.5) * (0.075 * (1 - pullStretch * 0.8)) + rebound * 0.16;
      const ropeLen = Math.min(h * 0.34, 210) + pullStretch * 62;
      const bellX = ropeAnchorX + Math.sin(swayAngle) * ropeLen;
      const bellY = ropeAnchorY + Math.cos(swayAngle) * ropeLen;

      // Braided golden cord (double twisted stroke)
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(ropeAnchorX, ropeAnchorY);
      ctx.lineTo(bellX, bellY);
      ctx.stroke();

      ctx.strokeStyle = '#fcd34d';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(ropeAnchorX, ropeAnchorY);
      ctx.lineTo(bellX, bellY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Red knot above bell
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(bellX, bellY - 4, 9, 0, Math.PI * 2);
      ctx.fill();

      // Carved wooden lucky bell
      ctx.save();
      ctx.translate(bellX, bellY);
      ctx.rotate(-swayAngle * 0.7);
      const bellGrad = ctx.createLinearGradient(-22, 0, 22, 34);
      bellGrad.addColorStop(0, '#f59e0b');
      bellGrad.addColorStop(0.5, '#d97706');
      bellGrad.addColorStop(1, '#78350f');
      ctx.fillStyle = bellGrad;
      ctx.beginPath();
      ctx.moveTo(-14, 2);
      ctx.quadraticCurveTo(-22, 22, -26, 36);
      ctx.quadraticCurveTo(0, 44, 26, 36);
      ctx.quadraticCurveTo(22, 22, 14, 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Bell highlight + clover carving
      ctx.fillStyle = 'rgba(255, 251, 235, 0.52)';
      ctx.beginPath();
      ctx.ellipse(-8, 17, 4.5, 11, 0.22, 0, Math.PI * 2);
      ctx.fill();

      // Clapper golden bead
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, 41, 7, 0, Math.PI * 2);
      ctx.fill();

      // Crimson silk tassel fluttering beneath
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 4;
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.moveTo(k * 3, 47);
        ctx.quadraticCurveTo(k * 7 + Math.sin(tSec * 4 + k) * 4, 65, k * 10 + Math.sin(tSec * 3.5 + k) * 6, 82);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  // Safe rounded-rect path helper (works even on legacy canvas contexts)
  function traceRoundRect(ctx, x, y, width, height, radii) {
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, width, height, radii);
      return;
    }
    const r = Array.isArray(radii) ? Number(radii[0] || 0) : Number(radii || 0);
    const rr = Math.min(r, width * 0.5, height * 0.5);
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + width - rr, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + rr);
    ctx.lineTo(x + width, y + height - rr);
    ctx.quadraticCurveTo(x + width, y + height, x + width - rr, y + height);
    ctx.lineTo(x + rr, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  // Illustrated Capybara with Reflective Gold Sunglasses & Giant Golden Yuzu!
  function drawZenCapybaraHero(ctx, cx, cy, scale, opts) {
    const { tSec, nodAngle, sheenProgress, yuzuLift, yuzuGlow, yuzuSplit, grinMode } = opts;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // 1. Fluffy pastel rainbow cumulus cloud underneath
    drawFluffyCloud(ctx, 0, 68, 1.18, '#fffaf0', '#fbcfe8', 0.96);
    // Subtle pastel rainbow rim glow under cloud
    const rbow = ctx.createLinearGradient(-120, 74, 120, 74);
    rbow.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
    rbow.addColorStop(0.35, 'rgba(244, 114, 182, 0.45)');
    rbow.addColorStop(0.7, 'rgba(56, 189, 248, 0.45)');
    rbow.addColorStop(1, 'rgba(52, 211, 153, 0.50)');
    ctx.strokeStyle = rbow;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-105, 86);
    ctx.quadraticCurveTo(0, 102, 105, 86);
    ctx.stroke();

    // 2. Plump round Capybara body sitting serenely on the cloud
    const bodyGrad = ctx.createRadialGradient(-22, 6, 14, 0, 26, 95);
    bodyGrad.addColorStop(0, '#d49a6a');
    bodyGrad.addColorStop(0.65, '#b27547');
    bodyGrad.addColorStop(1, '#824f2c');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 32, 74, 58, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft warm cream belly patch
    ctx.fillStyle = '#e7be96';
    ctx.beginPath();
    ctx.ellipse(0, 44, 46, 34, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cute tucked little paws resting on cloud
    ctx.fillStyle = '#8b5632';
    ctx.beginPath();
    ctx.ellipse(-34, 62, 17, 11, 0.25, 0, Math.PI * 2);
    ctx.ellipse(34, 62, 17, 11, -0.25, 0, Math.PI * 2);
    ctx.fill();

    // 3. Head group (tilts smoothly on the unbothered zen nod!)
    ctx.save();
    ctx.translate(0, -14);
    ctx.rotate(nodAngle || 0);

    // Cute small rounded ears on top sides
    [[-46, -34, -0.35], [46, -34, 0.35]].forEach(([ex, ey, er]) => {
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(er);
      ctx.fillStyle = '#9a6239';
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#eab39a';
      ctx.beginPath();
      ctx.ellipse(0, 2, 8, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Iconic wide, cozy rounded Capybara head
    const headGrad = ctx.createRadialGradient(-16, -24, 12, 0, -4, 72);
    headGrad.addColorStop(0, '#dca373');
    headGrad.addColorStop(0.7, '#b5784a');
    headGrad.addColorStop(1, '#8c5630');
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    traceRoundRect(ctx, -60, -44, 120, 82, [42, 42, 34, 34]);
    ctx.fill();

    // Broad light-cocoa muzzle mound
    ctx.fillStyle = '#c88c5e';
    ctx.beginPath();
    ctx.ellipse(0, 12, 38, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cute rosy blush cheeks
    ctx.fillStyle = 'rgba(244, 114, 182, 0.38)';
    ctx.beginPath();
    ctx.ellipse(-40, 8, 12, 7.5, 0, 0, Math.PI * 2);
    ctx.ellipse(40, 8, 12, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dark capybara nose + zen calm mouth
    ctx.fillStyle = '#4a2915';
    ctx.beginPath();
    ctx.ellipse(0, 4, 11, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#4a2915';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(0, 16);
    if (grinMode) {
      // Tiny satisfied zen smile after yuzu bursts
      ctx.moveTo(-12, 16);
      ctx.quadraticCurveTo(0, 26, 12, 16);
    } else {
      ctx.moveTo(-11, 18);
      ctx.quadraticCurveTo(-5, 22, 0, 16);
      ctx.quadraticCurveTo(5, 22, 11, 18);
    }
    ctx.stroke();

    // COOL REFLECTIVE GOLD SUNGLASSES!
    ctx.save();
    // Gold nose bridge & temple arms
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-58, -14);
    ctx.lineTo(-46, -12);
    ctx.moveTo(-8, -12);
    ctx.quadraticCurveTo(0, -17, 8, -12);
    ctx.moveTo(46, -12);
    ctx.lineTo(58, -14);
    ctx.stroke();

    // Left & Right aviator/cool lenses with reflective amber-gold tint
    [-27, 27].forEach((lx) => {
      const lensGrad = ctx.createLinearGradient(lx - 18, -24, lx + 18, 4);
      lensGrad.addColorStop(0, '#451a03');
      lensGrad.addColorStop(0.45, '#b45309');
      lensGrad.addColorStop(0.72, '#fde047');
      lensGrad.addColorStop(1, '#78350f');
      ctx.fillStyle = lensGrad;
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      traceRoundRect(ctx, lx - 21, -24, 42, 26, [8, 8, 14, 14]);
      ctx.fill();
      ctx.stroke();

      // Gliding white reflection sheen across lenses
      ctx.save();
      ctx.beginPath();
      traceRoundRect(ctx, lx - 19, -22, 38, 22, [6, 6, 12, 12]);
      ctx.clip();
      const sx = lx - 36 + clamp(sheenProgress, 0, 1) * 74;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
      ctx.beginPath();
      ctx.moveTo(sx, -26);
      ctx.lineTo(sx + 10, -26);
      ctx.lineTo(sx - 2, 6);
      ctx.lineTo(sx - 12, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();

    // Star glint on right lens right at the zen nod!
    if (yuzuGlow > 0.35 && yuzuSplit < 0.25) {
      drawSparkleStar(ctx, 43, -20, 18 * yuzuGlow, tSec * 2.5, '#ffffff', 0.96);
    }

    // 4. GIANT GLOWING GOLDEN YUZU balanced steadily on top of Capybara's head!
    const yzY = -74 - (yuzuLift || 0) * 34;
    if (yuzuSplit < 0.92) {
      ctx.save();
      ctx.translate(0, yzY);
      const splitGap = easeOutCubic(yuzuSplit) * 32;
      const yAlpha = clamp(1 - yuzuSplit * 1.05, 0, 1);
      ctx.globalAlpha = yAlpha;

      // Soft warm golden aura behind yuzu
      if (yuzuGlow > 0.05) {
        const aura = ctx.createRadialGradient(0, 0, 10, 0, 0, 68 + yuzuGlow * 28);
        aura.addColorStop(0, 'rgba(255, 251, 235, 0.85)');
        aura.addColorStop(0.5, 'rgba(253, 224, 71, 0.45)');
        aura.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, 68 + yuzuGlow * 28, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw left/right halves separating cleanly as it splits!
      [-1, 1].forEach(side => {
        ctx.save();
        ctx.translate(side * splitGap, -splitGap * 0.2);
        ctx.rotate(side * splitGap * 0.018);
        ctx.beginPath();
        if (side < 0) ctx.rect(-55, -55, 55, 110);
        else ctx.rect(0, -55, 55, 110);
        ctx.clip();

        const yg = ctx.createRadialGradient(-12, -14, 6, 0, 0, 38);
        yg.addColorStop(0, '#fef9c3');
        yg.addColorStop(0.45, '#fbbf24');
        yg.addColorStop(1, '#d97706');
        ctx.fillStyle = yg;
        ctx.beginPath();
        ctx.ellipse(0, 2, 36, 32, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Glossy specular crescent
        ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
        ctx.beginPath();
        ctx.ellipse(-14, -10, 9, 5, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Fresh emerald stem & twin leaves atop yuzu
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(2, -40);
      ctx.stroke();
      drawStylizedLeaf(ctx, -12, -36, 13, -0.9, '#22c55e', '#bbf7d0', yAlpha);
      drawStylizedLeaf(ctx, 14, -36, 14, 0.85, '#16a34a', '#bbf7d0', yAlpha);

      ctx.restore();
    }

    ctx.restore(); // end head group
    ctx.restore();
  }

  // Illustrated Lobby Corgi 小绿 (`🐶`) — Flying Hero Dive & Triumphant Wag Pose!
  function drawLobbyCorgiHero(ctx, x, y, scale, mode, tSec) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    if (mode === 'dive') {
      ctx.rotate(-0.14);

      // Fluttering crimson-and-gold tiny superhero cape trailing behind!
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-18, -12);
      ctx.quadraticCurveTo(-72, -34 + Math.sin(tSec * 28) * 9, -108, -14 + Math.cos(tSec * 24) * 10);
      ctx.lineTo(-96, 14 + Math.sin(tSec * 26) * 8);
      ctx.quadraticCurveTo(-56, 4, -14, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Golden lightning aura streaks around diving Corgi
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3.5;
      for (let i = 0; i < 3; i++) {
        const ly = -24 + i * 24;
        ctx.beginPath();
        ctx.moveTo(-95 - i * 14, ly);
        ctx.lineTo(-56, ly + (i % 2 === 0 ? -7 : 7));
        ctx.lineTo(-24, ly);
        ctx.stroke();
      }
    } else {
      // Happy bouncing idle on mossy cushion!
      const hop = Math.abs(Math.sin(tSec * 7.5)) * 8;
      ctx.translate(0, -hop);

      // Wagging fluffy stubby corgi tail
      const wag = Math.sin(tSec * 24) * 0.45;
      ctx.save();
      ctx.translate(-46, 6);
      ctx.rotate(-0.4 + wag);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.ellipse(-10, -4, 14, 10, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Chubby corgi loaf body (warm foxy orange + cream belly)
    const coatGrad = ctx.createLinearGradient(0, -28, 0, 32);
    coatGrad.addColorStop(0, '#fb923c');
    coatGrad.addColorStop(0.65, '#f59e0b');
    coatGrad.addColorStop(1, '#d97706');
    ctx.fillStyle = coatGrad;
    ctx.beginPath();
    ctx.ellipse(-12, 8, 46, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fluffy cream chest & belly fur
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.ellipse(2, 18, 34, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cute stubby white paws
    ctx.fillStyle = '#fffbeb';
    if (mode === 'dive') {
      ctx.beginPath();
      ctx.ellipse(-44, 24, 13, 8, 0.35, 0, Math.PI * 2);
      ctx.ellipse(24, 26, 12, 8, -0.25, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(-30, 32, 11, 8, 0, 0, Math.PI * 2);
      ctx.ellipse(12, 32, 11, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Corgi Head (forward-leaning in dive, proud upright when celebrating)
    ctx.save();
    ctx.translate(32, -8);

    // Big iconic triangular Corgi ears!
    [[-16, -34, -0.25], [14, -36, 0.22]].forEach(([ex, ey, rot]) => {
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(rot);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(-14, 16);
      ctx.quadraticCurveTo(-4, -22, 2, -24);
      ctx.quadraticCurveTo(10, -20, 15, 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fda4af';
      ctx.beginPath();
      ctx.moveTo(-7, 11);
      ctx.quadraticCurveTo(0, -11, 2, -13);
      ctx.quadraticCurveTo(6, -10, 8, 11);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });

    // Head base
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.ellipse(0, -2, 34, 29, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cream cheek fluff & white forehead blaze
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.ellipse(6, 9, 25, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(4, -12, 6, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rosy cheeks
    ctx.fillStyle = 'rgba(244, 114, 182, 0.45)';
    ctx.beginPath();
    ctx.ellipse(-10, 8, 7, 4.5, 0, 0, Math.PI * 2);
    ctx.ellipse(24, 8, 6.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cute button nose
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.ellipse(17, 2, 6.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Expressive eyes & mouth!
    ctx.strokeStyle = '#1f2937';
    ctx.fillStyle = '#1f2937';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    if (mode === 'dive') {
      // Determined heroic eyebrows + shiny fierce-cute eyes!
      ctx.beginPath();
      ctx.arc(-5, -6, 4.8, 0, Math.PI * 2);
      ctx.arc(17, -6, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-3.5, -7.5, 1.8, 0, Math.PI * 2);
      ctx.arc(18.5, -7.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
      // Heroic slanted brows
      ctx.beginPath();
      ctx.moveTo(-12, -14);
      ctx.lineTo(1, -10);
      ctx.moveTo(24, -14);
      ctx.lineTo(11, -10);
      ctx.stroke();
      // Determined little bark mouth
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.ellipse(14, 12, 6, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Joyful smiling `^ ᴥ ^` eyes + happy pink tongue!
      ctx.beginPath();
      ctx.arc(-5, -5, 6, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(17, -5, 6, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      // Happy tongue
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.ellipse(13, 15, 5.5, 7.5, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(6, 10);
      ctx.quadraticCurveTo(13, 15, 21, 10);
      ctx.stroke();
    }

    // Little red collar with gold tag
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-22, 18);
    ctx.quadraticCurveTo(-2, 27, 14, 21);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(2, 26, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    ctx.restore();
  }

  // Illustrated Golden Kopitiam Teapot & Crystal Teacup + Liquid-Gold Teh Tarik Stream!
  function drawTehTaricScene(ctx, w, h, tStory, scale, fountainParticles) {
    const potX = w * 0.66;
    const potY = h * 0.27 + Math.sin(tStory * 2.2) * 6;
    const cupX = w * 0.43;
    const cupY = h * 0.72;

    // 1. Overhead Nanyang kopitiam fairy lanterns string
    ctx.save();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.10);
    ctx.quadraticCurveTo(w * 0.5, h * 0.19, w, h * 0.09);
    ctx.stroke();
    for (let i = 1; i <= 7; i++) {
      const u = i / 8;
      const lx = w * u;
      const ly = (1 - u) * (1 - u) * (h * 0.10) + 2 * (1 - u) * u * (h * 0.19) + u * u * (h * 0.09);
      const glow = ctx.createRadialGradient(lx, ly + 10, 2, lx, ly + 10, 26);
      glow.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
      glow.addColorStop(0.5, 'rgba(245, 158, 11, 0.35)');
      glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly + 10, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.ellipse(lx, ly + 10, 7, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 2. Wooden coaster & Crystal Kopitiam Teacup + Saucer
    const fillPct = clamp((tStory - 0.30) / 1.65, 0, 1);
    const nebulaPct = clamp((tStory - 1.68) / 0.68, 0, 1);
    const eruptPct = clamp((tStory - 2.35) / 1.45, 0, 1);

    ctx.save();
    ctx.translate(cupX, cupY);
    ctx.scale(scale, scale);

    // Warm coaster & saucer
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.ellipse(0, 44, 92, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    const saucerGrad = ctx.createLinearGradient(-76, 30, 76, 42);
    saucerGrad.addColorStop(0, '#e0f2fe');
    saucerGrad.addColorStop(0.5, '#ffffff');
    saucerGrad.addColorStop(1, '#bae6fd');
    ctx.fillStyle = saucerGrad;
    ctx.beginPath();
    ctx.ellipse(0, 36, 78, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Cup handle
    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(54, 4, 20, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();

    // Crystal teacup body with warm liquid-gold tea rising inside!
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-54, -22);
    ctx.quadraticCurveTo(-52, 34, 0, 36);
    ctx.quadraticCurveTo(52, 34, 54, -22);
    ctx.closePath();
    ctx.clip();

    // Crystal glass translucent tint
    ctx.fillStyle = 'rgba(224, 242, 254, 0.25)';
    ctx.fillRect(-60, -30, 120, 75);

    // Rising liquid-gold starlight teh tarik!
    const teaTopY = lerp(34, -14, easeOutCubic(fillPct));
    const teaGrad = ctx.createLinearGradient(0, teaTopY, 0, 38);
    teaGrad.addColorStop(0, '#fef08a');
    teaGrad.addColorStop(0.45, '#f59e0b');
    teaGrad.addColorStop(1, '#b45309');
    ctx.fillStyle = teaGrad;
    ctx.fillRect(-58, teaTopY, 116, 60);

    // Frothy golden cream layer
    if (fillPct > 0.15) {
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.ellipse(0, teaTopY, 52, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Cup outer golden-crystal rim & specular sheen
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-54, -22);
    ctx.quadraticCurveTo(-52, 34, 0, 36);
    ctx.quadraticCurveTo(52, 34, 54, -22);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -22, 54, 11, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Swirling Golden Foam Nebula right above cup rim before eruption!
    if (nebulaPct > 0.02 && eruptPct < 0.7) {
      const nebAlpha = clamp(nebulaPct * (1 - eruptPct * 1.1), 0, 1);
      ctx.save();
      ctx.translate(0, -34 - nebulaPct * 14);
      ctx.globalAlpha = nebAlpha;
      const ng = ctx.createRadialGradient(0, 0, 6, 0, 0, 62 * (0.6 + nebulaPct * 0.5));
      ng.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      ng.addColorStop(0.35, 'rgba(253, 224, 71, 0.75)');
      ng.addColorStop(0.75, 'rgba(245, 158, 11, 0.35)');
      ng.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = ng;
      ctx.beginPath();
      ctx.ellipse(0, 0, 66 * (0.6 + nebulaPct * 0.5), 26 * (0.6 + nebulaPct * 0.5), 0, 0, Math.PI * 2);
      ctx.fill();
      for (let s = 0; s < 5; s++) {
        const ang = tStory * 4.5 + (s / 5) * Math.PI * 2;
        drawSparkleStar(ctx, Math.cos(ang) * 34 * nebulaPct, Math.sin(ang) * 14 * nebulaPct, 8, ang, '#fffbeb', nebAlpha);
      }
      ctx.restore();
    }
    ctx.restore(); // end cup

    // 3. Liquid-Gold Starlight Teh Tarik Waterfall Stream!
    const pourProgress = clamp((tStory - 0.12) / 0.34, 0, 1);
    const pourFade = clamp(1 - Math.max(0, tStory - 2.30) / 0.32, 0, 1);
    const tiltAngle = -0.15 - easeOutCubic(clamp(tStory / 0.55, 0, 1)) * 0.42 * pourFade;
    const spoutX = potX - 88 * scale;
    const spoutY = potY + 12 * scale;
    const targetX = cupX;
    const targetY = cupY - 14 * scale;

    if (pourProgress > 0.02 && pourFade > 0.02) {
      ctx.save();
      ctx.globalAlpha = pourFade;
      const curEndX = lerp(spoutX, targetX, easeOutCubic(pourProgress));
      const curEndY = lerp(spoutY, targetY, easeOutCubic(pourProgress));
      const wobble = Math.sin(tStory * 11) * 8;

      // Warm golden outer glow stream
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.42)';
      ctx.lineWidth = 22 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(spoutX, spoutY);
      ctx.bezierCurveTo(
        lerp(spoutX, curEndX, 0.45) - 24 + wobble, lerp(spoutY, curEndY, 0.25),
        lerp(spoutX, curEndX, 0.65) + 18 - wobble, lerp(spoutY, curEndY, 0.72),
        curEndX, curEndY
      );
      ctx.stroke();

      // Rich liquid-gold silk core ribbon
      const streamGrad = ctx.createLinearGradient(spoutX, spoutY, curEndX, curEndY);
      streamGrad.addColorStop(0, '#fef9c3');
      streamGrad.addColorStop(0.5, '#fbbf24');
      streamGrad.addColorStop(1, '#fffbeb');
      ctx.strokeStyle = streamGrad;
      ctx.lineWidth = 10.5 * scale;
      ctx.beginPath();
      ctx.moveTo(spoutX, spoutY);
      ctx.bezierCurveTo(
        lerp(spoutX, curEndX, 0.45) - 24 + wobble, lerp(spoutY, curEndY, 0.25),
        lerp(spoutX, curEndX, 0.65) + 18 - wobble, lerp(spoutY, curEndY, 0.72),
        curEndX, curEndY
      );
      ctx.stroke();

      // Starlight beads sliding along the teh tarik arc
      for (let b = 0; b < 7; b++) {
        const u = ((tStory * 1.6 + b / 7) % 1) * pourProgress;
        const bx = lerp(spoutX, targetX, u) + Math.sin(u * Math.PI * 2 + tStory * 8) * 6;
        const by = lerp(spoutY, targetY, u);
        drawSparkleStar(ctx, bx, by, 6.5 * scale, tStory * 3 + b, '#ffffff', 0.9 * pourFade);
      }
      ctx.restore();
    }

    // 4. Ornate Golden Kopitiam Teapot hovering at upper-right
    ctx.save();
    ctx.translate(potX, potY);
    ctx.rotate(tiltAngle);
    ctx.scale(scale, scale);

    // Long slender traditional kopitiam pouring spout
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-36, 12);
    ctx.quadraticCurveTo(-72, 16, -86, -18);
    ctx.stroke();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-38, 9);
    ctx.quadraticCurveTo(-70, 12, -84, -18);
    ctx.stroke();

    // Ornate curved handle
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(44, -2, 26, -Math.PI * 0.55, Math.PI * 0.55);
    ctx.stroke();
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(44, -2, 26, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();

    // Gleaming golden brass teapot belly
    const potGrad = ctx.createRadialGradient(-16, -16, 10, 0, 4, 58);
    potGrad.addColorStop(0, '#fffbeb');
    potGrad.addColorStop(0.35, '#fde047');
    potGrad.addColorStop(0.75, '#d97706');
    potGrad.addColorStop(1, '#78350f');
    ctx.fillStyle = potGrad;
    ctx.beginPath();
    ctx.ellipse(0, 6, 48, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Engraved Nanyang decorative filigree wave band
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.52)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-36, 8);
    ctx.quadraticCurveTo(-18, -4, 0, 8);
    ctx.quadraticCurveTo(18, 20, 36, 8);
    ctx.stroke();

    // Domed lid & pearl finial
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.ellipse(0, -28, 30, 13, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(0, -44, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 5. Golden Fireworks Fountain Eruption raining starlight petals & golden tickets!
    if (eruptPct > 0.01) {
      const te = tStory - 2.35;
      // Bright fountain light plume shooting up from cup
      const plumeAlpha = clamp(1 - eruptPct * 0.6, 0, 0.85);
      const plume = ctx.createRadialGradient(cupX, cupY - 40, 12, cupX, cupY - 120, Math.min(w, h) * 0.42);
      plume.addColorStop(0, `rgba(255, 251, 235, ${plumeAlpha})`);
      plume.addColorStop(0.45, `rgba(253, 224, 71, ${plumeAlpha * 0.55})`);
      plume.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = plume;
      ctx.fillRect(0, 0, w, h);

      fountainParticles.forEach(p => {
        const px = cupX + p.vx * te;
        const py = cupY - 26 + p.vy * te + 0.5 * 440 * te * te;
        const alpha = clamp(1 - te / 2.2, 0, 1);
        if (alpha <= 0.02) return;
        if (p.kind === 'ticket') {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(p.rot + p.vrot * te);
          ctx.globalAlpha = alpha;
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          traceRoundRect(ctx, -13, -7, 26, 14, 3);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#92400e';
          ctx.fillRect(-6, -1.5, 12, 3);
          ctx.restore();
        } else if (p.kind === 'petal') {
          drawStylizedLeaf(ctx, px, py, p.size * 1.4, p.rot + p.vrot * te, p.color, '#ffffff', alpha);
        } else {
          drawSparkleStar(ctx, px, py, p.size * 1.5, p.rot + p.vrot * te, p.color, alpha);
        }
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Interactive World-Tree Cinema Director (Pull Ritual + Unobstructed Video OR
  // Hand-Crafted 2D Storybook Canvas)
  // ---------------------------------------------------------------------------
  function startWorldTreeCinema(canvas, variant, opts) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return { stop: () => {}, triggerPull: () => {}, setVideoMode: () => {} };

    let rafId = 0;
    let stopped = false;
    let w = 1280;
    let h = 720;
    const dpr = Math.min(2, global.devicePixelRatio || 1);

    function resize() {
      w = Math.max(320, global.innerWidth || 1280);
      h = Math.max(240, global.innerHeight || 720);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    global.addEventListener('resize', resize);

    // Pre-generate deterministic organic particle arrays (zero GC churn)
    const leaves = Array.from({ length: 34 }, (_, i) => ({
      x0: 0.14 + Math.random() * 0.72,
      y0: 0.08 + Math.random() * 0.18,
      vx: (Math.random() - 0.5) * 95,
      vy: 60 + Math.random() * 110,
      swayAmp: 18 + Math.random() * 28,
      swayFreq: 2.2 + Math.random() * 2.4,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 3.8,
      size: 9 + Math.random() * 11,
      color: i % 3 === 0 ? '#34d399' : (i % 3 === 1 ? '#fde047' : '#86efac'),
    }));

    const celebrationParticles = Array.from({ length: 120 }, (_, i) => {
      const a = (i / 120) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const spd = 120 + Math.random() * 520;
      return {
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 90,
        size: 4 + Math.random() * 7.5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 8,
        kind: i % 5 === 0 ? 'ribbon' : (i % 5 === 1 ? 'slice' : (i % 5 === 2 ? 'petal' : 'star')),
        color: ['#fffbeb', '#fde047', '#fbbf24', '#fb923c', '#34d399', '#f472b6'][i % 6],
      };
    });

    const purpleShards = Array.from({ length: 28 }, (_, i) => {
      const a = (i / 28) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
      const spd = 210 + Math.random() * 480;
      return {
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 110,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 11,
        size: 12 + Math.random() * 22,
      };
    });

    const fountainParticles = Array.from({ length: 95 }, (_, i) => {
      const spread = (Math.random() - 0.5) * 560;
      return {
        vx: spread,
        vy: -(340 + Math.random() * 440),
        size: 4.5 + Math.random() * 6.5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 7,
        kind: i % 6 === 0 ? 'ticket' : (i % 3 === 0 ? 'petal' : 'star'),
        color: ['#fffbeb', '#fde047', '#fbbf24', '#fed7aa', '#6ee7b7'][i % 5],
      };
    });

    const bgFireflies = Array.from({ length: 48 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.8 + Math.random() * 3.2,
      ph: Math.random() * Math.PI * 2,
    }));

    const meteorCluster = Array.from({ length: 10 }, (_, i) => ({
      delay: i * 0.036,
      laneOffset: (i - 4.5) * 44,
      speedMult: 0.92 + (i % 3) * 0.11,
      size: i === 0 ? 18 : (9 + (i % 4) * 2.5),
      isLead: i === 0,
    }));

    const stainedGlassShards = Array.from({ length: 34 }, (_, i) => {
      const ang = (i / 34) * Math.PI * 2 + (Math.random() - 0.5) * 0.18;
      const spd = 240 + Math.random() * 540;
      return {
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 65,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 12,
        size: 16 + Math.random() * 28,
        hue: ['#facc15', '#ef4444', '#c084fc', '#38bdf8', '#f472b6', '#fde047'][i % 6],
      };
    });

    function drawGoldenAstrolabe(ctx2d, cx, cy, baseR, rotRad, colorHex, alphaVal) {
      if (alphaVal <= 0.01) return;
      ctx2d.save();
      ctx2d.translate(cx, cy);
      ctx2d.rotate(rotRad);
      ctx2d.globalAlpha = clamp(alphaVal, 0, 1);
      ctx2d.strokeStyle = colorHex || '#fde047';
      ctx2d.lineWidth = 2.4;
      [1.0, 0.78, 0.52].forEach((m, idx) => {
        ctx2d.beginPath();
        ctx2d.arc(0, 0, baseR * m, 0, Math.PI * 2);
        if (idx === 1) ctx2d.setLineDash([10, 7]);
        else ctx2d.setLineDash([]);
        ctx2d.stroke();
      });
      ctx2d.setLineDash([]);
      // 8-point arcane octagram
      for (let sq = 0; sq < 2; sq++) {
        ctx2d.save();
        ctx2d.rotate((sq * Math.PI) / 4);
        const s = baseR * 0.78 * Math.SQRT1_2;
        ctx2d.strokeRect(-s, -s, s * 2, s * 2);
        ctx2d.restore();
      }
      // 12 radial zodiac ticks
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        ctx2d.beginPath();
        ctx2d.moveTo(Math.cos(a) * baseR * 0.80, Math.sin(a) * baseR * 0.80);
        ctx2d.lineTo(Math.cos(a) * baseR * 0.98, Math.sin(a) * baseR * 0.98);
        ctx2d.stroke();
      }
      ctx2d.restore();
    }

    function drawKokusenBlackFlashBolts(ctx2d, cx, cy, maxR, seedT, alphaVal) {
      if (alphaVal <= 0.01) return;
      ctx2d.save();
      ctx2d.globalAlpha = clamp(alphaVal, 0, 1);
      for (let b = 0; b < 9; b++) {
        const baseA = (b / 9) * Math.PI * 2 + Math.sin(seedT * 19 + b) * 0.22;
        const pts = [[cx, cy]];
        const segs = 6;
        for (let s = 1; s <= segs; s++) {
          const dist = (s / segs) * maxR;
          const jitter = (s < segs ? Math.sin(seedT * 43 + b * 7 + s * 3.1) * 34 : 0);
          const px = cx + Math.cos(baseA) * dist - Math.sin(baseA) * jitter;
          const py = cy + Math.sin(baseA) * dist + Math.cos(baseA) * jitter;
          pts.push([px, py]);
        }
        // Outer crimson-magenta aura bolt
        ctx2d.strokeStyle = '#ef4444';
        ctx2d.lineWidth = b % 2 === 0 ? 11 : 7;
        ctx2d.lineCap = 'round';
        ctx2d.lineJoin = 'miter';
        ctx2d.beginPath();
        pts.forEach(([px, py], idx) => (idx === 0 ? ctx2d.moveTo(px, py) : ctx2d.lineTo(px, py)));
        ctx2d.stroke();

        // Inner pitch-black Kokusen core bolt
        ctx2d.strokeStyle = '#09090b';
        ctx2d.lineWidth = b % 2 === 0 ? 5 : 3.2;
        ctx2d.beginPath();
        pts.forEach(([px, py], idx) => (idx === 0 ? ctx2d.moveTo(px, py) : ctx2d.lineTo(px, py)));
        ctx2d.stroke();
      }
      ctx2d.restore();
    }

    function drawShibuyaNightSkyline(ctx2d, cw, ch, scrollT, alphaVal) {
      if (alphaVal <= 0.01) return;
      ctx2d.save();
      ctx2d.globalAlpha = clamp(alphaVal, 0, 1);

      // Left angled high-rise office tower (matching frame_033.jpg perspective)
      ctx2d.fillStyle = '#0a0b14';
      ctx2d.beginPath();
      ctx2d.moveTo(0, ch * 0.22);
      ctx2d.lineTo(cw * 0.34, ch * 0.56);
      ctx2d.lineTo(cw * 0.31, ch);
      ctx2d.lineTo(0, ch);
      ctx2d.closePath();
      ctx2d.fill();
      ctx2d.strokeStyle = 'rgba(139, 92, 246, 0.28)';
      ctx2d.lineWidth = 1.5;
      ctx2d.stroke();

      // Lit perspective windows on left tower
      for (let row = 0; row < 7; row++) {
        for (let col = 0; col < 5; col++) {
          const u = (col + 0.35) / 5.4;
          const v = (row + 0.35) / 7.5;
          const wx = u * cw * 0.30;
          const wy = ch * (0.28 + v * 0.66 + u * 0.24);
          if (wy > ch - 12) continue;
          const lit = ((row * 7 + col * 3 + Math.floor(scrollT * 2)) % 5) !== 0;
          ctx2d.fillStyle = lit ? 'rgba(216, 180, 254, 0.52)' : 'rgba(30, 41, 59, 0.45)';
          ctx2d.save();
          ctx2d.translate(wx, wy);
          ctx2d.transform(1, 0.52, 0, 1, 0, 0);
          ctx2d.fillRect(0, 0, cw * 0.034, ch * 0.024);
          ctx2d.restore();
        }
      }

      // Center-distance pyramid skyscraper with red aircraft warning beacon (frame_033.jpg!)
      ctx2d.fillStyle = '#0d1021';
      ctx2d.beginPath();
      ctx2d.moveTo(cw * 0.36, ch);
      ctx2d.lineTo(cw * 0.415, ch * 0.64);
      ctx2d.lineTo(cw * 0.52, ch * 0.72);
      ctx2d.lineTo(cw * 0.52, ch);
      ctx2d.closePath();
      ctx2d.fill();
      const beaconGlow = ctx2d.createRadialGradient(cw * 0.415, ch * 0.64, 1, cw * 0.415, ch * 0.64, 18);
      beaconGlow.addColorStop(0, '#ef4444');
      beaconGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx2d.fillStyle = beaconGlow;
      ctx2d.beginPath();
      ctx2d.arc(cw * 0.415, ch * 0.64, 18, 0, Math.PI * 2);
      ctx2d.fill();

      // Right dark modern glass tower (frame_033.jpg right building)
      ctx2d.fillStyle = '#090d18';
      ctx2d.beginPath();
      ctx2d.moveTo(cw * 0.51, ch * 0.42);
      ctx2d.lineTo(cw, ch * 0.36);
      ctx2d.lineTo(cw, ch);
      ctx2d.lineTo(cw * 0.50, ch);
      ctx2d.closePath();
      ctx2d.fill();
      ctx2d.strokeStyle = 'rgba(56, 189, 248, 0.24)';
      ctx2d.stroke();

      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 6; c++) {
          const rx = cw * (0.55 + c * 0.072);
          const ry = ch * (0.47 + r * 0.10 - c * 0.008);
          ctx2d.fillStyle = r >= 3 ? 'rgba(186, 230, 253, 0.34)' : 'rgba(51, 65, 85, 0.38)';
          ctx2d.fillRect(rx, ry, cw * 0.052, ch * 0.062);
        }
      }
      ctx2d.restore();
    }

    function drawPrismaticRainbowOrb(ctx2d, ox, oy, radius, tVal, tierMode) {
      ctx2d.save();
      ctx2d.translate(ox, oy);

      if (tierMode === 'rainbow') {
        // Iconic JJK Phantom Parade 7-Color Prismatic Rainbow-Ringed Supernova Orb (frame_033.jpg!)
        const outerBloom = ctx2d.createRadialGradient(0, 0, radius * 0.1, 0, 0, radius * 2.5);
        outerBloom.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
        outerBloom.addColorStop(0.22, 'rgba(165, 243, 252, 0.85)');
        outerBloom.addColorStop(0.45, 'rgba(232, 121, 249, 0.58)');
        outerBloom.addColorStop(0.72, 'rgba(250, 204, 21, 0.28)');
        outerBloom.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx2d.fillStyle = outerBloom;
        ctx2d.beginPath();
        ctx2d.arc(0, 0, radius * 2.5, 0, Math.PI * 2);
        ctx2d.fill();

        const ringColors = ['#22d3ee', '#a855f7', '#ec4899', '#facc15', '#4ade80', '#38bdf8'];
        ringColors.forEach((col, i) => {
          ctx2d.save();
          ctx2d.rotate((i * Math.PI) / 6 + tVal * (i % 2 === 0 ? 3.2 : -2.7));
          ctx2d.strokeStyle = col;
          ctx2d.lineWidth = 3.2;
          ctx2d.shadowColor = col;
          ctx2d.shadowBlur = 14;
          ctx2d.beginPath();
          ctx2d.ellipse(0, 0, radius * (1.55 + (i % 3) * 0.18), radius * (0.54 + (i % 2) * 0.22), 0, 0, Math.PI * 2);
          ctx2d.stroke();
          ctx2d.restore();
        });

        // Sharp starburst diffraction spikes (frame_033.jpg!)
        for (let sp = 0; sp < 14; sp++) {
          const ang = (sp / 14) * Math.PI * 2 + tVal * 0.8;
          const len = (sp % 2 === 0 ? 2.65 : 1.75) * radius;
          ctx2d.strokeStyle = sp % 3 === 0 ? '#fde047' : (sp % 3 === 1 ? '#f472b6' : '#67e8f9');
          ctx2d.lineWidth = sp % 2 === 0 ? 2.4 : 1.3;
          ctx2d.beginPath();
          ctx2d.moveTo(0, 0);
          ctx2d.lineTo(Math.cos(ang) * len, Math.sin(ang) * len);
          ctx2d.stroke();
        }
      } else {
        // Blazing Golden (SR / pre-fakeout) or Cyan-Blue (R) Cursed Orb (frame_031.jpg!)
        const isGold = tierMode === 'gold';
        const g = ctx2d.createRadialGradient(0, 0, radius * 0.1, 0, 0, radius * 1.8);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.35, isGold ? '#fde047' : '#38bdf8');
        g.addColorStop(0.72, isGold ? 'rgba(234, 179, 8, 0.55)' : 'rgba(37, 99, 235, 0.52)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx2d.fillStyle = g;
        ctx2d.beginPath();
        ctx2d.arc(0, 0, radius * 1.8, 0, Math.PI * 2);
        ctx2d.fill();
      }

      // White-hot core
      ctx2d.fillStyle = '#ffffff';
      ctx2d.beginPath();
      ctx2d.arc(0, 0, radius * 0.42, 0, Math.PI * 2);
      ctx2d.fill();
      ctx2d.restore();
    }

    // State machine: 'WAITING_PULL' -> 'TREE_SHAKE' -> ('VIDEO_CLEAN' | 'CANVAS_STORY') -> 'FINISHER'
    let phase = 'WAITING_PULL';
    let pullStretch = 0;
    let userDragging = false;
    let snapTimeMs = 0;
    let videoModeStartMs = 0;
    let finisherStartMs = 0;
    let completed = false;
    let calledCheckVideo = false;
    let calledStoryAudio = false;
    let calledComicBanner = false;
    let calledCallout = false;

    const startTimeMs = performance.now();
    const meta = VARIANT_META[variant] || VARIANT_META.r;
    const TREE_INTRO_MS = 1180; // Phantom Parade Night Shibuya + Black-Flash (`黒閃`) + Prismatic Rainbow Orb Fake-Out!
    const isSsr = SSR_VARIANTS.includes(variant);
    const isGoldTell = variant === 'capybara' || variant === 'tehtaric';
    const sapColor = isGoldTell ? '#fde047' : (variant === 'sr' || variant === 'corgi_crit' ? '#d8b4fe' : '#5eead4');
    const fruitColor = isGoldTell ? '#f59e0b' : (variant === 'sr' || variant === 'corgi_crit' ? '#a855f7' : '#14b8a6');
    const fruitCore = isGoldTell ? '#fef08a' : (variant === 'sr' || variant === 'corgi_crit' ? '#f5d0fe' : '#ccfbf1');

    function triggerPull() {
      if (phase !== 'WAITING_PULL') return;
      phase = 'TREE_SHAKE';
      snapTimeMs = performance.now();
      pullStretch = 0;
      if (typeof opts.onPullSnapped === 'function') {
        opts.onPullSnapped(isGoldTell);
      }
    }

    function setPullStretch(val) {
      if (phase !== 'WAITING_PULL') return;
      userDragging = true;
      pullStretch = clamp(val, 0, 1);
    }

    function releaseDrag(shouldSnap) {
      userDragging = false;
      if (shouldSnap) {
        triggerPull();
      } else {
        pullStretch = 0;
      }
    }

    function startVideoFinisher() {
      if (phase === 'FINISHER') return;
      phase = 'FINISHER';
      finisherStartMs = performance.now();
    }

    function frame(now) {
      if (stopped) return;
      const elapsedAll = now - startTimeMs;
      const tSec = elapsedAll / 1000;

      // Snappy auto-trigger at 0.28s..0.42s so 1.15s hits peak Black-Flash + Prismatic Rainbow Orb!
      if (phase === 'WAITING_PULL' && !userDragging && elapsedAll >= 280) {
        pullStretch = clamp((elapsedAll - 280) / 140, 0, 1);
        if (elapsedAll >= 420) {
          triggerPull();
        }
      }

      // Transition from TREE_SHAKE into either UNOBSTRUCTED MP4 VIDEO or HAND-CRAFTED STORYBOOK CANVAS
      if (phase === 'TREE_SHAKE') {
        const dtSnap = now - snapTimeMs;
        if (dtSnap >= TREE_INTRO_MS && !calledCheckVideo) {
          calledCheckVideo = true;
          const enteredVideo = typeof opts.tryEnterUnobstructedVideo === 'function'
            ? Boolean(opts.tryEnterUnobstructedVideo())
            : false;
          if (enteredVideo) {
            phase = 'VIDEO_CLEAN';
            videoModeStartMs = now;
          } else {
            phase = 'CANVAS_STORY';
            if (!calledStoryAudio && typeof opts.onEnterCanvasStory === 'function') {
              calledStoryAudio = true;
              opts.onEnterCanvasStory();
            }
          }
        }
      }

      ctx.clearRect(0, 0, w, h);

      // -----------------------------------------------------------------------
      // MODE 1: UNOBSTRUCTED FULL-BLEED ANIME VIDEO
      // NEVER draw geometric circles or clutter over the video!
      // Only brief golden crossfade on cut-in (~240ms), then 100% transparent!
      // -----------------------------------------------------------------------
      if (phase === 'VIDEO_CLEAN') {
        const dtVid = now - videoModeStartMs;
        if (dtVid < 260) {
          const flash = clamp(1 - dtVid / 260, 0, 1);
          ctx.fillStyle = `rgba(255, 250, 232, ${flash * 0.85})`;
          ctx.fillRect(0, 0, w, h);
        }
        rafId = requestAnimationFrame(frame);
        return;
      }

      // -----------------------------------------------------------------------
      // MODE 2: CLEAN EXPLOSIVE GOLDEN PETAL & SPARK FINISHER RIGHT AT VIDEO END
      // -----------------------------------------------------------------------
      if (phase === 'FINISHER') {
        const tf = (now - finisherStartMs) / 1000;
        const cx = w * 0.5;
        const cy = h * 0.5;
        celebrationParticles.forEach(p => {
          const px = cx + p.vx * tf * 1.15;
          const py = cy + p.vy * tf * 1.15 + 0.5 * 300 * tf * tf;
          const a = clamp(1 - tf / 0.55, 0, 1);
          if (p.kind === 'petal') {
            drawStylizedLeaf(ctx, px, py, p.size * 1.4, p.rot + p.vrot * tf, p.color, '#ffffff', a);
          } else {
            drawSparkleStar(ctx, px, py, p.size * 1.5, p.rot + p.vrot * tf, p.color, a);
          }
        });
        const fadeWhite = clamp((tf - 0.16) / 0.34, 0, 1);
        if (fadeWhite > 0) {
          ctx.fillStyle = `rgba(255, 251, 235, ${fadeWhite * 0.88})`;
          ctx.fillRect(0, 0, w, h);
        }
        rafId = requestAnimationFrame(frame);
        return;
      }

      // -----------------------------------------------------------------------
      // -----------------------------------------------------------------------
      // MODE 3: AAA BIG-STUDIO ASTRAL DIMENSIONAL RIFT SEAL PULL +
      // 60FPS COSMIC METEOR CLUSTER & STAINED-GLASS GATE SHATTER +
      // CRIMSON-BLACK FLASH (`黒閃`) / RAINBOW-GOLD SUPERNOVA FAKE-OUT!
      // -----------------------------------------------------------------------
      if (phase === 'WAITING_PULL' || phase === 'TREE_SHAKE') {
        const dtSnap = phase === 'TREE_SHAKE' ? (now - snapTimeMs) / 1000 : 0;
        const chargeIntensity = phase === 'WAITING_PULL' ? clamp(pullStretch, 0, 1) : 1;
        const shakePx = phase === 'WAITING_PULL'
          ? chargeIntensity * 5.5
          : (dtSnap >= 0.44 ? Math.exp(-(dtSnap - 0.44) * 3.5) * (isSsr ? 18 : 10) : 4);
        const camX = (Math.random() - 0.5) * shakePx * 2;
        const camY = (Math.random() - 0.5) * shakePx * 2;

        // Deep cosmic astral sanctuary sky
        const astralBg = ctx.createLinearGradient(0, 0, 0, h);
        astralBg.addColorStop(0, '#050312');
        astralBg.addColorStop(0.46, '#13092d');
        astralBg.addColorStop(0.84, '#241046');
        astralBg.addColorStop(1, '#3b124d');
        ctx.fillStyle = astralBg;
        ctx.fillRect(0, 0, w, h);

        ctx.save();
        ctx.translate(camX, camY);

        // Act 1 & Act 2 Bespoke Illustrated Keyframes (`anim_starlight_gate.webp` -> `anim_ssr_supernova.webp`) with Ken-Burns Motion!
        const gateImg = getGachaArtImage(GACHA_CUTSCENE_ASSETS.gate);
        const novaImg = getGachaArtImage(GACHA_CUTSCENE_ASSETS.supernova);
        const activeCutImg = (phase === 'TREE_SHAKE' && dtSnap >= 0.36 && novaImg) ? novaImg : gateImg;
        if (activeCutImg) {
          ctx.save();
          const zoom = phase === 'WAITING_PULL'
            ? (1.03 + chargeIntensity * 0.06 + Math.sin(tSec * 1.5) * 0.015)
            : (1.06 + Math.min(0.18, dtSnap * 0.14));
          const scaleCov = Math.max(w / activeCutImg.naturalWidth, h / activeCutImg.naturalHeight) * zoom;
          const dw = activeCutImg.naturalWidth * scaleCov;
          const dh = activeCutImg.naturalHeight * scaleCov;
          ctx.globalAlpha = 0.86;
          ctx.drawImage(activeCutImg, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);
          ctx.restore();
        }

        // Cosmic starfield
        bgFireflies.forEach((f, idx) => {
          const fx = f.x * w + Math.sin(tSec * 0.9 + f.ph) * 8;
          const fy = f.y * h + Math.cos(tSec * 0.7 + f.ph) * 6;
          const fa = 0.30 + 0.65 * (0.5 + 0.5 * Math.sin(tSec * 3.4 + f.ph));
          drawSparkleStar(ctx, fx, fy, f.r * 1.4, tSec + f.ph, idx % 3 === 0 ? '#fde047' : '#e9d5ff', fa);
        });

        const cx = w * 0.5;
        const cy = h * 0.45;
        const gateR = Math.min(w, h) * 0.25;

        // Rising Screen-Edge Chromatic Energy (Crimson / Violet / Gold flames along borders!)
        const edgePower = clamp(0.18 + chargeIntensity * 0.55 + (phase === 'TREE_SHAKE' ? 0.35 : 0), 0, 1);
        const leftEdge = ctx.createLinearGradient(0, 0, w * 0.16, 0);
        leftEdge.addColorStop(0, `rgba(239, 68, 68, ${edgePower * 0.62})`);
        leftEdge.addColorStop(0.5, `rgba(168, 85, 247, ${edgePower * 0.34})`);
        leftEdge.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = leftEdge;
        ctx.fillRect(0, 0, w * 0.16, h);

        const rightEdge = ctx.createLinearGradient(w, 0, w * 0.84, 0);
        rightEdge.addColorStop(0, `rgba(250, 204, 21, ${edgePower * 0.62})`);
        rightEdge.addColorStop(0.5, `rgba(192, 132, 252, ${edgePower * 0.34})`);
        rightEdge.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = rightEdge;
        ctx.fillRect(w * 0.84, 0, w * 0.16, h);

        // Rotating Golden Astrolabe & Stained-Glass Astral Gate before shatter (dtSnap < 0.48s)
        if (phase === 'WAITING_PULL' || dtSnap < 0.48) {
          drawGoldenAstrolabe(
            ctx,
            cx,
            cy,
            gateR * (1.06 + chargeIntensity * 0.14),
            tSec * (0.55 + chargeIntensity * 1.8),
            chargeIntensity > 0.5 ? '#fde047' : '#c084fc',
            0.78
          );
          drawGoldenAstrolabe(
            ctx,
            cx,
            cy,
            gateR * 0.72,
            -tSec * (0.85 + chargeIntensity * 2.2),
            '#38bdf8',
            0.55
          );

          // Stained-glass octagonal astral seal
          ctx.save();
          ctx.translate(cx, cy);
          for (let seg = 0; seg < 8; seg++) {
            const a0 = (seg / 8) * Math.PI * 2 + tSec * 0.25;
            const a1 = ((seg + 1) / 8) * Math.PI * 2 + tSec * 0.25;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, gateR * 0.68, a0, a1);
            ctx.closePath();
            ctx.fillStyle = seg % 2 === 0 ? 'rgba(168, 85, 247, 0.28)' : 'rgba(56, 189, 248, 0.24)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
            ctx.lineWidth = 2;
            ctx.stroke();
          }
          // Dimensional Rift Tear Slash across the seal as player drags!
          const riftW = 14 + chargeIntensity * gateR * 1.35;
          const riftH = 6 + chargeIntensity * 26;
          ctx.rotate(-0.32);
          const riftGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, riftW);
          riftGrad.addColorStop(0, '#ffffff');
          riftGrad.addColorStop(0.45, isSsr ? '#ef4444' : '#c084fc');
          riftGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = riftGrad;
          ctx.beginPath();
          ctx.ellipse(0, 0, riftW, riftH, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Interactive braided astral seal cord below gate
          drawWorldTreeBranchAndRope(ctx, w, h, {
            tSec,
            pullStretch,
            rebound: 0,
            sapProgress: chargeIntensity,
            sapColor: '#fde047',
            fruitScale: 0.45 + chargeIntensity * 0.55,
            fruitColor: isSsr ? '#ef4444' : fruitColor,
            fruitCoreColor: '#ffffff',
            ropeVisible: phase === 'WAITING_PULL',
          });
        }

        // High-Speed 60fps Cosmic Meteor Cluster & Gate Shatter (`TREE_SHAKE`)
        if (phase === 'TREE_SHAKE') {
          // 1) Diagonal Cosmic Meteor Cluster (0.0s -> 0.52s)
          if (dtSnap < 0.56) {
            meteorCluster.forEach((m, idx) => {
              const mt = clamp((dtSnap - m.delay) / 0.42, 0, 1) * m.speedMult;
              if (mt <= 0 || mt > 1.1) return;
              const startX = w * 1.08 + m.laneOffset * 0.8;
              const startY = -h * 0.12 + m.laneOffset * 0.5;
              const mx = lerp(startX, cx + m.laneOffset * 0.18, easeInOutCubic(clamp(mt, 0, 1)));
              const my = lerp(startY, cy + m.laneOffset * 0.12, easeInOutCubic(clamp(mt, 0, 1)));
              const tailColor = m.isLead && isSsr
                ? '#fde047'
                : (idx % 3 === 0 ? '#c084fc' : '#38bdf8');
              ctx.save();
              const tailGrad = ctx.createLinearGradient(mx, my, mx + 165, my - 135);
              tailGrad.addColorStop(0, '#ffffff');
              tailGrad.addColorStop(0.3, tailColor);
              tailGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
              ctx.strokeStyle = tailGrad;
              ctx.lineWidth = m.size * 0.85;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(mx, my);
              ctx.lineTo(mx + 165, my - 135);
              ctx.stroke();
              drawSparkleStar(ctx, mx, my, m.size * 1.45, dtSnap * 9 + idx, '#ffffff', 0.96);
              ctx.restore();
            });
          }

          // 2) Stained-Glass Astral Gate Shatter (0.44s -> 1.18s)
          if (dtSnap >= 0.44) {
            const ts = dtSnap - 0.44;
            stainedGlassShards.forEach(sh => {
              const sx = cx + sh.vx * ts;
              const sy = cy + sh.vy * ts + 0.5 * 340 * ts * ts;
              const sa = clamp(1 - ts / 0.76, 0, 1);
              if (sa <= 0.02) return;
              ctx.save();
              ctx.translate(sx, sy);
              ctx.rotate(sh.rot + sh.vrot * ts);
              ctx.globalAlpha = sa;
              ctx.fillStyle = sh.hue;
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(0, -sh.size * 0.65);
              ctx.lineTo(sh.size * 0.55, sh.size * 0.22);
              ctx.lineTo(-sh.size * 0.45, sh.size * 0.52);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            });
          }

          // 3) JJK Phantom Parade Signature Escalation: Night Shibuya Skyline + Crimson-Black `黒閃` + Ascending Cursed Orb -> 7-Color Prismatic Rainbow Fake-Out!
          drawShibuyaNightSkyline(ctx, w, h, dtSnap, clamp(dtSnap / 0.28, 0, 0.94));

          const orbY = lerp(h * 0.72, h * 0.34, easeOutCubic(clamp(dtSnap / 0.76, 0, 1)));
          const orbBaseR = Math.min(w, h) * 0.085;

          if (dtSnap >= 0.18 && dtSnap < 0.62) {
            const tk = dtSnap - 0.18;
            if (tk < 0.07) {
              ctx.fillStyle = 'rgba(9, 9, 11, 0.88)';
              ctx.fillRect(-40, -40, w + 80, h + 80);
            }
            drawKokusenBlackFlashBolts(
              ctx,
              cx,
              orbY,
              Math.max(w, h) * (isSsr ? 0.76 : 0.45),
              dtSnap,
              clamp(1 - tk / 0.44, 0, 1)
            );
          }

          // Vertical golden/cyan comet trail behind ascending orb (frame_031.jpg)
          ctx.save();
          const trailGrad = ctx.createLinearGradient(cx, orbY, cx, orbY + h * 0.34);
          trailGrad.addColorStop(0, isSsr && dtSnap >= 0.54 ? 'rgba(232, 121, 249, 0.85)' : 'rgba(253, 224, 71, 0.78)');
          trailGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.strokeStyle = trailGrad;
          ctx.lineWidth = orbBaseR * 0.62;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cx, orbY);
          ctx.lineTo(cx, orbY + h * 0.30);
          ctx.stroke();
          ctx.restore();

          // Fake-out transformation: Gold at 0.30..0.54s -> Shatters into 7-Color Prismatic Rainbow Orb at 0.54s+ for SSR! (frame_033.jpg!)
          const orbTier = isSsr
            ? (dtSnap >= 0.52 ? 'rainbow' : 'gold')
            : (variant === 'sr' ? 'gold' : 'blue');
          drawPrismaticRainbowOrb(ctx, cx, orbY, orbBaseR * (orbTier === 'rainbow' ? 1.24 : 1.0), dtSnap, orbTier);

          if (isSsr && dtSnap >= 0.52) {
            const tr = dtSnap - 0.52;
            drawKokusenBlackFlashBolts(ctx, cx, orbY, Math.max(w, h) * 0.62, dtSnap * 1.3, clamp(0.75 - tr * 0.9, 0, 0.75));
            const ringR = easeOutCubic(clamp(tr / 0.56, 0, 1)) * Math.max(w, h) * 0.72;
            ctx.save();
            ctx.strokeStyle = '#67e8f9';
            ctx.lineWidth = Math.max(2.5, 14 * (1 - tr / 0.62));
            ctx.beginPath();
            ctx.arc(cx, orbY, ringR, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Pitch-black Quote Flash + RGB Chromatic Glitch right at transition into SSR Splash (frame_051 & frame_053!)
          if (isSsr && dtSnap >= 0.92 && dtSnap < 1.12) {
            ctx.fillStyle = 'rgba(4, 6, 12, 0.94)';
            ctx.fillRect(-40, -40, w + 80, h + 80);
            // RGB Glitch bars (frame_053.jpg)
            for (let g = 0; g < 18; g++) {
              const gx = ((g * 137 + Math.floor(dtSnap * 900)) % w);
              const gy = ((g * 79 + Math.floor(dtSnap * 650)) % h);
              ctx.fillStyle = g % 3 === 0 ? 'rgba(34, 211, 238, 0.65)' : (g % 3 === 1 ? 'rgba(236, 72, 153, 0.65)' : 'rgba(250, 204, 21, 0.65)');
              ctx.fillRect(gx - 40, gy, 36 + (g % 5) * 24, 3);
            }
            ctx.save();
            ctx.font = `900 ${Math.round(clamp(w * 0.024, 16, 28))}px "Hiragino Mincho ProN", "Songti SC", Georgia, serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.shadowColor = '#c084fc';
            ctx.shadowBlur = 16;
            ctx.fillStyle = '#e0f2fe';
            const quoteStr = getLang() === 'ja'
              ? '「宿命の呪力を解き放て——特級星界召喚！」'
              : (getLang() === 'en' ? '“Unleash the Astral Cursed Spark — 5★ Special Grade!”' : '「破除虚空咒印——特级星界金光降临！」');
            ctx.fillText(quoteStr, cx, h * 0.5);
            ctx.restore();
          } else if (dtSnap >= 1.08) {
            const flash = clamp((dtSnap - 1.08) / 0.10, 0, 1);
            ctx.fillStyle = isSsr
              ? `rgba(255, 255, 255, ${flash * 0.94})`
              : `rgba(216, 180, 254, ${flash * 0.48})`;
            ctx.fillRect(-40, -40, w + 80, h + 80);
          }
        }

        ctx.restore();
        rafId = requestAnimationFrame(frame);
        return;
      }

      // -----------------------------------------------------------------------
      // MODE 4: HAND-CRAFTED 2D STORYBOOK CANVAS STORIES (`CANVAS_STORY`)
      // -----------------------------------------------------------------------
      const tStoryMs = now - snapTimeMs - TREE_INTRO_MS;
      const rawStorySec = Math.max(0.25, (meta.canvasDurationMs - TREE_INTRO_MS) / 1000);
      const storyTimeScale = isSsr ? 1.52 : 1.05;
      const tStory = Math.max(0, (tStoryMs / 1000) * storyTimeScale);
      const storyDurSec = rawStorySec * storyTimeScale;
      const scale = clamp(Math.min(w / 1080, h / 680), 0.58, 1.25);

      if (variant === 'capybara') {
        // 🍊 水豚大仙·金果天降 (Zen Fortune)
        drawWorldTreeBackdrop(ctx, w, h, tSec, 'sunset');

        // Soft drifting sunset clouds in background
        drawFluffyCloud(ctx, w * 0.18 + tStory * 12, h * 0.28, 0.75 * scale, 'rgba(255, 247, 237, 0.42)', null, 0.7);
        drawFluffyCloud(ctx, w * 0.84 - tStory * 10, h * 0.24, 0.85 * scale, 'rgba(255, 247, 237, 0.38)', null, 0.7);

        // Capybara floats down gently from upper sunset sky to center-stage
        const dropEase = easeOutCubic(clamp(tStory / 1.45, 0, 1));
        const bob = Math.sin(tStory * 2.8) * 7;
        const capyY = lerp(-h * 0.18, h * 0.52, dropEase) + bob;

        // Calm unbothered zen nod at 1.62s -> 1.98s!
        let nodAngle = 0;
        if (tStory >= 1.60 && tStory <= 2.02) {
          const nt = (tStory - 1.60) / 0.42;
          nodAngle = Math.sin(nt * Math.PI) * 0.16;
        }
        const sheenProgress = clamp((tStory - 0.95) / 0.65, 0, 1);
        const yuzuGlow = clamp((tStory - 1.45) / 0.55, 0, 1);
        const yuzuLift = clamp((tStory - 1.80) / 0.35, 0, 1);
        const yuzuSplit = clamp((tStory - 2.02) / 0.55, 0, 1);

        // Golden citrus-ribbon explosion when the Golden Yuzu splits!
        if (tStory >= 2.02) {
          if (!calledCallout && typeof opts.onShowCallout === 'function') {
            calledCallout = true;
            opts.onShowCallout(meta);
          }
          const tb = tStory - 2.02;
          const burstX = w * 0.5;
          const burstY = capyY - 105 * scale;

          // Warm golden radiant glow behind burst
          const glowA = clamp(0.85 - tb * 0.35, 0.15, 0.85);
          const gRad = ctx.createRadialGradient(burstX, burstY, 12, burstX, burstY, Math.min(w, h) * 0.62);
          gRad.addColorStop(0, `rgba(255, 251, 235, ${glowA})`);
          gRad.addColorStop(0.45, `rgba(253, 224, 71, ${glowA * 0.55})`);
          gRad.addColorStop(1, 'rgba(245, 158, 11, 0)');
          ctx.fillStyle = gRad;
          ctx.fillRect(0, 0, w, h);

          celebrationParticles.forEach(p => {
            const px = burstX + p.vx * tb;
            const py = burstY + p.vy * tb + 0.5 * 280 * tb * tb;
            const pa = clamp(1 - tb / 1.9, 0, 1);
            if (pa <= 0.02) return;
            if (p.kind === 'slice') {
              // Cute stylized citrus yuzu slice!
              ctx.save();
              ctx.translate(px, py);
              ctx.rotate(p.rot + p.vrot * tb);
              ctx.globalAlpha = pa;
              ctx.fillStyle = '#fbbf24';
              ctx.beginPath();
              ctx.arc(0, 0, p.size * 1.4, 0, Math.PI, false);
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = '#fffbeb';
              ctx.lineWidth = 2;
              ctx.stroke();
              ctx.restore();
            } else if (p.kind === 'ribbon') {
              ctx.save();
              ctx.translate(px, py);
              ctx.rotate(p.rot + p.vrot * tb);
              ctx.globalAlpha = pa;
              ctx.fillStyle = p.color;
              ctx.fillRect(-p.size * 1.6, -2.5, p.size * 3.2, 5);
              ctx.restore();
            } else {
              drawSparkleStar(ctx, px, py, p.size * 1.4, p.rot + p.vrot * tb, p.color, pa);
            }
          });
        }

        drawZenCapybaraHero(ctx, w * 0.5, capyY, scale * 1.08, {
          tSec,
          nodAngle,
          sheenProgress,
          yuzuLift,
          yuzuGlow,
          yuzuSplit,
          grinMode: tStory >= 2.08,
        });

        // Subtle cute floating "✨ 稳了" Zen speech bubble beside capybara after burst
        if (tStory >= 2.25) {
          const bAlpha = easeOutCubic(clamp((tStory - 2.25) / 0.25, 0, 1));
          ctx.save();
          ctx.globalAlpha = bAlpha;
          const bx = w * 0.5 + 128 * scale;
          const by = capyY - 62 * scale;
          ctx.fillStyle = '#fffbeb';
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          traceRoundRect(ctx, bx - 42, by - 20, 84, 38, 16);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#92400e';
          ctx.font = `900 ${Math.round(16 * scale)}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('✨ 稳了', bx, by - 1);
          ctx.restore();
        }
      } else if (variant === 'corgi_crit') {
        // 🐶 小绿暴击·紫变金逆转！(Hilarious Fake-Out Twist!)
        const isFreeze = tStory >= 0.80 && tStory < 1.10;
        const isCharge = tStory >= 1.10 && tStory < 1.62;
        const isImpact = tStory >= 1.62;
        const shakeAmt = isImpact && tStory < 2.05 ? (1 - (tStory - 1.62) / 0.43) * 14 : 0;
        const shakeOffset = {
          x: (Math.random() - 0.5) * shakeAmt * 2,
          y: (Math.random() - 0.5) * shakeAmt * 2,
        };

        drawWorldTreeBackdrop(ctx, w, h, tSec, isImpact ? 'goldburst' : 'lavender', shakeOffset);

        ctx.save();
        ctx.translate(shakeOffset.x, shakeOffset.y);

        // Bold Japanese Manga Speed-Lines during Corgi Dive & Impact!
        if (isCharge || (isImpact && tStory < 2.65)) {
          const lineAlpha = isCharge ? 0.35 : clamp(0.45 * (1 - (tStory - 1.62) / 1.05), 0, 0.45);
          ctx.save();
          ctx.translate(w * 0.5, h * 0.55);
          ctx.strokeStyle = `rgba(254, 240, 138, ${lineAlpha})`;
          for (let i = 0; i < 42; i++) {
            const a = (i / 42) * Math.PI * 2 + (isCharge ? tStory * 0.5 : 0);
            const rIn = Math.min(w, h) * (0.20 + (i % 3) * 0.06);
            const rOut = Math.max(w, h) * 0.82;
            ctx.lineWidth = i % 3 === 0 ? 4.5 : 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
            ctx.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
            ctx.stroke();
          }
          ctx.restore();
        }

        const cushionX = w * 0.52;
        const cushionY = h * 0.65;

        // Cozy illustrated emerald mossy cushion at center-bottom
        ctx.save();
        const mossGrad = ctx.createRadialGradient(cushionX - 24, cushionY - 10, 12, cushionX, cushionY + 12, 130 * scale);
        mossGrad.addColorStop(0, '#4ade80');
        mossGrad.addColorStop(0.65, '#16a34a');
        mossGrad.addColorStop(1, '#14532d');
        ctx.fillStyle = mossGrad;
        ctx.beginPath();
        ctx.ellipse(cushionX, cushionY + 26 * scale, 128 * scale, 34 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // ACT I & II & III: The Deceptive 4★ Purple Fruit landing softly on the mossy cushion
        if (!isImpact) {
          const dropT = clamp(tStory / 0.55, 0, 1);
          const fruitY = lerp(h * 0.20, cushionY - 12 * scale, easeOutCubic(dropT));
          const bounceSquash = dropT >= 0.88 && tStory < 0.80 ? Math.sin(((tStory - 0.48) / 0.30) * Math.PI) * 0.12 : 0;

          ctx.save();
          ctx.translate(cushionX, fruitY);
          ctx.scale(scale * (1 + bounceSquash), scale * (1 - bounceSquash));
          const pg = ctx.createRadialGradient(-14, -14, 6, 0, 0, 44);
          pg.addColorStop(0, '#faf5ff');
          pg.addColorStop(0.42, '#c084fc');
          pg.addColorStop(1, '#6b21a8');
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(0, 0, 42, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#e9d5ff';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          drawStylizedLeaf(ctx, -10, -44, 13, -0.7, '#34d399', '#d1fae5', 0.95);
          drawStylizedLeaf(ctx, 12, -44, 13, 0.7, '#10b981', '#d1fae5', 0.95);
          ctx.restore();

          // Understated 4★ label during fake-out
          if (tStory >= 0.35 && tStory < 0.80) {
            ctx.save();
            ctx.fillStyle = 'rgba(233, 213, 255, 0.92)';
            ctx.font = `800 ${Math.round(18 * scale)}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText('🪻 4★ 紫兰星果…？', cushionX, cushionY - 82 * scale);
            ctx.restore();
          }

          // ACT II: Comic Record-Scratch Freeze Frame with bold "！？" pop!
          if (isFreeze) {
            ctx.save();
            ctx.fillStyle = '#fde047';
            ctx.strokeStyle = '#18181b';
            ctx.lineWidth = 6;
            ctx.font = `900 ${Math.round(58 * scale)}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
            ctx.textAlign = 'center';
            ctx.strokeText('！？', cushionX, cushionY - 94 * scale);
            ctx.fillText('！？', cushionX, cushionY - 94 * scale);
            ctx.restore();
          }
        }

        // ACT III: Corgi 小绿 streaks in from the left and HEADBUTTS the purple fruit!
        if (isCharge) {
          const ct = easeInOutCubic((tStory - 1.10) / 0.52);
          const corgiX = lerp(-w * 0.14, cushionX - 58 * scale, ct);
          const corgiY = lerp(h * 0.34, cushionY - 18 * scale, ct) - Math.sin(ct * Math.PI) * 58 * scale;
          drawLobbyCorgiHero(ctx, corgiX, corgiY, scale * 1.12, 'dive', tSec);
        }

        // ACT IV: IMPACT! Purple shell shatters into BLINDING GOLDEN FIREWORKS & 小绿 celebrates!
        if (isImpact) {
          const ti = tStory - 1.62;
          if (!calledComicBanner && typeof opts.onShowComicBanner === 'function') {
            calledComicBanner = true;
            opts.onShowComicBanner('🐶 小绿护主暴击 · 紫变金！！');
          }
          if (ti >= 0.45 && !calledCallout && typeof opts.onShowCallout === 'function') {
            calledCallout = true;
            opts.onShowCallout(meta);
          }

          // Dramatic 90ms gold-and-ink impact flash frame!
          if (ti < 0.11) {
            ctx.fillStyle = `rgba(255, 251, 235, ${clamp(1 - ti / 0.11, 0, 1) * 0.92})`;
            ctx.fillRect(-30, -30, w + 60, h + 60);
          }

          // Tumbling shattered purple fruit shell shards flying outward!
          purpleShards.forEach(sh => {
            const sx = cushionX + sh.vx * ti;
            const sy = cushionY - 12 * scale + sh.vy * ti + 0.5 * 520 * ti * ti;
            const sa = clamp(1 - ti / 1.15, 0, 1);
            if (sa <= 0.02) return;
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(sh.rot + sh.vrot * ti);
            ctx.globalAlpha = sa;
            ctx.fillStyle = '#9333ea';
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, -sh.size * 0.6);
            ctx.lineTo(sh.size * 0.55, sh.size * 0.2);
            ctx.lineTo(-sh.size * 0.45, sh.size * 0.5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          });

          // Radiant Golden Wish Core revealed!
          const coreGlow = ctx.createRadialGradient(cushionX, cushionY - 26 * scale, 10, cushionX, cushionY - 26 * scale, 145 * scale);
          coreGlow.addColorStop(0, '#ffffff');
          coreGlow.addColorStop(0.32, '#fde047');
          coreGlow.addColorStop(0.68, 'rgba(245, 158, 11, 0.45)');
          coreGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
          ctx.fillStyle = coreGlow;
          ctx.beginPath();
          ctx.arc(cushionX, cushionY - 26 * scale, 145 * scale, 0, Math.PI * 2);
          ctx.fill();

          // Blinding golden fireworks & star confetti erupting across the sky!
          celebrationParticles.forEach(p => {
            const px = cushionX + p.vx * ti * 1.15;
            const py = cushionY - 24 * scale + p.vy * ti * 1.15 + 0.5 * 320 * ti * ti;
            const pa = clamp(1 - ti / 2.2, 0, 1);
            if (pa <= 0.02) return;
            if (p.kind === 'ribbon') {
              ctx.save();
              ctx.translate(px, py);
              ctx.rotate(p.rot + p.vrot * ti);
              ctx.globalAlpha = pa;
              ctx.fillStyle = p.color;
              ctx.fillRect(-p.size * 1.6, -2.8, p.size * 3.2, 5.6);
              ctx.restore();
            } else {
              drawSparkleStar(ctx, px, py, p.size * 1.5, p.rot + p.vrot * ti, p.color, pa);
            }
          });

          // Triumphant Corgi 小绿 lands proudly beside the golden core wagging its tail!
          const landX = lerp(cushionX - 64 * scale, cushionX - 96 * scale, easeOutCubic(clamp(ti / 0.45, 0, 1)));
          drawLobbyCorgiHero(ctx, landX, cushionY - 10 * scale, scale * 1.08, 'happy', tSec);
        }

        ctx.restore();
      } else if (variant === 'tehtaric') {
        // ☕ 南洋拉茶·金杯倾泻 (Workplace Chill Epic)
        drawWorldTreeBackdrop(ctx, w, h, tSec, 'nanyang');

        // Twinkling tropical night stars
        bgFireflies.forEach(f => {
          const fa = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(tSec * 2.4 + f.ph));
          drawSparkleStar(ctx, f.x * w, f.y * h * 0.58, f.r * 1.5, f.ph, '#fef9c3', fa);
        });

        drawTehTaricScene(ctx, w, h, tStory, scale * 1.04, fountainParticles);

        if (tStory >= 2.35 && !calledCallout && typeof opts.onShowCallout === 'function') {
          calledCallout = true;
          opts.onShowCallout(meta);
        }
      } else if (variant === 'sr') {
        // 🪻 4★ 紫兰星果·芬芳绽放
        drawWorldTreeBackdrop(ctx, w, h, tSec, 'lavender');

        const dropT = clamp(tStory / 0.68, 0, 1);
        const bloomT = clamp((tStory - 0.72) / 0.68, 0, 1);
        const fx = w * 0.5;
        const fy = lerp(h * 0.24, h * 0.52, easeOutCubic(dropT));

        // Swirling lavender petals orbiting the orchid fruit
        for (let i = 0; i < 14; i++) {
          const ang = tStory * 2.8 + (i / 14) * Math.PI * 2;
          const dist = lerp(96, 190, easeOutCubic(bloomT)) * scale;
          const px = fx + Math.cos(ang) * dist;
          const py = fy + Math.sin(ang) * dist * 0.68;
          drawStylizedLeaf(ctx, px, py, 13 * scale, ang + Math.PI * 0.5, i % 2 === 0 ? '#e879f9' : '#c084fc', '#faf5ff', 0.9);
        }

        // Blooming 6-petal purple star-flower!
        ctx.save();
        ctx.translate(fx, fy);
        ctx.scale(scale, scale);
        if (bloomT > 0.02) {
          const bScale = easeOutBack(bloomT);
          for (let p = 0; p < 6; p++) {
            const pa = (p / 6) * Math.PI * 2 + tStory * 0.45;
            ctx.save();
            ctx.rotate(pa);
            const pg = ctx.createLinearGradient(0, 0, 0, -92 * bScale);
            pg.addColorStop(0, '#faf5ff');
            pg.addColorStop(0.45, '#d8b4fe');
            pg.addColorStop(1, '#9333ea');
            ctx.fillStyle = pg;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(28 * bScale, -46 * bScale, 0, -96 * bScale);
            ctx.quadraticCurveTo(-28 * bScale, -46 * bScale, 0, 0);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
          if (!calledCallout && typeof opts.onShowCallout === 'function') {
            calledCallout = true;
            opts.onShowCallout(meta);
          }
        } else {
          // Plump orchid star-fruit pulsing before bloom
          const pg = ctx.createRadialGradient(-12, -12, 6, 0, 0, 42);
          pg.addColorStop(0, '#ffffff');
          pg.addColorStop(0.42, '#d8b4fe');
          pg.addColorStop(1, '#7e22ce');
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(0, 0, 40 * (1 + Math.sin(tStory * 12) * 0.05), 0, Math.PI * 2);
          ctx.fill();
        }
        drawSparkleStar(ctx, 0, 0, 34 * (0.6 + bloomT * 0.6), tStory * 2, '#ffffff', 0.92);
        ctx.restore();
      } else {
        // 🌿 3★ 青叶流露·清爽相逢 (Crisp, snappy, bounces once and pops cleanly!)
        drawWorldTreeBackdrop(ctx, w, h, tSec, 'canopy');
        const cx = w * 0.5;
        const groundY = h * 0.62;
        const dropT = clamp(tStory / 0.34, 0, 1);
        const popT = clamp((tStory - 0.36) / 0.34, 0, 1);

        // Soft emerald moss pad
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.ellipse(cx, groundY + 26 * scale, 88 * scale, 22 * scale, 0, 0, Math.PI * 2);
        ctx.fill();

        if (popT < 0.05) {
          const bounceY = dropT < 0.68
            ? lerp(h * 0.24, groundY, easeInOutCubic(dropT / 0.68))
            : groundY - Math.sin(((dropT - 0.68) / 0.32) * Math.PI) * 38 * scale;
          ctx.save();
          ctx.translate(cx, bounceY);
          ctx.scale(scale, scale);
          const dg = ctx.createRadialGradient(-10, -10, 4, 0, 0, 34);
          dg.addColorStop(0, '#ffffff');
          dg.addColorStop(0.45, '#5eead4');
          dg.addColorStop(1, '#0d9488');
          ctx.fillStyle = dg;
          ctx.beginPath();
          ctx.moveTo(0, -38);
          ctx.quadraticCurveTo(34, -4, 30, 14);
          ctx.quadraticCurveTo(24, 34, 0, 34);
          ctx.quadraticCurveTo(-24, 34, -30, 14);
          ctx.quadraticCurveTo(-34, -4, 0, -38);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else {
          // Crisp mint-blue dewdrop mist pop!
          for (let i = 0; i < 22; i++) {
            const a = (i / 22) * Math.PI * 2;
            const d = easeOutCubic(popT) * (120 + (i % 3) * 45) * scale;
            const px = cx + Math.cos(a) * d;
            const py = groundY - 12 * scale + Math.sin(a) * d;
            const pa = clamp(1 - popT * 1.15, 0, 1);
            if (i % 3 === 0) {
              drawStylizedLeaf(ctx, px, py, 10 * scale, a, '#34d399', '#ecfdf5', pa);
            } else {
              drawSparkleStar(ctx, px, py, 9 * scale, a, i % 2 === 0 ? '#67e8f9' : '#ccfbf1', pa);
            }
          }
        }
      }

      // AAA 5★ SSR Climax Overlay: Diagonal Anime Speedlines + Rotating Golden Astrolabe + Splash Reveal Banner!
      const remainSec = storyDurSec - tStory;
      if (isSsr) {
        // Diagonal anime speedlines across screen edges
        ctx.save();
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.22)';
        for (let sl = 0; sl < 26; sl++) {
          const off = ((sl * 83 + tStory * 540) % (w + h)) - h * 0.5;
          ctx.lineWidth = sl % 3 === 0 ? 3.2 : 1.4;
          ctx.beginPath();
          ctx.moveTo(off, 0);
          ctx.lineTo(off - h * 0.65, h);
          ctx.stroke();
        }
        ctx.restore();

        drawGoldenAstrolabe(ctx, w * 0.5, h * 0.48, Math.min(w, h) * 0.38, tStory * 0.65, '#fde047', 0.36);

        // Final JJK Phantom Parade SSR 35mm Film-Strip & Holographic Bottom-Left `NEW + SSR` Splash Reveal (frame_039 & frame_059!)
        if (remainSec <= 1.15 && opts.featuredSsrItem) {
          const spT = easeOutBack(clamp((1.15 - remainSec) / 0.36, 0, 1));
          const spItem = opts.featuredSsrItem;
          // Top & bottom 35mm cinema film-sprocket bars (frame_039.jpg!)
          ctx.save();
          ctx.fillStyle = 'rgba(7, 9, 17, 0.88)';
          const barH = Math.max(30, h * 0.055);
          ctx.fillRect(0, 0, w, barH);
          ctx.fillRect(0, h - barH, w, barH);
          ctx.fillStyle = 'rgba(165, 243, 252, 0.42)';
          for (let sx = 18; sx < w; sx += 34) {
            ctx.fillRect(sx, 8, 16, barH - 16);
            ctx.fillRect(sx, h - barH + 8, 16, barH - 16);
          }
          // Bottom-left holographic `NEW` + `SSR` + Item Splash Typography (frame_059.jpg!)
          ctx.translate(w * 0.06, h * 0.82);
          ctx.scale(spT, spT);
          // Crimson-gold `NEW` pill
          ctx.fillStyle = '#991b1b';
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2;
          ctx.beginPath();
          traceRoundRect(ctx, 0, -68, 64, 24, 12);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 12px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('NEW', 32, -52);

          // Prismatic `SSR` serif emblem
          const ssrGrad = ctx.createLinearGradient(0, -40, 110, 10);
          ssrGrad.addColorStop(0, '#67e8f9');
          ssrGrad.addColorStop(0.5, '#e879f9');
          ssrGrad.addColorStop(1, '#fde047');
          ctx.fillStyle = ssrGrad;
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 18;
          ctx.textAlign = 'left';
          ctx.font = 'italic 900 44px Georgia, "Times New Roman", serif';
          ctx.fillText('SSR', 0, 2);

          ctx.shadowColor = '#a855f7';
          ctx.shadowBlur = 14;
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 26px "Hiragino Mincho ProN", "PingFang SC", sans-serif';
          ctx.fillText(`${spItem.icon || '👑'} ${spItem.dispName || spItem.name}`, 108, -2);
          ctx.restore();
        }
      }

      // Smooth warm transition bloom in the last 0.35s of canvas story
      if (remainSec <= 0.35) {
        const fade = clamp(1 - remainSec / 0.35, 0, 1);
        ctx.fillStyle = isSsr
          ? `rgba(255, 251, 235, ${fade * 0.88})`
          : `rgba(15, 23, 42, ${fade * 0.72})`;
        ctx.fillRect(0, 0, w, h);
      }

      if (tStory >= storyDurSec && !completed) {
        completed = true;
        if (typeof opts.onComplete === 'function') opts.onComplete();
        return;
      }

      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);

    return {
      triggerPull,
      setPullStretch,
      releaseDrag,
      startVideoFinisher,
      getPhase: () => phase,
      stop: () => {
        stopped = true;
        if (rafId) cancelAnimationFrame(rafId);
        global.removeEventListener('resize', resize);
      },
    };
  }

  // ---------------------------------------------------------------------------
  // Stylesheet Injection (JJK Phantom Parade AAA Cursed-Astral Banner & Reveal UI)
  // ---------------------------------------------------------------------------
  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
/* === JJK Phantom Parade Gacha Banner Arena (#oasis-gacha-hall-overlay) === */
#${HALL_OVERLAY_ID} {
  position: fixed;
  inset: 0;
  z-index: 9920;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(circle at 46% 48%, rgba(13, 18, 34, 0.93) 0%, rgba(5, 7, 14, 0.98) 100%);
  padding: 12px 16px;
  font-family: "Hiragino Sans", "PingFang SC", "Microsoft YaHei", -apple-system, BlinkMacSystemFont, sans-serif;
  animation: ogcFadeIn 0.18s ease-out;
}
.ogc-pp-shell {
  position: relative;
  width: min(1240px, 97vw);
  height: min(760px, 93vh);
  min-height: 540px;
  border-radius: 12px;
  overflow: hidden;
  background: #070912;
  border: 1.5px solid rgba(100, 116, 139, 0.55);
  box-shadow: 0 28px 72px rgba(0, 0, 0, 0.88), inset 0 0 68px rgba(56, 189, 248, 0.08);
  color: #F8FAFC;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  user-select: none;
}
.ogc-hall-bg-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  z-index: 0;
  pointer-events: none;
}

/* Top Chrome Bar (Torn Crimson Brush Plaque + Metallic Currency Boxes) */
.ogc-pp-topbar {
  position: relative;
  z-index: 4;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 18px 6px 0;
  flex-wrap: wrap;
}
.ogc-pp-title-plaque {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  padding: 8px 38px 8px 18px;
  background: linear-gradient(90deg, #5A0D18 0%, #3F0911 76%, rgba(63, 9, 17, 0.05) 100%);
  border-left: 4px solid #EF4444;
  border-top: 1px solid rgba(248, 113, 113, 0.35);
  border-bottom: 1.5px solid rgba(239, 68, 68, 0.62);
  clip-path: polygon(0 0, 96% 0, 100% 32%, 94% 68%, 99% 100%, 0 100%);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.65);
}
.ogc-pp-back-ico {
  appearance: none;
  width: 28px;
  height: 28px;
  border-radius: 5px;
  background: linear-gradient(180deg, #2D3546 0%, #191E2A 100%);
  border: 1.5px solid #94A3B8;
  color: #F8FAFC;
  font-size: 14px;
  font-weight: 900;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.ogc-pp-back-ico:hover {
  border-color: #FACC15;
  color: #FEF08A;
}
.ogc-pp-header-txt {
  margin: 0;
  font-size: 20px;
  font-weight: 900;
  letter-spacing: 2px;
  color: #FFFFFF;
  font-family: "Hiragino Mincho ProN", "Songti SC", Georgia, serif;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.85);
}
.ogc-pp-head-right {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.ogc-balance-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 32px;
  padding: 0 12px 0 9px;
  border-radius: 4px;
  background: linear-gradient(180deg, #0E121B 0%, #171E2C 100%);
  border: 1.5px solid #64748B;
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.85), 0 4px 12px rgba(0, 0, 0, 0.55);
  color: #F8FAFC;
  font-size: 13.5px;
  font-weight: 900;
  font-variant-numeric: tabular-nums;
}
.ogc-balance-pill.tickets {
  border-color: #A855F7;
  color: #F3E8FF;
  cursor: pointer;
}
.ogc-balance-pill.tickets:hover {
  border-color: #FACC15;
}
.ogc-cube-gem {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 4px;
  transform: rotate(12deg);
  background: conic-gradient(from 45deg, #38BDF8, #A855F7, #EC4899, #FDE047, #38BDF8);
  border: 1px solid #FFFFFF;
  box-shadow: 0 0 8px rgba(168, 85, 247, 0.85);
  font-size: 10px;
  color: #090D16;
  font-weight: 900;
}
.ogc-pts-val {
  min-width: 42px;
  text-align: right;
  font-size: 15px;
  letter-spacing: 0.4px;
}
.ogc-pts-val.unlimited {
  color: #FDE047;
  font-size: 18px;
  text-shadow: 0 0 10px rgba(250, 204, 21, 0.75);
}
.ogc-pp-metal-btn {
  appearance: none;
  height: 32px;
  padding: 0 13px;
  border-radius: 4px;
  background: linear-gradient(180deg, #323A4B 0%, #1F2533 52%, #151A24 100%);
  border: 1.5px solid #94A3B8;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.58), inset 0 1px 0 rgba(255, 255, 255, 0.22);
  color: #F1F5F9;
  font-size: 12.5px;
  font-weight: 800;
  letter-spacing: 0.5px;
  cursor: pointer;
  transition: border-color 0.14s ease, color 0.14s ease, transform 0.12s ease;
}
.ogc-pp-metal-btn:hover {
  border-color: #FACC15;
  color: #FEF08A;
  transform: translateY(-1px);
}
.ogc-close-btn {
  appearance: none;
  width: 34px;
  height: 32px;
  border-radius: 4px;
  background: linear-gradient(180deg, #3B1219 0%, #22090E 100%);
  border: 1.5px solid #F87171;
  color: #FEE2E2;
  font-size: 15px;
  font-weight: 900;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.12s ease, border-color 0.14s ease;
}
.ogc-close-btn:hover {
  border-color: #FDE047;
  color: #FEF08A;
  transform: translateY(-1px);
}

/* Main 3-Zone Phantom Parade Stage */
.ogc-pp-body {
  position: relative;
  z-index: 3;
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 224px minmax(0, 1fr) 392px;
  gap: 12px;
  padding: 6px 20px 14px 14px;
  align-items: stretch;
}

/* Zone 1: Left Banner Selector Rail (frame_009.jpg) */
.ogc-pp-left-rail {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 10px;
  padding: 10px 8px 10px 14px;
  background: linear-gradient(180deg, rgba(6, 9, 17, 0.82) 0%, rgba(10, 14, 26, 0.88) 100%);
  border: 1px solid rgba(71, 85, 105, 0.38);
  border-radius: 6px;
}
.ogc-pp-banner-tab {
  appearance: none;
  position: relative;
  width: 100%;
  padding: 0;
  border-radius: 4px;
  border: 1.5px solid #475569;
  background: #0F172A;
  color: #F8FAFC;
  text-align: left;
  cursor: pointer;
  overflow: visible;
  box-shadow: 0 6px 14px rgba(0, 0, 0, 0.62);
  transition: transform 0.16s cubic-bezier(0.2, 0.9, 0.25, 1), border-color 0.16s ease, box-shadow 0.16s ease;
}
.ogc-pp-banner-tab:hover {
  border-color: #94A3B8;
  transform: translateX(4px);
}
.ogc-pp-banner-tab.active {
  transform: translateX(10px);
  border: 2px solid #FACC15;
  box-shadow: 0 0 18px rgba(250, 204, 21, 0.62), 0 8px 20px rgba(0, 0, 0, 0.78);
}
.ogc-pp-diamond-ptr {
  display: none;
  position: absolute;
  left: -17px;
  top: 50%;
  width: 11px;
  height: 11px;
  background: linear-gradient(135deg, #FEF9C3 0%, #EAB308 100%);
  border: 1px solid #FFFFFF;
  box-shadow: 0 0 10px #FACC15;
  transform: translateY(-50%) rotate(45deg);
  pointer-events: none;
}
.ogc-pp-banner-tab.active .ogc-pp-diamond-ptr {
  display: block;
}
.ogc-pp-tab-art {
  padding: 9px 10px 7px;
  border-radius: 3px 3px 0 0;
  display: flex;
  align-items: center;
  gap: 8px;
}
.ogc-pp-banner-tab[data-pool="outfits"] .ogc-pp-tab-art {
  background: linear-gradient(125deg, #1E1B4B 0%, #6D28D9 52%, #BE185D 100%);
}
.ogc-pp-banner-tab[data-pool="forge_pets"] .ogc-pp-tab-art {
  background: linear-gradient(125deg, #0F172A 0%, #0369A1 52%, #7C3AED 100%);
}
.ogc-pp-banner-tab[data-pool="merch_voucher"] .ogc-pp-tab-art {
  background: linear-gradient(125deg, #451A03 0%, #B45309 55%, #DC2626 100%);
}
.ogc-pp-banner-tab[data-pool="standard_all"] .ogc-pp-tab-art {
  background: linear-gradient(125deg, #270915 0%, #7F1D1D 55%, #1E293B 100%);
}
.ogc-pp-tab-ico {
  font-size: 24px;
  line-height: 1;
  filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.7));
}
.ogc-pp-tab-titles {
  min-width: 0;
  flex: 1;
}
.ogc-pp-tab-kicker {
  font-size: 9.5px;
  font-weight: 900;
  color: #FDE047;
  letter-spacing: 0.6px;
  text-transform: uppercase;
}
.ogc-pp-tab-name {
  font-size: 12.5px;
  font-weight: 900;
  color: #FFFFFF;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.9);
}
.ogc-pp-tab-foot {
  padding: 2.5px 8px;
  background: rgba(5, 7, 13, 0.92);
  border-top: 1px solid rgba(255, 255, 255, 0.14);
  font-size: 9.5px;
  font-weight: 700;
  color: #CBD5E1;
  text-align: center;
  border-radius: 0 0 3px 3px;
}

/* Zone 2: Center Dramatic Showcase Stage (frame_005 & frame_011) */
.ogc-pp-center-stage {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  padding: 12px 10px 6px;
  pointer-events: none;
}
.ogc-pp-hero-caption {
  pointer-events: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-width: 520px;
}
.ogc-pp-ssr-nameplate {
  display: inline-flex;
  align-items: baseline;
  gap: 10px;
  padding: 6px 16px 8px 12px;
  background: linear-gradient(90deg, rgba(8, 12, 24, 0.86) 0%, rgba(30, 27, 75, 0.68) 68%, rgba(8, 12, 24, 0) 100%);
  border-left: 3.5px solid #38BDF8;
  transform: skewX(-6deg);
}
.ogc-pp-ssr-glyph {
  font-family: Georgia, "Times New Roman", serif;
  font-style: italic;
  font-size: 32px;
  font-weight: 900;
  line-height: 1;
  background: linear-gradient(135deg, #67E8F9 0%, #E879F9 52%, #FDE047 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  filter: drop-shadow(0 0 10px rgba(56, 189, 248, 0.65));
}
.ogc-pp-hero-name {
  font-size: 20px;
  font-weight: 900;
  color: #FFFFFF;
  letter-spacing: 0.6px;
  text-shadow: 0 0 14px rgba(168, 85, 247, 0.85), 0 2px 6px #000000;
}
.ogc-pp-featured-strip {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}
.ogc-pp-feat-chip {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 4px;
  background: rgba(11, 15, 27, 0.86);
  border: 1px solid rgba(148, 163, 184, 0.55);
  color: #E2E8F0;
  font-size: 11.5px;
  font-weight: 800;
  cursor: pointer;
  transition: border-color 0.14s ease, transform 0.12s ease;
}
.ogc-pp-feat-chip:hover,
.ogc-pp-feat-chip.active {
  border-color: #FACC15;
  background: rgba(30, 27, 75, 0.90);
  color: #FEF08A;
  transform: translateY(-1px);
}

/* Zone 3: Right Control Panel (Logo + Info + Forge + Notched Pull Plaques) */
.ogc-pp-right-panel {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 10px;
}
.ogc-pp-logo-block {
  text-align: center;
  padding: 6px 8px 2px;
}
.ogc-pp-logo-kicker {
  display: inline-block;
  padding: 2px 12px;
  border-radius: 999px;
  background: linear-gradient(90deg, rgba(127, 29, 29, 0) 0%, rgba(153, 27, 27, 0.9) 50%, rgba(127, 29, 29, 0) 100%);
  color: #FEF08A;
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 2px;
}
.ogc-pp-logo-main {
  margin: 3px 0 2px;
  font-size: 28px;
  font-weight: 900;
  line-height: 1.12;
  letter-spacing: 1px;
  transform: skewX(-8deg) rotate(-1.2deg);
  background: linear-gradient(180deg, #FFFFFF 0%, #FEF08A 55%, #F59E0B 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  filter: drop-shadow(0 2px 0 #7F1D1D) drop-shadow(0 0 14px rgba(220, 38, 38, 0.78));
}
.ogc-pp-logo-sub {
  font-size: 11.5px;
  font-weight: 900;
  color: #FCA5A5;
  letter-spacing: 3px;
}
.ogc-pp-info-box {
  background: rgba(8, 11, 20, 0.84);
  border: 1px solid rgba(100, 116, 139, 0.45);
  border-top: 2px solid rgba(56, 189, 248, 0.65);
  border-radius: 5px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ogc-pp-info-text {
  font-size: 12px;
  font-weight: 700;
  line-height: 1.48;
  color: #E2E8F0;
}
.ogc-pp-info-btns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 7px;
}
.ogc-pp-forge-banner-btn {
  appearance: none;
  width: 100%;
  padding: 8px 12px;
  border-radius: 5px;
  background: linear-gradient(90deg, #3B0764 0%, #6D28D9 52%, #4C1D95 100%);
  border: 1.5px solid #E9D5FF;
  box-shadow: 0 4px 14px rgba(124, 58, 237, 0.48);
  color: #FFFFFF;
  font-size: 12.5px;
  font-weight: 900;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  transition: transform 0.12s ease, border-color 0.14s ease;
}
.ogc-pp-forge-banner-btn:hover {
  border-color: #FDE047;
  transform: translateY(-1px);
}
.ogc-pp-preview-strip {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}
.ogc-pp-preview-pill {
  appearance: none;
  flex: 1;
  min-width: 92px;
  padding: 4px 7px;
  border-radius: 4px;
  background: rgba(15, 23, 42, 0.92);
  border: 1px solid rgba(148, 163, 184, 0.45);
  color: #CBD5E1;
  font-size: 10.5px;
  font-weight: 800;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ogc-pp-preview-pill:hover {
  border-color: #FACC15;
  color: #FEF08A;
}

/* Signature Phantom Parade Ticket-Notched Pull Plaques (frame_009.jpg!) */
.ogc-pp-cta-zone {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.ogc-pp-pull-row {
  display: grid;
  grid-template-columns: 1fr 1.18fr;
  gap: 10px;
  align-items: end;
}
.ogc-pp-pull-col {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.ogc-pp-sr-ribbon {
  padding: 3px 8px;
  background: linear-gradient(90deg, #9A6F0B 0%, #EAB308 50%, #9A6F0B 100%);
  border: 1px solid #FEF08A;
  border-radius: 2px;
  color: #1C1002;
  font-size: 11px;
  font-weight: 900;
  text-align: center;
  letter-spacing: 0.4px;
  box-shadow: 0 2px 8px rgba(234, 179, 8, 0.45);
}
.ogc-pp-pull-btn {
  appearance: none;
  position: relative;
  width: 100%;
  padding: 9px 11px 8px;
  border: 1.5px solid #FCA5A5;
  border-radius: 5px;
  background: linear-gradient(180deg, #EF4444 0%, #C8251D 54%, #991B1B 100%);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.72), inset 0 0 0 2px rgba(254, 240, 138, 0.28);
  color: #FFFFFF;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  clip-path: polygon(7px 0, calc(100% - 7px) 0, 100% 7px, 100% calc(100% - 7px), calc(100% - 7px) 100%, 7px 100%, 0 calc(100% - 7px), 0 7px);
  transition: transform 0.12s ease, filter 0.14s ease;
}
.ogc-pp-pull-btn.ten {
  border-color: #FDE047;
  background: linear-gradient(180deg, #F44E42 0%, #D62820 52%, #9F1712 100%);
  box-shadow: 0 6px 22px rgba(220, 38, 38, 0.55), inset 0 0 0 2px rgba(254, 240, 138, 0.45);
}
.ogc-pp-pull-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  filter: brightness(1.08);
}
.ogc-pp-pull-btn:active:not(:disabled) {
  transform: translateY(1px);
}
.ogc-pp-pull-btn:disabled {
  opacity: 0.42;
  filter: grayscale(0.6);
  cursor: not-allowed;
}
.ogc-pp-pull-label {
  font-family: "Hiragino Mincho ProN", "Songti SC", Georgia, serif;
  font-size: 17px;
  font-weight: 900;
  letter-spacing: 1px;
  color: #FFFFFF;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.75);
}
.ogc-pp-pull-costbar {
  width: 100%;
  padding: 2.5px 8px;
  border-radius: 3px;
  background: rgba(10, 12, 20, 0.88);
  border: 1px solid rgba(254, 240, 138, 0.35);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 900;
  color: #F8FAFC;
  font-variant-numeric: tabular-nums;
}
.ogc-hall-warn {
  min-height: 15px;
  font-size: 11.5px;
  font-weight: 800;
  color: #FCA5A5;
  text-align: right;
}
.ogc-pp-pity-strip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 10px;
  background: rgba(8, 11, 20, 0.90);
  border: 1px solid rgba(100, 116, 139, 0.5);
  border-radius: 4px;
}
.ogc-pp-pity-left {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.ogc-pp-pity-text {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11.5px;
  font-weight: 800;
  color: #E2E8F0;
}
.ogc-pp-pity-num {
  color: #FDE047;
  font-weight: 900;
  font-variant-numeric: tabular-nums;
}
.ogc-pity-track {
  height: 5px;
  border-radius: 999px;
  background: rgba(30, 41, 59, 0.95);
  overflow: hidden;
}
.ogc-pity-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #38BDF8 0%, #A855F7 55%, #FACC15 100%);
  transition: width 0.3s ease;
}

/* Phantom Parade Dark-Teal Rates & Lineup Sub-Modal (frame_007.jpg!) */
.ogc-pp-rates-drawer {
  display: none;
  position: absolute;
  inset: 52px 24px 18px;
  z-index: 9;
  background: linear-gradient(180deg, #0D1B22 0%, #091118 100%);
  border: 2px solid #475569;
  border-radius: 8px;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.92);
  padding: 16px 20px;
  flex-direction: column;
  justify-content: space-between;
  gap: 12px;
  color: #E2E8F0;
}
.ogc-pp-rates-drawer.open {
  display: flex;
}
.ogc-pp-rates-body {
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: 12.5px;
  line-height: 1.58;
}
.ogc-pp-ivory-btn {
  appearance: none;
  padding: 8px 28px;
  border-radius: 4px;
  background: linear-gradient(180deg, #F1ECE1 0%, #D6CEBE 100%);
  border: 1.5px solid #94A3B8;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.65), inset 0 0 0 1.5px #475569;
  color: #1E293B;
  font-family: "Hiragino Mincho ProN", "Songti SC", Georgia, serif;
  font-size: 14px;
  font-weight: 900;
  cursor: pointer;
  clip-path: polygon(6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px), 0 6px);
}
.ogc-pp-ivory-btn:hover {
  filter: brightness(1.05);
}

/* === Fullscreen Phantom Parade Summon Theater (#oasis-gacha-cinema-overlay) === */
#${CINEMA_OVERLAY_ID} {
  position: fixed;
  inset: 0;
  z-index: 9960;
  background-color: #05070E;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  font-family: "Hiragino Sans", "PingFang SC", "Microsoft YaHei", -apple-system, BlinkMacSystemFont, sans-serif;
  animation: ogcFadeIn 0.16s ease-out;
}
.ogc-cinema-stage {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background-color: #05070E;
  touch-action: none;
  user-select: none;
  cursor: pointer;
}
.ogc-cinema-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  z-index: 2;
  pointer-events: none;
}
.ogc-pull-prompt {
  position: absolute;
  left: 50%;
  top: 72%;
  transform: translate(-50%, -50%);
  z-index: 5;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 9px 22px;
  border-radius: 4px;
  background: rgba(9, 13, 24, 0.90);
  border: 1.5px solid #38BDF8;
  box-shadow: 0 0 24px rgba(56, 189, 248, 0.45);
  color: #E0F2FE;
  pointer-events: none;
  animation: ogcFloatBob 1.1s ease-in-out infinite;
  transition: opacity 0.18s ease, transform 0.18s ease;
}
.ogc-pull-prompt.hidden {
  opacity: 0;
  transform: translate(-50%, -35%) scale(0.92);
}
.ogc-pull-prompt-main {
  font-size: 15px;
  font-weight: 900;
  letter-spacing: 0.8px;
}
.ogc-pull-prompt-sub {
  font-size: 11px;
  color: #BAE6FD;
  font-weight: 700;
}
.ogc-anime-callout {
  position: absolute;
  left: 28px;
  bottom: 54px;
  z-index: 6;
  max-width: min(440px, 84vw);
  padding: 12px 18px;
  border-radius: 6px;
  background: rgba(9, 12, 22, 0.92);
  border: 1.5px solid #A855F7;
  border-left: 5px solid #38BDF8;
  box-shadow: 0 16px 38px rgba(0, 0, 0, 0.78);
  color: #FFFFFF;
  opacity: 0;
  transform: translateX(-28px);
  pointer-events: none;
  transition: opacity 0.28s ease, transform 0.3s cubic-bezier(0.2, 0.9, 0.25, 1);
}
.ogc-anime-callout.show {
  opacity: 1;
  transform: translateX(0);
}
.ogc-callout-badge {
  display: inline-block;
  font-size: 10px;
  font-weight: 900;
  padding: 2px 8px;
  border-radius: 3px;
  background: linear-gradient(90deg, #38BDF8, #A855F7);
  color: #FFFFFF;
  margin-bottom: 4px;
}
.ogc-callout-title {
  font-size: 20px;
  font-weight: 900;
  color: #FEF08A;
  line-height: 1.2;
}
.ogc-callout-sub {
  margin-top: 3px;
  font-size: 12px;
  color: #CBD5E1;
}
.ogc-comic-banner {
  position: absolute;
  left: 50%;
  top: 13%;
  transform: translate(-50%, -18px) scale(0.84) rotate(-2deg);
  z-index: 7;
  padding: 9px 24px;
  border-radius: 6px;
  background: linear-gradient(135deg, #DC2626 0%, #991B1B 100%);
  border: 2px solid #FDE047;
  box-shadow: 0 0 28px rgba(239, 68, 68, 0.75);
  color: #FEF08A;
  font-size: 22px;
  font-weight: 900;
  letter-spacing: 1px;
  white-space: nowrap;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.2s ease, transform 0.24s cubic-bezier(0.2, 1.15, 0.35, 1);
}
.ogc-comic-banner.show {
  opacity: 1;
  transform: translate(-50%, 0) scale(1) rotate(-2deg);
}
.ogc-skip-btn {
  position: fixed;
  top: 22px;
  right: 24px;
  z-index: 9970;
  appearance: none;
  padding: 6px 16px;
  border-radius: 4px;
  background: rgba(15, 23, 42, 0.88);
  border: 1.5px solid #94A3B8;
  color: #F8FAFC;
  font-size: 12.5px;
  font-weight: 900;
  letter-spacing: 1px;
  cursor: pointer;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.72);
}
.ogc-skip-btn:hover {
  border-color: #FACC15;
  color: #FEF08A;
}

/* === JJK Phantom Parade ガチャ結果 5×2 Summary Screen (frame_070.jpg!) === */
.ogc-reveal-stage {
  position: relative;
  width: 100%;
  height: 100%;
  overflow-y: auto;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px 20px;
  background:
    radial-gradient(circle at 50% 18%, rgba(56, 189, 248, 0.12) 0%, rgba(168, 85, 247, 0.08) 36%, rgba(5, 8, 16, 0.96) 78%),
    repeating-linear-gradient(-28deg, #070A14 0px, #070A14 38px, #0C1222 39px, #090E1A 76px);
  animation: ogcFadeIn 0.22s ease-out;
}
.ogc-reveal-inner {
  width: min(1040px, 96vw);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  color: #F8FAFC;
}
.ogc-reveal-header {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.ogc-pp-result-banner {
  margin: 0 auto;
  padding: 7px 46px;
  background: linear-gradient(90deg, rgba(74, 14, 23, 0) 0%, #580D18 22%, #3F0911 78%, rgba(74, 14, 23, 0) 100%);
  border-top: 1px solid rgba(248, 113, 113, 0.45);
  border-bottom: 1.5px solid rgba(239, 68, 68, 0.68);
  color: #FFFFFF;
  font-family: "Hiragino Mincho ProN", "Songti SC", Georgia, serif;
  font-size: 21px;
  font-weight: 900;
  letter-spacing: 3px;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.9);
}
.ogc-reveal-meta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.ogc-meta-chip {
  font-size: 12px;
  font-weight: 800;
  padding: 4px 11px;
  border-radius: 4px;
  background: rgba(15, 23, 42, 0.92);
  border: 1px solid #64748B;
  color: #F1F5F9;
}
.ogc-flip-all-btn {
  appearance: none;
  font-size: 12px;
  font-weight: 900;
  padding: 4px 13px;
  border-radius: 4px;
  background: linear-gradient(180deg, #EAB308 0%, #CA8A04 100%);
  border: 1px solid #FEF08A;
  color: #1C1002;
  cursor: pointer;
}
.ogc-blessing-banner {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 14px;
  border-radius: 5px;
  background: linear-gradient(90deg, rgba(30, 27, 75, 0.9) 0%, rgba(76, 29, 149, 0.85) 55%, rgba(15, 23, 42, 0.9) 100%);
  border: 1px solid rgba(103, 232, 249, 0.6);
  color: #F8FAFC;
  font-size: 12.5px;
  font-weight: 800;
  opacity: 0.55;
  transition: opacity 0.3s ease;
}
.ogc-blessing-banner.lit {
  opacity: 1;
}
.ogc-blessing-tag {
  flex-shrink: 0;
  padding: 2px 9px;
  border-radius: 3px;
  background: linear-gradient(90deg, #22D3EE, #E879F9);
  color: #090D16;
  font-size: 11px;
  font-weight: 900;
}

/* 5×2 Chamfered Phantom Parade Result Card Matrix (frame_070.jpg!) */
.ogc-cards-grid {
  width: 100%;
  max-width: 880px;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 14px 12px;
  perspective: 1100px;
  margin: 4px auto;
}
.ogc-cards-grid.single-mode {
  grid-template-columns: minmax(190px, 220px);
  justify-content: center;
}
.ogc-card-slot {
  appearance: none;
  background: transparent;
  border: none;
  padding: 0;
  height: 158px;
  cursor: pointer;
  perspective: 900px;
  text-align: center;
  position: relative;
}
.ogc-card-inner {
  position: relative;
  width: 100%;
  height: 100%;
  z-index: 1;
  transform-style: preserve-3d;
  transition: transform 0.52s cubic-bezier(0.22, 1, 0.36, 1);
}
.ogc-card-slot.flipped .ogc-card-inner {
  transform: rotateY(180deg);
}
.ogc-card-slot.ssr-buildup .ogc-card-back {
  box-shadow: 0 0 28px rgba(232, 121, 249, 0.92), 0 0 16px rgba(34, 211, 238, 0.85);
  transform: scale(1.04);
}
.ogc-card-face {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  border-radius: 6px;
  padding: 9px 7px 22px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  overflow: hidden;
}
.ogc-card-back {
  background: linear-gradient(160deg, #1E293B 0%, #0F172A 100%);
  border: 2px solid #94A3B8;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.72);
}
.ogc-card-slot.rarity-SSR .ogc-card-back {
  background: linear-gradient(145deg, #1E1B4B 0%, #701A75 52%, #0F172A 100%);
  border: 2.5px solid #67E8F9;
  box-shadow: 0 0 22px rgba(232, 121, 249, 0.75);
}
.ogc-card-slot.rarity-SR .ogc-card-back {
  background: linear-gradient(145deg, #422006 0%, #854D0E 55%, #1C1917 100%);
  border: 2.5px solid #FACC15;
  box-shadow: 0 0 16px rgba(250, 204, 21, 0.55);
}
.ogc-back-emblem { font-size: 30px; line-height: 1; }
.ogc-back-title { font-size: 11.5px; font-weight: 900; color: #F8FAFC; }
.ogc-back-hint { font-size: 10px; font-weight: 700; color: #94A3B8; }

/* Revealed Card Front: Silver (R), Metallic Gold (SR), Prismatic Holographic Rainbow + NEW (SSR) */
.ogc-card-front {
  transform: rotateY(180deg);
  justify-content: space-between;
  background: linear-gradient(180deg, #CBD5E1 0%, #94A3B8 14%, #1E293B 15%, #0F172A 100%);
  border: 2.5px solid #CBD5E1;
  box-shadow: inset 0 0 0 1.5px #475569, 0 8px 18px rgba(0, 0, 0, 0.75);
  color: #F8FAFC;
}
.ogc-card-slot.rarity-SR .ogc-card-front {
  background: linear-gradient(180deg, #FEF08A 0%, #CA8A04 14%, #2E1F08 15%, #17120A 100%);
  border: 2.5px solid #FDE047;
  box-shadow: 0 0 20px rgba(250, 204, 21, 0.62), inset 0 0 0 1.5px #B45309;
}
.ogc-card-slot.rarity-SSR .ogc-card-front {
  background:
    linear-gradient(180deg, rgba(19, 14, 38, 0.92) 0%, rgba(36, 16, 68, 0.95) 100%) padding-box,
    linear-gradient(135deg, #22D3EE 0%, #A855F7 35%, #EC4899 68%, #FDE047 100%) border-box;
  border: 3px solid transparent;
  box-shadow: 0 0 26px rgba(34, 211, 238, 0.62), 0 0 34px rgba(236, 72, 153, 0.48);
}
.ogc-card-slot.rarity-SSR .ogc-card-front::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(115deg, transparent 30%, rgba(255, 255, 255, 0.36) 50%, transparent 70%);
  animation: ogcSheen 2.4s ease-in-out infinite;
  pointer-events: none;
}
.ogc-card-slot.selected .ogc-card-front {
  outline: 2.5px solid #FACC15;
  outline-offset: 2px;
}
.ogc-pp-new-badge {
  position: absolute;
  top: -8px;
  left: -6px;
  z-index: 4;
  padding: 1.5px 8px;
  border-radius: 999px;
  background: linear-gradient(180deg, #DC2626 0%, #7F1D1D 100%);
  border: 1.5px solid #FDE047;
  color: #FFFFFF;
  font-size: 9.5px;
  font-weight: 900;
  letter-spacing: 0.6px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.8);
  opacity: 0;
  transition: opacity 0.25s ease;
}
.ogc-card-slot.flipped .ogc-pp-new-badge {
  opacity: 1;
}
.ogc-card-rarity {
  font-size: 10px;
  font-weight: 900;
  padding: 1px 7px;
  border-radius: 3px;
  letter-spacing: 0.5px;
}
.ogc-card-slot.rarity-SSR .ogc-card-rarity {
  background: linear-gradient(90deg, #22D3EE, #E879F9, #FDE047);
  color: #090D16;
}
.ogc-card-slot.rarity-SR .ogc-card-rarity {
  background: #FACC15;
  color: #1C1002;
}
.ogc-card-slot.rarity-R .ogc-card-rarity {
  background: #475569;
  color: #F8FAFC;
}
.ogc-pet-cat-pill {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1.5px 7px;
  border-radius: 999px;
  border: 1.5px solid #D97706;
  font-size: 10px;
  font-weight: 900;
  line-height: 1.25;
  letter-spacing: 0.2px;
  white-space: nowrap;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.32);
}
.ogc-pet-cat-pill.compact {
  padding: 1px 6px;
  font-size: 9px;
}
.ogc-card-ico {
  font-size: 30px;
  line-height: 1.05;
  filter: drop-shadow(0 3px 8px rgba(0, 0, 0, 0.65));
}
.ogc-card-name {
  font-size: 10.5px;
  font-weight: 900;
  color: #FFFFFF;
  line-height: 1.22;
  padding: 0 3px;
  margin-bottom: 18px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.ogc-card-qty-bar {
  position: absolute;
  right: 5px;
  bottom: 4px;
  left: auto;
  min-width: 30px;
  padding: 1px 6px;
  background: rgba(5, 8, 15, 0.90);
  border: 1px solid rgba(148, 163, 184, 0.42);
  color: #F8FAFC;
  font-size: 10px;
  font-weight: 900;
  text-align: center;
  border-radius: 5px;
}
.ogc-light-pillar {
  position: absolute;
  left: 50%;
  top: -54px;
  bottom: 0;
  width: 78%;
  transform: translateX(-50%);
  pointer-events: none;
  z-index: 0;
  opacity: 0;
  transition: opacity 0.34s ease;
  border-radius: 999px 999px 10px 10px;
}
.ogc-card-slot.flipped .ogc-light-pillar { opacity: 1; }
.ogc-light-pillar.pillar-SSR {
  background: linear-gradient(180deg, rgba(34, 211, 238, 0) 0%, rgba(232, 121, 249, 0.52) 42%, rgba(250, 204, 21, 0.28) 100%);
}
.ogc-light-pillar.pillar-SR {
  top: -38px;
  background: linear-gradient(180deg, rgba(253, 224, 71, 0) 0%, rgba(250, 204, 21, 0.45) 48%, rgba(202, 138, 4, 0.18) 100%);
}

/* 専用ガチャpt Bar + Detail Strip + Dual Phantom Parade Action Plaques (frame_070.jpg!) */
.ogc-pp-result-ptbar {
  width: min(560px, 92vw);
  display: flex;
  align-items: center;
  background: rgba(9, 13, 23, 0.92);
  border: 1px solid #64748B;
  height: 26px;
  font-size: 12px;
  font-weight: 800;
}
.ogc-pp-result-ptlbl {
  background: #475569;
  color: #F8FAFC;
  padding: 0 18px;
  height: 100%;
  display: inline-flex;
  align-items: center;
}
.ogc-pp-result-ptvals {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 18px;
  padding: 0 16px;
  font-variant-numeric: tabular-nums;
}
.ogc-detail-box {
  width: min(880px, 96vw);
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 9px 14px;
  border-radius: 5px;
  background: rgba(11, 15, 27, 0.90);
  border: 1px solid rgba(100, 116, 139, 0.55);
}
.ogc-detail-ico { font-size: 28px; flex-shrink: 0; }
.ogc-detail-name { font-size: 13.5px; font-weight: 900; color: #FEF08A; }
.ogc-detail-desc { margin-top: 2px; font-size: 11.5px; color: #CBD5E1; line-height: 1.42; }

.ogc-reveal-actions {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  flex-wrap: wrap;
  margin-top: 2px;
}
.ogc-act-btn {
  appearance: none;
  min-width: 158px;
  padding: 9px 22px;
  font-family: "Hiragino Mincho ProN", "Songti SC", Georgia, serif;
  font-size: 15px;
  font-weight: 900;
  letter-spacing: 0.8px;
  cursor: pointer;
  clip-path: polygon(7px 0, calc(100% - 7px) 0, 100% 7px, 100% calc(100% - 7px), calc(100% - 7px) 100%, 7px 100%, 0 calc(100% - 7px), 0 7px);
  transition: transform 0.12s ease, filter 0.14s ease;
}
.ogc-act-btn:hover:not(:disabled) {
  transform: translateY(-1.5px);
  filter: brightness(1.07);
}
.ogc-act-btn:disabled {
  opacity: 0.42;
  filter: grayscale(0.6);
  cursor: not-allowed;
}
.ogc-act-btn.confirm {
  background: linear-gradient(180deg, #EFECE1 0%, #CFC7B4 100%);
  border: 1.5px solid #94A3B8;
  box-shadow: 0 5px 16px rgba(0, 0, 0, 0.72), inset 0 0 0 1.5px #475569;
  color: #1E293B;
}
.ogc-act-btn.secondary {
  background: linear-gradient(180deg, #334155 0%, #1E293B 100%);
  border: 1.5px solid #94A3B8;
  color: #F8FAFC;
}
.ogc-act-btn.primary {
  background: linear-gradient(180deg, #EF4444 0%, #C8251D 55%, #991B1B 100%);
  border: 1.5px solid #FCA5A5;
  box-shadow: 0 6px 20px rgba(220, 38, 38, 0.55), inset 0 0 0 1.5px rgba(254, 240, 138, 0.4);
  color: #FFFFFF;
}
.ogc-open-backpack-btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 9px 18px;
  border-radius: 5px;
  background: linear-gradient(135deg, #451A03 0%, #B45309 48%, #D97706 100%);
  border: 1.5px solid #FDE047;
  box-shadow: 0 0 18px rgba(250, 204, 21, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.35);
  color: #FFFBEB;
  font-size: 13.5px;
  font-weight: 900;
  letter-spacing: 0.5px;
  cursor: pointer;
  transition: transform 0.14s ease, box-shadow 0.16s ease, filter 0.14s ease;
}
.ogc-open-backpack-btn:hover {
  transform: translateY(-1.5px);
  filter: brightness(1.1);
  box-shadow: 0 0 26px rgba(253, 224, 71, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.5);
}
.ogc-open-backpack-btn.compact {
  height: 32px;
  padding: 0 12px;
  font-size: 12.5px;
  border-radius: 4px;
}
.ogc-pp-pull-btn.ten {
  overflow: hidden;
  animation: ogcTenPulse 2.1s ease-in-out infinite;
}
.ogc-pp-pull-btn.ten::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(115deg, transparent 28%, rgba(254, 249, 195, 0.42) 50%, transparent 72%);
  animation: ogcSheen 2.6s ease-in-out infinite;
  pointer-events: none;
}

/* === AAA One-by-One Single-Card Spotlight Stage (#ogc-single-spotlight-stage) === */
#ogc-single-spotlight-stage {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: 20px 20px 22px;
  box-sizing: border-box;
  background: #04050C;
  color: #F8FAFC;
  cursor: pointer;
  user-select: none;
}
.ogc-spot-bg-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  z-index: 0;
  pointer-events: none;
}
.ogc-spot-impact-flash {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
  opacity: 0;
}
.ogc-spot-impact-flash.burst-SSR {
  background: radial-gradient(circle at 50% 44%, #FFFFFF 0%, #FDE047 26%, rgba(232, 121, 249, 0.82) 56%, rgba(34, 211, 238, 0.45) 82%, transparent 100%);
  animation: ogcSpotFlashAnim 0.62s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}
.ogc-spot-impact-flash.burst-SR {
  background: radial-gradient(circle at 50% 44%, #FAF5FF 0%, rgba(192, 132, 252, 0.85) 42%, rgba(126, 34, 206, 0.35) 78%, transparent 100%);
  animation: ogcSpotFlashAnim 0.48s ease-out forwards;
}
.ogc-spot-impact-flash.burst-R {
  background: radial-gradient(circle at 50% 44%, rgba(224, 242, 254, 0.72) 0%, rgba(56, 189, 248, 0.28) 52%, transparent 100%);
  animation: ogcSpotFlashAnim 0.34s ease-out forwards;
}
.ogc-spot-top-progress {
  position: relative;
  z-index: 4;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  margin-top: 2px;
}
.ogc-spot-count-badge {
  padding: 4px 18px;
  border-radius: 999px;
  background: rgba(9, 13, 26, 0.86);
  border: 1.5px solid rgba(148, 163, 184, 0.55);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.65);
  font-size: 13px;
  font-weight: 900;
  letter-spacing: 1.2px;
  color: #F8FAFC;
}
.ogc-spot-pips {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
  justify-content: center;
}
.ogc-spot-pip {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: rgba(51, 65, 85, 0.68);
  border: 1px solid rgba(148, 163, 184, 0.45);
  transition: transform 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
}
.ogc-spot-pip.current {
  transform: scale(1.42);
}
.ogc-spot-pip.seen-R {
  background: #38BDF8;
  border-color: #BAE6FD;
  box-shadow: 0 0 10px rgba(56, 189, 248, 0.8);
}
.ogc-spot-pip.seen-SR {
  background: #C084FC;
  border-color: #F5D0FE;
  box-shadow: 0 0 12px rgba(192, 132, 252, 0.9);
}
.ogc-spot-pip.seen-SSR {
  background: conic-gradient(from 0deg, #FDE047, #E879F9, #22D3EE, #FDE047);
  border-color: #FFFFFF;
  box-shadow: 0 0 16px #FDE047, 0 0 22px rgba(232, 121, 249, 0.9);
}
.ogc-spot-center-wrap {
  position: relative;
  z-index: 4;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 11px;
  max-width: min(680px, 95vw);
}
.ogc-spot-center-wrap.card-enter {
  animation: ogcSpotCardBurstIn 0.44s cubic-bezier(0.2, 1.12, 0.32, 1);
}
.ogc-spot-tarot-card {
  position: relative;
  width: 320px;
  height: 440px;
  max-height: min(440px, 54vh);
  border-radius: 16px;
  padding: 12px 12px 14px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  overflow: hidden;
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.88);
}
.ogc-spot-tarot-card.tier-R {
  background: linear-gradient(165deg, #0F233A 0%, #0B1628 58%, #07101D 100%);
  border: 2.5px solid #67E8F9;
  box-shadow: 0 0 32px rgba(56, 189, 248, 0.42), inset 0 0 0 2px rgba(186, 230, 253, 0.25), 0 22px 52px rgba(0, 0, 0, 0.85);
}
.ogc-spot-tarot-card.tier-SR {
  background: linear-gradient(165deg, #2E1065 0%, #1E133E 54%, #120B29 100%);
  border: 3px solid #E9D5FF;
  box-shadow: 0 0 42px rgba(192, 132, 252, 0.68), 0 0 18px rgba(250, 204, 21, 0.45), inset 0 0 0 2px rgba(250, 204, 21, 0.45), 0 24px 58px rgba(0, 0, 0, 0.88);
}
.ogc-spot-tarot-card.tier-SSR {
  background:
    linear-gradient(165deg, #1E1038 0%, #2D0C3A 48%, #160A28 100%) padding-box,
    linear-gradient(135deg, #FDE047 0%, #F472B6 28%, #22D3EE 58%, #A855F7 82%, #FDE047 100%) border-box;
  border: 3.5px solid transparent;
  box-shadow: 0 0 54px rgba(253, 224, 71, 0.68), 0 0 76px rgba(232, 121, 249, 0.52), 0 26px 64px rgba(0, 0, 0, 0.92);
}
.ogc-spot-tarot-card.tier-SSR::after,
.ogc-spot-tarot-card.tier-SR::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(118deg, transparent 26%, rgba(255, 255, 255, 0.34) 49%, transparent 72%);
  animation: ogcSheen 2.4s ease-in-out infinite;
  pointer-events: none;
}
.ogc-spot-card-top {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  z-index: 2;
}
.ogc-spot-rarity-pill {
  padding: 3px 12px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 900;
  letter-spacing: 1px;
}
.ogc-spot-rarity-pill.tier-SSR {
  background: linear-gradient(90deg, #FDE047 0%, #F472B6 48%, #22D3EE 100%);
  color: #090D16;
  box-shadow: 0 0 16px rgba(253, 224, 71, 0.8);
}
.ogc-spot-rarity-pill.tier-SR {
  background: linear-gradient(90deg, #C084FC 0%, #FDE047 100%);
  color: #1E1038;
  box-shadow: 0 0 14px rgba(192, 132, 252, 0.75);
}
.ogc-spot-rarity-pill.tier-R {
  background: linear-gradient(90deg, #38BDF8 0%, #CBD5E1 100%);
  color: #081220;
}
.ogc-spot-new-tag {
  padding: 2.5px 10px;
  border-radius: 999px;
  background: linear-gradient(180deg, #EF4444 0%, #991B1B 100%);
  border: 1.5px solid #FDE047;
  color: #FEF08A;
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 0.8px;
  box-shadow: 0 0 12px rgba(239, 68, 68, 0.85);
}
.ogc-spot-art-frame {
  position: relative;
  width: 100%;
  flex: 1;
  min-height: 0;
  margin: 8px 0;
  border-radius: 11px;
  overflow: hidden;
  border: 1.5px solid rgba(255, 255, 255, 0.24);
  background: radial-gradient(circle at 50% 42%, rgba(56, 189, 248, 0.16) 0%, rgba(9, 12, 24, 0.94) 100%);
}
.ogc-spot-art-canvas {
  width: 100%;
  height: 100%;
  display: block;
}
.ogc-spot-card-foot {
  width: 100%;
  z-index: 2;
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.ogc-spot-card-title {
  font-size: 16.5px;
  font-weight: 900;
  color: #FFFFFF;
  line-height: 1.25;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.95);
}
.ogc-spot-card-sub {
  font-size: 12px;
  font-weight: 800;
  color: #FDE047;
}
.ogc-spot-dest-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 6px 16px;
  border-radius: 999px;
  background: linear-gradient(90deg, rgba(15, 23, 42, 0.92) 0%, rgba(49, 46, 129, 0.92) 50%, rgba(15, 23, 42, 0.92) 100%);
  border: 1.5px solid rgba(103, 232, 249, 0.72);
  box-shadow: 0 0 18px rgba(56, 189, 248, 0.35);
  color: #E0F2FE;
  font-size: 12.5px;
  font-weight: 900;
  text-align: center;
  max-width: min(640px, 92vw);
}
.ogc-spot-controls {
  position: relative;
  z-index: 4;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.ogc-spot-btn-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
}
.ogc-spot-next-btn {
  appearance: none;
  min-width: 196px;
  padding: 10px 28px;
  border-radius: 999px;
  background: linear-gradient(135deg, #FDE047 0%, #F59E0B 52%, #EA580C 100%);
  border: 2px solid #FFFBEB;
  box-shadow: 0 0 26px rgba(250, 204, 21, 0.65), 0 8px 20px rgba(0, 0, 0, 0.75);
  color: #1C1002;
  font-size: 15px;
  font-weight: 900;
  letter-spacing: 0.8px;
  cursor: pointer;
  transition: transform 0.14s ease, filter 0.14s ease;
}
.ogc-spot-next-btn:hover {
  transform: translateY(-2px) scale(1.02);
  filter: brightness(1.08);
}
.ogc-spot-tap-hint {
  font-size: 11.5px;
  font-weight: 700;
  color: #94A3B8;
  letter-spacing: 0.6px;
}

@keyframes ogcTenPulse {
  0%, 100% { box-shadow: 0 6px 22px rgba(220, 38, 38, 0.55), 0 0 12px rgba(253, 224, 71, 0.35), inset 0 0 0 2px rgba(254, 240, 138, 0.45); }
  50%      { box-shadow: 0 6px 28px rgba(239, 68, 68, 0.85), 0 0 24px rgba(253, 224, 71, 0.78), inset 0 0 0 2px rgba(255, 255, 255, 0.72); }
}
@keyframes ogcSpotFlashAnim {
  0%   { opacity: 0.96; }
  100% { opacity: 0; }
}
@keyframes ogcSpotCardBurstIn {
  0%   { opacity: 0; transform: scale(0.72) translateY(28px) rotateY(-24deg); }
  65%  { opacity: 1; transform: scale(1.03) translateY(-4px) rotateY(4deg); }
  100% { opacity: 1; transform: scale(1) translateY(0) rotateY(0deg); }
}
@keyframes ogcFadeIn {
  from { opacity: 0; }
  to   { opacity: 1; }
}
@keyframes ogcFloatBob {
  0%, 100% { transform: translate(-50%, -50%); }
  50%      { transform: translate(-50%, -44%); }
}
@keyframes ogcSheen {
  0%   { transform: translateX(-115%); }
  55%  { transform: translateX(135%); }
  100% { transform: translateX(135%); }
}

@media (max-width: 960px) {
  .ogc-pp-shell { height: auto; max-height: 95vh; overflow-y: auto; }
  .ogc-pp-body { grid-template-columns: 1fr; }
  .ogc-pp-left-rail { flex-direction: row; overflow-x: auto; padding: 8px; }
  .ogc-pp-banner-tab { min-width: 170px; }
  .ogc-pp-banner-tab.active { transform: translateY(-2px); }
  .ogc-pp-diamond-ptr { display: none !important; }
  .ogc-cards-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .ogc-spot-tarot-card { width: 280px; height: 376px; }
}
`;
    document.head.appendChild(style);
  }

  // ---------------------------------------------------------------------------
  // Built-In Fair Local Pull Generator (`60✨` single / `540✨` 10-pull · 70 hard pity = 4,200✨)
  // ---------------------------------------------------------------------------
  function executeStandalonePull(count, hallOpts) {
    const lang = getLang();
    const ctx = getPlayerContext();
    const unlimitedPts = isUnlimitedStarlight();
    const cost = count === 10
      ? (Number(hallOpts && hallOpts.tenCost) || ctx.tenCost || MVP_TEN_COST)
      : (Number(hallOpts && hallOpts.singleCost) || ctx.singleCost || MVP_SINGLE_COST);
    const currentPoints = hallOpts && Number.isFinite(Number(hallOpts.points))
      ? Number(hallOpts.points)
      : ctx.points;

    if (!unlimitedPts && currentPoints < cost) {
      return {
        ok: false,
        reason: pickTrilingual(
          `星光不足（需要 ${cost}✨，当前 ${currentPoints}✨），去挂今日状态、逛世界树或分享原创 Skill 攒星光吧！`,
          `Not enough Starlight (need ${cost}✨, have ${currentPoints}✨). Earn Starlight via daily mood check-in, World Tree, or sharing original Skills!`,
          `スターライトが不足しています（必要: ${cost}✨ / 所持: ${currentPoints}✨）。今日の気分チェックインや世界樹、オリジナルスキル共有で集めましょう！`,
          lang
        ),
      };
    }

    let nextPoints = unlimitedPts ? currentPoints : (currentPoints - cost);
    try {
      const st = global.DioramaState;
      if (st) {
        if (typeof st.spendPoints === 'function') {
          st.spendPoints(cost, 'gacha_wish');
        } else if (!unlimitedPts && typeof st.addPoints === 'function') {
          st.addPoints(-cost, 'gacha_wish');
        }
        const updatedRaw = st.raw || st.state || {};
        if (!unlimitedPts && Number.isFinite(Number(updatedRaw.points))) {
          nextPoints = Math.max(0, Math.floor(Number(updatedRaw.points)));
        }
      }
    } catch (_) {}

    let pity = hallOpts && Number.isFinite(Number(hallOpts.pityCount)) ? Number(hallOpts.pityCount) : ctx.pityCount;
    const pityMax = Number(hallOpts && hallOpts.pityMax) || ctx.pityMax || MVP_PITY_MAX;
    const prevGacha = (global.DioramaState && typeof global.DioramaState.getGachaState === 'function')
      ? global.DioramaState.getGachaState()
      : { wonGrandIds: [] };
    const wonGrandSet = new Set(Array.isArray(prevGacha.wonGrandIds) ? prevGacha.wonGrandIds : []);
    const pulls = [];
    let hasSrOrAbove = false;

    const poolKey = String((hallOpts && hallOpts.poolKey) || activeHallPoolKey || 'outfits').trim();
    const activeBannerPool = BANNER_POOLS_BY_KEY[poolKey] || SHOWCASE_POOL;
    const ssrPoolForBanner = (activeBannerPool.SSR && activeBannerPool.SSR.length > 0) ? activeBannerPool.SSR : SHOWCASE_POOL.SSR;
    const srPoolForBanner = (activeBannerPool.SR && activeBannerPool.SR.length > 0) ? activeBannerPool.SR : SHOWCASE_POOL.SR;
    const rPoolForBanner = (activeBannerPool.R && activeBannerPool.R.length > 0) ? activeBannerPool.R : SHOWCASE_POOL.R;
    const physicalInBanner = ssrPoolForBanner.filter(x => x && x.isPhysicalTicket);
    const virtualInBanner = ssrPoolForBanner.filter(x => x && !x.isPhysicalTicket);
    const luckyTicketTemplate = physicalInBanner[0] || GACHA_ITEMS.ssr_gift_headphones || SHOWCASE_POOL.SSR[0];
    const virtualSsrPool = virtualInBanner.length > 0 ? virtualInBanner : ssrPoolForBanner;

    // Smart Anti-Repeat Deck-Bag Shuffle: guarantees zero consecutive clones inside a 10-pull
    // and strongly prefers items not pulled in the previous session batch!
    function buildShuffledBag(poolArr) {
      const fresh = [];
      const recent = [];
      const recentSet = new Set(recentPulledItemIds.slice(-14));
      for (let k = 0; k < poolArr.length; k++) {
        const cand = poolArr[k];
        if (!cand) continue;
        if (recentSet.has(cand.id)) recent.push(cand);
        else fresh.push(cand);
      }
      const shuffleInPlace = arr => {
        for (let a = arr.length - 1; a > 0; a--) {
          const b = Math.floor(Math.random() * (a + 1));
          const tmp = arr[a];
          arr[a] = arr[b];
          arr[b] = tmp;
        }
        return arr;
      };
      return shuffleInPlace(fresh).concat(shuffleInPlace(recent));
    }
    let srBag = buildShuffledBag(srPoolForBanner);
    let rBag = buildShuffledBag(rPoolForBanner);
    const drawFromBag = (bagRef, sourcePool) => {
      if (bagRef.length === 0) {
        const refilled = buildShuffledBag(sourcePool);
        bagRef.push(...refilled);
      }
      return bagRef.shift() || sourcePool[Math.floor(Math.random() * sourcePool.length)];
    };

    for (let i = 0; i < count; i++) {
      pity += 1;
      let rarity = 'R';
      let pick = null;

      const isMerchBanner = poolKey === 'merch_voucher';
      // Calibrated 5★ physical prize rate (0.5% base on Merch Banner, 0.15% on other banners; hard pity stays at 70 pulls)
      const ticketRatePct = pity >= pityMax
        ? 100
        : (isMerchBanner ? (pity > 58 ? Math.min(48, 0.5 + (pity - 58) * 3.2) : 0.5) : (pity > 58 ? Math.min(40, 0.15 + (pity - 58) * 2.5) : 0.15));
      const virtualSsrRatePct = isMerchBanner ? 0.0 : 1.4;
      const srRatePct = 18.0;
      const roll = Math.random() * 100;

      if (pity >= pityMax || (physicalInBanner.length > 0 && roll < ticketRatePct)) {
        rarity = 'SSR';
        pity = 0;
        hasSrOrAbove = true;
        pick = physicalInBanner.length > 0
          ? physicalInBanner[Math.floor(Math.random() * physicalInBanner.length)]
          : (ssrPoolForBanner[Math.floor(Math.random() * ssrPoolForBanner.length)] || luckyTicketTemplate);
      } else if (roll < ticketRatePct + virtualSsrRatePct) {
        rarity = 'SSR';
        pity = 0;
        hasSrOrAbove = true;
        const unowned = virtualSsrPool.filter(x => !wonGrandSet.has(x.id));
        const pool = unowned.length > 0 ? unowned : virtualSsrPool;
        pick = pool[Math.floor(Math.random() * pool.length)] || virtualSsrPool[0] || ssrPoolForBanner[0];
      } else if (roll < ticketRatePct + virtualSsrRatePct + srRatePct || (count === 10 && i === 9 && !hasSrOrAbove)) {
        rarity = 'SR';
        hasSrOrAbove = true;
        pick = drawFromBag(srBag, srPoolForBanner);
      } else {
        rarity = 'R';
        pick = drawFromBag(rBag, rPoolForBanner);
      }

      if (pick && pick.id) {
        recentPulledItemIds.push(pick.id);
        if (recentPulledItemIds.length > 24) recentPulledItemIds.shift();
      }

      if (rarity === 'SSR' && pick && pick.id) {
        wonGrandSet.add(pick.id);
      }

      let rewardText = pick.rewardText;
      let rewardTextEn = pick.rewardTextEn || pick.rewardText;
      let rewardTextJa = pick.rewardTextJa || pick.rewardText;

      // Always grant attached materials (`DS.state.mats`) regardless of item kind!
      if (pick.mats && global.DioramaState) {
        try {
          if (typeof global.DioramaState.addMaterials === 'function') {
            global.DioramaState.addMaterials(pick.mats);
          } else if (typeof global.DioramaState.updateMats === 'function') {
            global.DioramaState.updateMats(pick.mats);
          }
        } catch (_) {}
      }

      // 1) Physical / Lifestyle Gift Voucher -> issue unique anonymous OASIS-GIFT-XXXX code
      if (pick.isPhysicalTicket || pick.kind === 'lucky_ticket') {
        const issuedCode = issueLuckyGiftVoucher(pick);
        rewardText = `🎁 匿名礼券码 ${issuedCode}`;
        rewardTextEn = `🎁 Voucher ${issuedCode}`;
        rewardTextJa = `🎁 匿名コード ${issuedCode}`;
      }
      // 1b) Legendary Pet DIY Source-Code Ticket
      else if (pick.kind === 'legendary_pet_ticket' || pick.id === 'ssr_legendary_pet_diy_ticket') {
        let totalTickets = 1;
        try {
          if (global.DioramaState && typeof global.DioramaState.addLegendaryPetTicket === 'function') {
            totalTickets = global.DioramaState.addLegendaryPetTicket(1);
          }
        } catch (_) {}
        rewardText = `📜 传说级宠物自制券 +1（现持有 ${totalTickets} 张）`;
        rewardTextEn = `📜 Legendary Pet Ticket +1 (Owned: ${totalTickets})`;
        rewardTextJa = `📜 伝説ペット自作券 +1（所持: ${totalTickets}枚）`;
      }
      // 2) 3★/4★/5★ Pet -> unlock & persist artSrc + raid bonus
      else if (pick.kind === 'pet') {
        const bonusPct = grantGachaPetReward(pick);
        rewardText = `🐾 +${bonusPct}% 隔壁基地采风星光`;
        rewardTextEn = `🐾 +${bonusPct}% Neighbor Raid ✨`;
        rewardTextJa = `🐾 隣基地探索 +${bonusPct}%✨`;
      }
      // 3) Outfit / Accessory -> unlock in Wardrobe + record in oasis_earned_outfits_v1
      else if (pick.kind === 'outfit' || pick.kind === 'accessory') {
        if (pick.outfitId) {
          try {
            if (global.DioramaWardrobe && typeof global.DioramaWardrobe.grantGachaExclusiveOutfit === 'function') {
              global.DioramaWardrobe.grantGachaExclusiveOutfit(pick.outfitId);
            }
            if (global.DioramaState && typeof global.DioramaState.unlockOutfit === 'function') {
              global.DioramaState.unlockOutfit(pick.outfitId, { free: true, source: 'starlight_gacha' });
            }
          } catch (_) {}
        }
      }

      pulls.push({
        ...pick,
        poolKey,
        artSrc: pick.artSrc || '',
        baseId: pick.id,
        id: `${pick.id}_${Date.now()}_${i}`,
        rewardText,
        rewardTextEn,
        rewardTextJa,
        ssrVariant: rarity === 'SSR' ? (preferredSsrStyle !== 'auto' ? preferredSsrStyle : undefined) : undefined,
      });
    }

    try {
      if (global.DioramaState && typeof global.DioramaState.recordGachaPulls === 'function') {
        global.DioramaState.recordGachaPulls(pulls, { nextPityCount: pity, wonGrandIds: Array.from(wonGrandSet) });
      }
    } catch (_) {}

    broadcastGachaRewardsClaimed(pulls);
    try {
      Object.defineProperty(pulls, '_oasisBroadcasted', { value: true, enumerable: false });
    } catch (_) {}

    return { ok: true, results: pulls, nextPityCount: pity, nextPoints, pityMax };
  }

  // ---------------------------------------------------------------------------
  // 60fps Canvas2D Spotlight Backdrop & Custom Illustrated Collector Card Art
  // ---------------------------------------------------------------------------
  function startSpotlightBackdropLoop(canvas, getCurItem) {
    if (!canvas || typeof canvas.getContext !== 'function') return { stop() {} };
    let ctx = null;
    try { ctx = canvas.getContext('2d'); } catch (_) {}
    if (!ctx) return { stop() {} };

    let running = true;
    let rafId = null;
    const t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    const particles = Array.from({ length: 56 }, (_, i) => ({
      x: ((i * 67 + 13) % 100) / 100,
      y: ((i * 43 + 29) % 100) / 100,
      r: 1.6 + (i % 4) * 1.15,
      vy: 0.035 + (i % 5) * 0.014,
      vx: (i % 2 === 0 ? 1 : -1) * (0.012 + (i % 3) * 0.008),
      rot: i * 0.5,
      kind: i % 4 === 0 ? 'petal' : 'star',
    }));

    function frame(nowRaw) {
      if (!running) return;
      const now = Number.isFinite(nowRaw) ? nowRaw : Date.now();
      const t = (now - t0) / 1000;
      const dpr = clamp(global.devicePixelRatio || 1, 1, 2);
      const cw = Math.max(320, canvas.clientWidth || global.innerWidth || 1120);
      const ch = Math.max(240, canvas.clientHeight || global.innerHeight || 680);
      if (canvas.width !== Math.floor(cw * dpr) || canvas.height !== Math.floor(ch * dpr)) {
        canvas.width = Math.floor(cw * dpr);
        canvas.height = Math.floor(ch * dpr);
      }

      const item = (typeof getCurItem === 'function' ? getCurItem() : null) || { rarity: 'R' };
      const rar = item.rarity || 'R';
      const cx = cw * 0.5;
      const cy = ch * 0.45;

      ctx.save();
      ctx.scale(dpr, dpr);

      // 1) Deep Cursed-Astral Sanctuary Backdrop
      const bg = ctx.createRadialGradient(cx, cy, 24, cx, cy, Math.max(cw, ch) * 0.8);
      if (rar === 'SSR') {
        bg.addColorStop(0, '#3B1045');
        bg.addColorStop(0.38, '#1B103A');
        bg.addColorStop(0.75, '#090919');
        bg.addColorStop(1, '#03040A');
      } else if (rar === 'SR') {
        bg.addColorStop(0, '#2B1254');
        bg.addColorStop(0.45, '#130D2E');
        bg.addColorStop(1, '#04060E');
      } else {
        bg.addColorStop(0, '#0D2A3F');
        bg.addColorStop(0.5, '#081526');
        bg.addColorStop(1, '#03060C');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, cw, ch);

      // 2) Live 60fps Radial God-Rays
      const rayCount = rar === 'SSR' ? 32 : (rar === 'SR' ? 24 : 16);
      ctx.save();
      ctx.translate(cx, cy);
      for (let i = 0; i < rayCount; i++) {
        const ang = (i / rayCount) * Math.PI * 2 + t * (rar === 'SSR' ? 0.22 : 0.12);
        const spread = rar === 'SSR' ? 0.042 : 0.032;
        const rOut = Math.max(cw, ch) * 0.85;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(ang - spread) * rOut, Math.sin(ang - spread) * rOut);
        ctx.lineTo(Math.cos(ang + spread) * rOut, Math.sin(ang + spread) * rOut);
        ctx.closePath();
        if (rar === 'SSR') {
          ctx.fillStyle = i % 3 === 0
            ? 'rgba(253, 224, 71, 0.085)'
            : (i % 3 === 1 ? 'rgba(232, 121, 249, 0.075)' : 'rgba(34, 211, 238, 0.075)');
        } else if (rar === 'SR') {
          ctx.fillStyle = i % 2 === 0 ? 'rgba(192, 132, 252, 0.075)' : 'rgba(250, 204, 21, 0.05)';
        } else {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.055)';
        }
        ctx.fill();
      }

      // Rotating arcane halo rings behind the Tarot card
      ctx.strokeStyle = rar === 'SSR' ? 'rgba(253, 224, 71, 0.36)' : (rar === 'SR' ? 'rgba(192, 132, 252, 0.32)' : 'rgba(103, 232, 249, 0.24)');
      ctx.lineWidth = 1.8;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(cw, ch) * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // SSR Kokusen Lightning Arcs crackling outward!
      if (rar === 'SSR') {
        for (let b = 0; b < 5; b++) {
          const ba = t * 1.9 + (b / 5) * Math.PI * 2;
          ctx.strokeStyle = b % 2 === 0 ? 'rgba(253, 224, 71, 0.65)' : 'rgba(232, 121, 249, 0.62)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          let rx = Math.cos(ba) * 140;
          let ry = Math.sin(ba) * 180;
          ctx.moveTo(rx, ry);
          for (let s = 1; s <= 4; s++) {
            const nx = Math.cos(ba + Math.sin(t * 14 + b + s) * 0.14) * (140 + s * 46);
            const ny = Math.sin(ba + Math.cos(t * 12 + b + s) * 0.14) * (180 + s * 42);
            ctx.lineTo(nx, ny);
          }
          ctx.stroke();
        }
      }
      ctx.restore();

      // 3) Floating Stardust & Sakura Petals
      particles.forEach((p, idx) => {
        const px = ((p.x + Math.sin(t * 1.5 + p.rot) * p.vx * 3) % 1 + 1) % 1 * cw;
        const py = ((p.y - t * p.vy) % 1 + 1) % 1 * ch;
        const alpha = 0.35 + 0.55 * Math.abs(Math.sin(t * 2.6 + p.rot));
        const col = rar === 'SSR'
          ? ['#FDE047', '#F472B6', '#67E8F9', '#FFFBEB'][idx % 4]
          : (rar === 'SR' ? ['#E9D5FF', '#FDE047', '#F472B6'][idx % 3] : ['#67E8F9', '#A7F3D0', '#E0F2FE'][idx % 3]);
        if (p.kind === 'petal' && rar !== 'R') {
          drawStylizedLeaf(ctx, px, py, p.r * 3.1, t * 2 + p.rot, col, '#FFFFFF', alpha * 0.85);
        } else {
          drawSparkleStar(ctx, px, py, p.r * 2.4, t * 2.2 + p.rot, col, alpha);
        }
      });

      ctx.restore();
      if (typeof global.requestAnimationFrame === 'function') {
        rafId = global.requestAnimationFrame(frame);
      }
    }

    frame((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now());
    return {
      stop() {
        running = false;
        if (rafId != null && typeof global.cancelAnimationFrame === 'function') {
          try { global.cancelAnimationFrame(rafId); } catch (_) {}
        }
        rafId = null;
      },
    };
  }

  function startSpotlightCardArtLoop(canvas, getCurItem) {
    if (!canvas || typeof canvas.getContext !== 'function') return { stop() {} };
    let ctx = null;
    try { ctx = canvas.getContext('2d'); } catch (_) {}
    if (!ctx) return { stop() {} };

    let running = true;
    let rafId = null;
    const t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();

    function frame(nowRaw) {
      if (!running) return;
      const now = Number.isFinite(nowRaw) ? nowRaw : Date.now();
      const t = (now - t0) / 1000;
      const dpr = clamp(global.devicePixelRatio || 1, 1, 2);
      const w = Math.max(220, canvas.clientWidth || 288);
      const h = Math.max(180, canvas.clientHeight || 268);
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      const item = (typeof getCurItem === 'function' ? getCurItem() : null) || {};
      const idStr = String(item.outfitId || item.baseId || item.id || '');
      const rar = item.rarity || 'R';
      const cx = w * 0.5;
      const cy = h * 0.52;

      ctx.save();
      ctx.scale(dpr, dpr);

      // Rich inner sanctuary vignette
      const bg = ctx.createRadialGradient(cx, cy - 12, 12, cx, cy, Math.max(w, h) * 0.72);
      if (rar === 'SSR') {
        bg.addColorStop(0, '#4C1D95');
        bg.addColorStop(0.55, '#1E1B4B');
        bg.addColorStop(1, '#090914');
      } else if (rar === 'SR') {
        bg.addColorStop(0, '#3B0764');
        bg.addColorStop(0.6, '#171033');
        bg.addColorStop(1, '#090914');
      } else {
        bg.addColorStop(0, '#0F344C');
        bg.addColorStop(0.65, '#0B192C');
        bg.addColorStop(1, '#060D18');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Ornate Tarot Corner Filigree & Rotating Sacred Geometry Circle
      ctx.save();
      ctx.translate(cx, cy - 6);
      ctx.rotate(t * 0.35);
      ctx.strokeStyle = rar === 'SSR' ? 'rgba(253, 224, 71, 0.45)' : (rar === 'SR' ? 'rgba(216, 180, 254, 0.38)' : 'rgba(103, 232, 249, 0.30)');
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(w, h) * 0.38, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * Math.min(w, h) * 0.31, Math.sin(a) * Math.min(w, h) * 0.31);
        ctx.lineTo(Math.cos(a) * Math.min(w, h) * 0.41, Math.sin(a) * Math.min(w, h) * 0.41);
        ctx.stroke();
      }
      ctx.restore();

      // Custom High-Detail Artwork per Item Kind — Draw Bespoke Generated WebP Artwork First!
      const itemArtImg = item.artSrc ? getGachaArtImage(item.artSrc) : null;
      if (itemArtImg) {
        ctx.save();
        const pad = 10;
        const boxW = w - pad * 2;
        const boxH = h - pad * 2;
        traceRoundRect(ctx, pad, pad, boxW, boxH, 12);
        ctx.clip();
        const scaleCover = Math.max(boxW / itemArtImg.naturalWidth, boxH / itemArtImg.naturalHeight) * (1.03 + Math.sin(t * 1.8) * 0.02);
        const dw = itemArtImg.naturalWidth * scaleCover;
        const dh = itemArtImg.naturalHeight * scaleCover;
        ctx.drawImage(itemArtImg, cx - dw / 2, cy - dh / 2, dw, dh);
        // Holographic diagonal foil sweep
        const sweepX = -w + ((t * 0.72) % 2.1) * (w * 1.9);
        const sheen = ctx.createLinearGradient(sweepX, 0, sweepX + 64, h);
        sheen.addColorStop(0, 'rgba(255,255,255,0)');
        sheen.addColorStop(0.5, rar === 'SSR' ? 'rgba(254,240,138,0.34)' : 'rgba(255,255,255,0.22)');
        sheen.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = sheen;
        ctx.fillRect(pad, pad, boxW, boxH);
        ctx.restore();
        ctx.strokeStyle = rar === 'SSR' ? '#FACC15' : (rar === 'SR' ? '#C084FC' : '#38BDF8');
        ctx.lineWidth = rar === 'SSR' ? 2.6 : 1.8;
        traceRoundRect(ctx, 10, 10, w - 20, h - 20, 12);
        ctx.stroke();
        ctx.restore();
        if (typeof global.requestAnimationFrame === 'function') {
          rafId = global.requestAnimationFrame(frame);
        }
        return;
      }

      if (idStr.includes('outfit_091')) {
        // 🪽 Six-Wing Golden Seraph Regalia + Radiant Halo + Celestial Robes!
        ctx.save();
        ctx.translate(cx, cy + 4);
        for (let side = -1; side <= 1; side += 2) {
          for (let wingIdx = 0; wingIdx < 3; wingIdx++) {
            ctx.save();
            ctx.scale(side, 1);
            const flap = Math.sin(t * 2.8 + wingIdx * 0.55) * 0.09;
            ctx.rotate(-0.48 + wingIdx * 0.36 + flap);
            const wg = ctx.createLinearGradient(8, 0, 118, -26);
            wg.addColorStop(0, '#FFFBEB');
            wg.addColorStop(0.48, '#FDE047');
            wg.addColorStop(0.85, '#38BDF8');
            wg.addColorStop(1, 'rgba(168, 85, 247, 0.15)');
            ctx.fillStyle = wg;
            ctx.beginPath();
            ctx.moveTo(10, -8);
            ctx.quadraticCurveTo(68, -48, 116 - wingIdx * 11, -18 + wingIdx * 10);
            ctx.quadraticCurveTo(72, 12, 12, 8);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 1.1;
            ctx.stroke();
            ctx.restore();
          }
        }
        // Starlight Crown Halo
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, -64 + Math.sin(t * 3) * 3, 28, 7.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        drawSparkleStar(ctx, 0, -78 + Math.sin(t * 3) * 3, 12, t * 1.6, '#FFFBEB', 0.95);
        // Royal White-Gold Seraph Vestments
        const rg = ctx.createLinearGradient(0, -44, 0, 68);
        rg.addColorStop(0, '#FFFBEB');
        rg.addColorStop(0.45, '#FDE68A');
        rg.addColorStop(1, '#6D28D9');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.moveTo(0, -44);
        ctx.lineTo(36, 62);
        ctx.lineTo(0, 48);
        ctx.lineTo(-36, 62);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      } else if (idStr.includes('outfit_096')) {
        // ⚡ Night Sovereign Black-Flash Kokusen Cloak & Crimson Lightning Blades!
        ctx.save();
        ctx.translate(cx, cy + 6);
        const aura = ctx.createRadialGradient(0, -8, 8, 0, -8, 98);
        aura.addColorStop(0, 'rgba(239, 68, 68, 0.72)');
        aura.addColorStop(0.55, 'rgba(17, 24, 39, 0.85)');
        aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, -8, 98, 0, Math.PI * 2);
        ctx.fill();
        // Billowing Sovereign Cloak
        const cg = ctx.createLinearGradient(-48, -52, 48, 68);
        cg.addColorStop(0, '#09090B');
        cg.addColorStop(0.6, '#450A0A');
        cg.addColorStop(1, '#DC2626');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.moveTo(0, -52);
        ctx.quadraticCurveTo(52, -8, 56 + Math.sin(t * 4) * 6, 64);
        ctx.lineTo(0, 48);
        ctx.lineTo(-56 - Math.cos(t * 4) * 6, 64);
        ctx.quadraticCurveTo(-52, -8, 0, -52);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        // Crackling Black-Flash (`黒閃`) bolts!
        for (let b = 0; b < 6; b++) {
          const ba = t * 3.1 + (b / 6) * Math.PI * 2;
          ctx.strokeStyle = '#EF4444';
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ba) * 18, Math.sin(ba) * 18 - 8);
          ctx.lineTo(Math.cos(ba + 0.2) * 58, Math.sin(ba + 0.2) * 58 - 10);
          ctx.lineTo(Math.cos(ba - 0.12) * 96, Math.sin(ba - 0.12) * 86 - 6);
          ctx.stroke();
          ctx.strokeStyle = '#09090B';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.restore();
      } else if (idStr.includes('outfit_101')) {
        // 🗡️ Nine-Heavens Sword Immortal Robe + 6 Orbiting Spirit Flying-Swords & Aurora Ribbons!
        ctx.save();
        ctx.translate(cx, cy + 4);
        // Flowing Aurora Galaxy Silk Ribbon
        ctx.strokeStyle = 'rgba(103, 232, 249, 0.78)';
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-78, 22 + Math.sin(t * 3) * 8);
        ctx.bezierCurveTo(-42, -68, 42, -68, 78, 22 + Math.cos(t * 3) * 8);
        ctx.stroke();
        // Immortal Robe
        const ig = ctx.createLinearGradient(0, -48, 0, 64);
        ig.addColorStop(0, '#ECFEFF');
        ig.addColorStop(0.5, '#38BDF8');
        ig.addColorStop(1, '#1E3A8A');
        ctx.fillStyle = ig;
        ctx.beginPath();
        ctx.moveTo(0, -46);
        ctx.lineTo(38, 62);
        ctx.lineTo(0, 50);
        ctx.lineTo(-38, 62);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        // 6 Orbiting Spirit Swords!
        for (let s = 0; s < 6; s++) {
          const sa = (s / 6) * Math.PI * 2 + t * 1.8;
          const sx = Math.cos(sa) * 78;
          const sy = Math.sin(sa) * 42 - 6;
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(sa + Math.PI * 0.5);
          ctx.fillStyle = '#67E8F9';
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(0, -24);
          ctx.lineTo(5, 8);
          ctx.lineTo(0, 14);
          ctx.lineTo(-5, 8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FDE047';
          ctx.fillRect(-8, 6, 16, 3.5);
          ctx.restore();
        }
        ctx.restore();
      } else if (idStr.includes('outfit_107')) {
        // 🛸 Cyber Deity Neon Funnel Mecha & Blazing Phoenix Aurora Wings!
        ctx.save();
        ctx.translate(cx, cy + 4);
        for (let side = -1; side <= 1; side += 2) {
          for (let f = 0; f < 3; f++) {
            ctx.save();
            ctx.scale(side, 1);
            const hoverY = Math.sin(t * 3.4 + f) * 5;
            ctx.translate(54 + f * 18, -38 + f * 26 + hoverY);
            ctx.rotate(0.35 + f * 0.12);
            ctx.fillStyle = f % 2 === 0 ? '#22D3EE' : '#F472B6';
            ctx.strokeStyle = '#FEF08A';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(0, -16);
            ctx.lineTo(9, 10);
            ctx.lineTo(0, 6);
            ctx.lineTo(-9, 10);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        }
        const mg = ctx.createLinearGradient(0, -48, 0, 62);
        mg.addColorStop(0, '#22D3EE');
        mg.addColorStop(0.5, '#7C3AED');
        mg.addColorStop(1, '#EC4899');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.moveTo(0, -48);
        ctx.lineTo(36, -12);
        ctx.lineTo(28, 60);
        ctx.lineTo(-28, 60);
        ctx.lineTo(-36, -12);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      } else if (item.kind === 'legendary_pet_ticket' || idStr.includes('legendary_pet_diy_ticket')) {
        // 📜 Glowing Arcane Rune Scroll & Code-Soul Seal!
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.sin(t * 2) * 0.04);
        const sg = ctx.createLinearGradient(-56, -68, 56, 68);
        sg.addColorStop(0, '#FEF3C7');
        sg.addColorStop(0.5, '#FDE68A');
        sg.addColorStop(1, '#F59E0B');
        ctx.fillStyle = sg;
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 3;
        ctx.beginPath();
        traceRoundRect(ctx, -54, -64, 108, 128, 10);
        ctx.fill();
        ctx.stroke();
        // Scroll Wooden Rollers
        ctx.fillStyle = '#92400E';
        ctx.fillRect(-64, -70, 128, 12);
        ctx.fillRect(-64, 58, 128, 12);
        // Glowing Purple-Cyan Code Seal
        ctx.fillStyle = '#581C87';
        ctx.font = '900 11px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('soul.forge(SSR)', 0, -34);
        ctx.fillText('16x16 PIXEL AST', 0, -18);
        ctx.fillStyle = '#DC2626';
        ctx.beginPath();
        ctx.arc(0, 18, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = '#FFFBEB';
        ctx.font = '900 16px Georgia, serif';
        ctx.fillText('SR+', 0, 23);
        ctx.restore();
      } else if (item.isPhysicalTicket || item.kind === 'lucky_ticket' || idStr.includes('lucky_swag_ticket')) {
        // 🎁 Holographic Golden VIP Physical Merch Ticket (`OASIS-GIFT`)!
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-0.12 + Math.sin(t * 2.2) * 0.05);
        const tg = ctx.createLinearGradient(-96, -48, 96, 48);
        tg.addColorStop(0, '#FFFBEB');
        tg.addColorStop(0.35, '#FDE047');
        tg.addColorStop(0.7, '#F59E0B');
        tg.addColorStop(1, '#EC4899');
        ctx.fillStyle = tg;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3;
        ctx.beginPath();
        traceRoundRect(ctx, -96, -48, 192, 96, 12);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(-86, -38, 172, 76);
        ctx.fillStyle = '#451A03';
        ctx.font = '900 12px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('★ VIP MERCH VOUCHER ★', 0, -16);
        ctx.font = '900 22px "PingFang SC", sans-serif';
        ctx.fillText('🎁 OASIS-GIFT', 0, 14);
        ctx.restore();
      } else if (item.kind === 'pet') {
        // 🐾 Animated Guardian Companion Beast with Elemental Aura!
        const auraHex = item.auraHex || (rar === 'SSR' ? '#F59E0B' : (rar === 'SR' ? '#C084FC' : '#38BDF8'));
        const ag = ctx.createRadialGradient(cx, cy, 8, cx, cy, 88);
        ag.addColorStop(0, auraHex);
        ag.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.save();
        ctx.globalAlpha = 0.45 + 0.15 * Math.sin(t * 3);
        ctx.fillStyle = ag;
        ctx.beginPath();
        ctx.arc(cx, cy, 88, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (item.petSpecies === 'capybara') {
          drawZenCapybaraHero(ctx, cx, cy + 8 + Math.sin(t * 3) * 4, 0.72, {
            tSec: t, nodAngle: Math.sin(t * 2.5) * 0.06, sheenProgress: (t * 0.7) % 1, yuzuLift: 0.1, yuzuGlow: 0.8, yuzuSplit: 0, grinMode: true,
          });
        } else if (item.petSpecies === 'shiba') {
          drawLobbyCorgiHero(ctx, cx, cy + 12, 0.92, 'happy', t);
        } else {
          // Illustrated Chibi Guardian Medallion + Orbiting Elemental Orbs
          ctx.save();
          ctx.translate(cx, cy + Math.sin(t * 3.2) * 5);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
          ctx.strokeStyle = auraHex;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 52, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.font = '56px "Apple Color Emoji", "Segoe UI Emoji", "PingFang SC", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(item.petEmoji || item.icon || '🦊', 0, 4);
          ctx.restore();
        }
        for (let o = 0; o < 4; o++) {
          const oa = t * 2.2 + (o / 4) * Math.PI * 2;
          drawSparkleStar(ctx, cx + Math.cos(oa) * 76, cy + Math.sin(oa) * 52, 9, oa, '#FFFBEB', 0.92);
        }
      } else {
        // 👗 / 🎀 Storybook Fashion Boutique Pedestal Showcase!
        ctx.save();
        ctx.translate(cx, cy + 44);
        const pg = ctx.createLinearGradient(-64, 0, 64, 18);
        pg.addColorStop(0, '#334155');
        pg.addColorStop(0.5, rar === 'SR' ? '#E9D5FF' : '#BAE6FD');
        pg.addColorStop(1, '#334155');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.ellipse(0, 0, 64, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Spotlight cone + floating emblem
        const spot = ctx.createLinearGradient(cx, 12, cx, cy + 44);
        spot.addColorStop(0, rar === 'SR' ? 'rgba(232, 121, 249, 0.36)' : 'rgba(103, 232, 249, 0.28)');
        spot.addColorStop(1, 'rgba(255, 255, 255, 0.03)');
        ctx.fillStyle = spot;
        ctx.beginPath();
        ctx.moveTo(cx - 26, 10);
        ctx.lineTo(cx + 26, 10);
        ctx.lineTo(cx + 62, cy + 44);
        ctx.lineTo(cx - 62, cy + 44);
        ctx.closePath();
        ctx.fill();

        ctx.save();
        ctx.translate(cx, cy - 8 + Math.sin(t * 2.8) * 5);
        ctx.font = '64px "Apple Color Emoji", "Segoe UI Emoji", "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.icon || '✨', 0, 0);
        ctx.restore();
      }

      // Corner star glints
      drawSparkleStar(ctx, 22, 22, 8, t * 1.8, '#FFFBEB', 0.8);
      drawSparkleStar(ctx, w - 22, 22, 8, -t * 1.8, '#FFFBEB', 0.8);
      ctx.restore();

      if (typeof global.requestAnimationFrame === 'function') {
        rafId = global.requestAnimationFrame(frame);
      }
    }

    frame((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now());
    return {
      stop() {
        running = false;
        if (rafId != null && typeof global.cancelAnimationFrame === 'function') {
          try { global.cancelAnimationFrame(rafId); } catch (_) {}
        }
        rafId = null;
      },
    };
  }

  // ---------------------------------------------------------------------------
  // Fullscreen Pure Canvas Shooting-Star, One-by-One Spotlight & Summary Reveal
  // ---------------------------------------------------------------------------
  function closeCinema(invokeOnDone) {
    stopGachaPriorityRevealSfxIfActive();
    if (!activeSession) {
      if (typeof document !== 'undefined') {
        const hallBp = document.getElementById('ogc-hall-open-backpack-btn');
        if (hallBp) hallBp.id = 'ogc-open-backpack-btn';
      }
      return;
    }
    const sess = activeSession;
    activeSession = null;

    if (sess.timers) {
      sess.timers.forEach(t => clearTimeout(t));
      sess.timers = [];
    }
    if (sess.cinemaCtrl) sess.cinemaCtrl.stop();
    if (sess.spotBgCtrl) sess.spotBgCtrl.stop();
    if (sess.spotArtCtrl) sess.spotArtCtrl.stop();
    if (sess.spotKeyHandler && typeof document !== 'undefined') {
      try { document.removeEventListener('keydown', sess.spotKeyHandler); } catch (_) {}
      sess.spotKeyHandler = null;
    }
    if (sess.audio) sess.audio.stopAll();
    if (sess.overlay && sess.overlay.parentNode) {
      sess.overlay.parentNode.removeChild(sess.overlay);
    }
    if (typeof document !== 'undefined') {
      const hallBp = document.getElementById('ogc-hall-open-backpack-btn');
      if (hallBp) hallBp.id = 'ogc-open-backpack-btn';
    }
    restoreMapBgmIfIdle();
    if (invokeOnDone && sess.opts && typeof sess.opts.onDone === 'function') {
      try { sess.opts.onDone(sess.items); } catch (_) {}
    }
  }

  function playSummon(rawResults, opts = {}) {
    if (typeof document === 'undefined') return null;
    init();
    injectStyles();
    closeCinema(false);
    ensureJjkGachaBgmPlaying();

    const lang = getLang();
    const list = Array.isArray(rawResults) ? rawResults : (rawResults ? [rawResults] : []);
    if (list.length === 0) return null;

    // Broadcast claimed gacha rewards to Backpack when real pull (deduplicated with executeStandalonePull)
    if (!opts.isDemo && !opts._rewardsBroadcasted && !(Array.isArray(rawResults) && rawResults._oasisBroadcasted)) {
      broadcastGachaRewardsClaimed(list);
    }

    // Shift Hall backpack button ID temporarily while Cinema is mounted so #ogc-open-backpack-btn resolves to Cinema's active button
    const bgHallBpBtn = document.querySelector(`#${HALL_OVERLAY_ID} #ogc-open-backpack-btn`);
    if (bgHallBpBtn) bgHallBpBtn.id = 'ogc-hall-open-backpack-btn';

    const items = list.map((it, idx) => localizeItem(normalizePullItem(it, idx), lang));
    const highest = resolveHighestRarity(items);

    let variant = 'r';
    if (highest === 'SSR') {
      const explicitItem = items.find(it => it.rarity === 'SSR' && it.ssrVariant);
      if (opts.forceVariant) {
        const mappedForce = normalizeVariant(opts.forceVariant, '');
        variant = SSR_VARIANTS.includes(mappedForce) ? mappedForce : nextDeterministicSsrVariant();
      } else if (explicitItem && explicitItem.ssrVariant) {
        variant = normalizeVariant(explicitItem.ssrVariant, nextDeterministicSsrVariant());
      } else {
        variant = nextDeterministicSsrVariant();
      }
    } else if (highest === 'SR') {
      variant = 'sr';
    } else {
      variant = 'r';
    }

    const meta = localizeVariantMeta(VARIANT_META[variant] || VARIANT_META.r, lang);
    const playerCtx = getPlayerContext();
    const pityCount = Number.isFinite(Number(opts.pityCount)) ? Number(opts.pityCount) : playerCtx.pityCount;
    const pityMax = Number.isFinite(Number(opts.pityMax)) ? Number(opts.pityMax) : playerCtx.pityMax;
    const points = Number.isFinite(Number(opts.points)) ? Number(opts.points) : playerCtx.points;
    const singleCost = Number(opts.singleCost) || playerCtx.singleCost || MVP_SINGLE_COST;
    const tenCost = Number(opts.tenCost) || playerCtx.tenCost || MVP_TEN_COST;

    let blessingState = { ready: false, text: '', source: '' };
    let blessingDomUpdater = null;
    const firstSsr = items.find(it => it.rarity === 'SSR');
    if (firstSsr) {
      const instantFallback = pickLocalFallbackBlessing(variant, playerCtx.playerName, firstSsr.dispName || firstSsr.name);
      blessingState = { ready: true, text: instantFallback, source: 'curated' };
      fetchArkGachaBlessing({
        playerName: playerCtx.playerName,
        deptName: playerCtx.deptName,
        prizeName: firstSsr.name,
        prizeIcon: firstSsr.icon,
        rarity: 'SSR',
        variant,
        totalPulls: playerCtx.totalPulls,
        pityCount,
      }).then(res => {
        blessingState = { ready: true, text: res.text, source: res.source };
        if (typeof blessingDomUpdater === 'function') blessingDomUpdater(blessingState);
      }).catch(() => {});
    }

    const sessionTimers = [];
    function scheduleTimer(fn, ms) {
      const id = setTimeout(fn, ms);
      sessionTimers.push(id);
      return id;
    }

    // Pure CSS/Canvas theater overlay — ZERO external media/gacha/* files!
    const overlay = document.createElement('div');
    overlay.id = CINEMA_OVERLAY_ID;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', meta.dispTitle);

    const stage = document.createElement('div');
    stage.className = 'ogc-cinema-stage';

    const canvas = document.createElement('canvas');
    canvas.className = 'ogc-cinema-canvas';
    stage.appendChild(canvas);

    const pullPrompt = document.createElement('div');
    pullPrompt.className = 'ogc-pull-prompt';
    pullPrompt.innerHTML = `
      <span class="ogc-pull-prompt-main">${esc(pickTrilingual('✨ 轻触推开星光心愿之门！', '✨ Tap or Swipe to Open the Starlight Gate!', '✨ タップして星光ウィッシュゲートを開こう！', lang))}</span>
      <span class="ogc-pull-prompt-sub">${esc(pickTrilingual('向下滑动或轻点屏幕 · 迎接漫天流星与心愿好礼', 'Swipe down or tap · Unleash Shooting Stars & Wish Treasures', 'スワイプまたはタップで流星と特別ギフトを召喚', lang))}</span>
    `;
    stage.appendChild(pullPrompt);

    const calloutEl = document.createElement('div');
    calloutEl.className = `ogc-anime-callout${variant === 'sr' ? ' tier-sr' : ''}`;
    calloutEl.innerHTML = `
      <div class="ogc-callout-badge">${esc(meta.dispBadge)}</div>
      <div class="ogc-callout-title">${esc(meta.emoji)} ${esc(meta.dispTitle)}</div>
      <div class="ogc-callout-sub">${esc(meta.dispCalloutSub)}</div>
    `;
    stage.appendChild(calloutEl);

    const comicBannerEl = document.createElement('div');
    comicBannerEl.className = 'ogc-comic-banner';
    stage.appendChild(comicBannerEl);

    const skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.id = 'ogc-skip-to-summary-btn';
    skipBtn.className = 'ogc-skip-btn';
    skipBtn.textContent = pickTrilingual('跳过 ▸▸', 'Skip ▸▸', 'スキップ ▸▸', lang);

    overlay.appendChild(stage);
    overlay.appendChild(skipBtn);
    document.body.appendChild(overlay);

    const audio = createAudioEngine();
    // Phase flow: 'OPENING' -> 'SPOTLIGHT' (1-by-1 reveal) -> 'SUMMARY' (full grid)
    let stagePhase = 'OPENING';
    let spotlightIdx = 0;

    function cleanupSpotlightStage() {
      if (sess.spotBgCtrl) {
        sess.spotBgCtrl.stop();
        sess.spotBgCtrl = null;
      }
      if (sess.spotArtCtrl) {
        sess.spotArtCtrl.stop();
        sess.spotArtCtrl = null;
      }
      if (sess.spotKeyHandler && typeof document !== 'undefined') {
        try { document.removeEventListener('keydown', sess.spotKeyHandler); } catch (_) {}
        sess.spotKeyHandler = null;
      }
      const existingSpot = overlay.querySelector('#ogc-single-spotlight-stage');
      if (existingSpot && existingSpot.parentNode) existingSpot.parentNode.removeChild(existingSpot);
    }

    function enterSummaryGridStage(revealAllImmediately) {
      if (stagePhase === 'SUMMARY') return;
      stagePhase = 'SUMMARY';
      sessionTimers.forEach(t => clearTimeout(t));
      sessionTimers.length = 0;
      if (sess.cinemaCtrl) sess.cinemaCtrl.stop();
      cleanupSpotlightStage();
      stopGachaPriorityRevealSfxIfActive();
      if (skipBtn.parentNode) skipBtn.parentNode.removeChild(skipBtn);
      if (stage.parentNode) stage.remove();
      renderRevealStage(Boolean(revealAllImmediately));
    }

    function renderSingleCardSpotlightStage(startIdx = 0) {
      if (stagePhase === 'SUMMARY' || stagePhase === 'SPOTLIGHT') return;
      stagePhase = 'SPOTLIGHT';
      sessionTimers.forEach(t => clearTimeout(t));
      sessionTimers.length = 0;
      if (sess.cinemaCtrl) sess.cinemaCtrl.stop();
      audio.stopAll();
      if (stage.parentNode) stage.remove();

      skipBtn.textContent = pickTrilingual('跳过全部展示 ▸▸', 'Skip All ▸▸', '一括結果へ ▸▸', lang);
      spotlightIdx = clamp(startIdx, 0, items.length - 1);

      const spotEl = document.createElement('div');
      spotEl.id = 'ogc-single-spotlight-stage';
      spotEl.innerHTML = `
        <canvas class="ogc-spot-bg-canvas"></canvas>
        <div class="ogc-spot-impact-flash" id="ogc-spot-flash"></div>

        <div class="ogc-spot-top-progress">
          <div class="ogc-spot-count-badge" id="ogc-spot-count-badge"></div>
          <div class="ogc-spot-pips" id="ogc-spot-pips"></div>
        </div>

        <div class="ogc-spot-center-wrap" id="ogc-spot-center-wrap">
          <div class="ogc-spot-tarot-card" id="ogc-spot-tarot-card">
            <div class="ogc-spot-card-top" id="ogc-spot-card-top"></div>
            <div class="ogc-spot-art-frame">
              <canvas class="ogc-spot-art-canvas" id="ogc-spot-art-canvas"></canvas>
            </div>
            <div class="ogc-spot-card-foot">
              <div class="ogc-spot-card-title" id="ogc-spot-card-title"></div>
              <div class="ogc-spot-card-sub" id="ogc-spot-card-sub"></div>
            </div>
          </div>
          <div class="ogc-spot-dest-pill" id="ogc-spot-dest-pill"></div>
        </div>

        <div class="ogc-spot-controls">
          <div class="ogc-spot-btn-row" id="ogc-spot-btn-row">
            <button type="button" class="ogc-spot-next-btn" id="ogc-spot-next-btn"></button>
          </div>
          <div class="ogc-spot-tap-hint" id="ogc-spot-tap-hint">${esc(pickTrilingual('轻点屏幕任意处 / 按空格键揭晓下一张 · 右上角可跳过全部展示', 'Click anywhere / Space to advance · Skip All at top-right', '画面タップ / スペースキーで次へ・右上から一括開示可能', lang))}</div>
        </div>
      `;
      overlay.insertBefore(spotEl, skipBtn);

      const bgCvs = spotEl.querySelector('.ogc-spot-bg-canvas');
      const artCvs = spotEl.querySelector('#ogc-spot-art-canvas');
      const flashEl = spotEl.querySelector('#ogc-spot-flash');
      const countBadgeEl = spotEl.querySelector('#ogc-spot-count-badge');
      const pipsEl = spotEl.querySelector('#ogc-spot-pips');
      const centerWrapEl = spotEl.querySelector('#ogc-spot-center-wrap');
      const tarotCardEl = spotEl.querySelector('#ogc-spot-tarot-card');
      const cardTopEl = spotEl.querySelector('#ogc-spot-card-top');
      const cardTitleEl = spotEl.querySelector('#ogc-spot-card-title');
      const cardSubEl = spotEl.querySelector('#ogc-spot-card-sub');
      const destPillEl = spotEl.querySelector('#ogc-spot-dest-pill');
      const btnRowEl = spotEl.querySelector('#ogc-spot-btn-row');

      sess.spotBgCtrl = startSpotlightBackdropLoop(bgCvs, () => items[spotlightIdx]);
      sess.spotArtCtrl = startSpotlightCardArtLoop(artCvs, () => items[spotlightIdx]);

      function showSpotlightCardAt(idx) {
        spotlightIdx = clamp(idx, 0, items.length - 1);
        const cur = items[spotlightIdx];
        if (!cur) return;
        const rar = cur.rarity || 'R';
        const isLast = spotlightIdx >= items.length - 1;

        // Play studio-grade R/SR/SSR reveal MP3 + WebAudio harmonic signature!
        playCardRevealSfx(rar, audio);

        // Chromatic supernova flash on SSR / royal violet flash on SR / cyan glint on R
        if (flashEl) {
          flashEl.className = 'ogc-spot-impact-flash';
          void flashEl.offsetWidth;
          flashEl.className = `ogc-spot-impact-flash burst-${rar}`;
        }

        // Crisp Tarot card burst-in animation
        if (centerWrapEl) {
          centerWrapEl.classList.remove('card-enter');
          void centerWrapEl.offsetWidth;
          centerWrapEl.classList.add('card-enter');
        }

        if (tarotCardEl) {
          tarotCardEl.className = `ogc-spot-tarot-card tier-${rar}`;
        }

        const starsStr = '★'.repeat(cur.stars || (rar === 'SSR' ? 5 : rar === 'SR' ? 4 : 3));
        const spotCatPill = cur.petCategory ? renderPetCategoryPillHtml(cur.petCategory, false) : '';
        if (cardTopEl) {
          cardTopEl.innerHTML = `
            <span class="ogc-spot-rarity-pill tier-${esc(rar)}">${esc(starsStr)} ${esc(rar)}</span>
            ${spotCatPill}
            ${rar === 'SSR' ? '<span class="ogc-spot-new-tag">NEW!</span>' : `<span style="font-size:11px;font-weight:800;color:#CBD5E1">#${spotlightIdx + 1}</span>`}
          `;
        }
        if (cardTitleEl) {
          cardTitleEl.textContent = `${cur.icon || '✦'} ${cur.dispName || cur.name}`;
        }
        if (cardSubEl) {
          cardSubEl.textContent = cur.dispReward || cur.rewardText || '';
        }
        if (destPillEl) {
          destPillEl.textContent = getRewardDestinationLabel(cur, lang);
        }
        if (countBadgeEl) {
          countBadgeEl.textContent = pickTrilingual(
            `✦ 第 ${spotlightIdx + 1} / ${items.length} 张 ✦`,
            `✦ Card ${spotlightIdx + 1} / ${items.length} ✦`,
            `✦ ${spotlightIdx + 1} / ${items.length} 枚目 ✦`,
            lang
          );
        }
        if (pipsEl) {
          pipsEl.innerHTML = items.map((it, pIdx) => {
            const seenCls = pIdx <= spotlightIdx ? ` seen-${esc(it.rarity)}` : '';
            const curCls = pIdx === spotlightIdx ? ' current' : '';
            return `<span class="ogc-spot-pip${seenCls}${curCls}" title="#${pIdx + 1}"></span>`;
          }).join('');
        }

        if (btnRowEl) {
          const nextLabel = isLast
            ? pickTrilingual('✦ 查看全部总览 ▸', '✦ View Full Summary ▸', '✦ 結果一覧を見る ▸', lang)
            : pickTrilingual(`下一张 (${spotlightIdx + 2}/${items.length}) ▸`, `Next Card (${spotlightIdx + 2}/${items.length}) ▸`, `次のカード (${spotlightIdx + 2}/${items.length}) ▸`, lang);
          const unlimitedPts = isUnlimitedStarlight();
          const canAgainSingle = (typeof opts.onPullAgainSingle === 'function' || opts.isDemo) && (opts.isDemo || unlimitedPts || points >= singleCost);
          const canEquipNow = Boolean(cur && cur.outfitId && !opts.isDemo);
          const prefTab = resolvePreferredBackpackTabForItem(cur);
          btnRowEl.innerHTML = `
            ${canEquipNow ? `<button type="button" class="ogc-act-btn primary" id="ogc-spot-equip-now" style="background:linear-gradient(135deg,#10B981,#059669);border-color:#6EE7B7;color:#FFFFFF">👕 ${esc(pickTrilingual('立即穿上这件穿搭', 'Equip Outfit Now', '今すぐ着る', lang))}</button>` : ''}
            <button type="button" class="ogc-spot-next-btn" id="ogc-spot-next-btn">${esc(nextLabel)}</button>
            ${isLast && canAgainSingle ? `<button type="button" class="ogc-act-btn secondary" id="ogc-spot-again-btn">${esc(opts.isDemo ? pickTrilingual('🎬 再看一遍', '🎬 Replay', '🎬 もう一度', lang) : pickTrilingual('🔁 再抽一次', '🔁 Pull Again', '🔁 もう一度引く', lang))}</button>` : ''}
            ${isLast ? `<button type="button" class="ogc-open-backpack-btn" id="ogc-open-backpack-btn" data-gacha-close="1">${esc(pickTrilingual('🎒 打开背包查看/穿戴', '🎒 Open Backpack', '🎒 バッグで確認', lang))}</button>` : ''}
          `;

          const eqSpotBtn = btnRowEl.querySelector('#ogc-spot-equip-now');
          if (eqSpotBtn) {
            eqSpotBtn.addEventListener('click', (ev) => {
              ev.stopPropagation();
              if (equipGachaOutfitNow(cur)) {
                eqSpotBtn.textContent = pickTrilingual('✅ 已立即穿上！', '✅ Equipped!', '✅ 着用完了！', lang);
                eqSpotBtn.disabled = true;
              }
            });
          }
          const nextBtn = btnRowEl.querySelector('#ogc-spot-next-btn');
          if (nextBtn) {
            nextBtn.addEventListener('click', (ev) => {
              ev.stopPropagation();
              advanceSpotlight();
            });
          }
          const againBtn = btnRowEl.querySelector('#ogc-spot-again-btn');
          if (againBtn) {
            againBtn.addEventListener('click', (ev) => {
              ev.stopPropagation();
              if (opts.isDemo) {
                playDemoVariant(variant);
                return;
              }
              closeCinema(false);
              if (typeof opts.onPullAgainSingle === 'function') opts.onPullAgainSingle();
            });
          }
          const bpBtn = btnRowEl.querySelector('#ogc-open-backpack-btn');
          if (bpBtn) {
            bpBtn.addEventListener('click', (ev) => {
              ev.stopPropagation();
              openBackpackFromGacha(prefTab);
            });
          }
        }
      }

      function advanceSpotlight() {
        if (stagePhase !== 'SPOTLIGHT') return;
        if (spotlightIdx < items.length - 1) {
          showSpotlightCardAt(spotlightIdx + 1);
        } else {
          enterSummaryGridStage(true);
        }
      }

      spotEl.addEventListener('click', (ev) => {
        if (ev.target && typeof ev.target.closest === 'function' && ev.target.closest('button')) return;
        advanceSpotlight();
      });

      const onSpotKey = (ev) => {
        if (stagePhase !== 'SPOTLIGHT') return;
        if (ev.key === ' ' || ev.key === 'Enter' || ev.key === 'ArrowRight') {
          ev.preventDefault();
          ev.stopPropagation();
          advanceSpotlight();
        }
      };
      sess.spotKeyHandler = onSpotKey;
      document.addEventListener('keydown', onSpotKey);

      showSpotlightCardAt(spotlightIdx);
    }

    skipBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      audio.stopAll();
      stopGachaPriorityRevealSfxIfActive();
      enterSummaryGridStage(true);
    });

    function showCalloutCard() {
      calloutEl.classList.add('show');
    }

    const cinemaCtrl = startWorldTreeCinema(canvas, variant, {
      featuredSsrItem: firstSsr || null,
      onPullSnapped: (isGoldTell) => {
        pullPrompt.classList.add('hidden');
        audio.playRopePullSnap(isGoldTell);
      },
      tryEnterUnobstructedVideo: () => false,
      onEnterCanvasStory: () => {
        audio.playStoryScore(variant);
      },
      onShowCallout: () => {
        showCalloutCard();
      },
      onShowComicBanner: (txt) => {
        comicBannerEl.textContent = lang === 'ja'
          ? '🐶 会心逆転・5★黄金確定！'
          : (lang === 'en' ? '🐶 CORGI CRIT · 5★ GOLD!' : txt);
        comicBannerEl.classList.add('show');
      },
      onComplete: () => {
        if (items.length >= 1) {
          renderSingleCardSpotlightStage(0);
        } else {
          enterSummaryGridStage(true);
        }
      },
    });

    let ptrDown = false;
    let ptrStartY = 0;
    stage.addEventListener('pointerdown', (ev) => {
      if (cinemaCtrl.getPhase() !== 'WAITING_PULL') return;
      ptrDown = true;
      ptrStartY = ev.clientY || 0;
      cinemaCtrl.setPullStretch(0.18);
    });
    stage.addEventListener('pointermove', (ev) => {
      if (!ptrDown || cinemaCtrl.getPhase() !== 'WAITING_PULL') return;
      const dy = Math.max(0, (ev.clientY || 0) - ptrStartY);
      cinemaCtrl.setPullStretch(0.18 + clamp(dy / 75, 0, 0.82));
      if (dy >= 28) {
        ptrDown = false;
        cinemaCtrl.releaseDrag(true);
      }
    });
    stage.addEventListener('pointerup', () => {
      if (!ptrDown) return;
      ptrDown = false;
      cinemaCtrl.releaseDrag(true);
    });
    stage.addEventListener('pointercancel', () => {
      if (!ptrDown) return;
      ptrDown = false;
      cinemaCtrl.releaseDrag(false);
    });

    const sess = {
      overlay,
      cinemaCtrl,
      spotBgCtrl: null,
      spotArtCtrl: null,
      spotKeyHandler: null,
      audio,
      items,
      opts,
      variant,
      timers: sessionTimers,
      skip: () => {
        audio.stopAll();
        stopGachaPriorityRevealSfxIfActive();
        enterSummaryGridStage(true);
      },
      isRevealed: () => stagePhase === 'SUMMARY',
      getStagePhase: () => stagePhase,
      getSpotlightIndex: () => spotlightIdx,
    };
    activeSession = sess;

    function renderRevealStage(fastWave) {
      const ssrCount = items.filter(it => it.rarity === 'SSR').length;
      const srCount = items.filter(it => it.rarity === 'SR').length;
      const isSingle = items.length === 1;
      const unlimitedPts = isUnlimitedStarlight();
      const dispPoints = unlimitedPts ? '∞' : points;
      let selectedIdx = items.findIndex(it => it.rarity === 'SSR');
      if (selectedIdx < 0) selectedIdx = items.findIndex(it => it.rarity === 'SR');
      if (selectedIdx < 0) selectedIdx = 0;

      const headline = ssrCount > 0
        ? pickTrilingual(
            `✨ ${meta.dispTitle} · 惊喜收获 ${ssrCount} 件 5★ 臻藏大奖！`,
            `✨ ${meta.dispTitle} · Pulled ${ssrCount} × 5★ Grand Prize!`,
            `✨ ${meta.dispTitle}・5★特別賞を ${ssrCount} 個獲得！`,
            lang
          )
        : srCount > 0
          ? pickTrilingual(
              `✦ 星辉闪耀 · 收获 ${srCount} 件 4★ 限定穿搭 / 灵宠 / 礼券！`,
              `✦ Starlight Shimmer · Got ${srCount} × 4★ Exclusive Item!`,
              `✦ 星光きらめく・4★限定アイテムを ${srCount} 個獲得！`,
              lang
            )
          : pickTrilingual(
              '✦ 心愿达成 · 全部穿搭与园艺建材已同步至背包！',
              '✦ Wish Complete · All Items & Materials Synced to Backpack!',
              '✦ ウィッシュ完了・すべての報酬がバッグに同期されました！',
              lang
            );

      const revealEl = document.createElement('div');
      revealEl.id = 'ogc-reveal-stage';
      revealEl.className = 'ogc-reveal-stage';

      const cardsHtml = items.map((item, idx) => {
        const backEmoji = item.rarity === 'SSR' ? '🌟' : (item.rarity === 'SR' ? '✦' : '🍀');
        const backTitle = item.rarity === 'SSR'
          ? pickTrilingual('5★ SSR 璀璨金卡', '5★ SSR Prismatic', '5★ SSR 虹彩カード', lang)
          : (item.rarity === 'SR'
            ? pickTrilingual('4★ SR 星辉紫卡', '4★ SR Starlight', '4★ SR 星光カード', lang)
            : pickTrilingual('3★ R 暖心礼盒', '3★ R Cozy Gift', '3★ R ギフトカード', lang));
        const backHint = pickTrilingual('轻点翻牌', 'Tap to Flip', 'タップで開示', lang);
        const pillarHtml = (item.rarity === 'SSR' || item.rarity === 'SR')
          ? `<div class="ogc-light-pillar pillar-${esc(item.rarity)}"></div>`
          : '';
        const newBadgeHtml = item.rarity === 'SSR'
          ? `<span class="ogc-pp-new-badge">NEW</span>`
          : '';
        const instantFlipCls = fastWave ? ' flipped' : '';
        const frontArtHtml = item.artSrc
          ? `<div style="width:60px;height:60px;border-radius:10px;overflow:hidden;border:1.5px solid rgba(255,255,255,0.45);margin:2px auto 3px;box-shadow:0 3px 10px rgba(0,0,0,0.35);flex-shrink:0;"><img src="${esc(item.artSrc)}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;" /></div>`
          : `<div class="ogc-card-ico">${esc(item.icon)}</div>`;
        const cardCatPill = item.petCategory ? renderPetCategoryPillHtml(item.petCategory, true) : '';
        return `
          <button type="button" class="ogc-card-slot rarity-${esc(item.rarity)}${idx === selectedIdx ? ' selected' : ''}${instantFlipCls}" data-card-idx="${idx}">
            ${pillarHtml}
            ${newBadgeHtml}
            <div class="ogc-card-inner">
              <div class="ogc-card-face ogc-card-back">
                <div class="ogc-back-emblem">${backEmoji}</div>
                <div class="ogc-back-title">${esc(backTitle)}</div>
                <div class="ogc-back-hint">${esc(backHint)}</div>
              </div>
              <div class="ogc-card-face ogc-card-front">
                <span class="ogc-card-rarity">${esc(item.rarity)} · ${item.stars}★</span>
                ${cardCatPill}
                ${frontArtHtml}
                <div class="ogc-card-name">${esc(item.dispName || item.name)}</div>
                <span class="ogc-card-qty-bar">×1</span>
              </div>
            </div>
          </button>`;
      }).join('');

      const blessingTagLabel = variant === 'capybara'
        ? pickTrilingual('🍊 水豚大仙祝词', '🍊 Capybara Blessing', '🍊 カピバラ仙人の祝福', lang)
        : (variant === 'corgi_crit'
          ? pickTrilingual('🐶 小绿暴击祝词', '🐶 Corgi Crit Blessing', '🐶 シャオドゥの祝福', lang)
          : pickTrilingual('☕ 流星金杯祝词', '☕ Starlight Blessing', '☕ スターライト祝福', lang));

      const blessingHtml = firstSsr
        ? `<div class="ogc-blessing-banner${fastWave ? ' lit' : ''}" id="ogc-blessing-banner">
             <span class="ogc-blessing-tag">${esc(blessingTagLabel)}</span>
             <span id="ogc-blessing-text">${esc(blessingState.text)}</span>
           </div>`
        : '';

      const demoPill = opts.isDemo
        ? `<span class="ogc-meta-chip" style="border-color:#FACC15;color:#FEF08A">${esc(pickTrilingual('🎬 试映模式（0✨消耗）', '🎬 Free Preview (0✨)', '🎬 演出試写（0✨）', lang))}</span>`
        : '';

      const hasSingleAction = typeof opts.onPullAgainSingle === 'function' || opts.isDemo;
      const hasTenAction = typeof opts.onPullAgainTen === 'function' || opts.isDemo;
      const singleAgainDisabled = !opts.isDemo && !unlimitedPts && points < singleCost;
      const tenAgainDisabled = !opts.isDemo && !unlimitedPts && points < tenCost;
      const prevPityApprox = Math.max(0, pityCount - items.length);

      revealEl.innerHTML = `
        <div class="ogc-reveal-inner">
          <div class="ogc-reveal-header">
            <div class="ogc-reveal-meta">
              ${demoPill}
              <span class="ogc-meta-chip">${esc(headline)}</span>
            </div>
            <h2 class="ogc-pp-result-banner">${esc(pickTrilingual('抽卡结果', 'PULL RESULTS', 'ガチャ結果', lang))}</h2>
            <div class="ogc-reveal-meta">
              ${!isSingle ? `<button type="button" class="ogc-flip-all-btn" id="ogc-btn-flip-all"${fastWave ? ' style="display:none"' : ''}>${esc(pickTrilingual('⚡ 一键全翻开', '⚡ Flip All', '⚡ すべて開示', lang))}</button>` : ''}
              <span class="ogc-meta-chip">✦ ${esc(pickTrilingual(`星光：${dispPoints}`, `Starlight: ${dispPoints}`, `所持星光：${dispPoints}`, lang))}</span>
            </div>
          </div>
          ${blessingHtml}
          <div class="ogc-cards-grid${isSingle ? ' single-mode' : ''}" id="ogc-cards-grid">
            ${cardsHtml}
          </div>
          <div class="ogc-pp-result-ptbar">
            <span class="ogc-pp-result-ptlbl">${esc(pickTrilingual('抽卡保底进度', 'Gacha Pity Progress', 'ガチャ天井進捗', lang))}</span>
            <div class="ogc-pp-result-ptvals">
              <span>${prevPityApprox} ▸ <strong style="color:#FDE047">${pityCount}</strong> / ${pityMax}</span>
              <span style="color:#94A3B8;font-size:11px">${esc(pickTrilingual('70次必得5★大奖', '70 Hard Pity', '70連天井確定', lang))}</span>
            </div>
          </div>
          <div class="ogc-detail-box" id="ogc-detail-box"></div>
          <div class="ogc-reveal-actions">
            <button type="button" class="ogc-act-btn confirm" id="ogc-btn-done" data-gacha-close="1">${esc(opts.isDemo ? pickTrilingual('返回抽卡馆', 'Back to Gacha', 'ガチャTOPへ', lang) : pickTrilingual('返回卡池', 'Back to Banner', 'ガチャTOPへ', lang))}</button>
            <button type="button" class="ogc-open-backpack-btn" id="ogc-open-backpack-btn" data-gacha-close="1">${esc(pickTrilingual('🎒 打开背包查看已获奖励', '🎒 Open Backpack', '🎒 バッグで報酬を確認', lang))}</button>
            ${hasSingleAction ? `<button type="button" class="ogc-act-btn secondary" id="ogc-btn-again-single"${singleAgainDisabled ? ' disabled' : ''}>${esc(opts.isDemo ? pickTrilingual('🎬 再看一遍演出', '🎬 Replay Preview', '🎬 もう一度見る', lang) : pickTrilingual(`抽卡 1 次 (${unlimitedPts ? `${singleCost} · ∞` : `${singleCost}✨`})`, `1x Pull (${unlimitedPts ? `${singleCost} · ∞` : `${singleCost}✨`})`, `1回ガチャ (${unlimitedPts ? `${singleCost} · ∞` : `${singleCost}✨`})`, lang))}</button>` : ''}
            ${hasTenAction && !opts.isDemo ? `<button type="button" class="ogc-act-btn primary" id="ogc-btn-again-ten"${tenAgainDisabled ? ' disabled' : ''}>${esc(pickTrilingual(`抽卡 10 次 (${unlimitedPts ? `${tenCost} · ∞` : `${tenCost}✨`})`, `10x Pull (${unlimitedPts ? `${tenCost} · ∞` : `${tenCost}✨`})`, `10連ガチャ (${unlimitedPts ? `${tenCost} · ∞` : `${tenCost}✨`})`, lang))}</button>` : ''}
          </div>
        </div>
      `;

      overlay.appendChild(revealEl);

      blessingDomUpdater = (nextState) => {
        const txtEl = revealEl.querySelector('#ogc-blessing-text');
        if (txtEl && nextState && nextState.text) {
          txtEl.textContent = nextState.text;
        }
      };

      const blessingBannerEl = revealEl.querySelector('#ogc-blessing-banner');
      const flipAllBtn = revealEl.querySelector('#ogc-btn-flip-all');
      const cardEls = Array.from(revealEl.querySelectorAll('.ogc-card-slot'));
      const flippedSet = new Set();

      function flipCardAt(idx, silentSfx) {
        if (flippedSet.has(idx)) return;
        flippedSet.add(idx);
        const card = cardEls[idx];
        const it = items[idx];
        if (!card || !it) return;
        card.classList.remove('ssr-buildup');
        card.classList.add('flipped');
        if (!silentSfx) audio.playCardFlipSfx(it.rarity);
        if (it.rarity === 'SSR' && blessingBannerEl) {
          blessingBannerEl.classList.add('lit');
        }
        if (flippedSet.size >= items.length && flipAllBtn) {
          flipAllBtn.style.display = 'none';
        }
      }

      if (fastWave) {
        items.forEach((_, idx) => flippedSet.add(idx));
        audio.playCardFlipSfx(firstSsr ? 'SSR' : (srCount > 0 ? 'SR' : 'R'), 0.72);
      } else {
        let cursorDelay = 105;
        const stepMs = 95;
        items.forEach((it, idx) => {
          if (it.rarity === 'SSR') {
            const buildupAt = cursorDelay;
            scheduleTimer(() => {
              if (!flippedSet.has(idx) && cardEls[idx]) {
                cardEls[idx].classList.add('ssr-buildup');
              }
            }, buildupAt);
            cursorDelay += 220;
            const flipAt = cursorDelay;
            scheduleTimer(() => flipCardAt(idx, false), flipAt);
            cursorDelay += 160;
          } else {
            const flipAt = cursorDelay;
            scheduleTimer(() => flipCardAt(idx, false), flipAt);
            cursorDelay += stepMs;
          }
        });
      }

      if (flipAllBtn) {
        flipAllBtn.addEventListener('click', () => {
          items.forEach((_, idx) => flipCardAt(idx, idx > 0));
          audio.playCardFlipSfx(firstSsr ? 'SSR' : (srCount > 0 ? 'SR' : 'R'));
        });
      }

      const detailBox = revealEl.querySelector('#ogc-detail-box');
      let currentSelectedItem = items[selectedIdx] || items[0];
      function renderDetail(idx) {
        const it = items[idx] || items[0];
        if (!it || !detailBox) return;
        currentSelectedItem = it;
        const destStr = getRewardDestinationLabel(it, lang);
        const catPill = it.petCategory ? ` ${renderPetCategoryPillHtml(it.petCategory, false)}` : '';
        const thumbHtml = it.artSrc
          ? `<div style="width:52px;height:52px;border-radius:10px;overflow:hidden;border:2px solid #FACC15;flex-shrink:0;"><img src="${esc(it.artSrc)}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;" /></div>`
          : `<div class="ogc-detail-ico">${esc(it.icon)}</div>`;
        const canEquipOutfit = Boolean(it.outfitId && !opts.isDemo);
        const equipBtnHtml = canEquipOutfit
          ? `<div style="margin-top:7px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
               <button type="button" class="ogc-act-btn primary" id="ogc-detail-equip-now" style="padding:5px 14px;font-size:12.5px;background:linear-gradient(135deg,#10B981,#059669);border-color:#6EE7B7;color:#FFFFFF;">👕 ${esc(pickTrilingual('立即穿上这件穿搭', 'Equip Outfit Now', '今すぐ着る', lang))}</button>
               <button type="button" class="ogc-act-btn secondary" id="ogc-detail-goto-wardrobe" style="padding:5px 12px;font-size:12px;">🎒 ${esc(pickTrilingual('去背包时装页查看', 'Open Bag Outfits', 'バッグ衣装へ', lang))}</button>
             </div>`
          : '';
        detailBox.innerHTML = `
          ${thumbHtml}
          <div class="ogc-detail-body">
            <div class="ogc-detail-name">${esc(it.dispName || it.name)}${catPill} <span style="font-size:12px;color:#38BDF8;font-weight:800">[${esc(it.rarity)} · ${'★'.repeat(it.stars)} · ${esc(it.dispReward || it.rewardText)}]</span></div>
            <div style="margin-top:3px;font-size:12px;font-weight:900;color:#67E8F9;">${esc(destStr)}</div>
            <div class="ogc-detail-desc">${esc(it.dispDesc || it.desc)}</div>
            ${equipBtnHtml}
          </div>`;
        const eqBtn = detailBox.querySelector('#ogc-detail-equip-now');
        if (eqBtn) {
          eqBtn.addEventListener('click', () => {
            if (equipGachaOutfitNow(it)) {
              eqBtn.textContent = pickTrilingual('✅ 已立即穿在身上！', '✅ Equipped Now!', '✅ 着用中！', lang);
              eqBtn.disabled = true;
            }
          });
        }
        const gotoBtn = detailBox.querySelector('#ogc-detail-goto-wardrobe');
        if (gotoBtn) {
          gotoBtn.addEventListener('click', () => {
            openBackpackFromGacha('outfits');
          });
        }
      }
      renderDetail(selectedIdx);

      const grid = revealEl.querySelector('#ogc-cards-grid');
      if (grid) {
        grid.addEventListener('click', (ev) => {
          const card = ev.target.closest('.ogc-card-slot');
          if (!card) return;
          const idx = parseInt(card.getAttribute('data-card-idx'), 10);
          if (!Number.isFinite(idx) || idx < 0 || idx >= items.length) return;
          if (!flippedSet.has(idx)) {
            flipCardAt(idx, false);
          }
          grid.querySelectorAll('.ogc-card-slot.selected').forEach(el => el.classList.remove('selected'));
          card.classList.add('selected');
          renderDetail(idx);
        });
      }

      const btnBackpack = revealEl.querySelector('#ogc-open-backpack-btn');
      if (btnBackpack) {
        btnBackpack.addEventListener('click', () => {
          openBackpackFromGacha(resolvePreferredBackpackTabForItem(currentSelectedItem));
        });
      }

      const btnSingle = revealEl.querySelector('#ogc-btn-again-single');
      if (btnSingle) {
        btnSingle.addEventListener('click', () => {
          if (btnSingle.disabled) return;
          if (opts.isDemo) {
            playDemoVariant(variant);
            return;
          }
          closeCinema(false);
          if (typeof opts.onPullAgainSingle === 'function') opts.onPullAgainSingle();
        });
      }

      const btnTen = revealEl.querySelector('#ogc-btn-again-ten');
      if (btnTen) {
        btnTen.addEventListener('click', () => {
          if (btnTen.disabled) return;
          closeCinema(false);
          if (typeof opts.onPullAgainTen === 'function') opts.onPullAgainTen();
        });
      }

      const btnDone = revealEl.querySelector('#ogc-btn-done');
      if (btnDone) {
        btnDone.addEventListener('click', () => {
          closeCinema(true);
          refreshOpenHallModal();
        });
      }
    }

    return sess;
  }

  // ---------------------------------------------------------------------------
  // Quick Demo Preview (`playDemoVariant`) — Cleanly maps legacy aliases!
  // ---------------------------------------------------------------------------
  function playDemoVariant(variant) {
    const v = normalizeVariant(variant, 'capybara');
    const ctx = getPlayerContext();

    if (v === 'r') {
      const rPick = SHOWCASE_POOL.R[0];
      return playSummon([{ ...rPick }], { isDemo: true, points: ctx.points, pityCount: ctx.pityCount, pityMax: ctx.pityMax });
    }

    if (v === 'sr') {
      const results = [
        { ...SHOWCASE_POOL.SR[0] },
        { ...SHOWCASE_POOL.SR[2] },
        ...Array.from({ length: 8 }, (_, i) => ({ ...SHOWCASE_POOL.R[i % SHOWCASE_POOL.R.length], id: `demo_sr_r_${i}` })),
      ];
      return playSummon(results, { isDemo: true, points: ctx.points, pityCount: ctx.pityCount, pityMax: ctx.pityMax });
    }

    const ssrVariant = SSR_VARIANTS.includes(v) ? v : 'capybara';
    const ssrIdx = ssrVariant === 'capybara' ? 0 : (ssrVariant === 'corgi_crit' ? 1 : 2);
    const ssrItem = { ...(SHOWCASE_POOL.SSR[ssrIdx] || SHOWCASE_POOL.SSR[0]), ssrVariant };
    const results = [
      ssrItem,
      { ...SHOWCASE_POOL.SR[0] },
      { ...SHOWCASE_POOL.SR[2] },
      ...Array.from({ length: 7 }, (_, i) => ({ ...SHOWCASE_POOL.R[i % SHOWCASE_POOL.R.length], id: `demo_ssr_r_${i}` })),
    ];

    return playSummon(results, {
      isDemo: true,
      forceVariant: ssrVariant,
      points: ctx.points,
      pityCount: ctx.pityCount,
      pityMax: ctx.pityMax,
    });
  }

  // ---------------------------------------------------------------------------
  // Dedicated JJK Phantom Parade Starlight Gacha Arena (`openModal` / `open` / `openHallModal`)
  // ---------------------------------------------------------------------------
  function startHallBackdropLoop(canvas, getPoolKey, onPeriodicSync) {
    if (!canvas || typeof canvas.getContext !== 'function') {
      return { stop() {} };
    }
    let ctx = null;
    try { ctx = canvas.getContext('2d'); } catch (_) {}
    if (!ctx) return { stop() {} };

    let running = true;
    let rafId = null;
    const t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    let lastSyncMs = t0;

    const embers = Array.from({ length: 64 }, (_, i) => ({
      x: ((i * 73 + 11) % 100) / 100,
      y: ((i * 41 + 19) % 100) / 100,
      r: 1.3 + (i % 4) * 1.05,
      vy: 0.028 + (i % 5) * 0.012,
      drift: (i % 2 === 0 ? 1 : -1) * (0.012 + (i % 3) * 0.007),
      hue: ['#FDE047', '#38BDF8', '#E879F9', '#FB7185'][i % 4],
      phase: i * 0.65,
      isStar: i % 5 === 0,
    }));

    function drawHoloSsrPreviewCard(x, y, w, h, rot, titleTxt, iconGlyph, accentHex, tSec, artSrc) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);

      ctx.shadowColor = accentHex;
      ctx.shadowBlur = 18;
      const cardBg = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
      cardBg.addColorStop(0, 'rgba(30, 27, 75, 0.94)');
      cardBg.addColorStop(0.55, 'rgba(15, 23, 42, 0.96)');
      cardBg.addColorStop(1, 'rgba(49, 46, 129, 0.94)');
      ctx.fillStyle = cardBg;
      ctx.beginPath();
      traceRoundRect(ctx, -w / 2, -h / 2, w, h, 10);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Full-bleed bespoke artwork inside collector card
      const artImg = artSrc ? getGachaArtImage(artSrc) : null;
      if (artImg) {
        ctx.save();
        ctx.beginPath();
        traceRoundRect(ctx, -w / 2 + 3, -h / 2 + 3, w - 6, h - 6, 8);
        ctx.clip();
        const sc = Math.max((w - 6) / artImg.naturalWidth, (h - 6) / artImg.naturalHeight);
        const dw = artImg.naturalWidth * sc;
        const dh = artImg.naturalHeight * sc;
        ctx.drawImage(artImg, -dw / 2, -dh / 2 - 4, dw, dh);
        ctx.restore();
      } else {
        const innerGlow = ctx.createRadialGradient(0, -4, 4, 0, -4, w * 0.55);
        innerGlow.addColorStop(0, accentHex);
        innerGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.globalAlpha = 0.42;
        ctx.fillStyle = innerGlow;
        ctx.beginPath();
        ctx.arc(0, -4, w * 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.font = '30px "Apple Color Emoji", "Segoe UI Emoji", "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(iconGlyph, 0, -2);
      }

      // Prismatic foil border
      const borderGrad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
      borderGrad.addColorStop(0, '#FDE047');
      borderGrad.addColorStop(0.35, '#F9A8D4');
      borderGrad.addColorStop(0.7, '#38BDF8');
      borderGrad.addColorStop(1, '#FDE047');
      ctx.strokeStyle = borderGrad;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      traceRoundRect(ctx, -w / 2, -h / 2, w, h, 10);
      ctx.stroke();

      // Top 5★ header pill
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.beginPath();
      traceRoundRect(ctx, -w / 2 + 5, -h / 2 + 5, 62, 14, 5);
      ctx.fill();
      ctx.fillStyle = '#FDE047';
      ctx.font = '900 8.5px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('★★★★★ 5★', -w / 2 + 9, -h / 2 + 12);

      // Bottom title bar
      ctx.fillStyle = 'rgba(9, 13, 28, 0.88)';
      ctx.fillRect(-w / 2 + 3, h / 2 - 23, w - 6, 20);
      ctx.fillStyle = '#FFFBEB';
      ctx.font = '900 9.5px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(titleTxt, 0, h / 2 - 12);

      // Live animated diagonal holographic foil sheen sweep
      ctx.save();
      ctx.beginPath();
      traceRoundRect(ctx, -w / 2, -h / 2, w, h, 10);
      ctx.clip();
      const sheenX = -w + ((tSec * 0.65) % 1.8) * (w * 1.8);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.beginPath();
      ctx.moveTo(sheenX, -h);
      ctx.lineTo(sheenX + 20, -h);
      ctx.lineTo(sheenX - 28, h);
      ctx.lineTo(sheenX - 48, h);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.restore();
    }

    function drawOrbitingRuneSword(sx, sy, angleRad, scaleAmt, bladeHex) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(angleRad);
      ctx.scale(scaleAmt, scaleAmt);
      ctx.shadowColor = bladeHex;
      ctx.shadowBlur = 14;
      const bg = ctx.createLinearGradient(0, -34, 0, 16);
      bg.addColorStop(0, '#FFFFFF');
      bg.addColorStop(0.45, bladeHex);
      bg.addColorStop(1, '#1E1B4B');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(0, -36);
      ctx.lineTo(6.5, 8);
      ctx.lineTo(0, 16);
      ctx.lineTo(-6.5, 8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      // Golden crossguard
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(-11, 6, 22, 4);
      ctx.restore();
    }

    function tick(nowRaw) {
      if (!running) return;
      const now = Number.isFinite(nowRaw) ? nowRaw : Date.now();
      if (typeof onPeriodicSync === 'function' && now - lastSyncMs >= 240) {
        lastSyncMs = now;
        try { onPeriodicSync(); } catch (_) {}
      }

      const dpr = clamp((global.devicePixelRatio || 1), 1, 2);
      const cw = Math.max(320, canvas.clientWidth || 1120);
      const ch = Math.max(240, canvas.clientHeight || 680);
      if (canvas.width !== Math.floor(cw * dpr) || canvas.height !== Math.floor(ch * dpr)) {
        canvas.width = Math.floor(cw * dpr);
        canvas.height = Math.floor(ch * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      const t = (now - t0) / 1000;
      const poolKey = typeof getPoolKey === 'function' ? getPoolKey() : 'outfits';

      // 1) Deep Cursed-Astral Abyss & Cathedral Spotlight Gradient
      const cx = cw * 0.43;
      const cy = ch * 0.48;
      const bg = ctx.createRadialGradient(cx, cy - 20, 18, cx, cy, Math.max(cw, ch) * 0.82);
      if (poolKey === 'merch_voucher') {
        bg.addColorStop(0, '#4A1228');
        bg.addColorStop(0.38, '#220C2E');
        bg.addColorStop(1, '#05070E');
      } else if (poolKey === 'forge_pets') {
        bg.addColorStop(0, '#13315C');
        bg.addColorStop(0.42, '#1A103C');
        bg.addColorStop(1, '#05070E');
      } else {
        bg.addColorStop(0, '#2E1660');
        bg.addColorStop(0.40, '#121536');
        bg.addColorStop(1, '#05070E');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, cw, ch);

      // Volumetric golden-crimson heavenly spotlight cone from top
      const spotGrad = ctx.createLinearGradient(cx, 0, cx, ch * 0.92);
      spotGrad.addColorStop(0, 'rgba(253, 224, 71, 0.22)');
      spotGrad.addColorStop(0.48, 'rgba(232, 121, 249, 0.10)');
      spotGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = spotGrad;
      ctx.beginPath();
      ctx.moveTo(cx - 88, 0);
      ctx.lineTo(cx + 88, 0);
      ctx.lineTo(cx + 275, ch);
      ctx.lineTo(cx - 275, ch);
      ctx.closePath();
      ctx.fill();

      // 2) Rotating Cyan, Gold & Cursed-Magenta Radial God-Rays
      ctx.save();
      ctx.translate(cx, cy - 10);
      for (let i = 0; i < 40; i++) {
        const ang = (i / 40) * Math.PI * 2 + t * 0.09;
        const rIn = 52 + (i % 3) * 22;
        const rOut = Math.max(cw, ch) * 0.78;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * rIn, Math.sin(ang) * rIn);
        ctx.lineTo(Math.cos(ang + 0.026) * rOut, Math.sin(ang + 0.026) * rOut);
        ctx.lineTo(Math.cos(ang - 0.026) * rOut, Math.sin(ang - 0.026) * rOut);
        ctx.closePath();
        ctx.fillStyle = i % 3 === 0
          ? 'rgba(253, 224, 71, 0.055)'
          : (i % 3 === 1 ? 'rgba(56, 189, 248, 0.05)' : 'rgba(232, 121, 249, 0.048)');
        ctx.fill();
      }
      ctx.restore();

      // 3) Full-Bleed Illustrated Key-Visual Centerpiece per Banner + 4 Distinct Illustrated Collector Cards!
      const kvSrc = GACHA_BANNER_KV_ASSETS[poolKey] || GACHA_BANNER_KV_ASSETS.outfits;
      const kvImg = getGachaArtImage(kvSrc);
      if (kvImg) {
        ctx.save();
        const kvW = Math.min(cw * 0.56, 620);
        const kvH = Math.min(ch * 0.72, 430);
        const kvX = cx - kvW * 0.5;
        const kvY = cy - kvH * 0.5 - 12;
        ctx.shadowColor = poolKey === 'merch_voucher' ? 'rgba(244,114,182,0.55)' : (poolKey === 'forge_pets' ? 'rgba(56,189,248,0.55)' : 'rgba(250,204,21,0.55)');
        ctx.shadowBlur = 32;
        ctx.beginPath();
        traceRoundRect(ctx, kvX, kvY, kvW, kvH, 22);
        ctx.fillStyle = '#0F172A';
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.save();
        ctx.beginPath();
        traceRoundRect(ctx, kvX, kvY, kvW, kvH, 22);
        ctx.clip();
        const zoom = 1.03 + Math.sin(t * 1.1) * 0.02;
        const sc = Math.max(kvW / kvImg.naturalWidth, kvH / kvImg.naturalHeight) * zoom;
        const dw = kvImg.naturalWidth * sc;
        const dh = kvImg.naturalHeight * sc;
        ctx.drawImage(kvImg, cx - dw * 0.5, (kvY + kvH * 0.5) - dh * 0.5, dw, dh);
        const vig = ctx.createLinearGradient(0, kvY, 0, kvY + kvH);
        vig.addColorStop(0, 'rgba(15,23,42,0.12)');
        vig.addColorStop(0.7, 'rgba(15,23,42,0.06)');
        vig.addColorStop(1, 'rgba(9,13,28,0.68)');
        ctx.fillStyle = vig;
        ctx.fillRect(kvX, kvY, kvW, kvH);
        ctx.restore();
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        traceRoundRect(ctx, kvX, kvY, kvW, kvH, 22);
        ctx.stroke();
        ctx.restore();
      }

      // Elegant ribbon plaque above KV
      const ribbonTextByPool = {
        outfits: '✦ STARLIGHT COUTURE · 流光高定飞行霓裳 ✦',
        forge_pets: '✦ MULTI-CATEGORY 5★ PETS · 多品类 5★ SSR 灵宠直抽 ✦',
        merch_voucher: '✦ OASIS LIFESTYLE · 星光心意实物好礼 ✦',
        standard_all: '✦ WORLD TREE · 世界树万象常驻臻选 ✦',
      };
      ctx.save();
      ctx.translate(cx, cy - Math.min(ch * 0.36, 218));
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
      ctx.beginPath();
      traceRoundRect(ctx, -196, -16, 392, 32, 16);
      ctx.fill();
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.font = '900 13.5px "PingFang SC", Georgia, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FEF08A';
      ctx.fillText(ribbonTextByPool[poolKey] || ribbonTextByPool.outfits, 0, 0);
      ctx.restore();

      // 4 Distinct Illustrated Collector Cards tailored to EACH Banner!
      const previewCardsByPool = {
        outfits: [
          ['天鹅流光羽翼', '🪽', '#FDE047', GACHA_ITEMS.ssr_outfit_091.artSrc],
          ['极夜星河披风', '🌌', '#818CF8', GACHA_ITEMS.ssr_outfit_096.artSrc],
          ['云海青莲御剑', '🗡️', '#38BDF8', GACHA_ITEMS.ssr_outfit_101.artSrc],
          ['极光流影光翼', '✨', '#F472B6', GACHA_ITEMS.ssr_outfit_107.artSrc],
        ],
        forge_pets: [
          ['踏云小麒麟', '🐉', '#FACC15', GACHA_ITEMS.ssr_pet_qilin.artSrc],
          ['星穹独角兽', '🦄', '#C084FC', GACHA_ITEMS.ssr_pet_unicorn.artSrc],
          ['星核机械小柴', '🤖', '#38BDF8', GACHA_ITEMS.ssr_pet_cyber_shiba.artSrc],
          ['流光金毛大圣犬', '🐕', '#FB923C', GACHA_ITEMS.ssr_pet_golden_retriever.artSrc],
        ],
        merch_voucher: [
          ['降噪耳机礼券', '🎧', '#F472B6', GACHA_ITEMS.ssr_gift_headphones.artSrc],
          ['客制键盘礼券', '⌨️', '#38BDF8', GACHA_ITEMS.ssr_gift_keyboard.artSrc],
          ['手冲咖啡礼券', '☕', '#FBBF24', GACHA_ITEMS.sr_gift_coffee.artSrc],
          ['世界树托特包', '👜', '#34D399', GACHA_ITEMS.sr_gift_totebag.artSrc],
        ],
        standard_all: [
          ['世界树星冕服', '🌿', '#34D399', GACHA_ITEMS.ssr_outfit_108.artSrc],
          ['踏云小麒麟', '🐉', '#FACC15', GACHA_ITEMS.ssr_pet_qilin.artSrc],
          ['星核机械小柴', '🤖', '#38BDF8', GACHA_ITEMS.ssr_pet_cyber_shiba.artSrc],
          ['降噪耳机礼券', '🎧', '#F472B6', GACHA_ITEMS.ssr_gift_headphones.artSrc],
        ],
      };
      const cards4 = previewCardsByPool[poolKey] || previewCardsByPool.outfits;
      drawHoloSsrPreviewCard(cx - 216, cy - 78 + Math.sin(t * 1.6) * 7, 98, 134, -0.14, cards4[0][0], cards4[0][1], cards4[0][2], t, cards4[0][3]);
      drawHoloSsrPreviewCard(cx + 216, cy - 72 + Math.cos(t * 1.5) * 7, 98, 134, 0.14, cards4[1][0], cards4[1][1], cards4[1][2], t + 0.6, cards4[1][3]);
      drawHoloSsrPreviewCard(cx + 204, cy + 88 + Math.sin(t * 1.8 + 1) * 6, 94, 128, -0.09, cards4[2][0], cards4[2][1], cards4[2][2], t + 1.2, cards4[2][3]);
      drawHoloSsrPreviewCard(cx - 204, cy + 86 + Math.cos(t * 1.7 + 2) * 6, 94, 128, 0.10, cards4[3][0], cards4[3][1], cards4[3][2], t + 1.8, cards4[3][3]);

      // If KV image is still loading on very first frame, show gentle glowing astrolabe placeholder
      if (!kvImg) {
        ctx.save();
        ctx.translate(cx, cy - 6);
        drawSparkleStar(ctx, 0, 0, 28, t * 1.4, '#FDE047', 0.9);
        ctx.restore();
      }

      // 6) Rising Cursed-Astral Bloom Embers & 8-Point Stars
      embers.forEach((em) => {
        const py = ((em.y - t * em.vy) % 1 + 1) % 1;
        const px = ((em.x + Math.sin(t * 1.4 + em.phase) * em.drift) % 1 + 1) % 1;
        const alpha = 0.38 + 0.52 * Math.abs(Math.sin(t * 2.4 + em.phase));
        if (em.isStar) {
          drawSparkleStar(ctx, px * cw, py * ch, em.r * 3.0, t * 2 + em.phase, em.hue, alpha);
        } else {
          ctx.globalAlpha = alpha;
          ctx.fillStyle = em.hue;
          ctx.beginPath();
          ctx.arc(px * cw, py * ch, em.r, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      ctx.globalAlpha = 1;
      ctx.restore();

      if (typeof global.requestAnimationFrame === 'function') {
        rafId = global.requestAnimationFrame(tick);
      }
    }

    tick((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now());

    return {
      stop() {
        running = false;
        if (rafId != null && typeof global.cancelAnimationFrame === 'function') {
          try { global.cancelAnimationFrame(rafId); } catch (_) {}
        }
        rafId = null;
      },
    };
  }

  function resolveLiveHallPoints(opts) {
    const ctx = getPlayerContext();
    if (opts && typeof opts === 'object') {
      const desc = Object.getOwnPropertyDescriptor(opts, 'points');
      if (desc && typeof desc.get === 'function') {
        const v = Number(opts.points);
        if (Number.isFinite(v)) return Math.max(0, Math.floor(v));
      }
      if (desc && Number.isFinite(Number(desc.value))) {
        return Math.max(0, Math.floor(Number(desc.value)));
      }
    }
    return ctx.points;
  }

  function resolveLiveHallPity(opts) {
    const ctx = getPlayerContext();
    if (opts && typeof opts === 'object') {
      const desc = Object.getOwnPropertyDescriptor(opts, 'pityCount');
      if (desc && typeof desc.get === 'function') {
        const v = Number(opts.pityCount);
        if (Number.isFinite(v)) return Math.max(0, Math.floor(v));
      }
      if (desc && Number.isFinite(Number(desc.value))) {
        return Math.max(0, Math.floor(Number(desc.value)));
      }
    }
    return ctx.pityCount;
  }

  function closeHallModal() {
    stopGachaPriorityRevealSfxIfActive();
    if (typeof document === 'undefined') return;
    if (activeHallBgCtrl) {
      try { activeHallBgCtrl.stop(); } catch (_) {}
      activeHallBgCtrl = null;
    }
    activeHallSyncBalance = null;
    const existing = document.getElementById(HALL_OVERLAY_ID);
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    activeHallOpts = null;
    restoreMapBgmIfIdle();
  }

  function refreshOpenHallModal() {
    if (typeof document === 'undefined') return;
    if (!document.getElementById(HALL_OVERLAY_ID)) return;
    openHallModal(activeHallOpts || {});
  }

  function openHallModal(opts = {}) {
    if (typeof document === 'undefined') return null;
    init();
    injectStyles();
    closeHallModal();
    ensureJjkGachaBgmPlaying();
    activeHallOpts = opts;
    preloadAllGachaArtworks((opts && opts.poolKey) || activeHallPoolKey);

    const lang = getLang();
    const ctx = getPlayerContext();
    const unlimitedPts = isUnlimitedStarlight();
    const pityCount = resolveLiveHallPity(opts);
    const pityMax = Number.isFinite(Number(opts.pityMax)) ? Number(opts.pityMax) : (ctx.pityMax || MVP_PITY_MAX);
    const points = resolveLiveHallPoints(opts);
    const dispPoints = unlimitedPts ? '∞' : points;
    const singleCost = Number(opts.singleCost) || ctx.singleCost || MVP_SINGLE_COST;
    const tenCost = Number(opts.tenCost) || ctx.tenCost || MVP_TEN_COST;
    const singleDisabled = !unlimitedPts && points < singleCost;
    const tenDisabled = !unlimitedPts && points < tenCost;
    const remainPity = Math.max(1, pityMax - pityCount);
    const pityPct = clamp((pityCount / Math.max(1, pityMax)) * 100, 0, 100);
    const legendaryTickets = (global.DioramaState && typeof global.DioramaState.getLegendaryPetTickets === 'function')
      ? global.DioramaState.getLegendaryPetTickets()
      : 0;

    const POOL_CONFIGS = {
      outfits: {
        key: 'outfits',
        ico: '🪽',
        kicker: pickTrilingual('★ 飞行高定专题', '★ COUTURE SHOWCASE', '★ 飛行ドレス特集', lang),
        tabName: pickTrilingual('流光高定 · 霓裳心愿', 'Starlight Couture Wish', '流光ドレス・星光ウィッシュ', lang),
        tabFoot: pickTrilingual('5★飞行羽翼/御剑礼装专属池', '5★ Flying Couture Pool', '5★飛行衣装専用ガチャ', lang),
        logoKicker: pickTrilingual('★ 星光高定馆 · 飞行霓裳特选 ★', '★ STARLIGHT COUTURE ATELIER ★', '★ 星光オートクチュール特集 ★', lang),
        logoMain: pickTrilingual('流光羽翼 · 云海霓裳', 'DAWN WINGS & CLOUD SILK', '流光羽翼・雲海ドレス', lang),
        logoSub: 'EXCLUSIVE 5★ FLYING OUTFITS · v33.2',
        infoText: pickTrilingual(
          '本池专属产出 4 套 5★ 飞行高定礼服（天鹅流光羽翼 / 极夜星河披风 / 云海青莲御剑 / 极光流影套装），穿戴即可离地飞行漫步！',
          'Exclusively drops the 4 signature 5★ Flying Couture Outfits! Equip to levitate & glide across all maps!',
          '4種の5★飛行ドレス専用ガチャ！装備すると全マップで優雅に宙を舞いながら移動できます！',
          lang
        ),
        items: BANNER_POOLS_BY_KEY.outfits.SSR.slice(),
      },
      forge_pets: {
        key: 'forge_pets',
        ico: '🦊',
        kicker: pickTrilingual('★ 多品类灵宠直抽', '★ MULTI-CATEGORY PETS', '★ 多ジャンル霊獣ガチャ', lang),
        tabName: pickTrilingual('灵宠伙伴 · 直抽卡池', '5★ Spirit Pet Pull', '5★霊獣・直引きガチャ', lang),
        tabFoot: pickTrilingual('东方瑞兽/萌兽/星灵/机甲直抽', 'Mythic/Cozy/Astral/Mecha', '瑞獣・萌獣・星霊・メカ直出', lang),
        logoKicker: pickTrilingual('★ 绿洲灵宠馆 · 多品类 5★ SSR 灵宠直抽 ★', '★ OASIS MULTI-CATEGORY 5★ PETS ★', '★ オアシス多ジャンル5★霊獣館 ★', lang),
        logoMain: pickTrilingual('直抽多品类 5★ SSR 灵宠', 'DIRECT 5★ SPIRIT PET PULL', '5★ SSR 霊獣ダイレクトガチャ', lang),
        logoSub: '东方瑞兽 · 治愈萌兽 · 星灵奇幻 · 赛博机甲',
        infoText: pickTrilingual(
          '直抽多品类 5★ SSR 灵宠（东方瑞兽 / 治愈萌兽 / 星灵奇幻 / 赛博机甲），无繁琐换券！踏云小麒麟、锦鲤福神兽、星穹独角兽、晨曦凤凰雏、星核机械小柴、流光金毛大圣犬一抽直入灵宠编队！',
          'Direct-pull multi-category 5★ SSR pets (Oriental Mythic / Cozy Companion / Astral Fantasy / Cyber Mecha) — zero ticket hassle! Qilin, Koi, Unicorn, Phoenix, Mecha Shiba & Golden Retriever join your roster immediately!',
          '多ジャンルの5★ SSR霊獣（東洋瑞獣・癒やし萌獣・星霊幻想・サイバーメカ）をチケット不要で直接ガチャ！麒麟・錦鯉・ユニコーン・フェニックス・メカ柴・ゴールデンが即仲間入り！',
          lang
        ),
        items: BANNER_POOLS_BY_KEY.forge_pets.SSR.slice(0, 6),
      },
      merch_voucher: {
        key: 'merch_voucher',
        ico: '🎁',
        kicker: pickTrilingual('★ 70次抽卡保底', '★ 70-PULL GUARANTEE', '★ 70回天井確定', lang),
        tabName: pickTrilingual('星光心意 · 实物好礼', 'Oasis Lifestyle Gifts', '星光ギフト・実物引換券', lang),
        tabFoot: pickTrilingual('耳机/键盘/咖啡匿名兑换券', 'Headphones, Keyboard & Coffee', 'ヘッドホン・珈琲ギフト券', lang),
        logoKicker: pickTrilingual('★ 零工号匿名兑奖 · 70次必得大奖 ★', '★ ANONYMOUS REAL-WORLD GIFTS ★', '★ 完全匿名・実物ギフト特集 ★', lang),
        logoMain: pickTrilingual('星光心意 · 惊喜实物礼盒', 'OASIS LIFESTYLE VOUCHERS', '星光ライフスタイル好礼', lang),
        logoSub: 'HEADPHONES · KEYBOARD · COFFEE · TOTE',
        infoText: pickTrilingual(
          `本池专属产出「🎧 无线降噪耳机」「⌨️ 客制化机械键盘」「☕ 精品手冲咖啡」「👜 限定托特包」匿名实物礼券（还差 ${remainPity} 次必出 5★ 礼盒）！`,
          `Exclusively drops anonymous physical gift vouchers for Wireless Headphones, Custom Keyboard, Specialty Coffee & Tote Bag (${remainPity} pulls to 5★ pity)!`,
          `ワイヤレスヘッドホン・カスタムキーボード・珈琲・トートバッグの匿名実物引換券専用ガチャ（天井まであと ${remainPity} 回）！`,
          lang
        ),
        items: [
          GACHA_ITEMS.ssr_gift_headphones,
          GACHA_ITEMS.ssr_gift_keyboard,
          GACHA_ITEMS.sr_gift_coffee,
          GACHA_ITEMS.sr_gift_totebag,
        ],
      },
      standard_all: {
        key: 'standard_all',
        ico: '🌳',
        kicker: pickTrilingual('常驻抽卡池', 'STANDARD BANNER', '常設ガチャ', lang),
        tabName: pickTrilingual('世界树 · 万象常驻', 'World-Tree Treasury', '世界樹・万象コレクション', lang),
        tabFoot: pickTrilingual('星冕精灵华服 & 多品类 5★ 灵宠', 'Fairy Gown & 5★ Pets', '世界樹ドレス＆5★霊獣', lang),
        logoKicker: pickTrilingual('★ 绿洲世界树 · 四季常驻馆 ★', '★ OASIS WORLD-TREE TREASURY ★', '★ オアシス世界樹・常設館 ★', lang),
        logoMain: pickTrilingual('世界树 · 万象星辉抽卡', 'WORLD-TREE STARLIGHT GACHA', '世界樹・万象星光ガチャ', lang),
        logoSub: 'MONARCH FAIRY GOWN · 5★ PETS · VOUCHERS',
        infoText: pickTrilingual(
          '常驻收录镇馆「🌿 万象星冕精灵华服」、多品类 5★ 灵宠（踏云小麒麟 / 星穹独角兽 / 星核机械小柴 / 流光金毛大圣犬等）、精选飞行高定与实物耳机礼券，每次抽卡即刻入包！',
          'Features the signature 🌿 World-Tree Monarch Fairy Gown alongside multi-category 5★ pets (Qilin, Unicorn, Mecha Shiba, Golden Retriever), curated outfits & headphone vouchers!',
          '常設限定の「🌿世界樹フェアリー礼服」をはじめ、多ジャンル5★霊獣・人気衣装・実物ギフト券をバランスよく収録！',
          lang
        ),
        items: BANNER_POOLS_BY_KEY.standard_all.SSR.slice(0, 6),
      },
    };

    if (!POOL_CONFIGS[activeHallPoolKey]) activeHallPoolKey = 'outfits';
    const currentPool = POOL_CONFIGS[activeHallPoolKey];
    const localizedPoolItems = currentPool.items.filter(Boolean).map(it => localizeItem(it, lang));
    const firstHero = localizedPoolItems[0] || localizeItem(SHOWCASE_POOL.SSR[0], lang);

    const vCap = localizeVariantMeta(VARIANT_META.capybara, lang);
    const vCor = localizeVariantMeta(VARIANT_META.corgi_crit, lang);
    const vTeh = localizeVariantMeta(VARIANT_META.tehtaric, lang);

    const overlay = document.createElement('div');
    overlay.id = HALL_OVERLAY_ID;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', pickTrilingual('星光抽卡大厅', 'Starlight Gacha Hall', '星光ガチャホール', lang));

    const tabsHtml = Object.values(POOL_CONFIGS).map(p => `
      <button type="button" class="ogc-pp-banner-tab${p.key === activeHallPoolKey ? ' active' : ''}" data-pool="${esc(p.key)}">
        <span class="ogc-pp-diamond-ptr" aria-hidden="true"></span>
        <div class="ogc-pp-tab-art">
          <span class="ogc-pp-tab-ico">${esc(p.ico)}</span>
          <div class="ogc-pp-tab-titles">
            <div class="ogc-pp-tab-kicker">${esc(p.kicker)}</div>
            <div class="ogc-pp-tab-name">${esc(p.tabName)}</div>
          </div>
        </div>
        <div class="ogc-pp-tab-foot">${esc(p.tabFoot)}</div>
      </button>
    `).join('');

    const featuredChipsHtml = localizedPoolItems.map((it, idx) => `
      <button type="button" class="ogc-pp-feat-chip${idx === 0 ? ' active' : ''}" data-feat-idx="${idx}">
        <span>${esc(it.icon)}</span>
        <span>${esc(it.dispName)}</span>
        ${it.petCategory ? renderPetCategoryPillHtml(it.petCategory, true) : ''}
      </button>
    `).join('');

    overlay.innerHTML = `
      <div class="ogc-pp-shell">
        <canvas class="ogc-hall-bg-canvas" id="ogc-hall-bg-canvas"></canvas>

        <div class="ogc-pp-topbar">
          <div class="ogc-pp-title-plaque">
            <button type="button" class="ogc-pp-back-ico" id="ogc-hall-back-btn" data-gacha-close="1" aria-label="${esc(pickTrilingual('返回', 'Back', '戻る', lang))}">◁</button>
            <h2 class="ogc-pp-header-txt">${esc(pickTrilingual('星光抽卡馆', 'STARLIGHT GACHA', '星光ガチャ館', lang))}</h2>
          </div>

          <div class="ogc-pp-head-right">
            <button type="button" class="ogc-open-backpack-btn compact" id="${activeSession ? 'ogc-hall-open-backpack-btn' : 'ogc-open-backpack-btn'}" data-gacha-close="1">${esc(pickTrilingual('🎒 打开背包查看已获奖励', '🎒 Open Backpack', '🎒 バッグで報酬を確認', lang))}</button>
            <span class="ogc-balance-pill" id="ogc-hall-points">
              <span class="ogc-cube-gem" aria-hidden="true">✦</span>
              <span class="ogc-pts-val${unlimitedPts ? ' unlimited' : ''}" id="ogc-hall-points-val">${esc(dispPoints)}</span>
            </span>
            <button type="button" class="ogc-pp-metal-btn" id="ogc-hall-rates-btn">${esc(pickTrilingual('概率详情', 'Drop Rates', 'ガチャ詳細', lang))}</button>
            <button type="button" class="ogc-close-btn" id="ogc-hall-close" data-gacha-close="1" aria-label="${esc(pickTrilingual('关闭', 'Close', '閉じる', lang))}">✕</button>
          </div>
        </div>

        <div class="ogc-pp-body">
          <div class="ogc-pp-left-rail" role="tablist" aria-label="${esc(pickTrilingual('抽卡卡池切换', 'Banner Pools', 'ガチャ一覧', lang))}">
            ${tabsHtml}
          </div>

          <div class="ogc-pp-center-stage">
            <div class="ogc-pp-hero-caption">
              <div class="ogc-pp-ssr-nameplate">
                <span class="ogc-pp-ssr-glyph" id="ogc-pp-hero-rarity">${esc(firstHero.rarity)}</span>
                <span class="ogc-pp-hero-name" id="ogc-pp-hero-name">${esc(firstHero.icon)} ${esc(firstHero.dispName)}</span>
              </div>
              <div class="ogc-pp-featured-strip" id="ogc-pp-featured-strip">
                ${featuredChipsHtml}
              </div>
            </div>
          </div>

          <div class="ogc-pp-right-panel">
            <div class="ogc-pp-logo-block">
              <span class="ogc-pp-logo-kicker" id="ogc-pp-logo-kicker">${esc(currentPool.logoKicker)}</span>
              <h3 class="ogc-pp-logo-main" id="ogc-pp-logo-main">${esc(currentPool.logoMain)}</h3>
              <div class="ogc-pp-logo-sub" id="ogc-pp-logo-sub">${esc(currentPool.logoSub)}</div>
            </div>

            <div class="ogc-pp-info-box">
              <div class="ogc-pp-info-text" id="ogc-pp-info-text">${esc(currentPool.infoText)}</div>
              <div class="ogc-pp-preview-strip">
                <button type="button" class="ogc-pp-preview-pill" data-preview-variant="capybara" title="${esc(vCap.dispSub)}">🎬 ${esc(vCap.dispShort)}</button>
                <button type="button" class="ogc-pp-preview-pill" data-preview-variant="corgi_crit" title="${esc(vCor.dispSub)}">🎬 ${esc(vCor.dispShort)}</button>
                <button type="button" class="ogc-pp-preview-pill" data-preview-variant="tehtaric" title="${esc(vTeh.dispSub)}">🎬 ${esc(vTeh.dispShort)}</button>
              </div>
            </div>

            <div class="ogc-pp-cta-zone">
              <div class="ogc-pp-pull-row">
                <div class="ogc-pp-pull-col">
                  <button type="button" class="ogc-pp-pull-btn single" id="ogc-hall-pull-single"${singleDisabled ? ' disabled' : ''}>
                    <span class="ogc-pp-pull-label">${esc(pickTrilingual('抽卡 1 次', '1x Pull', '1回ガチャ', lang))}</span>
                    <span class="ogc-pp-pull-costbar">
                      <span class="ogc-cube-gem" aria-hidden="true">✦</span>
                      <span id="ogc-hall-single-cost-lbl">${esc(unlimitedPts ? `${singleCost} (∞)` : `${singleCost}✨`)}</span>
                    </span>
                  </button>
                </div>

                <div class="ogc-pp-pull-col">
                  <div class="ogc-pp-sr-ribbon">${esc(pickTrilingual('必出 4★SR 及以上！', '4★ SR+ Guaranteed!', '4★SR以上確定！', lang))}</div>
                  <button type="button" class="ogc-pp-pull-btn ten" id="ogc-hall-pull-ten"${tenDisabled ? ' disabled' : ''}>
                    <span class="ogc-pp-pull-label">${esc(pickTrilingual('抽卡 10 次', '10x Pull', '10連ガチャ', lang))}</span>
                    <span class="ogc-pp-pull-costbar">
                      <span class="ogc-cube-gem" aria-hidden="true">✦</span>
                      <span id="ogc-hall-ten-cost-lbl">${esc(unlimitedPts ? `${tenCost} (∞)` : `${tenCost}✨`)}</span>
                    </span>
                  </button>
                </div>
              </div>

              <div class="ogc-hall-warn" id="ogc-hall-warn"></div>

              <div class="ogc-pp-pity-strip">
                <div class="ogc-pp-pity-left">
                  <div class="ogc-pp-pity-text">
                    <span>🎯 ${esc(pickTrilingual('抽卡保底进度（70次必得5★大奖）', 'Gacha Pity (70 Guarantee)', 'ガチャ天井（70回確定）', lang))}</span>
                    <span class="ogc-pp-pity-num" id="ogc-hall-pity-num">${pityCount} / ${pityMax}</span>
                  </div>
                  <div class="ogc-pity-track">
                    <div class="ogc-pity-fill" id="ogc-hall-pity-fill" style="width:${pityPct.toFixed(1)}%"></div>
                  </div>
                </div>
                <button type="button" class="ogc-pp-metal-btn" id="ogc-hall-exchange-btn">${esc(pickTrilingual('提供一览', 'Lineup', '提供割合', lang))}</button>
              </div>
            </div>
          </div>
        </div>

        <div class="ogc-pp-rates-drawer" id="ogc-pp-rates-drawer" role="region" aria-label="${esc(pickTrilingual('提供概率与完整奖池', 'Drop Rates & Prize Lineup', '提供割合＆ラインナップ', lang))}">
          <div class="ogc-pp-rates-body">
            <div style="font-size:16px;font-weight:900;color:#FEF08A;border-bottom:1px solid #475569;padding-bottom:6px;">
              📜 ${esc(pickTrilingual('星光抽卡提供概率 & 完整奖池公示', 'Starlight Gacha Drop Rates & Full Lineup', '提供割合＆全ラインナップ詳細', lang))}
            </div>
            <div>
              <strong style="color:#67E8F9">■ 5★ SSR（合算 2.0% · 70抽硬保底必出实物礼券）：</strong><br/>
              ${esc(pickTrilingual('5★ 实物小周边礼券 0.6%（58抽起概率递增，70抽硬保底必出匿名码 OASIS-GIFT-XXXX） · 5★ 流光高定礼装 / 多品类 5★ 灵宠（东方瑞兽 / 治愈萌兽 / 星灵奇幻 / 赛博机甲）1.4%', '5★ Physical Merch Voucher 0.6% (70-pull hard pity) · 5★ Legendary Outfits / Multi-Category 5★ Pets 1.4%', '5★ 実物グッズ券 0.6%（70連天井確定）・5★ 伝説衣装 / 5★霊獣ペット 1.4%', lang))}<br/>
              <span style="color:#CBD5E1">${SHOWCASE_POOL.SSR.map(x => `${esc(x.icon)} ${esc(localizeItem(x, lang).dispName)}`).join(' · ')}</span>
            </div>
            <div>
              <strong style="color:#FDE047">■ 4★ SR（15.0% · 十连抽卡必出1件以上）：</strong><br/>
              <span style="color:#CBD5E1">${SHOWCASE_POOL.SR.map(x => `${esc(x.icon)} ${esc(localizeItem(x, lang).dispName)}`).join(' · ')}</span>
            </div>
            <div>
              <strong style="color:#94A3B8">■ 3★ R（83.0%）：</strong><br/>
              <span style="color:#CBD5E1">${SHOWCASE_POOL.R.map(x => `${esc(x.icon)} ${esc(localizeItem(x, lang).dispName)}`).join(' · ')}</span>
            </div>
          </div>
          <div style="display:flex;justify-content:center;">
            <button type="button" class="ogc-pp-ivory-btn" id="ogc-hall-rates-close">${esc(pickTrilingual('关闭', 'Close', '閉じる', lang))}</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const warnEl = overlay.querySelector('#ogc-hall-warn');
    function showWarn(msg) {
      if (warnEl) warnEl.textContent = msg || '';
    }

    const btnSingle = overlay.querySelector('#ogc-hall-pull-single');
    const btnTen = overlay.querySelector('#ogc-hall-pull-ten');
    const ptsValEl = overlay.querySelector('#ogc-hall-points-val');
    const singleCostLblEl = overlay.querySelector('#ogc-hall-single-cost-lbl');
    const tenCostLblEl = overlay.querySelector('#ogc-hall-ten-cost-lbl');
    const ticketsValEl = overlay.querySelector('#ogc-hall-tickets-val');
    const pityNumEl = overlay.querySelector('#ogc-hall-pity-num');
    const pityFillEl = overlay.querySelector('#ogc-hall-pity-fill');

    function syncLiveHallState() {
      const liveUnlimited = isUnlimitedStarlight();
      const livePts = resolveLiveHallPoints(activeHallOpts || opts);
      const livePity = resolveLiveHallPity(activeHallOpts || opts);
      const liveDisp = liveUnlimited ? '∞' : String(livePts);
      if (ptsValEl) {
        if (ptsValEl.textContent !== liveDisp) ptsValEl.textContent = liveDisp;
        ptsValEl.classList.toggle('unlimited', liveUnlimited);
      }
      if (singleCostLblEl) {
        singleCostLblEl.textContent = liveUnlimited ? `${singleCost} (∞)` : `${singleCost}✨`;
      }
      if (tenCostLblEl) {
        tenCostLblEl.textContent = liveUnlimited ? `${tenCost} (∞)` : `${tenCost}✨`;
      }
      if (btnSingle) btnSingle.disabled = !liveUnlimited && livePts < singleCost;
      if (btnTen) btnTen.disabled = !liveUnlimited && livePts < tenCost;
      if (pityNumEl) pityNumEl.textContent = `${livePity} / ${pityMax}`;
      if (pityFillEl) {
        const pct = clamp((livePity / Math.max(1, pityMax)) * 100, 0, 100);
        pityFillEl.style.width = `${pct.toFixed(1)}%`;
      }
      if (ticketsValEl && global.DioramaState && typeof global.DioramaState.getLegendaryPetTickets === 'function') {
        ticketsValEl.textContent = String(global.DioramaState.getLegendaryPetTickets());
      }
    }
    activeHallSyncBalance = syncLiveHallState;

    const bgCanvas = overlay.querySelector('#ogc-hall-bg-canvas');
    activeHallBgCtrl = startHallBackdropLoop(bgCanvas, () => activeHallPoolKey, syncLiveHallState);

    overlay.addEventListener('click', (ev) => {
      if (ev.target === overlay) closeHallModal();
    });

    const closeBtn = overlay.querySelector('#ogc-hall-close');
    const backBtn = overlay.querySelector('#ogc-hall-back-btn');
    const hallBackpackBtn = overlay.querySelector('.ogc-open-backpack-btn');
    if (closeBtn) closeBtn.addEventListener('click', closeHallModal);
    if (backBtn) backBtn.addEventListener('click', closeHallModal);
    if (hallBackpackBtn) {
      hallBackpackBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        openBackpackFromGacha();
      });
    }

    // Rates & Lineup Drawer toggles
    const ratesDrawer = overlay.querySelector('#ogc-pp-rates-drawer');
    const ratesOpenBtn = overlay.querySelector('#ogc-hall-rates-btn');
    const exchangeBtn = overlay.querySelector('#ogc-hall-exchange-btn');
    const ratesCloseBtn = overlay.querySelector('#ogc-hall-rates-close');
    if (ratesOpenBtn && ratesDrawer) {
      ratesOpenBtn.addEventListener('click', () => ratesDrawer.classList.toggle('open'));
    }
    if (exchangeBtn && ratesDrawer) {
      exchangeBtn.addEventListener('click', () => ratesDrawer.classList.add('open'));
    }
    if (ratesCloseBtn && ratesDrawer) {
      ratesCloseBtn.addEventListener('click', () => ratesDrawer.classList.remove('open'));
    }

    // Left Rail Pool Tab Switching + Center Featured Item Switching
    const heroRarityEl = overlay.querySelector('#ogc-pp-hero-rarity');
    const heroNameEl = overlay.querySelector('#ogc-pp-hero-name');
    const featStripEl = overlay.querySelector('#ogc-pp-featured-strip');
    const logoKickerEl = overlay.querySelector('#ogc-pp-logo-kicker');
    const logoMainEl = overlay.querySelector('#ogc-pp-logo-main');
    const logoSubEl = overlay.querySelector('#ogc-pp-logo-sub');
    const infoTextEl = overlay.querySelector('#ogc-pp-info-text');

    function bindFeaturedChipClicks(itemsForPool) {
      if (!featStripEl) return;
      featStripEl.querySelectorAll('.ogc-pp-feat-chip').forEach(chip => {
        chip.addEventListener('click', () => {
          const idx = parseInt(chip.getAttribute('data-feat-idx'), 10) || 0;
          const picked = itemsForPool[idx] || itemsForPool[0];
          if (!picked) return;
          featStripEl.querySelectorAll('.ogc-pp-feat-chip').forEach(c => c.classList.remove('active'));
          chip.classList.add('active');
          if (heroRarityEl) heroRarityEl.textContent = picked.rarity;
          if (heroNameEl) heroNameEl.textContent = `${picked.icon} ${picked.dispName}`;
        });
      });
    }
    bindFeaturedChipClicks(localizedPoolItems);

    overlay.querySelectorAll('.ogc-pp-banner-tab').forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        const nextKey = tabBtn.getAttribute('data-pool');
        const cfg = POOL_CONFIGS[nextKey];
        if (!cfg) return;
        activeHallPoolKey = nextKey;
        preloadAllGachaArtworks(nextKey);
        overlay.querySelectorAll('.ogc-pp-banner-tab').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-pool') === nextKey);
        });
        if (logoKickerEl) logoKickerEl.textContent = cfg.logoKicker;
        if (logoMainEl) logoMainEl.textContent = cfg.logoMain;
        if (logoSubEl) logoSubEl.textContent = cfg.logoSub;
        if (infoTextEl) infoTextEl.textContent = cfg.infoText;
        const poolItems = cfg.items.filter(Boolean).map(it => localizeItem(it, lang));
        const topIt = poolItems[0];
        if (topIt) {
          if (heroRarityEl) heroRarityEl.textContent = topIt.rarity;
          if (heroNameEl) heroNameEl.textContent = `${topIt.icon} ${topIt.dispName}`;
        }
        if (featStripEl) {
          featStripEl.innerHTML = poolItems.map((it, idx) => `
            <button type="button" class="ogc-pp-feat-chip${idx === 0 ? ' active' : ''}" data-feat-idx="${idx}">
              <span>${esc(it.icon)}</span>
              <span>${esc(it.dispName)}</span>
              ${it.petCategory ? renderPetCategoryPillHtml(it.petCategory, true) : ''}
            </button>
          `).join('');
          bindFeaturedChipClicks(poolItems);
        }
      });
    });

    overlay.querySelectorAll('[data-preview-variant]').forEach(btn => {
      btn.addEventListener('click', () => {
        const v = btn.getAttribute('data-preview-variant');
        playDemoVariant(v);
      });
    });

    function triggerPull(count) {
      showWarn('');
      syncLiveHallState();
      const customFn = count === 10
        ? (opts.onPullTen || opts.onPullAgainTen)
        : (opts.onPullSingle || opts.onPullAgainSingle);

      if (typeof customFn === 'function') {
        customFn(count);
        syncLiveHallState();
        return;
      }

      const res = executeStandalonePull(count, { ...(opts || {}), poolKey: activeHallPoolKey });
      if (!res.ok) {
        showWarn(res.reason);
        syncLiveHallState();
        return;
      }

      // Only mutate explicit static overrides when DioramaState is absent
      const staticOverrideDesc = opts && Object.getOwnPropertyDescriptor(opts, 'points');
      if (!global.DioramaState && staticOverrideDesc && Number.isFinite(Number(staticOverrideDesc.value))) {
        opts = { ...opts, points: res.nextPoints, pityCount: res.nextPityCount, pityMax: res.pityMax };
        activeHallOpts = opts;
      }
      syncLiveHallState();

      const summonOpts = {
        points: res.nextPoints,
        pityCount: res.nextPityCount,
        pityMax: res.pityMax,
        singleCost,
        tenCost,
        onPullAgainSingle: () => triggerPull(1),
        onPullAgainTen: () => triggerPull(10),
        onDone: () => {
          if (typeof opts.onDone === 'function') opts.onDone(res.results);
          if (document.getElementById(HALL_OVERLAY_ID)) {
            openHallModal(activeHallOpts || opts);
          }
        },
      };
      playSummon(res.results, summonOpts);
    }

    if (btnSingle) {
      btnSingle.addEventListener('click', () => {
        if (btnSingle.disabled) return;
        triggerPull(1);
      });
    }
    if (btnTen) {
      btnTen.addEventListener('click', () => {
        if (btnTen.disabled) return;
        triggerPull(10);
      });
    }

    return overlay;
  }

  // ---------------------------------------------------------------------------
  // Item 3: `📜 传说级宠物自制券` Source-Code Forge (`openLegendaryPetForgeModal`)
  // ---------------------------------------------------------------------------
  let forgePreviewAnimTimer = null;
  const MODAL_BONUS_TICKET_LS_KEY = 'oasis_legendary_modal_bonus_claimed_v1';

  const SAMPLE_SASUKE_CODE = [
    '# uchiha_lightning_engine.py — 雷遁与瞳力高并发调度核心',
    'class UchihaSasukeAgent:',
    '    def __init__(self, eyes="Rinnegan+Sharingan", chakra=9999):',
    '        self.eyes = eyes',
    '        self.chakra = chakra',
    '',
    '    async def cast_chidori_raikiri(self, target):',
    '        """千鸟·雷切高速突刺"""',
    '        return {"skill": "千鸟·黑闪雷切", "crit": 1.45, "target": target}',
    '',
    '    async def summon_susanoo_aegis(self):',
    '        """完全体须佐能乎护园结界"""',
    '        return {"shield": "紫电须佐能乎", "amenotejikara": True}',
  ].join('\n');

  function extractCodeSoulIdentifiers(codeText, fileName) {
    const src = String(codeText || '');
    const fnMatches = [];
    const re = /\b(?:def|function|class|struct|interface|const|func)\s+([A-Za-z_][A-Za-z0-9_]{2,28})/g;
    let m;
    while ((m = re.exec(src)) && fnMatches.length < 6) {
      if (!['init', '__init__', 'main', 'render', 'return', 'constructor'].includes(m[1])) {
        fnMatches.push(m[1]);
      }
    }
    const ext = String(fileName || '').split('.').pop().toLowerCase();
    const langTag = {
      py: 'Python 灵脉', js: 'JS 星核', ts: 'TS 圣律', go: 'Go 协程',
      java: 'JVM 重装', cpp: 'C++ 剑意', rs: 'Rust 铁壁', md: '秘卷真言', zip: '压缩圣典',
    }[ext] || '源码星魂';
    return { identifiers: fnMatches, langTag, locCount: Math.max(1, src.split(/\r?\n/).length) };
  }

  function extractCleanPetPromptName(rawInput, fallbackFileName) {
    if (global.DioramaAI && typeof global.DioramaAI.extractCleanCharacterOrPetName === 'function') {
      try {
        const cleaned = global.DioramaAI.extractCleanCharacterOrPetName(rawInput, fallbackFileName);
        if (cleaned && String(cleaned).trim()) return String(cleaned).trim();
      } catch (_) {}
    }
    const base = String(rawInput || fallbackFileName || '').trim();
    const stripped = base
      .replace(/\.(zip|tar|gz|py|js|ts|tsx|jsx|go|java|rs|cpp|c|md|json|txt)$/gi, '')
      .replace(/[-_](main|master|dev|v\d+(?:\.\d+)*|release|final|bundle|archive|src)$/gi, '')
      .replace(/[_\s]+/g, ' ')
      .trim();
    return stripped.slice(0, 28) || '星界源码神宠';
  }

  async function extractZipBundleFallbackLocal(file) {
    let ab = null;
    if (file && typeof file.arrayBuffer === 'function') {
      ab = await file.arrayBuffer();
    } else if (typeof FileReader === 'function') {
      ab = await new Promise((resolve) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result || null);
        r.onerror = () => resolve(null);
        r.readAsArrayBuffer(file);
      });
    }
    if (!ab || !ab.byteLength) return null;

    const u8 = new Uint8Array(ab);
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    const dec = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8', { fatal: false }) : null;
    const len = u8.length;
    const entries = [];
    const localOffsets = new Map();

    // Scan Local File Headers + Central Directory
    let pos = 0;
    while (pos + 30 <= len && entries.length < 120) {
      if (dv.getUint32(pos, true) !== 0x04034b50) {
        pos += 1;
        while (pos + 4 <= len && (u8[pos] !== 0x50 || u8[pos + 1] !== 0x4b || u8[pos + 2] !== 0x03 || u8[pos + 3] !== 0x04)) pos += 1;
        continue;
      }
      const method = dv.getUint16(pos + 8, true);
      const compSize = dv.getUint32(pos + 18, true);
      const nameLen = dv.getUint16(pos + 26, true);
      const extraLen = dv.getUint16(pos + 28, true);
      const dataStart = pos + 30 + nameLen + extraLen;
      if (pos + 30 + nameLen > len) break;
      const entryName = dec ? dec.decode(u8.subarray(pos + 30, pos + 30 + nameLen)) : '';
      if (entryName && !entryName.endsWith('/') && !entryName.startsWith('__MACOSX/') && !/(^|\/)\.DS_Store$/i.test(entryName)) {
        entries.push(entryName);
        localOffsets.set(entryName, { method, compSize, dataStart });
      }
      pos = compSize > 0 && dataStart + compSize <= len ? dataStart + compSize : dataStart + 1;
    }

    let cpos = Math.max(0, len - Math.min(len, 262144));
    while (cpos + 46 <= len) {
      if (u8[cpos] === 0x50 && u8[cpos + 1] === 0x4b && u8[cpos + 2] === 0x01 && u8[cpos + 3] === 0x02) {
        const method = dv.getUint16(cpos + 10, true);
        const compSize = dv.getUint32(cpos + 20, true);
        const nameLen = dv.getUint16(cpos + 28, true);
        const extraLen = dv.getUint16(cpos + 30, true);
        const commentLen = dv.getUint16(cpos + 32, true);
        const localHdrOffset = dv.getUint32(cpos + 42, true);
        if (cpos + 46 + nameLen <= len) {
          const entryName = dec ? dec.decode(u8.subarray(cpos + 46, cpos + 46 + nameLen)) : '';
          if (entryName && !entryName.endsWith('/') && !entryName.startsWith('__MACOSX/') && !/(^|\/)\.DS_Store$/i.test(entryName)) {
            if (!entries.includes(entryName)) entries.push(entryName);
            if (localHdrOffset + 30 <= len && dv.getUint32(localHdrOffset, true) === 0x04034b50) {
              const lNameLen = dv.getUint16(localHdrOffset + 26, true);
              const lExtraLen = dv.getUint16(localHdrOffset + 28, true);
              localOffsets.set(entryName, { method, compSize, dataStart: localHdrOffset + 30 + lNameLen + lExtraLen });
            }
          }
        }
        cpos += 46 + nameLen + extraLen + commentLen;
      } else {
        cpos += 1;
      }
    }

    const decompressBytes = async (entryName, maxBytes = 65536) => {
      const info = localOffsets.get(entryName);
      if (!info || info.compSize <= 0 || info.compSize > 524288 || info.dataStart + info.compSize > len) return null;
      const slice = u8.subarray(info.dataStart, info.dataStart + info.compSize);
      if (info.method === 0) return slice.subarray(0, maxBytes);
      if (info.method === 8 && typeof DecompressionStream === 'function' && typeof Response === 'function') {
        try {
          const stream = new Blob([slice]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
          const out = await new Response(stream).arrayBuffer();
          return new Uint8Array(out).subarray(0, maxBytes);
        } catch (_) {}
      }
      return null;
    };

    const bytesToB64 = (bytes) => {
      if (!bytes || !bytes.length) return '';
      let bin = '';
      for (let i = 0; i < bytes.length; i += 4096) {
        bin += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, Math.min(bytes.length, i + 4096))));
      }
      if (typeof btoa === 'function') return btoa(bin);
      if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
      return '';
    };

    const codeCandidates = entries
      .filter(n => /\.(py|js|ts|tsx|jsx|go|java|rs|cpp|c|md|json|txt)$/i.test(n) && !/node_modules|package-lock/i.test(n))
      .slice(0, 6);
    const files = [];
    for (let i = 0; i < codeCandidates.length; i++) {
      const bytes = await decompressBytes(codeCandidates[i], 24576);
      if (bytes && bytes.length && dec) {
        const txt = dec.decode(bytes).replace(/\u0000/g, '').trim();
        if (txt) files.push({ path: codeCandidates[i], text: txt.slice(0, 2200) });
      }
    }

    const imgCandidates = entries.filter(n => /\.(png|webp|gif|jpe?g|svg)$/i.test(n)).slice(0, 3);
    const spriteDataUrls = [];
    for (let i = 0; i < imgCandidates.length; i++) {
      const bytes = await decompressBytes(imgCandidates[i], 98304);
      if (!bytes || !bytes.length) continue;
      const extM = imgCandidates[i].toLowerCase().match(/\.(png|webp|gif|jpe?g|svg)$/);
      const ext = extM ? extM[1] : 'png';
      const mime = ext === 'svg' ? 'image/svg+xml' : (ext === 'webp' ? 'image/webp' : (ext === 'gif' ? 'image/gif' : (ext.startsWith('jp') ? 'image/jpeg' : 'image/png')));
      const b64 = bytesToB64(bytes);
      if (b64) spriteDataUrls.push(`data:${mime};base64,${b64}`);
    }

    const headerSummary = `# 📦 ZIP 源码压缩包解析摘要：《${file.name || 'bundle.zip'}》 (共 ${entries.length} 个文件，已提取 ${files.length} 个核心源码文件)`;
    const codeSections = files.map((f, idx) => `# --- [${idx + 1}] ${f.path} ---\n${f.text}`).join('\n\n');
    const combinedCode = `${headerSummary}\n# 目录清单: ${entries.slice(0, 24).join(', ')}\n\n${codeSections}`.slice(0, 6400);

    return {
      ok: files.length > 0 || entries.length > 0,
      entries,
      files,
      spriteDataUrls,
      summary: headerSummary,
      codeText: combinedCode,
      suggestedName: extractCleanPetPromptName('', file.name),
    };
  }

  async function extractZipSourceBundleSafe(file) {
    if (global.DioramaAI && typeof global.DioramaAI.extractZipSourceBundle === 'function') {
      try {
        const res = await global.DioramaAI.extractZipSourceBundle(file);
        if (res && typeof res === 'object') {
          const textOut = String(
            res.combinedCode || res.codeText || res.archiveDigest || res.summaryAndCode || res.snippet || ''
          ).trim();
          const summaryHdr = res.summary ? `# ${String(res.summary).replace(/\r?\n/g, ' ')}\n` : '';
          if (textOut || (Array.isArray(res.files) && res.files.length > 0)) {
            const fromFiles = !textOut && Array.isArray(res.files)
              ? res.files.map((it, idx) => `# --- [${idx + 1}] ${it.path || it.name || 'src'} ---\n${it.text || it.content || ''}`).join('\n\n')
              : textOut;
            return {
              ok: true,
              codeText: `${summaryHdr}${fromFiles}`.trim().slice(0, 6400),
              spriteDataUrls: Array.isArray(res.spriteDataUrls) ? res.spriteDataUrls : [],
              suggestedName: res.suggestedName || res.characterName || extractCleanPetPromptName('', file && file.name),
              fileCount: Number(res.fileCount || (res.files && res.files.length) || (res.entries && res.entries.length) || 1),
            };
          }
        }
      } catch (_) {}
    }
    return extractZipBundleFallbackLocal(file);
  }

  async function forgePetFromSourceCodeBridge(params = {}) {
    const codeText = String(params.codeText || '').trim();
    const fileName = String(params.fileName || 'custom_soul.py').trim();
    const rawPrompt = String(params.promptText || '').trim();
    const cleanedHeroName = extractCleanPetPromptName(rawPrompt, fileName);
    const promptText = rawPrompt || cleanedHeroName || '宇智波佐助 · 轮回眼须佐能乎雷切';
    const useLegendaryTicket = Boolean(params.useLegendaryTicket);
    const inputSprites = Array.isArray(params.spriteDataUrls) ? params.spriteDataUrls.filter(Boolean).slice(0, 4) : [];
    const pg = (global.OasisModules && global.OasisModules.PetGardenAI) || null;

    let aiResult = null;
    if (global.DioramaAI && typeof global.DioramaAI.forgeCustomPetFromCode === 'function') {
      try {
        aiResult = await global.DioramaAI.forgeCustomPetFromCode({
          codeText,
          fileName,
          promptText,
          cleanedCharacterName: cleanedHeroName,
          spriteDataUrls: inputSprites,
          useLegendaryTicket,
          lang: getLang(),
        });
      } catch (_) {}
    }

    const rawRar = String((aiResult && aiResult.rarity) || '').trim().toUpperCase();
    let finalRarity;
    if (useLegendaryTicket) {
      finalRarity = (rawRar === 'SSR' || rawRar === 'SR')
        ? rawRar
        : (pg && typeof pg.rollLegendaryTicketPetRarity === 'function' ? pg.rollLegendaryTicketPetRarity() : (Math.random() < 0.4 ? 'SSR' : 'SR'));
    } else {
      finalRarity = ['C', 'B', 'A', 'S', 'SR'].includes(rawRar)
        ? rawRar
        : (pg && typeof pg.rollNormalDiyPetRarity === 'function' ? pg.rollNormalDiyPetRarity(codeText.length) : 'B');
    }

    const soul = extractCodeSoulIdentifiers(codeText, fileName);
    const iconic = pg && typeof pg.resolveRecognizablePetVisuals === 'function'
      ? pg.resolveRecognizablePetVisuals({ name: promptText, promptPreview: `${promptText} ${codeText.slice(0, 240)}` })
      : null;

    let cleanName = String((aiResult && aiResult.name) || '').trim();
    if (!cleanName) {
      if (/(佐助|sasuke)/i.test(promptText)) cleanName = '宇智波佐助';
      else if (/(鸣人|naruto)/i.test(promptText)) cleanName = '漩涡鸣人';
      else {
        cleanName = extractCleanPetPromptName(promptText, fileName).split(/[·\s,，。!！:：-]+/)[0].slice(0, 14) || '星界源码神宠';
      }
    }

    const codeFn1 = soul.identifiers[0] ? `「${soul.identifiers[0]}」` : '';
    const codeFn2 = soul.identifiers[1] ? `「${soul.identifiers[1]}」` : '';
    const fallbackSkills = /(佐助|写轮眼|轮回眼|须佐|雷切|千鸟|sasuke)/i.test(promptText)
      ? [
          { name: `⚡ 千鸟·黑闪雷切${codeFn1 ? '·' + soul.identifiers[0].slice(0, 8) : ''}`, desc: `融合 ${soul.langTag} 编译雷霆突刺，暴击贯穿敌方护园结界` },
          { name: '👁️ 天手力·轮回瞬身', desc: '空间置换闪避攻击，跨部门采风潜行与先手速度大幅提升' },
          { name: `🟣 须佐能乎·威装雷神${codeFn2 ? '·' + soul.identifiers[1].slice(0, 8) : ''}`, desc: '紫电魔神披甲守护自家菜园，全天候震慑偷菜强敌' },
        ]
      : [
          { name: `⚡ ${soul.langTag}破界斩`, desc: `源自 ${fileName} (${soul.locCount}行代码) 的核心主攻绝技` },
          { name: `🛡️ 源码结界${codeFn1}`, desc: '编译零报错金钟罩，稳守本部门 Skill 菜园' },
          { name: '🌟 星魂超载共鸣', desc: '高阶稀有度专属觉醒技，大幅提升全属性战力' },
        ];

    const aiSkills = Array.isArray(aiResult && aiResult.skills) && aiResult.skills.length > 0
      ? aiResult.skills.map((s, idx) => (typeof s === 'string' ? { name: s, desc: fallbackSkills[idx]?.desc || '' } : s))
      : fallbackSkills;

    const aiGrid = aiResult && aiResult.visualSpec && Array.isArray(aiResult.visualSpec.pixelGrid16x16)
      ? aiResult.visualSpec.pixelGrid16x16
      : null;

    let syn = null;
    if (!iconic && global.DioramaAI && typeof global.DioramaAI.synthesizeCompositionalPixelPet === 'function') {
      try { syn = global.DioramaAI.synthesizeCompositionalPixelPet(`${promptText} ${soul.identifiers.join(' ')}`); } catch (_) {}
    }

    const pixelGrid16x16 = (iconic && iconic.pixelGrid16x16)
      ? iconic.pixelGrid16x16
      : (aiGrid && aiGrid.length >= 8 ? aiGrid : null);

    const mergedSpriteDataUrls = (Array.isArray(aiResult && aiResult.spriteDataUrls) && aiResult.spriteDataUrls.length > 0)
      ? aiResult.spriteDataUrls.slice(0, 4)
      : inputSprites;

    const rawForged = {
      ...(syn || {}),
      ...(aiResult && typeof aiResult === 'object' ? aiResult : {}),
      id: `pet_code_${Date.now().toString(36)}`,
      name: cleanName.slice(0, 18),
      title: String((aiResult && aiResult.title) || `${finalRarity} · ${soul.langTag}契约灵宠`).slice(0, 42),
      emoji: (iconic && iconic.emoji) || (aiResult && aiResult.emoji) || (finalRarity === 'SSR' ? '⚡' : '🌟'),
      rarity: finalRarity,
      level: 1,
      exp: 0,
      directAdoption: false,
      auraHex: (iconic && iconic.auraHex) || (finalRarity === 'SSR' ? '#facc15' : '#c084fc'),
      element: String((aiResult && aiResult.element) || (iconic ? 'lightning' : 'astral')),
      personaPrompt: String(
        (aiResult && aiResult.personaPrompt) ||
        `你是由玩家上传源代码《${fileName}》与设定「${promptText}」锻造诞生的 ${finalRarity} 级专属灵宠「${cleanName}」。请保持鲜明角色个性与主人对话（<=60字）。`
      ),
      skillName: String((aiSkills[0] && aiSkills[0].name) || '⚡ 源码星界斩').slice(0, 28),
      skillDesc: String((aiSkills[0] && aiSkills[0].desc) || `由 ${fileName} 锻造的专属绝技`).slice(0, 140),
      skills: aiSkills.slice(0, finalRarity === 'SSR' || finalRarity === 'SR' ? 3 : 2),
      battleCry: String((aiResult && aiResult.battleCry) || `「以《${fileName}》源码之名，${cleanName}参上！」`).slice(0, 64),
      promptPreview: promptText.slice(0, 100),
      codeFileName: fileName,
      spriteDataUrls: mergedSpriteDataUrls,
      palette: (iconic && iconic.palette) || (syn && syn.palette) || undefined,
      pixelFrames: (iconic && iconic.frames) || (syn && syn.pixelFrames) || undefined,
      visualSpec: Object.assign(
        {},
        (aiResult && aiResult.visualSpec) || {},
        {
          archetype: (iconic && iconic.archetypeKey) || (aiResult?.visualSpec?.archetype) || 'custom_code_soul',
          ...(pixelGrid16x16 ? { pixelGrid16x16 } : {}),
          ...(mergedSpriteDataUrls.length > 0 ? { spriteDataUrls: mergedSpriteDataUrls } : {}),
        }
      ),
    };

    const sanitized = (pg && typeof pg.sanitizePetObject === 'function')
      ? pg.sanitizePetObject(rawForged)
      : rawForged;
    sanitized.rarity = finalRarity;
    sanitized.level = 1;
    sanitized.directAdoption = false;
    if (mergedSpriteDataUrls.length > 0 && (!Array.isArray(sanitized.spriteDataUrls) || sanitized.spriteDataUrls.length === 0)) {
      sanitized.spriteDataUrls = mergedSpriteDataUrls;
    }
    return sanitized;
  }

  function closeLegendaryPetForgeModal() {
    stopGachaPriorityRevealSfxIfActive();
    if (forgePreviewAnimTimer) {
      clearInterval(forgePreviewAnimTimer);
      forgePreviewAnimTimer = null;
    }
    if (typeof document !== 'undefined') {
      const el = document.getElementById(LEGENDARY_FORGE_OVERLAY_ID);
      if (el && el.parentNode) el.parentNode.removeChild(el);
    }
    restoreMapBgmIfIdle();
  }

  function bindImeStopPropagation(el) {
    if (!el) return;
    ['keydown', 'keyup', 'keypress'].forEach(evtName => {
      el.addEventListener(evtName, (ev) => {
        ev.stopPropagation();
      });
    });
  }

  function openLegendaryPetForgeModal(opts = {}) {
    if (typeof document === 'undefined' || !document.body) return null;
    init();
    injectStyles();
    closeLegendaryPetForgeModal();
    ensureJjkGachaBgmPlaying();

    const ds = global.DioramaState || null;
    const pg = (global.OasisModules && global.OasisModules.PetGardenAI) || null;
    const getTicketsNow = () => (ds && typeof ds.getLegendaryPetTickets === 'function') ? ds.getLegendaryPetTickets() : 0;
    const canClaimBonusOnce = () => {
      if (ds && typeof ds.canClaimStarterLegendaryPetTicket === 'function' && ds.canClaimStarterLegendaryPetTicket()) return true;
      try {
        return global.localStorage && global.localStorage.getItem(MODAL_BONUS_TICKET_LS_KEY) !== '1';
      } catch (_) {
        return false;
      }
    };

    const overlay = document.createElement('div');
    overlay.id = LEGENDARY_FORGE_OVERLAY_ID;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', '传说级宠物自制券 · 源码召唤锻造台');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:10020;background:rgba(30,27,24,0.64);display:flex;align-items:center;justify-content:center;padding:18px;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",system-ui,sans-serif;';

    const ticketsCount = getTicketsNow();
    const showClaimBtn = canClaimBonusOnce();

    overlay.innerHTML = `
      <div style="width:min(760px,96vw);max-height:92vh;overflow-y:auto;background:#FFF8EA;border:3px solid #1E1B18;border-radius:22px;box-shadow:0 10px 0 #1E1B18,0 26px 56px rgba(30,27,24,0.42);color:#1E1B18;padding:20px 24px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding-bottom:13px;border-bottom:2.5px solid #1E1B18;margin-bottom:15px;">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <span style="font-size:21px;font-weight:900;color:#1E1B18;">📜 传说级宠物源码锻造台</span>
            <span id="ogc-forge-ticket-pill" style="padding:4px 12px;border-radius:999px;background:#F3E8FF;border:2px solid #1E1B18;color:#6B21A8;font-size:13px;font-weight:900;">📜 持有自制券：${ticketsCount} 张</span>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            ${showClaimBtn ? `<button type="button" id="ogc-claim-starter-ticket-btn" style="padding:6px 12px;border-radius:10px;border:2px solid #1E1B18;box-shadow:0 2px 0 #1E1B18;background:#FDE68A;color:#92400E;font-size:12.5px;font-weight:900;cursor:pointer;">🎁 领新版本体验自制券 ×1</button>` : ''}
            <button type="button" id="ogc-forge-close-btn" data-gacha-close="1" style="padding:6px 13px;border-radius:10px;border:2px solid #1E1B18;box-shadow:0 2px 0 #1E1B18;background:#FAF0DC;color:#1E1B18;font-size:13px;font-weight:900;cursor:pointer;">✕ 关闭</button>
          </div>
        </div>

        <div style="padding:11px 14px;border-radius:14px;background:linear-gradient(135deg,#EDE9FE 0%,#FEF3C7 100%);border:2px solid #1E1B18;font-size:12.5px;font-weight:800;color:#1E1B18;line-height:1.5;margin-bottom:14px;">
          ✨ <strong>保底法则</strong>：消耗 1 张「📜 传说级宠物自制券」，支持上传 <strong><code>.zip</code> 源码压缩包</strong> 或任意代码文件（<code>.py/.js/.ts/.tsx/.go/.java/.rs/.cpp/.c/.md/.json/.txt</code>），并输入任意角色/神兽设定（如：<strong>宇智波佐助 · 轮回眼须佐能乎雷切</strong>），AI 将自动解包核心源码并 <strong>100% 锻造出 SR 或 SSR</strong> 专属神宠形象！
        </div>

        <div style="display:grid;grid-template-columns:1.35fr 1fr;gap:16px;align-items:start;">
          <div style="display:flex;flex-direction:column;gap:11px;background:#FAF0DC;border:2.5px solid #1E1B18;border-radius:16px;padding:14px 16px;">
            <div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
                <label for="ogc-forge-code-file" style="font-size:13px;font-weight:900;color:#1E1B18;">① 上传 .zip 源码压缩包 / 代码文件或粘贴代码</label>
                <button type="button" id="ogc-forge-sample-code-btn" style="padding:3px 9px;border-radius:8px;border:1.5px solid #1E1B18;background:#DBEAFE;color:#1E3A8A;font-size:11.5px;font-weight:900;cursor:pointer;">⚡ 一键填入示例源码</button>
              </div>
              <input id="ogc-forge-code-file" type="file" accept=".zip,.py,.js,.ts,.tsx,.go,.java,.rs,.cpp,.c,.md,.json,.txt" style="width:100%;font-size:12px;font-weight:700;margin-bottom:7px;" />
              <textarea id="ogc-forge-code-text" rows="5" placeholder="在此粘贴你的源码，或点击上方直接上传 .zip 压缩包 / 代码文件（自动解析真实源码与贴图）…" style="width:100%;box-sizing:border-box;padding:9px 11px;border-radius:10px;border:2px solid #1E1B18;background:#FFFDF7;color:#1E1B18;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;line-height:1.45;resize:vertical;outline:none;">${esc(opts.initialCode || SAMPLE_SASUKE_CODE)}</textarea>
            </div>

            <div>
              <label for="ogc-forge-prompt-input" style="display:block;font-size:13px;font-weight:900;color:#1E1B18;margin-bottom:6px;">② 输入你想召唤的任意角色 / 神兽设定</label>
              <input id="ogc-forge-prompt-input" type="text" maxlength="100" value="${esc(opts.initialPrompt || '宇智波佐助 · 轮回眼须佐能乎雷切')}" placeholder="例如：宇智波佐助 · 轮回眼须佐能乎雷切" style="width:100%;box-sizing:border-box;padding:9px 12px;border-radius:10px;border:2px solid #1E1B18;background:#FFFDF7;color:#1E1B18;font-size:13.5px;font-weight:800;outline:none;" />
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:7px;">
                <button type="button" data-forge-preset="宇智波佐助 · 轮回眼须佐能乎雷切" style="padding:3px 9px;border-radius:999px;border:1.5px solid #1E1B18;background:#F3E8FF;color:#6B21A8;font-size:11.5px;font-weight:900;cursor:pointer;">⚡ 宇智波佐助</button>
                <button type="button" data-forge-preset="漩涡鸣人 · 九尾仙人螺旋丸" style="padding:3px 9px;border-radius:999px;border:1.5px solid #1E1B18;background:#FFEDD5;color:#9A3412;font-size:11.5px;font-weight:900;cursor:pointer;">🍥 漩涡鸣人</button>
                <button type="button" data-forge-preset="赛博高达机甲 · 浮游炮光束剑" style="padding:3px 9px;border-radius:999px;border:1.5px solid #1E1B18;background:#E0F2FE;color:#075985;font-size:11.5px;font-weight:900;cursor:pointer;">🤖 赛博高达</button>
                <button type="button" data-forge-preset="九天青龙圣兽 · 星辰吐息" style="padding:3px 9px;border-radius:999px;border:1.5px solid #1E1B18;background:#DCFCE7;color:#166534;font-size:11.5px;font-weight:900;cursor:pointer;">🐉 九天青龙</button>
              </div>
            </div>

            <button type="button" id="ogc-forge-submit-btn" style="margin-top:4px;padding:12px 16px;border-radius:13px;border:2.5px solid #1E1B18;box-shadow:0 4px 0 #1E1B18;background:linear-gradient(135deg,#7C3AED 0%,#C026D3 100%);color:#FFFFFF;font-size:14.5px;font-weight:900;cursor:pointer;">
              📜 消耗 1 张传说自制券 · 立即锻造 SR/SSR 神宠！
            </button>
            <div id="ogc-forge-status-msg" style="min-height:18px;font-size:12.5px;font-weight:800;color:#6B21A8;"></div>
          </div>

          <div style="display:flex;flex-direction:column;align-items:center;gap:10px;background:#FFFDF7;border:2.5px solid #1E1B18;border-radius:16px;padding:16px 14px;text-align:center;">
            <div style="font-size:13px;font-weight:900;color:#1E1B18;">🔮 16×16 像素 / 自带贴图实时预览台</div>
            <div style="width:116px;height:116px;border-radius:18px;background:radial-gradient(circle,#2E1065 0%,#0F172A 100%);border:3px solid #1E1B18;box-shadow:0 4px 0 #1E1B18;display:flex;align-items:center;justify-content:center;position:relative;">
              <canvas id="ogc-forge-preview-canvas" width="64" height="64" style="width:88px;height:88px;image-rendering:pixelated;"></canvas>
              <img id="ogc-forge-preview-sprite-img" alt="Pet Sprite" style="display:none;width:88px;height:88px;object-fit:contain;image-rendering:pixelated;" />
              <span id="ogc-forge-preview-rarity" style="position:absolute;top:-9px;right:-9px;padding:2px 9px;border-radius:999px;background:#FDE68A;border:2px solid #1E1B18;color:#92400E;font-size:11.5px;font-weight:900;">保底 SR/SSR</span>
            </div>
            <div id="ogc-forge-preview-name" style="font-size:16px;font-weight:900;color:#1E1B18;">等待源码注入灵魂…</div>
            <div id="ogc-forge-preview-stats" style="font-size:12px;font-weight:800;color:#574B3F;line-height:1.45;">
              SR 基础战力 <strong>195 CP</strong> · SSR 基础战力 <strong>225 CP</strong><br/>自带 3 个源码衍生专属技能！
            </div>
            <div id="ogc-forge-preview-skills" style="width:100%;display:flex;flex-direction:column;gap:6px;text-align:left;font-size:12px;"></div>
            <div id="ogc-forge-nav-actions" style="display:none;width:100%;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:4px;">
              <button type="button" id="ogc-forge-open-pethub-btn" style="flex:1;min-width:118px;padding:7px 10px;border-radius:10px;border:2px solid #1E1B18;box-shadow:0 2px 0 #1E1B18;background:#FEF3C7;color:#92400E;font-size:12px;font-weight:900;cursor:pointer;">🦊 去灵宠中心查看</button>
              <button type="button" id="ogc-forge-open-backpack-btn" style="flex:1;min-width:108px;padding:7px 10px;border-radius:10px;border:2px solid #1E1B18;box-shadow:0 2px 0 #1E1B18;background:#DCFCE7;color:#166534;font-size:12px;font-weight:900;cursor:pointer;">🎒 打开背包查看</button>
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const fileInput = overlay.querySelector('#ogc-forge-code-file');
    const codeArea = overlay.querySelector('#ogc-forge-code-text');
    const promptInput = overlay.querySelector('#ogc-forge-prompt-input');
    const sampleBtn = overlay.querySelector('#ogc-forge-sample-code-btn');
    const claimBtn = overlay.querySelector('#ogc-claim-starter-ticket-btn');
    const closeBtn = overlay.querySelector('#ogc-forge-close-btn');
    const submitBtn = overlay.querySelector('#ogc-forge-submit-btn');
    const statusEl = overlay.querySelector('#ogc-forge-status-msg');
    const ticketPill = overlay.querySelector('#ogc-forge-ticket-pill');
    const previewCvs = overlay.querySelector('#ogc-forge-preview-canvas');
    const previewSpriteImg = overlay.querySelector('#ogc-forge-preview-sprite-img');
    const previewRarity = overlay.querySelector('#ogc-forge-preview-rarity');
    const previewName = overlay.querySelector('#ogc-forge-preview-name');
    const previewStats = overlay.querySelector('#ogc-forge-preview-stats');
    const previewSkills = overlay.querySelector('#ogc-forge-preview-skills');
    const forgeNavActions = overlay.querySelector('#ogc-forge-nav-actions');
    const openPetHubBtn = overlay.querySelector('#ogc-forge-open-pethub-btn');
    const openForgeBpBtn = overlay.querySelector('#ogc-forge-open-backpack-btn');
    const previewStageBox = previewCvs ? previewCvs.parentElement : null;

    if (openPetHubBtn) {
      openPetHubBtn.addEventListener('click', () => {
        closeLegendaryPetForgeModal();
        closeHallModal();
        if (global.OasisBackpackUI && typeof global.OasisBackpackUI.openPetHub === 'function') {
          global.OasisBackpackUI.openPetHub();
        } else {
          openBackpackFromGacha();
        }
      });
    }
    if (openForgeBpBtn) {
      openForgeBpBtn.addEventListener('click', () => {
        closeLegendaryPetForgeModal();
        openBackpackFromGacha();
      });
    }

    const loadSavedForgedCodePets = () => {
      try {
        const raw = global.localStorage && global.localStorage.getItem(FORGED_CODE_PETS_LS_KEY);
        const arr = raw ? JSON.parse(raw) : [];
        if (Array.isArray(arr) && arr.length > 0) return arr.filter(Boolean);
      } catch (_) {}
      const curActive = ds && typeof ds.getCustomAiPet === 'function' ? ds.getCustomAiPet() : (ds && ds.state && ds.state.customAiPet);
      if (curActive && (curActive.codeFileName || String(curActive.id || '').startsWith('pet_code_'))) {
        return [curActive];
      }
      return [];
    };

    const persistForgedCodePet = (petObj) => {
      if (!petObj || typeof petObj !== 'object') return;
      try {
        if (global.localStorage) {
          const prev = loadSavedForgedCodePets().filter(p => p && p.id !== petObj.id && p.name !== petObj.name);
          prev.unshift({ ...petObj, forgedAt: Date.now() });
          global.localStorage.setItem(FORGED_CODE_PETS_LS_KEY, JSON.stringify(prev.slice(0, 20)));
        }
        if (global.OasisBackpackUI && typeof global.OasisBackpackUI.markNewPetUnseen === 'function') {
          global.OasisBackpackUI.markNewPetUnseen(petObj.id || petObj.name);
        } else if (typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
          global.dispatchEvent(new global.CustomEvent('oasis:new-pet-obtained', { detail: { id: petObj.id, name: petObj.name } }));
        }
      } catch (_) {}
    };

    const renderForgedPetCardInModal = (forgedPet, isRestored = false) => {
      if (!forgedPet) return;
      startPreviewLoop(forgedPet);
      if (previewStageBox) {
        previewStageBox.style.boxShadow = '0 0 0 3px #FACC15, 0 0 24px rgba(250,204,21,0.75), 0 4px 0 #1E1B18';
      }
      const cStats = (pg && typeof pg.computePetCombatStats === 'function')
        ? pg.computePetCombatStats(forgedPet)
        : { rarity: forgedPet.rarity || 'SSR', combatPower: forgedPet.rarity === 'SSR' ? 225 : 195, maxHp: 240, atk: 60, def: 34, spd: 42 };
      if (previewRarity) {
        previewRarity.textContent = `${forgedPet.rarity || 'SSR'} · 已契约`;
        previewRarity.style.background = forgedPet.rarity === 'SSR' ? '#FDE68A' : '#F3E8FF';
        previewRarity.style.color = forgedPet.rarity === 'SSR' ? '#9A3412' : '#6B21A8';
      }
      if (previewName) {
        previewName.textContent = `${forgedPet.emoji || '⚡'} ${forgedPet.name} (${forgedPet.rarity || 'SSR'})`;
      }
      if (previewStats) {
        previewStats.innerHTML = `⚔️ 战力 <strong>CP ${cStats.combatPower}</strong> · HP ${cStats.maxHp} · ATK ${cStats.atk} · SPD ${cStats.spd}<br/><span style="color:#15803D">✅ 已同步至右上角【🦊 灵宠中心】与【🎒 背包】并出战守护！</span>`;
      }
      if (previewSkills) {
        const skArr = Array.isArray(forgedPet.skills) && forgedPet.skills.length > 0
          ? forgedPet.skills
          : [{ name: forgedPet.skillName || '⚡ 源码觉醒斩', desc: forgedPet.skillDesc || '' }];
        previewSkills.innerHTML = skArr.map(sk => `
          <div style="padding:6px 9px;border-radius:9px;background:#FAF0DC;border:1.5px solid #1E1B18;">
            <div style="font-weight:900;color:#6B21A8;">${esc(sk.name || sk)}</div>
            ${sk.desc ? `<div style="font-size:11px;color:#574B3F;margin-top:2px;">${esc(sk.desc)}</div>` : ''}
          </div>
        `).join('');
      }
      if (forgeNavActions) {
        forgeNavActions.style.display = 'flex';
      }
      if (isRestored && statusEl) {
        statusEl.style.color = '#15803D';
        statusEl.textContent = `✨ 上次锻造的专属灵宠【${forgedPet.rarity || 'SSR'} · ${forgedPet.name}】已在工区与菜园守护中！可点右侧按钮随时查看或对话～`;
      }
    };

    bindImeStopPropagation(codeArea);
    bindImeStopPropagation(promptInput);

    let uploadedFileName = 'uchiha_lightning_engine.py';
    let uploadedSpriteDataUrls = [];
    let userEditedPrompt = Boolean(opts.initialPrompt);
    let activePreviewPet = { name: promptInput.value, promptPreview: promptInput.value, rarity: 'SSR', level: 1 };

    const startPreviewLoop = (petToDraw) => {
      activePreviewPet = petToDraw;
      if (forgePreviewAnimTimer) clearInterval(forgePreviewAnimTimer);
      const firstSpriteUrl = petToDraw && Array.isArray(petToDraw.spriteDataUrls) && petToDraw.spriteDataUrls[0]
        ? String(petToDraw.spriteDataUrls[0])
        : '';
      if (firstSpriteUrl && previewSpriteImg) {
        previewSpriteImg.src = firstSpriteUrl;
        previewSpriteImg.style.display = 'block';
        if (previewCvs) previewCvs.style.display = 'none';
        return;
      }
      if (previewSpriteImg) previewSpriteImg.style.display = 'none';
      if (previewCvs) previewCvs.style.display = 'block';
      let tick = 0;
      if (pg && typeof pg.drawPixelPetToCanvas === 'function' && previewCvs) {
        pg.drawPixelPetToCanvas(previewCvs, activePreviewPet, 0, false);
        forgePreviewAnimTimer = setInterval(() => {
          tick = (tick + 1) % 2;
          pg.drawPixelPetToCanvas(previewCvs, activePreviewPet, tick, false);
        }, 360);
        if (forgePreviewAnimTimer && typeof forgePreviewAnimTimer.unref === 'function') forgePreviewAnimTimer.unref();
      }
    };
    const savedForgedList = loadSavedForgedCodePets();
    if (savedForgedList.length > 0 && !opts.initialPrompt) {
      renderForgedPetCardInModal(savedForgedList[0], true);
    } else {
      startPreviewLoop(activePreviewPet);
    }

    const refreshTicketDisplay = () => {
      const n = getTicketsNow();
      if (ticketPill) ticketPill.textContent = `📜 持有自制券：${n} 张`;
      const hallTicketPill = document.getElementById('ogc-hall-tickets');
      if (hallTicketPill) hallTicketPill.textContent = `📜 ${n} 自制券`;
    };

    if (claimBtn) {
      claimBtn.addEventListener('click', () => {
        let granted = false;
        if (ds && typeof ds.claimStarterLegendaryPetTicket === 'function') {
          const res = ds.claimStarterLegendaryPetTicket();
          granted = Boolean(res && res.claimed);
        }
        if (!granted && ds && typeof ds.addLegendaryPetTicket === 'function') {
          try {
            if (!global.localStorage || global.localStorage.getItem(MODAL_BONUS_TICKET_LS_KEY) !== '1') {
              if (global.localStorage) global.localStorage.setItem(MODAL_BONUS_TICKET_LS_KEY, '1');
              ds.addLegendaryPetTicket(1);
              granted = true;
            }
          } catch (_) {}
        } else {
          try { if (global.localStorage) global.localStorage.setItem(MODAL_BONUS_TICKET_LS_KEY, '1'); } catch (_) {}
        }
        refreshTicketDisplay();
        claimBtn.style.display = 'none';
        if (statusEl) {
          statusEl.style.color = '#15803D';
          statusEl.textContent = granted
            ? '🎁 已成功领取 1 张新版本体验「传说级宠物自制券」！快点击下方锻造神宠吧！'
            : '✨ 本账号已领取过体验券啦，可直接消耗持有自制券锻造！';
        }
      });
    }

    if (sampleBtn && codeArea) {
      sampleBtn.addEventListener('click', () => {
        codeArea.value = SAMPLE_SASUKE_CODE;
        uploadedFileName = 'uchiha_lightning_engine.py';
        uploadedSpriteDataUrls = [];
        startPreviewLoop({ name: promptInput ? promptInput.value : '宇智波佐助', promptPreview: promptInput ? promptInput.value : '宇智波佐助', rarity: 'SSR', level: 1 });
        if (statusEl) {
          statusEl.style.color = '#0369A1';
          statusEl.textContent = '⚡ 已填入示例 Python 源码，可随时替换为你自己的项目代码或 .zip 压缩包！';
        }
      });
    }

    if (fileInput) {
      fileInput.addEventListener('change', async () => {
        const f = fileInput.files && fileInput.files[0];
        if (!f) return;
        uploadedFileName = f.name || 'uploaded_code.txt';
        uploadedSpriteDataUrls = [];
        const isZip = /\.zip$/i.test(uploadedFileName) || String(f.type || '').includes('zip');
        try {
          if (isZip) {
            if (statusEl) {
              statusEl.style.color = '#6B21A8';
              statusEl.textContent = `📦 正在解包解析《${uploadedFileName}》中的核心源码与贴图…`;
            }
            const bundle = await extractZipSourceBundleSafe(f);
            const extractedCode = String((bundle && bundle.codeText) || '').trim();
            uploadedSpriteDataUrls = Array.isArray(bundle && bundle.spriteDataUrls) ? bundle.spriteDataUrls : [];
            if (codeArea) {
              codeArea.value = extractedCode || `# 📦 源码压缩包: ${uploadedFileName}\n# Size: ${f.size || 0} bytes`;
            }
            const cleanSuggested = extractCleanPetPromptName(bundle && bundle.suggestedName, uploadedFileName);
            if (promptInput && !userEditedPrompt && cleanSuggested) {
              promptInput.value = cleanSuggested;
            }
            startPreviewLoop({
              name: (promptInput && promptInput.value) || cleanSuggested,
              promptPreview: `${(promptInput && promptInput.value) || ''} ${extractedCode.slice(0, 200)}`,
              rarity: 'SSR',
              level: 1,
              spriteDataUrls: uploadedSpriteDataUrls,
            });
            if (statusEl) {
              statusEl.style.color = '#15803D';
              const spriteNote = uploadedSpriteDataUrls.length > 0 ? `，并提取 ${uploadedSpriteDataUrls.length} 张自带形象贴图` : '';
              statusEl.textContent = `📦 已成功解析压缩包《${uploadedFileName}》（提取真实源码 ${Math.max(1, extractedCode.length)} 字符${spriteNote}）！`;
            }
            return;
          }

          let rawText = '';
          if (typeof f.text === 'function') {
            rawText = await f.text();
          } else if (typeof FileReader === 'function') {
            rawText = await new Promise((resolve) => {
              const r = new FileReader();
              r.onload = () => resolve(String(r.result || ''));
              r.onerror = () => resolve('');
              r.readAsText(f);
            });
          }
          const cleaned = String(rawText || '').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]+/g, ' ').slice(0, 6000);
          if (codeArea) codeArea.value = cleaned || `# Uploaded source: ${uploadedFileName}\n# Size: ${f.size || 0} bytes`;
          if (statusEl) {
            statusEl.style.color = '#15803D';
            statusEl.textContent = `📂 已载入源码文件《${uploadedFileName}》（${Math.max(1, cleaned.length)} 字符）！`;
          }
        } catch (_) {}
      });
    }

    overlay.querySelectorAll('[data-forge-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const val = btn.getAttribute('data-forge-preset') || '';
        userEditedPrompt = true;
        if (promptInput) promptInput.value = val;
        startPreviewLoop({ name: val, promptPreview: val, rarity: 'SSR', level: 1, spriteDataUrls: uploadedSpriteDataUrls });
      });
    });

    if (promptInput) {
      promptInput.addEventListener('input', () => {
        userEditedPrompt = true;
        const val = promptInput.value.trim() || '星界神宠';
        startPreviewLoop({ name: val, promptPreview: val, rarity: 'SSR', level: 1, spriteDataUrls: uploadedSpriteDataUrls });
      });
    }

    let forgingBusy = false;
    if (submitBtn) {
      submitBtn.addEventListener('click', async () => {
        if (forgingBusy) return;
        const curTickets = getTicketsNow();
        if (curTickets < 1) {
          if (statusEl) {
            statusEl.style.color = '#B91C1C';
            statusEl.textContent = '⚠️ 当前没有「传说级宠物自制券」！请先点击右上角「🎁 领新版本体验自制券 ×1」或前往【👑 皇室星辉兑奖圣殿】使用星光兑换！';
          }
          return;
        }
        const codeVal = String((codeArea && codeArea.value) || '').trim();
        const promptVal = String((promptInput && promptInput.value) || '').trim();
        if (!codeVal) {
          if (statusEl) {
            statusEl.style.color = '#B91C1C';
            statusEl.textContent = '⚠️ 请先上传源代码文件或粘贴一段代码（也可点「一键填入示例源码」）！';
          }
          return;
        }
        if (!promptVal) {
          if (statusEl) {
            statusEl.style.color = '#B91C1C';
            statusEl.textContent = '⚠️ 请输入你想生成的角色或神兽设定（如：宇智波佐助）！';
          }
          return;
        }

        forgingBusy = true;
        submitBtn.disabled = true;
        submitBtn.textContent = '⚡ ① 正在解析源码结构 (1/3)…';
        if (previewStageBox) {
          previewStageBox.style.transition = 'all 0.25s ease';
          previewStageBox.style.boxShadow = '0 0 0 3px #C084FC, 0 0 28px rgba(192,38,211,0.85), 0 4px 0 #1E1B18';
          previewStageBox.style.transform = 'scale(1.06)';
        }
        if (previewName) previewName.textContent = '🔮 正在熔炼源码符文…';
        if (statusEl) {
          statusEl.style.color = '#6B21A8';
          statusEl.textContent = '🔮 第 1/3 步：正在拆解源码结构与提取核心函数…';
        }

        try {
          await new Promise(r => setTimeout(r, 260));
          submitBtn.textContent = '✨ ② 正在凝聚像素灵核 (2/3)…';
          if (statusEl) statusEl.textContent = '✨ 第 2/3 步：正在注入星辉灵核并绘制专属像素神宠…';
          const cleanedPrompt = (global.DioramaAI && typeof global.DioramaAI.extractCleanCharacterOrPetName === 'function')
            ? (global.DioramaAI.extractCleanCharacterOrPetName(promptVal, uploadedFileName) || promptVal)
            : promptVal;
          const forgedPet = await forgePetFromSourceCodeBridge({
            codeText: codeVal,
            fileName: uploadedFileName,
            promptText: promptVal.includes('·') ? promptVal : cleanedPrompt,
            spriteDataUrls: uploadedSpriteDataUrls,
            useLegendaryTicket: true,
          });
          await new Promise(r => setTimeout(r, 220));
          if (previewStageBox) previewStageBox.style.transform = 'scale(1)';

          if (ds && typeof ds.consumeLegendaryPetTicket === 'function') {
            ds.consumeLegendaryPetTicket();
          }
          persistForgedCodePet(forgedPet);
          if (ds && typeof ds.saveCustomAiPet === 'function') {
            ds.saveCustomAiPet(forgedPet);
          }
          if (ds && typeof ds.addPetToRoster === 'function') {
            ds.addPetToRoster(forgedPet);
          }
          if (global.OasisBackpackUI && typeof global.OasisBackpackUI.recordGachaBatch === 'function') {
            try {
              global.OasisBackpackUI.recordGachaBatch([{
                id: forgedPet.id,
                name: `${forgedPet.emoji || '⚡'} 源码锻造灵宠 · ${forgedPet.name}`,
                rarity: forgedPet.rarity || 'SSR',
                stars: forgedPet.rarity === 'SSR' ? 5 : 4,
                kind: 'pet',
                icon: forgedPet.emoji || '⚡',
              }]);
            } catch (_) {}
          }
          if (typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
            try { global.dispatchEvent(new global.CustomEvent('pet:forged', { detail: forgedPet })); } catch (_) {}
          }

          refreshTicketDisplay();
          renderForgedPetCardInModal(forgedPet, false);
          if (statusEl) {
            statusEl.style.color = '#15803D';
            statusEl.textContent = `🎉 锻造大成功！恭喜获得【${forgedPet.rarity} · ${forgedPet.name}】，已永久保存至【🦊 灵宠中心】与【🎒 背包】并上阵守护！`;
          }
          if (typeof opts.onForged === 'function') {
            try { opts.onForged(forgedPet); } catch (_) {}
          }
        } finally {
          forgingBusy = false;
          submitBtn.disabled = false;
          submitBtn.textContent = '📜 消耗 1 张传说自制券 · 再次锻造 SR/SSR 神宠！';
        }
      });
    }

    if (closeBtn) closeBtn.addEventListener('click', closeLegendaryPetForgeModal);
    overlay.addEventListener('click', (ev) => {
      if (ev.target === overlay) closeLegendaryPetForgeModal();
    });

    return overlay;
  }

  // ---------------------------------------------------------------------------
  // Module Init & Export (Works smoothly in `OASIS_MVP_MODE` with ZERO 404s!)
  // ---------------------------------------------------------------------------
  function init() {
    if (initialized) return GachaCinema;
    initialized = true;
    injectStyles();

    if (typeof document !== 'undefined' && !hallEscListenerBound) {
      hallEscListenerBound = true;
      document.addEventListener('keydown', (ev) => {
        if (ev.isComposing || ev.keyCode === 229) return;
        if (ev.key !== 'Escape') return;
        if (document.getElementById(LEGENDARY_FORGE_OVERLAY_ID)) {
          closeLegendaryPetForgeModal();
          return;
        }
        if (activeSession) {
          if (!activeSession.isRevealed()) {
            activeSession.skip();
          } else {
            closeCinema(true);
            refreshOpenHallModal();
          }
          return;
        }
        if (document.getElementById(HALL_OVERLAY_ID)) {
          closeHallModal();
        }
      });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          if (activeSession && activeSession.audio) {
            try { activeSession.audio.stopAll(); } catch (_) {}
          }
          stopGachaSummonBgmCleanly();
        }
      });
      if (global.DioramaState && typeof global.DioramaState.on === 'function') {
        global.DioramaState.on('map:changed', () => {
          const ds = global.DioramaState;
          const nextMap = String((ds && ds.state && ds.state.currentMap) || 'studio').trim().toLowerCase();
          if (nextMap !== 'gacha_hall') {
            const hadAnyGachaOpen = Boolean(
              activeSession ||
              document.getElementById(LEGENDARY_FORGE_OVERLAY_ID) ||
              document.getElementById(HALL_OVERLAY_ID)
            );
            const bgmEng = getBgmEngine();
            const wasPlayingGacha = Boolean(bgmEng && typeof bgmEng.isPlayingGachaBgm === 'function' && bgmEng.isPlayingGachaBgm());
            if (activeSession) closeCinema(false);
            if (document.getElementById(LEGENDARY_FORGE_OVERLAY_ID)) closeLegendaryPetForgeModal();
            if (document.getElementById(HALL_OVERLAY_ID)) closeHallModal();
            if (hadAnyGachaOpen || wasPlayingGacha) {
              stopGachaSummonBgmCleanly();
            }
          }
        });
        global.DioramaState.on('economy:points', () => {
          if (typeof activeHallSyncBalance === 'function') {
            try { activeHallSyncBalance(); } catch (_) {}
          }
        });
      }
      const onLangSwitch = () => {
        if (document.getElementById(HALL_OVERLAY_ID)) {
          refreshOpenHallModal();
        }
      };
      if (typeof global.addEventListener === 'function') {
        global.addEventListener('oasis:lang-changed', onLangSwitch);
        global.addEventListener('oasis:langChanged', onLangSwitch);
      }
    }
    return GachaCinema;
  }

  const GachaCinema = {
    VERSION: '33.2.0-starlight-wish-hall',
    SINGLE_COST: MVP_SINGLE_COST,
    TEN_COST: MVP_TEN_COST,
    PITY_MAX: MVP_PITY_MAX,
    VARIANT_META,
    SHOWCASE_POOL,
    BANNER_POOLS_BY_KEY,
    GACHA_BANNER_KV_ASSETS,
    GACHA_CUTSCENE_ASSETS,
    JJK_GACHA_BGM_SRC,
    GACHA_SUMMON_BGM_SRC,
    GACHA_REVEAL_SFX,
    init,
    playSummon,
    playDemoVariant,
    playCardRevealSfx,
    stopGachaPriorityRevealSfxIfActive,
    getRewardDestinationLabel,
    openBackpackFromGacha,
    executeStandalonePull,
    isStarlightUnlimited: isUnlimitedStarlight,
    openModal: openHallModal,
    open: openHallModal,
    openHallModal,
    openGachaHall: openHallModal,
    closeModal: closeHallModal,
    close: closeHallModal,
    closeHallModal,
    closeCinema,
    openLegendaryPetForgeModal,
    closeLegendaryPetForgeModal,
    forgePetFromSourceCodeBridge,
    ensureJjkGachaBgmPlaying,
    isOpen: () => Boolean(
      typeof document !== 'undefined' && (
        document.getElementById(HALL_OVERLAY_ID) ||
        document.getElementById(CINEMA_OVERLAY_ID) ||
        document.getElementById(LEGENDARY_FORGE_OVERLAY_ID)
      )
    ),
    setPreferredStyle: (style) => {
      preferredSsrStyle = normalizeSsrStyle(style);
      return preferredSsrStyle;
    },
    getPreferredStyle: () => preferredSsrStyle,
  };

  global.OasisGachaCinema = GachaCinema;
  global.OasisModules = global.OasisModules || {};
  global.OasisModules.GachaCinema = GachaCinema;
  if (typeof global.OasisModules.register === 'function') {
    try { global.OasisModules.register('GachaCinema', GachaCinema); } catch (_) {}
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => init(), { once: true });
    } else {
      init();
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = GachaCinema;
  }
})(typeof window !== 'undefined' ? window : globalThis);
