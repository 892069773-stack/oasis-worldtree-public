/**
 * modules/gacha_cinema.js — 《绿洲工区 · 世界树》原创「摇动世界树 · 命运金果大祈愿」剧场
 * Namespace: `window.OasisModules.GachaCinema`
 *
 * Original World-Tree Gacha Ritual & Cinema System:
 * - Phase A: Interactive Sunlit World-Tree Pull Ritual (`拉绳摇树` click / downward drag, auto-snaps smoothly at 0.72s)
 * - Phase B: Pure CSS/Canvas Shooting-Star & Golden-Card Reveal Animations (ZERO external media files, 0 HTTP 404s!)
 * - 3 Original 5★ Signature Celebrations (Pure 2D Storybook Canvas + Procedural Web Audio):
 *     1. `capybara`   — 🍊 水豚大仙·金果天降 (Zen Fortune: sunglasses capybara on pastel rainbow cloud nods calmly -> giant golden yuzu splits!)
 *     2. `corgi_crit` — 🐶 小度暴击·紫变金逆转！(Hilarious Fake-Out: calm 4★ purple fruit -> record scratch -> lobby Corgi 小度 headbutts it to gold!)
 *     3. `tehtaric`   — ☕ 南洋拉茶·金杯倾泻 (Workplace Chill Epic: golden kopitiam teapot slow-mo pours liquid-gold starlight teh tarik -> golden fireworks!)
 * - Tactile 3D Flipping Blind-Box Fruit Card Reveal Stage (`世界树盲盒果实卡`) with staggered wave flip & Volcengine Ark 5★ blessing banner
 * - Zero CSS blur overlay filters, strict `esc()` XSS escaping, honors `DioramaState.isAudioMuted()`, clean legacy alias mapping
 */
(function (global) {
  'use strict';

  const MODULE_VERSION = '32.0.0';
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
      canvasDurationMs: 3600,
    },
    corgi_crit: {
      id: 'corgi_crit',
      emoji: '🐶',
      shortLabel: '🐶 小度暴击·紫变金逆转',
      shortLabelEn: '🐶 Corgi Crit · Purple-to-Gold Flip',
      shortLabelJa: '🐶 コーギー会心・紫から金へ大逆転',
      fullTitle: '小度暴击 · 紫变金逆转！',
      fullTitleEn: 'Xiaodu Corgi Crit · Golden Reversal!',
      fullTitleJa: 'シャオドゥ会心・黄金大逆転！',
      subtitle: '本来只是紫果…小度闪电头槌护主改命成金卡！',
      subtitleEn: 'Looks like 4★ purple... until Corgi Xiaodu headbutts it into 5★ Gold!',
      subtitleJa: '4★紫かと思いきや…コーギーの頭突きで5★黄金カードへ大逆転！',
      calloutSub: '小度护主 · 紫变金暴击！',
      calloutSubEn: 'Corgi Crit · Purple to 5★ Gold!',
      calloutSubJa: 'シャオドゥ会心の一撃・5★黄金確定！',
      badge: '5★ 绿洲彩蛋 · 紫变金暴击',
      badgeEn: '5★ Oasis Special · Crit Reversal',
      badgeJa: '5★ オアシス演出・会心逆転',
      accent: '#fb923c',
      accent2: '#fde047',
      videoSrc: '',
      canvasDurationMs: 3900,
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
      canvasDurationMs: 3700,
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
      canvasDurationMs: 2100,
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
      canvasDurationMs: 1450,
    },
  });

  const MVP_SINGLE_COST = 60;
  const MVP_TEN_COST = 540;
  const MVP_PITY_MAX = 70;
  const GACHA_VOUCHER_LS_KEY = 'oasis_gacha_lucky_vouchers_v1';
  const GACHA_PETS_LS_KEY = 'oasis_gacha_unlocked_pets_v1';
  const LEGENDARY_FORGE_OVERLAY_ID = 'oasis-legendary-pet-forge-modal';
  const JJK_GACHA_BGM_SRC = 'media/bgm/bgm_gacha_jjk.mp3?v=33.0';

  // Upgraded v33.0 Flagship Pool:
  // - 4 Ostentatious 5★ Legendary Outfits (`outfit_091`, `outfit_096`, `outfit_101`, `outfit_107`) with wings/auras/flying swords/drones
  // - 5★ Legendary Pet DIY Source-Code Ticket (`ssr_legendary_pet_diy_ticket` -> guaranteed SR/SSR custom code pet!)
  // - Super-rare 0.6% 5★ Physical Mini-Swag Lucky Ticket (`OASIS-GIFT-XXXX`, hard pity at 70 pulls = 4,200✨!)
  // - 4★ / 5★ Rare Pets (`+10%~+30%` Starlight raid bonus in neighbor Skill bases, coexisting with DIY pets!)
  const SHOWCASE_POOL = Object.freeze({
    SSR: [
      {
        id: 'ssr_legendary_pet_diy_ticket',
        kind: 'legendary_pet_ticket',
        name: '📜 传说级宠物自制券 · 源码召唤契约',
        nameEn: '📜 5★ Legendary Pet DIY Code-Forge Ticket',
        nameJa: '📜 5★ 伝説ペット自作チケット・コード召喚契約',
        icon: '📜',
        rarity: 'SSR',
        stars: 5,
        rewardText: '📜 传说级宠物自制券 ×1（保底锻造 SR/SSR 神宠！）',
        rewardTextEn: '📜 Legendary Pet DIY Ticket ×1 (Guaranteed SR/SSR!)',
        rewardTextJa: '📜 伝説ペット自作券 ×1（SR/SSR確定！）',
        desc: '可在祈愿殿右侧「传说源码锻造台」上传任意代码文件并输入任意角色设定（如：宇智波佐助·轮回眼须佐能乎），100% 锻造出 SR 或 SSR 传说像素神宠！',
        descEn: 'Use at the Arcane Rune Anvil to upload any source code + character prompt (e.g. Uchiha Sasuke) for a guaranteed SR or SSR pixel pet!',
        descJa: '祈願殿の鍛造台で任意のソースコードとキャラ設定（例：うちはサスケ）を入力し、SR/SSR確定の専用ドット霊獣を錬成！',
      },
      {
        id: 'ssr_lucky_swag_ticket',
        isPhysicalTicket: true,
        kind: 'lucky_ticket',
        name: '🎁 实物周边礼品礼券 · 星光欧皇大奖',
        nameEn: '🎁 5★ Lucky Physical Merch Voucher Ticket',
        nameJa: '🎁 5★ 実物グッズ引換ラッキーチケット',
        icon: '🎁',
        rarity: 'SSR',
        stars: 5,
        rewardText: '🎁 匿名实物礼券 OASIS-GIFT-XXXX',
        rewardTextEn: '🎁 Anon Merch Code OASIS-GIFT-XXXX',
        rewardTextJa: '🎁 匿名グッズ券 OASIS-GIFT-XXXX',
        desc: '超稀有 0.6% 欧皇实物周边礼品礼券（70抽硬保底必出）！自动签发唯一匿名码 OASIS-GIFT-XXXX 存入卡包，线下凭码领限定周边，零姓名工号记录！',
        descEn: '0.6% ultra-rare physical merch voucher (guaranteed at 70 pulls)! Issues an anonymous OASIS-GIFT-XXXX code redeemable offline.',
        descJa: '超レア0.6%の実物グッズ引換券（70連天井確定）！匿名コード OASIS-GIFT-XXXX が即時発行されます。',
      },
      {
        id: 'outfit_091',
        kind: 'outfit',
        outfitId: 'outfit_091',
        isExclusiveOutfit: true,
        name: '👑 传说级服装 · 苍穹星神·六翼圣辉礼装',
        nameEn: '👑 5★ Legendary Outfit · Astral Seraph Six-Wing Regalia',
        nameJa: '👑 5★ 伝説衣装・蒼穹星神の六翼聖輝礼装',
        icon: '🪽',
        rarity: 'SSR',
        stars: 5,
        rewardText: '👑 六翼圣辉特效礼装直入衣橱！',
        rewardTextEn: '👑 Six-Wing Halo Regalia Unlocked!',
        rewardTextJa: '👑 六翼オーラ伝説衣装を解放！',
        desc: '传说级全图炫目特效时装！穿戴后在工区、广场与祈愿殿自带舒展六翼圣辉羽翼与头顶黄金星冕光环！',
        descEn: 'Showstopping on-map legendary regalia featuring six luminous seraph wings and a floating golden starlight halo!',
        descJa: 'マップ上で輝く六枚の光の翼と黄金の星冠オーラを纏う伝説級コスチューム！',
      },
      {
        id: 'outfit_096',
        kind: 'outfit',
        outfitId: 'outfit_096',
        isExclusiveOutfit: true,
        name: '👑 传说级服装 · 暗夜君王·黑闪咒力披风',
        nameEn: '👑 5★ Legendary Outfit · Night Sovereign Black-Flash Cloak',
        nameJa: '👑 5★ 伝説衣装・暗夜君主の黒閃呪力マント',
        icon: '⚡',
        rarity: 'SSR',
        stars: 5,
        rewardText: '👑 黑闪红黑雷霆披风直入衣橱！',
        rewardTextEn: '👑 Black-Flash Lightning Cloak Unlocked!',
        rewardTextJa: '👑 黒閃オーラ伝説マントを解放！',
        desc: '传说级咒力特效时装！行走间周身迸发红黑交织的「黒閃」空间雷霆电弧与暗金君王披风残影！',
        descEn: 'Legendary sovereign cloak crackling with crimson-black Kokusen lightning arcs and dark-gold afterimages on the map!',
        descJa: '歩くたびに紅黒の「黒閃」稲妻エフェクトが迸る圧倒的オーラの伝説級マント！',
      },
      {
        id: 'outfit_101',
        kind: 'outfit',
        outfitId: 'outfit_101',
        isExclusiveOutfit: true,
        name: '👑 传说级服装 · 九天剑仙·御剑流光霓裳',
        nameEn: '👑 5★ Legendary Outfit · Nine-Heavens Sword Immortal Robe',
        nameJa: '👑 5★ 伝説衣装・九天剣仙の御剣流光衣',
        icon: '🗡️',
        rarity: 'SSR',
        stars: 5,
        rewardText: '👑 环身飞剑仙霞霓裳直入衣橱！',
        rewardTextEn: '👑 Orbiting Spirit-Swords Robe Unlocked!',
        rewardTextJa: '👑 飛剣周回エフェクト仙衣を解放！',
        desc: '传说级仙侠特效时装！周身三柄青霜灵剑自动环绕护体，漫步绿洲自带九天流光仙霞飘带！',
        descEn: 'Celestial immortal vestments surrounded by orbiting cyan spirit-swords and flowing astral silk ribbons on map!',
        descJa: '周囲を舞う霊剣と流光の羽衣エフェクトが輝く仙侠伝説コスチューム！',
      },
      {
        id: 'outfit_107',
        kind: 'outfit',
        outfitId: 'outfit_107',
        isExclusiveOutfit: true,
        name: '👑 传说级服装 · 赛博神明·霓虹浮游炮战甲',
        nameEn: '👑 5★ Legendary Outfit · Cyber Deity Neon Funnel Armor',
        nameJa: '👑 5★ 伝説衣装・サイバー神明のネオンファンネル装甲',
        icon: '🛸',
        rarity: 'SSR',
        stars: 5,
        rewardText: '👑 霓虹浮游炮神明战甲直入衣橱！',
        rewardTextEn: '👑 Neon Funnel-Drone Mecha Armor Unlocked!',
        rewardTextJa: '👑 浮遊砲ドローン搭載神明装甲を解放！',
        desc: '传说级未来神装！双肩悬浮全息霓虹浮游炮阵列与量子神环，走到哪都是全场最靓焦点！',
        descEn: 'Futuristic deity armor complete with autonomous hovering neon funnel-drones and a quantum holo-ring on map!',
        descJa: '自立浮遊するネオンファンネルと量子ホログラムリングを備えた未来神話アーマー！',
      },
      {
        id: 'ssr_pet_zen_capybara',
        kind: 'pet',
        petStar: 5,
        raidBonusPct: 30,
        petSpecies: 'capybara',
        petEmoji: '🍊',
        auraHex: '#f59e0b',
        name: '5★ 传说灵宠 · 墨镜金柑水豚仙',
        nameEn: '5★ Legendary Pet · Golden Yuzu Capybara',
        nameJa: '5★ 伝説霊獣・金柑サングラスカピバラ',
        icon: '🍊',
        rarity: 'SSR',
        stars: 5,
        rewardText: '🐾 SSR 灵宠（基础战力 225 · 采风 +30%✨）',
        rewardTextEn: '🐾 SSR Pet (225 Base CP · +30% Raid ✨)',
        rewardTextJa: '🐾 SSR 霊獣（基礎戦力225・探索+30%✨）',
        desc: '头顶金柑的 SSR 传说级水豚灵宠！基础战力高达 225，派去隔壁部门 Skill 基地串门偷菜享 +30% 星光加成！',
        descEn: 'SSR sunglasses capybara companion with 225 base CP and +30% Starlight bonus on neighbor Skill raids.',
        descJa: '金柑を乗せたSSRカピバラ霊獣！基礎戦力225＆隣部門スキル基地探索でスターライト +30%！',
      },
      {
        id: 'ssr_pet_star_corgi',
        kind: 'pet',
        petStar: 5,
        raidBonusPct: 28,
        petSpecies: 'shiba',
        petEmoji: '🐶',
        auraHex: '#fb923c',
        name: '5★ 传说灵宠 · 星冕闪电小柯基',
        nameEn: '5★ Legendary Pet · Starlight Crown Corgi',
        nameJa: '5★ 伝説霊獣・星冠ライトニングコーギー',
        icon: '🐶',
        rarity: 'SSR',
        stars: 5,
        rewardText: '🐾 SSR 灵宠（基础战力 225 · 采风 +28%✨）',
        rewardTextEn: '🐾 SSR Pet (225 Base CP · +28% Raid ✨)',
        rewardTextJa: '🐾 SSR 霊獣（基礎戦力225・探索+28%✨）',
        desc: '披着星光披风的 SSR 元气柯基灵宠！与 DIY 灵宠自由切换共存，跨部门基地采风享 +28% 星光加成！',
        descEn: 'SSR caped Corgi pet with 225 base CP! Coexists with your DIY pet and boosts neighbor Skill raids by +28%.',
        descJa: '星マントを纏ったSSRコーギー霊獣！DIYペットと共存し、隣基地探索スターライト +28%！',
      },
    ],
    SR: [
      {
        id: 'sr_pet_silver_fox',
        kind: 'pet',
        petStar: 4,
        raidBonusPct: 20,
        petSpecies: 'calico',
        petEmoji: '🦊',
        auraHex: '#c084fc',
        name: '4★ 稀有灵宠 · 星辉银狐小侦探',
        nameEn: '4★ Rare Pet · Starlight Silver Fox',
        nameJa: '4★ レア霊獣・星輝シルバーフォックス',
        icon: '🦊',
        rarity: 'SR',
        stars: 4,
        rewardText: '🐾 4★ 灵宠（隔壁基地采风星光 +20%）',
        rewardTextEn: '🐾 4★ Pet (+20% Neighbor Raid ✨)',
        rewardTextJa: '🐾 4★ 霊獣（隣基地スキル探索 +20%✨）',
        desc: '嗅觉敏锐的星辉小银狐，去隔壁部门 Skill 基地淘顺手工具享 +20% 星光加成（与 DIY 灵宠共存）！',
        descEn: 'Clever silver fox companion granting +20% Starlight bonus on neighbor Skill raids!',
        descJa: '鼻が利く銀狐の相棒。隣部門スキル基地の探索でスターライト +20% ボーナス！',
      },
      {
        id: 'sr_pet_bamboo_panda',
        kind: 'pet',
        petStar: 4,
        raidBonusPct: 16,
        petSpecies: 'red_panda',
        petEmoji: '🐼',
        auraHex: '#34d399',
        name: '4★ 稀有灵宠 · 暖竹小熊猫团团',
        nameEn: '4★ Rare Pet · Cozy Bamboo Red Panda',
        nameJa: '4★ レア霊獣・竹林レッサーパンダ',
        icon: '🐼',
        rarity: 'SR',
        stars: 4,
        rewardText: '🐾 4★ 灵宠（隔壁基地采风星光 +16%）',
        rewardTextEn: '🐾 4★ Pet (+16% Neighbor Raid ✨)',
        rewardTextJa: '🐾 4★ 霊獣（隣基地スキル探索 +16%✨）',
        desc: '背着小竹篓的暖萌小熊猫，派去隔壁基地串门采风享 +16% 星光加成！',
        descEn: 'Adorable bamboo-basket red panda granting +16% Starlight on neighbor Skill raids!',
        descJa: '竹かごを背負った可愛いレッサーパンダ。隣基地探索でスターライト +16%！',
      },
      {
        id: 'gacha_sr_outfit_021',
        name: '4★ 限定穿搭 · 狮城星耀丝绒晚礼服',
        nameEn: '4★ Outfit · Starlight Velvet Evening Wear',
        nameJa: '4★ 限定衣装・スターライトベルベット',
        icon: '✨',
        rarity: 'SR',
        stars: 4,
        kind: 'outfit',
        outfitId: 'outfit_021',
        isExclusiveOutfit: true,
        rewardText: '👗 4★ 限定穿搭已入衣橱！',
        rewardTextEn: '👗 4★ Outfit Added to Wardrobe!',
        rewardTextJa: '👗 4★ 限定衣装を獲得！',
        desc: '4★ 祈愿限定高定礼服 · 午夜蓝丝绒镶嵌璀璨星钻，解锁后直入随身衣橱永久穿着！',
        descEn: '4★ exclusive midnight-velvet outfit inlaid with starlight gems, unlocked in your wardrobe!',
        descJa: '星粒が煌めくベルベットドレス。随身クローゼットでいつでも着替え可能！',
      },
      {
        id: 'gacha_sr_outfit_025',
        name: '4★ 限定穿搭 · 极昼冰晶圣羽衣',
        nameEn: '4★ Outfit · Aurora Crystal Feather Coat',
        nameJa: '4★ 限定衣装・オーロラクリスタル羽衣',
        icon: '❄️',
        rarity: 'SR',
        stars: 4,
        kind: 'outfit',
        outfitId: 'outfit_025',
        isExclusiveOutfit: true,
        rewardText: '👗 4★ 限定穿搭已入衣橱！',
        rewardTextEn: '👗 4★ Outfit Added to Wardrobe!',
        rewardTextJa: '👗 4★ 限定衣装を獲得！',
        desc: '4★ 祈愿限定高定礼服 · 层叠洁白羽饰散发柔和极光，解锁后直入随身衣橱！',
        descEn: '4★ aurora feather coat with soft shimmer, unlocked permanently in your wardrobe!',
        descJa: '柔らかなオーロラを纏う羽衣コーデ。クローゼットに永久解放！',
      },
      {
        id: 'gacha_sr_outfit_029',
        name: '4★ 限定穿搭 · 银河交响首席燕尾服',
        nameEn: '4★ Outfit · Symphony Maestro Tuxedo',
        nameJa: '4★ 限定衣装・シンフォニーマエストロ礼服',
        icon: '🎻',
        rarity: 'SR',
        stars: 4,
        kind: 'outfit',
        outfitId: 'outfit_029',
        isExclusiveOutfit: true,
        rewardText: '👗 4★ 限定穿搭已入衣橱！',
        rewardTextEn: '👗 4★ Outfit Added to Wardrobe!',
        rewardTextJa: '👗 4★ 限定衣装を獲得！',
        desc: '4★ 祈愿限定高定礼服 · 黑金丝绒燕尾礼服配星光指挥棒，直入随身衣橱！',
        descEn: '4★ black-and-gold maestro tuxedo with starlight baton, unlocked in your wardrobe!',
        descJa: '黒と金のマエストロタキシード。クローゼットに永久追加！',
      },
      {
        id: 'sr_acc_sakura_headset',
        kind: 'accessory',
        outfitId: 'outfit_019',
        name: '4★ 潮玩配饰 · 樱花降噪猫耳耳机',
        nameEn: '4★ Accessory · Sakura Cat-Ear Headphones',
        nameJa: '4★ アクセ・桜ネコミミヘッドホン',
        icon: '🎧',
        rarity: 'SR',
        stars: 4,
        rewardText: '🎀 4★ 配饰穿搭 + 💎紫水晶×1',
        rewardTextEn: '🎀 4★ Accessory + 💎Amethyst×1',
        rewardTextJa: '🎀 4★ アクセ + 💎アメジスト×1',
        mats: { amber: 1, leaf: 2 },
        desc: '沉浸攻坚必备的樱花粉发光猫耳耳机配饰，附赠世界树紫水晶建材！',
        descEn: 'Glowing sakura cat-ear headphones for cozy deep-focus sessions, plus 1 Amethyst!',
        descJa: '集中モードにぴったりの桜色ネコミミヘッドホン＋アメジスト×1！',
      },
    ],
    R: [
      {
        id: 'r_pet_dew_duck',
        kind: 'pet',
        petStar: 3,
        raidBonusPct: 10,
        petSpecies: 'otter',
        petEmoji: '🐤',
        auraHex: '#38bdf8',
        name: '3★ 萌宠伙伴 · 晨露荷叶小黄鸭',
        nameEn: '3★ Companion · Lotus Leaf Duckling',
        nameJa: '3★ 相棒ペット・蓮の葉アヒルちゃん',
        icon: '🐤',
        rarity: 'R',
        stars: 3,
        rewardText: '🐾 3★ 萌宠（隔壁基地采风星光 +10%）',
        rewardTextEn: '🐾 3★ Pet (+10% Neighbor Raid ✨)',
        rewardTextJa: '🐾 3★ ペット（隣基地探索 +10%✨）',
        desc: '顶着翠绿荷叶的元气小黄鸭，陪你去隔壁 Skill 基地串门享 +10% 星光加成！',
        descEn: 'Cute duckling wearing a lotus leaf hat! Grants +10% Starlight on neighbor Skill raids.',
        descJa: '蓮の葉帽子をかぶった可愛いアヒル。隣基地探索でスターライト +10%！',
      },
      {
        id: 'r_acc_sunglasses',
        kind: 'accessory',
        outfitId: 'outfit_007',
        name: '3★ 趣味配饰 · 佛系像素小墨镜',
        nameEn: '3★ Accessory · Chill Pixel Sunglasses',
        nameJa: '3★ アクセ・ゆるピクセルサングラス',
        icon: '🕶️',
        rarity: 'R',
        stars: 3,
        mats: { wood: 2, leaf: 2 },
        rewardText: '🕶️ 趣味配饰 + 🪵木头×2 · 🍃绿叶×2',
        rewardTextEn: '🕶️ Pixel Shades + 🪵Wood×2 · 🍃Leaf×2',
        rewardTextJa: '🕶️ サングラス + 🪵木材×2・🍃若葉×2',
        desc: '水豚同款松弛感像素小墨镜，还附赠盖房造宠用的木头与绿叶建材！',
        descEn: 'Capybara-style pixel sunglasses plus Wood & Leaf crafting materials!',
        descJa: 'カピバラとお揃いのピクセルサングラス＋建築・ペット用素材セット！',
      },
      {
        id: 'r_acc_beret',
        kind: 'accessory',
        outfitId: 'outfit_005',
        name: '3★ 穿搭单品 · 暖杏色画家贝雷帽',
        nameEn: '3★ Outfit Item · Warm Apricot Beret',
        nameJa: '3★ コーデ小物・暖色ベレー帽',
        icon: '🎨',
        rarity: 'R',
        stars: 3,
        mats: { leaf: 3, dew: 1 },
        rewardText: '🎨 穿搭单品 + 🍃绿叶×3 · 💧露水×1',
        rewardTextEn: '🎨 Cozy Beret + 🍃Leaf×3 · 💧Dew×1',
        rewardTextJa: '🎨 ベレー帽 + 🍃若葉×3・💧朝露×1',
        desc: '温柔百搭的绘本风画家贝雷帽，顺手解锁衣橱穿搭并获赠绿叶与晨露！',
        descEn: 'Storybook painter beret that unlocks a cozy look and grants Leaf & Dew materials!',
        descJa: '絵本風の可愛いベレー帽。コーデ解放＆若葉と朝露のおまけ付き！',
      },
      {
        id: 'r_acc_scarf',
        kind: 'accessory',
        outfitId: 'outfit_006',
        name: '3★ 穿搭单品 · 晴空条纹针织围巾',
        nameEn: '3★ Outfit Item · Sky-Blue Knit Scarf',
        nameJa: '3★ コーデ小物・青空ニットマフラー',
        icon: '🧣',
        rarity: 'R',
        stars: 3,
        mats: { wood: 2, dew: 2 },
        rewardText: '🧣 穿搭单品 + 🪵木头×2 · 💧露水×2',
        rewardTextEn: '🧣 Knit Scarf + 🪵Wood×2 · 💧Dew×2',
        rewardTextJa: '🧣 マフラー + 🪵木材×2・💧朝露×2',
        desc: '空调房保暖又好看的针织小围巾，附赠木头与清晨露水建材！',
        descEn: 'Cozy office knit scarf plus Wood & Morning Dew materials for your Skill base!',
        descJa: 'オフィスで重宝するふんわりマフラー＋木材＆朝露の素材セット！',
      },
      {
        id: 'r_acc_clover_pin',
        kind: 'accessory',
        outfitId: 'outfit_002',
        name: '3★ 幸运胸针 · 世界树四叶草徽章',
        nameEn: '3★ Lucky Pin · World-Tree Clover Badge',
        nameJa: '3★ ラッキーピン・四つ葉クローバーバッジ',
        icon: '🍀',
        rarity: 'R',
        stars: 3,
        mats: { leaf: 2, dew: 2 },
        rewardText: '🍀 幸运胸针 + 🍃绿叶×2 · 💧露水×2',
        rewardTextEn: '🍀 Clover Pin + 🍃Leaf×2 · 💧Dew×2',
        rewardTextJa: '🍀 四つ葉ピン + 🍃若葉×2・💧朝露×2',
        desc: '别在衣领上的四叶草小胸针：“愿今天需求顺畅、代码零报错！”',
        descEn: 'A four-leaf clover lapel pin wishing you zero bugs and smooth launches today!',
        descJa: '襟元に飾る四つ葉のピンバッジ。「今日もバグゼロで定時退勤できますように！」',
      },
    ],
  });

  const FALLBACK_SSR_BLESSINGS = Object.freeze({
    capybara: [
      '水豚大仙淡定一点头，命运金柑稳稳落进你掌心——不卷不急，今天情绪稳定又暴富！',
      '墨镜一戴谁也不爱，唯独偏爱你这发金果！水豚大仙赐你一周方案一遍过！',
      '心静自然出金！踩着彩云路过的水豚大仙把今日份头等奖轻轻放在你工位上啦！',
    ],
    corgi_crit: [
      '本来以为只是紫果，大厅小度一个闪电头槌直接帮你撞出 5★ 金光！护主改命太顶了！',
      '紫变金暴击触发！小度绝不允许自家同事当非酋，今天必须给小度加双份鸡腿！',
      '刚准备叹气就被小度闪电截胡——一记快乐头槌劈开漫天金烟花，工区欧皇就是你！',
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

  let jjkBgmAudioEl = null;

  function ensureJjkGachaBgmPlaying() {
    if (isAudioMuted()) {
      pauseFallbackJjkAudio();
      return false;
    }
    const bgmEngine = global.OasisBgmEngine || (global.OasisModules && global.OasisModules.OasisBgmEngine) || null;
    if (bgmEngine && typeof bgmEngine.playGachaHallBgm === 'function') {
      try {
        bgmEngine.playGachaHallBgm();
        return true;
      } catch (_) {}
    }
    if (typeof document !== 'undefined' && typeof global.Audio === 'function') {
      try {
        if (!jjkBgmAudioEl) {
          jjkBgmAudioEl = document.getElementById('oasis-gacha-jjk-bgm-audio');
          if (!jjkBgmAudioEl) {
            jjkBgmAudioEl = new global.Audio(JJK_GACHA_BGM_SRC);
            jjkBgmAudioEl.id = 'oasis-gacha-jjk-bgm-audio';
            jjkBgmAudioEl.loop = true;
            jjkBgmAudioEl.preload = 'auto';
            jjkBgmAudioEl.volume = 0.48;
            if (document.body) {
              jjkBgmAudioEl.style.display = 'none';
              document.body.appendChild(jjkBgmAudioEl);
            }
          }
        }
        jjkBgmAudioEl.muted = isAudioMuted();
        if (jjkBgmAudioEl.paused && !jjkBgmAudioEl.muted) {
          const p = jjkBgmAudioEl.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
        return true;
      } catch (_) {}
    }
    return false;
  }

  function pauseFallbackJjkAudio() {
    if (jjkBgmAudioEl) {
      try { jjkBgmAudioEl.pause(); } catch (_) {}
    }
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
    const ds = global.DioramaState || null;
    const curMap = (ds && typeof ds.getCurrentMap === 'function')
      ? ds.getCurrentMap()
      : (ds && ds.state && ds.state.currentMap) || 'studio';
    if (curMap === 'gacha_hall') return;
    pauseFallbackJjkAudio();
    const bgmEngine = global.OasisBgmEngine || (global.OasisModules && global.OasisModules.OasisBgmEngine) || null;
    if (bgmEngine) {
      try {
        if (typeof bgmEngine.syncToCurrentMap === 'function') bgmEngine.syncToCurrentMap();
        else if (typeof bgmEngine.playForMap === 'function') bgmEngine.playForMap(curMap);
      } catch (_) {}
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
    const bonusPct = Math.max(10, Math.min(32, Math.round(Number(pick.raidBonusPct) || 15)));
    const petRarity = pick.rarity === 'SSR' ? 'SSR' : (pick.rarity === 'SR' ? 'SR' : 'B');
    try {
      if (global.localStorage) {
        const prev = JSON.parse(global.localStorage.getItem(GACHA_PETS_LS_KEY) || '[]');
        const arr = Array.isArray(prev) ? prev : [];
        const filtered = arr.filter(p => p && p.id !== pick.id);
        filtered.unshift({
          id: pick.id,
          name: pick.name,
          rarity: petRarity,
          level: 1,
          icon: pick.petEmoji || pick.icon || '🐾',
          stars: pick.petStar || pick.stars || 4,
          raidBonusPct: bonusPct,
          species: pick.petSpecies || 'capybara',
          auraHex: pick.auraHex || '#f59e0b',
          unlockedAt: Date.now(),
        });
        global.localStorage.setItem(GACHA_PETS_LS_KEY, JSON.stringify(filtered.slice(0, 20)));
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
        name: String(pick.name || '星光灵宠').replace(/^[345]★\s*[^·]+·\s*/, '').slice(0, 14),
        species: pick.petSpecies || 'capybara',
        emoji: pick.petEmoji || pick.icon || '🐾',
        rarity: petRarity,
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
            ds.saveCustomAiPet(gachaPetObj, { silent: true });
          }
        }
      }
    } catch (_) {}
    return bonusPct;
  }

  function getPlayerContext() {
    let playerName = '绿洲探索者';
    let deptName = '全球产品研发中心工区';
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

    function playCardFlipSfx(rarity) {
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      if (rarity === 'SSR') {
        [523.25, 659.25, 783.99, 1046.5, 1567.98].forEach((f, idx) => {
          playTone(audioCtx, f, idx * 0.045, 0.78, { type: 'sine', gain: 0.11, attack: 0.008 });
        });
      } else if (rarity === 'SR') {
        playTone(audioCtx, 659.25, 0.0, 0.35, { type: 'sine', gain: 0.085, attack: 0.006 });
        playTone(audioCtx, 987.77, 0.045, 0.42, { type: 'triangle', gain: 0.075, attack: 0.006 });
      } else {
        playTone(audioCtx, 740, 0.0, 0.14, { type: 'sine', endFreq: 920, gain: 0.055, attack: 0.005 });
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

  // Illustrated Lobby Corgi 小度 (`🐶`) — Flying Hero Dive & Triumphant Wag Pose!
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
    const TREE_INTRO_MS = 1180; // AAA Astral Rift Tear + Meteor Cluster + Stained-Glass Shatter + Kokusen Escalation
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

      // Auto-pull gracefully at 0.68s..0.84s if player hasn't manually dragged
      if (phase === 'WAITING_PULL' && !userDragging && elapsedAll >= 680) {
        pullStretch = clamp((elapsedAll - 680) / 160, 0, 1);
        if (elapsedAll >= 840) {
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

          // 3) Dramatic Rarity Escalation: Crimson-Black Flash (`黒閃`) -> Rainbow-Gold Supernova on 5★ SSR!
          if (isSsr && dtSnap >= 0.52) {
            const tk = dtSnap - 0.52;
            // Brief inverted impact flash frame (`黒閃` strike!)
            if (tk < 0.09) {
              ctx.fillStyle = 'rgba(9, 9, 11, 0.92)';
              ctx.fillRect(-40, -40, w + 80, h + 80);
            }
            drawKokusenBlackFlashBolts(ctx, cx, cy, Math.max(w, h) * 0.72, dtSnap, clamp(1 - tk / 0.55, 0, 1));

            // Rainbow-Gold Supernova Expanding Shockwave Ring
            const ringR = easeOutCubic(clamp(tk / 0.62, 0, 1)) * Math.max(w, h) * 0.75;
            ctx.save();
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = Math.max(3, 18 * (1 - tk / 0.66));
            ctx.beginPath();
            ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Final supernova bloom cut into signature story
          if (dtSnap > 0.94) {
            const flash = clamp((dtSnap - 0.94) / 0.24, 0, 1);
            ctx.fillStyle = isSsr
              ? `rgba(255, 251, 235, ${flash * 0.92})`
              : `rgba(245, 208, 254, ${flash * 0.48})`;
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
      const tStory = Math.max(0, tStoryMs / 1000);
      const storyDurSec = (meta.canvasDurationMs - TREE_INTRO_MS) / 1000;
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
        // 🐶 小度暴击·紫变金逆转！(Hilarious Fake-Out Twist!)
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

        // ACT III: Corgi 小度 streaks in from the left and HEADBUTTS the purple fruit!
        if (isCharge) {
          const ct = easeInOutCubic((tStory - 1.10) / 0.52);
          const corgiX = lerp(-w * 0.14, cushionX - 58 * scale, ct);
          const corgiY = lerp(h * 0.34, cushionY - 18 * scale, ct) - Math.sin(ct * Math.PI) * 58 * scale;
          drawLobbyCorgiHero(ctx, corgiX, corgiY, scale * 1.12, 'dive', tSec);
        }

        // ACT IV: IMPACT! Purple shell shatters into BLINDING GOLDEN FIREWORKS & 小度 celebrates!
        if (isImpact) {
          const ti = tStory - 1.62;
          if (!calledComicBanner && typeof opts.onShowComicBanner === 'function') {
            calledComicBanner = true;
            opts.onShowComicBanner('🐶 小度护主暴击 · 紫变金！！');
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

          // Triumphant Corgi 小度 lands proudly beside the golden core wagging its tail!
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

        // Final 0.95s 5★ Splash Reveal Card before transitioning to 10-pull matrix
        if (remainSec <= 1.05 && opts.featuredSsrItem) {
          const spT = easeOutBack(clamp((1.05 - remainSec) / 0.38, 0, 1));
          const spItem = opts.featuredSsrItem;
          ctx.save();
          ctx.translate(w * 0.5, h * 0.22);
          ctx.scale(spT, spT);
          ctx.fillStyle = 'rgba(17, 24, 39, 0.90)';
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3;
          ctx.beginPath();
          traceRoundRect(ctx, -230, -44, 460, 88, 18);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fde047';
          ctx.font = '900 15px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('★★★★★ 5★ LEGENDARY SPLASH REVEAL ★★★★★', 0, -16);
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 21px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
          ctx.fillText(`${spItem.icon || '👑'} ${spItem.dispName || spItem.name}`, 0, 18);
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
  // Stylesheet Injection (Solid Opaque Cozy World-Tree Theme · Zero Blur Filter)
  // ---------------------------------------------------------------------------
  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
/* === World Tree Wishing Hall Modal (#oasis-gacha-hall-overlay) · Warm Storybook Parchment === */
#${HALL_OVERLAY_ID} {
  position: fixed;
  inset: 0;
  z-index: 9920;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: rgba(30, 27, 24, 0.58);
  padding: 18px;
  font-family: "Nunito", "Quicksand", -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
  animation: ogcFadeIn 0.2s ease-out;
}
.ogc-hall-card {
  width: min(940px, 95vw);
  max-height: 92vh;
  overflow-y: auto;
  border-radius: 20px;
  background: #FFF8EA;
  border: 3px solid #1E1B18;
  box-shadow: 0 8px 0 #1E1B18, 0 18px 40px rgba(30, 27, 24, 0.28);
  padding: 0 0 20px;
  color: #1E1B18;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.ogc-hall-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 16px 22px 14px;
  background: #F4E4C1;
  border-bottom: 2px solid #1E1B18;
}
.ogc-hall-card > *:not(.ogc-hall-head) {
  margin-left: 22px;
  margin-right: 22px;
}
.ogc-hall-title-wrap {
  display: flex;
  align-items: center;
  gap: 13px;
}
.ogc-hall-orb {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26px;
  background: #FEF3C7;
  border: 2.5px solid #1E1B18;
  box-shadow: 0 3px 0 #1E1B18;
  flex-shrink: 0;
}
.ogc-hall-title {
  margin: 0;
  font-size: 20px;
  font-weight: 900;
  color: #1E1B18;
  letter-spacing: 0.2px;
}
.ogc-hall-sub {
  margin: 3px 0 0;
  font-size: 13px;
  font-weight: 700;
  color: #574B3F;
}
.ogc-hall-head-right {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}
.ogc-balance-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 14px;
  border-radius: 999px;
  background-color: #FFFFFF;
  border: 2px solid #1E1B18;
  box-shadow: 0 3px 0 #1E1B18;
  color: #B45309;
  font-size: 14px;
  font-weight: 900;
  font-variant-numeric: tabular-nums;
}
.ogc-close-btn {
  appearance: none;
  width: 36px;
  height: 36px;
  border-radius: 11px;
  background-color: #FAF1DE;
  border: 2px solid #1E1B18;
  box-shadow: 0 3px 0 #1E1B18;
  color: #1E1B18;
  font-size: 16px;
  font-weight: 900;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.14s ease, transform 0.12s ease;
}
.ogc-close-btn:hover {
  background-color: #FDE68A;
  transform: translateY(-1px);
}
.ogc-pity-box {
  background-color: #FFFFFF;
  border: 2px solid #2A231D;
  border-radius: 15px;
  padding: 13px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ogc-pity-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.ogc-pity-label {
  font-size: 13.5px;
  font-weight: 900;
  color: #1E1B18;
}
.ogc-pity-tip {
  font-size: 12.5px;
  font-weight: 800;
  color: #15803D;
}
.ogc-pity-track {
  height: 12px;
  border-radius: 999px;
  background-color: #F5EBD6;
  border: 2px solid #1E1B18;
  overflow: hidden;
}
.ogc-pity-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #16A34A 0%, #F59E0B 65%, #EA580C 100%);
  transition: width 0.35s ease;
}
.ogc-style-section {
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.ogc-sec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.ogc-sec-title {
  font-size: 14px;
  font-weight: 900;
  color: #1E1B18;
}
.ogc-sec-hint {
  font-size: 12px;
  font-weight: 700;
  color: #574B3F;
}
.ogc-style-pills {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
.ogc-style-pill {
  appearance: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 13px;
  border-radius: 14px;
  background-color: #FFFFFF;
  border: 2px solid #2A231D;
  box-shadow: 0 3px 0 #1E1B18;
  color: #1E1B18;
  text-align: left;
  cursor: pointer;
  transition: transform 0.14s ease, background-color 0.14s ease;
}
.ogc-style-pill:hover {
  transform: translateY(-2px);
  background-color: #FFFBF0;
}
.ogc-style-pill.capybara { background: #FEF3C7; border-color: #1E1B18; }
.ogc-style-pill.corgi_crit { background: #FFEDD5; border-color: #1E1B18; }
.ogc-style-pill.tehtaric { background: #DCFCE7; border-color: #1E1B18; }
.ogc-style-pill-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 13.5px;
  font-weight: 900;
  color: #1E1B18;
}
.ogc-style-pill-tag {
  font-size: 10.5px;
  font-weight: 800;
  padding: 2px 8px;
  border-radius: 999px;
  background-color: #1E1B18;
  border: 1px solid #1E1B18;
  color: #FFF8EA;
  white-space: nowrap;
}
.ogc-style-pill-desc {
  font-size: 12px;
  line-height: 1.48;
  color: #574B3F;
  font-weight: 600;
}
.ogc-featured-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 9px;
}
.ogc-featured-item {
  border-radius: 14px;
  padding: 11px 10px;
  background-color: #FFFFFF;
  border: 2px solid #2A231D;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 5px;
}
.ogc-featured-item.ssr {
  background: linear-gradient(180deg, #FFFBEB 0%, #FEF3C7 100%);
  border: 2px solid #1E1B18;
}
.ogc-featured-item.sr {
  background: linear-gradient(180deg, #FAF5FF 0%, #F3E8FF 100%);
  border: 2px solid #1E1B18;
}
.ogc-featured-ico {
  font-size: 26px;
  line-height: 1.1;
}
.ogc-featured-badge {
  font-size: 10.5px;
  font-weight: 900;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1.5px solid #1E1B18;
}
.ogc-featured-item.ssr .ogc-featured-badge { background-color: #F59E0B; color: #1E1B18; }
.ogc-featured-item.sr .ogc-featured-badge { background-color: #7C3AED; color: #FFFFFF; }
.ogc-featured-name {
  font-size: 12px;
  font-weight: 800;
  color: #1E1B18;
  line-height: 1.35;
}
.ogc-cta-row {
  display: grid;
  grid-template-columns: 1fr 1.45fr;
  gap: 12px;
}
.ogc-pull-btn {
  appearance: none;
  border-radius: 14px;
  padding: 13px 16px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  border: 2.5px solid #1E1B18;
  box-shadow: 0 4px 0 #1E1B18;
  transition: transform 0.14s ease, background-color 0.14s ease;
}
.ogc-pull-btn:hover {
  transform: translateY(-2px);
}
.ogc-pull-btn:active {
  transform: translateY(2px);
  box-shadow: 0 1px 0 #1E1B18;
}
.ogc-pull-btn.single {
  background: #16A34A;
  color: #FFFFFF;
}
.ogc-pull-btn.single:hover {
  background: #15803D;
}
.ogc-pull-btn.ten {
  background: #F59E0B;
  color: #1E1B18;
}
.ogc-pull-btn.ten:hover {
  background: #FBBF24;
}
.ogc-pull-main {
  font-size: 15.5px;
  font-weight: 900;
}
.ogc-pull-sub {
  font-size: 12px;
  font-weight: 700;
  opacity: 0.92;
}
.ogc-hall-warn {
  min-height: 18px;
  font-size: 12.5px;
  font-weight: 800;
  color: #B91C1C;
  text-align: center;
}
.ogc-pool-details {
  border-radius: 13px;
  background-color: #F5EBD6;
  border: 2px solid #2A231D;
  padding: 10px 14px;
  font-size: 12.5px;
  color: #1E1B18;
}
.ogc-pool-details summary {
  cursor: pointer;
  list-style: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 800;
  color: #1E1B18;
}
.ogc-pool-details summary::-webkit-details-marker { display: none; }
.ogc-rate-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 9px;
}
.ogc-rate-pill {
  font-size: 11.5px;
  font-weight: 800;
  padding: 3px 10px;
  border-radius: 999px;
  border: 1.5px solid #1E1B18;
}
.ogc-rate-pill.ssr { background-color: #FDE68A; color: #1E1B18; }
.ogc-rate-pill.sr  { background-color: #E9D5FF; color: #4C1D95; }
.ogc-rate-pill.r   { background-color: #DCFCE7; color: #166534; }
.ogc-pool-list {
  margin-top: 9px;
  font-size: 12px;
  line-height: 1.58;
  color: #574B3F;
  font-weight: 600;
}

/* === Fullscreen World-Tree Cinema Theater (#oasis-gacha-cinema-overlay) === */
#${CINEMA_OVERLAY_ID} {
  position: fixed;
  inset: 0;
  z-index: 9960;
  background-color: #0b1614;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
  animation: ogcFadeIn 0.16s ease-out;
}
.ogc-cinema-stage {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background-color: #0d211d;
  touch-action: none;
  user-select: none;
  cursor: pointer;
}
.ogc-cinema-video {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
  transition: opacity 0.22s ease;
  background-color: #080d12;
  z-index: 1;
}
.ogc-cinema-video.active {
  opacity: 1;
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
.ogc-letterbox-bar {
  position: absolute;
  left: 0;
  right: 0;
  height: 36px;
  background-color: #090d14;
  z-index: 4;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.3s ease;
}
.ogc-letterbox-bar.top {
  top: 0;
  border-bottom: 1px solid rgba(253, 224, 71, 0.32);
}
.ogc-letterbox-bar.bottom {
  bottom: 0;
  border-top: 1px solid rgba(253, 224, 71, 0.32);
}
.ogc-letterbox-bar.show {
  opacity: 1;
}
.ogc-pull-prompt {
  position: absolute;
  left: 50%;
  top: 67%;
  transform: translate(-50%, -50%);
  z-index: 5;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  padding: 10px 22px;
  border-radius: 999px;
  background-color: #162921;
  border: 2px solid #fde047;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.52);
  color: #fef08a;
  pointer-events: none;
  animation: ogcFloatBob 1.1s ease-in-out infinite;
  transition: opacity 0.18s ease, transform 0.18s ease;
}
.ogc-pull-prompt.hidden {
  opacity: 0;
  transform: translate(-50%, -35%) scale(0.92);
}
.ogc-pull-prompt-main {
  font-size: 16px;
  font-weight: 900;
  letter-spacing: 0.6px;
}
.ogc-pull-prompt-sub {
  font-size: 11.5px;
  color: #a7f3d0;
  font-weight: 700;
}
/* Sleek Anime Bottom-Left Title Callout Card (Never blocks video center!) */
.ogc-anime-callout {
  position: absolute;
  left: 28px;
  bottom: 54px;
  z-index: 6;
  max-width: min(440px, 84vw);
  padding: 13px 18px;
  border-radius: 16px;
  background-color: #111824;
  border: 2px solid #fbbf24;
  border-left: 6px solid #fde047;
  box-shadow: 0 16px 38px rgba(0, 0, 0, 0.68);
  color: #ffffff;
  opacity: 0;
  transform: translateX(-28px);
  pointer-events: none;
  transition: opacity 0.32s ease, transform 0.34s cubic-bezier(0.2, 0.9, 0.25, 1);
}
.ogc-anime-callout.show {
  opacity: 1;
  transform: translateX(0);
}
.ogc-anime-callout.tier-sr {
  border-color: #c084fc;
  border-left-color: #e879f9;
}
.ogc-callout-badge {
  display: inline-block;
  font-size: 10.5px;
  font-weight: 900;
  padding: 2px 9px;
  border-radius: 999px;
  background-color: #fde047;
  color: #1c1002;
  margin-bottom: 5px;
}
.ogc-anime-callout.tier-sr .ogc-callout-badge {
  background-color: #d8b4fe;
  color: #2e1065;
}
.ogc-callout-title {
  font-size: 22px;
  font-weight: 900;
  color: #fef08a;
  letter-spacing: 0.5px;
  line-height: 1.2;
}
.ogc-anime-callout.tier-sr .ogc-callout-title {
  color: #f3e8ff;
}
.ogc-callout-sub {
  margin-top: 4px;
  font-size: 12.5px;
  color: #cbd5e1;
  font-weight: 600;
}
/* Bold Comic Reversal Banner (for Corgi Crit headbutt beat!) */
.ogc-comic-banner {
  position: absolute;
  left: 50%;
  top: 14%;
  transform: translate(-50%, -18px) scale(0.84) rotate(-2deg);
  z-index: 7;
  padding: 10px 26px;
  border-radius: 14px;
  background: linear-gradient(135deg, #f59e0b 0%, #fde047 100%);
  border: 3px solid #18181b;
  box-shadow: 0 10px 0 #18181b, 0 18px 36px rgba(0, 0, 0, 0.6);
  color: #18181b;
  font-size: 24px;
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
  top: 46px;
  right: 22px;
  z-index: 9970;
  appearance: none;
  padding: 8px 16px;
  border-radius: 999px;
  background-color: #142029;
  border: 1.5px solid #fde047;
  color: #fef08a;
  font-size: 13px;
  font-weight: 900;
  cursor: pointer;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.56);
  transition: transform 0.14s ease, background-color 0.14s ease;
}
.ogc-skip-btn:hover {
  transform: translateY(-1px);
  background-color: #1f333f;
}

/* === Tactile 3D Blind-Box Fruit Card Reveal Stage (Warm Cream + Gold + Bold Black Border) === */
.ogc-reveal-stage {
  position: relative;
  width: 100%;
  height: 100%;
  overflow-y: auto;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: radial-gradient(circle at 50% 24%, #FEF3C7 0%, #F5E6C8 55%, #E7D2AC 100%);
  animation: ogcFadeIn 0.24s ease-out;
}
.ogc-reveal-inner {
  width: min(980px, 95vw);
  border-radius: 20px;
  background-color: #FFF8EA;
  border: 3px solid #1E1B18;
  box-shadow: 0 8px 0 #1E1B18, 0 22px 54px rgba(30, 27, 24, 0.30);
  padding: 0 0 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  color: #1E1B18;
  overflow: hidden;
}
.ogc-reveal-inner > *:not(.ogc-reveal-header) {
  margin-left: 22px;
  margin-right: 22px;
}
.ogc-reveal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 15px 22px 13px;
  background-color: #F4E4C1;
  border-bottom: 2px solid #1E1B18;
}
.ogc-reveal-title {
  margin: 0;
  font-size: 19px;
  font-weight: 900;
  color: #1E1B18;
}
.ogc-reveal-meta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.ogc-meta-chip {
  font-size: 12.5px;
  font-weight: 800;
  padding: 4px 12px;
  border-radius: 999px;
  background-color: #FFFFFF;
  border: 2px solid #2A231D;
  color: #1E1B18;
}
.ogc-flip-all-btn {
  appearance: none;
  font-size: 12.5px;
  font-weight: 900;
  padding: 4px 13px;
  border-radius: 999px;
  background-color: #F59E0B;
  border: 2px solid #1E1B18;
  box-shadow: 0 2px 0 #1E1B18;
  color: #1E1B18;
  cursor: pointer;
}
.ogc-blessing-banner {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 15px;
  border-radius: 14px;
  background: linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%);
  border: 2px solid #1E1B18;
  box-shadow: 0 3px 0 #1E1B18;
  color: #1E1B18;
  font-size: 13.5px;
  font-weight: 800;
  line-height: 1.48;
  opacity: 0.45;
  transform: translateY(4px);
  transition: opacity 0.35s ease, transform 0.35s ease;
}
.ogc-blessing-banner.lit {
  opacity: 1;
  transform: translateY(0);
}
.ogc-blessing-tag {
  flex-shrink: 0;
  padding: 3px 10px;
  border-radius: 999px;
  background-color: #1E1B18;
  color: #FDE68A;
  font-size: 11.5px;
  font-weight: 900;
}

/* 3D Flip Card Grid */
.ogc-cards-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 11px;
  perspective: 1100px;
}
.ogc-cards-grid.single-mode {
  grid-template-columns: minmax(220px, 260px);
  justify-content: center;
}
.ogc-card-slot {
  appearance: none;
  background: transparent;
  border: none;
  padding: 0;
  height: 194px;
  cursor: pointer;
  perspective: 900px;
  text-align: center;
  position: relative;
}
.ogc-card-inner {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transition: transform 0.56s cubic-bezier(0.22, 1, 0.36, 1);
}
.ogc-card-slot.flipped .ogc-card-inner {
  transform: rotateY(180deg);
}
.ogc-card-slot.ssr-buildup .ogc-card-back {
  box-shadow: 0 0 28px rgba(245, 158, 11, 0.85);
  transform: scale(1.04);
}
.ogc-card-face {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  border-radius: 15px;
  padding: 12px 9px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  overflow: hidden;
}
/* Sealed World-Tree Blind-Box Fruit Back (Warm Storybook Card) */
.ogc-card-back {
  background: linear-gradient(160deg, #F5EBD6 0%, #EBD9B7 100%);
  border: 2.5px solid #1E1B18;
  box-shadow: 0 4px 0 #1E1B18;
  transition: box-shadow 0.25s ease, transform 0.25s ease;
}
.ogc-card-slot.rarity-SSR .ogc-card-back {
  background: linear-gradient(160deg, #FDE68A 0%, #F59E0B 100%);
  border: 2.5px solid #1E1B18;
  box-shadow: 0 4px 0 #1E1B18;
}
.ogc-card-slot.rarity-SR .ogc-card-back {
  background: linear-gradient(160deg, #E9D5FF 0%, #C084FC 100%);
  border: 2.5px solid #1E1B18;
  box-shadow: 0 4px 0 #1E1B18;
}
.ogc-back-emblem {
  font-size: 34px;
  line-height: 1;
}
.ogc-back-title {
  font-size: 12px;
  font-weight: 900;
  color: #1E1B18;
  letter-spacing: 0.3px;
}
.ogc-card-slot.rarity-SR .ogc-back-title { color: #1E1B18; }
.ogc-card-slot.rarity-R .ogc-back-title { color: #1E1B18; }
.ogc-back-hint {
  font-size: 10.5px;
  font-weight: 700;
  color: #574B3F;
}

/* Revealed Card Front (Warm Ivory / Gold / Lavender + Bold Black Border) */
.ogc-card-front {
  transform: rotateY(180deg);
  justify-content: space-between;
  background: linear-gradient(180deg, #FFFFFF 0%, #FAF1DE 100%);
  border: 2.5px solid #2A231D;
  box-shadow: 0 4px 0 #1E1B18;
  color: #1E1B18;
}
.ogc-card-slot.rarity-SSR .ogc-card-front {
  background: linear-gradient(180deg, #FFFBEB 0%, #FDE68A 100%);
  border: 3px solid #1E1B18;
  box-shadow: 0 5px 0 #1E1B18, 0 0 22px rgba(245, 158, 11, 0.42);
}
.ogc-card-slot.rarity-SSR .ogc-card-front::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(115deg, transparent 32%, rgba(255, 255, 255, 0.48) 50%, transparent 68%);
  animation: ogcSheen 2.5s ease-in-out infinite;
  pointer-events: none;
}
.ogc-card-slot.rarity-SR .ogc-card-front {
  background: linear-gradient(180deg, #FAF5FF 0%, #E9D5FF 100%);
  border: 2.5px solid #1E1B18;
  box-shadow: 0 4px 0 #1E1B18;
}
.ogc-card-slot.selected .ogc-card-front {
  outline: 3px solid #D97706;
  outline-offset: 2px;
}
.ogc-card-rarity {
  font-size: 10.5px;
  font-weight: 900;
  padding: 2px 9px;
  border-radius: 999px;
  border: 1.5px solid #1E1B18;
}
.ogc-card-slot.rarity-SSR .ogc-card-rarity { background-color: #F59E0B; color: #1E1B18; }
.ogc-card-slot.rarity-SR  .ogc-card-rarity { background-color: #7C3AED; color: #FFFFFF; }
.ogc-card-slot.rarity-R   .ogc-card-rarity { background-color: #16A34A; color: #FFFFFF; }
.ogc-card-ico {
  font-size: 32px;
  line-height: 1.1;
}
.ogc-card-stars {
  font-size: 11.5px;
  letter-spacing: 1px;
  color: #D97706;
}
.ogc-card-slot.rarity-SR .ogc-card-stars { color: #7C3AED; }
.ogc-card-slot.rarity-R .ogc-card-stars { color: #15803D; }
.ogc-card-name {
  font-size: 12px;
  font-weight: 900;
  color: #1E1B18;
  line-height: 1.28;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.ogc-card-reward {
  font-size: 10.5px;
  font-weight: 800;
  color: #574B3F;
  line-height: 1.25;
}
.ogc-card-slot.rarity-SSR .ogc-card-reward { color: #92400E; }
.ogc-card-slot.rarity-SR  .ogc-card-reward { color: #6B21A8; }
.ogc-outfit-tag {
  display: inline-block;
  margin-top: 2px;
  padding: 1px 6px;
  border-radius: 999px;
  background-color: #FEF3C7;
  border: 1.5px solid #1E1B18;
  color: #1E1B18;
  font-size: 9.5px;
  font-weight: 900;
}

.ogc-detail-box {
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 13px 16px;
  border-radius: 14px;
  background-color: #FFFFFF;
  border: 2px solid #2A231D;
}
.ogc-detail-ico {
  font-size: 34px;
  flex-shrink: 0;
}
.ogc-detail-name {
  font-size: 14.5px;
  font-weight: 900;
  color: #1E1B18;
}
.ogc-detail-desc {
  margin-top: 3px;
  font-size: 12.5px;
  font-weight: 600;
  color: #574B3F;
  line-height: 1.5;
}
.ogc-reveal-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  flex-wrap: wrap;
}
.ogc-act-btn {
  appearance: none;
  padding: 10px 18px;
  border-radius: 12px;
  font-size: 13.5px;
  font-weight: 900;
  cursor: pointer;
  border: 2px solid #1E1B18;
  box-shadow: 0 3px 0 #1E1B18;
  transition: transform 0.14s ease, background-color 0.14s ease;
}
.ogc-act-btn:hover {
  transform: translateY(-1px);
}
.ogc-act-btn:active {
  transform: translateY(2px);
  box-shadow: 0 1px 0 #1E1B18;
}
.ogc-act-btn.primary {
  background: #F59E0B;
  color: #1E1B18;
}
.ogc-act-btn.primary:hover {
  background: #FBBF24;
}
.ogc-act-btn.secondary {
  background-color: #FAF1DE;
  color: #1E1B18;
}
.ogc-act-btn.secondary:hover {
  background-color: #FEF3C7;
}
.ogc-act-btn.confirm {
  background-color: #16A34A;
  color: #FFFFFF;
}
.ogc-act-btn.confirm:hover {
  background-color: #15803D;
}

.ogc-light-pillar {
  position: absolute;
  left: 50%;
  top: -68px;
  bottom: 0;
  width: 76%;
  transform: translateX(-50%);
  pointer-events: none;
  z-index: 0;
  opacity: 0;
  transition: opacity 0.36s ease;
  border-radius: 999px 999px 14px 14px;
}
.ogc-card-slot.flipped .ogc-light-pillar {
  opacity: 1;
}
.ogc-light-pillar.pillar-SSR {
  background: linear-gradient(180deg, rgba(253, 224, 71, 0) 0%, rgba(250, 204, 21, 0.55) 38%, rgba(245, 158, 11, 0.25) 100%);
  box-shadow: 0 -18px 34px rgba(250, 204, 21, 0.52);
}
.ogc-light-pillar.pillar-SR {
  top: -48px;
  background: linear-gradient(180deg, rgba(216, 180, 254, 0) 0%, rgba(192, 132, 252, 0.48) 42%, rgba(147, 51, 234, 0.20) 100%);
  box-shadow: 0 -14px 26px rgba(192, 132, 252, 0.42);
}
.ogc-card-inner {
  z-index: 1;
}

@keyframes ogcFadeIn {
  from { opacity: 0; }
  to   { opacity: 1; }
}
@keyframes ogcFloatBob {
  0%, 100% { transform: translate(-50%, -50%); }
  50%      { transform: translate(-50%, -42%); }
}
@keyframes ogcSheen {
  0%   { transform: translateX(-115%); }
  55%  { transform: translateX(135%); }
  100% { transform: translateX(135%); }
}

@media (max-width: 820px) {
  .ogc-cards-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .ogc-style-pills { grid-template-columns: 1fr; }
  .ogc-featured-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .ogc-cta-row { grid-template-columns: 1fr; }
  .ogc-comic-banner { font-size: 18px; padding: 8px 16px; }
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
    const cost = count === 10
      ? (Number(hallOpts && hallOpts.tenCost) || ctx.tenCost || MVP_TEN_COST)
      : (Number(hallOpts && hallOpts.singleCost) || ctx.singleCost || MVP_SINGLE_COST);
    const currentPoints = hallOpts && Number.isFinite(Number(hallOpts.points))
      ? Number(hallOpts.points)
      : ctx.points;

    if (currentPoints < cost) {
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

    let nextPoints = currentPoints - cost;
    try {
      const st = global.DioramaState;
      if (st && typeof st.addPoints === 'function') {
        st.addPoints(-cost, 'gacha_wish');
        const updatedRaw = st.raw || st.state || {};
        if (Number.isFinite(Number(updatedRaw.points))) nextPoints = Math.max(0, Math.floor(Number(updatedRaw.points)));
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

    const luckyTicketTemplate = SHOWCASE_POOL.SSR.find(x => x.isPhysicalTicket) || SHOWCASE_POOL.SSR[0];
    const virtualSsrPool = SHOWCASE_POOL.SSR.filter(x => !x.isPhysicalTicket);

    for (let i = 0; i < count; i++) {
      pity += 1;
      let rarity = 'R';
      let pick = null;

      // Super-rare 0.6% 5★ Physical Mini-Swag Lucky Ticket (`OASIS-GIFT-XXXX`), hard pity at 70 pulls (4,200✨)!
      const ticketRatePct = pity >= pityMax ? 100 : (pity > 58 ? Math.min(45, 0.6 + (pity - 58) * 2.5) : 0.6);
      const virtualSsrRatePct = 1.4;
      const srRatePct = 15.0;
      const roll = Math.random() * 100;

      if (pity >= pityMax || roll < ticketRatePct) {
        rarity = 'SSR';
        pity = 0;
        hasSrOrAbove = true;
        pick = luckyTicketTemplate;
      } else if (roll < ticketRatePct + virtualSsrRatePct) {
        rarity = 'SSR';
        hasSrOrAbove = true;
        const unowned = virtualSsrPool.filter(x => !wonGrandSet.has(x.id));
        const pool = unowned.length > 0 ? unowned : virtualSsrPool;
        pick = pool[Math.floor(Math.random() * pool.length)] || virtualSsrPool[0] || SHOWCASE_POOL.SSR[0];
      } else if (roll < ticketRatePct + virtualSsrRatePct + srRatePct || (count === 10 && i === 9 && !hasSrOrAbove)) {
        rarity = 'SR';
        hasSrOrAbove = true;
        pick = SHOWCASE_POOL.SR[Math.floor(Math.random() * SHOWCASE_POOL.SR.length)];
      } else {
        rarity = 'R';
        pick = SHOWCASE_POOL.R[Math.floor(Math.random() * SHOWCASE_POOL.R.length)];
      }

      if (rarity === 'SSR' && pick && pick.id) {
        wonGrandSet.add(pick.id);
      }

      let rewardText = pick.rewardText;
      let rewardTextEn = pick.rewardTextEn || pick.rewardText;
      let rewardTextJa = pick.rewardTextJa || pick.rewardText;

      // 1) Physical Mini-Swag Lucky Ticket -> issue unique anonymous OASIS-GIFT-XXXX code
      if (pick.isPhysicalTicket || pick.kind === 'lucky_ticket') {
        const issuedCode = issueLuckyGiftVoucher(pick);
        rewardText = `🎁 匿名礼券码 ${issuedCode}`;
        rewardTextEn = `🎁 Voucher ${issuedCode}`;
        rewardTextJa = `🎁 匿名コード ${issuedCode}`;
      }
      // 1b) Legendary Pet DIY Source-Code Ticket -> increment oasis_legendary_pet_tickets_v1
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
      // 2) 3★/4★/5★ Pet -> unlock & grant +10%~+30% Neighbor Raid Starlight bonus (coexists with DIY pets!)
      else if (pick.kind === 'pet') {
        const bonusPct = grantGachaPetReward(pick);
        rewardText = `🐾 +${bonusPct}% 隔壁基地采风星光`;
        rewardTextEn = `🐾 +${bonusPct}% Neighbor Raid ✨`;
        rewardTextJa = `🐾 隣基地探索 +${bonusPct}%✨`;
      }
      // 3) Outfit / Accessory -> unlock in Wardrobe + grant materials if attached
      else if (pick.kind === 'outfit' || pick.kind === 'accessory') {
        if (pick.outfitId) {
          try {
            if (global.DioramaWardrobe && typeof global.DioramaWardrobe.grantGachaExclusiveOutfit === 'function') {
              global.DioramaWardrobe.grantGachaExclusiveOutfit(pick.outfitId);
            } else if (global.DioramaState && typeof global.DioramaState.unlockOutfit === 'function') {
              global.DioramaState.unlockOutfit(pick.outfitId, { free: true, source: 'starlight_gacha' });
            }
          } catch (_) {}
        }
        if (pick.mats && global.DioramaState && typeof global.DioramaState.updateMats === 'function') {
          try { global.DioramaState.updateMats(pick.mats); } catch (_) {}
        }
      }

      pulls.push({
        ...pick,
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

    return { ok: true, results: pulls, nextPityCount: pity, nextPoints, pityMax };
  }

  // ---------------------------------------------------------------------------
  // Fullscreen Pure Canvas Shooting-Star & 3D Golden-Card Reveal (`playSummon`)
  // ---------------------------------------------------------------------------
  function closeCinema(invokeOnDone) {
    if (!activeSession) return;
    const sess = activeSession;
    activeSession = null;

    if (sess.timers) {
      sess.timers.forEach(t => clearTimeout(t));
      sess.timers = [];
    }
    if (sess.cinemaCtrl) sess.cinemaCtrl.stop();
    if (sess.audio) sess.audio.stopAll();
    if (sess.overlay && sess.overlay.parentNode) {
      sess.overlay.parentNode.removeChild(sess.overlay);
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

    // Pure CSS/Canvas theater overlay — ZERO external media files!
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
      <span class="ogc-pull-prompt-main">${esc(pickTrilingual('⚡ 滑动撕裂星界咒印！', '⚡ Swipe to Tear the Astral Seal!', '⚡ スワイプして星界呪印を解き放て！', lang))}</span>
      <span class="ogc-pull-prompt-sub">${esc(pickTrilingual('向下滑动或一键点击 · 触发流星破界与黑闪金光', 'Swipe down or tap · Unleash Cosmic Meteors & Black-Flash Gold', '下へスワイプまたはタップ・流星破界＆黒閃ゴールド召喚', lang))}</span>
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
    skipBtn.className = 'ogc-skip-btn';
    skipBtn.textContent = pickTrilingual('跳过 ⏭', 'Skip ⏭', 'スキップ ⏭', lang);

    overlay.appendChild(stage);
    overlay.appendChild(skipBtn);
    document.body.appendChild(overlay);

    const audio = createAudioEngine();
    let revealed = false;

    function transitionToRevealStage(wasSkipped) {
      if (revealed) return;
      revealed = true;
      sessionTimers.forEach(t => clearTimeout(t));
      sessionTimers.length = 0;
      if (sess.cinemaCtrl) sess.cinemaCtrl.stop();
      if (skipBtn.parentNode) skipBtn.parentNode.removeChild(skipBtn);
      stage.remove();
      renderRevealStage(Boolean(wasSkipped));
    }

    skipBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      audio.stopAll();
      transitionToRevealStage(true);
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
        transitionToRevealStage(false);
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
      audio,
      items,
      opts,
      variant,
      timers: sessionTimers,
      skip: () => {
        audio.stopAll();
        transitionToRevealStage(true);
      },
      isRevealed: () => revealed,
    };
    activeSession = sess;

    function renderRevealStage(fastWave) {
      const ssrCount = items.filter(it => it.rarity === 'SSR').length;
      const srCount = items.filter(it => it.rarity === 'SR').length;
      const isSingle = items.length === 1;
      let selectedIdx = items.findIndex(it => it.rarity === 'SSR');
      if (selectedIdx < 0) selectedIdx = items.findIndex(it => it.rarity === 'SR');
      if (selectedIdx < 0) selectedIdx = 0;

      const headline = ssrCount > 0
        ? pickTrilingual(
            `🎉 ${meta.dispTitle} · 收获 ${ssrCount} 张 5★ 命运金卡！`,
            `🎉 ${meta.dispTitle} · Pulled ${ssrCount} × 5★ Golden Card!`,
            `🎉 ${meta.dispTitle}・5★黄金カードを ${ssrCount} 枚獲得！`,
            lang
          )
        : srCount > 0
          ? pickTrilingual(
              `🪻 紫兰星辉盛放 · 获得 ${srCount} 件 4★ 限定穿搭/灵宠！`,
              `🪻 Lavender Starlight · Got ${srCount} × 4★ Outfit / Rare Pet!`,
              `🪻 ラベンダースター・4★限定衣装/レア霊獣を ${srCount} 個獲得！`,
              lang
            )
          : pickTrilingual(
              '🌿 星光好礼入袋 · 今日穿搭单品与伙伴已解锁！',
              '🌿 Starlight Drop Claimed · Cozy Outfit & Companion Unlocked!',
              '🌿 スターライトギフト獲得・可愛い小物と相棒を解放！',
              lang
            );

      const revealEl = document.createElement('div');
      revealEl.className = 'ogc-reveal-stage';

      const cardsHtml = items.map((item, idx) => {
        const starStr = '★'.repeat(item.stars);
        const backEmoji = item.rarity === 'SSR' ? '🌟' : (item.rarity === 'SR' ? '🪻' : '🌿');
        const backTitle = item.rarity === 'SSR'
          ? pickTrilingual('5★ 命运金卡', '5★ Golden Card', '5★ 黄金カード', lang)
          : (item.rarity === 'SR'
            ? pickTrilingual('4★ 紫兰星卡', '4★ Star Card', '4★ スターカード', lang)
            : pickTrilingual('3★ 星光盲盒卡', '3★ Cozy Card', '3★ ギフトカード', lang));
        const backHint = pickTrilingual('轻点翻开', 'Tap to Flip', 'タップでめくる', lang);
        const pillarHtml = (item.rarity === 'SSR' || item.rarity === 'SR')
          ? `<div class="ogc-light-pillar pillar-${esc(item.rarity)}"></div>`
          : '';
        return `
          <button type="button" class="ogc-card-slot rarity-${esc(item.rarity)}${idx === selectedIdx ? ' selected' : ''}" data-card-idx="${idx}">
            ${pillarHtml}
            <div class="ogc-card-inner">
              <div class="ogc-card-face ogc-card-back">
                <div class="ogc-back-emblem">${backEmoji}</div>
                <div class="ogc-back-title">${esc(backTitle)}</div>
                <div class="ogc-back-hint">${esc(backHint)}</div>
              </div>
              <div class="ogc-card-face ogc-card-front">
                <span class="ogc-card-rarity">${esc(item.rarity)} · ${item.stars}★</span>
                <div class="ogc-card-ico">${esc(item.icon)}</div>
                <div class="ogc-card-stars">${starStr}</div>
                <div class="ogc-card-name">${esc(item.dispName || item.name)}</div>
                <div class="ogc-card-reward">${esc(item.dispReward || item.rewardText)}</div>
              </div>
            </div>
          </button>`;
      }).join('');

      const blessingTagLabel = variant === 'capybara'
        ? pickTrilingual('🍊 水豚大仙祝词', '🍊 Capybara Blessing', '🍊 カピバラ仙人の祝福', lang)
        : (variant === 'corgi_crit'
          ? pickTrilingual('🐶 小度暴击祝词', '🐶 Corgi Crit Blessing', '🐶 シャオドゥの祝福', lang)
          : pickTrilingual('☕ 流星金杯祝词', '☕ Starlight Blessing', '☕ スターライト祝福', lang));

      const blessingHtml = firstSsr
        ? `<div class="ogc-blessing-banner" id="ogc-blessing-banner">
             <span class="ogc-blessing-tag">${esc(blessingTagLabel)}</span>
             <span id="ogc-blessing-text">${esc(blessingState.text)}</span>
           </div>`
        : '';

      const demoPill = opts.isDemo
        ? `<span class="ogc-meta-chip" style="background:#FEF3C7;border-color:#1E1B18;color:#92400E">${esc(pickTrilingual('🎬 彩蛋动画试映（不消耗星光）', '🎬 Free Preview (0✨ Spent)', '🎬 演出プレビュー（星光消費なし）', lang))}</span>`
        : '';

      const hasSingleAction = typeof opts.onPullAgainSingle === 'function' || opts.isDemo;
      const hasTenAction = typeof opts.onPullAgainTen === 'function' || opts.isDemo;

      revealEl.innerHTML = `
        <div class="ogc-reveal-inner">
          <div class="ogc-reveal-header">
            <h2 class="ogc-reveal-title">${esc(headline)}</h2>
            <div class="ogc-reveal-meta">
              ${demoPill}
              ${!isSingle ? `<button type="button" class="ogc-flip-all-btn" id="ogc-btn-flip-all">${esc(pickTrilingual('⚡ 一键全翻开', '⚡ Flip All', '⚡ すべてめくる', lang))}</button>` : ''}
              <span class="ogc-meta-chip">${esc(pickTrilingual(`✨ 星光余额：${points}`, `✨ Balance: ${points}`, `✨ 所持星光：${points}`, lang))}</span>
              <span class="ogc-meta-chip">${esc(pickTrilingual(`🎯 礼券保底：${pityCount} / ${pityMax}`, `🎯 Pity: ${pityCount} / ${pityMax}`, `🎯 天井カウント：${pityCount} / ${pityMax}`, lang))}</span>
            </div>
          </div>
          ${blessingHtml}
          <div class="ogc-cards-grid${isSingle ? ' single-mode' : ''}" id="ogc-cards-grid">
            ${cardsHtml}
          </div>
          <div class="ogc-detail-box" id="ogc-detail-box"></div>
          <div class="ogc-reveal-actions">
            ${hasSingleAction ? `<button type="button" class="ogc-act-btn secondary" id="ogc-btn-again-single">${esc(opts.isDemo ? pickTrilingual('🎬 再看一遍演出', '🎬 Replay Preview', '🎬 もう一度見る', lang) : pickTrilingual(`单抽祈愿 (${singleCost}✨)`, `1× Pull (${singleCost}✨)`, `1回祈願 (${singleCost}✨)`, lang))}</button>` : ''}
            ${hasTenAction && !opts.isDemo ? `<button type="button" class="ogc-act-btn primary" id="ogc-btn-again-ten">${esc(pickTrilingual(`十连祈愿 (${tenCost}✨)`, `10× Pull (${tenCost}✨)`, `10連祈願 (${tenCost}✨)`, lang))}</button>` : ''}
            <button type="button" class="ogc-act-btn confirm" id="ogc-btn-done">${esc(opts.isDemo ? pickTrilingual('返回祈愿台', 'Back to Gacha', '祈願台へ戻る', lang) : pickTrilingual('开心收下', 'Claim Rewards', '受け取る', lang))}</button>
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

      let cursorDelay = fastWave ? 40 : 120;
      const stepMs = fastWave ? 48 : 110;
      items.forEach((it, idx) => {
        if (it.rarity === 'SSR' && !fastWave) {
          const buildupAt = cursorDelay;
          scheduleTimer(() => {
            if (!flippedSet.has(idx) && cardEls[idx]) {
              cardEls[idx].classList.add('ssr-buildup');
            }
          }, buildupAt);
          cursorDelay += 260;
          const flipAt = cursorDelay;
          scheduleTimer(() => flipCardAt(idx, false), flipAt);
          cursorDelay += 180;
        } else {
          const flipAt = cursorDelay;
          scheduleTimer(() => flipCardAt(idx, fastWave && idx > 0 && it.rarity === 'R'), flipAt);
          cursorDelay += stepMs;
        }
      });

      if (flipAllBtn) {
        flipAllBtn.addEventListener('click', () => {
          items.forEach((_, idx) => flipCardAt(idx, idx > 0));
          audio.playCardFlipSfx(firstSsr ? 'SSR' : (srCount > 0 ? 'SR' : 'R'));
        });
      }

      const detailBox = revealEl.querySelector('#ogc-detail-box');
      function renderDetail(idx) {
        const it = items[idx] || items[0];
        if (!it || !detailBox) return;
        detailBox.innerHTML = `
          <div class="ogc-detail-ico">${esc(it.icon)}</div>
          <div class="ogc-detail-body">
            <div class="ogc-detail-name">${esc(it.dispName || it.name)} <span style="font-size:12px;color:#B45309;font-weight:800">[${esc(it.rarity)} · ${'★'.repeat(it.stars)} · ${esc(it.dispReward || it.rewardText)}]</span></div>
            <div class="ogc-detail-desc">${esc(it.dispDesc || it.desc)}</div>
          </div>`;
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

      const btnSingle = revealEl.querySelector('#ogc-btn-again-single');
      if (btnSingle) {
        btnSingle.addEventListener('click', () => {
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
  // Dedicated Starlight Gacha Modal (`openModal` / `open` / `openHallModal`)
  // ---------------------------------------------------------------------------
  function closeHallModal() {
    if (typeof document === 'undefined') return;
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

    const lang = getLang();
    const ctx = getPlayerContext();
    const pityCount = Number.isFinite(Number(opts.pityCount)) ? Number(opts.pityCount) : ctx.pityCount;
    const pityMax = Number.isFinite(Number(opts.pityMax)) ? Number(opts.pityMax) : (ctx.pityMax || MVP_PITY_MAX);
    const points = Number.isFinite(Number(opts.points)) ? Number(opts.points) : ctx.points;
    const singleCost = Number(opts.singleCost) || ctx.singleCost || MVP_SINGLE_COST;
    const tenCost = Number(opts.tenCost) || ctx.tenCost || MVP_TEN_COST;
    const remainPity = Math.max(1, pityMax - pityCount);
    const pityPct = clamp((pityCount / Math.max(1, pityMax)) * 100, 0, 100);
    const legendaryTickets = (global.DioramaState && typeof global.DioramaState.getLegendaryPetTickets === 'function')
      ? global.DioramaState.getLegendaryPetTickets()
      : 0;

    const overlay = document.createElement('div');
    overlay.id = HALL_OVERLAY_ID;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', pickTrilingual('星光祈愿抽卡台', 'Starlight Gacha Wishing Stage', 'スターライト祈願ガチャ', lang));

    const featured = [
      SHOWCASE_POOL.SSR[0],
      SHOWCASE_POOL.SSR[1],
      SHOWCASE_POOL.SSR[2],
      SHOWCASE_POOL.SSR[3],
    ].map(it => localizeItem(it, lang));

    const vCap = localizeVariantMeta(VARIANT_META.capybara, lang);
    const vCor = localizeVariantMeta(VARIANT_META.corgi_crit, lang);
    const vTeh = localizeVariantMeta(VARIANT_META.tehtaric, lang);

    overlay.innerHTML = `
      <div class="ogc-hall-card">
        <div class="ogc-hall-head">
          <div class="ogc-hall-title-wrap">
            <div class="ogc-hall-orb">🌠</div>
            <div>
              <h2 class="ogc-hall-title">${esc(pickTrilingual('🌠 星界祈愿圣殿 · 传说神装 & 源码自制宠券 & 欧皇礼券', '🌠 Astral Gacha Hall · Legendary Outfits, Pet Forge Ticket & Merch Voucher', '🌠 星界祈願殿・伝説衣装＆コード霊獣自作券＆実物引換券', lang))}</h2>
              <p class="ogc-hall-sub">${esc(pickTrilingual('🎵 咒术回战·幻影夜行祈愿曲加持 · 60✨ 单抽 / 540✨ 十连（必出4★+） · 👑 四大传说特效时装 · 📜 传说宠物自制券 · 🎁 70抽保底实物礼券', '🎵 JJK Phantom Parade BGM · 60✨ Single / 540✨ 10-Pull · 👑 4 Legendary VFX Outfits · 📜 Legendary Pet DIY Ticket · 🎁 70-Pull Merch Voucher', '🎵 呪術廻戦ファントムパレードBGM・単発60✨ / 10連540✨・👑4大伝説エフェクト衣装・📜伝説ペット自作券・🎁70連グッズ券', lang))}</p>
            </div>
          </div>
          <div class="ogc-hall-head-right">
            <span class="ogc-balance-pill" style="background:#F3E8FF;color:#6B21A8" id="ogc-hall-tickets">📜 ${esc(legendaryTickets)} ${esc(pickTrilingual('自制券', 'DIY Ticket', '自作券', lang))}</span>
            <span class="ogc-balance-pill" id="ogc-hall-points">✨ ${esc(points)} ${esc(pickTrilingual('星光', 'Starlight', '星光', lang))}</span>
            <button type="button" class="ogc-close-btn" id="ogc-hall-close" aria-label="${esc(pickTrilingual('关闭', 'Close', '閉じる', lang))}">✕</button>
          </div>
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:12px 16px;border-radius:15px;background:linear-gradient(135deg,#F3E8FF 0%,#FEF3C7 100%);border:2.5px solid #1E1B18;box-shadow:0 3px 0 #1E1B18;">
          <div style="flex:1;min-width:220px;">
            <div style="font-size:14px;font-weight:900;color:#1E1B18;">📜 传说级宠物源码锻造台（当前持有自制券：${esc(legendaryTickets)} 张）</div>
            <div style="font-size:12px;font-weight:700;color:#574B3F;margin-top:2px;">上传任意代码文件（.py/.js/.ts/.go 等）+ 输入任意角色（如「宇智波佐助」），100% 锻造 SR / SSR 专属像素神宠！</div>
          </div>
          <button type="button" id="ogc-open-legendary-forge-btn" style="padding:10px 16px;border-radius:12px;border:2.5px solid #1E1B18;box-shadow:0 3px 0 #1E1B18;background:#7C3AED;color:#FFFFFF;font-size:13.5px;font-weight:900;cursor:pointer;white-space:nowrap;">⚡ 开启传说源码锻宠台</button>
        </div>

        <div class="ogc-pity-box">
          <div class="ogc-pity-row">
            <span class="ogc-pity-label">${esc(pickTrilingual(`🎯 70 抽礼券硬保底计数：${pityCount} / ${pityMax}`, `🎯 70-Pull Lucky Ticket Pity: ${pityCount} / ${pityMax}`, `🎯 70連グッズ券天井カウント：${pityCount} / ${pityMax}`, lang))}</span>
            <span class="ogc-pity-tip">${esc(remainPity <= 1
              ? pickTrilingual('🎟️ 下一抽必出 5★ 实物小周边幸运礼券！', '🎟️ Next pull guaranteed 5★ Physical Lucky Ticket!', '🎟️ 次回5★実物ミニグッズ引換券確定！', lang)
              : pickTrilingual(`距离硬保底必出 5★ 实物小周边礼券还差 ${remainPity} 抽（58抽起概率递增）`, `${remainPity} pulls until guaranteed 5★ Physical Swag Ticket`, `天井確定まであと ${remainPity} 回（58連から確率アップ）`, lang))}</span>
          </div>
          <div class="ogc-pity-track">
            <div class="ogc-pity-fill" style="width:${pityPct.toFixed(1)}%"></div>
          </div>
        </div>

        <div class="ogc-style-section">
          <div class="ogc-sec-head">
            <span class="ogc-sec-title">${esc(pickTrilingual('🎬 流星金卡 5★ 彩蛋试映（零消耗体验纯手绘动画！）', '🎬 5★ Shooting-Star Cutscene Preview (Free Trial!)', '🎬 5★ 流星ゴールド演出プレビュー（無料体験！）', lang))}</span>
            <span class="ogc-sec-hint">${esc(pickTrilingual('抽中 5★ 自动轮播三款绿洲专属流星金卡演出', 'Pulling a 5★ plays one of 3 signature Oasis animations', '5★獲得時に3種類のオリジナル演出を再生', lang))}</span>
          </div>
          <div class="ogc-style-pills">
            <button type="button" class="ogc-style-pill capybara" data-preview-variant="capybara">
              <span class="ogc-style-pill-top"><span>${esc(vCap.dispShort)}</span><span class="ogc-style-pill-tag">${esc(pickTrilingual('试映', 'Preview', '試写', lang))}</span></span>
              <span class="ogc-style-pill-desc">${esc(vCap.dispSub)}</span>
            </button>
            <button type="button" class="ogc-style-pill corgi_crit" data-preview-variant="corgi_crit">
              <span class="ogc-style-pill-top"><span>${esc(vCor.dispShort)}</span><span class="ogc-style-pill-tag">${esc(pickTrilingual('试映', 'Preview', '試写', lang))}</span></span>
              <span class="ogc-style-pill-desc">${esc(vCor.dispSub)}</span>
            </button>
            <button type="button" class="ogc-style-pill tehtaric" data-preview-variant="tehtaric">
              <span class="ogc-style-pill-top"><span>${esc(vTeh.dispShort)}</span><span class="ogc-style-pill-tag">${esc(pickTrilingual('试映', 'Preview', '試写', lang))}</span></span>
              <span class="ogc-style-pill-desc">${esc(vTeh.dispSub)}</span>
            </button>
          </div>
        </div>

        <div class="ogc-featured-row">
          ${featured.map(it => `
            <div class="ogc-featured-item ${it.rarity === 'SSR' ? 'ssr' : 'sr'}">
              <div class="ogc-featured-ico">${esc(it.icon)}</div>
              <div class="ogc-featured-badge">${esc(it.rarity)} · ${'★'.repeat(it.stars)}</div>
              <div class="ogc-featured-name">${esc(it.dispName)}</div>
            </div>
          `).join('')}
        </div>

        <div class="ogc-cta-row">
          <button type="button" class="ogc-pull-btn single" id="ogc-hall-pull-single">
            <span class="ogc-pull-main">${esc(pickTrilingual(`✨ 单抽祈愿 (${singleCost}✨)`, `✨ 1× Pull (${singleCost}✨)`, `✨ 1回祈願 (${singleCost}✨)`, lang))}</span>
            <span class="ogc-pull-sub">${esc(pickTrilingual('轻拉金绳 · 首日即可轻松抽萌宠与穿搭', 'Pull the golden cord · Affordable Day-1 fun', '金の縄を引いてコーデやペットをゲット', lang))}</span>
          </button>
          <button type="button" class="ogc-pull-btn ten" id="ogc-hall-pull-ten">
            <span class="ogc-pull-main">${esc(pickTrilingual(`🌠 十连祈愿 (${tenCost}✨ · 必出4★以上)`, `🌠 10× Pull (${tenCost}✨ · 4★+ Guaranteed)`, `🌠 10連祈願 (${tenCost}✨・4★以上確定)`, lang))}</span>
            <span class="ogc-pull-sub">${esc(pickTrilingual(`九折立省 ${Math.max(0, singleCost * 10 - tenCost)}✨ · 保底计数 +10`, `Save ${Math.max(0, singleCost * 10 - tenCost)}✨ (10% off) · +10 Pity`, `${Math.max(0, singleCost * 10 - tenCost)}✨お得（10%OFF）・天井+10`, lang))}</span>
          </button>
        </div>

        <div class="ogc-hall-warn" id="ogc-hall-warn"></div>

        <details class="ogc-pool-details">
          <summary>
            <span>${esc(pickTrilingual('📜 概率公示 & 完整星光奖池（穿搭 / 稀有灵宠 / 匿名周边礼券）', '📜 Drop Rates & Full Prize Pool (Outfits / Rare Pets / Lucky Ticket)', '📜 提供割合＆ラインナップ（衣装 / レア霊獣 / グッズ引換券）', lang))}</span>
            <span style="color:#B45309;font-size:12px;font-weight:800">${esc(pickTrilingual('展开查看 ▾', 'Details ▾', '詳細を見る ▾', lang))}</span>
          </summary>
          <div class="ogc-rate-pills">
            <span class="ogc-rate-pill ssr">${esc(pickTrilingual('5★ 实物小周边礼券 0.6%（70抽 = 4,200✨ 硬保底必出） · 5★ 灵宠/礼装 1.4%', '5★ Physical Swag Ticket 0.6% (70-pull = 4,200✨ hard pity) · 5★ Pet/Outfit 1.4%', '5★ 実物ミニグッズ券 0.6%（70連=4,200✨天井確定）・5★ 霊獣/衣装 1.4%', lang))}</span>
            <span class="ogc-rate-pill sr">${esc(pickTrilingual('4★ 限定穿搭 & 稀有灵宠 15.0%（十连必出）', '4★ Cute Outfits & Rare Pets 15.0% (10-pull guaranteed)', '4★ 限定衣装＆レア霊獣 15.0%（10連確定）', lang))}</span>
            <span class="ogc-rate-pill r">${esc(pickTrilingual('3★ 萌趣配饰 / 伙伴 / 建材 83.0%', '3★ Accessories / Companion / Materials 83.0%', '3★ 小物 / 相棒ペット / 素材 83.0%', lang))}</span>
          </div>
          <div class="ogc-pool-list">
            <div><strong style="color:#92400E">5★ SSR：</strong>${SHOWCASE_POOL.SSR.map(x => `${esc(x.icon)} ${esc(localizeItem(x, lang).dispName)}`).join(' · ')}</div>
            <div style="margin-top:4px"><strong style="color:#6B21A8">4★ SR：</strong>${SHOWCASE_POOL.SR.map(x => `${esc(x.icon)} ${esc(localizeItem(x, lang).dispName)}`).join(' · ')}</div>
            <div style="margin-top:4px"><strong style="color:#166534">3★ R：</strong>${SHOWCASE_POOL.R.map(x => `${esc(x.icon)} ${esc(localizeItem(x, lang).dispName)}`).join(' · ')}</div>
          </div>
        </details>
      </div>
    `;

    document.body.appendChild(overlay);

    const warnEl = overlay.querySelector('#ogc-hall-warn');
    function showWarn(msg) {
      if (warnEl) warnEl.textContent = msg || '';
    }

    overlay.addEventListener('click', (ev) => {
      if (ev.target === overlay) closeHallModal();
    });

    const closeBtn = overlay.querySelector('#ogc-hall-close');
    if (closeBtn) closeBtn.addEventListener('click', closeHallModal);

    const openForgeBtn = overlay.querySelector('#ogc-open-legendary-forge-btn');
    if (openForgeBtn) {
      openForgeBtn.addEventListener('click', () => {
        openLegendaryPetForgeModal();
      });
    }

    overlay.querySelectorAll('[data-preview-variant]').forEach(btn => {
      btn.addEventListener('click', () => {
        const v = btn.getAttribute('data-preview-variant');
        playDemoVariant(v);
      });
    });

    function triggerPull(count) {
      showWarn('');
      const customFn = count === 10
        ? (opts.onPullTen || opts.onPullAgainTen)
        : (opts.onPullSingle || opts.onPullAgainSingle);

      if (typeof customFn === 'function') {
        customFn(count);
        return;
      }

      const res = executeStandalonePull(count, opts);
      if (!res.ok) {
        showWarn(res.reason);
        return;
      }

      const updatedOpts = {
        ...opts,
        points: res.nextPoints,
        pityCount: res.nextPityCount,
        pityMax: res.pityMax,
        onPullAgainSingle: () => triggerPull(1),
        onPullAgainTen: () => triggerPull(10),
        onDone: () => {
          if (typeof opts.onDone === 'function') opts.onDone(res.results);
          if (document.getElementById(HALL_OVERLAY_ID)) {
            openHallModal({ ...opts, points: res.nextPoints, pityCount: res.nextPityCount, pityMax: res.pityMax });
          }
        },
      };
      activeHallOpts = { ...opts, points: res.nextPoints, pityCount: res.nextPityCount, pityMax: res.pityMax };
      playSummon(res.results, updatedOpts);
    }

    const btnSingle = overlay.querySelector('#ogc-hall-pull-single');
    const btnTen = overlay.querySelector('#ogc-hall-pull-ten');
    if (btnSingle) btnSingle.addEventListener('click', () => triggerPull(1));
    if (btnTen) btnTen.addEventListener('click', () => triggerPull(10));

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

  async function forgePetFromSourceCodeBridge(params = {}) {
    const codeText = String(params.codeText || '').trim();
    const fileName = String(params.fileName || 'custom_soul.py').trim();
    const promptText = String(params.promptText || '宇智波佐助 · 轮回眼须佐能乎雷切').trim();
    const useLegendaryTicket = Boolean(params.useLegendaryTicket);
    const pg = (global.OasisModules && global.OasisModules.PetGardenAI) || null;

    let aiResult = null;
    if (global.DioramaAI && typeof global.DioramaAI.forgeCustomPetFromCode === 'function') {
      try {
        aiResult = await global.DioramaAI.forgeCustomPetFromCode({
          codeText,
          fileName,
          promptText,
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
      ? pg.resolveRecognizablePetVisuals({ name: promptText, promptPreview: promptText })
      : null;

    let cleanName = String((aiResult && aiResult.name) || '').trim();
    if (!cleanName) {
      if (/(佐助|sasuke)/i.test(promptText)) cleanName = '宇智波佐助';
      else if (/(鸣人|naruto)/i.test(promptText)) cleanName = '漩涡鸣人';
      else {
        cleanName = promptText.split(/[·\s,，。!！:：-]+/)[0].slice(0, 14) || '星界源码神宠';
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
      try { syn = global.DioramaAI.synthesizeCompositionalPixelPet(promptText); } catch (_) {}
    }

    const pixelGrid16x16 = (iconic && iconic.pixelGrid16x16)
      ? iconic.pixelGrid16x16
      : (aiGrid && aiGrid.length >= 8 ? aiGrid : null);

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
      palette: (iconic && iconic.palette) || (syn && syn.palette) || undefined,
      pixelFrames: (iconic && iconic.frames) || (syn && syn.pixelFrames) || undefined,
      visualSpec: Object.assign(
        {},
        (aiResult && aiResult.visualSpec) || {},
        {
          archetype: (iconic && iconic.archetypeKey) || (aiResult?.visualSpec?.archetype) || 'custom_code_soul',
          ...(pixelGrid16x16 ? { pixelGrid16x16 } : {}),
        }
      ),
    };

    const sanitized = (pg && typeof pg.sanitizePetObject === 'function')
      ? pg.sanitizePetObject(rawForged)
      : rawForged;
    sanitized.rarity = finalRarity;
    sanitized.level = 1;
    sanitized.directAdoption = false;
    return sanitized;
  }

  function closeLegendaryPetForgeModal() {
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
            <button type="button" id="ogc-forge-close-btn" style="padding:6px 13px;border-radius:10px;border:2px solid #1E1B18;box-shadow:0 2px 0 #1E1B18;background:#FAF0DC;color:#1E1B18;font-size:13px;font-weight:900;cursor:pointer;">✕ 关闭</button>
          </div>
        </div>

        <div style="padding:11px 14px;border-radius:14px;background:linear-gradient(135deg,#EDE9FE 0%,#FEF3C7 100%);border:2px solid #1E1B18;font-size:12.5px;font-weight:800;color:#1E1B18;line-height:1.5;margin-bottom:14px;">
          ✨ <strong>保底法则</strong>：消耗 1 张「📜 传说级宠物自制券」，上传任意源代码文件（<code>.py/.js/.ts/.go/.java/.cpp/.md/.zip</code>）或粘贴代码，并输入任意角色/神兽设定（如：<strong>宇智波佐助 · 轮回眼须佐能乎雷切</strong>），AI 将解析代码灵魂并 <strong>100% 锻造出 SR 或 SSR</strong> 专属 16×16 像素神宠！
        </div>

        <div style="display:grid;grid-template-columns:1.35fr 1fr;gap:16px;align-items:start;">
          <div style="display:flex;flex-direction:column;gap:11px;background:#FAF0DC;border:2.5px solid #1E1B18;border-radius:16px;padding:14px 16px;">
            <div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
                <label for="ogc-forge-code-file" style="font-size:13px;font-weight:900;color:#1E1B18;">① 上传源代码文件或粘贴代码片段</label>
                <button type="button" id="ogc-forge-sample-code-btn" style="padding:3px 9px;border-radius:8px;border:1.5px solid #1E1B18;background:#DBEAFE;color:#1E3A8A;font-size:11.5px;font-weight:900;cursor:pointer;">⚡ 一键填入示例源码</button>
              </div>
              <input id="ogc-forge-code-file" type="file" accept=".py,.js,.ts,.tsx,.jsx,.go,.java,.cpp,.c,.rs,.md,.json,.txt,.zip" style="width:100%;font-size:12px;font-weight:700;margin-bottom:7px;" />
              <textarea id="ogc-forge-code-text" rows="5" placeholder="在此粘贴你的 Python / JS / TS / Go / C++ 源码，或点击上方上传代码文件…" style="width:100%;box-sizing:border-box;padding:9px 11px;border-radius:10px;border:2px solid #1E1B18;background:#FFFDF7;color:#1E1B18;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;line-height:1.45;resize:vertical;outline:none;">${esc(opts.initialCode || SAMPLE_SASUKE_CODE)}</textarea>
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
            <div style="font-size:13px;font-weight:900;color:#1E1B18;">🔮 16×16 像素神宠实时预览台</div>
            <div style="width:116px;height:116px;border-radius:18px;background:radial-gradient(circle,#2E1065 0%,#0F172A 100%);border:3px solid #1E1B18;box-shadow:0 4px 0 #1E1B18;display:flex;align-items:center;justify-content:center;position:relative;">
              <canvas id="ogc-forge-preview-canvas" width="64" height="64" style="width:88px;height:88px;image-rendering:pixelated;"></canvas>
              <span id="ogc-forge-preview-rarity" style="position:absolute;top:-9px;right:-9px;padding:2px 9px;border-radius:999px;background:#FDE68A;border:2px solid #1E1B18;color:#92400E;font-size:11.5px;font-weight:900;">保底 SR/SSR</span>
            </div>
            <div id="ogc-forge-preview-name" style="font-size:16px;font-weight:900;color:#1E1B18;">等待源码注入灵魂…</div>
            <div id="ogc-forge-preview-stats" style="font-size:12px;font-weight:800;color:#574B3F;line-height:1.45;">
              SR 基础战力 <strong>195 CP</strong> · SSR 基础战力 <strong>225 CP</strong><br/>自带 3 个源码衍生专属技能！
            </div>
            <div id="ogc-forge-preview-skills" style="width:100%;display:flex;flex-direction:column;gap:6px;text-align:left;font-size:12px;"></div>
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
    const previewRarity = overlay.querySelector('#ogc-forge-preview-rarity');
    const previewName = overlay.querySelector('#ogc-forge-preview-name');
    const previewStats = overlay.querySelector('#ogc-forge-preview-stats');
    const previewSkills = overlay.querySelector('#ogc-forge-preview-skills');

    bindImeStopPropagation(codeArea);
    bindImeStopPropagation(promptInput);

    let uploadedFileName = 'uchiha_lightning_engine.py';
    let activePreviewPet = { name: promptInput.value, promptPreview: promptInput.value, rarity: 'SSR', level: 1 };

    const startPreviewLoop = (petToDraw) => {
      activePreviewPet = petToDraw;
      if (forgePreviewAnimTimer) clearInterval(forgePreviewAnimTimer);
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
    startPreviewLoop(activePreviewPet);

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
        if (statusEl) {
          statusEl.style.color = '#0369A1';
          statusEl.textContent = '⚡ 已填入示例 Python 源码，可随时替换为你自己的项目代码！';
        }
      });
    }

    if (fileInput) {
      fileInput.addEventListener('change', async () => {
        const f = fileInput.files && fileInput.files[0];
        if (!f) return;
        uploadedFileName = f.name || 'uploaded_code.txt';
        try {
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
          if (codeArea) codeArea.value = cleaned || `# Uploaded archive: ${uploadedFileName}\n# Size: ${f.size || 0} bytes`;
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
        if (promptInput) promptInput.value = val;
        startPreviewLoop({ name: val, promptPreview: val, rarity: 'SSR', level: 1 });
      });
    });

    if (promptInput) {
      promptInput.addEventListener('input', () => {
        const val = promptInput.value.trim() || '星界神宠';
        startPreviewLoop({ name: val, promptPreview: val, rarity: 'SSR', level: 1 });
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
            statusEl.textContent = '⚠️ 当前没有「传说级宠物自制券」！请先点击右上角「🎁 领新版本体验自制券 ×1」或在祈愿池抽取！';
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
        submitBtn.textContent = '⚡ 正在解析源码 AST 与凝聚像素灵核…';
        if (statusEl) {
          statusEl.style.color = '#6B21A8';
          statusEl.textContent = '🔮 星界符文铁砧正在将源代码编译为传说级像素神宠…';
        }

        try {
          const forgedPet = await forgePetFromSourceCodeBridge({
            codeText: codeVal,
            fileName: uploadedFileName,
            promptText: promptVal,
            useLegendaryTicket: true,
          });

          if (ds && typeof ds.consumeLegendaryPetTicket === 'function') {
            ds.consumeLegendaryPetTicket();
          }
          if (ds && typeof ds.saveCustomAiPet === 'function') {
            ds.saveCustomAiPet(forgedPet);
          }
          if (ds && typeof ds.addPetToRoster === 'function') {
            ds.addPetToRoster(forgedPet);
          }
          if (typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
            try { global.dispatchEvent(new global.CustomEvent('pet:forged', { detail: forgedPet })); } catch (_) {}
          }

          refreshTicketDisplay();
          startPreviewLoop(forgedPet);

          const cStats = (pg && typeof pg.computePetCombatStats === 'function')
            ? pg.computePetCombatStats(forgedPet)
            : { rarity: forgedPet.rarity, combatPower: forgedPet.rarity === 'SSR' ? 225 : 195, maxHp: 240, atk: 60, def: 34, spd: 42 };

          if (previewRarity) {
            previewRarity.textContent = `${forgedPet.rarity} · Lv.1`;
            previewRarity.style.background = forgedPet.rarity === 'SSR' ? '#FDE68A' : '#F3E8FF';
            previewRarity.style.color = forgedPet.rarity === 'SSR' ? '#9A3412' : '#6B21A8';
          }
          if (previewName) {
            previewName.textContent = `${forgedPet.emoji || '⚡'} ${forgedPet.name} (${forgedPet.rarity})`;
          }
          if (previewStats) {
            previewStats.innerHTML = `⚔️ 初始战力 <strong>CP ${cStats.combatPower}</strong> · HP ${cStats.maxHp} · ATK ${cStats.atk} · SPD ${cStats.spd}`;
          }
          if (previewSkills) {
            const skArr = Array.isArray(forgedPet.skills) ? forgedPet.skills : [{ name: forgedPet.skillName, desc: forgedPet.skillDesc }];
            previewSkills.innerHTML = skArr.map(sk => `
              <div style="padding:6px 9px;border-radius:9px;background:#FAF0DC;border:1.5px solid #1E1B18;">
                <div style="font-weight:900;color:#6B21A8;">${esc(sk.name || sk)}</div>
                ${sk.desc ? `<div style="font-size:11px;color:#574B3F;margin-top:2px;">${esc(sk.desc)}</div>` : ''}
              </div>
            `).join('');
          }
          if (statusEl) {
            statusEl.style.color = '#15803D';
            statusEl.textContent = `🎉 锻造大成功！恭喜获得【${forgedPet.rarity} · ${forgedPet.name}】（战力 CP ${cStats.combatPower}），已设为出战灵宠并收入灵宠图鉴！`;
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
    VERSION: '33.0.0-jjk-astral-cinema-legendary-forge',
    SINGLE_COST: MVP_SINGLE_COST,
    TEN_COST: MVP_TEN_COST,
    PITY_MAX: MVP_PITY_MAX,
    VARIANT_META,
    SHOWCASE_POOL,
    JJK_GACHA_BGM_SRC,
    init,
    playSummon,
    playDemoVariant,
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
