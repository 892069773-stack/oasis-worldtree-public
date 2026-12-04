/* ============================================================================
 * 《绿洲世界树 · 随身百变衣橱与108套圆润换装系统 (v22.0 极简清朗 · 去职级徽章与四维自然点亮旗舰版)》
 * File: wardrobe_system.js
 * Global Export: window.DioramaWardrobe
 * Owner: @wardrobe-stylist
 * ============================================================================ */
(function (global) {
  'use strict';

  const WARDROBE_CACHE_KEY = 'DIORAMA_WARDROBE_V4';
  const EARNED_OUTFITS_LS_KEY = 'oasis_earned_outfits_v1';
  const DEFAULT_UNLOCKED_COUNT = 4;
  const DAILY_THEME_BONUS = 25;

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

  function getDS() {
    return global.DioramaState || null;
  }

  function isPlainObj(v) {
    return Boolean(v && typeof v === 'object' && !Array.isArray(v));
  }

  let manualRolloverYmd = '';
  function getTodayKey() {
    if (manualRolloverYmd) return manualRolloverYmd;
    const ds = getDS();
    try {
      if (ds && typeof ds.getSgtDateInfo === 'function') {
        const dInfo = ds.getSgtDateInfo();
        if (dInfo && typeof dInfo.ymd === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dInfo.ymd)) {
          return dInfo.ymd;
        }
      }
      if (ds && typeof ds.getSgShieldStatus === 'function') {
        const info = ds.getSgShieldStatus();
        if (info && typeof info.ymd === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(info.ymd)) {
          return info.ymd;
        }
      }
    } catch (_) {}
    const nowMs = Date.now();
    const sgt = new Date(nowMs + 8 * 3600000);
    return `${sgt.getUTCFullYear()}-${String(sgt.getUTCMonth() + 1).padStart(2, '0')}-${String(sgt.getUTCDate()).padStart(2, '0')}`;
  }

  let lastCopiedText = '';
  const clipboardDiag = {
    attempts: 0,
    clipboardApiCalls: 0,
    execFallbackCalls: 0,
    execFallbackOk: 0,
    imageCopyAttempts: 0,
    imageClipboardCalls: 0,
    imageClipboardOk: 0,
    imageFallbackDownloads: 0,
  };

  function execCommandCopyFallback(text) {
    clipboardDiag.execFallbackCalls++;
    if (typeof document === 'undefined' || !document.body || typeof document.createElement !== 'function') {
      return false;
    }
    const prevFocus = document.activeElement;
    let ta = null;
    try {
      ta = document.createElement('textarea');
      ta.value = String(text ?? '');
      ta.setAttribute('readonly', 'readonly');
      ta.setAttribute('aria-hidden', 'true');
      if (ta.style) {
        ta.style.position = 'fixed';
        ta.style.top = '-9999px';
        ta.style.left = '-9999px';
        ta.style.width = '1px';
        ta.style.height = '1px';
        ta.style.opacity = '0';
        ta.style.pointerEvents = 'none';
      }
      document.body.appendChild(ta);
      if (typeof ta.focus === 'function') {
        try { ta.focus({ preventScroll: true }); } catch (_) { try { ta.focus(); } catch (_2) {} }
      }
      if (typeof ta.select === 'function') {
        try { ta.select(); } catch (_) {}
      }
      if (typeof ta.setSelectionRange === 'function') {
        try { ta.setSelectionRange(0, ta.value.length); } catch (_) {}
      }
      const ok = typeof document.execCommand === 'function' ? Boolean(document.execCommand('copy')) : false;
      if (ok) clipboardDiag.execFallbackOk++;
      return ok;
    } catch (_) {
      return false;
    } finally {
      if (ta) {
        try {
          if (ta.parentNode) ta.parentNode.removeChild(ta);
          else if (typeof ta.remove === 'function') ta.remove();
        } catch (_) {}
      }
      if (prevFocus && typeof prevFocus.focus === 'function') {
        try { prevFocus.focus({ preventScroll: true }); } catch (_) {}
      }
    }
  }

  function safeCopyText(text) {
    const str = String(text ?? '');
    lastCopiedText = str;
    clipboardDiag.attempts++;
    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      clipboardDiag.clipboardApiCalls++;
      try {
        const p = navigator.clipboard.writeText(str);
        if (p && typeof p.then === 'function') {
          p.then(
            () => true,
            () => { execCommandCopyFallback(str); }
          );
          return true;
        }
        return true;
      } catch (_) {
        return execCommandCopyFallback(str);
      }
    }
    return execCommandCopyFallback(str);
  }

  function getLastCopiedText() {
    return lastCopiedText;
  }

  function getClipboardDiagnostics() {
    return Object.assign({}, clipboardDiag, { lastCopiedLength: lastCopiedText.length });
  }

  function pad3(n) {
    return String(Math.max(1, Math.min(108, Number(n) || 1))).padStart(3, '0');
  }

  // --------------------------------------------------------------------------
  // 1. SIX MAJOR SERIES METADATA + ALIAS NORMALIZATION
  // --------------------------------------------------------------------------
  const SERIES_META = Object.freeze([
    Object.freeze({
      idx: 1,
      id: 'casual',
      key: 'casual',
      aliases: ['casual', 'tech_street', 'daily', 'tech', 'street', '1', 'rack_1', 'wardrobe_rack_1'],
      icon: '🧥',
      name: '大厂日常与潮牌',
      title: '大厂日常与潮牌',
      shortName: '大厂潮牌',
      range: '#001~#018',
      accent: '#38bdf8',
      desc: '绿洲萌熊蓝连帽卫衣、极客防风冲锋衣、白领摩卡西装、松弛感卫衣套装',
    }),
    Object.freeze({
      idx: 2,
      id: 'hanfu',
      key: 'hanfu',
      aliases: ['hanfu', 'guofeng_classic', 'guofeng', 'oriental', 'classic', '2', 'rack_2', 'wardrobe_rack_2'],
      icon: '🪭',
      name: '国风锦绣与古韵',
      title: '国风锦绣与古韵',
      shortName: '国风古韵',
      range: '#019~#036',
      accent: '#34d399',
      desc: '青玉流云汉服、锦鲤贺岁唐装、水墨竹叶书生袍、江湖侠客斗笠披风',
    }),
    Object.freeze({
      idx: 3,
      id: 'nanyang',
      key: 'nanyang',
      aliases: ['nanyang', 'nanyang_resort', 'sg', 'singapore', 'resort', '3', 'rack_3', 'wardrobe_rack_3'],
      icon: '🌴',
      name: '新加坡与南洋度假',
      title: '新加坡与南洋度假',
      shortName: '南洋度假',
      range: '#037~#054',
      accent: '#2dd4bf',
      desc: '鱼尾狮海风花衬衫、娘惹繁花礼服、南洋咖椰大师围裙、圣淘沙冲浪装',
    }),
    Object.freeze({
      idx: 4,
      id: 'fantasy',
      key: 'fantasy',
      aliases: ['fantasy', 'fantasy_cyber', 'cyber', 'scifi', 'magic', '4', 'rack_4', 'wardrobe_rack_4'],
      icon: '🚀',
      name: '奇幻星辰与赛博机甲',
      title: '奇幻星辰与赛博机甲',
      shortName: '奇幻赛博',
      range: '#055~#072',
      accent: '#a78bfa',
      desc: '星辰守望大法师袍、霓虹赛博机甲风衣、森林精灵叶脉斗篷、深空宇航服',
    }),
    Object.freeze({
      idx: 5,
      id: 'quirky',
      key: 'quirky',
      aliases: ['quirky', 'quirky_mascot', 'mascot', 'funny', 'cute', '5', 'rack_5', 'wardrobe_rack_5'],
      icon: '🦢',
      name: '搞怪摸鱼与萌宠玩偶',
      title: '搞怪摸鱼与萌宠玩偶',
      shortName: '搞怪萌宠',
      range: '#073~#090',
      accent: '#fbbf24',
      desc: '大白鹅充气玩偶服、霸王茶姬奶茶杯装、咸鱼翻身睡袋、软萌鲨鱼兜帽装',
    }),
    Object.freeze({
      idx: 6,
      id: 'legend',
      key: 'legend',
      aliases: ['legend', 'legend_couture', 'couture', 'honor', 'royal', '6', 'rack_6', 'wardrobe_rack_6'],
      icon: '👑',
      name: '传说荣誉高定',
      title: '传说荣誉高定',
      shortName: '传说高定',
      range: '#091~#108',
      accent: '#f472b6',
      desc: '世界树金叶守护礼服、海角灯塔星冕披风、全勤锦鲤金冠礼服、首席松弛彩虹披肩',
    }),
  ]);

  function normalizeCategoryKey(catOrIdx) {
    if (catOrIdx == null || catOrIdx === '' || catOrIdx === 'all') return 'all';
    const raw = String(catOrIdx).trim().toLowerCase();
    if (raw === 'custom' || raw === 'mix') return 'custom';
    if (raw === 'runway' || raw === 'show' || raw === 'showcase' || raw === 'coworkers') return 'runway';
    if (raw === 'favorites' || raw === 'favorite' || raw === 'fav' || raw === 'favs' || raw === 'liked') return 'favorites';
    if (raw === 'unlocked' || raw === 'owned' || raw === 'free') return 'unlocked';
    for (let i = 0; i < SERIES_META.length; i++) {
      if (SERIES_META[i].aliases.includes(raw)) return SERIES_META[i].id;
    }
    const m = raw.match(/(\d)/);
    if (m) {
      const idx = Number(m[1]);
      if (idx >= 1 && idx <= 6) return SERIES_META[idx - 1].id;
    }
    return 'all';
  }

  // --------------------------------------------------------------------------
  // 2. MIX-AND-MATCH PART CATALOGS (24 HEAD + 36 TOP + 24 ACC + 12 DYES)
  // --------------------------------------------------------------------------
  const DYE_PALETTE = Object.freeze([
    { id: 'dye_default',  name: '原版高定色', primary: null,      secondary: null,      accent: null,      glow: null,                     swatch: 'linear-gradient(135deg,#38bdf8,#f472b6,#fbbf24)' },
    { id: 'dye_ocean',    name: '绿洲萌熊晴空蓝', primary: '#2563eb', secondary: '#60a5fa', accent: '#fde047', glow: 'rgba(56,189,248,0.42)',  swatch: '#3b82f6' },
    { id: 'dye_jade',     name: '世界树翠玉', primary: '#059669', secondary: '#6ee7b7', accent: '#fef08a', glow: 'rgba(52,211,153,0.42)',  swatch: '#10b981' },
    { id: 'dye_sakura',   name: '蜜桃落樱粉', primary: '#ec4899', secondary: '#fbcfe8', accent: '#fffbeb', glow: 'rgba(244,114,182,0.42)', swatch: '#f472b6' },
    { id: 'dye_mocha',    name: '燕麦摩卡咖', primary: '#78553a', secondary: '#e7d5c4', accent: '#fbbf24', glow: 'rgba(217,119,6,0.34)',   swatch: '#a16207' },
    { id: 'dye_crimson',  name: '锦鲤贺岁红', primary: '#dc2626', secondary: '#fca5a5', accent: '#facc15', glow: 'rgba(248,113,113,0.42)', swatch: '#ef4444' },
    { id: 'dye_nebula',   name: '星云幻梦紫', primary: '#7c3aed', secondary: '#c4b5fd', accent: '#38bdf8', glow: 'rgba(167,139,250,0.45)', swatch: '#8b5cf6' },
    { id: 'dye_pandan',   name: '南洋斑兰绿', primary: '#0d9488', secondary: '#99f6e4', accent: '#fde68a', glow: 'rgba(45,212,191,0.42)',  swatch: '#14b8a6' },
    { id: 'dye_amber',    name: '落日琥珀橙', primary: '#ea580c', secondary: '#fdba74', accent: '#fef3c7', glow: 'rgba(251,146,60,0.42)',  swatch: '#f97316' },
    { id: 'dye_moonwhite',name: '月光珍珠白', primary: '#e2e8f0', secondary: '#ffffff', accent: '#f59e0b', glow: 'rgba(248,250,252,0.45)', swatch: '#f1f5f9' },
    { id: 'dye_obsidian', name: '暗夜黑金配色', primary: '#1e293b', secondary: '#475569', accent: '#fbbf24', glow: 'rgba(251,191,36,0.42)', swatch: '#334155' },
    { id: 'dye_aurora',   name: '极光霓虹青', primary: '#0891b2', secondary: '#f0abfc', accent: '#22d3ee', glow: 'rgba(34,211,238,0.48)',  swatch: '#06b6d4' },
  ]);

  const HEADWEAR_CATALOG = Object.freeze([
    { id: 'head_none',           name: '清爽露耳原发型', icon: '✨', shape: 'none' },
    { id: 'head_bear_hood',      name: '圆熊耳卫衣兜帽', icon: '🐻', shape: 'bear_hood' },
    { id: 'head_headphones',     name: '降噪头戴大耳机', icon: '🎧', shape: 'headphones' },
    { id: 'head_beret',          name: '复古斜戴贝雷帽', icon: '🎨', shape: 'beret' },
    { id: 'head_baseball_cap',   name: '街头潮牌棒球帽', icon: '🧢', shape: 'cap' },
    { id: 'head_beanie',         name: '软糯针织翻边冷帽', icon: '🧶', shape: 'beanie' },
    { id: 'head_jade_hairpin',   name: '青玉流苏高挽发簪', icon: '簪', shape: 'hairpin' },
    { id: 'head_scholar_hat',    name: '江南书生竹青儒巾', icon: '📘', shape: 'scholar' },
    { id: 'head_bamboo_hat',     name: '江湖侠客轻纱斗笠', icon: '笠', shape: 'bamboo_hat' },
    { id: 'head_lotus_crown',    name: '敦煌飞天鎏金莲冠', icon: '🪷', shape: 'lotus_crown' },
    { id: 'head_lion_hood',      name: '开工喜庆醒狮萌帽', icon: '🦁', shape: 'lion_hood' },
    { id: 'head_straw_sunhat',   name: '胡姬花宽檐草帽', icon: '👒', shape: 'sunhat' },
    { id: 'head_captain_cap',    name: '樟宜金徽机长帽', icon: '✈️', shape: 'captain_cap' },
    { id: 'head_durian_hat',     name: '猫山王软刺榴莲帽', icon: '🍈', shape: 'durian_hat' },
    { id: 'head_chef_toque',     name: '云朵蓬松高顶厨帽', icon: '👨‍🍳', shape: 'chef_hat' },
    { id: 'head_wizard_hat',     name: '摘星微弯大法师帽', icon: '🧙', shape: 'wizard_hat' },
    { id: 'head_cyber_visor',    name: '全息霓虹战术目镜', icon: '🥽', shape: 'cyber_visor' },
    { id: 'head_elf_wreath',     name: '晨露翡翠森林花冠', icon: '🌿', shape: 'elf_wreath' },
    { id: 'head_astro_helmet',   name: '深空全景圆润头盔', icon: '👩‍🚀', shape: 'astro_helmet' },
    { id: 'head_goose_hood',     name: '大白鹅呆萌玩偶头套', icon: '🦢', shape: 'goose_hood' },
    { id: 'head_boba_crown',     name: '奶油雪顶珍珠吸管帽', icon: '🧋', shape: 'boba_crown' },
    { id: 'head_dino_shark',     name: '软萌恐龙鲨鱼兜帽', icon: '🦖', shape: 'dino_hood' },
    { id: 'head_citrus_capy',    name: '禅意头顶圆润小蜜橘', icon: '🍊', shape: 'citrus_top' },
    { id: 'head_worldtree_crown',name: '世界树星钻荣耀皇冠', icon: '👑', shape: 'royal_crown' },
  ]);

  const TOP_CATALOG = Object.freeze([
    { id: 'top_bear_hoodie',     name: '绿洲萌熊袋鼠兜连帽卫衣', icon: '🧥', style: 'hoodie',      motif: 'bear' },
    { id: 'top_windbreaker',     name: '极客撞色立领冲锋衣', icon: '🧥', style: 'windbreaker', motif: 'slash' },
    { id: 'top_plaid_flannel',   name: '幸运红蓝格纹开衫',   icon: '👔', style: 'cardigan',    motif: 'plaid' },
    { id: 'top_mocha_blazer',    name: '燕麦摩卡翻领西装',   icon: '🤵', style: 'blazer',      motif: 'tie' },
    { id: 'top_argyle_vest',     name: '学院菱格针织叠穿衫', icon: '🧶', style: 'vest_shirt',  motif: 'diamond' },
    { id: 'top_denim_overalls',  name: '咔叽铜扣工装背带裤', icon: '👖', style: 'overalls',    motif: 'pocket' },
    { id: 'top_oat_sweatshirt',  name: '松弛感落肩圆领卫衣', icon: '👕', style: 'sweater',     motif: 'soft' },
    { id: 'top_fleece_cardigan', name: '暖呼呼摇粒绒开衫',   icon: '🐑', style: 'fleece',      motif: 'toggles' },
    { id: 'top_turtleneck',      name: '极简质感高领毛衣',   icon: '🖤', style: 'turtleneck',  motif: 'minimal' },
    { id: 'top_varsity_jacket',  name: '撞色皮袖棒球夹克',   icon: '⚾', style: 'varsity',     motif: 'badge' },
    { id: 'top_polo_mint',       name: '清爽薄荷翻领POLO衫', icon: '👕', style: 'polo',        motif: 'collar' },
    { id: 'top_trench_coat',     name: '走路带风双排扣风衣', icon: '🧥', style: 'trench',      motif: 'belt' },
    { id: 'top_puffer_vest',     name: '云朵蓬松羽绒马甲',   icon: '☁️', style: 'puffer',      motif: 'quilt' },
    { id: 'top_hanfu_cross',     name: '流云交领广袖汉服',   icon: '👘', style: 'hanfu',       motif: 'cloud' },
    { id: 'top_tang_jacket',     name: '锦鲤织金盘扣唐装',   icon: '🧧', style: 'tang',        motif: 'knots' },
    { id: 'top_scholar_robe',    name: '水墨竹叶宽袖书生袍', icon: '🎋', style: 'hanfu',       motif: 'bamboo' },
    { id: 'top_wuxia_cloak',     name: '江湖侠客红里劲装氅', icon: '🗡️', style: 'cloak_suit',  motif: 'sash' },
    { id: 'top_feitian_dress',   name: '敦煌飞天云肩霓裳裙', icon: '🪷', style: 'gown',        motif: 'lotus' },
    { id: 'top_qipao_velvet',    name: '牡丹金丝滚边丝绒旗袍', icon: '🌺', style: 'qipao',     motif: 'floral' },
    { id: 'top_fur_cape_robe',   name: '瑞雪白狐毛领织金氅', icon: '❄️', style: 'fur_cape',    motif: 'gold' },
    { id: 'top_ruqun_peach',     name: '春风桃花齐胸襦裙',   icon: '🌸', style: 'ruqun',       motif: 'ribbon' },
    { id: 'top_taoist_robe',     name: '清风素雅宽袖竹韵袍', icon: '🎋', style: 'hanfu',       motif: 'taiji' },
    { id: 'top_aloha_shirt',     name: '滨海湾椰林海浪花衬衫', icon: '🌺', style: 'aloha',     motif: 'waves' },
    { id: 'top_nyonya_kebaya',   name: '加东娘惹镂空刺绣礼服', icon: '🪡', style: 'kebaya',    motif: 'lace' },
    { id: 'top_kaya_apron',      name: '南洋茶档大师帆布围裙', icon: '☕', style: 'apron',     motif: 'cup' },
    { id: 'top_rashguard_surf',  name: '圣淘沙活力撞色冲浪衣', icon: '🏄', style: 'windbreaker', motif: 'wave' },
    { id: 'top_pilot_uniform',   name: '四道金杠星耀机长服', icon: '✈️', style: 'pilot',       motif: 'wings' },
    { id: 'top_safari_vest',     name: '雨林多口袋探险猎装', icon: '🧭', style: 'safari',      motif: 'pocket' },
    { id: 'top_wizard_robe',     name: '璀璨星图奥术大法师袍', icon: '🔮', style: 'gown',      motif: 'stars' },
    { id: 'top_cyber_coat',      name: '霓虹发光高领机甲风衣', icon: '⚡', style: 'cyber',     motif: 'neon' },
    { id: 'top_leaf_mantle',     name: '森林精灵叶脉层叠斗篷', icon: '🍃', style: 'leaf_cape', motif: 'vein' },
    { id: 'top_spacesuit',       name: '纯白深空漫游舱外服', icon: '🛰️', style: 'spacesuit',   motif: 'core' },
    { id: 'top_knight_tunic',    name: '白银护肩金色绶带礼甲', icon: '🛡️', style: 'knight',    motif: 'crest' },
    { id: 'top_inflatable_suit', name: '圆滚滚充气玩偶肚皮装', icon: '🦢', style: 'mascot_round', motif: 'belly' },
    { id: 'top_boba_cup_suit',   name: '大杯波霸奶茶圆筒服', icon: '🧋', style: 'boba_suit',   motif: 'pearls' },
    { id: 'top_royal_gown',      name: '荣耀鎏金星辉拖尾王袍', icon: '👑', style: 'royal_cape', motif: 'crown' },
  ]);

  const ACCESSORY_CATALOG = Object.freeze([
    { id: 'acc_none',            name: '轻装上阵无配饰',   icon: '✨', slot: 'none' },
    { id: 'acc_round_glasses',   name: '复古金丝防蓝光圆镜', icon: '👓', slot: 'face' },
    { id: 'acc_sunglasses',      name: '滨海湾酷黑偏光墨镜', icon: '🕶️', slot: 'face' },
    { id: 'acc_plaid_scarf',     name: '英伦暖绒流苏长围巾', icon: '🧣', slot: 'neck' },
    { id: 'acc_lanyard_badge',   name: '大厂发光微笑工牌', icon: '🪪', slot: 'neck' },
    { id: 'acc_iced_kopi',       name: '手持南洋冰拉茶杯', icon: '🥤', slot: 'hand' },
    { id: 'acc_boba_jumbo',      name: '手持国风波霸奶茶杯', icon: '🧋', slot: 'hand' },
    { id: 'acc_folding_fan',     name: '手持水墨潇洒折扇', icon: '🪭', slot: 'hand' },
    { id: 'acc_oil_umbrella',    name: '手撑烟雨青花油纸伞', icon: '☂️', slot: 'hand' },
    { id: 'acc_star_wand',       name: '手持星月宝石魔法杖', icon: '🪄', slot: 'hand' },
    { id: 'acc_lantern_warm',    name: '手提海角引航暖金灯', icon: '🏮', slot: 'hand' },
    { id: 'acc_bamboo_scroll',   name: '手持青翠竹枝与书卷', icon: '🎋', slot: 'hand' },
    { id: 'acc_sparkle_wand',    name: '手持庆典星辉仙女棒', icon: '✨', slot: 'hand' },
    { id: 'acc_surfboard',       name: '背后斜挎阳光冲浪板', icon: '🏄', slot: 'back' },
    { id: 'acc_salted_fish_bag', name: '斜挎咸鱼翻身呆萌包', icon: '🐟', slot: 'back' },
    { id: 'acc_tote_canvas',     name: '肩背文艺帆布邮差包', icon: '👜', slot: 'back' },
    { id: 'acc_fairy_wings',     name: '背后幻彩透明精灵翼', icon: '🦋', slot: 'wings' },
    { id: 'acc_angel_wings',     name: '背后圣洁白金羽毛翼', icon: '🪽', slot: 'wings' },
    { id: 'acc_mech_wings',      name: '背后赛博霓虹能量翼', icon: '⚡', slot: 'wings' },
    { id: 'acc_dino_tail',       name: '背后Q弹摇摆萌宠尾', icon: '🦖', slot: 'back' },
    { id: 'acc_floating_ribbons',name: '绕肩无重力仙气飘带', icon: '🎗️', slot: 'aura' },
    { id: 'acc_jetpack',         name: '背后深空星尘推进包', icon: '🚀', slot: 'back' },
    { id: 'acc_shoulder_pet',    name: '肩头趴趴迷你小绿偶', icon: '🐶', slot: 'shoulder' },
    { id: 'acc_worldtree_aura',  name: '环身世界树金叶星环', icon: '🌟', slot: 'aura' },
  ]);

  // --------------------------------------------------------------------------
  // 3. COMPLETE 108 NAMED OUTFITS CATALOG (#001 ~ #108, 6 SERIES x 18 EACH)
  //    First 68 (#001 ~ #068) FREE UNLOCKED at boot!
  // --------------------------------------------------------------------------
  const RAW_OUTFITS = [
    // === SERIES 1: `casual` (#001 ~ #018) 大厂日常与潮牌 ===
    [1,  'casual', '绿洲萌熊蓝连帽卫衣',     'head_bear_hood',    'top_bear_hoodie',     'acc_lanyard_badge', '#2563eb', '#60a5fa', '#fde047', 0,  '胸口圆润小熊章配袋鼠兜，舒服得像裹着阳光上班'],
    [2,  'casual', '极客防风冲锋衣',     'head_headphones',   'top_windbreaker',     'acc_iced_kopi',     '#0f766e', '#2dd4bf', '#f59e0b', 0,  '办公室冷气开到十八度也不怕，戴上耳机专心写神作'],
    [3,  'casual', '红蓝格子幸运战袍',   'head_none',         'top_plaid_flannel',   'acc_round_glasses', '#dc2626', '#1d4ed8', '#fef08a', 0,  '老一辈研发传下来的玄学战衣，穿上今天一行报错都没有'],
    [4,  'casual', '白领摩卡休闲西装',   'head_none',         'top_mocha_blazer',    'acc_iced_kopi',     '#78553a', '#e7d5c4', '#fbbf24', 0,  '周三过会体面又不紧绷，手捧热拿铁气定神闲讲方案'],
    [5,  'casual', '设计师焦糖贝雷衫',   'head_beret',        'top_argyle_vest',     'acc_round_glasses', '#d97706', '#fef3c7', '#fb7185', 0,  '斜戴软呢贝雷帽配菱格针织背心，审美在线圆润有质感'],
    [6,  'casual', '咔叽工装背带裤',     'head_baseball_cap', 'top_denim_overalls',  'acc_tote_canvas',   '#1d4ed8', '#93c5fd', '#f59e0b', 0,  '反戴棒球帽配大口袋牛仔背带裤，动手能力直接拉满'],
    [7,  'casual', '松弛感燕麦卫衣套',   'head_beanie',       'top_oat_sweatshirt',  'acc_tote_canvas',   '#d6c7b2', '#f5efe6', '#10b981', 0,  '软糯燕麦色落肩卫衣配帆布包，周五六点准时快乐下班'],
    [8,  'casual', '深夜发版抓绒开衫',   'head_headphones',   'top_fleece_cardigan', 'acc_lanyard_badge', '#475569', '#e2e8f0', '#38bdf8', 0,  '毛茸茸羊羔绒滚边外套，温柔包裹每一个认真赶工的傍晚'],
    [9,  'casual', '极简大师黑高领衫',   'head_none',         'top_turtleneck',      'acc_round_glasses', '#1e293b', '#64748b', '#e2e8f0', 0,  '经典纯黑修身高领配圆框银丝镜，上台演示自带聚光灯'],
    [10, 'casual', '滑板少年拼色棒球服', 'head_baseball_cap', 'top_varsity_jacket',  'acc_tote_canvas',   '#1e3a8a', '#f8fafc', '#f97316', 0,  '藏青撞奶白皮袖夹克，午休溜去楼下晒太阳超有少年感'],
    [11, 'casual', '牛油果绿针织开衫',   'head_beret',        'top_fleece_cardigan', 'acc_tote_canvas',   '#65a30d', '#ecfccb', '#fde047', 0,  '清新果绿V领软毛衣，走到哪儿都像把春天带进工位'],
    [12, 'casual', '满格电音连帽潮服',   'head_headphones',   'top_bear_hoodie',     'acc_sunglasses',    '#312e81', '#818cf8', '#22d3ee', 0,  '荧光青滚边潮牌卫衣，戴上大耳机进入心流无人能挡'],
    [13, 'casual', '复古灯芯绒邮差装',   'head_beret',        'top_mocha_blazer',    'acc_tote_canvas',   '#92400e', '#fde68a', '#34d399', 0,  '英伦暖棕灯芯绒外套配斜挎邮差包，温润文艺范十足'],
    [14, 'casual', '薄荷冰美式翻领衫',   'head_baseball_cap', 'top_polo_mint',       'acc_iced_kopi',     '#14b8a6', '#ccfbf1', '#0284c7', 0,  '冰感薄荷绿翻领衫配大杯冰咖啡，困意一秒清零'],
    [15, 'casual', '街头落日渐变潮T',    'head_beanie',       'top_oat_sweatshirt',  'acc_sunglasses',    '#ec4899', '#fb923c', '#fde047', 0,  '粉橙晚霞渐变宽松短袖，下班直接约好友去听音乐会'],
    [16, 'casual', '金融街卡其长风衣',   'head_none',         'top_trench_coat',     'acc_plaid_scarf',   '#b48a60', '#f5ebe0', '#dc2626', 0,  '双排扣束腰长风衣配英伦格纹围巾，走路自带潇洒清风'],
    [17, 'casual', '云朵软糯羽绒马甲',   'head_beanie',       'top_puffer_vest',     'acc_boba_jumbo',    '#f8fafc', '#bae6fd', '#f43f5e', 0,  '蓬松奶油白羽绒背心叠穿卫衣，暖手又暖心还不耽误敲字'],
    [18, 'casual', '周年转正学院礼服',   'head_none',         'top_mocha_blazer',    'acc_sparkle_wand',  '#1e3a8a', '#dbeafe', '#fbbf24', 0,  '藏蓝金边纪念款小西装，记录在绿洲和小绿相伴的好时光'],

    // === SERIES 2: `hanfu` (#019 ~ #036) 国风锦绣与古韵 ===
    [19, 'hanfu',  '青玉流云广袖汉服',   'head_jade_hairpin', 'top_hanfu_cross',     'acc_folding_fan',   '#0d9488', '#ccfbf1', '#fef08a', 0,  '天青色交领广袖长衫配温润白玉簪，摇扇漫步如沐春风'],
    [20, 'hanfu',  '锦鲤贺岁红金唐装',   'head_lion_hood',    'top_tang_jacket',     'acc_lantern_warm',  '#dc2626', '#fecaca', '#facc15', 0,  '织金暗纹红唐装，穿上这身去同步早安元气状态好运翻倍'],
    [21, 'hanfu',  '水墨竹叶书生袍',     'head_scholar_hat',  'top_scholar_robe',    'acc_bamboo_scroll', '#475569', '#f1f5f9', '#10b981', 0,  '竹青儒巾配水墨宣纸长衫，写文档如行云流水一气呵成'],
    [22, 'hanfu',  '江湖侠客斗笠披风',   'head_bamboo_hat',   'top_wuxia_cloak',     'acc_bamboo_scroll', '#1e293b', '#991b1b', '#fbbf24', 0,  '竹编轻纱斗笠配玄衣红里披风，十步修好一处疑难杂症'],
    [23, 'hanfu',  '敦煌飞天霓裳飘带裙', 'head_lotus_crown',  'top_feitian_dress',   'acc_floating_ribbons','#0284c7','#fed7aa', '#f59e0b', 0,  '石青配赭金云肩仙裙，丝滑飘带随步履轻盈回旋'],
    [24, 'hanfu',  '洛阳牡丹丝绒旗袍',   'head_jade_hairpin', 'top_qipao_velvet',    'acc_folding_fan',   '#9f1239', '#fecdd3', '#fbbf24', 0,  '酒红丝绒镶金边立领礼服，举手投足尽显东方温婉气韵'],
    [25, 'hanfu',  '烟雨江南油纸伞衫',   'head_jade_hairpin', 'top_ruqun_peach',     'acc_oil_umbrella',  '#7c3aed', '#ede9fe', '#67e8f9', 0,  '丁香藕荷色轻衫手撑青花油纸伞，北门水镜池畔最美风景'],
    [26, 'hanfu',  '醒狮少年喜庆战衣',   'head_lion_hood',    'top_tang_jacket',     'acc_sparkle_wand',  '#ea580c', '#fef3c7', '#ef4444', 0,  '绒球大眼醒狮帽配金边红短打，项目上线锣鼓喧天开门红'],
    [27, 'hanfu',  '瑞雪白狐毛领大氅',   'head_jade_hairpin', 'top_fur_cape_robe',   'acc_lantern_warm',  '#b91c1c', '#ffffff', '#fde047', 0,  '绯红织金披风围着一圈蓬松雪白绒领，手提暖灯贵气逼人'],
    [28, 'hanfu',  '桃花坞春风齐胸襦裙', 'head_lotus_crown',  'top_ruqun_peach',     'acc_folding_fan',   '#f472b6', '#fce7f3', '#fef08a', 0,  '柔粉渐变裙摆系着飘逸丝绦，走起路来像一朵盛开的桃花'],
    [29, 'hanfu',  '竹林清风宽袖长衫',   'head_scholar_hat',  'top_taoist_robe',     'acc_folding_fan',   '#64748b', '#f8fafc', '#38bdf8', 0,  '需求任凭风浪起，我自淡定喝热茶，心平气和万事顺'],
    [30, 'hanfu',  '苗疆月华银饰绣衣',   'head_lotus_crown',  'top_hanfu_cross',     'acc_lantern_warm',  '#1e3a8a', '#bae6fd', '#e2e8f0', 0,  '靛蓝蜡染衣裳缀满清脆圆润银饰，月光下闪烁柔和银辉'],
    [31, 'hanfu',  '长安夜宴鎏金广袖袍', 'head_lotus_crown',  'top_feitian_dress',   'acc_lantern_warm',  '#b45309', '#fef3c7', '#f43f5e', 0,  '东门基地逛集市神装，暖金流光与漫天暖灯交相辉映'],
    [32, 'hanfu',  '青花瓷韵素雅礼服',   'head_jade_hairpin', 'top_qipao_velvet',    'acc_oil_umbrella',  '#eff6ff', '#1d4ed8', '#38bdf8', 0,  '白底蓝花卷草纹圆润剪裁，温润通透宛如馆藏青花美瓷'],
    [33, 'hanfu',  '深藏功与名布衣衫',   'head_bamboo_hat',   'top_taoist_robe',     'acc_bamboo_scroll', '#78716c', '#e7e5e4', '#a3e635', 0,  '平时沉默寡言扫地僧，关键时刻出手三行搞定大难题'],
    [34, 'hanfu',  '兰亭集序墨客宽袍',   'head_scholar_hat',  'top_scholar_robe',    'acc_folding_fan',   '#1f2937', '#f3f4f6', '#34d399', 0,  '袖口晕染淡雅水墨竹影，最适合在东门花圃旁吟诗喝茶'],
    [35, 'hanfu',  '瑶池仙鹤白羽仙衣',   'head_jade_hairpin', 'top_fur_cape_robe',   'acc_angel_wings',   '#f8fafc', '#e2e8f0', '#ef4444', 0,  '洁白鹤羽镶金仙袍配丹顶朱砂冠，神仙打工人飘然若仙'],
    [36, 'hanfu',  '状元及第簪花锦袍',   'head_scholar_hat',  'top_tang_jacket',     'acc_sparkle_wand',  '#dc2626', '#fde68a', '#fbbf24', 0,  '帽插红花身披朱红喜袍，祝咱组季度评优一举夺魁'],

    // === SERIES 3: `nanyang` (#037 ~ #054) 新加坡与南洋度假 ===
    [37, 'nanyang','鱼尾狮海风花衬衫',   'head_none',         'top_aloha_shirt',     'acc_sunglasses',    '#0284c7', '#7dd3fc', '#fde047', 0,  '海蓝椰影印花短袖配酷黑墨镜，一秒瞬移滨海湾吹晚风'],
    [38, 'nanyang','娘惹繁花刺绣礼服',   'head_straw_sunhat', 'top_nyonya_kebaya',   'acc_folding_fan',   '#10b981', '#fbcfe8', '#fbbf24', 0,  '加东彩色老街同款翡翠粉莲镂空刺绣，南洋温婉风情满分'],
    [39, 'nanyang','南洋咖椰大师围裙',   'head_beret',        'top_kaya_apron',      'acc_iced_kopi',     '#78350f', '#fef3c7', '#10b981', 0,  '系上暖棕茶档围裙端起冰拉茶，烤吐司配半熟蛋香迷糊了'],
    [40, 'nanyang','圣淘沙阳光冲浪装',   'head_baseball_cap', 'top_rashguard_surf',  'acc_surfboard',     '#f97316', '#38bdf8', '#fef08a', 0,  '活力珊瑚橙撞海浪蓝防晒衣，背着冲浪板随时奔赴海滩'],
    [41, 'nanyang','樟宜星耀机长制服',   'head_captain_cap',  'top_pilot_uniform',   'acc_sunglasses',    '#1e3a8a', '#f8fafc', '#fbbf24', 0,  '四道金杠肩章配金徽大檐帽，准备带全组起飞环游海岛'],
    [42, 'nanyang','猫山王榴莲狂热痛衣', 'head_durian_hat',   'top_aloha_shirt',     'acc_boba_jumbo',    '#65a30d', '#fde047', '#ca8a04', 0,  '头顶软萌圆刺金枕榴莲帽，芽笼夜宵摊最靓的仔就是你'],
    [43, 'nanyang','植物园兰花草帽裙',   'head_straw_sunhat', 'top_ruqun_peach',     'acc_tote_canvas',   '#2dd4bf', '#f0fdfa', '#f472b6', 0,  '宽檐编织草帽缀着胡姬花，周日清晨去热带雨林吸氧散步'],
    [44, 'nanyang','克拉码头微醺落日衫', 'head_none',         'top_aloha_shirt',     'acc_iced_kopi',     '#fb7185', '#fed7aa', '#fde047', 0,  '晚霞橘粉渐变亚麻短袖，河畔清风拂面卸下一整周疲惫'],
    [45, 'nanyang','牛车水老掌柜凉茶衫', 'head_straw_sunhat', 'top_kaya_apron',      'acc_folding_fan',   '#f8fafc', '#cbd5e1', '#d97706', 0,  '透气棉麻白衫配大蒲扇，地道巴刹烟火气十级学者'],
    [46, 'nanyang','滨海湾夜跑荧光装',   'head_headphones',   'top_rashguard_surf',  'acc_iced_kopi',     '#22c55e', '#bef264', '#0ea5e9', 0,  '清爽荧光绿夜跑衫，沿着金沙湾跑完五公里神清气爽'],
    [47, 'nanyang','斑兰绿戚风甜心装',   'head_beret',        'top_argyle_vest',     'acc_boba_jumbo',    '#16a34a', '#dcfce7', '#fef08a', 0,  '把新加坡国民绿蛋糕穿在身上，椰香清甜让人心情大好'],
    [48, 'nanyang','东海岸破风骑行服',   'head_cyber_visor',  'top_windbreaker',     'acc_iced_kopi',     '#0ea5e9', '#bae6fd', '#f43f5e', 0,  '流线晴空蓝骑行夹克，椰树海风一路相伴畅快追风'],
    [49, 'nanyang','肉骨茶暖胃大厨装',   'head_chef_toque',   'top_kaya_apron',      'acc_lantern_warm',  '#f8fafc', '#fed7aa', '#b45309', 0,  '蓬松高顶主厨帽配双排扣厨衣，雨天喝碗白胡椒汤太治愈'],
    [50, 'nanyang','宝蓝沙笼蜡染礼服',   'head_jade_hairpin', 'top_nyonya_kebaya',   'acc_tote_canvas',   '#1d4ed8', '#93c5fd', '#fbbf24', 0,  '经典宝蓝金花蜡染修身剪裁，温柔优雅宛如云端春风'],
    [51, 'nanyang','麦里芝雨林探险装',   'head_straw_sunhat', 'top_safari_vest',     'acc_bamboo_scroll', '#a16207', '#fef3c7', '#15803d', 0,  '卡其多口袋猎装马甲配遮阳帽，树顶吊桥徒步观鸟达人'],
    [52, 'nanyang','天天海南鸡饭食神衫', 'head_chef_toque',   'top_tang_jacket',     'acc_folding_fan',   '#eab308', '#fef9c3', '#dc2626', 0,  '姜黄喜庆食神装，折扇一开写满今天中午必须加鸡腿'],
    [53, 'nanyang','夜间动物园向导服',   'head_baseball_cap', 'top_safari_vest',     'acc_shoulder_pet',  '#3f6212', '#d9f99d', '#f59e0b', 0,  '丛林橄榄绿探险服，肩头还趴着一只乖巧领路小绿玩偶'],
    [54, 'nanyang','狮城红白烟花庆典服', 'head_worldtree_crown','top_pilot_uniform',  'acc_sparkle_wand',  '#ef4444', '#ffffff', '#fbbf24', 0,  '热烈红白撞色礼服配星月仙女棒，八月海湾烟花夜限定'],

    // === SERIES 4: `fantasy` (#055 ~ #072) 奇幻星辰与赛博机甲 (#055~#068 FREE, #069~#072 RARE) ===
    [55, 'fantasy','星辰守望大法师袍',   'head_wizard_hat',   'top_wizard_robe',     'acc_star_wand',     '#312e81', '#818cf8', '#fde047', 0,  '微弯尖顶星月帽配深蓝星图长袍，挥一挥法杖难题全消散'],
    [56, 'fantasy','霓虹赛博机甲风衣',   'head_cyber_visor',  'top_cyber_coat',      'acc_mech_wings',    '#0f172a', '#22d3ee', '#f43f5e', 0,  '全息青红发光目镜配高领机甲大衣，未来都市暗夜行者'],
    [57, 'fantasy','森林精灵叶脉斗篷',   'head_elf_wreath',   'top_leaf_mantle',     'acc_fairy_wings',   '#059669', '#a7f3d0', '#fef08a', 0,  '翡翠晨露花环配叶脉披肩与透明蝶翼，北门古树最亲近的伙伴'],
    [58, 'fantasy','蒸汽朋克黄铜飞行服', 'head_cyber_visor',  'top_safari_vest',     'acc_jetpack',       '#78350f', '#fcd34d', '#ea580c', 0,  '黄铜齿轮护目镜配复古皮夹克，背上推进器直冲云霄'],
    [59, 'fantasy','深空漫游宇航服',     'head_astro_helmet', 'top_spacesuit',       'acc_jetpack',       '#f8fafc', '#cbd5e1', '#38bdf8', 0,  '圆润高透太空头盔配纯白舱外服，在星海里自在漫游零重力'],
    [60, 'fantasy','皇家白银骑士礼服',   'head_worldtree_crown','top_knight_tunic',  'acc_sparkle_wand',  '#1d4ed8', '#e2e8f0', '#fbbf24', 0,  '银光圆润护肩配蓝金荣誉绶带，稳稳守护咱组线上平安'],
    [61, 'fantasy','暗夜古堡月光披风',   'head_beret',        'top_wuxia_cloak',     'acc_lantern_warm',  '#18181b', '#be123c', '#fde047', 0,  '黑丝绒高领配绯红内衬大披风，神秘优雅的月光绅士'],
    [62, 'fantasy','极光脉冲流光兜帽',   'head_bear_hood',    'top_cyber_coat',      'acc_worldtree_aura','#064e3b', '#34d399', '#22d3ee', 0,  '翡翠霓虹滚边兜帽衣，周身环绕柔和跃动的青色光点'],
    [63, 'fantasy','冰雪极光水晶斗篷',   'head_lotus_crown',  'top_fur_cape_robe',   'acc_fairy_wings',   '#0284c7', '#e0f2fe', '#c084fc', 0,  '冰晶发冠配蓝紫极光薄纱披风，炎炎夏日自带清凉结界'],
    [64, 'fantasy','工坊炼金秘药长袍',   'head_wizard_hat',   'top_wizard_robe',     'acc_lantern_warm',  '#581c87', '#d8b4fe', '#34d399', 0,  '东门小院合成紫水晶专属战袍，衣角闪烁神秘炼金微光'],
    [65, 'fantasy','晨曦曜金礼服长袍',   'head_lotus_crown',  'top_feitian_dress',   'acc_worldtree_aura','#d97706', '#fffbeb', '#fbbf24', 0,  '璀璨日冕金冠配暖白金纹礼袍，走到哪儿都洒满温暖晨光'],
    [66, 'fantasy','深海人鱼珍珠幻衣',   'head_lotus_crown',  'top_ruqun_peach',     'acc_floating_ribbons','#0891b2','#cffafe', '#f472b6', 0,  '贝壳珍珠头冠配海浪波光纱裙，像小水獭一样欢快畅游'],
    [67, 'fantasy','发条旅人怀表风衣',   'head_beret',        'top_trench_coat',     'acc_round_glasses', '#7c2d12', '#fed7aa', '#fbbf24', 0,  '复古棕金双排扣大衣，仿佛能拨动怀表让周末提前到来'],
    [68, 'fantasy','星际舰队领航员服',   'head_captain_cap',  'top_pilot_uniform',   'acc_mech_wings',    '#311042', '#e9d5ff', '#fbbf24', 0,  '紫金双排扣星际舰长礼服，第68号开局免费福利压轴款'],
    [69, 'fantasy','流光羽翼女武神甲',   'head_worldtree_crown','top_knight_tunic',  'acc_angel_wings',   '#4f46e5', '#f8fafc', '#fbbf24', 35, '银白羽冠配鎏金轻甲与洁白双翼，积分裁制或世界树共创礼遇解锁'],
    [70, 'fantasy','龙语者暗金鳞纹氅',   'head_dino_shark',   'top_wuxia_cloak',     'acc_worldtree_aura','#7f1d1d', '#fca5a5', '#f59e0b', 35, '萌趣小龙角配暗金火纹披风，再庞大的老项目也能温顺听话'],
    [71, 'fantasy','全息音浪派对潮服',   'head_headphones',   'top_cyber_coat',      'acc_floating_ribbons','#db2777','#fbcfe8','#22d3ee', 40, '发光猫耳耳机配炫彩声波夹克，周五下午茶气氛组组长'],
    [72, 'fantasy','星界占星师丝绒袍',   'head_wizard_hat',   'top_wizard_robe',     'acc_worldtree_aura','#1e1b4b', '#c4b5fd', '#fde047', 40, '夜观星象算出今晚全员准点下班，星辉流淌美不胜收'],

    // === SERIES 5: `quirky` (#073 ~ #090) 搞怪摸鱼与萌宠玩偶 (RARE COLLECTION) ===
    [73, 'quirky', '大白鹅充气玩偶服',   'head_goose_hood',   'top_inflatable_suit', 'acc_angel_wings',   '#f8fafc', '#fffbeb', '#f97316', 30, '看门鹅本鹅同款圆滚滚充气白肚皮装，穿上连真鹅都把你当亲戚'],
    [74, 'quirky', '霸王茶姬大杯奶茶装', 'head_boba_crown',   'top_boba_cup_suit',   'acc_boba_jumbo',    '#d97706', '#fef3c7', '#ef4444', 30, '头顶绵密雪顶奶油插着粗吸管，三分糖去冰行走的快乐源泉'],
    [75, 'quirky', '咸鱼翻身保暖睡袋',   'head_dino_shark',   'top_inflatable_suit', 'acc_salted_fish_bag','#0284c7','#bae6fd', '#fde047', 35, '海盐蓝蓬松蛋卷睡袋配咸鱼小挎包，嘴上喊躺平活儿干得贼漂亮'],
    [76, 'quirky', '暴走小恐龙连体衣',   'head_dino_shark',   'top_inflatable_suit', 'acc_dino_tail',     '#16a34a', '#fef08a', '#84cc16', 35, '圆润软齿绿恐龙兜帽配摇摆大尾巴，走路一颠一颠萌翻全场'],
    [77, 'quirky', '招财猫千万福气服',   'head_lion_hood',    'top_inflatable_suit', 'acc_lantern_warm',  '#f8fafc', '#ef4444', '#facc15', 35, '金铃铛红耳朵配招财进宝圆肚兜，商业化增长组头号吉祥物'],
    [78, 'quirky', '软萌蓝鲨鱼兜帽装',   'head_dino_shark',   'top_inflatable_suit', 'acc_salted_fish_bag','#0369a1','#e0f2fe', '#f43f5e', 35, '治愈系海雾蓝抱抱鲨绒毛衣，午休靠在转椅上打盹超香甜'],
    [79, 'quirky', '荷包蛋烤吐司早餐服', 'head_beret',        'top_kaya_apron',      'acc_iced_kopi',     '#d97706', '#ffffff', '#facc15', 30, '微焦酥脆吐司边配正中流心太阳蛋，看一眼就让人想去茶水间'],
    [80, 'quirky', '水豚顶橘情绪大师服', 'head_citrus_capy',  'top_oat_sweatshirt',  'acc_bamboo_scroll', '#92400e', '#fde68a', '#f97316', 35, '头顶一颗圆润大蜜橘，泰山崩于前而色不变的淡定之王'],
    [81, 'quirky', '勤劳小蜜蜂采蜜装',   'head_citrus_capy',  'top_inflatable_suit', 'acc_fairy_wings',   '#eab308', '#1e293b', '#fef08a', 40, '黑黄圆纹蓬蓬绒衣配扇动小透明翅，东门小院攒分小能手'],
    [82, 'quirky', '国宝熊猫抱竹睡衣',   'head_bear_hood',    'top_inflatable_suit', 'acc_bamboo_scroll', '#1e293b', '#f8fafc', '#22c55e', 40, '黑白糯米团子绒毛家居服手拿鲜嫩翠竹，憨态可掬惹人爱'],
    [83, 'quirky', '八爪章鱼赶工连帽服', 'head_beanie',       'top_bear_hoodie',     'acc_iced_kopi',     '#ec4899', '#fbcfe8', '#38bdf8', 40, 'Q弹珊瑚粉圆帽衣，回消息速度快得像长了八只小爪子'],
    [84, 'quirky', '红伞白杆小蘑菇装',   'head_straw_sunhat', 'top_ruqun_peach',     'acc_lantern_warm',  '#ef4444', '#fffbeb', '#fde047', 40, '圆圆红底白波点伞帽配奶油背带衣，蹲在树下像长出朵真蘑菇'],
    [85, 'quirky', '冲浪小黄鸭泳圈装',   'head_goose_hood',   'top_rashguard_surf',  'acc_surfboard',     '#facc15', '#38bdf8', '#f97316', 45, '明黄小鸭帽配蓝色波点小泳圈，在需求海里永远浮得稳稳当当'],
    [86, 'quirky', '黄金炸虾天妇罗装',   'head_boba_crown',   'top_puffer_vest',     'acc_folding_fan',   '#f59e0b', '#fef3c7', '#ef4444', 45, '蓬松金黄酥脆绒绒衣配俏皮红虾尾帽，香喷喷治愈系穿搭'],
    [87, 'quirky', '晴天小青蛙快乐雨衣', 'head_dino_shark',   'top_windbreaker',     'acc_oil_umbrella',  '#22c55e', '#fef08a', '#38bdf8', 45, '圆鼓鼓蛙眼雨帽配明黄斗篷雨衣，狮城阵雨说来就来也不怕'],
    [88, 'quirky', '草莓奶油生日蛋糕服', 'head_boba_crown',   'top_feitian_dress',   'acc_sparkle_wand',  '#fb7185', '#fff1f2', '#fde047', 45, '绵密奶油花边配鲜红草莓帽，每天都值得像过生日一样开心'],
    [89, 'quirky', '暖冬小狐狸大尾披肩', 'head_lion_hood',    'top_fur_cape_robe',   'acc_dino_tail',     '#ea580c', '#fff7ed', '#fbbf24', 45, '尖尖白绒耳配蓬松暖橘大尾巴，和东门木匠阿鲁站一起像亲兄弟'],
    [90, 'quirky', '防改需求暖黄葫芦衫', 'head_scholar_hat',  'top_taoist_robe',     'acc_lantern_warm',  '#eab308', '#fef9c3', '#ef4444', 50, '喜感暖黄团纹衫配小葫芦挂饰，穿上它方案一遍过审不返工'],

    // === SERIES 6: `legend` (#091 ~ #108) 传说荣誉高定 (PRESTIGE COUTURE · Gentle 50~80✨ Cap) ===
    [91, 'legend', '世界树金叶守护礼服', 'head_worldtree_crown','top_royal_gown',   'acc_worldtree_aura','#059669', '#ecfdf5', '#fbbf24', 50, '北门世界树典藏礼服，翠金冠冕下环绕漂浮生机金叶'],
    [92, 'legend', '海角灯塔星冕披风',   'head_worldtree_crown','top_royal_gown',   'acc_lantern_warm',  '#0369a1', '#e0f2fe', '#fde047', 50, '西门海岬守望荣光，深海星河长披风配温暖引航金提灯'],
    [93, 'legend', '星夜游侠鎏金斗篷',   'head_cyber_visor',  'top_wuxia_cloak',     'acc_floating_ribbons','#3b0764','#d8b4fe','#fbbf24', 55, '游走商人集市传奇换物王专属，紫金流光斗篷神秘感拉满'],
    [94, 'legend', '全勤锦鲤金冠礼服',   'head_worldtree_crown','top_tang_jacket',  'acc_sparkle_wand',  '#dc2626', '#fef2f2', '#facc15', 55, '跃龙门赤金冠冕配霞红云锦礼服，全勤打卡欧气天花板'],
    [95, 'legend', '首席摸鱼艺术家披肩', 'head_beret',        'top_royal_gown',      'acc_boba_jumbo',    '#ec4899', '#ddd6fe', '#fde047', 58, '把松弛感穿成殿堂级艺术，幻彩云霞大披肩配金杯波霸奶茶'],
    [96, 'legend', '狮城星耀丝绒晚礼服', 'head_lotus_crown',  'top_qipao_velvet',    'acc_sparkle_wand',  '#1e1b4b', '#dbeafe', '#fbbf24', 58, '金沙星空顶层晚宴高定，午夜蓝丝绒镶嵌璀璨星钻光泽'],
    [97, 'legend', '东门鲁班宗师金匠袍', 'head_captain_cap',  'top_knight_tunic',    'acc_worldtree_aura','#92400e', '#fef3c7', '#fbbf24', 60, '致敬八座小楼满级建造大师，赤铜织锦礼袍熠熠生辉'],
    [98, 'legend', '跨组人气王同心礼服', 'head_worldtree_crown','top_mocha_blazer', 'acc_shoulder_pet',  '#e11d48', '#ffe4e6', '#fde047', 62, '好友遍布六大部门的温暖社交家，肩头小绿都替你骄傲摇尾'],
    [99, 'legend', '零故障定海神针战甲', 'head_worldtree_crown','top_knight_tunic', 'acc_mech_wings',    '#0f766e', '#ccfbf1', '#fbbf24', 65, '全年核心系统稳如磐石纪念礼甲，翡翠铂金能量翼威风凛凛'],
    [100,'legend', '百号典藏金秋梧桐服', 'head_elf_wreath',   'top_royal_gown',      'acc_floating_ribbons','#d97706','#fffbeb','#f59e0b', 68, '第100号里程碑纪念华服，琥珀流霞长袍落满金色梧桐暖叶'],
    [101,'legend', '极昼冰晶六翼圣羽衣', 'head_lotus_crown',  'top_fur_cape_robe',   'acc_angel_wings',   '#38bdf8', '#ffffff', '#e0f2fe', 68, '纯净通透北欧童话高定，层叠洁白羽翼散发柔和极光'],
    [102,'legend', '盛世霓凰赤金华服',   'head_lotus_crown',  'top_feitian_dress',   'acc_angel_wings',   '#b91c1c', '#fef3c7', '#f59e0b', 70, '鎏金凤羽云肩配丹红长摆，转身之间流光溢彩气场全开'],
    [103,'legend', '云端造梦师睡莲仙衣', 'head_wizard_hat',   'top_ruqun_peach',     'acc_fairy_wings',   '#7c3aed', '#f3e8ff', '#67e8f9', 70, '淡紫星云薄纱配幻彩精灵翼，愿你每晚都有好眠与美梦'],
    [104,'legend', '翡翠南洋荣耀礼服',   'head_captain_cap',  'top_royal_gown',      'acc_folding_fan',   '#047857', '#ecfdf5', '#fbbf24', 72, '祖母绿丝绸勋章礼服，融合热带雨林生机与海洋胸怀'],
    [105,'legend', '紫微星河宗师长袍',   'head_scholar_hat',  'top_wizard_robe',     'acc_worldtree_aura','#4c1d95', '#ede9fe', '#fde047', 75, '玄紫金丝宽袖华服配悬浮星环，谈笑间千头万绪皆理顺'],
    [106,'legend', '晨曦玫瑰庄园主理服', 'head_elf_wreath',   'top_royal_gown',      'acc_floating_ribbons','#f43f5e','#fff1f2','#fde047', 75, '盛放晨露玫瑰花冠配香槟粉礼服，主理人可可私藏同款'],
    [107,'legend', '银河交响首席燕尾服', 'head_beret',        'top_mocha_blazer',    'acc_star_wand',     '#0f172a', '#f8fafc', '#fbbf24', 78, '黑金丝绒燕尾礼服手持星光棒，指挥奏响清爽收工交响曲'],
    [108,'legend', '绿洲世界树创世王袍', 'head_worldtree_crown','top_royal_gown',   'acc_angel_wings',   '#10b981', '#ffffff', '#fbbf24', 80, '第108号满贯终极荣耀！七彩世界树圣冕配鎏金圣白羽翼王袍'],
  ];

  const SERIES_BY_KEY = {};
  SERIES_META.forEach(s => { SERIES_BY_KEY[s.id] = s; });

  const LUCKY_COLOR_BONUS = 15;
  const DAILY_COMMISSION_BONUS = 30;
  const LOOK_CODE_BONUS = 10;

  const MOOD_COLORS = Object.freeze([
    {
      id: 'sky_blue',
      key: 'sky_blue',
      name: '晴空蓝',
      icon: '🔵',
      hex: '#38bdf8',
      softBg: 'rgba(56, 189, 248, 0.22)',
      tip: '清爽晴空蓝带来好专注，思路透亮不卡壳💧',
    },
    {
      id: 'peach_pink',
      key: 'peach_pink',
      name: '蜜桃粉',
      icon: '🌸',
      hex: '#f472b6',
      softBg: 'rgba(244, 114, 182, 0.22)',
      tip: '温柔蜜桃粉点亮好人缘，茶水间偶遇好搭子🍑',
    },
    {
      id: 'forest_green',
      key: 'forest_green',
      name: '森系绿',
      icon: '🌿',
      hex: '#34d399',
      softBg: 'rgba(52, 211, 153, 0.22)',
      tip: '治愈森系绿像去北门吸氧，好点子像新叶一样冒🌱',
    },
    {
      id: 'sunny_gold',
      key: 'sunny_gold',
      name: '暖阳金',
      icon: '☀️',
      hex: '#fbbf24',
      softBg: 'rgba(251, 191, 36, 0.22)',
      tip: '元气暖阳金自带好运光环，下午茶与每日元气目标双丰收✨',
    },
    {
      id: 'starry_violet',
      key: 'starry_violet',
      name: '星夜紫',
      icon: '🔮',
      hex: '#a78bfa',
      softBg: 'rgba(167, 139, 250, 0.22)',
      tip: '浪漫星夜紫激发想象力，难题三两下优雅摆平🌙',
    },
    {
      id: 'cream_white',
      key: 'cream_white',
      name: '奶油白',
      icon: '🥛',
      hex: '#f8fafc',
      softBg: 'rgba(248, 250, 252, 0.24)',
      tip: '松弛奶油白清爽不紧绷，傍晚准点合上电脑看晚霞☁️',
    },
  ]);

  const MOOD_COLOR_BY_KEY = {};
  MOOD_COLORS.forEach(mc => {
    MOOD_COLOR_BY_KEY[mc.id] = mc;
    MOOD_COLOR_BY_KEY[mc.name] = mc;
  });
  MOOD_COLOR_BY_KEY.warm_gold = MOOD_COLOR_BY_KEY.sunny_gold;
  MOOD_COLOR_BY_KEY.starry_purple = MOOD_COLOR_BY_KEY.starry_violet;

  function hexToHslTuple(hexStr) {
    const clean = String(hexStr || '').replace(/[^0-9a-fA-F]/g, '');
    if (clean.length < 6) return { h: 205, s: 0.65, l: 0.55 };
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    const d = max - min;
    if (d === 0) return { h: 0, s: 0, l };
    const s = d / (1 - Math.abs(2 * l - 1));
    let h = 0;
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
    return { h, s, l };
  }

  function classifyMoodColor(primaryHex, secondaryHex, accentHex) {
    const p = hexToHslTuple(primaryHex);
    const s2 = hexToHslTuple(secondaryHex);
    const a3 = hexToHslTuple(accentHex);
    if (p.l >= 0.81 || (p.s < 0.20 && p.l >= 0.48)) {
      return MOOD_COLOR_BY_KEY.cream_white;
    }
    let sample = p;
    if (p.l < 0.25 && p.s < 0.30) {
      if (s2.l >= 0.78 && s2.s < 0.32) return MOOD_COLOR_BY_KEY.cream_white;
      sample = s2.s >= 0.22 ? s2 : (a3.s >= 0.22 ? a3 : p);
    }
    if (sample.s < 0.14) {
      return sample.l >= 0.38 ? MOOD_COLOR_BY_KEY.cream_white : MOOD_COLOR_BY_KEY.starry_violet;
    }
    const h = sample.h;
    if (h >= 22 && h < 72) return MOOD_COLOR_BY_KEY.sunny_gold;
    if (h >= 72 && h < 172) return MOOD_COLOR_BY_KEY.forest_green;
    if (h >= 172 && h < 230) return MOOD_COLOR_BY_KEY.sky_blue;
    if (h >= 230 && h < 316) return MOOD_COLOR_BY_KEY.starry_violet;
    return MOOD_COLOR_BY_KEY.peach_pink;
  }

  const GACHA_EXCLUSIVE_OUTFIT_IDS = Object.freeze([
    'outfit_091',
    'outfit_092',
    'outfit_096',
    'outfit_101',
    'outfit_102',
    'outfit_107',
  ]);
  const GACHA_EXCLUSIVE_SET = new Set(GACHA_EXCLUSIVE_OUTFIT_IDS);

  const OUTFIT_CATALOG = Object.freeze(RAW_OUTFITS.map(row => {
    const [num, catKey, name, headId, topId, accId, primary, secondary, accent, cost, desc] = row;
    const code = `#${pad3(num)}`;
    const id = `outfit_${pad3(num)}`;
    const sMeta = SERIES_BY_KEY[catKey] || SERIES_META[0];
    const moodColor = classifyMoodColor(primary, secondary, accent);
    const freeDefault = num <= DEFAULT_UNLOCKED_COUNT;
    const gachaExclusive = GACHA_EXCLUSIVE_SET.has(id);
    const rarity = freeDefault ? 'free' : (catKey === 'legend' ? 'legend' : 'rare');
    const computedCost = freeDefault
      ? 0
      : (catKey === 'legend'
          ? Math.min(300, Math.max(220, 220 + ((num % 5) * 20)))
          : Math.min(200, Math.max(80, Math.round(((Number(cost) || 40) * 2.5) / 10) * 10)));
    return Object.freeze({
      id,
      code,
      num,
      name,
      title: name,
      category: catKey,
      seriesId: catKey,
      seriesName: sMeta.name,
      rackIdx: sMeta.idx,
      icon: sMeta.icon,
      colorKey: moodColor.id,
      colorFamily: moodColor.id,
      colorName: moodColor.name,
      colorIcon: moodColor.icon,
      colorHex: moodColor.hex,
      headId,
      topId,
      accId,
      colors: Object.freeze({
        primary,
        secondary,
        accent,
        glow: catKey === 'legend' ? 'rgba(251, 191, 36, 0.45)' : 'rgba(255, 255, 255, 0.22)',
      }),
      freeDefault,
      gachaExclusive,
      rarity,
      unlockCost: computedCost,
      unlockWay: freeDefault
        ? '开局免费畅穿'
        : (gachaExclusive
            ? `🌟 4★ 星穹祈愿限定服装（或 ${computedCost}✨ 星光裁制）`
            : `${computedCost}✨ 星光裁制 · 星光祈愿与每日免费扭蛋可掉落`),
      desc,
    });
  }));

  const OUTFIT_BY_ID = new Map();
  OUTFIT_CATALOG.forEach(o => {
    OUTFIT_BY_ID.set(o.id, o);
    OUTFIT_BY_ID.set(o.code.toLowerCase(), o);
    OUTFIT_BY_ID.set(pad3(o.num), o);
    OUTFIT_BY_ID.set(String(o.num), o);
  });

  // --------------------------------------------------------------------------
  // 4. DAILY OOTD THEMES (Rotates Daily by SGT Date · +25✨ Allowance!)
  //    Every theme matches at least one FREE-UNLOCKED series so everyone can claim!
  // --------------------------------------------------------------------------
  const DAILY_THEMES = Object.freeze([
    {
      id: 'theme_nanyang',
      title: '南洋海风度假日',
      seriesId: 'nanyang',
      seriesName: '新加坡与南洋度假',
      recommendedOutfitId: 'outfit_037',
      bonus: DAILY_THEME_BONUS,
      desc: '穿上【新加坡与南洋度假】系列（花衬衫、娘惹礼服、咖椰围裙等）去上班，立领 +25✨ 时尚津贴！',
    },
    {
      id: 'theme_casual',
      title: '松弛卫衣潮搭日',
      seriesId: 'casual',
      seriesName: '大厂日常与潮牌',
      recommendedOutfitId: 'outfit_007',
      bonus: DAILY_THEME_BONUS,
      desc: '穿上【大厂日常与潮牌】系列（连帽卫衣、冲锋衣、休闲西装等）舒服干活，立领 +25✨ 时尚津贴！',
    },
    {
      id: 'theme_hanfu',
      title: '国风锦绣雅集日',
      seriesId: 'hanfu',
      seriesName: '国风锦绣与古韵',
      recommendedOutfitId: 'outfit_019',
      bonus: DAILY_THEME_BONUS,
      desc: '穿上【国风锦绣与古韵】系列（青玉汉服、锦鲤唐装、侠客披风等）仙气出街，立领 +25✨ 时尚津贴！',
    },
    {
      id: 'theme_fantasy',
      title: '星辰奇幻漫游日',
      seriesId: 'fantasy',
      seriesName: '奇幻星辰与赛博机甲',
      recommendedOutfitId: 'outfit_055',
      bonus: DAILY_THEME_BONUS,
      desc: '穿上【奇幻星辰与赛博机甲】系列（法师袍、精灵斗篷、宇航服等）开启脑洞，立领 +25✨ 时尚津贴！',
    },
    {
      id: 'theme_happy_mix',
      title: '多巴胺百变混搭日',
      seriesId: 'quirky',
      altSeriesId: 'casual',
      seriesName: '搞怪萌宠或大厂潮牌',
      recommendedOutfitId: 'outfit_005',
      bonus: DAILY_THEME_BONUS,
      desc: '穿上【搞怪摸鱼萌宠】、【大厂潮牌】或使用【自由混搭台】穿出好心情，立领 +25✨ 时尚津贴！',
    },
  ]);

  // Deterministic Stylish Outfits for the 22 Office Coworkers / Friends!
  const COWORKER_OUTFIT_PICKS = Object.freeze([
    'outfit_002', 'outfit_019', 'outfit_037', 'outfit_004', 'outfit_023', 'outfit_055',
    'outfit_007', 'outfit_038', 'outfit_020', 'outfit_057', 'outfit_010', 'outfit_039',
    'outfit_022', 'outfit_059', 'outfit_014', 'outfit_041', 'outfit_024', 'outfit_060',
    'outfit_016', 'outfit_042', 'outfit_028', 'outfit_056', 'outfit_073', 'outfit_074',
  ]);

  // --------------------------------------------------------------------------
  // 5. STATE SYNCHRONIZATION, UNLOCKING, DAILY OOTD & COWORKER OUTFIT API
  // --------------------------------------------------------------------------
  const PART_BY_ID = new Map();
  HEADWEAR_CATALOG.forEach(p => PART_BY_ID.set(p.id, p));
  TOP_CATALOG.forEach(p => PART_BY_ID.set(p.id, p));
  ACCESSORY_CATALOG.forEach(p => PART_BY_ID.set(p.id, p));
  DYE_PALETTE.forEach(p => PART_BY_ID.set(p.id, p));

  let localFallbackWardrobe = null;

  function normalizeOutfitId(anyId) {
    if (!anyId) return 'outfit_001';
    const key = String(anyId).trim().toLowerCase();
    const hit = OUTFIT_BY_ID.get(key) || OUTFIT_BY_ID.get(String(anyId).trim());
    if (hit) return hit.id;
    const m = key.match(/(\d{1,3})/);
    if (m) {
      const n = Number(m[1]);
      if (n >= 1 && n <= 108) return `outfit_${pad3(n)}`;
    }
    return 'outfit_001';
  }

  function getOutfitById(anyId) {
    return OUTFIT_BY_ID.get(normalizeOutfitId(anyId)) || OUTFIT_CATALOG[0];
  }

  function buildDefaultUnlockedList() {
    const list = [];
    for (let i = 1; i <= DEFAULT_UNLOCKED_COUNT; i++) {
      list.push(`outfit_${pad3(i)}`);
    }
    return list;
  }

  function loadEarnedOutfitsSet() {
    const set = new Set();
    try {
      const ls = typeof localStorage !== 'undefined' ? localStorage : null;
      if (ls && typeof ls.getItem === 'function') {
        const raw = ls.getItem(EARNED_OUTFITS_LS_KEY);
        if (raw && typeof raw === 'string') {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            parsed.forEach(id => {
              if (typeof id === 'string' || typeof id === 'number') {
                const cid = normalizeOutfitId(id);
                if (OUTFIT_BY_ID.has(cid)) set.add(cid);
              }
            });
          }
        }
      }
    } catch (_) {}
    return set;
  }

  function recordEarnedOutfitId(anyId) {
    if (!anyId) return false;
    const cid = normalizeOutfitId(anyId);
    if (!OUTFIT_BY_ID.has(cid)) return false;
    const num = parseInt(cid.slice(7), 10) || 0;
    if (num <= DEFAULT_UNLOCKED_COUNT) return false;
    const ds = getDS();
    if (ds && typeof ds.recordEarnedOutfitId === 'function') {
      try { ds.recordEarnedOutfitId(cid); } catch (_) {}
    }
    try {
      const ls = typeof localStorage !== 'undefined' ? localStorage : null;
      if (ls && typeof ls.setItem === 'function') {
        const earned = loadEarnedOutfitsSet();
        if (!earned.has(cid)) {
          earned.add(cid);
          ls.setItem(EARNED_OUTFITS_LS_KEY, JSON.stringify(Array.from(earned)));
        }
      }
    } catch (_) {}
    return true;
  }

  function sanitizeWardrobeUnlockedList(rawCandidates, equippedId) {
    const allowed = new Set(buildDefaultUnlockedList());
    const earnedSet = loadEarnedOutfitsSet();
    earnedSet.forEach(cid => allowed.add(cid));
    const eqCid = normalizeOutfitId(equippedId || 'outfit_001');
    const eqNum = parseInt(eqCid.slice(7), 10) || 1;
    if (Array.isArray(rawCandidates)) {
      rawCandidates.forEach(id => {
        if (typeof id !== 'string' && typeof id !== 'number') return;
        const cid = normalizeOutfitId(id);
        if (!OUTFIT_BY_ID.has(cid)) return;
        const n = parseInt(cid.slice(7), 10) || 0;
        if (n >= 1 && n <= DEFAULT_UNLOCKED_COUNT) {
          allowed.add(cid);
        } else if (earnedSet.has(cid)) {
          allowed.add(cid);
        } else if (cid === eqCid && eqNum >= 1 && eqNum <= 68) {
          allowed.add(cid);
        }
      });
    }
    if (eqNum >= 1 && eqNum <= 68 && OUTFIT_BY_ID.has(eqCid)) {
      allowed.add(eqCid);
    }
    return Array.from(allowed).slice(0, OUTFIT_CATALOG.length);
  }

  function loadStoredWardrobe() {
    let raw = null;
    try {
      const ls = typeof localStorage !== 'undefined' ? localStorage : null;
      if (ls && typeof ls.getItem === 'function') {
        raw = ls.getItem(WARDROBE_CACHE_KEY);
      }
    } catch (_) {
      return null;
    }
    if (!raw || typeof raw !== 'string') return null;
    try {
      const parsed = JSON.parse(raw);
      if (isPlainObj(parsed)) return parsed;
    } catch (_) {}
    try {
      if (typeof localStorage !== 'undefined' && typeof localStorage.removeItem === 'function') {
        localStorage.removeItem(WARDROBE_CACHE_KEY);
      }
    } catch (_) {}
    return null;
  }

  function saveStoredWardrobe(wObj) {
    if (!isPlainObj(wObj)) return;
    try {
      const ls = typeof localStorage !== 'undefined' ? localStorage : null;
      if (ls && typeof ls.setItem === 'function') {
        ls.setItem(WARDROBE_CACHE_KEY, JSON.stringify(wObj));
      }
    } catch (_) {}
    const ds = getDS();
    if (ds && typeof ds.saveNow === 'function') {
      try { ds.saveNow(); } catch (_) {}
    }
  }

  function resolveTodayThemeDef(ymd) {
    let sum = 0;
    const s = String(ymd || getTodayKey());
    for (let i = 0; i < s.length; i++) sum = (sum * 31 + s.charCodeAt(i)) >>> 0;
    return DAILY_THEMES[sum % DAILY_THEMES.length];
  }

  function getTodayKeyFast() {
    return getTodayKey();
  }

  function ensureWardrobeState() {
    const ds = getDS();
    const backing = (ds && isPlainObj(ds.raw || ds.state)) ? (ds.raw || ds.state) : null;
    const ymd = getTodayKeyFast();
    let w = (backing && isPlainObj(backing.wardrobe)) ? backing.wardrobe : null;

    // Fast O(1) read-only guard: ZERO writes & ZERO Proxy triggers during 60fps render or state:changed!
    if (
      w &&
      w._v13Ready === ymd &&
      w._v332Sanitized === ymd &&
      Array.isArray(w.unlockedOutfits) &&
      w.unlockedOutfits.length >= DEFAULT_UNLOCKED_COUNT &&
      Array.isArray(w.favoriteIds) &&
      isPlainObj(w.customParts) &&
      Array.isArray(w.presets) &&
      w.presets.length >= 3 &&
      Array.isArray(w.runwayPraisedIds)
    ) {
      return w;
    }

    const stored = loadStoredWardrobe();
    const initObj = w ? Object.assign({}, w) : (isPlainObj(localFallbackWardrobe) ? Object.assign({}, localFallbackWardrobe) : (stored || {}));
    if (stored && (!Array.isArray(initObj.unlockedOutfits) || initObj.unlockedOutfits.length < DEFAULT_UNLOCKED_COUNT)) {
      if (Array.isArray(stored.unlockedOutfits)) {
        const prevArr = Array.isArray(initObj.unlockedOutfits) ? initObj.unlockedOutfits : [];
        initObj.unlockedOutfits = prevArr.concat(stored.unlockedOutfits);
      }
      if (!initObj.equippedOutfitId && stored.equippedOutfitId) initObj.equippedOutfitId = stored.equippedOutfitId;
      if (!initObj.mode && stored.mode) initObj.mode = stored.mode;
      if (!isPlainObj(initObj.customParts) && isPlainObj(stored.customParts)) initObj.customParts = stored.customParts;
      if (!initObj.dailyBonusClaimedDate && stored.dailyBonusClaimedDate) initObj.dailyBonusClaimedDate = stored.dailyBonusClaimedDate;
      if (!initObj.presets && stored.presets) initObj.presets = stored.presets;
      if (!initObj.lastSnapshotDate && stored.lastSnapshotDate) initObj.lastSnapshotDate = stored.lastSnapshotDate;
      if (!initObj.runwayPraiseDate && stored.runwayPraiseDate) initObj.runwayPraiseDate = stored.runwayPraiseDate;
      if (!initObj.runwayPraisedIds && stored.runwayPraisedIds) initObj.runwayPraisedIds = stored.runwayPraisedIds;
      if (!initObj.lookbookFrameId && stored.lookbookFrameId) initObj.lookbookFrameId = stored.lookbookFrameId;
      if (!initObj.gachaFreeDate && stored.gachaFreeDate) initObj.gachaFreeDate = stored.gachaFreeDate;
      if (!initObj.gachaRollCount && stored.gachaRollCount) initObj.gachaRollCount = stored.gachaRollCount;
      if (!initObj.luckyColorDate && stored.luckyColorDate) initObj.luckyColorDate = stored.luckyColorDate;
      if (!initObj.commissionDate && stored.commissionDate) initObj.commissionDate = stored.commissionDate;
      if (!initObj.lookCodeDate && stored.lookCodeDate) initObj.lookCodeDate = stored.lookCodeDate;
      if (!Array.isArray(initObj.favoriteIds) && Array.isArray(stored.favoriteIds)) initObj.favoriteIds = stored.favoriteIds.slice();
      if (!Array.isArray(initObj.favorites) && Array.isArray(stored.favorites)) initObj.favorites = stored.favorites.slice();
      if (!initObj.pizzaRole && stored.pizzaRole) initObj.pizzaRole = stored.pizzaRole;
      if (!initObj.pizzaMaturity && stored.pizzaMaturity) initObj.pizzaMaturity = stored.pizzaMaturity;
      if (!initObj.infoflowStatus && stored.infoflowStatus) initObj.infoflowStatus = stored.infoflowStatus;
      if (!initObj.moodSyncBonusDate && stored.moodSyncBonusDate) initObj.moodSyncBonusDate = stored.moodSyncBonusDate;
    }

    initObj.equippedOutfitId = normalizeOutfitId(typeof initObj.equippedOutfitId === 'string' || typeof initObj.equippedOutfitId === 'number' ? initObj.equippedOutfitId : 'outfit_001');
    initObj.mode = initObj.mode === 'custom' ? 'custom' : 'set';

    const rawUnlockedPool = [];
    if (Array.isArray(initObj.unlockedOutfits)) {
      rawUnlockedPool.push(...initObj.unlockedOutfits);
    } else if (isPlainObj(initObj.unlockedOutfits)) {
      Object.keys(initObj.unlockedOutfits).forEach(id => {
        if (initObj.unlockedOutfits[id]) rawUnlockedPool.push(id);
      });
    }
    if (stored && Array.isArray(stored.unlockedOutfits)) {
      rawUnlockedPool.push(...stored.unlockedOutfits);
    }
    initObj.unlockedOutfits = sanitizeWardrobeUnlockedList(rawUnlockedPool, initObj.equippedOutfitId);
    if (!initObj.unlockedOutfits.includes(initObj.equippedOutfitId)) {
      initObj.equippedOutfitId = 'outfit_001';
    }

    const rawCp = isPlainObj(initObj.customParts) ? initObj.customParts : (isPlainObj(initObj.customCombo) ? initObj.customCombo : {});
    initObj.customParts = {
      headId: PART_BY_ID.has(rawCp.headId) ? rawCp.headId : 'head_beret',
      topId: PART_BY_ID.has(rawCp.topId) ? rawCp.topId : 'top_bear_hoodie',
      accId: PART_BY_ID.has(rawCp.accId) ? rawCp.accId : 'acc_boba_jumbo',
      dyeId: PART_BY_ID.has(rawCp.dyeId) ? rawCp.dyeId : 'dye_ocean',
    };
    initObj.customCombo = initObj.customParts;

    const rawPresets = initObj.presets;
    const basePresets = [
      { slot: 0, key: 'work',  icon: '💼', label: '上班战袍', mode: 'set', outfitId: 'outfit_004', customParts: null },
      { slot: 1, key: 'chill', icon: '🍵', label: '摸鱼神装', mode: 'set', outfitId: 'outfit_007', customParts: null },
      { slot: 2, key: 'party', icon: '🎉', label: '串门礼服', mode: 'set', outfitId: 'outfit_037', customParts: null },
    ];
    if (Array.isArray(rawPresets)) {
      basePresets.forEach((defP, idx) => {
        if (isPlainObj(rawPresets[idx])) {
          basePresets[idx] = Object.assign({}, defP, rawPresets[idx], {
            slot: idx,
            key: defP.key,
            outfitId: normalizeOutfitId(rawPresets[idx].outfitId || defP.outfitId),
          });
        }
      });
    } else if (isPlainObj(rawPresets)) {
      ['work', 'chill', 'party'].forEach((k, idx) => {
        const srcP = rawPresets[k] || (k === 'party' ? rawPresets.visit : null);
        if (isPlainObj(srcP)) {
          basePresets[idx] = Object.assign({}, basePresets[idx], srcP, {
            slot: idx,
            key: k,
            outfitId: normalizeOutfitId(srcP.outfitId || basePresets[idx].outfitId),
          });
        }
      });
    }
    initObj.presets = basePresets;
    initObj.lastSnapshotDate = typeof initObj.lastSnapshotDate === 'string' ? initObj.lastSnapshotDate : (typeof initObj.lookbookClaimedDate === 'string' ? initObj.lookbookClaimedDate : '');
    initObj.lookbookClaimedDate = initObj.lastSnapshotDate;
    if (initObj.runwayPraiseDate !== ymd) {
      initObj.runwayPraiseDate = ymd;
      initObj.runwayPraisedIds = [];
    } else if (!Array.isArray(initObj.runwayPraisedIds)) {
      initObj.runwayPraisedIds = [];
    } else {
      initObj.runwayPraisedIds = initObj.runwayPraisedIds.filter(x => typeof x === 'string').slice(0, DAILY_PRAISE_MAX);
    }
    initObj.lookbookFrameId = typeof initObj.lookbookFrameId === 'string' ? initObj.lookbookFrameId : 'frame_cream';
    initObj.lookbookSceneId = typeof initObj.lookbookSceneId === 'string' ? initObj.lookbookSceneId : ((stored && typeof stored.lookbookSceneId === 'string') ? stored.lookbookSceneId : 'stage');
    initObj.gachaFreeDate = typeof initObj.gachaFreeDate === 'string' ? initObj.gachaFreeDate : '';
    const parsedRolls = Number(initObj.gachaRollCount);
    initObj.gachaRollCount = Number.isFinite(parsedRolls) && parsedRolls >= 0 ? Math.floor(parsedRolls) : 0;
    initObj.luckyColorDate = typeof initObj.luckyColorDate === 'string' ? initObj.luckyColorDate : '';
    initObj.commissionDate = typeof initObj.commissionDate === 'string' ? initObj.commissionDate : '';
    initObj.lookCodeDate = typeof initObj.lookCodeDate === 'string' ? initObj.lookCodeDate : '';
    initObj.dailyBonusClaimedDate = typeof initObj.dailyBonusClaimedDate === 'string' ? initObj.dailyBonusClaimedDate : '';
    initObj.pizzaRole = typeof initObj.pizzaRole === 'string' ? initObj.pizzaRole : ((stored && typeof stored.pizzaRole === 'string') ? stored.pizzaRole : '');
    initObj.pizzaMaturity = typeof initObj.pizzaMaturity === 'string' ? initObj.pizzaMaturity : ((stored && typeof stored.pizzaMaturity === 'string') ? stored.pizzaMaturity : '');
    initObj.infoflowStatus = typeof initObj.infoflowStatus === 'string' ? initObj.infoflowStatus : ((stored && typeof stored.infoflowStatus === 'string') ? stored.infoflowStatus : '');
    initObj.moodSyncBonusDate = typeof initObj.moodSyncBonusDate === 'string' ? initObj.moodSyncBonusDate : ((stored && typeof stored.moodSyncBonusDate === 'string') ? stored.moodSyncBonusDate : '');

    const rawFavSrc = Array.isArray(initObj.favoriteIds)
      ? initObj.favoriteIds
      : (Array.isArray(initObj.favorites) ? initObj.favorites : ['outfit_001', 'outfit_019', 'outfit_037']);
    const favNormSet = new Set();
    rawFavSrc.forEach(fid => {
      const cid = resolveStrictFavOutfitId(fid);
      if (cid && OUTFIT_BY_ID.has(cid)) favNormSet.add(cid);
    });
    initObj.favoriteIds = Array.from(favNormSet);
    initObj.favorites = initObj.favoriteIds.slice();

    const eqObj = getOutfitById(initObj.equippedOutfitId);
    initObj.equippedName = initObj.mode === 'custom' ? '高定自由混搭造型' : eqObj.name;

    const tDef = resolveTodayThemeDef(ymd);
    initObj.dailyTheme = {
      dateKey: ymd,
      id: tDef.id,
      title: tDef.title,
      name: tDef.title,
      seriesId: tDef.seriesId,
      bonus: tDef.bonus,
      claimed: initObj.dailyBonusClaimedDate === ymd,
    };
    initObj._v4Ready = ymd;
    initObj._v5Ready = ymd;
    initObj._v6Ready = ymd;
    initObj._v10Ready = ymd;
    initObj._v11Ready = ymd;
    initObj._v12Ready = ymd;
    initObj._v13Ready = ymd;
    initObj._v332Sanitized = ymd;

    if (backing) {
      backing.wardrobe = initObj;
    } else {
      localFallbackWardrobe = initObj;
    }
    try {
      const ls = typeof localStorage !== 'undefined' ? localStorage : null;
      if (ls && typeof ls.setItem === 'function' && stored) {
        ls.setItem(WARDROBE_CACHE_KEY, JSON.stringify(initObj));
      }
    } catch (_) {}
    return initObj;
  }

  function isUnlocked(outfitId) {
    const w = ensureWardrobeState();
    const cid = normalizeOutfitId(outfitId);
    const o = getOutfitById(cid);
    if (o && o.freeDefault) return true;
    return w.unlockedOutfits.includes(cid);
  }

  function resolveCustomAppearance(customParts) {
    const cp = customParts || ensureWardrobeState().customParts;
    const head = PART_BY_ID.get(cp.headId) || HEADWEAR_CATALOG[0];
    const top = PART_BY_ID.get(cp.topId) || TOP_CATALOG[0];
    const acc = PART_BY_ID.get(cp.accId) || ACCESSORY_CATALOG[0];
    const dye = PART_BY_ID.get(cp.dyeId) || DYE_PALETTE[1];
    return {
      id: 'custom_mix',
      code: '🎨混搭',
      num: 0,
      isCustom: true,
      name: `${dye.id === 'dye_default' ? '' : dye.name.slice(0, 2)}${top.name.slice(0, 6)}混搭`,
      title: '高定自由混搭造型',
      category: 'custom',
      seriesId: 'custom',
      seriesName: '自由混搭高定',
      headId: head.id,
      topId: top.id,
      accId: acc.id,
      dyeId: dye.id,
      colors: {
        primary: dye.primary || '#2563eb',
        secondary: dye.secondary || '#93c5fd',
        accent: dye.accent || '#fde047',
        glow: dye.glow || 'rgba(56, 189, 248, 0.35)',
      },
      desc: `${head.name} + ${top.name} + ${acc.name}`,
    };
  }

  function getEquippedOutfit() {
    const w = ensureWardrobeState();
    if (w.mode === 'custom') {
      return resolveCustomAppearance(w.customParts);
    }
    return getOutfitById(w.equippedOutfitId);
  }

  function hashCoworker(cwOrId) {
    const s = String(cwOrId ?? 'cw_0');
    const m = s.match(/(\d+)/);
    if (m) return Number(m[1]);
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0;
    return h;
  }

  function getCoworkerOutfit(cwOrId) {
    const ds = getDS();
    let idx = hashCoworker(cwOrId);
    if (ds && typeof ds.normalizeCoworkerId === 'function') {
      const norm = ds.normalizeCoworkerId(cwOrId);
      const m = String(norm || '').match(/(\d+)/);
      if (m) idx = Number(m[1]);
    }
    const pickId = COWORKER_OUTFIT_PICKS[idx % COWORKER_OUTFIT_PICKS.length];
    return getOutfitById(pickId);
  }

  function resolveCoworkerSpecies(cwOrId) {
    const ds = getDS();
    if (ds && typeof ds.getCoworkerProfile === 'function') {
      try {
        const p = ds.getCoworkerProfile(cwOrId);
        const sp = String(p?.species || '');
        if (sp.includes('柴')) return 'shiba';
        if (sp.includes('猫')) return 'cat';
        if (sp.includes('熊')) return 'redpanda';
        if (sp.includes('豚')) return 'capybara';
      } catch (_) {}
    }
    const idx = hashCoworker(cwOrId) % 5;
    return ['otter', 'shiba', 'cat', 'redpanda', 'capybara'][idx];
  }

  function isMatchingDailyTheme(outfitOrState) {
    const ymd = getTodayKey();
    const tDef = resolveTodayThemeDef(ymd);
    const eq = outfitOrState && outfitOrState.category ? outfitOrState : getEquippedOutfit();
    if (!eq) return false;
    if (eq.category === tDef.seriesId || eq.seriesId === tDef.seriesId) return true;
    if (tDef.altSeriesId && (eq.category === tDef.altSeriesId || eq.seriesId === tDef.altSeriesId)) return true;
    if (tDef.id === 'theme_happy_mix' && eq.isCustom) return true;
    return false;
  }

  function getDailyTheme() {
    const w = ensureWardrobeState();
    const ymd = getTodayKey();
    const tDef = resolveTodayThemeDef(ymd);
    const matched = isMatchingDailyTheme();
    const claimed = w.dailyBonusClaimedDate === ymd;
    return {
      dateKey: ymd,
      id: tDef.id,
      name: tDef.title,
      title: tDef.title,
      label: tDef.title,
      seriesId: tDef.seriesId,
      seriesName: tDef.seriesName,
      recommendedOutfitId: tDef.recommendedOutfitId,
      desc: tDef.desc,
      bonus: tDef.bonus,
      matched,
      claimed,
      canClaim: matched && !claimed,
    };
  }

  function emitWardrobeEvents(eventName, payload) {
    const ds = getDS();
    if (ds && typeof ds.emit === 'function') {
      ds.emit(eventName, payload);
      if (eventName === 'wardrobe:changed') ds.emit('wardrobe:equipped', payload);
      if (eventName === 'wardrobe:themeBonusClaimed') ds.emit('wardrobe:ootdClaimed', payload);
      if (eventName === 'wardrobe:runwayPraised') ds.emit('wardrobe:runwayApplauded', payload);
      ds.emit('state:changed', { source: eventName });
    }
  }

  function equipOutfit(outfitId, opts = {}) {
    const w = ensureWardrobeState();
    const cid = normalizeOutfitId(outfitId);
    const outfit = getOutfitById(cid);
    if (!isUnlocked(cid) && !opts.force) {
      return { ok: false, reason: 'locked', outfit, message: `🔒【${outfit.name}】尚未裁制解锁（需 ${outfit.unlockCost}✨ 积分）` };
    }
    w.mode = 'set';
    w.equippedOutfitId = cid;
    w.equippedName = outfit.name;
    w.tryOnCount = (w.tryOnCount || 0) + 1;
    saveStoredWardrobe(w);
    const ds = getDS();
    if (ds && typeof ds.setLiveLog === 'function' && !opts.silent) {
      ds.setLiveLog(`👗 随身衣橱换装成功：已穿上 ${outfit.code}【${outfit.name}】，当前地图与固定工位原地实时生效！`);
    }
    if (ds && typeof ds.unlockAchievement === 'function') {
      try { ds.unlockAchievement('ach_wardrobe_stylist'); } catch (_) {}
    }
    emitWardrobeEvents('wardrobe:changed', { mode: 'set', outfitId: cid, outfit, name: outfit.name });
    return { ok: true, outfit, name: outfit.name };
  }

  function equipCustomCombo(parts = {}, opts = {}) {
    const w = ensureWardrobeState();
    w.customParts = {
      headId: PART_BY_ID.has(parts.headId) ? parts.headId : w.customParts.headId,
      topId: PART_BY_ID.has(parts.topId) ? parts.topId : w.customParts.topId,
      accId: PART_BY_ID.has(parts.accId) ? parts.accId : w.customParts.accId,
      dyeId: PART_BY_ID.has(parts.dyeId) ? parts.dyeId : w.customParts.dyeId,
    };
    w.customCombo = w.customParts;
    w.mode = 'custom';
    const customApp = resolveCustomAppearance(w.customParts);
    w.equippedName = customApp.name;
    saveStoredWardrobe(w);
    const ds = getDS();
    if (ds && typeof ds.setLiveLog === 'function' && !opts.silent) {
      ds.setLiveLog(`🎨 高定混搭已保存：【${customApp.desc}】实时穿在身上啦！`);
    }
    if (ds && typeof ds.unlockAchievement === 'function') {
      try { ds.unlockAchievement('ach_wardrobe_stylist'); } catch (_) {}
    }
    emitWardrobeEvents('wardrobe:changed', { mode: 'custom', customParts: w.customParts, outfit: customApp, name: customApp.name });
    return { ok: true, outfit: customApp, name: customApp.name };
  }

  function unlockOutfit(outfitId, opts = {}) {
    const w = ensureWardrobeState();
    const cid = normalizeOutfitId(outfitId);
    const outfit = getOutfitById(cid);
    recordEarnedOutfitId(cid);
    if (!w.unlockedOutfits.includes(cid)) {
      w.unlockedOutfits.push(cid);
    }
    const ds = getDS();
    if (ds && ds.raw && ds.raw.wardrobe && Array.isArray(ds.raw.wardrobe.unlockedOutfits) && !ds.raw.wardrobe.unlockedOutfits.includes(cid)) {
      ds.raw.wardrobe.unlockedOutfits.push(cid);
    }
    saveStoredWardrobe(w);
    emitWardrobeEvents('wardrobe:unlocked', { outfitId: cid, outfit, source: opts.source || 'unlock' });
    return { ok: true, outfit, unlockedCount: w.unlockedOutfits.length };
  }

  function craftOutfit(outfitId) {
    const cid = normalizeOutfitId(outfitId);
    const outfit = getOutfitById(cid);
    if (isUnlocked(cid)) {
      return equipOutfit(cid);
    }
    const ds = getDS();
    const st = ds ? ds.state : null;
    const cost = Math.max(0, Number(outfit.unlockCost || 35));
    const curPts = st ? Number(st.points || 0) : 999;
    if (st && curPts < cost) {
      const diff = Math.max(1, cost - curPts);
      return {
        ok: false,
        reason: 'insufficient_points',
        need: cost,
        have: curPts,
        diff,
        message: `🔒 解锁【${outfit.name}】还差 ${diff}✨ 星光！（穿今日主题款立领 +25✨，或点下方传送去传作品 +60✨）`,
      };
    }
    if (ds && typeof ds.addPoints === 'function') {
      ds.addPoints(-cost, 'wardrobe_tailor');
    } else if (st) {
      st.points = Math.max(0, curPts - cost);
    }
    unlockOutfit(cid, { source: 'tailor' });
    equipOutfit(cid, { silent: true });
    if (ds && typeof ds.setLiveLog === 'function') {
      ds.setLiveLog(`✂️ 裁制解锁并换上稀有新衣：${outfit.code}【${outfit.name}】（-${cost}✨）！`);
    }
    return { ok: true, tailored: true, cost, outfit, name: outfit.name };
  }

  function equipRandomOutfit(opts = {}) {
    ensureWardrobeState();
    const catKey = normalizeCategoryKey(opts.category);
    let pool = OUTFIT_CATALOG.filter(o => isUnlocked(o.id));
    if (catKey !== 'all' && catKey !== 'custom' && catKey !== 'unlocked') {
      const catPool = pool.filter(o => o.category === catKey);
      if (catPool.length > 0) pool = catPool;
    }
    const curId = getEquippedOutfit()?.id;
    const diffPool = pool.filter(o => o.id !== curId);
    const pick = (diffPool.length > 0 ? diffPool : pool)[Math.floor(Math.random() * (diffPool.length > 0 ? diffPool.length : pool.length))] || OUTFIT_CATALOG[0];
    return equipOutfit(pick.id);
  }

  function claimDailyThemeBonus() {
    const w = ensureWardrobeState();
    const theme = getDailyTheme();
    if (theme.claimed) {
      return {
        ok: false,
        reason: 'already_claimed',
        bonus: theme.bonus,
        message: `✨ 今天的【${theme.title}】+${theme.bonus}✨ 时尚津贴已经领过啦，明天换新主题再来领哟！`,
      };
    }
    if (!theme.matched) {
      return {
        ok: false,
        reason: 'not_matched',
        bonus: theme.bonus,
        theme,
        message: `💡 今天是【${theme.title}】！先换上一件【${theme.seriesName}】系列的衣服（已免费解锁超多款！），就能立领 +${theme.bonus}✨ 时尚津贴啦～`,
      };
    }
    w.dailyBonusClaimedDate = theme.dateKey;
    w.dailyTheme.claimed = true;
    const ds = getDS();
    if (ds && typeof ds.addPoints === 'function') {
      ds.addPoints(theme.bonus, 'wardrobe_ootd');
    } else if (ds && ds.state) {
      ds.state.points = Number(ds.state.points || 0) + theme.bonus;
    }
    saveStoredWardrobe(w);
    if (ds && typeof ds.setLiveLog === 'function') {
      ds.setLiveLog(`🌟 今日穿搭主题【${theme.title}】达成！领到 +${theme.bonus}✨ 时尚津贴！`);
    }
    emitWardrobeEvents('wardrobe:themeBonusClaimed', { bonus: theme.bonus, theme });
    return {
      ok: true,
      bonus: theme.bonus,
      theme,
      message: `🎉 满分穿搭！今日【${theme.title}】+${theme.bonus}✨ 时尚津贴已入账！`,
    };
  }

  function grantRandomLockedOutfit(source = 'blindbox') {
    const w = ensureWardrobeState();
    const locked = OUTFIT_CATALOG.filter(o => !w.unlockedOutfits.includes(o.id));
    if (locked.length === 0) return null;
    const pick = locked[Math.floor(Math.random() * locked.length)];
    unlockOutfit(pick.id, { source });
    const ds = getDS();
    if (ds && typeof ds.setLiveLog === 'function') {
      ds.setLiveLog(`🎁 惊喜掉落限定新衣：${pick.code}【${pick.name}】已收入你的随身衣橱！`);
    }
    return pick;
  }

  function grantGachaExclusiveOutfit(preferredId) {
    const w = ensureWardrobeState();
    const prefNorm = preferredId ? normalizeOutfitId(preferredId) : '';
    if (prefNorm) {
      recordEarnedOutfitId(prefNorm);
    }
    if (prefNorm && !w.unlockedOutfits.includes(prefNorm)) {
      const target = getOutfitById(prefNorm);
      if (target) {
        unlockOutfit(target.id, { source: 'starlight_gacha_sr' });
        const ds = getDS();
        if (ds && typeof ds.setLiveLog === 'function') {
          ds.setLiveLog(`👗 4★ 限定服装已入衣橱！${target.code}【${target.name}】随时可换穿！`);
        }
        return { outfit: target, isNew: true, isExclusive: true };
      }
    }
    const unownedExcl = GACHA_EXCLUSIVE_OUTFIT_IDS
      .filter(id => !w.unlockedOutfits.includes(id))
      .map(id => getOutfitById(id))
      .filter(Boolean);
    if (unownedExcl.length > 0) {
      const pick = unownedExcl[Math.floor(Math.random() * unownedExcl.length)];
      unlockOutfit(pick.id, { source: 'starlight_gacha_sr' });
      const ds = getDS();
      if (ds && typeof ds.setLiveLog === 'function') {
        ds.setLiveLog(`👗 4★ 限定服装已入衣橱！${pick.code}【${pick.name}】随时可换穿！`);
      }
      return { outfit: pick, isNew: true, isExclusive: true };
    }
    const fallback = grantRandomLockedOutfit('starlight_gacha_sr');
    if (fallback) {
      return { outfit: fallback, isNew: true, isExclusive: false };
    }
    return { outfit: prefNorm ? getOutfitById(prefNorm) : null, isNew: false, isExclusive: true };
  }

  // --------------------------------------------------------------------------
  // 5B. V5.0 FAVORITE PRESET SLOTS (3 SLOTS) & TRY COWORKER OUTFIT API
  // --------------------------------------------------------------------------
  const PRESET_SLOTS = Object.freeze([
    { key: 'work',  idx: 0, icon: '💼', label: '上班战袍', aliases: ['work', 'office', '0', 'slot_0', 'preset_1'] },
    { key: 'chill', idx: 1, icon: '🍵', label: '摸鱼神装', aliases: ['chill', 'relax', 'slacking', '1', 'slot_1', 'preset_2'] },
    { key: 'party', idx: 2, icon: '🎉', label: '串门礼服', aliases: ['party', 'visit', 'garden', '2', 'slot_2', 'preset_3'] },
  ]);

  const LOOKBOOK_QUOTES = Object.freeze([
    '衣服穿得够松弛，需求改八遍也伤不到我分毫✨',
    '准点六点半合上电脑，去滨海湾吹晚风喝冰拉茶🧋',
    '只要工位坐得稳，新衣一换就是整条街最靓的仔🌟',
    '点一下自己秒换一身好行头，再去隔壁组菜园礼貌串门🍊',
    '摸鱼不是偷懒，是给下一个神仙点子留足氧气🌿',
    '今日宜穿新衣领津贴，忌半夜十点临时拉长会☀️',
  ]);

  function normalizePresetSlotIdx(slotOrIdx) {
    if (typeof slotOrIdx === 'number' && slotOrIdx >= 0 && slotOrIdx < 3) return Math.floor(slotOrIdx);
    const raw = String(slotOrIdx ?? 'work').trim().toLowerCase();
    for (let i = 0; i < PRESET_SLOTS.length; i++) {
      if (PRESET_SLOTS[i].key === raw || PRESET_SLOTS[i].aliases.includes(raw)) return i;
    }
    return 0;
  }

  function getOutfitPresets() {
    const w = ensureWardrobeState();
    return PRESET_SLOTS.map((meta, idx) => {
      const saved = (Array.isArray(w.presets) ? w.presets[idx] : w.presets?.[meta.key]) || {};
      const isCustom = saved.mode === 'custom' && saved.customParts;
      const outfit = isCustom ? resolveCustomAppearance(saved.customParts) : getOutfitById(saved.outfitId || 'outfit_001');
      return {
        slot: idx,
        key: meta.key,
        idx,
        icon: meta.icon,
        label: saved.label || meta.label,
        mode: isCustom ? 'custom' : 'set',
        outfitId: isCustom ? 'custom_mix' : outfit.id,
        customParts: isCustom ? Object.assign({}, saved.customParts) : null,
        code: outfit.code,
        name: outfit.name,
      };
    });
  }

  function saveOutfitPreset(slotKey, customTarget = null) {
    const w = ensureWardrobeState();
    const idx = normalizePresetSlotIdx(slotKey);
    const meta = PRESET_SLOTS[idx];
    const curMode = customTarget ? (customTarget.isCustom ? 'custom' : 'set') : w.mode;
    let entry;
    if (curMode === 'custom') {
      const cp = Object.assign({}, customTarget?.customParts || w.customParts);
      const app = resolveCustomAppearance(cp);
      entry = { slot: idx, key: meta.key, label: meta.label, icon: meta.icon, mode: 'custom', outfitId: w.equippedOutfitId, customParts: cp, code: '🎨混搭', name: app.name };
    } else {
      const oid = normalizeOutfitId(customTarget?.id || w.equippedOutfitId);
      const o = getOutfitById(oid);
      entry = { slot: idx, key: meta.key, label: meta.label, icon: meta.icon, mode: 'set', outfitId: o.id, customParts: null, code: o.code, name: o.name };
    }
    w.presets[idx] = entry;
    saveStoredWardrobe(w);
    const ds = getDS();
    if (ds && typeof ds.setLiveLog === 'function') {
      ds.setLiveLog(`❤️ 已将【${entry.code} ${entry.name}】存入常用穿搭槽「${meta.icon} ${meta.label}」！`);
    }
    emitWardrobeEvents('wardrobe:presetSaved', { slot: idx, key: meta.key, preset: entry });
    return { ok: true, slot: idx, key: meta.key, preset: entry, message: `❤️ 已存入【${meta.icon} ${meta.label}】：${entry.code} ${entry.name}` };
  }

  function applyOutfitPreset(slotKey) {
    const w = ensureWardrobeState();
    const idx = normalizePresetSlotIdx(slotKey);
    const meta = PRESET_SLOTS[idx];
    const saved = w.presets[idx];
    if (!saved) return { ok: false, reason: 'empty_preset' };
    let res;
    if (saved.mode === 'custom' && saved.customParts) {
      res = equipCustomCombo(saved.customParts, { silent: true });
    } else {
      res = equipOutfit(saved.outfitId || 'outfit_001', { force: true, silent: true });
    }
    const ds = getDS();
    if (ds && typeof ds.setLiveLog === 'function') {
      ds.setLiveLog(`⚡ 秒换「${meta.icon} ${meta.label}」成功：已穿上【${res.outfit.name}】！`);
    }
    return { ok: true, slot: idx, key: meta.key, preset: saved, outfit: res.outfit, name: res.outfit.name, message: `⚡ 已一键换上「${meta.icon} ${meta.label}」：${res.outfit.code || ''} ${res.outfit.name}！` };
  }

  function tryCoworkerOutfit(cwIdOrObj, opts = {}) {
    const rawId = (cwIdOrObj && typeof cwIdOrObj === 'object')
      ? (cwIdOrObj.cwId || cwIdOrObj.id || 'cw_0')
      : (cwIdOrObj || 'cw_0');
    const co = getCoworkerOutfit(rawId);
    const res = equipOutfit(co.id, { force: true, silent: Boolean(opts.silent) });
    const ds = getDS();
    if (ds && typeof ds.setLiveLog === 'function' && !opts.silent) {
      ds.setLiveLog(`👗 同款试穿成功！你已换上好友身上的同款潮服 ${co.code}【${co.name}】！`);
    }
    if (ds && typeof ds.emit === 'function' && !opts.silent) {
      const px = ds.raw?.playerPos?.x ?? 0.5;
      const py = ds.raw?.playerPos?.y ?? 0.5;
      ds.emit('vfx:burst', { x: px, y: Math.max(0.16, py - 0.05), kind: 'celebrate', color: '#f472b6', text: `👗 已穿同款【${co.name}】!` });
    }
    return {
      ok: true,
      cwId: rawId,
      outfitId: co.id,
      code: co.code,
      name: co.name,
      outfit: res.outfit || co,
      message: `👗 太搭啦！已为你换上同款 ${co.code}【${co.name}】！`,
    };
  }

  // --------------------------------------------------------------------------
  // 5C. V6.0 COLLEAGUE OOTD RUNWAY SHOWCASE (8 CARDS + DAILY 3x PRAISE +5✨)
  // --------------------------------------------------------------------------
  const DAILY_PRAISE_MAX = 3;
  const PRAISE_BONUS = 5;

  const LOOKBOOK_FRAMES = Object.freeze([
    {
      id: 'frame_cream',
      key: 'cream',
      icon: '🥛',
      name: '奶油胡桃木',
      bgTop: '#fffdf7',
      bgBot: '#f5ead6',
      outerStroke: 'rgba(217, 169, 89, 0.58)',
      photoRim: '#d97706',
      stageTop: '#1e162b',
      stageMid: '#2b1d38',
      stageBot: '#191321',
      titleInk: '#3b2314',
      subInk: '#92400e',
      quoteBg: 'rgba(251, 191, 36, 0.18)',
      quoteBorder: 'rgba(217, 119, 6, 0.42)',
      quoteInk: '#5c3419',
      footInk: '#a16207',
    },
    {
      id: 'frame_sakura',
      key: 'sakura',
      icon: '🌸',
      name: '樱花粉霞',
      bgTop: '#fff5f8',
      bgBot: '#fce7f3',
      outerStroke: 'rgba(244, 114, 182, 0.65)',
      photoRim: '#ec4899',
      stageTop: '#33142a',
      stageMid: '#4c1d3d',
      stageBot: '#261020',
      titleInk: '#831843',
      subInk: '#be185d',
      quoteBg: 'rgba(244, 114, 182, 0.18)',
      quoteBorder: 'rgba(236, 72, 153, 0.45)',
      quoteInk: '#831843',
      footInk: '#db2777',
    },
    {
      id: 'frame_starry',
      key: 'starry',
      icon: '🌙',
      name: '星夜鎏金',
      bgTop: '#0f172a',
      bgBot: '#1e1b4b',
      outerStroke: 'rgba(251, 191, 36, 0.78)',
      photoRim: '#fbbf24',
      stageTop: '#080c1d',
      stageMid: '#181e42',
      stageBot: '#090d1f',
      titleInk: '#fef3c7',
      subInk: '#fde68a',
      quoteBg: 'rgba(251, 191, 36, 0.14)',
      quoteBorder: 'rgba(251, 191, 36, 0.48)',
      quoteInk: '#fffbeb',
      footInk: '#fbbf24',
    },
  ]);

  const RUNWAY_SHOWCASE = Object.freeze([
    { id: 'runway_coco', name: '垂耳兔可可', dept: '时尚穿搭主理人',   desk: '随身衣橱', species: 'bunny',  cwId: null,    outfitId: 'outfit_106', baseLikes: 58, quote: '把喜欢的颜色穿在身上，走路都自带八音盒伴奏🎵' },
    { id: 'runway_cw0',  name: '阿泽',       dept: '搜索架构组',       desk: 'D-01',  species: 'otter',    cwId: 'cw_0',  outfitId: 'outfit_002', baseLikes: 34, quote: '十八度冷气房续命冲锋衣，写完免开会卡准点下班！' },
    { id: 'runway_cw2',  name: '旺财',       dept: '新加坡智能体组',   desk: 'D-03',  species: 'shiba',    cwId: 'cw_2',  outfitId: 'outfit_037', baseLikes: 47, quote: '下班直奔东海岸吹海风，花衬衫配冰拉茶绝配🌴' },
    { id: 'runway_cw4',  name: '团子',       dept: '多模态大模型组',   desk: 'D-06',  species: 'cat',      cwId: 'cw_4',  outfitId: 'outfit_023', baseLikes: 42, quote: '飞天飘带转圈圈超丝滑，连跑实验心情都变仙气啦✨' },
    { id: 'runway_cw5',  name: '阿鲁表弟',   dept: '跨国云原生基建组', desk: 'D-10',  species: 'redpanda', cwId: 'cw_5',  outfitId: 'outfit_055', baseLikes: 39, quote: '挥一挥星月小法杖，慢查询耗时立减一半🪄' },
    { id: 'runway_cw7',  name: '圆圆',       dept: '狮城本地化合规组', desk: 'D-11',  species: 'otter',    cwId: 'cw_7',  outfitId: 'outfit_038', baseLikes: 36, quote: '加东彩色老街淘来的刺绣配色，温柔又有南洋烟火气🌺' },
    { id: 'runway_cw10', name: '阿噗',       dept: '商业化增长组',     desk: 'D-15',  species: 'capybara', cwId: 'cw_10', outfitId: 'outfit_073', baseLikes: 53, quote: '穿上大白鹅充气服去菜园串门，看门鹅都拿我当亲戚🦢' },
    { id: 'runway_cw13', name: '小凯',       dept: '搜索架构组',       desk: 'D-20',  species: 'shiba',    cwId: 'cw_13', outfitId: 'outfit_059', baseLikes: 31, quote: '稳如深空空间站，全年零故障准点回家吃晚饭🚀' },
  ]);

  const LOOKBOOK_SCENES = [
    Object.freeze({
      id: 'stage',
      key: 'stage',
      aliases: ['stage', 'scene_stage', 'wardrobe', 'studio', 'velvet'],
      icon: '✨',
      name: '丝绒星光聚光台',
      shortName: '丝绒聚光台',
      label: '✨ 丝绒星光聚光台',
      tagLabel: '✨ 随身星光衣橱',
      skyTop: '#241432',
      skyMid: '#371b47',
      skyBot: '#181124',
    }),
    Object.freeze({
      id: 'sanctuary',
      key: 'sanctuary',
      aliases: ['sanctuary', 'scene_sanctuary', 'tree', 'world_tree', 'ginkgo'],
      icon: '🌸',
      name: '水镜大树银杏花雨',
      shortName: '水镜花雨',
      label: '🌸 水镜大树银杏花雨',
      tagLabel: '🌳 水镜大树庭院',
      skyTop: '#0d2b38',
      skyMid: '#134e4a',
      skyBot: '#0f2934',
    }),
    Object.freeze({
      id: 'lighthouse',
      key: 'lighthouse',
      aliases: ['lighthouse', 'scene_lighthouse', 'cape', 'sunset', 'sea'],
      icon: '🌅',
      name: '海岬灯塔晚霞星海',
      shortName: '海岬晚霞',
      label: '🌅 海岬灯塔晚霞星海',
      tagLabel: '🌅 西门海岬灯塔',
      skyTop: '#1e1b4b',
      skyMid: '#9d174d',
      skyBot: '#172554',
    }),
    Object.freeze({
      id: 'bazaar',
      key: 'bazaar',
      aliases: ['bazaar', 'scene_bazaar', 'market', 'night_market', 'lantern'],
      icon: '🏮',
      name: '南洋夜市暖金灯火',
      shortName: '夜市灯火',
      label: '🏮 南洋夜市暖金灯火',
      tagLabel: '🏮 南洋星光夜市',
      skyTop: '#19132c',
      skyMid: '#3b1d36',
      skyBot: '#271722',
    }),
  ];
  LOOKBOOK_SCENES.forEach(sc => {
    Object.defineProperty(LOOKBOOK_SCENES, sc.id, { value: sc, enumerable: false });
  });
  Object.freeze(LOOKBOOK_SCENES);

  function resolveLookbookScene(sceneIdOrKey) {
    const w = ensureWardrobeState();
    const raw = String(sceneIdOrKey || w.lookbookSceneId || 'stage').trim().toLowerCase();
    for (let i = 0; i < LOOKBOOK_SCENES.length; i++) {
      const sc = LOOKBOOK_SCENES[i];
      if (sc.id === raw || sc.key === raw || sc.aliases.includes(raw) || raw.includes(sc.shortName)) {
        return sc;
      }
    }
    return LOOKBOOK_SCENES[0];
  }

  function setLookbookScene(sceneIdOrKey) {
    const w = ensureWardrobeState();
    const sc = resolveLookbookScene(sceneIdOrKey);
    const changed = w.lookbookSceneId !== sc.id;
    w.lookbookSceneId = sc.id;
    saveStoredWardrobe(w);
    if (changed) {
      emitWardrobeEvents('wardrobe:lookbookSceneChanged', { sceneId: sc.id, name: sc.name, scene: sc });
    }
    return sc;
  }

  function resolveLookbookFrame(frameIdOrKey) {
    const w = ensureWardrobeState();
    const raw = String(frameIdOrKey || w.lookbookFrameId || 'frame_cream').trim().toLowerCase();
    return LOOKBOOK_FRAMES.find(f => f.id === raw || f.key === raw) || LOOKBOOK_FRAMES[0];
  }

  function setLookbookFrame(frameIdOrKey) {
    const w = ensureWardrobeState();
    const f = resolveLookbookFrame(frameIdOrKey);
    w.lookbookFrameId = f.id;
    saveStoredWardrobe(w);
    return f;
  }

  function getRunwayShowcase() {
    const w = ensureWardrobeState();
    const ymd = getTodayKeyFast();
    const praisedIds = (w.runwayPraiseDate === ymd && Array.isArray(w.runwayPraisedIds)) ? w.runwayPraisedIds : [];
    const remaining = Math.max(0, DAILY_PRAISE_MAX - praisedIds.length);
    const items = RUNWAY_SHOWCASE.map(item => {
      const outfit = getOutfitById(item.outfitId);
      const praised = praisedIds.includes(item.id);
      return Object.assign({}, item, {
        outfit,
        code: outfit.code,
        outfitName: outfit.name,
        praised,
        likes: item.baseLikes + (praised ? 1 : 0),
      });
    });
    return {
      dateKey: ymd,
      maxDaily: DAILY_PRAISE_MAX,
      usedToday: praisedIds.length,
      remaining,
      bonusPerPraise: PRAISE_BONUS,
      items,
    };
  }

  function praiseRunwayEntry(entryId) {
    const w = ensureWardrobeState();
    const ymd = getTodayKeyFast();
    if (w.runwayPraiseDate !== ymd) {
      w.runwayPraiseDate = ymd;
      w.runwayPraisedIds = [];
    }
    const target = RUNWAY_SHOWCASE.find(r => r.id === entryId) || RUNWAY_SHOWCASE[0];
    if (w.runwayPraisedIds.includes(target.id)) {
      return {
        ok: false,
        reason: 'already_praised_entry',
        remaining: Math.max(0, DAILY_PRAISE_MAX - w.runwayPraisedIds.length),
        message: `👏 今天已经给【${target.name}】鼓过掌啦，去夸夸旁边小伙伴的穿搭吧～`,
      };
    }
    if (w.runwayPraisedIds.length >= DAILY_PRAISE_MAX) {
      return {
        ok: false,
        reason: 'daily_limit_reached',
        remaining: 0,
        message: `✨ 今日 ${DAILY_PRAISE_MAX} 次夸夸穿搭奖励（共 +${DAILY_PRAISE_MAX * PRAISE_BONUS}✨）已拿满啦，明天再来捧场哟！`,
      };
    }
    w.runwayPraisedIds.push(target.id);
    const ds = getDS();
    if (ds && typeof ds.addPoints === 'function') {
      ds.addPoints(PRAISE_BONUS, 'wardrobe_praise');
    } else if (ds && ds.state) {
      ds.state.points = Number(ds.state.points || 0) + PRAISE_BONUS;
    }
    saveStoredWardrobe(w);
    const remaining = Math.max(0, DAILY_PRAISE_MAX - w.runwayPraisedIds.length);
    if (ds && typeof ds.setLiveLog === 'function') {
      ds.setLiveLog(`👏 你夸赞了【${target.name}】的穿搭，收获暖心回礼 +${PRAISE_BONUS}✨（今日还剩 ${remaining} 次）！`);
    }
    emitWardrobeEvents('wardrobe:runwayPraised', { entryId: target.id, bonus: PRAISE_BONUS, remaining });
    return {
      ok: true,
      entryId: target.id,
      bonus: PRAISE_BONUS,
      usedToday: w.runwayPraisedIds.length,
      remaining,
      message: `👏 夸夸成功！【${target.name}】开心地转了个圈，送你 +${PRAISE_BONUS}✨（今日还剩 ${remaining}/${DAILY_PRAISE_MAX} 次）！`,
    };
  }

  // --------------------------------------------------------------------------
  // 5D. V8.0 NON-DUPLICATE LUCKY OUTFIT GACHA MACHINE & SERIES PROGRESS
  // --------------------------------------------------------------------------
  const GACHA_PAID_COST = 45;
  const GACHA_FULL_BONUS = 50;

  function getSeriesProgress() {
    ensureWardrobeState();
    return SERIES_META.map(s => {
      const catOutfits = OUTFIT_CATALOG.filter(o => o.category === s.id);
      const unlocked = catOutfits.filter(o => isUnlocked(o.id)).length;
      const total = catOutfits.length;
      return {
        id: s.id,
        idx: s.idx,
        icon: s.icon,
        name: s.name,
        shortName: s.shortName,
        unlocked,
        total,
        pct: total > 0 ? Math.round((unlocked / total) * 100) : 100,
        complete: unlocked >= total,
      };
    });
  }

  function getGachaStatus() {
    const w = ensureWardrobeState();
    const ymd = getTodayKeyFast();
    const ds = getDS();
    const dsFreeDate = ds?.raw?.wardrobe?.gachaFreeDate || '';
    const freeUsedToday = (w.gachaFreeDate === ymd) || (dsFreeDate === ymd);
    const lockedList = OUTFIT_CATALOG.filter(o => !isUnlocked(o.id));
    const unlockedCount = OUTFIT_CATALOG.length - lockedList.length;
    return {
      dateKey: ymd,
      freeAvailable: !freeUsedToday,
      freeUsedToday,
      paidCost: GACHA_PAID_COST,
      cost: freeUsedToday ? GACHA_PAID_COST : 0,
      remainingLocked: lockedList.length,
      unlockedCount,
      totalCount: OUTFIT_CATALOG.length,
      allCollected: lockedList.length === 0,
      rollCount: Number(w.gachaRollCount || 0),
    };
  }

  function hasFreeGachaToday() {
    return getGachaStatus().freeAvailable;
  }

  function rollWardrobeGacha(opts = {}) {
    const w = ensureWardrobeState();
    const ds = getDS();
    const st = ds ? (ds.raw || ds.state) : null;
    const status = getGachaStatus();
    const ymd = status.dateKey;
    const lockedPool = OUTFIT_CATALOG.filter(o => !isUnlocked(o.id));

    // When all 108/108 outfits are collected -> daily +50✨ grand-slam gift (1x/day dedup matching core_state!)
    if (lockedPool.length === 0) {
      const claimedFullToday = (w.gachaFullBonusDate === ymd) || (ds?.raw?.wardrobe?.gachaFullBonusDate === ymd);
      if (claimedFullToday) {
        return {
          ok: false,
          allCollected: true,
          reason: 'all_collected_claimed_today',
          unlockedCount: OUTFIT_CATALOG.length,
          totalCount: OUTFIT_CATALOG.length,
          remainingLocked: 0,
          message: '👑 108 套衣橱已 100% 集满！今天的 +50✨ 满图鉴时尚礼金已领过啦，明天再来领吧！',
        };
      }
      w.gachaFreeDate = ymd;
      w.gachaFullBonusDate = ymd;
      if (ds && ds.raw && ds.raw.wardrobe) {
        ds.raw.wardrobe.gachaFreeDate = ymd;
        ds.raw.wardrobe.gachaFullBonusDate = ymd;
      }
      w.gachaRollCount = Number(w.gachaRollCount || 0) + 1;
      if (ds && typeof ds.addPoints === 'function') {
        ds.addPoints(GACHA_FULL_BONUS, 'wardrobe_gacha_full_bonus');
      } else if (st) {
        st.points = Number(st.points || 0) + GACHA_FULL_BONUS;
      }
      saveStoredWardrobe(w);
      const eq = getEquippedOutfit();
      const fullRes = {
        ok: true,
        allCollected: true,
        isFree: true,
        cost: 0,
        bonusPoints: GACHA_FULL_BONUS,
        outfit: eq,
        outfitId: eq.id,
        code: eq.code,
        name: eq.name,
        unlockedCount: OUTFIT_CATALOG.length,
        totalCount: OUTFIT_CATALOG.length,
        remainingLocked: 0,
        message: `👑 你已集齐全部 108/108 套潮服！本次扭蛋自动化作 +${GACHA_FULL_BONUS}✨ 满贯时尚礼金送给你！`,
      };
      if (ds && typeof ds.setLiveLog === 'function') {
        ds.setLiveLog(fullRes.message);
      }
      emitWardrobeEvents('wardrobe:gachaUnlocked', fullRes);
      if (opts.openModal && !opts.silent && typeof document !== 'undefined') {
        openGachaModal(fullRes, opts.onAfterRoll);
      }
      return fullRes;
    }

    const useFree = opts.forceFree === true || (status.freeAvailable && !opts.forcePaid);
    const cost = useFree ? 0 : GACHA_PAID_COST;

    if (!useFree) {
      const curPts = st ? Number(st.points || 0) : 999;
      if (st && curPts < GACHA_PAID_COST) {
        return {
          ok: false,
          reason: 'insufficient_points',
          need: GACHA_PAID_COST,
          needPoints: GACHA_PAID_COST,
          have: Math.floor(curPts),
          isFree: false,
          message: `✨ 小院积分还差 ${GACHA_PAID_COST - Math.floor(curPts)}✨（再抽一次扭蛋需 ${GACHA_PAID_COST}✨，明天还会刷新 1 次免费首抽哟）！`,
        };
      }
      if (ds && typeof ds.addPoints === 'function') {
        ds.addPoints(-GACHA_PAID_COST, 'wardrobe_gacha_cost');
      } else if (st) {
        st.points = Math.max(0, curPts - GACHA_PAID_COST);
      }
    } else {
      w.gachaFreeDate = ymd;
      if (ds && ds.raw && ds.raw.wardrobe) {
        ds.raw.wardrobe.gachaFreeDate = ymd;
      }
    }

    w.gachaRollCount = Number(w.gachaRollCount || 0) + 1;

    const picked = lockedPool[Math.floor(Math.random() * lockedPool.length)];
    unlockOutfit(picked.id, { source: 'gacha' });
    if (opts.autoEquip !== false) {
      equipOutfit(picked.id, { silent: true });
    }
    saveStoredWardrobe(w);

    const remainingAfter = lockedPool.length - 1;
    const unlockedAfter = OUTFIT_CATALOG.length - remainingAfter;
    const res = {
      ok: true,
      allCollected: false,
      isFree: useFree,
      cost,
      bonusPoints: 0,
      outfit: picked,
      outfitId: picked.id,
      code: picked.code,
      name: picked.name,
      unlockedCount: unlockedAfter,
      totalCount: OUTFIT_CATALOG.length,
      remainingLocked: remainingAfter,
      message: `🎰 ${useFree ? '今日免费首抽' : `消耗 ${cost}✨`}扭蛋开出全新潮服：${picked.code}【${picked.name}】（已收集 ${unlockedAfter}/108 套）！`,
    };
    if (ds && typeof ds.setLiveLog === 'function') {
      ds.setLiveLog(res.message);
    }
    emitWardrobeEvents('wardrobe:gachaUnlocked', res);
    if (opts.openModal && !opts.silent && typeof document !== 'undefined') {
      openGachaModal(res, opts.onAfterRoll);
    }
    return res;
  }

  // --------------------------------------------------------------------------
  // 5C. v10.0 6-MOOD COLOR FILTER & TODAY'S LUCKY COLOR COMPASS (#239!)
  // --------------------------------------------------------------------------
  function normalizeMoodColorKey(rawKey) {
    if (!rawKey || rawKey === 'all') return 'all';
    const hit = MOOD_COLOR_BY_KEY[String(rawKey).trim()];
    return hit ? hit.id : 'all';
  }

  function resolveTodayLuckyColorDef(dateKey) {
    const key = String(dateKey || getTodayKey());
    let hash = 7;
    for (let i = 0; i < key.length; i++) {
      hash = (hash * 37 + key.charCodeAt(i)) >>> 0;
    }
    return MOOD_COLORS[hash % MOOD_COLORS.length];
  }

  function getMoodColorCounts() {
    const w = ensureWardrobeState();
    const unlockedSet = new Set(w.unlockedOutfits);
    return MOOD_COLORS.map(mc => {
      const items = OUTFIT_CATALOG.filter(o => o.colorKey === mc.id);
      const unlocked = items.filter(o => unlockedSet.has(o.id)).length;
      return Object.assign({}, mc, {
        total: items.length,
        unlocked,
      });
    });
  }

  function getTodayLuckyColor(dateOverride) {
    const w = ensureWardrobeState();
    const ymd = String(dateOverride || getTodayKey());
    const mc = resolveTodayLuckyColorDef(ymd);
    const unlockedSet = new Set(w.unlockedOutfits);
    const allInColor = OUTFIT_CATALOG.filter(o => o.colorKey === mc.id);
    const unlockedInColor = allInColor.filter(o => unlockedSet.has(o.id));
    const eq = getEquippedOutfit();
    const eqMood = eq && eq.colorKey
      ? eq.colorKey
      : (eq && eq.colors ? classifyMoodColor(eq.colors.primary, eq.colors.secondary, eq.colors.accent).id : '');
    const matched = eqMood === mc.id;
    const bonusClaimed = w.luckyColorDate === ymd;
    return {
      dateKey: ymd,
      id: mc.id,
      key: mc.id,
      name: mc.name,
      title: mc.name,
      label: mc.name,
      icon: mc.icon,
      emoji: mc.icon,
      hex: mc.hex,
      color: mc.hex,
      softBg: mc.softBg,
      tip: mc.tip,
      matched,
      bonus: LUCKY_COLOR_BONUS,
      bonusClaimed,
      canClaimBonus: !bonusClaimed,
      unlockedCount: unlockedInColor.length,
      totalCount: allInColor.length,
    };
  }

  function equipRandomLuckyColorOutfit(opts = {}) {
    const w = ensureWardrobeState();
    const ymd = getTodayKey();
    const targetColorId = opts && opts.colorKey ? normalizeMoodColorKey(opts.colorKey) : '';
    const lc = (targetColorId && targetColorId !== 'all')
      ? Object.assign({}, MOOD_COLOR_BY_KEY[targetColorId], { dateKey: ymd })
      : getTodayLuckyColor(ymd);
    const unlockedSet = new Set(w.unlockedOutfits);
    let pool = OUTFIT_CATALOG.filter(o => o.colorKey === lc.id && unlockedSet.has(o.id));
    if (pool.length === 0) {
      pool = OUTFIT_CATALOG.filter(o => unlockedSet.has(o.id));
    }
    const nonCurrent = pool.filter(o => o.id !== w.equippedOutfitId);
    const candidates = nonCurrent.length > 0 ? nonCurrent : pool;
    const picked = candidates[Math.floor(Math.random() * candidates.length)] || OUTFIT_CATALOG[0];

    equipOutfit(picked.id, { silent: true });

    const ds = getDS();
    const firstToday = w.luckyColorDate !== ymd;
    let bonusPoints = 0;
    if (firstToday) {
      w.luckyColorDate = ymd;
      if (ds && ds.raw && ds.raw.wardrobe) {
        ds.raw.wardrobe.luckyColorDate = ymd;
      }
      bonusPoints = LUCKY_COLOR_BONUS;
      if (ds && typeof ds.addPoints === 'function') {
        ds.addPoints(bonusPoints, 'wardrobe_lucky_color');
      } else if (ds && ds.state) {
        ds.state.points = Number(ds.state.points || 0) + bonusPoints;
      }
      saveStoredWardrobe(w);
    }

    const msg = firstToday
      ? `🎨 今日幸运色【${lc.icon} ${lc.name}】好彩头！已随机换上 ${picked.code}【${picked.name}】，首穿幸运色获赠 +${bonusPoints}✨ 彩虹好运金！`
      : `🎨 已为你切换另一套【${lc.icon} ${lc.name}】色系潮搭：${picked.code}【${picked.name}】！`;

    if (ds && typeof ds.setLiveLog === 'function' && !opts.silent) {
      ds.setLiveLog(msg);
    }

    const payload = {
      ok: true,
      dateKey: ymd,
      colorId: lc.id,
      colorKey: lc.id,
      colorName: lc.name,
      icon: lc.icon,
      hex: lc.hex,
      color: lc.hex,
      outfit: picked,
      outfitId: picked.id,
      code: picked.code,
      name: picked.name,
      firstToday,
      bonusPoints,
      message: msg,
    };
    emitWardrobeEvents('wardrobe:luckyColorEquipped', payload);
    return payload;
  }

  // --------------------------------------------------------------------------
  // 5D. v11.0 COCO'S DAILY STYLING COMMISSION CHALLENGE (+30✨ · #257!)
  // --------------------------------------------------------------------------
  const COCO_COMMISSIONS = Object.freeze([
    {
      id: 'comm_kopi_breeze',
      title: '南洋茶室微风特辑',
      targetSeriesId: 'nanyang',
      targetSeriesName: '新加坡与南洋度假',
      targetColorKey: 'sunny_gold',
      targetColorName: '暖阳金',
      recommendedOutfitId: 'outfit_037',
      prompt: '可可想拍一期「茶室冰拉茶午休」封面：穿【新加坡与南洋度假】系列或【暖阳金】色系潮服来交作业吧！',
      cocoPraise: '哇！这身满满的狮城阳光度假味儿，看着就想喝杯冰镇拉茶，+30✨ 委托谢礼收好啦！',
    },
    {
      id: 'comm_sky_focus',
      title: '晴空清爽专注搭',
      targetSeriesId: 'casual',
      targetSeriesName: '大厂日常与潮牌',
      targetColorKey: 'sky_blue',
      targetColorName: '晴空蓝',
      recommendedOutfitId: 'outfit_001',
      prompt: '今天天气超透亮！可可征集【大厂日常与潮牌】系列或【晴空蓝】色系的清爽穿搭～',
      cocoPraise: '干净利落又自带少年感！垂耳兔可可连按三张快门，送上 +30✨ 穿搭委托谢礼！',
    },
    {
      id: 'comm_hanfu_tea',
      title: '东方雅韵下午茶',
      targetSeriesId: 'hanfu',
      targetSeriesName: '国风锦绣与古韵',
      targetColorKey: 'forest_green',
      targetColorName: '森系绿',
      recommendedOutfitId: 'outfit_019',
      prompt: '东门小院桂花开啦！换上【国风锦绣与古韵】系列或【森系绿】色系衣服给可可瞧瞧吧！',
      cocoPraise: '衣袂飘飘太养眼啦，跟小院花树简直绝配！+30✨ 委托奖励双手奉上～',
    },
    {
      id: 'comm_peach_social',
      title: '蜜桃温柔串门装',
      targetSeriesId: 'casual',
      targetSeriesName: '大厂日常与潮牌',
      targetColorKey: 'peach_pink',
      targetColorName: '蜜桃粉',
      recommendedOutfitId: 'outfit_005',
      prompt: '去隔壁菜园串门送果篮，最适合温柔亲切的【蜜桃粉】色系或【大厂日常与潮牌】系列啦！',
      cocoPraise: '温柔感拉满，谁见了都想跟你碰杯聊两句！+30✨ 委托谢礼已入账！',
    },
    {
      id: 'comm_starry_dream',
      title: '星夜奇想灵感秀',
      targetSeriesId: 'fantasy',
      targetSeriesName: '奇幻星辰与赛博机甲',
      targetColorKey: 'starry_violet',
      targetColorName: '星夜紫',
      recommendedOutfitId: 'outfit_055',
      prompt: '傍晚想去西门海岬看星星！穿上【奇幻星辰与赛博机甲】系列或【星夜紫】色系造型来打卡吧！',
      cocoPraise: '浪漫星光都落你肩膀上啦！可可超满意，+30✨ 委托谢礼请查收！',
    },
    {
      id: 'comm_cute_mascot',
      title: '云朵软萌开心果',
      targetSeriesId: 'quirky',
      targetSeriesName: '搞怪摸鱼与萌宠玩偶',
      targetColorKey: 'cream_white',
      targetColorName: '奶油白',
      recommendedOutfitId: 'outfit_017',
      prompt: '周五气氛组集合！换上【奶油白】色系或【搞怪摸鱼与萌宠玩偶】系列的软萌穿搭逗大家开心吧！',
      cocoPraise: '软乎乎像云朵一样太可爱啦，连小绿都摇着尾巴围过来看！+30✨ 委托谢礼稳稳到手！',
    },
    {
      id: 'comm_forest_walk',
      title: '绿荫吸氧散步装',
      targetSeriesId: 'nanyang',
      targetSeriesName: '新加坡与南洋度假',
      targetColorKey: 'forest_green',
      targetColorName: '森系绿',
      recommendedOutfitId: 'outfit_039',
      prompt: '午饭后去世界树下吹吹风～穿上【森系绿】色系或【新加坡与南洋度假】系列来找可可交作业吧！',
      cocoPraise: '像刚从植物园吹完微风回来一样清爽治愈！+30✨ 穿搭委托谢礼送上！',
    },
  ]);

  function resolveTodayCommissionDef(dateKey) {
    const key = String(dateKey || getTodayKey());
    let hash = 19;
    for (let i = 0; i < key.length; i++) {
      hash = (hash * 41 + key.charCodeAt(i)) >>> 0;
    }
    return COCO_COMMISSIONS[hash % COCO_COMMISSIONS.length];
  }

  function isMatchingDailyCommission(outfitOrState, dateOverride) {
    const ymd = String(dateOverride || getTodayKey());
    const cDef = resolveTodayCommissionDef(ymd);
    const eq = (outfitOrState && (outfitOrState.category || outfitOrState.colors))
      ? outfitOrState
      : getEquippedOutfit();
    if (!eq) return false;
    if (eq.category === cDef.targetSeriesId || eq.seriesId === cDef.targetSeriesId) {
      return true;
    }
    const eqColor = eq.colorKey
      ? eq.colorKey
      : (eq.colors ? classifyMoodColor(eq.colors.primary, eq.colors.secondary, eq.colors.accent).id : '');
    return eqColor === cDef.targetColorKey;
  }

  function getDailyCommission(dateOverride) {
    const w = ensureWardrobeState();
    const ds = getDS();
    const ymd = String(dateOverride || getTodayKey());
    const cDef = resolveTodayCommissionDef(ymd);
    const eq = getEquippedOutfit();
    const matched = isMatchingDailyCommission(eq, ymd);
    const coreCommDate = (ds && ds.raw && ds.raw.wardrobe && ds.raw.wardrobe.commissionDate) || '';
    const claimed = w.commissionDate === ymd || coreCommDate === ymd;
    const mcMeta = MOOD_COLOR_BY_KEY[cDef.targetColorKey] || MOOD_COLORS[0];
    const recOutfit = getOutfitById(cDef.recommendedOutfitId);
    return {
      dateKey: ymd,
      id: cDef.id,
      title: cDef.title,
      name: cDef.title,
      label: cDef.title,
      prompt: cDef.prompt,
      desc: cDef.prompt,
      requirementText: `穿【${cDef.targetSeriesName}】系列 或【${cDef.targetColorName}】色系`,
      targetSeriesId: cDef.targetSeriesId,
      targetSeriesName: cDef.targetSeriesName,
      targetColorKey: cDef.targetColorKey,
      targetColorName: cDef.targetColorName,
      targetColorHex: mcMeta.hex,
      targetColorIcon: mcMeta.icon,
      recommendedOutfitId: recOutfit.id,
      recommendedCode: recOutfit.code,
      recommendedName: recOutfit.name,
      cocoPraise: cDef.cocoPraise,
      bonus: DAILY_COMMISSION_BONUS,
      matched,
      claimed,
      alreadyClaimed: claimed,
      canSubmit: matched && !claimed,
      canClaim: matched && !claimed,
      equippedOutfitId: eq ? eq.id : 'outfit_001',
      equippedCode: eq ? (eq.code || '#MIX') : '#001',
      equippedName: eq ? eq.name : '',
    };
  }

  function submitDailyCommission(opts = {}) {
    const w = ensureWardrobeState();
    const ds = getDS();
    const ymd = getTodayKey();
    let comm = getDailyCommission(ymd);

    if (comm.claimed) {
      return {
        ok: false,
        alreadyClaimed: true,
        reason: 'already_claimed',
        bonus: 0,
        bonusPoints: 0,
        commission: comm,
        message: `🎀 今日可可委托【${comm.title}】+${comm.bonus}✨ 谢礼已经领过啦，明天可可会准备新题目哟！`,
      };
    }

    if (!comm.matched && (opts.autoEquip || opts.equipRecommended)) {
      equipOutfit(comm.recommendedOutfitId, { force: true, silent: true });
      comm = getDailyCommission(ymd);
    }

    if (!comm.matched) {
      return {
        ok: false,
        matched: false,
        reason: 'not_matched',
        bonus: 0,
        bonusPoints: 0,
        commission: comm,
        recommendedOutfitId: comm.recommendedOutfitId,
        message: `💡 还没对上今天可可的委托【${comm.title}】哦！先换上一件【${comm.targetSeriesName}】系列或【${comm.targetColorName}】色系的衣服（如 ${comm.recommendedCode} ${comm.recommendedName}），就能交作业领 +${comm.bonus}✨ 啦～`,
      };
    }

    const eq = getEquippedOutfit();
    const ptsBefore = (ds && ds.state) ? Number(ds.state.points || 0) : 0;
    if (ds && typeof ds.claimDailyWardrobeCommissionBonus === 'function') {
      const coreRes = ds.claimDailyWardrobeCommissionBonus({
        silent: true,
        skipClearedEvent: true,
        commissionId: comm.id,
        title: comm.title,
        outfitId: eq.id,
        outfitName: eq.name,
      });
      if (coreRes && (coreRes.ok === false || coreRes.alreadyClaimed)) {
        w.commissionDate = ymd;
        saveStoredWardrobe(w);
        return {
          ok: false,
          alreadyClaimed: true,
          reason: 'already_claimed',
          bonus: 0,
          bonusPoints: 0,
          commission: getDailyCommission(ymd),
          message: `🎀 今日可可委托【${comm.title}】+${comm.bonus}✨ 谢礼已经领过啦！`,
        };
      }
      const ptsAfterCore = (ds && ds.state) ? Number(ds.state.points || 0) : ptsBefore;
      if (ptsAfterCore <= ptsBefore) {
        if (typeof ds.addPoints === 'function') {
          ds.addPoints(DAILY_COMMISSION_BONUS, 'wardrobe_commission');
        } else if (ds.state) {
          ds.state.points = ptsBefore + DAILY_COMMISSION_BONUS;
        }
      }
    } else if (ds && typeof ds.addPoints === 'function') {
      ds.addPoints(DAILY_COMMISSION_BONUS, 'wardrobe_commission');
    } else if (ds && ds.state) {
      ds.state.points = ptsBefore + DAILY_COMMISSION_BONUS;
    }

    w.commissionDate = ymd;
    if (ds && ds.raw && ds.raw.wardrobe) {
      ds.raw.wardrobe.commissionDate = ymd;
    }
    saveStoredWardrobe(w);

    const updatedComm = getDailyCommission(ymd);
    const msg = `🎀 可可穿搭委托【${comm.title}】满分通关！${comm.cocoPraise}`;
    if (ds && typeof ds.setLiveLog === 'function' && !opts.silent) {
      ds.setLiveLog(msg);
    }

    const payload = {
      ok: true,
      alreadyClaimed: false,
      dateKey: ymd,
      commissionId: comm.id,
      title: comm.title,
      commission: updatedComm,
      outfit: eq,
      outfitId: eq.id,
      code: eq.code || '#MIX',
      name: eq.name,
      bonus: DAILY_COMMISSION_BONUS,
      bonusPoints: DAILY_COMMISSION_BONUS,
      message: msg,
    };
    emitWardrobeEvents('wardrobe:commissionCleared', payload);
    return payload;
  }

  // --------------------------------------------------------------------------
  // 5E. v12.0 OASIS-LOOK SHARE CODE EXPORT & STRICT WHITELIST IMPORT (#274!)
  // --------------------------------------------------------------------------
  const HEAD_ID_SET = new Set(HEADWEAR_CATALOG.map(x => x.id));
  const TOP_ID_SET = new Set(TOP_CATALOG.map(x => x.id));
  const ACC_ID_SET = new Set(ACCESSORY_CATALOG.map(x => x.id));
  const DYE_ID_SET = new Set(DYE_PALETTE.map(x => x.id));

  const HEAD_IDX_MAP = new Map(HEADWEAR_CATALOG.map((x, i) => [x.id, i + 1]));
  const TOP_IDX_MAP = new Map(TOP_CATALOG.map((x, i) => [x.id, i + 1]));
  const ACC_IDX_MAP = new Map(ACCESSORY_CATALOG.map((x, i) => [x.id, i + 1]));
  const DYE_IDX_MAP = new Map(DYE_PALETTE.map((x, i) => [x.id, i + 1]));

  function pad2(n) {
    return String(Math.max(1, Math.floor(Number(n) || 1))).padStart(2, '0');
  }

  function getLookCodeStatus() {
    const w = ensureWardrobeState();
    const ds = getDS();
    const ymd = getTodayKey();
    const coreClaimed = Boolean(
      (ds && ds.raw && ds.raw.dailyLookCodeDate === ymd) ||
      (ds && ds.raw && ds.raw.wardrobe && ds.raw.wardrobe.lookCodeDate === ymd)
    );
    const claimed = w.lookCodeDate === ymd || coreClaimed;
    return {
      dateKey: ymd,
      bonus: LOOK_CODE_BONUS,
      claimed,
      canClaim: !claimed,
    };
  }

  function claimLookCodeRewardInternal(actionKind, codeStr) {
    const w = ensureWardrobeState();
    const ds = getDS();
    const status = getLookCodeStatus();
    const ymd = status.dateKey;
    if (status.claimed) {
      return { firstToday: false, bonusPoints: 0, dateKey: ymd };
    }
    const ptsBefore = (ds && ds.state) ? Number(ds.state.points || 0) : 0;
    if (ds && typeof ds.claimDailyLookCodeBonus === 'function') {
      const coreRes = ds.claimDailyLookCodeBonus({ silent: true, skipAppliedEvent: true, action: actionKind, code: codeStr });
      if (coreRes && (coreRes.ok === false || coreRes.alreadyClaimed)) {
        w.lookCodeDate = ymd;
        saveStoredWardrobe(w);
        return { firstToday: false, bonusPoints: 0, dateKey: ymd };
      }
      const ptsAfter = (ds && ds.state) ? Number(ds.state.points || 0) : ptsBefore;
      if (ptsAfter <= ptsBefore) {
        if (typeof ds.addPoints === 'function') {
          ds.addPoints(LOOK_CODE_BONUS, 'wardrobe_look_code');
        } else if (ds.state) {
          ds.state.points = ptsBefore + LOOK_CODE_BONUS;
        }
      }
    } else if (ds && typeof ds.addPoints === 'function') {
      ds.addPoints(LOOK_CODE_BONUS, 'wardrobe_look_code');
    } else if (ds && ds.state) {
      ds.state.points = ptsBefore + LOOK_CODE_BONUS;
    }
    w.lookCodeDate = ymd;
    if (ds && ds.raw) {
      ds.raw.dailyLookCodeDate = ymd;
      if (ds.raw.wardrobe) ds.raw.wardrobe.lookCodeDate = ymd;
    }
    saveStoredWardrobe(w);
    return { firstToday: true, bonusPoints: LOOK_CODE_BONUS, dateKey: ymd };
  }

  function buildCurrentLookCode(opts = {}) {
    const w = ensureWardrobeState();
    const useCustom = opts.mode === 'custom' || Boolean(opts.customParts) || (!opts.outfitId && w.mode === 'custom');
    if (useCustom) {
      const cp = opts.customParts || w.customParts || {};
      const hIdx = HEAD_IDX_MAP.get(cp.headId) || 1;
      const tIdx = TOP_IDX_MAP.get(cp.topId) || 1;
      const aIdx = ACC_IDX_MAP.get(cp.accId) || 1;
      const dIdx = DYE_IDX_MAP.get(cp.dyeId) || 1;
      const customApp = resolveCustomAppearance(cp);
      return {
        mode: 'custom',
        code: `OASIS-LOOK-C-${pad2(hIdx)}-${pad2(tIdx)}-${pad2(aIdx)}-${pad2(dIdx)}`,
        name: customApp.desc || customApp.name,
      };
    }
    const eq = opts.outfitId ? getOutfitById(opts.outfitId) : getEquippedOutfit();
    const num = Math.max(1, Math.min(108, Number(eq && eq.num) || 1));
    const oMeta = OUTFIT_CATALOG[num - 1];
    return {
      mode: 'set',
      code: `OASIS-LOOK-S${pad3(num)}`,
      name: oMeta.name,
      outfit: oMeta,
    };
  }

  function exportLookCode(opts = {}) {
    const built = buildCurrentLookCode(opts);
    const skipClaim = Boolean(opts && (opts.previewOnly || opts.noClaim || opts.silentReward));
    const reward = skipClaim
      ? { firstToday: false, bonusPoints: 0, dateKey: getTodayKey() }
      : claimLookCodeRewardInternal('export', built.code);
    const shareText = `👗 我的绿洲潮搭口令：${built.code}（${built.name}）`;
    if (!skipClaim) {
      safeCopyText(shareText);
    }
    const msg = reward.firstToday
      ? `🔗 已复制潮搭口令【${built.code}】！每日首用潮搭口令奖励 +${reward.bonusPoints}✨ 积分！`
      : `🔗 已复制潮搭口令【${built.code}】（${built.name}），快发给同事一键穿同款吧！`;
    const ds = getDS();
    if (!skipClaim) {
      if (ds && typeof ds.setLiveLog === 'function' && !(opts && opts.silent)) {
        ds.setLiveLog(msg);
      }
      emitWardrobeEvents('wardrobe:lookCodeClaimed', {
        mode: built.mode,
        code: built.code,
        name: built.name,
        bonusPoints: reward.bonusPoints,
        firstToday: reward.firstToday,
      });
    }
    if (opts && opts.asObject) {
      return {
        ok: true,
        mode: built.mode,
        code: built.code,
        shareText,
        name: built.name,
        bonus: reward.bonusPoints,
        bonusPoints: reward.bonusPoints,
        firstToday: reward.firstToday,
        alreadyClaimed: !reward.firstToday,
        message: msg,
      };
    }
    return built.code;
  }

  function copyLookCode(opts = {}) {
    return exportLookCode(Object.assign({}, opts, { asObject: true }));
  }

  function importLookCode(codeStr, opts = {}) {
    const rawInput = (codeStr && typeof codeStr === 'object')
      ? String(codeStr.code || codeStr.lookCode || '')
      : String(codeStr ?? '');
    const trimmed = rawInput.trim().slice(0, 240);
    if (!trimmed || /[<>]|__proto__|constructor|prototype/i.test(trimmed)) {
      return {
        ok: false,
        valid: false,
        reason: 'invalid_code',
        bonus: 0,
        bonusPoints: 0,
        message: '💡 未识别到有效的绿洲潮搭口令（示例：OASIS-LOOK-S037 或 OASIS-LOOK-C-01-01-01-01）～',
      };
    }

    const customIdxMatch = trimmed.match(/OASIS-LOOK-C-(\d{1,2})-(\d{1,2})-(\d{1,2})-(\d{1,2})(?![0-9A-Za-z_-])/i);
    const customSlugMatch = !customIdxMatch
      ? trimmed.match(/OASIS-LOOK-M-([a-z0-9_]{3,32})-([a-z0-9_]{3,32})-([a-z0-9_]{3,32})-([a-z0-9_]{3,32})(?![0-9A-Za-z_-])/i)
      : null;
    const setMatch = (!customIdxMatch && !customSlugMatch)
      ? trimmed.match(/OASIS-LOOK-(?:S|OUTFIT[_-]?)?(\d{1,3})(?![0-9A-Za-z_-])/i)
      : null;

    const ds = getDS();

    if (customIdxMatch || customSlugMatch) {
      let parts = null;
      let canonicalCode = '';
      if (customIdxMatch) {
        const hIdx = Number(customIdxMatch[1]);
        const tIdx = Number(customIdxMatch[2]);
        const aIdx = Number(customIdxMatch[3]);
        const dIdx = Number(customIdxMatch[4]);
        if (
          hIdx < 1 || hIdx > HEADWEAR_CATALOG.length ||
          tIdx < 1 || tIdx > TOP_CATALOG.length ||
          aIdx < 1 || aIdx > ACCESSORY_CATALOG.length ||
          dIdx < 1 || dIdx > DYE_PALETTE.length
        ) {
          return {
            ok: false,
            valid: false,
            reason: 'out_of_range',
            bonus: 0,
            bonusPoints: 0,
            message: '💡 这串混搭口令里的部件编号超出了随身衣橱图鉴范围哟～',
          };
        }
        parts = {
          headId: HEADWEAR_CATALOG[hIdx - 1].id,
          topId: TOP_CATALOG[tIdx - 1].id,
          accId: ACCESSORY_CATALOG[aIdx - 1].id,
          dyeId: DYE_PALETTE[dIdx - 1].id,
        };
        canonicalCode = `OASIS-LOOK-C-${pad2(hIdx)}-${pad2(tIdx)}-${pad2(aIdx)}-${pad2(dIdx)}`;
      } else {
        const hId = customSlugMatch[1].toLowerCase();
        const tId = customSlugMatch[2].toLowerCase();
        const aId = customSlugMatch[3].toLowerCase();
        const dId = customSlugMatch[4].toLowerCase();
        if (!HEAD_ID_SET.has(hId) || !TOP_ID_SET.has(tId) || !ACC_ID_SET.has(aId) || !DYE_ID_SET.has(dId)) {
          return {
            ok: false,
            valid: false,
            reason: 'unknown_part',
            bonus: 0,
            bonusPoints: 0,
            message: '💡 口令中包含未知的混搭部件，请核对后再试穿吧～',
          };
        }
        parts = { headId: hId, topId: tId, accId: aId, dyeId: dId };
        canonicalCode = buildCurrentLookCode({ mode: 'custom', customParts: parts }).code;
      }

      const eqRes = equipCustomCombo(parts, { silent: true });
      const reward = claimLookCodeRewardInternal('import', canonicalCode);
      const msg = reward.firstToday
        ? `🌟 同款混搭口令已秒换上身：【${eqRes.outfit.desc}】（每日首用潮搭口令 +${reward.bonusPoints}✨）！`
        : `🌟 同款混搭口令已秒换上身：【${eqRes.outfit.desc}】！`;
      if (ds && typeof ds.setLiveLog === 'function' && !(opts && opts.silent)) {
        ds.setLiveLog(msg);
      }
      const payload = {
        ok: true,
        valid: true,
        mode: 'custom',
        lockedFallback: false,
        code: canonicalCode,
        customParts: Object.assign({}, parts),
        outfit: eqRes.outfit,
        name: eqRes.name,
        bonus: reward.bonusPoints,
        bonusPoints: reward.bonusPoints,
        firstToday: reward.firstToday,
        alreadyClaimed: !reward.firstToday,
        message: msg,
      };
      emitWardrobeEvents('wardrobe:lookCodeApplied', payload);
      return payload;
    }

    if (setMatch) {
      const num = Number(setMatch[1]);
      if (!Number.isInteger(num) || num < 1 || num > OUTFIT_CATALOG.length) {
        return {
          ok: false,
          valid: false,
          reason: 'out_of_range',
          bonus: 0,
          bonusPoints: 0,
          message: '💡 套装编号需在 #001 ~ #108 之间哟（例如 OASIS-LOOK-S037）～',
        };
      }
      const target = OUTFIT_CATALOG[num - 1];
      const canonicalCode = `OASIS-LOOK-S${pad3(num)}`;
      const unlocked = isUnlocked(target.id);
      let wornOutfit = target;
      let lockedFallback = false;

      if (unlocked) {
        equipOutfit(target.id, { silent: true });
      } else {
        lockedFallback = true;
        const fallback = OUTFIT_CATALOG.find(o => o.colorKey === target.colorKey && isUnlocked(o.id)) || OUTFIT_CATALOG[0];
        wornOutfit = fallback;
        equipOutfit(fallback.id, { silent: true });
      }

      const reward = claimLookCodeRewardInternal('import', canonicalCode);
      const bonusSuffix = reward.firstToday ? `（首用潮搭口令 +${reward.bonusPoints}✨）` : '';
      const msg = unlocked
        ? `🌟 潮搭口令秒传成功！已换上同款 ${target.code}【${target.name}】${bonusSuffix}！`
        : `🪞 口令中的限定款 ${target.code}【${target.name}】尚未裁制解锁，已在魔镜为你预览，并先换上同色系基础款 ${wornOutfit.code}【${wornOutfit.name}】${bonusSuffix}！`;

      if (ds && typeof ds.setLiveLog === 'function' && !(opts && opts.silent)) {
        ds.setLiveLog(msg);
      }
      const payload = {
        ok: true,
        valid: true,
        mode: 'set',
        lockedFallback,
        previewOutfitId: target.id,
        requestedOutfit: target,
        code: canonicalCode,
        outfit: wornOutfit,
        outfitId: wornOutfit.id,
        name: wornOutfit.name,
        bonus: reward.bonusPoints,
        bonusPoints: reward.bonusPoints,
        firstToday: reward.firstToday,
        alreadyClaimed: !reward.firstToday,
        message: msg,
      };
      emitWardrobeEvents('wardrobe:lookCodeApplied', payload);
      return payload;
    }

    return {
      ok: false,
      valid: false,
      reason: 'invalid_code',
      bonus: 0,
      bonusPoints: 0,
      message: '💡 未识别到有效的绿洲潮搭口令（示例：OASIS-LOOK-S037 或 OASIS-LOOK-C-01-01-01-01）～',
    };
  }

  // --------------------------------------------------------------------------
  // 5F. v13.0 FAVORITE OUTFITS HEART COLLECTION (`toggleFavorite` / `getFavoriteIds`)
  // --------------------------------------------------------------------------
  function getFavoriteIds() {
    const w = ensureWardrobeState();
    const ds = getDS();
    const coreW = ds && ds.raw && ds.raw.wardrobe ? ds.raw.wardrobe : null;
    const rawArr = (coreW && Array.isArray(coreW.favoriteIds))
      ? coreW.favoriteIds
      : (Array.isArray(w.favoriteIds) ? w.favoriteIds : (Array.isArray(w.favorites) ? w.favorites : []));
    const out = [];
    const seen = new Set();
    for (let i = 0; i < rawArr.length; i++) {
      const item = rawArr[i];
      if (!item) continue;
      const cid = normalizeOutfitId(item);
      if (OUTFIT_BY_ID.has(cid) && !seen.has(cid)) {
        seen.add(cid);
        out.push(cid);
      }
    }
    return out;
  }

  function resolveStrictFavOutfitId(rawId) {
    if (typeof rawId === 'number') {
      return Number.isInteger(rawId) && rawId >= 1 && rawId <= 108 ? `outfit_${pad3(rawId)}` : '';
    }
    if (typeof rawId !== 'string') return '';
    const s = rawId.trim();
    if (!s || /[<>]|__proto__|constructor|prototype/i.test(s)) return '';
    const m = s.match(/^(?:outfit[_-]?|#|s)?(\d{1,3})$/i);
    if (!m) return '';
    const n = Number(m[1]);
    return Number.isInteger(n) && n >= 1 && n <= 108 ? `outfit_${pad3(n)}` : '';
  }

  function isFavorite(outfitId) {
    const cid = resolveStrictFavOutfitId(outfitId);
    if (!cid) return false;
    return getFavoriteIds().includes(cid);
  }

  function getFavoriteOutfits() {
    return getFavoriteIds().map(cid => getOutfitById(cid));
  }

  function toggleFavorite(outfitId, forceBool, opts = {}) {
    const cid = resolveStrictFavOutfitId(outfitId);
    if (!cid) {
      const cur = getFavoriteIds();
      return {
        ok: false,
        reason: 'invalid_outfit_id',
        favorited: false,
        isFavorite: false,
        count: cur.length,
        favoriteIds: cur,
        message: '⚠️ 请选择有效的绿洲潮服编号（#001~#108）哦！',
      };
    }
    const w = ensureWardrobeState();
    const ds = getDS();
    const outfit = getOutfitById(cid);
    const curList = getFavoriteIds();
    const wasFav = curList.includes(cid);
    const nextFav = typeof forceBool === 'boolean' ? forceBool : !wasFav;

    let nextList = nextFav
      ? (wasFav ? curList.slice() : curList.concat([cid]))
      : curList.filter(x => x !== cid);

    let delegatedToCore = false;
    if (ds && typeof ds.toggleFavoriteOutfit === 'function') {
      const coreRes = ds.toggleFavoriteOutfit(cid, nextFav, { silent: true });
      delegatedToCore = true;
      if (coreRes && Array.isArray(coreRes.favoriteIds)) {
        nextList = coreRes.favoriteIds.slice();
      }
    }

    w.favoriteIds = nextList.slice();
    w.favorites = nextList.slice();
    if (ds && ds.raw && ds.raw.wardrobe) {
      ds.raw.wardrobe.favoriteIds = nextList.slice();
      ds.raw.wardrobe.favorites = nextList.slice();
    }
    saveStoredWardrobe(w);

    const msg = nextFav
      ? `❤️ 已将 ${outfit.code}【${outfit.name}】收入红心最爱夹（共 ${nextList.length} 套）！`
      : `🤍 已将 ${outfit.code}【${outfit.name}】移出最爱夹（剩余 ${nextList.length} 套）。`;

    if (ds && typeof ds.setLiveLog === 'function' && !(opts && opts.silent)) {
      ds.setLiveLog(msg);
    }

    const payload = {
      ok: true,
      outfitId: cid,
      code: outfit.code,
      name: outfit.name,
      outfit,
      favorited: nextFav,
      isFavorite: nextFav,
      count: nextList.length,
      favoriteIds: nextList.slice(),
      message: msg,
    };
    Object.defineProperty(payload, 'toString', { value: () => msg, enumerable: false });
    emitWardrobeEvents('wardrobe:favoriteToggled', payload);
    return payload;
  }

  // --------------------------------------------------------------------------
  // 5G. v14.0 SIX-DEPT SIGNATURE SUPPORT OUTFITS (`DEPT_SIGNATURE_OUTFITS` · #300!)
  // --------------------------------------------------------------------------
  const RAW_DEPT_SIGNATURE_OUTFITS = [
    {
      idx: 0,
      id: 'dept_search',
      deptId: 'dept_search',
      legacyId: 'n1',
      aliases: ['dept_search', 'search', 'n1', '0', '搜索架构组', '搜索架构', '琥珀金柑园'],
      flag: '🔎',
      icon: '🔎',
      deptName: '搜索架构组',
      shortLabel: '🔎 搜索架构',
      badgeLabel: '🔎 搜索组',
      gardenName: '琥珀金柑园',
      accent: '#f59e0b',
      outfitId: 'outfit_003',
      slogan: '毫秒必争稳发版，金柑满枝准点溜！',
    },
    {
      idx: 1,
      id: 'dept_agent',
      deptId: 'dept_agent',
      legacyId: 'n4',
      aliases: ['dept_agent', 'agent', 'n4', '1', '新加坡智能体组', '新加坡智能体', '南洋兰花晶露园'],
      flag: '🤖',
      icon: '🤖',
      deptName: '新加坡智能体组',
      shortLabel: '🤖 新加坡智能体',
      badgeLabel: '🤖 智能体',
      gardenName: '南洋兰花晶露园',
      accent: '#38bdf8',
      outfitId: 'outfit_037',
      slogan: '胡姬晨露配海风，双语丝滑零跑偏！',
    },
    {
      idx: 2,
      id: 'dept_growth',
      deptId: 'dept_growth',
      legacyId: 'n2',
      aliases: ['dept_growth', 'growth', 'n2', '2', '商业化增长组', '商业化增长', '霞光蜜桃果园'],
      flag: '📈',
      icon: '📈',
      deptName: '商业化增长组',
      shortLabel: '📈 商业化增长',
      badgeLabel: '📈 增长组',
      gardenName: '霞光蜜桃果园',
      accent: '#fb7185',
      outfitId: 'outfit_015',
      slogan: '桃霞满园元气足，心齐事顺好彩头！',
    },
    {
      idx: 3,
      id: 'dept_multimodal',
      deptId: 'dept_multimodal',
      legacyId: 'n5',
      aliases: ['dept_multimodal', 'multimodal', 'llm', 'model', 'n5', '3', '多模态大模型组', '多模态模型', '星云蓝莓灵草园'],
      flag: '🧠',
      icon: '🧠',
      deptName: '多模态大模型组',
      shortLabel: '🧠 多模态模型',
      badgeLabel: '🧠 多模态',
      gardenName: '星云蓝莓灵草园',
      accent: '#c084fc',
      outfitId: 'outfit_055',
      slogan: '星云蓝莓聚灵感，图文音视样样通！',
    },
    {
      idx: 4,
      id: 'dept_sg_local',
      deptId: 'dept_sg_local',
      legacyId: 'n3',
      aliases: ['dept_sg_local', 'sg_local', 'sg', 'local', 'n3', '4', '狮城本地化合规组', '狮城本地化', '斑兰椰林茶园'],
      flag: '🇸🇬',
      icon: '🇸🇬',
      deptName: '狮城本地化合规组',
      shortLabel: '🇸🇬 狮城本地化',
      badgeLabel: '🇸🇬 狮城组',
      gardenName: '斑兰椰林茶园',
      accent: '#34d399',
      outfitId: 'outfit_047',
      slogan: '斑兰清香护隐私，晚七点准时锁园歇！',
    },
    {
      idx: 5,
      id: 'dept_infra',
      deptId: 'dept_infra',
      legacyId: 'n6',
      aliases: ['dept_infra', 'infra', 'cloud', 'n6', '5', '跨国云原生基建组', '云原生基建', '苍翠灵木松园'],
      flag: '🛡️',
      icon: '🛡️',
      deptName: '跨国云原生基建组',
      shortLabel: '🛡️ 云原生基建',
      badgeLabel: '🛡️ 基建组',
      gardenName: '苍翠灵木松园',
      accent: '#4ade80',
      outfitId: 'outfit_002',
      slogan: '苍翠迎客松常青，跨海机房零故障！',
    },
  ];

  const DEPT_SIG_LOOKUP = new Map();
  const DEPT_SIGNATURE_OUTFITS = RAW_DEPT_SIGNATURE_OUTFITS.map(row => {
    const oMeta = getOutfitById(row.outfitId);
    const entry = Object.freeze(Object.assign({}, row, {
      code: oMeta.code,
      outfitName: oMeta.name,
      name: oMeta.name,
      freeDefault: true,
    }));
    row.aliases.forEach(a => DEPT_SIG_LOOKUP.set(String(a).toLowerCase(), entry));
    return entry;
  });
  DEPT_SIGNATURE_OUTFITS.forEach(entry => {
    Object.defineProperty(DEPT_SIGNATURE_OUTFITS, entry.deptId, { value: entry, enumerable: false });
    Object.defineProperty(DEPT_SIGNATURE_OUTFITS, entry.legacyId, { value: entry, enumerable: false });
  });
  Object.freeze(DEPT_SIGNATURE_OUTFITS);

  function resolveDeptSignatureEntry(deptOrId) {
    if (deptOrId != null && deptOrId !== '' && deptOrId !== 'current' && deptOrId !== 'active') {
      const rawKey = (typeof deptOrId === 'object')
        ? String(deptOrId.deptId || deptOrId.activeNeighborDeptId || deptOrId.id || deptOrId.deptName || '')
        : String(deptOrId);
      const clean = rawKey.trim();
      if (/[<>]|__proto__|constructor|prototype/i.test(clean)) return null;
      const lower = clean.toLowerCase();
      if (DEPT_SIG_LOOKUP.has(lower)) return DEPT_SIG_LOOKUP.get(lower);
      for (let i = 0; i < DEPT_SIGNATURE_OUTFITS.length; i++) {
        const d = DEPT_SIGNATURE_OUTFITS[i];
        if (clean.includes(d.deptName) || clean.includes(d.gardenName)) return d;
      }
      if (typeof deptOrId === 'string' && clean !== 'neighbor_distiller') {
        return null;
      }
    }
    const ds = getDS();
    if (ds && typeof ds.getActiveNeighborDept === 'function') {
      const activeD = ds.getActiveNeighborDept();
      if (activeD && activeD.id && DEPT_SIG_LOOKUP.has(String(activeD.id).toLowerCase())) {
        return DEPT_SIG_LOOKUP.get(String(activeD.id).toLowerCase());
      }
    }
    const stDeptId = ds && ds.state && ds.state.activeNeighborDeptId ? String(ds.state.activeNeighborDeptId).toLowerCase() : '';
    return DEPT_SIG_LOOKUP.get(stDeptId) || DEPT_SIGNATURE_OUTFITS[0];
  }

  function getDeptSignatureOutfit(deptId) {
    return resolveDeptSignatureEntry(deptId);
  }

  function getDeptSignatureOutfits() {
    const w = ensureWardrobeState();
    return DEPT_SIGNATURE_OUTFITS.map(d => Object.assign({}, d, {
      outfit: getOutfitById(d.outfitId),
      isEquipped: w.mode === 'set' && w.equippedOutfitId === d.outfitId,
    }));
  }

  function equipDeptSignatureOutfit(deptId, opts = {}) {
    const entry = resolveDeptSignatureEntry(deptId);
    if (!entry) {
      return {
        ok: false,
        reason: 'invalid_dept',
        message: '⚠️ 请选择六大署名部门中的有效部门编号（如 dept_search ~ dept_infra）哦！',
      };
    }
    const eqRes = equipOutfit(entry.outfitId, { force: true, silent: true });
    const outfit = eqRes.outfit || getOutfitById(entry.outfitId);
    const msg = `🚩 已换上【${entry.deptName}】主题应援潮搭 ${outfit.code}【${outfit.name}】（${entry.slogan}）！`;
    const ds = getDS();
    if (ds && typeof ds.setLiveLog === 'function' && !(opts && opts.silent)) {
      ds.setLiveLog(msg);
    }
    const payload = {
      ok: true,
      deptId: entry.deptId,
      id: entry.deptId,
      flag: entry.flag,
      deptName: entry.deptName,
      shortLabel: entry.shortLabel,
      gardenName: entry.gardenName,
      accent: entry.accent,
      slogan: entry.slogan,
      outfitId: outfit.id,
      code: outfit.code,
      outfitName: outfit.name,
      name: outfit.name,
      outfit,
      message: msg,
    };
    Object.defineProperty(payload, 'toString', { value: () => msg, enumerable: false });
    emitWardrobeEvents('wardrobe:deptOutfitEquipped', payload);
    return payload;
  }

  // --------------------------------------------------------------------------
  // 5G2. v20.0 NEW PIZZA TEAM ROLE IDENTITY & INFOFLOW MOOD SYNC
  // --------------------------------------------------------------------------
  const MOOD_SYNC_DAILY_BONUS = 10;
  const PIZZA_DIMS_MANTRA = 'Think × Build × AI first × Own';
  const PIZZA_REASSURING_NOTE = '💡 GPD 3–5人小团队跨多产品复用能力，仅作敏捷组队与能力成长互助向导';

  const PIZZA_ROLE_CATALOG = Object.freeze([
    Object.freeze({
      id: 'ProdBuilder',
      snakeId: 'prod_builder',
      aliases: ['prodbuilder', 'prod_builder', 'builder', 'product_builder', 'pm_builder', '1', '产品构筑者'],
      icon: '🚀',
      code: 'ProdBuilder',
      zhName: '产品构筑者',
      label: '🚀 ProdBuilder · 产品构筑者',
      stampLabel: '🍕 ProdBuilder · 产品构筑者',
      desc: '借助 AI 快速交付可用闭环结果',
      accent: '#0284c7',
    }),
    Object.freeze({
      id: 'Architect',
      snakeId: 'architect',
      aliases: ['architect', 'ai_architect', 'sys_architect', '2', 'ai 架构师', 'ai架构师'],
      icon: '🏗️',
      code: 'Architect',
      zhName: 'AI 架构师',
      label: '🏗️ Architect · AI 架构师',
      stampLabel: '🍕 Architect · AI 架构师',
      desc: '把业务问题转化为人机协作系统',
      accent: '#d97706',
    }),
    Object.freeze({
      id: 'BizDriver',
      snakeId: 'biz_driver',
      aliases: ['bizdriver', 'biz_driver', 'business_driver', 'driver', '3', '商业领航者'],
      icon: '🧭',
      code: 'BizDriver',
      zhName: '商业领航者',
      label: '🧭 BizDriver · 商业领航者',
      stampLabel: '🍕 BizDriver · 商业领航者',
      desc: '定义高价值问题并为业务结果负责',
      accent: '#059669',
    }),
  ]);

  const PIZZA_MATURITY_TIERS = Object.freeze([
    Object.freeze({ id: 'tier_1', tierNum: 1, icon: '🌱', code: '🌱 1阶·新芽', label: '🌱 1阶·新芽', shortLabel: '1阶·新芽', aliases: ['1', 'tier_1', 'explorer', '1阶', '新芽', '探索', '探索徽章', '拓界尝试者'] }),
    Object.freeze({ id: 'tier_2', tierNum: 2, icon: '🌟', code: '🌟 2阶·巧匠', label: '🌟 2阶·巧匠', shortLabel: '2阶·巧匠', aliases: ['2', 'tier_2', 'artisan', 'craftsman', 'independent', '2阶', '巧匠', '巧匠徽章', '独立闭环者'] }),
    Object.freeze({ id: 'tier_3', tierNum: 3, icon: '👑', code: '👑 3阶·宗师', label: '👑 3阶·宗师', shortLabel: '3阶·宗师', aliases: ['3', 'tier_3', 'master', 'co_creator', 'scale', '3阶', '宗师', '共创', '共创宗师', '共创宗师徽章', '规模化引领者'] }),
  ]);

  function sanitizeRankUiText(rawStr) {
    return String(rawStr ?? '')
      .replace(/\bL1\b/gi, '1阶·新芽')
      .replace(/\bL2\b/gi, '2阶·巧匠')
      .replace(/\bL3\b/gi, '3阶·宗师');
  }

  function getSafeOasisTierProgress() {
    const ds = getDS();
    if (ds && typeof ds.getOasisTierProgress === 'function') {
      try {
        const res = ds.getOasisTierProgress();
        if (res && typeof res === 'object') {
          const tNum = res.tierNum === 3 ? 3 : (res.tierNum === 2 ? 2 : 1);
          const defBadge = tNum === 3 ? '👑 3阶·宗师' : (tNum === 2 ? '🌟 2阶·巧匠' : '🌱 1阶·新芽');
          const exp = Math.max(0, Math.floor(Number(res.exp) || 0));
          const isMax = Boolean(res.isMax || tNum >= 3);
          const nextExp = Math.max(exp, Math.floor(Number(res.nextExp) || (tNum === 1 ? 100 : (tNum === 2 ? 300 : exp || 300))));
          const pct = isMax
            ? 100
            : Math.min(100, Math.max(0, Number.isFinite(Number(res.pct)) ? Math.round(Number(res.pct)) : Math.round((exp / Math.max(1, nextExp)) * 100)));
          return {
            tierNum: tNum,
            tierBadge: sanitizeRankUiText(res.tierBadge || defBadge),
            tierTitle: sanitizeRankUiText(res.tierTitle || defBadge),
            exp,
            nextExp,
            pct,
            isMax,
            nextHint: sanitizeRankUiText(res.nextHint || (isMax ? '已达最高 3阶·宗师，感谢持续沉淀共享资产！' : `再攒 ${Math.max(1, nextExp - exp)} 成长经验即可升至 ${tNum === 1 ? '🌟 2阶·巧匠' : '👑 3阶·宗师'}`)),
          };
        }
      } catch (_) {}
    }
    const rawSt = ds ? (ds.raw || ds.state) : null;
    const sharedCnt = Array.isArray(rawSt && rawSt.sharedAiWorkflows) ? rawSt.sharedAiWorkflows.length : 0;
    const climateCnt = Number((rawSt && rawSt.climateActionStats && rawSt.climateActionStats.total) || 0) || 0;
    const exp = Math.max(0, sharedCnt * 45 + climateCnt * 15);
    const tierNum = exp >= 240 ? 3 : (exp >= 80 ? 2 : 1);
    const isMax = tierNum >= 3;
    const nextExp = tierNum === 1 ? 80 : (tierNum === 2 ? 240 : Math.max(240, exp));
    const tierBadge = tierNum === 3 ? '👑 3阶·宗师' : (tierNum === 2 ? '🌟 2阶·巧匠' : '🌱 1阶·新芽');
    const pct = isMax ? 100 : Math.min(100, Math.round((exp / Math.max(1, nextExp)) * 100));
    const remain = Math.max(1, nextExp - exp);
    return {
      tierNum,
      tierBadge,
      tierTitle: tierBadge,
      exp,
      nextExp,
      pct,
      isMax,
      nextHint: isMax
        ? '已登顶 3阶·宗师，持续把好用的 Skill 种进田地吧！'
        : `再攒 ${remain} 点成长值升至 ${tierNum === 1 ? '🌟 2阶·巧匠' : '👑 3阶·宗师'}（去东门传作品或世界树发声可快速升级）`,
    };
  }

  const ORGANIC_FOUR_DIMS_SPEC = Object.freeze([
    Object.freeze({
      id: 'think',
      aliases: ['think', 'thinking'],
      icon: '🧠',
      label: 'Think',
      hint: '世界树/灯塔寻因',
      fullHint: 'Think: 世界树/灯塔寻因',
    }),
    Object.freeze({
      id: 'build',
      aliases: ['build', 'building', 'ship'],
      icon: '🛠️',
      label: 'Build',
      hint: '待办闭环/基地建造',
      fullHint: 'Build: 待办闭环/基地建造',
    }),
    Object.freeze({
      id: 'ai_first',
      aliases: ['ai_first', 'aifirst', 'ai first', 'ai'],
      icon: '⚡',
      label: 'AI first',
      hint: '老墨/画廊作品或炼宠',
      fullHint: 'AI first: 老墨/画廊作品或炼宠',
    }),
    Object.freeze({
      id: 'own',
      aliases: ['own', 'ownership', 'owner'],
      icon: '🛡️',
      label: 'Own',
      hint: '阳光回信投票/小队驯服AI',
      fullHint: 'Own: 阳光回信投票/小队驯服AI',
    }),
  ]);

  function resolveOrganicFourDims(ds, coreRoleInfo) {
    let rawDims = (coreRoleInfo && coreRoleInfo.fourDims != null) ? coreRoleInfo.fourDims : null;
    if (!rawDims && ds && typeof ds.getPizzaRoleInfo === 'function') {
      try {
        const info = ds.getPizzaRoleInfo();
        if (info && info.fourDims != null) rawDims = info.fourDims;
      } catch (_) {}
    }
    const rawSt = ds ? (ds.raw || ds.state) : null;
    if (!rawDims && rawSt && rawSt.pizzaFourDims != null) {
      rawDims = rawSt.pizzaFourDims;
    }

    const extractLitFromVal = (val) => {
      if (val == null) return null;
      if (typeof val === 'boolean') return val;
      if (typeof val === 'number') return val > 0;
      if (typeof val === 'object') {
        if ('lit' in val) return Boolean(val.lit);
        if ('unlocked' in val) return Boolean(val.unlocked);
        if ('done' in val) return Boolean(val.done);
        if ('active' in val) return Boolean(val.active);
        if ('count' in val) return Number(val.count) > 0;
        if ('progress' in val) return Number(val.progress) > 0;
      }
      return null;
    };

    const items = ORGANIC_FOUR_DIMS_SPEC.map(spec => {
      let lit = null;
      if (Array.isArray(rawDims)) {
        const hit = rawDims.find(entry => {
          if (!entry || typeof entry !== 'object') return false;
          const k = String(entry.id || entry.key || entry.dim || entry.label || entry.name || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
          return spec.id === k || spec.aliases.some(a => a.replace(/[\s-]+/g, '_') === k);
        });
        if (hit) lit = extractLitFromVal(hit);
      } else if (isPlainObj(rawDims)) {
        const keys = Object.keys(rawDims);
        for (let i = 0; i < keys.length; i++) {
          const rawKey = keys[i];
          const normKey = rawKey.trim().toLowerCase().replace(/[\s-]+/g, '_');
          if (spec.id === normKey || spec.aliases.some(a => a.replace(/[\s-]+/g, '_') === normKey)) {
            lit = extractLitFromVal(rawDims[rawKey]);
            break;
          }
        }
      }

      if (lit === null && rawSt) {
        const cStats = isPlainObj(rawSt.climateActionStats) ? rawSt.climateActionStats : {};
        if (spec.id === 'think') {
          lit = Boolean(
            Number(cStats.feedbackCount || cStats.treeVoice || 0) > 0 ||
            (Array.isArray(rawSt.lighthouseRootCauses) && rawSt.lighthouseRootCauses.length > 0) ||
            (Array.isArray(rawSt.treeFeedbacks) && rawSt.treeFeedbacks.length > 0)
          );
        } else if (spec.id === 'build') {
          const builtPads = Array.isArray(rawSt.pads) ? rawSt.pads.filter(Boolean).length : 0;
          const doneTodos = Array.isArray(rawSt.deskTodos) ? rawSt.deskTodos.filter(t => t && t.done).length : 0;
          lit = Boolean(builtPads > 0 || doneTodos > 0);
        } else if (spec.id === 'ai_first') {
          const sharedCnt = Array.isArray(rawSt.sharedAiWorkflows) ? rawSt.sharedAiWorkflows.length : 0;
          const reusedCnt = Array.isArray(rawSt.reusedAiWorkflowIds) ? rawSt.reusedAiWorkflowIds.length : 0;
          const petsCnt = Array.isArray(rawSt.customAiPets) ? rawSt.customAiPets.length : (rawSt.activeCustomPet ? 1 : 0);
          const galCnt = Array.isArray(rawSt.galleryUserSubmissions) ? rawSt.galleryUserSubmissions.length : 0;
          lit = Boolean(sharedCnt > 0 || reusedCnt > 0 || petsCnt > 0 || galCnt > 0 || Number(cStats.aiShareCount || 0) > 0);
        } else if (spec.id === 'own') {
          const votedCnt = isPlainObj(rawSt.sunlightVotes) ? Object.keys(rawSt.sunlightVotes).length : 0;
          const bossWins = Number(rawSt.wildAiBossDefeats || rawSt.squadBossDefeats || 0);
          lit = Boolean(votedCnt > 0 || bossWins > 0 || Number(cStats.pulseVote || 0) > 0);
        }
      }

      const isLit = Boolean(lit);
      return {
        id: spec.id,
        icon: spec.icon,
        label: spec.label,
        hint: spec.hint,
        fullHint: spec.fullHint,
        lit: isLit,
        statusLabel: isLit ? '🌟 已点亮' : '☆ 待日常行动自然点亮',
      };
    });

    const litCount = items.filter(d => d.lit).length;
    return {
      items,
      litCount,
      totalCount: items.length,
      allLit: litCount >= items.length,
    };
  }

  const INFOFLOW_MOOD_STATUSES = Object.freeze([
    Object.freeze({
      id: 'online_focus',
      altId: 'focus',
      aliases: ['online_focus', 'focus', 'focused', 'online', '在线专注', '🟢 在线专注'],
      icon: '🟢',
      shortLabel: '在线专注',
      label: '🟢 在线专注',
      hint: '心流专注推进中，欢迎共享文档异步留言',
    }),
    Object.freeze({
      id: 'collab_discuss',
      altId: 'collab',
      aliases: ['collab_discuss', 'collab', 'discuss', 'discussion', 'chat', '协作讨论', '💬 协作讨论'],
      icon: '💬',
      shortLabel: '协作讨论',
      label: '💬 协作讨论',
      hint: '随时欢迎拉群碰撞灵感，跨组互助秒响应',
    }),
    Object.freeze({
      id: 'ai_pair',
      altId: 'ai_build',
      aliases: ['ai_pair', 'ai_build', 'pair_build', 'pair', 'ai结对构建', '🚀 ai结对构建'],
      icon: '🚀',
      shortLabel: 'AI结对构建',
      label: '🚀 AI结对构建',
      hint: '与 AI 结对搭原型，快速跑通可用结果',
    }),
    Object.freeze({
      id: 'coffee_break',
      altId: 'break',
      aliases: ['coffee_break', 'break', 'recharge', 'rest', 'tea_break', '小憩充电', '☕ 小憩充电'],
      icon: '☕',
      shortLabel: '小憩充电',
      label: '☕ 小憩充电',
      hint: '泡杯热茶充充电，松弛呼吸让好点子自然冒头',
    }),
  ]);

  function resolvePizzaRoleMeta(rawRole) {
    if (rawRole != null) {
      const candidate = (typeof rawRole === 'object')
        ? String(rawRole.roleId || rawRole.id || rawRole.code || rawRole.pizzaRole || '')
        : String(rawRole);
      const lower = candidate.trim().toLowerCase();
      if (lower && !/[<>]|__proto__|constructor|prototype/i.test(lower)) {
        for (let i = 0; i < PIZZA_ROLE_CATALOG.length; i++) {
          const item = PIZZA_ROLE_CATALOG[i];
          if (item.id.toLowerCase() === lower || item.snakeId === lower || item.aliases.includes(lower) || lower.includes(item.zhName.toLowerCase())) {
            return item;
          }
        }
      }
    }
    return PIZZA_ROLE_CATALOG[0];
  }

  function resolvePizzaMaturityMeta(rawMaturity, unlockedCountHint) {
    if (rawMaturity != null && rawMaturity !== '') {
      const candidate = (typeof rawMaturity === 'object')
        ? String(rawMaturity.badge || rawMaturity.id || rawMaturity.level || rawMaturity.code || rawMaturity.label || '')
        : String(rawMaturity);
      const lower = candidate.trim().toLowerCase();
      if (/^(?:[l]?3|master|co[_-]?creator|scale)$/.test(lower) || lower.includes('共创') || lower.includes('宗师') || lower.includes('规模')) {
        return PIZZA_MATURITY_TIERS[2];
      }
      if (/^(?:[l]?2|artisan|craftsman|independent)$/.test(lower) || lower.includes('巧匠') || lower.includes('闭环')) {
        return PIZZA_MATURITY_TIERS[1];
      }
      if (/^(?:[l]?1|explorer)$/.test(lower) || lower.includes('探索') || lower.includes('拓界')) {
        return PIZZA_MATURITY_TIERS[0];
      }
      for (let i = 0; i < PIZZA_MATURITY_TIERS.length; i++) {
        const tier = PIZZA_MATURITY_TIERS[i];
        if (tier.id.toLowerCase() === lower || tier.aliases.some(a => lower === a || lower.includes(a))) {
          return tier;
        }
      }
    }
    const cnt = Number(unlockedCountHint || DEFAULT_UNLOCKED_COUNT);
    if (cnt >= 92) return PIZZA_MATURITY_TIERS[2];
    if (cnt >= 74) return PIZZA_MATURITY_TIERS[1];
    return PIZZA_MATURITY_TIERS[0];
  }

  function getPizzaRoleState() {
    const w = ensureWardrobeState();
    const ds = getDS();
    const rawSt = ds ? (ds.raw || ds.state) : null;
    let roleCandidate = '';
    let maturityCandidate = '';
    let coreRoleInfo = null;
    try {
      if (ds && typeof ds.getPizzaRoleInfo === 'function') {
        const info = ds.getPizzaRoleInfo();
        if (info && typeof info === 'object') {
          coreRoleInfo = info;
          roleCandidate = info.roleId || info.id || info.shortZh || info.legacyRole || '';
          maturityCandidate = info.level || info.pizzaLevel || info.maturityLevel || (info.maturity && (info.maturity.level || info.maturity.id)) || '';
        }
      }
      if (!roleCandidate && ds && typeof ds.getPizzaRole === 'function') {
        const res = ds.getPizzaRole();
        if (typeof res === 'string') {
          roleCandidate = res;
        } else if (res && typeof res === 'object') {
          if (!coreRoleInfo) coreRoleInfo = res;
          roleCandidate = res.roleId || res.id || res.code || res.pizzaRole || '';
          maturityCandidate = maturityCandidate || res.level || res.pizzaLevel || res.maturity || res.maturityLevel || '';
        }
      }
      if (!maturityCandidate && ds && typeof ds.getPizzaMaturity === 'function') {
        maturityCandidate = ds.getPizzaMaturity();
      }
    } catch (_) {}
    if (!roleCandidate) {
      roleCandidate = (rawSt && (rawSt.pizzaRole || rawSt.pizzaRoleId)) || w.pizzaRole || 'ProdBuilder';
    }
    if (!maturityCandidate) {
      maturityCandidate = (rawSt && (rawSt.pizzaGrowthBadge || rawSt.pizzaLevel || rawSt.pizzaMaturity)) || w.pizzaMaturity || 'explorer';
    }
    const role = resolvePizzaRoleMeta(roleCandidate);
    const tierProg = getSafeOasisTierProgress();
    const maturity = PIZZA_MATURITY_TIERS[Math.max(0, Math.min(2, (tierProg.tierNum || 1) - 1))]
      || resolvePizzaMaturityMeta(maturityCandidate, Array.isArray(w.unlockedOutfits) ? w.unlockedOutfits.length : DEFAULT_UNLOCKED_COUNT);
    const fourDims = resolveOrganicFourDims(ds, coreRoleInfo);
    return {
      roleId: role.id,
      role,
      maturityId: maturity.id,
      level: tierProg.tierBadge,
      badge: tierProg.tierBadge,
      maturity,
      tierProgress: tierProg,
      fourDims,
      maturitySpectrum: '🌱 1阶·新芽 → 🌟 2阶·巧匠 → 👑 3阶·宗师',
      dimsMantra: PIZZA_DIMS_MANTRA,
      note: PIZZA_REASSURING_NOTE,
      roles: PIZZA_ROLE_CATALOG,
      tiers: PIZZA_MATURITY_TIERS,
    };
  }

  function setPizzaRole(roleId, opts = {}) {
    const meta = resolvePizzaRoleMeta(roleId);
    const w = ensureWardrobeState();
    const ds = getDS();
    let coreHandled = false;

    if (ds && typeof ds.setPizzaRole === 'function') {
      try {
        let targetId = meta.id;
        if (Array.isArray(ds.PIZZA_ROLES)) {
          const hit = ds.PIZZA_ROLES.find(r => r && (
            String(r.id).toLowerCase() === meta.id.toLowerCase() ||
            String(r.id).toLowerCase() === meta.snakeId ||
            String(r.code || '').toLowerCase() === meta.id.toLowerCase()
          ));
          if (hit && hit.id) targetId = hit.id;
        }
        let cRes = ds.setPizzaRole(targetId);
        if (cRes && cRes.ok === false && targetId !== meta.snakeId) {
          cRes = ds.setPizzaRole(meta.snakeId);
        }
        coreHandled = Boolean(!cRes || cRes.ok !== false);
      } catch (_) {}
    }

    if (!coreHandled && ds) {
      try {
        if (typeof ds.batch === 'function') {
          ds.batch(st => { st.pizzaRole = meta.id; });
        } else if (ds.state && typeof ds.state === 'object') {
          ds.state.pizzaRole = meta.id;
        } else if (ds.raw && typeof ds.raw === 'object') {
          ds.raw.pizzaRole = meta.id;
        }
      } catch (_) {}
    }

    w.pizzaRole = meta.id;
    saveStoredWardrobe(w);

    const msg = `🍕 已点亮角色徽章【${meta.label}】（${meta.desc}）！拍立得画报已同步专属印章～`;
    if (ds && typeof ds.setLiveLog === 'function' && !(opts && opts.silent)) {
      ds.setLiveLog(msg);
    }
    const payload = {
      ok: true,
      roleId: meta.id,
      code: meta.code,
      label: meta.label,
      stampLabel: meta.stampLabel,
      desc: meta.desc,
      role: meta,
      maturity: getPizzaRoleState().maturity,
      message: msg,
    };
    Object.defineProperty(payload, 'toString', { value: () => msg, enumerable: false });
    emitWardrobeEvents('wardrobe:pizzaRoleChanged', payload);
    if (!coreHandled && ds && typeof ds.emit === 'function') {
      try { ds.emit('pizza:roleChanged', payload); } catch (_) {}
    }
    return payload;
  }

  function resolveInfoflowMoodMeta(rawStatus) {
    if (rawStatus != null) {
      const candidate = (typeof rawStatus === 'object')
        ? String(rawStatus.statusId || rawStatus.id || rawStatus.key || rawStatus.infoflowStatus || rawStatus.label || '')
        : String(rawStatus);
      const lower = candidate.trim().toLowerCase();
      if (lower && !/[<>]|__proto__|constructor|prototype/i.test(lower)) {
        for (let i = 0; i < INFOFLOW_MOOD_STATUSES.length; i++) {
          const item = INFOFLOW_MOOD_STATUSES[i];
          if (
            item.id === lower ||
            item.altId === lower ||
            item.aliases.includes(lower) ||
            lower.includes(item.shortLabel.toLowerCase())
          ) {
            return item;
          }
        }
      }
    }
    return INFOFLOW_MOOD_STATUSES[0];
  }

  function getInfoflowMoodState(dateOverride) {
    const w = ensureWardrobeState();
    const ds = getDS();
    const rawSt = ds ? (ds.raw || ds.state) : null;
    const ymd = String(dateOverride || getTodayKeyFast());
    let statusCandidate = '';
    let coreClaimed = false;
    try {
      if (ds && typeof ds.getInfoflowStatus === 'function') {
        const res = ds.getInfoflowStatus();
        if (typeof res === 'string') {
          statusCandidate = res;
        } else if (res && typeof res === 'object') {
          statusCandidate = res.statusId || res.id || res.infoflowStatus || res.label || '';
          if (res.bonusClaimedToday || res.claimedToday || res.bonusDate === ymd) {
            coreClaimed = true;
          }
        }
      }
    } catch (_) {}
    if (!statusCandidate) {
      statusCandidate = (rawSt && (rawSt.infoflowStatus || rawSt.moodStatus)) || w.infoflowStatus || 'online_focus';
    }
    const current = resolveInfoflowMoodMeta(statusCandidate);
    const claimedToday = Boolean(
      coreClaimed ||
      w.moodSyncBonusDate === ymd ||
      (rawSt && (rawSt.dailyMoodSyncDate === ymd || rawSt.infoflowMoodBonusDate === ymd))
    );
    return {
      dateKey: ymd,
      statusId: current.id,
      current,
      label: current.label,
      shortLabel: current.shortLabel,
      claimedToday,
      canClaimBonus: !claimedToday,
      bonus: MOOD_SYNC_DAILY_BONUS,
      statuses: INFOFLOW_MOOD_STATUSES,
    };
  }

  function setInfoflowStatus(statusId, opts = {}) {
    const meta = resolveInfoflowMoodMeta(statusId);
    const w = ensureWardrobeState();
    const ds = getDS();
    const ymd = getTodayKey();
    const eq = getEquippedOutfit();
    const wasClaimedBefore = getInfoflowMoodState(ymd).claimedToday;
    const ptsBefore = (ds && ds.state) ? Number(ds.state.points || 0) : 0;

    let coreHandled = false;
    if (ds && typeof ds.setInfoflowStatus === 'function') {
      try {
        let targetId = meta.id;
        if (Array.isArray(ds.INFOFLOW_STATUSES)) {
          const hit = ds.INFOFLOW_STATUSES.find(s => s && (
            String(s.id).toLowerCase() === meta.id ||
            String(s.id).toLowerCase() === meta.altId ||
            String(s.label || '').includes(meta.shortLabel)
          ));
          if (hit && hit.id) targetId = hit.id;
        }
        let sRes = ds.setInfoflowStatus(targetId);
        if (sRes && sRes.ok === false && targetId !== meta.altId) {
          sRes = ds.setInfoflowStatus(meta.altId);
        }
        coreHandled = Boolean(!sRes || sRes.ok !== false);
      } catch (_) {}
    }

    if (!coreHandled && ds) {
      try {
        if (typeof ds.batch === 'function') {
          ds.batch(st => { st.infoflowStatus = meta.id; });
        } else if (ds.state && typeof ds.state === 'object') {
          ds.state.infoflowStatus = meta.id;
        } else if (ds.raw && typeof ds.raw === 'object') {
          ds.raw.infoflowStatus = meta.id;
        }
      } catch (_) {}
    }

    if (ds && typeof ds.recordClimateValueAction === 'function') {
      try {
        ds.recordClimateValueAction('mood_sync');
      } catch (_) {}
    }

    const ptsAfterCore = (ds && ds.state) ? Number(ds.state.points || 0) : ptsBefore;
    let firstToday = false;
    let bonusPoints = 0;

    if (!wasClaimedBefore) {
      firstToday = true;
      if (ptsAfterCore > ptsBefore) {
        bonusPoints = ptsAfterCore - ptsBefore;
      } else {
        bonusPoints = MOOD_SYNC_DAILY_BONUS;
        if (ds && typeof ds.addPoints === 'function') {
          ds.addPoints(bonusPoints, 'mood_sync');
        } else if (ds && ds.state) {
          ds.state.points = ptsBefore + bonusPoints;
        }
      }
      w.moodSyncBonusDate = ymd;
      if (ds && ds.raw && typeof ds.raw === 'object') {
        ds.raw.dailyMoodSyncDate = ymd;
      }
    }

    w.infoflowStatus = meta.id;
    w.lastMoodOutfitId = eq ? eq.id : 'outfit_001';
    saveStoredWardrobe(w);

    const outfitTag = eq ? `${eq.code || '🎨'}【${eq.name}】` : '今日潮搭';
    const msg = firstToday
      ? `✨ 团队IM状态已同步为【${meta.label}】× 穿搭 ${outfitTag}！今日首次同步心情装扮奖励 +${bonusPoints}✨，温暖氛围信号已点亮！`
      : `✨ 团队IM状态已切换为【${meta.label}】× 穿搭 ${outfitTag}（今日 +${MOOD_SYNC_DAILY_BONUS}✨ 心情装扮奖励已领过）～`;

    if (ds && typeof ds.setLiveLog === 'function' && !(opts && opts.silent)) {
      ds.setLiveLog(msg);
    }

    const payload = {
      ok: true,
      dateKey: ymd,
      statusId: meta.id,
      status: meta,
      label: meta.label,
      shortLabel: meta.shortLabel,
      outfitId: eq ? eq.id : 'outfit_001',
      outfitName: eq ? eq.name : '',
      firstToday,
      alreadyClaimed: !firstToday,
      bonus: bonusPoints,
      bonusPoints,
      climateSignal: 'mood_sync',
      message: msg,
    };
    Object.defineProperty(payload, 'toString', { value: () => msg, enumerable: false });
    emitWardrobeEvents('wardrobe:moodSynced', payload);
    if (!coreHandled && ds && typeof ds.emit === 'function') {
      try { ds.emit('infoflow:statusChanged', payload); } catch (_) {}
    }
    return payload;
  }

  function closeInstantWardrobe(containerEl, opts = {}) {
    if (activeTurntableRaf) {
      try { cancelAnimationFrame(activeTurntableRaf); } catch (_) {}
      activeTurntableRaf = 0;
    }
    if (opts && typeof opts.onClose === 'function') {
      try { opts.onClose(); } catch (_) {}
    }
    if (global.DioramaUI) {
      try {
        if (typeof global.DioramaUI.closeWardrobeOverlay === 'function') {
          global.DioramaUI.closeWardrobeOverlay();
        } else if (typeof global.DioramaUI.closeInstantWardrobe === 'function') {
          global.DioramaUI.closeInstantWardrobe();
        }
        if (typeof global.DioramaUI.closeCloudvers === 'function') {
          global.DioramaUI.closeCloudvers();
        }
      } catch (_) {}
    }
    if (global.OasisDialogue && typeof global.OasisDialogue.close === 'function') {
      try {
        if (typeof global.OasisDialogue.isOpen !== 'function' || global.OasisDialogue.isOpen()) {
          global.OasisDialogue.close('wardrobe_continue_stroll');
        }
      } catch (_) {}
    }
    if (typeof document !== 'undefined') {
      const standalone = document.getElementById('dw-instant-overlay');
      if (standalone && typeof standalone.remove === 'function') {
        try { standalone.remove(); } catch (_) {}
      }
      if (containerEl && typeof containerEl.closest === 'function') {
        const hostBackdrop = containerEl.closest('[data-wardrobe-backdrop], .dw-instant-backdrop');
        if (hostBackdrop && typeof hostBackdrop.remove === 'function') {
          try { hostBackdrop.remove(); } catch (_) {}
        }
      }
    }
    const ds = getDS();
    if (ds && typeof ds.emit === 'function') {
      try { ds.emit('wardrobe:closed', { action: 'continue_stroll' }); } catch (_) {}
    }
    return { ok: true, closed: true, label: '✨ 穿好继续溜达' };
  }

  // --------------------------------------------------------------------------
  // 5H. v16.0 OMNI-TAG SEMANTIC OUTFIT SEARCH (`searchOutfits` · #332!)
  //     Indexes props, headwear, tops, mood colors, series & 6-dept themes!
  // --------------------------------------------------------------------------
  const PART_SEMANTIC_SYNONYMS = Object.freeze({
    // Headwear (24)
    head_none: '露耳 原发型 清爽无帽',
    head_bear_hood: '熊耳 软萌兽耳 连帽 卫衣帽',
    head_headphones: '耳机 头戴耳机 降噪耳机 音乐 电音 耳麦',
    head_beret: '贝雷帽 画家帽 复古帽 文艺帽',
    head_baseball_cap: '棒球帽 鸭舌帽 街头帽 运动帽',
    head_beanie: '冷帽 针织帽 毛线帽 软糯帽',
    head_jade_hairpin: '发簪 玉簪 青玉簪 步摇 簪子 古风发饰',
    head_scholar_hat: '儒巾 书生帽 状元帽 方巾',
    head_bamboo_hat: '斗笠 侠客帽 竹笠 轻纱笠',
    head_lotus_crown: '莲冠 发冠 金冠 头冠 飞天冠 珠冠',
    head_lion_hood: '醒狮帽 舞狮 招财猫耳 兽耳 喜庆帽',
    head_straw_sunhat: '草帽 遮阳帽 太阳帽 兰花帽 度假帽',
    head_captain_cap: '机长帽 舰长帽 大檐帽 制服帽',
    head_durian_hat: '榴莲帽 猫山王 水果帽',
    head_chef_toque: '厨师帽 主厨帽 高顶帽 食神帽',
    head_wizard_hat: '法师帽 魔法帽 巫师帽 尖顶帽 占星帽',
    head_cyber_visor: '目镜 护目镜 赛博眼镜 全息镜 骑行镜',
    head_elf_wreath: '花环 花冠 森林花冠 精灵冠 玫瑰冠',
    head_astro_helmet: '宇航头盔 太空头盔 头盔 宇航员',
    head_goose_hood: '大白鹅 小黄鸭 鹅头套 鸭子帽 玩偶帽',
    head_boba_crown: '奶茶帽 珍珠吸管帽 奶油帽 蛋糕帽 甜品帽',
    head_dino_shark: '恐龙帽 鲨鱼帽 青蛙帽 龙角 萌宠兜帽',
    head_citrus_capy: '小蜜橘 橘子 水豚顶橘 蜜蜂触角',
    head_worldtree_crown: '皇冠 王冠 星冕 金冠 荣耀冠',

    // Tops (36)
    top_bear_hoodie: '连帽卫衣 卫衣 袋鼠兜 潮牌卫衣',
    top_windbreaker: '冲锋衣 防风夹克 骑行服 雨衣 外套',
    top_plaid_flannel: '格子衫 格纹开衫 程序员战袍 衬衫',
    top_mocha_blazer: '西装 休闲西装 小西装 燕尾服 正装',
    top_argyle_vest: '针织背心 菱格衫 学院叠穿 毛衣背心',
    top_denim_overalls: '背带裤 工装裤 牛仔裤',
    top_oat_sweatshirt: '圆领卫衣 落肩卫衣 宽松T恤 松弛感',
    top_fleece_cardigan: '抓绒开衫 摇粒绒 羊羔绒 针织开衫 毛衣',
    top_turtleneck: '高领衫 高领毛衣 极简黑衫',
    top_varsity_jacket: '棒球服 棒球夹克 拼色夹克',
    top_polo_mint: '翻领衫 POLO衫 短袖',
    top_trench_coat: '长风衣 双排扣大衣 卡其风衣 怀表风衣',
    top_puffer_vest: '羽绒马甲 羽绒背心 云朵马甲',
    top_hanfu_cross: '汉服 交领广袖 古装 绣衣',
    top_tang_jacket: '唐装 盘扣 喜袍 红金礼服',
    top_scholar_robe: '书生袍 水墨长衫 宽袖袍',
    top_wuxia_cloak: '侠客披风 斗篷 夜行衣 劲装',
    top_feitian_dress: '飞天裙 霓裳羽衣 云肩长裙 仙裙',
    top_qipao_velvet: '旗袍 丝绒礼服 晚礼服 青花礼服',
    top_fur_cape_robe: '毛领大氅 白狐披风 斗篷 仙衣',
    top_ruqun_peach: '齐胸襦裙 桃花裙 汉服长裙 纱裙',
    top_taoist_robe: '道袍 清风长衫 布衣 宽袖衫',
    top_aloha_shirt: '花衬衫 海风短袖 椰林衬衫 度假衫',
    top_nyonya_kebaya: '娘惹礼服 刺绣衫 沙笼蜡染 南洋裙',
    top_kaya_apron: '围裙 咖椰茶档 大厨装 早餐服',
    top_rashguard_surf: '冲浪衣 夜跑服 运动防晒衣 泳圈装',
    top_pilot_uniform: '机长制服 领航员礼服 庆典制服',
    top_safari_vest: '猎装探险服 多口袋马甲 户外摄影 旅拍相机',
    top_wizard_robe: '法师袍 星图长袍 炼金袍 占星袍',
    top_cyber_coat: '赛博风衣 机甲大衣 霓虹夹克',
    top_leaf_mantle: '叶脉斗篷 精灵披肩 森系斗篷',
    top_spacesuit: '宇航服 太空服 舱外服',
    top_knight_tunic: '骑士礼服 轻甲 战甲 金匠袍',
    top_inflatable_suit: '充气玩偶服 大白鹅 恐龙衣 睡袋 睡衣',
    top_boba_cup_suit: '奶茶杯装 波霸奶茶服 霸王茶姬',
    top_royal_gown: '高定王袍 拖尾礼服 神使礼服 创世王袍',

    // Accessories / Handheld Props / Wings (24)
    acc_none: '无配饰 极简',
    acc_round_glasses: '眼镜 圆框眼镜 金丝眼镜 防蓝光镜 斯文',
    acc_sunglasses: '墨镜 太阳镜 偏光镜 酷黑眼镜',
    acc_plaid_scarf: '围巾 英伦围巾 流苏围巾',
    acc_lanyard_badge: '工牌 微笑厂牌 挂绳',
    acc_iced_kopi: '拉茶 冰拉茶 南洋拉茶 冰咖啡 冰美式 拿铁 手持饮品',
    acc_boba_jumbo: '奶茶 波霸奶茶 珍珠奶茶 霸王茶姬 手持奶茶',
    acc_folding_fan: '折扇 扇子 水墨折扇 蒲扇 摇扇 手持扇',
    acc_oil_umbrella: '油纸伞 青花伞 雨伞 江南伞 撑伞 手持伞',
    acc_star_wand: '魔法杖 法杖 星月杖 星光棒 仙女棒 手持杖',
    acc_lantern_warm: '提灯 灯笼 暖金灯 引航灯 孔明灯 手提灯',
    acc_bamboo_scroll: '竹枝 书卷 卷轴 翠竹 竹子',
    acc_sparkle_wand: '仙女棒 星辉棒 庆典棒 魔法棒 荧光棒',
    acc_surfboard: '冲浪板 海滩冲浪 背饰',
    acc_salted_fish_bag: '咸鱼包 咸鱼 摸鱼挎包 斜挎包',
    acc_tote_canvas: '帆布包 邮差包 斜挎包 旅拍相机 街拍相机 文艺相机包',
    acc_fairy_wings: '精灵翼 翅膀 蝴蝶翼 透明蝶翼 仙子翅',
    acc_angel_wings: '天使翼 翅膀 羽毛翼 白羽双翼 六翼',
    acc_mech_wings: '机甲翼 翅膀 赛博能量翼 霓虹翼',
    acc_dino_tail: '萌宠尾 恐龙尾巴 狐狸大尾巴',
    acc_floating_ribbons: '仙气飘带 飞天飘带 丝带 披帛',
    acc_jetpack: '推进包 喷气背包 太空包 飞行器',
    acc_shoulder_pet: '小绿 迷你小绿 肩宠 狗狗玩偶',
    acc_worldtree_aura: '世界树星环 金叶光环 悬浮星环',
  });

  const SERIES_SEMANTIC_SYNONYMS = Object.freeze({
    casual: '日常 潮牌 通勤 上班 街头 休闲',
    hanfu: '国风 古韵 东方 古风 传统 锦绣',
    nanyang: '新加坡 狮城 南洋 热带 海岛 度假 星洲',
    fantasy: '奇幻 星辰 赛博 机甲 魔法 科幻 太空',
    quirky: '搞怪 摸鱼 萌宠 玩偶 动物 软萌 可爱',
    legend: '传说 荣誉 高定 典藏 王者 礼服',
  });

  const COLOR_SEMANTIC_SYNONYMS = Object.freeze({
    sky_blue: '晴空蓝 蓝色 海蓝 天蓝 冰蓝 青蓝 宝蓝',
    peach_pink: '蜜桃粉 粉色 樱花粉 玫瑰粉 桃粉 珊瑚粉 酒红 绯红',
    forest_green: '森系绿 绿色 薄荷绿 斑兰绿 翡翠绿 牛油果绿 橄榄绿',
    sunny_gold: '暖阳金 金色 黄色 琥珀 暖橘 卡其 焦糖 摩卡',
    starry_violet: '星夜紫 紫色 幻梦紫 靛蓝 星空紫 丁香紫',
    cream_white: '奶油白 白色 纯白 米白 燕麦 月光白 素雅',
  });

  const EXTRA_OUTFIT_TAGS = Object.freeze({
    outfit_002: '基建组 跨国云原生基建组 云原生 苍翠灵木松园 部门应援',
    outfit_003: '搜索组 搜索架构组 琥珀金柑园 部门应援',
    outfit_005: '相机 街拍相机 设计师摄影',
    outfit_013: '相机 复古相机 街拍邮差',
    outfit_015: '增长组 商业化增长组 霞光蜜桃果园 部门应援',
    outfit_037: '智能体组 新加坡智能体组 南洋兰花晶露园 狮城 部门应援',
    outfit_038: '狮城组 南洋娘惹',
    outfit_039: '狮城组 南洋拉茶',
    outfit_043: '相机 植物园旅拍 智能体组',
    outfit_047: '狮城组 狮城本地化合规组 本地化 斑兰椰林茶园 部门应援',
    outfit_051: '相机 单反相机 雨林摄影 观鸟相机',
    outfit_053: '相机 动物园旅拍 小绿',
    outfit_054: '狮城 国庆烟花',
    outfit_055: '多模态组 多模态大模型组 大模型 星云蓝莓灵草园 部门应援',
    outfit_060: '基建组 骑士守护',
    outfit_071: '兔耳 猫耳 萌耳耳机 派对',
    outfit_077: '增长组 招财猫',
    outfit_083: '兔耳 软萌圆耳',
    outfit_087: '狮城 雨衣 油纸伞',
    outfit_088: '兔耳 垂耳兔甜心 草莓蛋糕',
    outfit_096: '狮城 金沙星空',
    outfit_099: '基建组 零故障',
    outfit_106: '兔耳 垂耳兔可可 主理人可可同款 玫瑰花冠',
  });

  const HEAD_NAME_MAP = new Map(HEADWEAR_CATALOG.map(x => [x.id, x.name]));
  const TOP_NAME_MAP = new Map(TOP_CATALOG.map(x => [x.id, x.name]));
  const ACC_NAME_MAP = new Map(ACCESSORY_CATALOG.map(x => [x.id, x.name]));

  const OUTFIT_SEARCH_CACHE = new Map();
  OUTFIT_CATALOG.forEach(o => {
    const headName = HEAD_NAME_MAP.get(o.headId) || '';
    const topName = TOP_NAME_MAP.get(o.topId) || '';
    const accName = ACC_NAME_MAP.get(o.accId) || '';
    const partSyns = [
      PART_SEMANTIC_SYNONYMS[o.headId] || '',
      PART_SEMANTIC_SYNONYMS[o.topId] || '',
      PART_SEMANTIC_SYNONYMS[o.accId] || '',
    ].join(' ');
    const seriesSyns = SERIES_SEMANTIC_SYNONYMS[o.category] || '';
    const colorSyns = COLOR_SEMANTIC_SYNONYMS[o.colorKey] || '';
    const extraSyns = EXTRA_OUTFIT_TAGS[o.id] || '';
    const primaryHay = `${o.code} s${pad3(o.num)} ${o.id} ${o.name} ${headName} ${topName} ${accName} ${o.colorName || ''}`.toLowerCase();
    const fullHay = `${primaryHay} ${o.seriesName} ${partSyns} ${seriesSyns} ${colorSyns} ${extraSyns} ${o.desc}`.toLowerCase();
    OUTFIT_SEARCH_CACHE.set(o.id, Object.freeze({
      primaryHay,
      fullHay,
      headName,
      topName,
      accName,
    }));
  });

  function getOutfitSearchTags(outfitOrId) {
    const o = typeof outfitOrId === 'object' && outfitOrId ? outfitOrId : getOutfitById(outfitOrId);
    const meta = OUTFIT_SEARCH_CACHE.get(o.id);
    return meta ? meta.fullHay : '';
  }

  function searchOutfits(query, opts = {}) {
    const rawQ = String(query ?? '').trim().toLowerCase();
    const tokens = rawQ ? rawQ.split(/[\s,/|、，；;]+/).filter(Boolean) : [];
    const cat = opts && opts.category ? normalizeCategoryKey(opts.category) : 'all';
    const colorKey = opts && opts.colorFilter ? normalizeMoodColorKey(opts.colorFilter) : 'all';
    const favSet = (opts && opts.favSet)
      ? opts.favSet
      : (cat === 'favorites' ? new Set(getFavoriteIds()) : null);

    const scored = [];
    for (let i = 0; i < OUTFIT_CATALOG.length; i++) {
      const o = OUTFIT_CATALOG[i];
      if (cat === 'favorites' && favSet && !favSet.has(o.id)) continue;
      if (cat === 'unlocked' && !isUnlocked(o.id)) continue;
      if (cat !== 'all' && cat !== 'unlocked' && cat !== 'favorites' && cat !== 'runway' && o.category !== cat) continue;
      if (colorKey && colorKey !== 'all' && o.colorKey !== colorKey) continue;

      if (tokens.length === 0) {
        scored.push({ o, score: 0, idx: i });
        continue;
      }

      const idxMeta = OUTFIT_SEARCH_CACHE.get(o.id);
      const fullHay = idxMeta ? idxMeta.fullHay : '';
      const primaryHay = idxMeta ? idxMeta.primaryHay : '';

      let allMatched = true;
      let score = 0;
      for (let t = 0; t < tokens.length; t++) {
        const tk = tokens[t];
        if (!fullHay.includes(tk)) {
          allMatched = false;
          break;
        }
        if (o.name.toLowerCase().includes(tk) || o.code.toLowerCase() === tk) {
          score += 30;
        } else if (primaryHay.includes(tk)) {
          score += 18;
        } else {
          score += 8;
        }
      }
      if (allMatched) {
        scored.push({ o, score, idx: i });
      }
    }

    if (tokens.length > 0) {
      scored.sort((a, b) => (b.score - a.score) || (a.idx - b.idx));
    }
    return scored.map(item => item.o);
  }

  // --------------------------------------------------------------------------
  // 5I. v17.0 AESTHETIC HARMONIC MIX-AND-MATCH (`rollHarmonicCustomCombo` · #344!)
  // --------------------------------------------------------------------------
  const HARMONIC_MIX_ARCHETYPES = Object.freeze([
    {
      id: 'mocha_commute',
      themeName: '燕麦摩卡质感系',
      heads: ['head_beret', 'head_headphones', 'head_beanie', 'head_baseball_cap'],
      tops: ['top_mocha_blazer', 'top_argyle_vest', 'top_fleece_cardigan', 'top_oat_sweatshirt', 'top_trench_coat'],
      accs: ['acc_iced_kopi', 'acc_round_glasses', 'acc_tote_canvas', 'acc_plaid_scarf'],
      dyes: ['dye_mocha', 'dye_moonwhite', 'dye_amber', 'dye_ocean'],
    },
    {
      id: 'poetic_oriental',
      themeName: '烟雨江南国风系',
      heads: ['head_jade_hairpin', 'head_scholar_hat', 'head_lotus_crown', 'head_bamboo_hat'],
      tops: ['top_hanfu_cross', 'top_scholar_robe', 'top_qipao_velvet', 'top_ruqun_peach', 'top_feitian_dress', 'top_fur_cape_robe'],
      accs: ['acc_oil_umbrella', 'acc_folding_fan', 'acc_bamboo_scroll', 'acc_floating_ribbons', 'acc_lantern_warm'],
      dyes: ['dye_jade', 'dye_crimson', 'dye_sakura', 'dye_moonwhite'],
    },
    {
      id: 'nanyang_holiday',
      themeName: '狮城海风度假系',
      heads: ['head_straw_sunhat', 'head_baseball_cap', 'head_captain_cap', 'head_beret'],
      tops: ['top_aloha_shirt', 'top_nyonya_kebaya', 'top_kaya_apron', 'top_rashguard_surf', 'top_safari_vest'],
      accs: ['acc_iced_kopi', 'acc_sunglasses', 'acc_boba_jumbo', 'acc_surfboard', 'acc_folding_fan'],
      dyes: ['dye_pandan', 'dye_ocean', 'dye_amber', 'dye_sakura'],
    },
    {
      id: 'starry_arcana',
      themeName: '星夜奥术幻想系',
      heads: ['head_wizard_hat', 'head_elf_wreath', 'head_worldtree_crown', 'head_lotus_crown'],
      tops: ['top_wizard_robe', 'top_leaf_mantle', 'top_royal_gown', 'top_knight_tunic'],
      accs: ['acc_star_wand', 'acc_fairy_wings', 'acc_angel_wings', 'acc_worldtree_aura', 'acc_sparkle_wand'],
      dyes: ['dye_nebula', 'dye_aurora', 'dye_jade', 'dye_obsidian'],
    },
    {
      id: 'aurora_pulse',
      themeName: '极光霓虹先锋系',
      heads: ['head_cyber_visor', 'head_headphones', 'head_astro_helmet', 'head_bear_hood'],
      tops: ['top_cyber_coat', 'top_spacesuit', 'top_windbreaker', 'top_varsity_jacket'],
      accs: ['acc_mech_wings', 'acc_jetpack', 'acc_sunglasses', 'acc_floating_ribbons'],
      dyes: ['dye_aurora', 'dye_ocean', 'dye_nebula', 'dye_obsidian'],
    },
    {
      id: 'sweet_mascot',
      themeName: '软萌甜心派对系',
      heads: ['head_boba_crown', 'head_goose_hood', 'head_dino_shark', 'head_citrus_capy', 'head_lion_hood'],
      tops: ['top_boba_cup_suit', 'top_inflatable_suit', 'top_puffer_vest', 'top_bear_hoodie'],
      accs: ['acc_boba_jumbo', 'acc_salted_fish_bag', 'acc_shoulder_pet', 'acc_sparkle_wand', 'acc_dino_tail'],
      dyes: ['dye_sakura', 'dye_amber', 'dye_moonwhite', 'dye_crimson'],
    },
  ]);

  let lastHarmonicIdx = -1;
  function pickRandFrom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function rollHarmonicCustomCombo(opts = {}) {
    let archIdx = Math.floor(Math.random() * HARMONIC_MIX_ARCHETYPES.length);
    if (archIdx === lastHarmonicIdx) {
      archIdx = (archIdx + 1) % HARMONIC_MIX_ARCHETYPES.length;
    }
    lastHarmonicIdx = archIdx;
    const arch = HARMONIC_MIX_ARCHETYPES[archIdx];
    const parts = {
      headId: pickRandFrom(arch.heads),
      topId: pickRandFrom(arch.tops),
      accId: pickRandFrom(arch.accs),
      dyeId: pickRandFrom(arch.dyes),
    };
    const eqRes = equipCustomCombo(parts, { silent: Boolean(opts && opts.silent) });
    const lookMeta = buildCurrentLookCode({ mode: 'custom', customParts: parts });
    const msg = `🎲 【${arch.themeName}】审美盲搭：${eqRes.outfit.desc} · 口令 ${lookMeta.code} 已同步！`;
    const ds = getDS();
    if (ds && typeof ds.setLiveLog === 'function' && !(opts && opts.silent)) {
      ds.setLiveLog(msg);
    }
    const payload = {
      ok: true,
      archetypeId: arch.id,
      themeName: arch.themeName,
      customParts: Object.assign({}, parts),
      outfit: eqRes.outfit,
      name: eqRes.name,
      code: lookMeta.code,
      lookCode: lookMeta.code,
      message: msg,
    };
    Object.defineProperty(payload, 'toString', { value: () => msg, enumerable: false });
    return payload;
  }

  // --------------------------------------------------------------------------
  // 6. SMOOTH ANTI-ALIASED CANVAS 2D PAPER-DOLL RENDERER (Zero Jagged Edges!)
  // --------------------------------------------------------------------------
  function resolveAppearanceFromInput(outfitOrState, opts = {}) {
    if (opts && opts.coworkerId) {
      return getCoworkerOutfit(opts.coworkerId);
    }
    if (opts && (opts.customCombo || opts.customParts)) {
      return resolveCustomAppearance(opts.customCombo || opts.customParts);
    }
    // Check explicit custom mix object in `outfitOrState` BEFORE `opts.outfitId` so remote peers' custom mix-and-match isn't shadowed
    if (outfitOrState && typeof outfitOrState === 'object') {
      if (outfitOrState.headId && outfitOrState.topId) {
        if (!outfitOrState.colors) return resolveCustomAppearance(outfitOrState);
        return outfitOrState;
      }
      if (outfitOrState.equippedOutfitId) {
        return outfitOrState.mode === 'custom'
          ? resolveCustomAppearance(outfitOrState.customParts)
          : getOutfitById(outfitOrState.equippedOutfitId);
      }
    }
    if (opts && opts.outfitId && opts.outfitId !== 'custom_mix') {
      return getOutfitById(opts.outfitId);
    }
    if (typeof outfitOrState === 'string') {
      if (outfitOrState.startsWith('cw_') || outfitOrState.startsWith('#6') || outfitOrState.startsWith('D-')) {
        return getCoworkerOutfit(outfitOrState);
      }
      if (outfitOrState === 'custom' || outfitOrState === 'custom_mix') {
        return resolveCustomAppearance();
      }
      return getOutfitById(outfitOrState);
    }
    return getEquippedOutfit();
  }

  function roundCapsule(ctx, x, y, w, h, r) {
    const rad = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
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

  function drawBackAccessorySmooth(ctx, s, app, t, isSeated) {
    const acc = PART_BY_ID.get(app.accId) || ACCESSORY_CATALOG[0];
    const c1 = app.colors?.primary || '#38bdf8';
    const c2 = app.colors?.secondary || '#e0f2fe';
    const c3 = app.colors?.accent || '#fde047';
    const bx = isSeated ? -0.17 * s : -0.19 * s;
    const by = isSeated ? -0.62 * s : -0.43 * s;
    const flap = Math.sin(t * 4.2) * 0.08;

    ctx.save();
    if (acc.id === 'acc_fairy_wings') {
      ctx.translate(bx, by);
      ctx.rotate(-0.18 + flap);
      ctx.fillStyle = 'rgba(167, 243, 208, 0.62)';
      ctx.strokeStyle = c3;
      ctx.lineWidth = Math.max(1, s * 0.022);
      ctx.beginPath();
      ctx.ellipse(-0.14 * s, -0.09 * s, 0.18 * s, 0.09 * s, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(196, 181, 253, 0.56)';
      ctx.beginPath();
      ctx.ellipse(-0.11 * s, 0.05 * s, 0.13 * s, 0.07 * s, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (acc.id === 'acc_angel_wings') {
      ctx.translate(bx, by);
      ctx.rotate(-0.1 + flap * 0.7);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = c3;
      ctx.lineWidth = Math.max(1, s * 0.024);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse((-0.15 + i * 0.02) * s, (-0.08 + i * 0.065) * s, (0.17 - i * 0.025) * s, 0.055 * s, -0.25 + i * 0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (acc.id === 'acc_mech_wings') {
      ctx.translate(bx, by);
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.rotate(-0.42 + i * 0.26 + flap * 0.5);
        ctx.fillStyle = i % 2 === 0 ? c2 : c3;
        roundCapsule(ctx, -0.28 * s, -0.025 * s, 0.22 * s, 0.048 * s, 0.024 * s);
        ctx.fill();
        ctx.restore();
      }
    } else if (acc.id === 'acc_surfboard' && !isSeated) {
      ctx.translate(bx - 0.03 * s, by);
      ctx.rotate(-0.55);
      const g = ctx.createLinearGradient(0, -0.28 * s, 0, 0.28 * s);
      g.addColorStop(0, c1);
      g.addColorStop(1, c3);
      ctx.fillStyle = g;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.1, s * 0.025);
      ctx.beginPath();
      ctx.ellipse(0, 0, 0.085 * s, 0.28 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if ((acc.id === 'acc_salted_fish_bag' || acc.id === 'acc_tote_canvas' || acc.id === 'acc_jetpack') && !isSeated) {
      ctx.translate(bx, by + 0.03 * s);
      ctx.fillStyle = acc.id === 'acc_salted_fish_bag' ? '#93c5fd' : (acc.id === 'acc_jetpack' ? '#e2e8f0' : '#d6c7b2');
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = Math.max(1, s * 0.022);
      roundCapsule(ctx, -0.10 * s, -0.10 * s, 0.14 * s, 0.19 * s, 0.05 * s);
      ctx.fill();
      ctx.stroke();
      if (acc.id === 'acc_jetpack') {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.78)';
        ctx.beginPath();
        ctx.ellipse(-0.03 * s, 0.13 * s, 0.04 * s, (0.06 + Math.abs(flap) * 0.4) * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (acc.id === 'acc_dino_tail' && !isSeated) {
      ctx.fillStyle = c1;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = Math.max(1, s * 0.022);
      ctx.beginPath();
      ctx.moveTo(-0.14 * s, -0.24 * s);
      ctx.quadraticCurveTo(-0.38 * s, (-0.18 + flap * 0.8) * s, -0.34 * s, (-0.33 + flap) * s);
      ctx.quadraticCurveTo(-0.24 * s, -0.34 * s, -0.14 * s, -0.31 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (acc.id === 'acc_floating_ribbons' || acc.id === 'acc_worldtree_aura') {
      ctx.strokeStyle = c3;
      ctx.lineWidth = Math.max(1.4, s * 0.032);
      ctx.globalAlpha *= 0.85;
      ctx.beginPath();
      ctx.arc(0, isSeated ? -0.66 * s : -0.52 * s, 0.30 * s, Math.PI * 0.82, Math.PI * 2.18);
      ctx.stroke();
      for (let k = 0; k < 3; k++) {
        const a = t * 2.1 + k * 2.09;
        const ox = Math.cos(a) * 0.31 * s;
        const oy = (isSeated ? -0.66 * s : -0.50 * s) + Math.sin(a) * 0.12 * s;
        ctx.fillStyle = k % 2 === 0 ? c3 : '#6ee7b7';
        ctx.beginPath();
        ctx.arc(ox, oy, 0.032 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  const COAXIAL_RIG = Object.freeze({
    torsoCx: 0,
    headCx: 0,
    hatHx: 0,
    neckNx: 0,
  });

  function drawTorsoCoatSmooth(ctx, s, app, isSeated, armSwing = 0) {
    const top = PART_BY_ID.get(app.topId) || TOP_CATALOG[0];
    const c1 = app.colors?.primary || '#2563eb';
    const c2 = app.colors?.secondary || '#93c5fd';
    const c3 = app.colors?.accent || '#fde047';
    const style = top.style || 'hoodie';

    const topY = isSeated ? -0.60 * s : -0.53 * s;
    const isLong = !isSeated && (style === 'hanfu' || style === 'gown' || style === 'trench' || style === 'royal_cape' || style === 'fur_cape' || style === 'ruqun' || style === 'qipao');
    const botY = isSeated ? -0.28 * s : (isLong ? -0.11 * s : -0.19 * s);
    const bodyH = botY - topY;
    const isRoundMascot = !isSeated && (style === 'mascot_round' || style === 'boba_suit');
    const bodyW = isRoundMascot ? 0.54 * s : (isSeated ? 0.40 * s : 0.44 * s);
    const cx = COAXIAL_RIG.torsoCx;
    const leftX = cx - bodyW * 0.5;

    ctx.save();
    const grad = ctx.createLinearGradient(leftX, topY, leftX + bodyW, botY);
    grad.addColorStop(0, c1);
    grad.addColorStop(1, style === 'aloha' || style === 'ruqun' || style === 'gown' ? c2 : c1);

    ctx.fillStyle = grad;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.62)';
    ctx.lineWidth = Math.max(1.2, s * 0.025);

    if (isRoundMascot) {
      ctx.beginPath();
      ctx.ellipse(cx, topY + bodyH * 0.52, bodyW * 0.52, bodyH * 0.54, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c2;
      ctx.beginPath();
      ctx.ellipse(cx + 0.02 * s, topY + bodyH * 0.55, bodyW * 0.30, bodyH * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      if (style === 'boba_suit') {
        ctx.fillStyle = '#29170a';
        for (let p = -1; p <= 1; p++) {
          ctx.beginPath();
          ctx.arc(cx + p * 0.07 * s, botY - 0.05 * s, 0.026 * s, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      // Symmetric coaxial left & right sleeves with natural walk swing
      if (!isSeated) {
        const sw = Number(armSwing) || 0;
        ctx.save();
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(leftX - 0.015 * s - sw * 0.025 * s, topY + bodyH * 0.36, 0.068 * s, bodyH * 0.34, 0.22 + sw * 0.16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(leftX + bodyW + 0.015 * s + sw * 0.025 * s, topY + bodyH * 0.36, 0.068 * s, bodyH * 0.34, -0.22 + sw * 0.16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      roundCapsule(ctx, leftX, topY, bodyW, bodyH, isLong ? 0.11 * s : 0.10 * s);
      ctx.fill();
      ctx.stroke();

      // Soft inner cloth highlight rim
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.lineWidth = Math.max(1, s * 0.018);
      roundCapsule(ctx, leftX + 0.025 * s, topY + 0.02 * s, bodyW - 0.05 * s, bodyH - 0.04 * s, 0.08 * s);
      ctx.stroke();
      ctx.restore();

      // Collar, lapels, cross-hanfu sash, cape trim, or overalls details centered on cx = 0
      if (style === 'hanfu' || style === 'ruqun' || style === 'kebaya') {
        ctx.strokeStyle = c2;
        ctx.lineWidth = Math.max(1.6, s * 0.042);
        ctx.beginPath();
        ctx.moveTo(cx - 0.10 * s, topY + 0.02 * s);
        ctx.lineTo(cx + 0.05 * s, topY + bodyH * 0.45);
        ctx.moveTo(cx + 0.10 * s, topY + 0.02 * s);
        ctx.lineTo(cx - 0.02 * s, topY + bodyH * 0.32);
        ctx.stroke();
        ctx.fillStyle = c3;
        roundCapsule(ctx, leftX + 0.02 * s, topY + bodyH * 0.42, bodyW - 0.04 * s, 0.055 * s, 0.025 * s);
        ctx.fill();
      } else if (style === 'blazer' || style === 'trench' || style === 'pilot') {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(cx - 0.065 * s, topY + 0.01 * s);
        ctx.lineTo(cx + 0.075 * s, topY + 0.01 * s);
        ctx.lineTo(cx + 0.01 * s, topY + bodyH * 0.44);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = c3;
        roundCapsule(ctx, cx - 0.01 * s, topY + 0.04 * s, 0.038 * s, bodyH * 0.34, 0.018 * s);
        ctx.fill();
      } else if (style === 'fur_cape' || style === 'royal_cape' || style === 'cloak_suit' || style === 'leaf_cape') {
        ctx.fillStyle = style === 'fur_cape' ? '#ffffff' : c2;
        ctx.strokeStyle = c3;
        ctx.lineWidth = Math.max(1, s * 0.022);
        ctx.beginPath();
        ctx.ellipse(cx, topY + 0.045 * s, bodyW * 0.55, 0.065 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (style === 'apron' || style === 'overalls') {
        ctx.fillStyle = c2;
        roundCapsule(ctx, cx - 0.12 * s, topY + 0.07 * s, 0.24 * s, bodyH - 0.10 * s, 0.05 * s);
        ctx.fill();
      } else {
        // Cute bear-ears emblem + centered kangaroo pocket arc + drawstring aglets
        ctx.fillStyle = c3;
        ctx.beginPath();
        ctx.arc(cx - 0.095 * s, topY + bodyH * 0.30, 0.018 * s, 0, Math.PI * 2);
        ctx.arc(cx - 0.045 * s, topY + bodyH * 0.30, 0.018 * s, 0, Math.PI * 2);
        ctx.arc(cx - 0.07 * s, topY + bodyH * 0.34, 0.034 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.26)';
        ctx.lineWidth = Math.max(1, s * 0.018);
        ctx.beginPath();
        ctx.arc(cx, topY + bodyH * 0.86, 0.12 * s, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.1, s * 0.022);
        ctx.beginPath();
        ctx.moveTo(cx - 0.03 * s, topY + 0.02 * s);
        ctx.lineTo(cx - 0.03 * s, topY + 0.11 * s);
        ctx.moveTo(cx + 0.03 * s, topY + 0.02 * s);
        ctx.lineTo(cx + 0.03 * s, topY + 0.11 * s);
        ctx.stroke();
      }
    }

    // Seated typing extended front sleeves (gentle keystroke animation via armSwing)
    if (isSeated) {
      const keyTap = Number(armSwing) || 0;
      ctx.fillStyle = c1;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = Math.max(1, s * 0.022);
      roundCapsule(ctx, cx + 0.02 * s, topY + 0.07 * s - keyTap * 0.018 * s, 0.21 * s, 0.088 * s, 0.042 * s);
      ctx.fill();
      ctx.stroke();
      roundCapsule(ctx, cx + 0.05 * s, topY + 0.12 * s + keyTap * 0.018 * s, 0.22 * s, 0.092 * s, 0.044 * s);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawHeadwearSmooth(ctx, s, app, isSeated) {
    const head = PART_BY_ID.get(app.headId) || HEADWEAR_CATALOG[0];
    if (!head || head.shape === 'none') return;
    const c1 = app.colors?.primary || '#2563eb';
    const c2 = app.colors?.secondary || '#93c5fd';
    const c3 = app.colors?.accent || '#fde047';

    const hx = COAXIAL_RIG.hatHx;
    const hy = isSeated ? -0.95 * s : -0.90 * s;
    const sh = head.shape;

    ctx.save();
    ctx.translate(hx, hy);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.lineWidth = Math.max(1.2, s * 0.025);

    if (sh === 'beret') {
      ctx.rotate(-0.12);
      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.ellipse(0, -0.01 * s, 0.24 * s, 0.095 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c3;
      ctx.beginPath();
      ctx.arc(0, -0.10 * s, 0.025 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (sh === 'cap' || sh === 'captain_cap') {
      ctx.fillStyle = sh === 'captain_cap' ? '#ffffff' : c1;
      ctx.beginPath();
      ctx.arc(0, 0.02 * s, 0.215 * s, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = sh === 'captain_cap' ? '#0f172a' : c2;
      roundCapsule(ctx, 0.04 * s, -0.01 * s, 0.24 * s, 0.052 * s, 0.026 * s);
      ctx.fill();
      ctx.stroke();
      if (sh === 'captain_cap') {
        ctx.fillStyle = c3;
        ctx.beginPath();
        ctx.arc(0.02 * s, -0.08 * s, 0.035 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (sh === 'headphones') {
      ctx.strokeStyle = c2;
      ctx.lineWidth = Math.max(2.2, s * 0.052);
      ctx.beginPath();
      ctx.arc(0, 0.15 * s, 0.245 * s, Math.PI * 1.06, Math.PI * 1.94);
      ctx.stroke();
      ctx.fillStyle = c1;
      ctx.strokeStyle = c3;
      ctx.lineWidth = Math.max(1.1, s * 0.024);
      [-0.215 * s, 0.215 * s].forEach(ex => {
        ctx.beginPath();
        ctx.ellipse(ex, 0.17 * s, 0.058 * s, 0.085 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    } else if (sh === 'wizard_hat') {
      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.ellipse(0, 0.02 * s, 0.30 * s, 0.06 * s, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-0.17 * s, 0.01 * s);
      ctx.quadraticCurveTo(-0.04 * s, -0.32 * s, -0.18 * s, -0.28 * s);
      ctx.quadraticCurveTo(0.06 * s, -0.22 * s, 0.17 * s, 0.01 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c3;
      roundCapsule(ctx, -0.15 * s, -0.03 * s, 0.30 * s, 0.04 * s, 0.02 * s);
      ctx.fill();
    } else if (sh === 'sunhat' || sh === 'bamboo_hat') {
      ctx.fillStyle = sh === 'bamboo_hat' ? '#d6b37c' : '#fde68a';
      ctx.beginPath();
      ctx.ellipse(0, 0.02 * s, 0.33 * s, 0.068 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      if (sh === 'bamboo_hat') {
        ctx.moveTo(-0.28 * s, 0.02 * s);
        ctx.quadraticCurveTo(0, -0.22 * s, 0.28 * s, 0.02 * s);
      } else {
        ctx.arc(0, 0.02 * s, 0.18 * s, Math.PI, 0);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c1;
      roundCapsule(ctx, -0.17 * s, -0.02 * s, 0.34 * s, 0.038 * s, 0.019 * s);
      ctx.fill();
    } else if (sh === 'royal_crown' || sh === 'lotus_crown' || sh === 'elf_wreath') {
      if (sh === 'elf_wreath') {
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = Math.max(2.2, s * 0.05);
        ctx.beginPath();
        ctx.ellipse(0, 0.03 * s, 0.23 * s, 0.055 * s, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = c3;
        for (let k = -2; k <= 2; k++) {
          ctx.beginPath();
          ctx.arc(k * 0.08 * s, 0.03 * s, 0.026 * s, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.moveTo(-0.16 * s, 0.02 * s);
        ctx.lineTo(-0.18 * s, -0.11 * s);
        ctx.lineTo(-0.08 * s, -0.04 * s);
        ctx.lineTo(0, -0.16 * s);
        ctx.lineTo(0.08 * s, -0.04 * s);
        ctx.lineTo(0.18 * s, -0.11 * s);
        ctx.lineTo(0.16 * s, 0.02 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.arc(0, -0.06 * s, 0.032 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (sh === 'goose_hood' || sh === 'dino_hood' || sh === 'bear_hood' || sh === 'lion_hood' || sh === 'durian_hat') {
      ctx.fillStyle = sh === 'goose_hood' ? '#ffffff' : (sh === 'durian_hat' ? '#84cc16' : c1);
      ctx.beginPath();
      // Cozy hood cap sitting neatly on forehead above eyes (leaves cute eyes, cheeks & smile 100% visible!)
      ctx.arc(0, -0.045 * s, 0.225 * s, Math.PI * 1.03, Math.PI * 1.97);
      ctx.quadraticCurveTo(0, -0.085 * s, -0.224 * s, -0.065 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (sh === 'goose_hood') {
        ctx.fillStyle = '#f97316';
        roundCapsule(ctx, 0.12 * s, -0.05 * s, 0.15 * s, 0.065 * s, 0.032 * s);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(0.07 * s, -0.08 * s, 0.024 * s, 0, Math.PI * 2);
        ctx.fill();
      } else if (sh === 'bear_hood' || sh === 'lion_hood') {
        ctx.fillStyle = sh === 'lion_hood' ? c3 : c1;
        ctx.beginPath();
        ctx.arc(-0.13 * s, -0.12 * s, 0.068 * s, 0, Math.PI * 2);
        ctx.arc(0.13 * s, -0.12 * s, 0.068 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = sh === 'lion_hood' ? '#ef4444' : c2;
        ctx.beginPath();
        ctx.arc(-0.13 * s, -0.12 * s, 0.035 * s, 0, Math.PI * 2);
        ctx.arc(0.13 * s, -0.12 * s, 0.035 * s, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = c3;
        for (let k = -1.5; k <= 1.5; k += 1) {
          ctx.beginPath();
          ctx.arc(k * 0.075 * s, -0.15 * s, 0.04 * s, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (sh === 'boba_crown' || sh === 'chef_hat' || sh === 'citrus_top') {
      if (sh === 'citrus_top') {
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.ellipse(0, -0.05 * s, 0.095 * s, 0.08 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.ellipse(0.04 * s, -0.13 * s, 0.045 * s, 0.022 * s, -0.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#fffbeb';
        ctx.beginPath();
        ctx.arc(-0.08 * s, -0.05 * s, 0.09 * s, 0, Math.PI * 2);
        ctx.arc(0.08 * s, -0.05 * s, 0.09 * s, 0, Math.PI * 2);
        ctx.arc(0, -0.10 * s, 0.105 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (sh === 'boba_crown') {
          ctx.save();
          ctx.rotate(0.32);
          ctx.fillStyle = c1;
          roundCapsule(ctx, 0.04 * s, -0.26 * s, 0.052 * s, 0.18 * s, 0.02 * s);
          ctx.fill();
          ctx.restore();
        }
      }
    } else if (sh === 'astro_helmet' || sh === 'cyber_visor') {
      if (sh === 'astro_helmet') {
        ctx.fillStyle = 'rgba(186, 230, 253, 0.34)';
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = Math.max(1.6, s * 0.036);
        ctx.beginPath();
        ctx.arc(0, 0.16 * s, 0.27 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(34, 211, 238, 0.78)';
        ctx.strokeStyle = c3;
        roundCapsule(ctx, -0.105 * s, 0.125 * s, 0.28 * s, 0.072 * s, 0.035 * s);
        ctx.fill();
        ctx.stroke();
      }
    } else {
      // hairpin, scholar, beanie
      ctx.fillStyle = sh === 'hairpin' ? '#1e293b' : c1;
      ctx.beginPath();
      ctx.ellipse(0, -0.02 * s, sh === 'hairpin' ? 0.11 * s : 0.20 * s, 0.085 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = sh === 'hairpin' ? '#5eead4' : c3;
      ctx.lineWidth = Math.max(1.8, s * 0.036);
      ctx.beginPath();
      ctx.moveTo(-0.17 * s, -0.03 * s);
      ctx.lineTo(0.17 * s, -0.06 * s);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFrontAccessorySmooth(ctx, s, app, t, isSeated) {
    const acc = PART_BY_ID.get(app.accId) || ACCESSORY_CATALOG[0];
    if (!acc || acc.slot === 'none' || acc.slot === 'wings' || acc.slot === 'back' || acc.slot === 'aura') return;
    const c1 = app.colors?.primary || '#2563eb';
    const c3 = app.colors?.accent || '#fde047';

    ctx.save();
    if (acc.slot === 'face') {
      const gy = isSeated ? -0.79 * s : -0.74 * s;
      const dark = acc.id === 'acc_sunglasses';
      ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(224, 242, 254, 0.44)';
      ctx.strokeStyle = dark ? c3 : '#fbbf24';
      ctx.lineWidth = Math.max(1.15, s * 0.025);
      // Left & right frames strictly aligned over coaxial starry eyes (-0.055*s & +0.125*s)
      roundCapsule(ctx, -0.105 * s, gy - 0.035 * s, 0.10 * s, 0.068 * s, 0.03 * s);
      ctx.fill();
      ctx.stroke();
      roundCapsule(ctx, 0.075 * s, gy - 0.035 * s, 0.10 * s, 0.068 * s, 0.03 * s);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-0.005 * s, gy - 0.004 * s);
      ctx.lineTo(0.075 * s, gy - 0.004 * s);
      ctx.stroke();
    } else if (acc.slot === 'neck') {
      const nx = COAXIAL_RIG.neckNx;
      const ny = isSeated ? -0.60 * s : -0.53 * s;
      if (acc.id === 'acc_plaid_scarf') {
        ctx.fillStyle = c3;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)';
        ctx.lineWidth = Math.max(1, s * 0.02);
        roundCapsule(ctx, nx - 0.17 * s, ny - 0.03 * s, 0.34 * s, 0.075 * s, 0.036 * s);
        ctx.fill();
        ctx.stroke();
        roundCapsule(ctx, nx + 0.05 * s, ny + 0.02 * s, 0.075 * s, 0.15 * s, 0.032 * s);
        ctx.fill();
        ctx.stroke();
      } else {
        // Detailed lanyard strap + miniature ID card centered around nx = 0
        ctx.strokeStyle = '#93c5fd';
        ctx.lineWidth = Math.max(1.1, s * 0.02);
        ctx.beginPath();
        ctx.moveTo(nx - 0.065 * s, ny + 0.01 * s);
        ctx.lineTo(nx + 0.02 * s, ny + 0.13 * s);
        ctx.lineTo(nx + 0.085 * s, ny + 0.01 * s);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
        ctx.lineWidth = Math.max(1, s * 0.018);
        roundCapsule(ctx, nx - 0.02 * s, ny + 0.12 * s, 0.082 * s, 0.105 * s, 0.022 * s);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#38bdf8';
        roundCapsule(ctx, nx - 0.009 * s, ny + 0.134 * s, 0.06 * s, 0.032 * s, 0.012 * s);
        ctx.fill();
      }
    } else if (acc.slot === 'shoulder') {
      const sx = -0.10 * s;
      const sy = isSeated ? -0.63 * s : -0.56 * s;
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1, s * 0.02);
      ctx.beginPath();
      ctx.arc(sx, sy, 0.065 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (acc.slot === 'hand' && !isSeated) {
      const px = 0.285 * s;
      const py = -0.37 * s + Math.sin(t * 3.5) * 0.015 * s;
      ctx.translate(px, py);
      if (acc.id === 'acc_iced_kopi' || acc.id === 'acc_boba_jumbo') {
        ctx.fillStyle = acc.id === 'acc_boba_jumbo' ? '#fde68a' : '#d97706';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.2, s * 0.025);
        roundCapsule(ctx, -0.065 * s, -0.075 * s, 0.13 * s, 0.165 * s, 0.036 * s);
        ctx.fill();
        ctx.stroke();
        // Cream dome & boba pearls
        ctx.fillStyle = '#fffbeb';
        ctx.beginPath();
        ctx.arc(0, -0.075 * s, 0.058 * s, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#451a03';
        for (let b = -1; b <= 1; b++) {
          ctx.beginPath();
          ctx.arc(b * 0.028 * s, 0.055 * s, 0.014 * s, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = Math.max(1.5, s * 0.028);
        ctx.beginPath();
        ctx.moveTo(0.01 * s, -0.09 * s);
        ctx.lineTo(0.04 * s, -0.18 * s);
        ctx.stroke();
      } else if (acc.id === 'acc_folding_fan') {
        ctx.fillStyle = '#fef3c7';
        ctx.strokeStyle = c1;
        ctx.lineWidth = Math.max(1.2, s * 0.024);
        ctx.beginPath();
        ctx.moveTo(0, 0.04 * s);
        ctx.arc(0, 0.04 * s, 0.18 * s, -Math.PI * 0.88, -Math.PI * 0.12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(180, 83, 9, 0.45)';
        ctx.lineWidth = Math.max(0.9, s * 0.015);
        for (let r = -2; r <= 2; r++) {
          const ra = -Math.PI * 0.5 + r * 0.24;
          ctx.beginPath();
          ctx.moveTo(0, 0.04 * s);
          ctx.lineTo(Math.cos(ra) * 0.16 * s, 0.04 * s + Math.sin(ra) * 0.16 * s);
          ctx.stroke();
        }
      } else if (acc.id === 'acc_oil_umbrella') {
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = Math.max(1.6, s * 0.03);
        ctx.beginPath();
        ctx.moveTo(0, 0.06 * s);
        ctx.lineTo(0.04 * s, -0.44 * s);
        ctx.stroke();
        ctx.fillStyle = c2Or(app.colors?.secondary, '#bae6fd');
        ctx.strokeStyle = c1;
        ctx.beginPath();
        ctx.ellipse(0.04 * s, -0.44 * s, 0.25 * s, 0.08 * s, 0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (acc.id === 'acc_lantern_warm') {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.32)';
        ctx.beginPath();
        ctx.arc(0, 0.05 * s, 0.14 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fb923c';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = Math.max(1.1, s * 0.024);
        ctx.beginPath();
        ctx.ellipse(0, 0.05 * s, 0.065 * s, 0.085 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        // star_wand, sparkle_wand, bamboo_scroll
        ctx.strokeStyle = acc.id === 'acc_bamboo_scroll' ? '#22c55e' : '#fbbf24';
        ctx.lineWidth = Math.max(1.9, s * 0.036);
        ctx.beginPath();
        ctx.moveTo(-0.02 * s, 0.10 * s);
        ctx.lineTo(0.06 * s, -0.22 * s);
        ctx.stroke();
        drawFourPointStarSmooth(ctx, 0.06 * s, -0.24 * s, 0.085 * s, 0.028 * s, c3);
      }
    }
    ctx.restore();
  }

  function c2Or(val, fb) {
    return val || fb;
  }

  let lastLocalWorldRenderMs = 0;

  function renderEquippedOverlay(ctx, x, y, size, opts = {}) {
    if (!ctx) return;
    const app = resolveAppearanceFromInput(opts.outfit || null, opts);
    if (!app) return;

    const pose = opts.pose || 'walk';
    if (pose !== 'mirror' && !opts.isLivePeer && !opts.coworkerId) {
      lastLocalWorldRenderMs = typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();
    }
    const isSeated = pose === 'seated';
    const s = Math.max(16, Number(size) || (isSeated ? 58 : 52));
    const bob = Number(opts.bob) || 0;
    const t = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;

    // Unified coaxial facing semantics: >= 0 (+1) faces RIGHT (+X), < 0 (-1) faces LEFT (-X)
    const rawFacing = opts.facing != null ? Number(opts.facing) : (opts.flip != null ? Number(opts.flip) : 1);
    const dirX = rawFacing < 0 ? -1 : 1;
    const anchorY = Math.round(y);
    const angle = Number(opts.angle) || 0;
    const perspScaleX = pose === 'mirror' && angle ? Math.max(0.76, Math.abs(Math.cos(angle * 0.5))) : 1;
    const walkSwing = !isSeated && pose === 'walk' ? Math.sin(Number(opts.walkPhase) || t * 8.2) : (isSeated ? Math.sin(t * 9.5) : 0);

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (opts.alpha != null) ctx.globalAlpha *= Number(opts.alpha);

    ctx.translate(Math.round(x), anchorY - bob);

    if (pose === 'mirror') {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, -1, 0.42 * s, 0.13 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.scale(dirX * perspScaleX, 1);

    const layer = opts.layer || 'all';
    if (layer === 'all' || layer === 'back') {
      drawBackAccessorySmooth(ctx, s, app, t, isSeated);
    }
    if (layer === 'all' || layer === 'front') {
      drawTorsoCoatSmooth(ctx, s, app, isSeated, walkSwing);
      drawHeadwearSmooth(ctx, s, app, isSeated);
      drawFrontAccessorySmooth(ctx, s, app, t, isSeated);
    }
    ctx.restore();
  }

  const DEFAULT_AVATAR_SPECIES_LIST = Object.freeze([
    Object.freeze({ id: 'otter',       icon: '🦦', name: '小水獭',       label: '🦦 小水獭' }),
    Object.freeze({ id: 'capybara',    icon: '🦫', name: '卡皮巴拉',     label: '🦫 卡皮巴拉' }),
    Object.freeze({ id: 'fox',         icon: '🦊', name: '青丘灵狐',     label: '🦊 青丘灵狐' }),
    Object.freeze({ id: 'rat',         icon: '🐭', name: '生肖·机灵鼠',  label: '🐭 生肖·机灵鼠' }),
    Object.freeze({ id: 'ox',          icon: '🐮', name: '生肖·奶香牛',  label: '🐮 生肖·奶香牛' }),
    Object.freeze({ id: 'tiger',       icon: '🐯', name: '生肖·威风虎',  label: '🐯 生肖·威风虎' }),
    Object.freeze({ id: 'bunny',       icon: '🐰', name: '生肖·玉兔',    label: '🐰 生肖·玉兔' }),
    Object.freeze({ id: 'dragon',      icon: '🐲', name: '生肖·碧海龙',  label: '🐲 生肖·碧海龙' }),
    Object.freeze({ id: 'snake',       icon: '🐍', name: '生肖·白素蛇',  label: '🐍 生肖·白素蛇' }),
    Object.freeze({ id: 'horse',       icon: '🐴', name: '生肖·追风马',  label: '🐴 生肖·追风马' }),
    Object.freeze({ id: 'goat',        icon: '🐑', name: '生肖·云朵羊',  label: '🐑 生肖·云朵羊' }),
    Object.freeze({ id: 'monkey',      icon: '🐵', name: '生肖·齐天猴',  label: '🐵 生肖·齐天猴' }),
    Object.freeze({ id: 'rooster',     icon: '🐔', name: '生肖·晨曦鸡',  label: '🐔 生肖·晨曦鸡' }),
    Object.freeze({ id: 'shiba',       icon: '🐕', name: '生肖·元气柴犬', label: '🐕 生肖·元气柴犬' }),
    Object.freeze({ id: 'pig',         icon: '🐷', name: '生肖·福气猪',  label: '🐷 生肖·福气猪' }),
    Object.freeze({ id: 'redpanda',    icon: '🐾', name: '小熊猫',       label: '🐾 小熊猫' }),
    Object.freeze({ id: 'cat',         icon: '🐱', name: '奶糖三花猫',   label: '🐱 奶糖三花猫' }),
    Object.freeze({ id: 'corgi',       icon: '🐶', name: '短腿柯基',     label: '🐶 短腿柯基' }),
    Object.freeze({ id: 'goose',       icon: '🦢', name: '大白鹅',       label: '🦢 大白鹅' }),
    Object.freeze({ id: 'nailong',     icon: '🦕', name: '软萌小奶龙',   label: '🦕 软萌小奶龙' }),
    Object.freeze({ id: 'cloudspirit', icon: '☁️', name: '棉花糖云团',   label: '☁️ 棉花糖云团' }),
  ]);

  const SPECIES_FUR_PALETTE = Object.freeze({
    otter:       { main: '#8c5e3c', shade: '#6f472b', muzzle: '#f5dec3', ear: '#6f472b', innerEar: '#f9a8d4', nose: '#3b2314' },
    capybara:    { main: '#a16207', shade: '#713f12', muzzle: '#e7d5c4', ear: '#713f12', innerEar: '#fcd34d', nose: '#3b2314' },
    fox:         { main: '#f97316', shade: '#c2410c', muzzle: '#fffbeb', ear: '#ea580c', innerEar: '#fef3c7', nose: '#291d16' },
    rat:         { main: '#94a3b8', shade: '#64748b', muzzle: '#f8fafc', ear: '#94a3b8', innerEar: '#fda4af', nose: '#f472b6' },
    ox:          { main: '#fffbeb', shade: '#fde68a', muzzle: '#fda4af', ear: '#f59e0b', innerEar: '#fda4af', nose: '#881337' },
    tiger:       { main: '#fb923c', shade: '#ea580c', muzzle: '#fff7ed', ear: '#ea580c', innerEar: '#fed7aa', nose: '#291d16' },
    dragon:      { main: '#38bdf8', shade: '#0284c7', muzzle: '#e0f2fe', ear: '#f59e0b', innerEar: '#bae6fd', nose: '#0369a1' },
    snake:       { main: '#a7f3d0', shade: '#34d399', muzzle: '#ecfdf5', ear: '#facc15', innerEar: '#d1fae5', nose: '#065f46' },
    horse:       { main: '#b45309', shade: '#78350f', muzzle: '#fef3c7', ear: '#78350f', innerEar: '#fde68a', nose: '#292524' },
    goat:        { main: '#fffbeb', shade: '#e7e5e4', muzzle: '#ffffff', ear: '#d97706', innerEar: '#fbcfe8', nose: '#78350f' },
    monkey:      { main: '#92400e', shade: '#78350f', muzzle: '#fde68a', ear: '#92400e', innerEar: '#fdba74', nose: '#451a03' },
    rooster:     { main: '#fde047', shade: '#eab308', muzzle: '#fef9c3', ear: '#ef4444', innerEar: '#dc2626', nose: '#f97316' },
    shiba:       { main: '#d97706', shade: '#b45309', muzzle: '#fef3c7', ear: '#b45309', innerEar: '#fde68a', nose: '#291d16' },
    pig:         { main: '#fbcfe8', shade: '#f472b6', muzzle: '#fda4af', ear: '#f472b6', innerEar: '#ec4899', nose: '#be185d' },
    redpanda:    { main: '#c2410c', shade: '#7c2d12', muzzle: '#ffedd5', ear: '#431407', innerEar: '#fed7aa', nose: '#291d16' },
    cat:         { main: '#f8fafc', shade: '#e2e8f0', muzzle: '#fffbeb', ear: '#fb923c', innerEar: '#fbcfe8', nose: '#ec4899' },
    bunny:       { main: '#fff7ed', shade: '#fed7aa', muzzle: '#ffffff', ear: '#fbcfe8', innerEar: '#f472b6', nose: '#f472b6' },
    corgi:       { main: '#f59e0b', shade: '#d97706', muzzle: '#ffffff', ear: '#d97706', innerEar: '#fbcfe8', nose: '#291d16' },
    goose:       { main: '#ffffff', shade: '#e2e8f0', muzzle: '#fb923c', ear: '#f1f5f9', innerEar: '#fed7aa', nose: '#ea580c', feet: '#f97316' },
    nailong:     { main: '#fde047', shade: '#eab308', muzzle: '#fef9c3', ear: '#f59e0b', innerEar: '#fb923c', nose: '#ca8a04' },
    cloudspirit: { main: '#f0f9ff', shade: '#bae6fd', muzzle: '#ffffff', ear: '#e0f2fe', innerEar: '#fbcfe8', nose: '#f472b6' },
  });

  let localFallbackAvatarSpecies = 'otter';

  function mapRawStringToSpecies(rawStr) {
    const raw = String(rawStr || '').trim().toLowerCase();
    if (!raw) return '';
    if (SPECIES_FUR_PALETTE[raw]) return raw;
    if (raw.includes('fox') || raw.includes('狐')) return 'fox';
    if (raw.includes('rat') || raw.includes('mouse') || raw.includes('鼠')) return 'rat';
    if (raw.includes('ox') || raw.includes('cow') || raw.includes('牛')) return 'ox';
    if (raw.includes('tiger') || raw.includes('虎')) return 'tiger';
    if (raw.includes('nailong') || raw.includes('奶龙') || raw.includes('dino')) return 'nailong';
    if (raw.includes('dragon') || raw.includes('青龙') || raw.includes('辰龙')) return 'dragon';
    if (raw.includes('snake') || raw.includes('蛇')) return 'snake';
    if (raw.includes('horse') || raw.includes('马')) return 'horse';
    if (raw.includes('goat') || raw.includes('sheep') || raw.includes('羊')) return 'goat';
    if (raw.includes('monkey') || raw.includes('猴')) return 'monkey';
    if (raw.includes('rooster') || raw.includes('chick') || raw.includes('鸡')) return 'rooster';
    if (raw.includes('pig') || raw.includes('猪')) return 'pig';
    if (raw.includes('corgi') || raw.includes('柯')) return 'corgi';
    if (raw.includes('shiba') || raw.includes('柴') || raw.includes('犬')) return 'shiba';
    if (raw.includes('goose') || raw.includes('鹅') || raw.includes('duck')) return 'goose';
    if (raw.includes('cloud') || raw.includes('棉花糖')) return 'cloudspirit';
    if (raw.includes('cat') || raw.includes('猫')) return 'cat';
    if (raw.includes('panda') || raw.includes('熊')) return 'redpanda';
    if (raw.includes('capy') || raw.includes('豚') || raw.includes('巴拉')) return 'capybara';
    if (raw.includes('bunny') || raw.includes('rabbit') || raw.includes('兔')) return 'bunny';
    if (raw.includes('otter') || raw.includes('獭')) return 'otter';
    return '';
  }

  function getPlayerAvatarSpecies() {
    const ds = getDS();
    const candidate = (ds && ds.state && ds.state.avatarSpecies)
      || (ds && ds.raw && ds.raw.avatarSpecies)
      || localFallbackAvatarSpecies
      || 'otter';
    return mapRawStringToSpecies(candidate) || 'otter';
  }

  function stripLeadingSpeciesIcon(rawName, icon) {
    let s = String(rawName || '').trim();
    if (icon && s.startsWith(icon)) {
      s = s.slice(icon.length).trim();
    }
    s = s.replace(/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F\u200D\s]+/u, '').trim();
    return s || String(rawName || '').trim();
  }

  function getAvatarSpeciesCatalog() {
    const ds = getDS();
    if (ds && Array.isArray(ds.AVATAR_SPECIES_LIST) && ds.AVATAR_SPECIES_LIST.length > 0) {
      return ds.AVATAR_SPECIES_LIST.map(item => {
        const sid = mapRawStringToSpecies(item && (item.id || item.key || item.species)) || 'otter';
        const fallback = DEFAULT_AVATAR_SPECIES_LIST.find(d => d.id === sid) || DEFAULT_AVATAR_SPECIES_LIST[0];
        const icon = String((item && item.icon) || fallback.icon).trim();
        const rawName = String((item && (item.name || item.shortZh || item.title || item.zhName)) || fallback.name);
        const name = stripLeadingSpeciesIcon(rawName, icon) || fallback.name;
        return {
          id: sid,
          icon,
          name,
          label: `${icon} ${name}`,
        };
      });
    }
    return DEFAULT_AVATAR_SPECIES_LIST.slice();
  }

  function selectAvatarSpecies(speciesId, opts = {}) {
    const cleanId = mapRawStringToSpecies(speciesId) || 'otter';
    localFallbackAvatarSpecies = cleanId;
    const ds = getDS();
    let coreHandled = false;
    if (ds && typeof ds.setAvatarSpecies === 'function') {
      try {
        const cRes = ds.setAvatarSpecies(cleanId);
        coreHandled = Boolean(cRes !== false && !(cRes && cRes.ok === false));
      } catch (_) {}
    }
    if (!coreHandled && ds) {
      try {
        if (typeof ds.batch === 'function') {
          ds.batch(st => { st.avatarSpecies = cleanId; });
        } else if (ds.state && typeof ds.state === 'object') {
          ds.state.avatarSpecies = cleanId;
        }
        if (ds.raw && typeof ds.raw === 'object') {
          ds.raw.avatarSpecies = cleanId;
        }
        if (typeof ds.saveNow === 'function') ds.saveNow();
      } catch (_) {}
    }
    const catalog = getAvatarSpeciesCatalog();
    const meta = catalog.find(x => x.id === cleanId) || DEFAULT_AVATAR_SPECIES_LIST[0];
    const msg = `🐾 已切换本体萌宠形象为【${meta.icon} ${meta.name}】，工位与全图小人已实时变身！`;
    if (!coreHandled && ds && typeof ds.setLiveLog === 'function' && !opts.silent) {
      try { ds.setLiveLog(msg); } catch (_) {}
    }
    const payload = { ok: true, id: cleanId, species: cleanId, icon: meta.icon, name: meta.name, label: meta.label, message: msg };
    emitWardrobeEvents('wardrobe:speciesChanged', payload);
    if (!coreHandled && ds && typeof ds.emit === 'function') {
      try { ds.emit('avatar:speciesChanged', payload); } catch (_) {}
    }
    return payload;
  }

  function rollRandomAvatarSpecies(opts = {}) {
    const ds = getDS();
    const beforeId = getPlayerAvatarSpecies();
    if (ds && typeof ds.randomizeAvatarSpecies === 'function') {
      try {
        const res = ds.randomizeAvatarSpecies();
        const pickedId = mapRawStringToSpecies(
          (res && typeof res === 'object' ? (res.id || res.species || res.avatarSpecies) : res) || getPlayerAvatarSpecies()
        ) || getPlayerAvatarSpecies();
        localFallbackAvatarSpecies = pickedId;
        const catalog = getAvatarSpeciesCatalog();
        const meta = catalog.find(x => x.id === pickedId) || DEFAULT_AVATAR_SPECIES_LIST[0];
        const msg = (res && typeof res === 'object' && res.message)
          ? sanitizeRankUiText(res.message)
          : `🎲 噗噜变身！你已随机变成可爱的【${meta.icon} ${meta.name}】啦！`;
        const payload = { ok: true, id: pickedId, species: pickedId, icon: meta.icon, name: meta.name, label: meta.label, message: msg };
        emitWardrobeEvents('wardrobe:speciesChanged', payload);
        return payload;
      } catch (_) {}
    }
    const catalog = getAvatarSpeciesCatalog();
    const pool = catalog.filter(x => x.id !== beforeId);
    const pick = (pool.length > 0 ? pool : catalog)[Math.floor(Math.random() * (pool.length > 0 ? pool.length : catalog.length))];
    const sel = selectAvatarSpecies(pick.id, { silent: true });
    const msg = `🎲 噗噜变身！你已随机变成可爱的【${sel.icon} ${sel.name}】啦！`;
    if (ds && typeof ds.setLiveLog === 'function' && !opts.silent) {
      try { ds.setLiveLog(msg); } catch (_) {}
    }
    return Object.assign({}, sel, { message: msg });
  }

  function resolveAvatarSpecies(input) {
    if (input && typeof input === 'object') {
      if (input.species) return resolveAvatarSpecies(input.species);
      if (input.avatarSpecies) return resolveAvatarSpecies(input.avatarSpecies);
      if (input.sprite) return resolveAvatarSpecies(input.sprite);
      if (input.coworkerId) return resolveCoworkerSpecies(input.coworkerId);
      return getPlayerAvatarSpecies();
    }
    const raw = String(input || '').trim().toLowerCase();
    if (!raw) return getPlayerAvatarSpecies();
    if (raw.startsWith('cw_') || raw.startsWith('d-')) return resolveCoworkerSpecies(input);
    return mapRawStringToSpecies(raw) || 'otter';
  }

  function drawSpeciesTailSmooth(ctx, s, species, fur, t, isSeated) {
    const wag = Math.sin(t * 4.2) * 0.05;
    ctx.save();
    ctx.strokeStyle = species === 'cloudspirit' ? 'rgba(56, 189, 248, 0.55)' : '#231812';
    ctx.lineWidth = Math.max(1.2, s * 0.025);
    if (isSeated) {
      ctx.fillStyle = (species === 'bunny' || species === 'goose' || species === 'cloudspirit') ? '#ffffff' : fur.ear;
      ctx.beginPath();
      ctx.ellipse(-0.18 * s, -0.32 * s, 0.08 * s, 0.05 * s, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }
    if (species === 'cloudspirit') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-0.20 * s, -0.26 * s, 0.068 * s, 0, Math.PI * 2);
      ctx.arc(-0.25 * s, -0.31 * s + wag * 0.12 * s, 0.045 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (species === 'bunny') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-0.21 * s, -0.22 * s, 0.068 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (species === 'corgi') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(-0.20 * s, -0.23 * s, 0.072 * s, 0.058 * s, 0.25 + wag, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (species === 'goose') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-0.15 * s, -0.24 * s);
      ctx.quadraticCurveTo(-0.29 * s, -0.34 * s, -0.24 * s, -0.18 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (species === 'nailong') {
      ctx.fillStyle = fur.main;
      ctx.beginPath();
      ctx.ellipse(-0.23 * s, -0.21 * s, 0.145 * s, 0.065 * s, -0.26 + wag, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fur.innerEar;
      ctx.beginPath();
      ctx.arc(-0.22 * s, -0.27 * s, 0.026 * s, 0, Math.PI * 2);
      ctx.arc(-0.28 * s, -0.24 * s, 0.022 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (species === 'capybara') {
      ctx.fillStyle = fur.ear;
      ctx.beginPath();
      ctx.arc(-0.19 * s, -0.22 * s, 0.042 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (species === 'shiba') {
      ctx.fillStyle = fur.main;
      ctx.beginPath();
      ctx.ellipse(-0.22 * s, -0.28 * s, 0.105 * s, 0.075 * s, 0.55 + wag, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fur.muzzle;
      ctx.beginPath();
      ctx.arc(-0.25 * s, -0.31 * s, 0.042 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (species === 'cat') {
      ctx.strokeStyle = fur.ear;
      ctx.lineWidth = Math.max(2.6, s * 0.062);
      ctx.beginPath();
      ctx.moveTo(-0.16 * s, -0.21 * s);
      ctx.bezierCurveTo(-0.31 * s, -0.22 * s, -0.33 * s, -0.36 * s, (-0.25 + wag) * s, -0.40 * s);
      ctx.stroke();
    } else {
      ctx.fillStyle = species === 'redpanda' ? fur.main : fur.ear;
      ctx.beginPath();
      ctx.ellipse(-0.22 * s, -0.20 * s, 0.16 * s, 0.068 * s, -0.24 + wag, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (species === 'redpanda') {
        ctx.fillStyle = fur.muzzle;
        ctx.beginPath();
        ctx.arc(-0.27 * s, -0.19 * s, 0.036 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawSpeciesHeadSmooth(ctx, s, species, fur, headOpts = {}) {
    const isSeated = Boolean(headOpts.isSeated);
    const isBackView = Boolean(headOpts.isBackView);
    const headCx = COAXIAL_RIG.headCx;
    const headY = isSeated ? -0.78 * s : -0.73 * s;

    ctx.save();
    ctx.strokeStyle = species === 'cloudspirit' ? '#334155' : '#231812';
    ctx.lineWidth = Math.max(1.25, s * 0.026);

    // Symmetric coaxial species ears / horns / tufts around headCx = 0
    if (species === 'bunny') {
      [-1, 1].forEach(side => {
        ctx.save();
        ctx.translate(headCx + side * 0.125 * s, headY - 0.19 * s);
        ctx.rotate(side * 0.14);
        ctx.fillStyle = fur.main;
        ctx.beginPath();
        ctx.ellipse(0, 0, 0.056 * s, 0.145 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = fur.innerEar;
        ctx.beginPath();
        ctx.ellipse(0, 0.01 * s, 0.028 * s, 0.095 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    } else if (species === 'corgi') {
      [-1, 1].forEach(side => {
        ctx.save();
        ctx.translate(headCx + side * 0.175 * s, headY - 0.145 * s);
        ctx.rotate(side * 0.24);
        ctx.fillStyle = fur.ear;
        ctx.beginPath();
        ctx.ellipse(0, 0, 0.068 * s, 0.118 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = fur.innerEar;
        ctx.beginPath();
        ctx.ellipse(0, 0.012 * s, 0.036 * s, 0.074 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    } else if (species === 'shiba' || species === 'cat') {
      [-1, 1].forEach(side => {
        const ex = headCx + side * 0.155 * s;
        const ey = headY - 0.13 * s;
        ctx.fillStyle = fur.ear;
        ctx.beginPath();
        ctx.moveTo(ex - 0.068 * s, ey + 0.05 * s);
        ctx.quadraticCurveTo(ex + side * 0.015 * s, ey - 0.105 * s, ex + 0.068 * s, ey + 0.05 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = fur.innerEar;
        ctx.beginPath();
        ctx.moveTo(ex - 0.036 * s, ey + 0.038 * s);
        ctx.quadraticCurveTo(ex + side * 0.008 * s, ey - 0.052 * s, ex + 0.036 * s, ey + 0.038 * s);
        ctx.closePath();
        ctx.fill();
      });
    } else if (species === 'goose') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(headCx - 0.02 * s, headY - 0.21 * s, 0.048 * s, 0.032 * s, -0.35, 0, Math.PI * 2);
      ctx.ellipse(headCx + 0.03 * s, headY - 0.20 * s, 0.040 * s, 0.026 * s, 0.30, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (species === 'nailong') {
      [-1, 1].forEach(side => {
        ctx.fillStyle = fur.ear;
        ctx.beginPath();
        ctx.ellipse(headCx + side * 0.108 * s, headY - 0.195 * s, 0.042 * s, 0.058 * s, side * 0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = fur.innerEar;
        ctx.beginPath();
        ctx.arc(headCx + side * 0.215 * s, headY - 0.075 * s, 0.038 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    } else if (species === 'cloudspirit') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(headCx - 0.115 * s, headY - 0.155 * s, 0.068 * s, 0, Math.PI * 2);
      ctx.arc(headCx + 0.115 * s, headY - 0.155 * s, 0.068 * s, 0, Math.PI * 2);
      ctx.arc(headCx, headY - 0.185 * s, 0.082 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = fur.ear;
      ctx.beginPath();
      ctx.arc(headCx - 0.16 * s, headY - 0.14 * s, 0.074 * s, 0, Math.PI * 2);
      ctx.arc(headCx + 0.16 * s, headY - 0.14 * s, 0.074 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fur.innerEar;
      ctx.beginPath();
      ctx.arc(headCx - 0.158 * s, headY - 0.136 * s, 0.038 * s, 0, Math.PI * 2);
      ctx.arc(headCx + 0.158 * s, headY - 0.136 * s, 0.038 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Strictly coaxial chubby plush head sphere at headCx = 0
    ctx.fillStyle = species === 'cloudspirit' ? '#ffffff' : fur.main;
    ctx.beginPath();
    ctx.ellipse(headCx, headY, 0.238 * s, 0.202 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isBackView) {
      const gazeX = headCx + (0.035 + (Number(headOpts.faceTurn) || 0)) * s;
      if (species === 'corgi') {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(gazeX, headY - 0.055 * s, 0.042 * s, 0.095 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (species !== 'goose' && species !== 'cloudspirit') {
        ctx.fillStyle = fur.muzzle;
        ctx.beginPath();
        ctx.ellipse(gazeX, headY + 0.048 * s, 0.152 * s, 0.104 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft radial rosy cheek blush
      [-0.132 * s, 0.132 * s].forEach(bxOff => {
        const bx = gazeX + bxOff;
        const by = headY + 0.044 * s;
        const blushGrad = ctx.createRadialGradient(bx, by, 1, bx, by, 0.056 * s);
        blushGrad.addColorStop(0, 'rgba(244, 114, 182, 0.62)');
        blushGrad.addColorStop(1, 'rgba(244, 114, 182, 0)');
        ctx.fillStyle = blushGrad;
        ctx.beginPath();
        ctx.arc(bx, by, 0.056 * s, 0, Math.PI * 2);
        ctx.fill();
      });

      // Gentle eyebrows + dual-catchlight starry eyes (-0.055*s & +0.125*s when faceTurn=0)
      const ex1 = gazeX - 0.09 * s;
      const ex2 = gazeX + 0.09 * s;
      const ey = headY - 0.01 * s;
      ctx.strokeStyle = 'rgba(59, 35, 20, 0.68)';
      ctx.lineWidth = Math.max(1, s * 0.018);
      ctx.beginPath();
      ctx.arc(ex1, ey - 0.025 * s, 0.034 * s, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ex2, ey - 0.025 * s, 0.034 * s, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();

      ctx.fillStyle = '#1e1b18';
      ctx.beginPath();
      ctx.arc(ex1, ey, 0.035 * s, 0, Math.PI * 2);
      ctx.arc(ex2, ey, 0.035 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex1 - 0.01 * s, ey - 0.012 * s, 0.013 * s, 0, Math.PI * 2);
      ctx.arc(ex2 - 0.01 * s, ey - 0.012 * s, 0.013 * s, 0, Math.PI * 2);
      ctx.arc(ex1 + 0.011 * s, ey + 0.01 * s, 0.006 * s, 0, Math.PI * 2);
      ctx.arc(ex2 + 0.011 * s, ey + 0.01 * s, 0.006 * s, 0, Math.PI * 2);
      ctx.fill();

      if (species === 'goose') {
        ctx.fillStyle = '#fb923c';
        ctx.strokeStyle = '#9a3412';
        ctx.lineWidth = Math.max(1, s * 0.018);
        ctx.beginPath();
        ctx.ellipse(gazeX, headY + 0.048 * s, 0.088 * s, 0.044 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(gazeX - 0.062 * s, headY + 0.052 * s);
        ctx.quadraticCurveTo(gazeX, headY + 0.072 * s, gazeX + 0.062 * s, headY + 0.052 * s);
        ctx.stroke();
      } else if (species === 'nailong' || species === 'cloudspirit') {
        if (species === 'nailong') {
          ctx.fillStyle = '#b45309';
          ctx.beginPath();
          ctx.arc(gazeX - 0.022 * s, headY + 0.028 * s, 0.009 * s, 0, Math.PI * 2);
          ctx.arc(gazeX + 0.022 * s, headY + 0.028 * s, 0.009 * s, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = species === 'cloudspirit' ? '#ec4899' : '#78350f';
        ctx.lineWidth = Math.max(1.2, s * 0.021);
        ctx.beginPath();
        ctx.arc(gazeX, headY + 0.042 * s, 0.042 * s, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      } else {
        // Cute rounded nose, warm smile, and curved whiskers
        ctx.fillStyle = fur.nose || '#3b2314';
        ctx.beginPath();
        ctx.ellipse(gazeX, headY + 0.034 * s, 0.034 * s, 0.023 * s, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#3b2314';
        ctx.lineWidth = Math.max(1.1, s * 0.02);
        ctx.beginPath();
        ctx.moveTo(gazeX - 0.035 * s, headY + 0.064 * s);
        ctx.quadraticCurveTo(gazeX - 0.016 * s, headY + 0.086 * s, gazeX, headY + 0.061 * s);
        ctx.quadraticCurveTo(gazeX + 0.016 * s, headY + 0.086 * s, gazeX + 0.035 * s, headY + 0.064 * s);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(71, 45, 30, 0.52)';
        ctx.lineWidth = Math.max(0.9, s * 0.014);
        ctx.beginPath();
        ctx.moveTo(gazeX - 0.13 * s, headY + 0.038 * s);
        ctx.quadraticCurveTo(gazeX - 0.185 * s, headY + 0.03 * s, gazeX - 0.22 * s, headY + 0.044 * s);
        ctx.moveTo(gazeX - 0.125 * s, headY + 0.058 * s);
        ctx.quadraticCurveTo(gazeX - 0.18 * s, headY + 0.058 * s, gazeX - 0.215 * s, headY + 0.074 * s);
        ctx.moveTo(gazeX + 0.13 * s, headY + 0.038 * s);
        ctx.quadraticCurveTo(gazeX + 0.185 * s, headY + 0.03 * s, gazeX + 0.22 * s, headY + 0.044 * s);
        ctx.moveTo(gazeX + 0.125 * s, headY + 0.058 * s);
        ctx.quadraticCurveTo(gazeX + 0.18 * s, headY + 0.058 * s, gazeX + 0.215 * s, headY + 0.074 * s);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawSeatedSwivelChairSmooth(ctx, s, dirX) {
    ctx.save();
    ctx.scale(dirX, 1);
    ctx.strokeStyle = '#1e1612';
    ctx.lineWidth = Math.max(1.2, s * 0.025);

    // Curved ergonomic walnut & charcoal upper backrest cradling character's back (-X)
    // (Omits lower caster legs because the office floor map already renders the wooden swivel base!)
    ctx.fillStyle = '#334155';
    roundCapsule(ctx, -0.27 * s, -0.545 * s, 0.145 * s, 0.40 * s, 0.068 * s);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#475569';
    roundCapsule(ctx, -0.238 * s, -0.505 * s, 0.092 * s, 0.31 * s, 0.044 * s);
    ctx.fill();

    // Plush contoured seat pad centered at cx = 0 flush on the wooden chair seat
    ctx.fillStyle = '#334155';
    roundCapsule(ctx, -0.235 * s, -0.175 * s, 0.47 * s, 0.092 * s, 0.044 * s);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.38)';
    ctx.lineWidth = Math.max(1, s * 0.016);
    roundCapsule(ctx, -0.205 * s, -0.158 * s, 0.41 * s, 0.052 * s, 0.025 * s);
    ctx.stroke();
    ctx.restore();
  }

  const SPECIAL_QUAD_SPECIES = new Set(['corgi', 'goose', 'nailong', 'cloudspirit']);

  function drawSpeciesOutfitAuraAndCollar(ctx, s, species, app, t, isSeated) {
    if (!app) return;
    const c1 = app.colors?.primary || '#2563eb';
    const c2 = app.colors?.secondary || '#60a5fa';
    const c3 = app.colors?.accent || '#fde047';
    const isStyled = app.isCustom || (app.id && app.id !== 'outfit_001') || SPECIAL_QUAD_SPECIES.has(species);
    if (!isStyled) return;

    const pulse = 0.88 + Math.sin(t * 3.4) * 0.12;
    ctx.save();
    ctx.globalAlpha = 0.30 * pulse;
    ctx.strokeStyle = c3;
    ctx.lineWidth = Math.max(1.4, s * 0.03);
    ctx.beginPath();
    ctx.ellipse(0, isSeated ? -0.06 * s : -0.01 * s, 0.34 * s * pulse, 0.11 * s * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.16 * pulse;
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.ellipse(0, isSeated ? -0.06 * s : -0.01 * s, 0.30 * s * pulse, 0.09 * s * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (SPECIAL_QUAD_SPECIES.has(species)) {
      const collarY = isSeated ? -0.58 * s : -0.52 * s;
      ctx.save();
      ctx.fillStyle = c1;
      ctx.strokeStyle = c3;
      ctx.lineWidth = Math.max(1.1, s * 0.022);
      roundCapsule(ctx, -0.18 * s, collarY, 0.36 * s, 0.072 * s, 0.035 * s);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c2;
      ctx.beginPath();
      ctx.arc(0.05 * s, collarY + 0.055 * s, 0.036 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // Unified Coaxial 2.5D World Character + 108-Outfit Renderer (`cx === 0`, `hx === 0`)
  function renderWorldAvatar(ctx, x, y, size, opts = {}) {
    if (!ctx) return;
    const app = resolveAppearanceFromInput(opts.outfit || null, opts);
    if (!app) return;

    const pose = opts.pose || 'stand';
    if (pose !== 'mirror' && !opts.isLivePeer && !opts.coworkerId) {
      lastLocalWorldRenderMs = typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();
    }
    const isSeated = pose === 'seated';
    const species = resolveAvatarSpecies(opts);
    const fur = SPECIES_FUR_PALETTE[species] || SPECIES_FUR_PALETTE.otter;
    const s = Math.max(18, Number(size) || (isSeated ? 58 : 54));

    // Strict Facing Contract: >= 0 (+1) ALWAYS faces RIGHT (+X); < 0 (-1) ALWAYS faces LEFT (-X)
    const rawFacing = opts.facing != null ? Number(opts.facing) : (opts.flip != null ? Number(opts.flip) : 1);
    const dirX = rawFacing < 0 ? -1 : 1;
    const ang = Number(opts.angle) || 0;
    const isBackView = Boolean(opts.isBackView) || (ang !== 0 && Math.cos(ang) < -0.25);
    const faceTurn = ang !== 0 ? Math.sin(ang) * 0.035 : 0;
    const perspScaleX = pose === 'mirror' && ang ? Math.max(0.78, Math.abs(Math.cos(ang * 0.5))) : 1;

    const t = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
    const hasWalkPhase = opts.walkPhase != null && Number.isFinite(Number(opts.walkPhase));
    const wp = hasWalkPhase ? Number(opts.walkPhase) : (pose === 'walk' ? t * 8.4 : 0);
    const swing = !isSeated && pose === 'walk' ? Math.sin(wp) : 0;
    const keyTap = isSeated ? Math.sin(t * 10.2) : 0;
    const bob = (Number(opts.bob) || 0) + (!isSeated && pose === 'walk' && !opts.bob ? Math.abs(Math.sin(wp)) * 0.032 * s : 0);

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (opts.alpha != null) ctx.globalAlpha *= Number(opts.alpha);
    else if (opts.astral || opts.isAstral) ctx.globalAlpha *= 0.88;

    ctx.translate(Math.round(x), Math.round(y));

    // 1. Ground or seat-cushion contact shadow (planted before vertical bounce)
    const drawOwnChair = isSeated && opts.drawChair === true;
    if (!opts.skipGroundShadow) {
      if (isSeated && !drawOwnChair) {
        ctx.fillStyle = 'rgba(28, 16, 8, 0.34)';
        ctx.beginPath();
        ctx.ellipse(0, -0.07 * s, 0.23 * s, 0.068 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = pose === 'mirror'
          ? 'rgba(251, 191, 36, 0.24)'
          : ((opts.astral || opts.isAstral) ? 'rgba(56, 189, 248, 0.34)' : 'rgba(12, 18, 30, 0.30)');
        ctx.beginPath();
        ctx.ellipse(0, 0, (isSeated ? 0.34 : 0.32) * s, 0.095 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Standalone chair ONLY when explicitly requested (`opts.drawChair === true`)
    if (drawOwnChair) {
      drawSeatedSwivelChairSmooth(ctx, s, dirX);
    }

    drawSpeciesOutfitAuraAndCollar(ctx, s, species, app, t, isSeated);

    // 3. Coaxial bounced & direction-scaled character + outfit rig
    // When nestled onto the map's hand-painted wooden chair (`!drawOwnChair`), hips settle at `-0.09 * s`
    const seatDropY = isSeated ? (drawOwnChair ? 0.115 * s : 0.19 * s) : 0;
    ctx.save();
    ctx.translate(0, seatDropY - bob);
    ctx.scale(dirX * perspScaleX, 1);

    if (!isBackView) {
      drawBackAccessorySmooth(ctx, s, app, t, isSeated);
    }
    drawSpeciesTailSmooth(ctx, s, species, fur, t, isSeated);

    // Symmetric coaxial feet / tucked seated feet (`cloudspirit` floats footlessly!)
    ctx.strokeStyle = species === 'cloudspirit' ? '#334155' : '#231812';
    ctx.lineWidth = Math.max(1.2, s * 0.025);
    if (species !== 'cloudspirit') {
      ctx.fillStyle = species === 'goose' ? (fur.feet || '#f97316') : (species === 'corgi' ? '#fef3c7' : fur.ear);
      const footH = species === 'corgi' ? 0.098 * s : 0.13 * s;
      const footY = species === 'corgi' ? -0.115 * s : -0.14 * s;
      if (isSeated) {
        roundCapsule(ctx, 0.03 * s, -0.275 * s, 0.12 * s, 0.092 * s, 0.044 * s);
        ctx.fill();
        ctx.stroke();
        roundCapsule(ctx, 0.12 * s, -0.255 * s, 0.12 * s, 0.092 * s, 0.044 * s);
        ctx.fill();
        ctx.stroke();
      } else {
        const lLift = Math.max(0, -swing) * 0.035 * s;
        const rLift = Math.max(0, swing) * 0.035 * s;
        roundCapsule(ctx, -0.16 * s - swing * 0.055 * s, footY - lLift, 0.12 * s, footH, 0.052 * s);
        ctx.fill();
        ctx.stroke();
        roundCapsule(ctx, 0.04 * s + swing * 0.055 * s, footY - rLift, 0.12 * s, footH, 0.052 * s);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Plush base torso strictly centered at cx = 0 + 108 coaxial tops/coats + warm paws
    ctx.fillStyle = species === 'cloudspirit' ? '#ffffff' : fur.main;
    roundCapsule(ctx, -0.20 * s, isSeated ? -0.60 * s : -0.53 * s, 0.40 * s, isSeated ? 0.32 * s : 0.37 * s, 0.15 * s);
    ctx.fill();
    ctx.stroke();
    if (species === 'cloudspirit') {
      const puffY = isSeated ? -0.27 * s : -0.155 * s;
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(-0.11 * s, puffY, 0.068 * s, 0, Math.PI * 2);
      ctx.arc(0, puffY + 0.015 * s, 0.078 * s, 0, Math.PI * 2);
      ctx.arc(0.11 * s, puffY, 0.068 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    drawTorsoCoatSmooth(ctx, s, app, isSeated, isSeated ? keyTap : swing);

    ctx.fillStyle = fur.muzzle;
    ctx.strokeStyle = '#231812';
    ctx.lineWidth = Math.max(1.1, s * 0.022);
    if (isSeated) {
      ctx.beginPath();
      ctx.arc(0.235 * s, -0.485 * s - keyTap * 0.018 * s, 0.042 * s, 0, Math.PI * 2);
      ctx.arc(0.268 * s, -0.432 * s + keyTap * 0.018 * s, 0.045 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(-0.245 * s - swing * 0.025 * s, -0.34 * s, 0.046 * s, 0, Math.PI * 2);
      ctx.arc(0.245 * s + swing * 0.025 * s, -0.34 * s, 0.046 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Coaxial plush animal head (cx = 0) + centered headwear (hx = 0) + front accessories
    drawSpeciesHeadSmooth(ctx, s, species, fur, { isSeated, isBackView, faceTurn });
    const effectiveHeadApp = (SPECIAL_QUAD_SPECIES.has(species) && (!app.headId || app.headId === 'head_none') && (app.isCustom || (app.id && app.id !== 'outfit_001')))
      ? Object.assign({}, app, { headId: app.category === 'legend' ? 'head_worldtree_crown' : (app.category === 'hanfu' ? 'head_lotus_crown' : 'head_beret') })
      : app;
    const effectiveFrontApp = (SPECIAL_QUAD_SPECIES.has(species) && (!app.accId || app.accId === 'acc_none') && (app.isCustom || (app.id && app.id !== 'outfit_001')))
      ? Object.assign({}, app, { accId: app.category === 'fantasy' || app.category === 'legend' ? 'acc_sparkle_wand' : 'acc_iced_kopi' })
      : app;
    drawHeadwearSmooth(ctx, s, effectiveHeadApp, isSeated);
    if (isBackView) {
      drawBackAccessorySmooth(ctx, s, app, t, isSeated);
    } else {
      drawFrontAccessorySmooth(ctx, s, effectiveFrontApp, t, isSeated);
    }

    ctx.restore();
    ctx.restore();
  }

  // Smooth Cozy 2.5D Full-Body 360-Degree Avatar Preview Canvas (2x Retina!)
  function renderAvatarPreviewCanvas(canvasEl, outfitOrState, angle = 0.18) {
    if (!canvasEl || typeof canvasEl.getContext !== 'function') return;
    const dpr = Math.min(2.5, (typeof window !== 'undefined' && window.devicePixelRatio) || 2);
    const cssW = Number(canvasEl.dataset.baseW) || canvasEl.clientWidth || canvasEl.width || 140;
    const cssH = Number(canvasEl.dataset.baseH) || canvasEl.clientHeight || canvasEl.height || 156;
    if (!canvasEl.dataset.baseW) {
      canvasEl.dataset.baseW = String(cssW);
      canvasEl.dataset.baseH = String(cssH);
    }
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (canvasEl.width !== targetW || canvasEl.height !== targetH) {
      canvasEl.width = targetW;
      canvasEl.height = targetH;
      canvasEl.style.width = `${cssW}px`;
      canvasEl.style.height = `${cssH}px`;
    }

    const ctx = canvasEl.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cssW, cssH);
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const isCwString = typeof outfitOrState === 'string' && (outfitOrState.startsWith('cw_') || outfitOrState.startsWith('D-'));
    const explicitSpecies = (outfitOrState && typeof outfitOrState === 'object' && outfitOrState.species) ? outfitOrState.species : null;
    const species = explicitSpecies ? resolveAvatarSpecies(explicitSpecies) : (isCwString ? resolveCoworkerSpecies(outfitOrState) : getPlayerAvatarSpecies());
    const app = (outfitOrState && typeof outfitOrState === 'object' && outfitOrState.outfitId && !outfitOrState.topId)
      ? getOutfitById(outfitOrState.outfitId)
      : resolveAppearanceFromInput(outfitOrState);
    const ang = Number(angle) || 0;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);
    const facing = sinA < -0.15 ? -1 : 1;
    const isBackView = cosA < -0.25;

    // Soft Velvet Spotlight Stage Backdrop
    const bgGrad = ctx.createRadialGradient(cssW * 0.5, cssH * 0.46, cssW * 0.08, cssW * 0.5, cssH * 0.52, cssW * 0.56);
    bgGrad.addColorStop(0, app.colors?.glow || 'rgba(251, 191, 36, 0.28)');
    bgGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, cssW, cssH);

    const footX = cssW * 0.5;
    const footY = cssH * 0.84;
    const s = Math.min(cssW, cssH) * 0.64;

    // 3D Gilded Velvet Turntable Pedestal + Soft Stage Floor Reflection Glow
    ctx.fillStyle = 'rgba(18, 12, 10, 0.85)';
    ctx.beginPath();
    ctx.ellipse(footX, footY + 7, s * 0.50, s * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();

    const pedGrad = ctx.createRadialGradient(footX, footY, s * 0.05, footX, footY + 2, s * 0.49);
    pedGrad.addColorStop(0, 'rgba(92, 52, 36, 0.95)');
    pedGrad.addColorStop(0.7, 'rgba(42, 26, 22, 0.92)');
    pedGrad.addColorStop(1, 'rgba(24, 16, 18, 0.96)');
    ctx.fillStyle = pedGrad;
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.86)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(footX, footY + 2, s * 0.48, s * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Soft Specular Reflection Spot on Stage Floor under Character
    const reflGrad = ctx.createRadialGradient(footX, footY + 1, 2, footX, footY + 2, s * 0.34);
    reflGrad.addColorStop(0, app.colors?.primary ? 'rgba(254, 243, 199, 0.42)' : 'rgba(255, 255, 255, 0.32)');
    reflGrad.addColorStop(0.55, 'rgba(244, 114, 182, 0.16)');
    reflGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = reflGrad;
    ctx.beginPath();
    ctx.ellipse(footX, footY + 2, s * 0.34, s * 0.085, 0, 0, Math.PI * 2);
    ctx.fill();

    renderWorldAvatar(ctx, footX, footY, s, {
      pose: 'stand',
      facing,
      species,
      outfit: app,
      angle: ang,
      isBackView,
      skipGroundShadow: true,
    });

    // Ensure every stage & Lookbook card showcases a cute signature handheld prop when hand is free!
    const curAccSlot = PART_BY_ID.get(app.accId)?.slot;
    if (!isBackView && curAccSlot !== 'hand') {
      const fallbackHandId = app.category === 'hanfu'
        ? 'acc_folding_fan'
        : (app.category === 'fantasy' || app.category === 'legend' ? 'acc_sparkle_wand' : 'acc_iced_kopi');
      const handApp = Object.assign({}, app, { accId: fallbackHandId });
      ctx.save();
      ctx.translate(Math.round(footX), Math.round(footY));
      ctx.scale(facing, 1);
      drawFrontAccessorySmooth(ctx, s, handApp, 0, false);
      ctx.restore();
    }

    ctx.restore();
  }

  // --------------------------------------------------------------------------
  // 6B. V5.0 ~ V9.0 GHIBLI SOLO & DUO OOTD LOOKBOOK POSTER (`720x920` .PNG)
  // --------------------------------------------------------------------------
  let lookbookQuoteIdx = 0;

  const DUO_LOOKBOOK_QUOTES = Object.freeze([
    '有聊得来的好搭子一起喝拉茶，上班也能像春游一样开心🧋',
    '最佳穿搭拍档同框认证，今天也要准点六点半去吹晚风✨',
    '一人一身好看新衣，难搞的事减半，开心的事翻倍🌟',
    '在绿洲遇到合拍的饭搭子，连周三下午茶都格外香甜🍰',
  ]);

  function drawFourPointStarSmooth(ctx, cx, cy, outerR, innerR, fill) {
    ctx.save();
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    ctx.quadraticCurveTo(cx + innerR, cy - innerR, cx + outerR, cy);
    ctx.quadraticCurveTo(cx + innerR, cy + innerR, cx, cy + outerR);
    ctx.quadraticCurveTo(cx - innerR, cy + innerR, cx - outerR, cy);
    ctx.quadraticCurveTo(cx - innerR, cy - innerR, cx, cy - outerR);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawSmoothHeart(ctx, cx, cy, r, fill) {
    ctx.save();
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(cx, cy + r * 0.85);
    ctx.bezierCurveTo(cx - r * 1.35, cy + r * 0.1, cx - r * 1.15, cy - r * 0.95, cx, cy - r * 0.35);
    ctx.bezierCurveTo(cx + r * 1.15, cy - r * 0.95, cx + r * 1.35, cy + r * 0.1, cx, cy + r * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function getLookbookPartners() {
    const ds = getDS();
    const list = [
      { id: 'solo',   icon: '🙋', label: '🙋 单人独美',       isDuo: false },
      { id: 'coco',   icon: '🐰', label: '🐰 穿搭主理人·可可', isDuo: true, fullLabel: '主理人可可', roleTag: '随身衣橱时尚搭子', species: 'bunny', outfitId: 'outfit_106' },
      { id: 'xiaodu', icon: '🐶', label: '🐶 领路萌犬·小绿',   isDuo: true, fullLabel: '萌犬小绿',   roleTag: '绿洲暖心领路搭子', species: 'shiba', outfitId: 'outfit_001' },
    ];
    if (ds && typeof ds.getFriendsList === 'function') {
      try {
        const friends = ds.getFriendsList() || [];
        friends.forEach(f => {
          const cid = f.cwId || f.id;
          if (!cid) return;
          const alias = f.alias || '好友';
          const co = getCoworkerOutfit(cid);
          list.push({
            id: cid,
            icon: '💛',
            label: `💛 好友·${alias}`,
            isDuo: true,
            fullLabel: `好友${alias}`,
            roleTag: '绿洲最佳饭搭子',
            deskCode: f.deskCode || '',
            species: resolveCoworkerSpecies(cid),
            outfitId: co.id,
          });
        });
      } catch (_) {}
    }
    return list;
  }

  function resolveLookbookPartner(partnerIdOrObj) {
    if (!partnerIdOrObj || partnerIdOrObj === 'solo') {
      return { id: 'solo', isDuo: false, fullLabel: '', roleTag: '' };
    }
    const rawId = typeof partnerIdOrObj === 'object' ? (partnerIdOrObj.id || partnerIdOrObj.cwId || 'coco') : String(partnerIdOrObj).trim();
    const lower = rawId.toLowerCase();
    const candidates = getLookbookPartners();
    const found = candidates.find(c => c.id === rawId || c.id.toLowerCase() === lower);
    if (found) {
      return Object.assign({}, found, { outfit: found.outfitId ? getOutfitById(found.outfitId) : null });
    }
    if (lower === 'stylist' || lower === 'wardrobe_stylist' || lower === 'keke') {
      const coco = candidates[1];
      return Object.assign({}, coco, { outfit: getOutfitById(coco.outfitId) });
    }
    if (lower === 'pet' || lower === 'pet_guide') {
      const xd = candidates[2];
      return Object.assign({}, xd, { outfit: getOutfitById(xd.outfitId) });
    }
    // Support direct cwId (e.g. 'cw_2') even before adding to friends list
    const ds = getDS();
    let alias = '好搭子';
    if (ds && typeof ds.getCoworkerProfile === 'function') {
      try {
        const p = ds.getCoworkerProfile(rawId);
        if (p && p.alias) alias = p.alias;
      } catch (_) {}
    }
    const co = getCoworkerOutfit(rawId);
    return {
      id: rawId,
      icon: '💛',
      label: `💛 好友·${alias}`,
      isDuo: true,
      fullLabel: `好友${alias}`,
      roleTag: '绿洲最佳饭搭子',
      species: resolveCoworkerSpecies(rawId),
      outfitId: co.id,
      outfit: co,
    };
  }

  function drawSmoothGinkgoLeaf(ctx, cx, cy, size, rot, fillHex) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = fillHex;
    ctx.beginPath();
    ctx.moveTo(0, size * 0.55);
    ctx.quadraticCurveTo(-size * 0.95, -size * 0.05, -size * 0.62, -size * 0.62);
    ctx.quadraticCurveTo(-size * 0.12, -size * 0.85, 0, -size * 0.38);
    ctx.quadraticCurveTo(size * 0.12, -size * 0.85, size * 0.62, -size * 0.62);
    ctx.quadraticCurveTo(size * 0.95, -size * 0.05, 0, size * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(254, 243, 199, 0.75)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, size * 0.52);
    ctx.quadraticCurveTo(size * 0.08, size * 0.78, size * 0.16, size * 0.92);
    ctx.stroke();
    ctx.restore();
  }

  function drawSmoothLantern(ctx, cx, cy, rx, ry) {
    ctx.save();
    const glow = ctx.createRadialGradient(cx, cy, 3, cx, cy, rx * 2.4);
    glow.addColorStop(0, 'rgba(253, 224, 71, 0.42)');
    glow.addColorStop(0.55, 'rgba(251, 146, 60, 0.16)');
    glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, rx * 2.4, 0, Math.PI * 2);
    ctx.fill();

    const bodyGrad = ctx.createRadialGradient(cx - rx * 0.2, cy - ry * 0.2, 2, cx, cy, Math.max(rx, ry));
    bodyGrad.addColorStop(0, '#fef08a');
    bodyGrad.addColorStop(0.45, '#f97316');
    bodyGrad.addColorStop(1, '#dc2626');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 0.48, ry * 0.96, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.45)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    roundCapsule(ctx, cx - rx * 0.44, cy - ry - 3, rx * 0.88, 5, 2.5);
    ctx.fill();
    roundCapsule(ctx, cx - rx * 0.40, cy + ry - 2, rx * 0.80, 5, 2.5);
    ctx.fill();

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy + ry + 3);
    ctx.quadraticCurveTo(cx + 3, cy + ry + 11, cx - 1, cy + ry + 17);
    ctx.stroke();
    ctx.restore();
  }

  function drawLookbookSceneBackdrop(ctx, scene, frame, px, py, pw, ph, W, app) {
    const sid = scene ? scene.id : 'stage';
    if (sid === 'sanctuary') {
      const sky = ctx.createLinearGradient(px, py, px, py + ph);
      sky.addColorStop(0, '#0c2735');
      sky.addColorStop(0.48, '#134e4a');
      sky.addColorStop(0.68, '#115e59');
      sky.addColorStop(1, '#082f49');
      ctx.fillStyle = sky;
      ctx.fillRect(px, py, pw, ph);

      const treeHalo = ctx.createRadialGradient(W * 0.5, py + 150, 20, W * 0.5, py + 185, 310);
      treeHalo.addColorStop(0, 'rgba(253, 224, 71, 0.36)');
      treeHalo.addColorStop(0.5, 'rgba(52, 211, 153, 0.20)');
      treeHalo.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = treeHalo;
      ctx.fillRect(px, py, pw, ph);

      // Ancient World Tree smooth boughs & lush canopy domes
      ctx.fillStyle = 'rgba(69, 39, 24, 0.62)';
      ctx.beginPath();
      ctx.moveTo(W * 0.5 - 48, py + 250);
      ctx.bezierCurveTo(W * 0.5 - 38, py + 140, px + 80, py + 95, px, py + 112);
      ctx.lineTo(px, py);
      ctx.lineTo(px + pw, py);
      ctx.lineTo(px + pw, py + 116);
      ctx.bezierCurveTo(px + pw - 85, py + 95, W * 0.5 + 38, py + 140, W * 0.5 + 48, py + 250);
      ctx.closePath();
      ctx.fill();

      const canopyArcs = [
        [px + 75, py + 62, 92, 'rgba(16, 185, 129, 0.42)'],
        [px + 205, py + 48, 104, 'rgba(52, 211, 153, 0.38)'],
        [W * 0.5, py + 42, 118, 'rgba(251, 191, 36, 0.30)'],
        [px + pw - 195, py + 50, 102, 'rgba(52, 211, 153, 0.38)'],
        [px + pw - 70, py + 66, 88, 'rgba(244, 114, 182, 0.32)'],
      ];
      canopyArcs.forEach(([cx, cy, cr, col]) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(cx, cy, cr, 0, Math.PI * 2);
        ctx.fill();
      });

      // Mirror-lake shimmering surface & concentric elliptical ripples
      const waterY = py + ph * 0.70;
      const waterGrad = ctx.createLinearGradient(px, waterY, px, py + ph);
      waterGrad.addColorStop(0, 'rgba(45, 212, 191, 0.24)');
      waterGrad.addColorStop(0.45, 'rgba(14, 116, 144, 0.42)');
      waterGrad.addColorStop(1, 'rgba(15, 23, 42, 0.75)');
      ctx.fillStyle = waterGrad;
      ctx.fillRect(px, waterY, pw, py + ph - waterY);

      [115, 195, 275].forEach((rx, idx) => {
        ctx.strokeStyle = idx === 0 ? 'rgba(253, 224, 71, 0.46)' : 'rgba(249, 168, 212, 0.30)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(W * 0.5, py + ph - 94, rx, rx * 0.21, 0, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Falling Ginkgo Leaves & Sakura Blossom Shower
      const ginkgoPts = [
        [px + 92, py + 148, 14, -0.4], [px + 178, py + 232, 12, 0.5], [px + 108, py + 345, 15, 0.25],
        [px + pw - 96, py + 156, 14, 0.45], [px + pw - 168, py + 248, 11, -0.35], [px + pw - 112, py + 372, 15, -0.2],
        [px + 245, py + 128, 10, 0.7], [px + pw - 238, py + 135, 11, -0.6],
      ];
      ginkgoPts.forEach(([gx, gy, gs, gr], i) => {
        drawSmoothGinkgoLeaf(ctx, gx, gy, gs, gr, i % 2 === 0 ? '#fbbf24' : '#fde047');
      });
      const sakuraPts = [
        [px + 136, py + 195, 8, 5, 0.4], [px + 78, py + 286, 7, 4.5, -0.5], [px + pw - 134, py + 204, 8, 5, -0.3],
        [px + pw - 82, py + 312, 7.5, 4.5, 0.6], [px + 195, py + 468, 8, 4, 0.2], [px + pw - 190, py + 476, 8, 4, -0.2],
      ];
      sakuraPts.forEach(([sx, sy, rx, ry, rot], i) => {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(rot);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(251, 207, 232, 0.88)' : 'rgba(244, 114, 182, 0.82)';
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      return;
    }

    if (sid === 'lighthouse') {
      const hz = py + ph * 0.61;
      const sky = ctx.createLinearGradient(px, py, px, hz);
      sky.addColorStop(0, '#1e1b4b');
      sky.addColorStop(0.36, '#581c87');
      sky.addColorStop(0.68, '#db2777');
      sky.addColorStop(0.90, '#f97316');
      sky.addColorStop(1, '#fde047');
      ctx.fillStyle = sky;
      ctx.fillRect(px, py, pw, hz - py + 2);

      // Setting Sun & Warm Horizon Glow
      const sunX = px + pw * 0.36;
      const sunHalo = ctx.createRadialGradient(sunX, hz - 6, 12, sunX, hz - 6, 210);
      sunHalo.addColorStop(0, 'rgba(254, 249, 195, 0.92)');
      sunHalo.addColorStop(0.35, 'rgba(251, 191, 36, 0.45)');
      sunHalo.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = sunHalo;
      ctx.fillRect(px, py, pw, ph);

      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(sunX, hz + 4, 48, Math.PI, Math.PI * 2);
      ctx.fill();

      // Starry Sea & Golden Sunset Shimmer Ripples
      const sea = ctx.createLinearGradient(px, hz, px, py + ph);
      sea.addColorStop(0, '#312e81');
      sea.addColorStop(0.45, '#1e3a8a');
      sea.addColorStop(1, '#0f172a');
      ctx.fillStyle = sea;
      ctx.fillRect(px, hz, pw, py + ph - hz);

      for (let i = 0; i < 6; i++) {
        const rw = 132 - i * 15;
        const ry = hz + 14 + i * 24;
        ctx.fillStyle = `rgba(253, 224, 71, ${0.52 - i * 0.06})`;
        roundCapsule(ctx, sunX - rw * 0.5, ry, rw, 5.5, 2.75);
        ctx.fill();
      }

      // Smooth Bezier Sea Waves
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.34)';
      ctx.lineWidth = 2.2;
      [hz + 46, hz + 108].forEach((wy, idx) => {
        ctx.beginPath();
        ctx.moveTo(px, wy);
        ctx.bezierCurveTo(px + pw * 0.28, wy - 10, px + pw * 0.52, wy + 10, px + pw, wy - 4 + idx * 4);
        ctx.stroke();
      });

      // Right Headland Cliff + Rounded Cape Lighthouse & Sweeping Golden Beam
      const lhX = px + pw - 92;
      const cliffY = hz - 12;
      ctx.save();
      const beamGrad = ctx.createLinearGradient(lhX, cliffY - 106, px + 90, py + 95);
      beamGrad.addColorStop(0, 'rgba(254, 240, 138, 0.52)');
      beamGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(lhX, cliffY - 106);
      ctx.quadraticCurveTo(px + 260, py + 72, px + 60, py + 62);
      ctx.quadraticCurveTo(px + 240, py + 150, lhX, cliffY - 98);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(px + pw - 210, hz + 16);
      ctx.bezierCurveTo(px + pw - 165, cliffY - 14, px + pw - 60, cliffY - 18, px + pw, cliffY + 4);
      ctx.lineTo(px + pw, hz + 22);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fffbeb';
      roundCapsule(ctx, lhX - 15, cliffY - 96, 30, 88, 10);
      ctx.fill();
      ctx.fillStyle = '#fb7185';
      roundCapsule(ctx, lhX - 15, cliffY - 64, 30, 22, 4);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(lhX, cliffY - 104, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.arc(lhX, cliffY - 112, 15, Math.PI, Math.PI * 2);
      ctx.fill();

      // Twinkling Evening Stars
      [[px + 96, py + 92, 9], [px + 215, py + 76, 7], [px + 345, py + 98, 8], [px + 468, py + 74, 7], [px + 145, py + 158, 6]].forEach(([sx, sy, sr]) => {
        drawFourPointStarSmooth(ctx, sx, sy, sr, 2.2, '#fef9c3');
      });
      return;
    }

    if (sid === 'bazaar') {
      const night = ctx.createLinearGradient(px, py, px, py + ph);
      night.addColorStop(0, '#161129');
      night.addColorStop(0.52, '#351a34');
      night.addColorStop(1, '#23141e');
      ctx.fillStyle = night;
      ctx.fillRect(px, py, pw, ph);

      const warmCenter = ctx.createRadialGradient(W * 0.5, py + ph * 0.48, 24, W * 0.5, py + ph * 0.52, 320);
      warmCenter.addColorStop(0, 'rgba(251, 191, 36, 0.36)');
      warmCenter.addColorStop(0.58, 'rgba(249, 115, 22, 0.16)');
      warmCenter.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = warmCenter;
      ctx.fillRect(px, py, pw, ph);

      // Cozy Nanyang Shophouse Arched Silhouettes & Warm Lit Windows
      const archBaseY = py + ph - 74;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.52)';
      ctx.fillRect(px, archBaseY - 118, pw, 192);
      for (let i = 0; i < 5; i++) {
        const ax = px + 44 + i * 124;
        ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
        roundCapsule(ctx, ax, archBaseY - 94, 72, 86, 36);
        ctx.fill();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.32)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // Curved String Cables & 7 Glowing Nanyang Paper Lanterns
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.48)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, py + 74);
      ctx.quadraticCurveTo(W * 0.5, py + 136, px + pw, py + 78);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(px, py + 132);
      ctx.quadraticCurveTo(W * 0.5, py + 184, px + pw, py + 128);
      ctx.stroke();

      const lanterns = [
        [px + 78, py + 98, 17, 14], [px + 182, py + 114, 15, 13], [px + pw - 182, py + 114, 15, 13],
        [px + pw - 78, py + 98, 17, 14], [px + 122, py + 162, 14, 12], [px + pw - 122, py + 160, 14, 12],
      ];
      lanterns.forEach(([lx, ly, rx, ry]) => drawSmoothLantern(ctx, lx, ly, rx, ry));

      // Warm Firefly Amber Bokeh
      [[px + 95, py + 280, 10], [px + pw - 92, py + 292, 12], [px + 138, py + 415, 9], [px + pw - 135, py + 422, 11]].forEach(([bx, by, br], idx) => {
        ctx.fillStyle = idx % 2 === 0 ? 'rgba(253, 224, 71, 0.24)' : 'rgba(251, 113, 133, 0.22)';
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        drawFourPointStarSmooth(ctx, bx + (idx % 2 ? -18 : 18), by - 16, 7.5, 2, '#fde68a');
      });
      return;
    }

    // Default Scene: 'stage' (`✨ 试衣间丝绒聚光台`)
    const stageBg = ctx.createLinearGradient(px, py, px, py + ph);
    stageBg.addColorStop(0, frame.stageTop);
    stageBg.addColorStop(0.55, frame.stageMid);
    stageBg.addColorStop(1, frame.stageBot);
    ctx.fillStyle = stageBg;
    ctx.fillRect(px, py, pw, ph);

    const coneGrad = ctx.createRadialGradient(W * 0.5, py + ph * 0.45, 24, W * 0.5, py + ph * 0.52, 310);
    coneGrad.addColorStop(0, app.colors?.glow || 'rgba(251, 191, 36, 0.42)');
    coneGrad.addColorStop(0.55, 'rgba(244, 114, 182, 0.14)');
    coneGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = coneGrad;
    ctx.fillRect(px, py, pw, ph);

    // Smooth Velvet Stage Curtains (Left & Right Scalloped Drapes)
    ctx.fillStyle = 'rgba(131, 24, 67, 0.38)';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + 96, py);
    ctx.bezierCurveTo(px + 72, py + 180, px + 26, py + 310, px + 58, py + ph);
    ctx.lineTo(px, py + ph);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(px + pw, py);
    ctx.lineTo(px + pw - 96, py);
    ctx.bezierCurveTo(px + pw - 72, py + 180, px + pw - 26, py + 310, px + pw - 58, py + ph);
    ctx.lineTo(px + pw, py + ph);
    ctx.closePath();
    ctx.fill();

    // Gleaming Elliptical Turntable Floor Rim
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.36)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(W * 0.5, py + ph - 96, 206, 36, 0, 0, Math.PI * 2);
    ctx.stroke();

    const decoPts = [
      [125, 165, 18], [595, 155, 14], [148, 430, 12], [575, 420, 20], [210, 250, 9], [520, 265, 11],
    ];
    decoPts.forEach(([bx, by, br], idx) => {
      ctx.fillStyle = idx % 2 === 0 ? 'rgba(253, 224, 71, 0.18)' : 'rgba(244, 114, 182, 0.18)';
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      drawFourPointStarSmooth(ctx, bx + (idx % 2 ? -22 : 24), by - 18, 9, 2.5, '#fef08a');
    });
  }

  function exportOotdLookbookPng(opts = {}) {
    const w = ensureWardrobeState();
    const ds = getDS();
    const st = ds ? (ds.raw || ds.state) : null;
    const ymd = getTodayKeyFast();
    const app = opts.outfit ? resolveAppearanceFromInput(opts.outfit) : getEquippedOutfit();
    const theme = getDailyTheme();
    const deskCode = (st && st.deskCode) || 'D-08';
    const anonName = (st && st.anonId) || '绿洲摸鱼侠';
    const shortMe = anonName.split('#')[0].trim().slice(0, 8) || '绿洲伙伴';
    if (opts.frameId) setLookbookFrame(opts.frameId);
    const frame = resolveLookbookFrame(opts.frameId);
    const reqScene = opts.sceneId || opts.scene || opts.bg;
    if (reqScene) setLookbookScene(reqScene);
    const scene = resolveLookbookScene(reqScene);
    if (opts.partnerId !== undefined) {
      w.lookbookPartnerId = String(opts.partnerId || 'solo');
    }
    const partner = resolveLookbookPartner(opts.partnerId !== undefined ? opts.partnerId : (w.lookbookPartnerId || 'solo'));
    const isDuo = Boolean(partner && partner.isDuo);
    const pizzaState = opts.pizzaRole
      ? Object.assign({}, getPizzaRoleState(), { role: resolvePizzaRoleMeta(opts.pizzaRole), roleId: resolvePizzaRoleMeta(opts.pizzaRole).id })
      : getPizzaRoleState();
    const pizzaRole = pizzaState.role;
    const moodState = getInfoflowMoodState();

    if (opts.nextQuote) {
      lookbookQuoteIdx = (lookbookQuoteIdx + 1) % LOOKBOOK_QUOTES.length;
    }
    const quotePool = isDuo ? DUO_LOOKBOOK_QUOTES : LOOKBOOK_QUOTES;
    const quote = String(opts.quote || quotePool[lookbookQuoteIdx % quotePool.length]);
    const duoSignature = isDuo ? `${shortMe} & ${partner.fullLabel} · ${partner.roleTag}` : '';

    const W = 720;
    const H = 920;
    let dataUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

    if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
      const cvs = document.createElement('canvas');
      cvs.width = W;
      cvs.height = H;
      const ctx = cvs.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // 1. Custom Themed Lookbook Outer Frame (Cream Walnut / Sakura Blush / Starry Gold)
        const frameGrad = ctx.createLinearGradient(0, 0, 0, H);
        frameGrad.addColorStop(0, frame.bgTop);
        frameGrad.addColorStop(1, frame.bgBot);
        ctx.fillStyle = frameGrad;
        roundCapsule(ctx, 0, 0, W, H, 36);
        ctx.fill();

        ctx.strokeStyle = frame.outerStroke;
        ctx.lineWidth = 4;
        roundCapsule(ctx, 12, 12, W - 24, H - 24, 28);
        ctx.stroke();

        // 2. Inner Hand-Painted Anti-Aliased World Travel Backdrop (632x604)
        const px = 44, py = 44, pw = 632, ph = 604;
        ctx.save();
        roundCapsule(ctx, px, py, pw, ph, 24);
        ctx.clip();

        drawLookbookSceneBackdrop(ctx, scene, frame, px, py, pw, ph, W, app);

        if (isDuo && partner.outfit) {
          // Dual Intersecting Spotlight Cones + Celebratory Hearts & Toast Bubble!
          const rightCone = ctx.createRadialGradient(W * 0.66, py + ph * 0.48, 18, W * 0.66, py + ph * 0.54, 240);
          rightCone.addColorStop(0, 'rgba(244, 114, 182, 0.34)');
          rightCone.addColorStop(1, 'rgba(15, 23, 42, 0)');
          ctx.fillStyle = rightCone;
          ctx.fillRect(px, py, pw, ph);

          const leftCvs = document.createElement('canvas');
          leftCvs.dataset.baseW = '306';
          leftCvs.dataset.baseH = '376';
          renderAvatarPreviewCanvas(leftCvs, app, 0.22);
          ctx.drawImage(leftCvs, px + 18, py + 152, 306, 376);

          const rightCvs = document.createElement('canvas');
          rightCvs.dataset.baseW = '306';
          rightCvs.dataset.baseH = '376';
          renderAvatarPreviewCanvas(rightCvs, { outfitId: partner.outfitId, species: partner.species }, -0.26);
          ctx.drawImage(rightCvs, px + pw - 324, py + 152, 306, 376);

          // Floating Friendship Hearts & Cheers Bubble Between Duo
          drawSmoothHeart(ctx, W * 0.5, py + 178, 18, '#f472b6');
          drawSmoothHeart(ctx, W * 0.5 - 32, py + 154, 10, '#fde047');
          drawSmoothHeart(ctx, W * 0.5 + 32, py + 152, 11, '#fb7185');

          ctx.save();
          ctx.fillStyle = 'rgba(255, 251, 235, 0.92)';
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 2;
          roundCapsule(ctx, W * 0.5 - 108, py + 104, 216, 34, 17);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#92400e';
          ctx.textAlign = 'center';
          ctx.font = '800 14px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
          ctx.fillText('✌️ 同框比耶 · 干杯准点溜 🧋', W * 0.5, py + 126);
          ctx.restore();
        } else {
          // Solo Full-Body 2.5D Avatar on Center Stage
          const stageAvatarCvs = document.createElement('canvas');
          stageAvatarCvs.dataset.baseW = '420';
          stageAvatarCvs.dataset.baseH = '460';
          renderAvatarPreviewCanvas(stageAvatarCvs, app, Number(opts.angle ?? 0.16));
          ctx.drawImage(stageAvatarCvs, (W - 420) * 0.5, py + 112, 420, 460);
        }

        // Top-Left World Landmark Pill Tag
        ctx.fillStyle = 'rgba(24, 18, 28, 0.80)';
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.68)';
        ctx.lineWidth = 2;
        roundCapsule(ctx, px + 20, py + 20, 304, 40, 20);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef3c7';
        ctx.textAlign = 'left';
        ctx.font = '700 16.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.fillText(`${scene.tagLabel} · ${ymd}`, px + 36, py + 46);

        // Top-Right Rotated OOTD Theme Seal Stamp
        ctx.save();
        ctx.translate(px + pw - 118, py + 76);
        ctx.rotate(0.14);
        ctx.fillStyle = 'rgba(225, 29, 72, 0.86)';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5;
        roundCapsule(ctx, -96, -26, 192, 52, 26);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fffbeb';
        ctx.textAlign = 'center';
        ctx.font = '800 15px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.fillText(`✨ ${theme.title}`, 0, 6);
        ctx.restore();

        // Bottom Desk / Duo Signature Pill Tag + New Pizza Team Role Identity Stamp
        ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
        ctx.strokeStyle = isDuo ? 'rgba(244, 114, 182, 0.82)' : 'rgba(52, 211, 153, 0.72)';
        ctx.lineWidth = 2;
        const bottomTagW = isDuo ? pw - 40 : 306;
        roundCapsule(ctx, px + 20, py + ph - 58, bottomTagW, 38, 19);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isDuo ? '#fce7f3' : '#d1fae5';
        ctx.textAlign = isDuo ? 'center' : 'left';
        ctx.font = '700 15.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        if (isDuo) {
          ctx.fillText(`👯 ${duoSignature}`, W * 0.5, py + ph - 33);
        } else {
          ctx.fillText(`🪑 固定工位 ${deskCode} · ${anonName.slice(0, 11)}`, px + 34, py + ph - 33);
        }

        // Crisp Silver-White & Gold New Pizza Team Role Stamp inside Photo Frame
        ctx.save();
        const roleStampW = isDuo ? 256 : 272;
        const roleStampH = isDuo ? 34 : 38;
        const roleStampX = isDuo ? (px + 20) : (px + pw - 20 - roleStampW);
        const roleStampY = isDuo ? (py + 66) : (py + ph - 58);
        const roleGrad = ctx.createLinearGradient(roleStampX, roleStampY, roleStampX + roleStampW, roleStampY + roleStampH);
        roleGrad.addColorStop(0, 'rgba(248, 250, 252, 0.95)');
        roleGrad.addColorStop(1, 'rgba(254, 243, 199, 0.95)');
        ctx.fillStyle = roleGrad;
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.2;
        roundCapsule(ctx, roleStampX, roleStampY, roleStampW, roleStampH, roleStampH * 0.5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.font = '800 14px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.fillText(`🍕 ${pizzaRole.icon} ${pizzaRole.code} · ${pizzaRole.zhName}`, roleStampX + roleStampW * 0.5, roleStampY + (isDuo ? 22 : 24));
        ctx.restore();

        ctx.restore();

        // Photo Frame Rim
        ctx.strokeStyle = frame.photoRim;
        ctx.lineWidth = 3;
        roundCapsule(ctx, px, py, pw, ph, 24);
        ctx.stroke();

        // 3. Lookbook Themed Caption Section (y = 672..900)
        ctx.textAlign = 'center';
        ctx.fillStyle = frame.titleInk;
        if (isDuo && partner.outfit) {
          ctx.font = '800 26.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
          ctx.fillText(`👯 ${shortMe} & ${partner.fullLabel}`, W * 0.5, 696);
          ctx.fillStyle = frame.subInk;
          ctx.font = '700 17px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
          ctx.fillText(`👗 同框潮搭：${app.name} × ${partner.outfit.name}`, W * 0.5, 732);
        } else {
          ctx.font = '800 31px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
          ctx.fillText(`${app.code || '🎨'}  ${app.name}`, W * 0.5, 698);
          ctx.fillStyle = frame.subInk;
          ctx.font = '700 17.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
          ctx.fillText(`👗 系列：${app.seriesName || '高定自由混搭'}  ·  ${app.desc.slice(0, 26)}`, W * 0.5, 734);
        }

        // Witty Worker Quote Pill Box
        ctx.fillStyle = frame.quoteBg;
        ctx.strokeStyle = frame.quoteBorder;
        ctx.lineWidth = 2;
        roundCapsule(ctx, 58, 752, W - 116, 62, 20);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = frame.quoteInk;
        ctx.font = '700 19.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.fillText(`「${quote}」`, W * 0.5, 790);

        // New Pizza Team Role Badge & Infoflow Mood Cultural Stamp Strip
        const pizzaBarGrad = ctx.createLinearGradient(74, 826, W - 74, 860);
        pizzaBarGrad.addColorStop(0, '#f8fafc');
        pizzaBarGrad.addColorStop(0.58, '#f1f5f9');
        pizzaBarGrad.addColorStop(1, '#fef3c7');
        ctx.fillStyle = pizzaBarGrad;
        ctx.strokeStyle = '#eab308';
        ctx.lineWidth = 2;
        roundCapsule(ctx, 74, 826, W - 148, 34, 17);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#0f172a';
        ctx.font = '800 14px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.fillText(`🍕 New Pizza Team · ${pizzaRole.icon} ${pizzaRole.code} ${pizzaRole.zhName}  |  ${pizzaState.maturity.code} · ${moodState.label}`, W * 0.5, 848);

        ctx.fillStyle = frame.footInk;
        ctx.font = '700 13.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.fillText(`✦  OASIS WORLD TREE · ${scene.shortName} · ${frame.name}画报  ✦`, W * 0.5, 888);

        try {
          dataUrl = cvs.toDataURL('image/png');
        } catch (_) {}
      }
    }

    // Daily First Snapshot +20✨ Bonus (Unified with core_state claimWardrobeSnapshotBonus!)
    let rewardGranted = false;
    let bonus = 0;
    const prevSnapDate = w.lastSnapshotDate || w.lookbookClaimedDate || '';
    if (!opts.noReward) {
      if (ds && typeof ds.claimWardrobeSnapshotBonus === 'function') {
        const snapRes = ds.claimWardrobeSnapshotBonus();
        rewardGranted = Boolean(snapRes && snapRes.firstToday);
        bonus = Number(snapRes?.rewardPoints || 0);
        w.lookbookClaimedDate = ymd;
        saveStoredWardrobe(w);
      } else if (prevSnapDate !== ymd) {
        w.lastSnapshotDate = ymd;
        w.lookbookClaimedDate = ymd;
        rewardGranted = true;
        bonus = 20;
        if (ds && typeof ds.addPoints === 'function') {
          ds.addPoints(20, 'wardrobe_snapshot');
        } else if (st) {
          st.points = Number(st.points || 0) + 20;
        }
        saveStoredWardrobe(w);
      }
    }

    const fileName = isDuo
      ? `oasis-duo-ootd-${scene.id}-${partner.id}-${ymd}.png`
      : `oasis-ootd-${scene.id}-${String(app.code || 'mix').replace('#', '')}-${ymd}.png`;
    const result = {
      ok: true,
      width: W,
      height: H,
      dataUrl,
      fileName,
      sceneId: scene.id,
      sceneName: scene.name,
      frameId: frame.id,
      frameName: frame.name,
      isDuo,
      partnerId: partner.id,
      partnerName: partner.fullLabel || '',
      duoSignature,
      outfit: app,
      partnerOutfit: partner.outfit || null,
      quote,
      deskCode,
      pizzaRole: pizzaRole.id,
      pizzaRoleCode: pizzaRole.code,
      pizzaRoleLabel: pizzaRole.label,
      pizzaRoleBadge: pizzaRole.stampLabel,
      pizzaMaturity: pizzaState.maturity.label,
      infoflowStatus: moodState.statusId,
      infoflowStatusLabel: moodState.label,
      rewardGranted,
      bonus,
      message: rewardGranted
        ? `📸 咔嚓！今日首张【${scene.icon}${scene.shortName}】拍立得画报已生成，获得 +20✨ 街拍津贴！`
        : (isDuo
          ? `👯 咔嚓！已生成与【${partner.fullLabel}】在【${scene.icon}${scene.shortName}】的双人旅拍拍立得！`
          : `📸 咔嚓！【${scene.icon}${scene.shortName} · ${frame.name}】画报已生成（今日首拍 +20✨ 已领过）～`),
    };
    Object.defineProperty(result, 'toString', { value: () => result.message, enumerable: false });

    if (isDuo) {
      emitWardrobeEvents('wardrobe:duoSnapshot', { partnerId: partner.id, partnerName: partner.fullLabel, duoSignature });
    }

    if (!opts.noReward && ds && typeof ds.unlockAchievement === 'function') {
      try { ds.unlockAchievement('ach_polaroid_star'); } catch (_) {}
    }
    if (!(ds && typeof ds.claimWardrobeSnapshotBonus === 'function' && !opts.noReward)) {
      emitWardrobeEvents('wardrobe:snapshot', {
        width: W,
        height: H,
        outfitId: app.id,
        name: app.name,
        rewardGranted,
        bonus,
        dateKey: ymd,
      });
    }

    if (opts.autoDownload && typeof document !== 'undefined') {
      triggerPngDownload(dataUrl, fileName);
    }
    if (opts.openModal !== false && !opts.silent && typeof document !== 'undefined') {
      openLookbookModal(result);
    }
    return result;
  }

  function generateLookbookCardDataUrl(sceneOrOpts = {}) {
    const normOpts = typeof sceneOrOpts === 'string'
      ? { sceneId: sceneOrOpts }
      : Object.assign({}, sceneOrOpts || {});
    const res = exportOotdLookbookPng(Object.assign({}, normOpts, {
      openModal: false,
      silent: true,
      noReward: normOpts.claimReward ? false : true,
    }));
    if (normOpts.asObject) return res;
    return res.dataUrl;
  }

  function triggerPngDownload(dataUrl, fileName) {
    if (typeof document === 'undefined' || !document.body || !dataUrl) return false;
    let a = null;
    try {
      a = document.createElement('a');
      a.href = dataUrl;
      a.download = fileName || 'oasis-ootd-lookbook.png';
      if (a.style) a.style.display = 'none';
      document.body.appendChild(a);
      if (typeof a.click === 'function') a.click();
      return true;
    } catch (_) {
      return false;
    } finally {
      if (a) {
        try {
          if (a.parentNode) a.parentNode.removeChild(a);
          else if (typeof a.remove === 'function') a.remove();
        } catch (_) {}
      }
    }
  }

  function dataUrlToPngBlob(dataUrl) {
    try {
      if (typeof Blob !== 'function' || typeof dataUrl !== 'string') return null;
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx < 0) return null;
      const b64 = dataUrl.slice(commaIdx + 1);
      let bytes = null;
      if (typeof atob === 'function') {
        const bin = atob(b64);
        bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      } else if (typeof Buffer !== 'undefined') {
        bytes = new Uint8Array(Buffer.from(b64, 'base64'));
      }
      if (!bytes) return null;
      return new Blob([bytes], { type: 'image/png' });
    } catch (_) {
      return null;
    }
  }

  function notifyWarmLookbookBubble(msg, silent) {
    if (silent) return;
    const ds = getDS();
    if (ds && typeof ds.setLiveLog === 'function') {
      try { ds.setLiveLog(msg); } catch (_) {}
    }
    if (global.DioramaUI && typeof global.DioramaUI.showWhisper === 'function') {
      try { global.DioramaUI.showWhisper(msg); } catch (_) {}
    }
  }

  function copyOotdLookbookToClipboard(opts = {}) {
    clipboardDiag.imageCopyAttempts++;
    const silent = Boolean(opts && opts.silent);
    const snap = (opts && typeof opts.dataUrl === 'string' && opts.dataUrl.startsWith('data:image/png'))
      ? opts
      : exportOotdLookbookPng(Object.assign({}, opts || {}, { openModal: false, silent: true }));

    const runDownloadFallback = (reasonTag) => {
      clipboardDiag.imageFallbackDownloads++;
      const downloaded = triggerPngDownload(snap.dataUrl, snap.fileName || 'oasis-ootd-lookbook.png');
      const fbMsg = '📥 当前环境暂不支持直贴图片，已为你自动下载高清拍立得 (.png)，拖进团队IM聊天框就能发啦！';
      notifyWarmLookbookBubble(fbMsg, silent);
      const res = {
        ok: true,
        mode: 'download_fallback',
        copiedImage: false,
        downloadedPng: downloaded,
        fallbackReason: String(reasonTag || 'fallback'),
        width: snap.width || 720,
        height: snap.height || 920,
        fileName: snap.fileName || 'oasis-ootd-lookbook.png',
        sceneId: snap.sceneId || 'stage',
        frameId: snap.frameId || 'frame_cream',
        pizzaRole: snap.pizzaRole || getPizzaRoleState().roleId,
        pizzaRoleBadge: snap.pizzaRoleBadge || getPizzaRoleState().role.stampLabel,
        dataUrl: snap.dataUrl,
        message: fbMsg,
      };
      Object.defineProperty(res, 'toString', { value: () => fbMsg, enumerable: false });
      emitWardrobeEvents('wardrobe:lookbookFallbackDownloaded', res);
      return res;
    };

    const pngBlob = dataUrlToPngBlob(snap.dataUrl);
    const hasImageClipboard = Boolean(
      pngBlob &&
      typeof ClipboardItem === 'function' &&
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.write === 'function'
    );

    if (hasImageClipboard) {
      clipboardDiag.imageClipboardCalls++;
      try {
        const clipItem = new ClipboardItem({ 'image/png': pngBlob });
        const writeTask = navigator.clipboard.write([clipItem]);
        if (writeTask && typeof writeTask.then === 'function') {
          const guardedPromise = writeTask.then(
            () => {
              clipboardDiag.imageClipboardOk++;
              const okMsg = '📋 咔嚓！720×920 高清拍立得画报已复制进剪贴板，去团队IM聊天框直接按粘贴就能发图啦！';
              notifyWarmLookbookBubble(okMsg, silent);
              const okRes = {
                ok: true,
                mode: 'clipboard_image',
                copiedImage: true,
                downloadedPng: false,
                width: snap.width || 720,
                height: snap.height || 920,
                fileName: snap.fileName || 'oasis-ootd-lookbook.png',
                sceneId: snap.sceneId || 'stage',
                frameId: snap.frameId || 'frame_cream',
                pizzaRole: snap.pizzaRole || getPizzaRoleState().roleId,
                pizzaRoleBadge: snap.pizzaRoleBadge || getPizzaRoleState().role.stampLabel,
                dataUrl: snap.dataUrl,
                message: okMsg,
              };
              Object.defineProperty(okRes, 'toString', { value: () => okMsg, enumerable: false });
              emitWardrobeEvents('wardrobe:lookbookCopied', okRes);
              return okRes;
            },
            () => runDownloadFallback('write_rejected')
          );
          return guardedPromise;
        }
      } catch (_) {
        const fbSync = runDownloadFallback('sync_throw');
        const pSync = Promise.resolve(fbSync);
        pSync.ok = true;
        pSync.mode = fbSync.mode;
        pSync.message = fbSync.message;
        return pSync;
      }
    }

    const fb = runDownloadFallback('clipboard_item_unavailable');
    const pFb = Promise.resolve(fb);
    pFb.ok = true;
    pFb.mode = fb.mode;
    pFb.message = fb.message;
    return pFb;
  }

  function openLookbookModal(snapResult) {
    if (typeof document === 'undefined') return null;
    ensureWardrobeStyles();
    const res = snapResult && snapResult.dataUrl ? snapResult : exportOotdLookbookPng({ openModal: false });
    let modal = document.getElementById('dw-lookbook-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'dw-lookbook-modal';
      modal.className = 'dw-lookbook-backdrop';
      document.body.appendChild(modal);
    }

    const renderModalBody = (cur) => {
      const curSceneId = cur.sceneId || resolveLookbookScene().id;
      const curFrameId = cur.frameId || resolveLookbookFrame().id;
      const curPartnerId = cur.partnerId || ensureWardrobeState().lookbookPartnerId || 'solo';
      const partners = getLookbookPartners();
      modal.innerHTML = `
        <div class="dw-lookbook-dialog" role="dialog" aria-label="今日穿搭拍立得画报">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%">
            <b style="color:#1E1B18;font-size:14px">📸 今日 OOTD 旅拍拍立得 (4大实景 × 双人合拍)</b>
            <button type="button" class="dw-pill-btn" id="dw-lb-close">收起 ×</button>
          </div>
          <div style="font-size:11.5px;color:#15803D;font-weight:700" data-lb-status="1">${esc(cur.message)}</div>
          <div style="padding:2px 10px;border-radius:999px;background:#FEF3C7;border:1.5px solid #1E1B18;color:#1E1B18;font-size:11px;font-weight:800">
            ${esc(cur.pizzaRoleBadge || getPizzaRoleState().role.stampLabel)} · ${esc(cur.infoflowStatusLabel || getInfoflowMoodState().label)}
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;justify-content:center;align-items:center">
            <span style="font-size:11.5px;color:#1E1B18;font-weight:800">🏞️ 实景背景：</span>
            ${LOOKBOOK_SCENES.map(sc => `
              <button type="button" class="dw-pill-btn ${curSceneId === sc.id ? 'active' : ''}" data-lb-scene="${esc(sc.id)}" title="${esc(sc.name)}">
                ${esc(sc.icon)} ${esc(sc.shortName)}
              </button>
            `).join('')}
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;justify-content:center;align-items:center">
            <span style="font-size:11.5px;color:#1E1B18;font-weight:800">👯 合拍搭档：</span>
            ${partners.map(p => `
              <button type="button" class="dw-pill-btn ${curPartnerId === p.id ? 'active' : ''}" data-lb-partner="${esc(p.id)}">
                ${esc(p.label)}
              </button>
            `).join('')}
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;align-items:center">
            <span style="font-size:11.5px;color:#1E1B18;font-weight:800">🖼️ 画框底色：</span>
            ${LOOKBOOK_FRAMES.map(f => `
              <button type="button" class="dw-pill-btn ${curFrameId === f.id ? 'active' : ''}" data-lb-frame="${esc(f.id)}">
                ${esc(f.icon)} ${esc(f.name)}
              </button>
            `).join('')}
          </div>
          <img src="${esc(cur.dataUrl)}" alt="OOTD Lookbook" class="dw-lookbook-img" />
          <div style="display:flex;gap:6px;width:100%;justify-content:center;flex-wrap:wrap">
            <button type="button" class="dw-pill-btn cta" style="width:auto;padding:5.5px 13px" id="dw-lb-download">📸 导出高清拍立得 (.png)</button>
            <button type="button" class="dw-pill-btn active" style="width:auto;padding:5.5px 13px;border-color:#38bdf8" id="dw-lb-copy-img">📋 复制画报贴团队IM</button>
            <button type="button" class="dw-pill-btn" style="padding:5.5px 11px" id="dw-lb-quote">🔄 换句金句</button>
          </div>
        </div>
      `;
      modal.querySelector('#dw-lb-close')?.addEventListener('click', () => modal.remove());
      modal.querySelector('#dw-lb-download')?.addEventListener('click', () => {
        triggerPngDownload(cur.dataUrl, cur.fileName);
      });
      modal.querySelector('#dw-lb-copy-img')?.addEventListener('click', () => {
        copyOotdLookbookToClipboard(cur).then(r => {
          const msgNode = modal.querySelector('[data-lb-status]');
          if (msgNode && r && r.message) msgNode.textContent = r.message;
        });
      });
      modal.querySelector('#dw-lb-quote')?.addEventListener('click', () => {
        const nextRes = exportOotdLookbookPng({ openModal: false, nextQuote: true, sceneId: curSceneId, frameId: curFrameId, partnerId: curPartnerId, noReward: true });
        renderModalBody(nextRes);
      });
      modal.querySelectorAll('[data-lb-scene]').forEach(btn => {
        btn.addEventListener('click', () => {
          const sid = btn.getAttribute('data-lb-scene');
          const nextRes = exportOotdLookbookPng({ openModal: false, sceneId: sid, frameId: curFrameId, partnerId: curPartnerId, noReward: true });
          renderModalBody(nextRes);
        });
      });
      modal.querySelectorAll('[data-lb-frame]').forEach(btn => {
        btn.addEventListener('click', () => {
          const fid = btn.getAttribute('data-lb-frame');
          const nextRes = exportOotdLookbookPng({ openModal: false, sceneId: curSceneId, frameId: fid, partnerId: curPartnerId, noReward: true });
          renderModalBody(nextRes);
        });
      });
      modal.querySelectorAll('[data-lb-partner]').forEach(btn => {
        btn.addEventListener('click', () => {
          const pid = btn.getAttribute('data-lb-partner');
          const nextRes = exportOotdLookbookPng({ openModal: false, sceneId: curSceneId, frameId: curFrameId, partnerId: pid, noReward: true });
          renderModalBody(nextRes);
        });
      });
    };

    modal.onclick = (ev) => {
      if (ev.target === modal) modal.remove();
    };
    renderModalBody(res);
    return modal;
  }

  function openGachaModal(initialRollRes, onAfterRoll) {
    if (typeof document === 'undefined') return null;
    ensureWardrobeStyles();
    let curRes = initialRollRes || rollWardrobeGacha({ openModal: false });
    let modal = document.getElementById('dw-gacha-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'dw-gacha-modal';
      modal.className = 'dw-lookbook-backdrop';
      document.body.appendChild(modal);
    }

    const renderCapsuleBody = (res) => {
      const gStatus = getGachaStatus();
      const pct = Math.min(100, Math.round((gStatus.unlockedCount / gStatus.totalCount) * 100));
      const o = res.outfit || getEquippedOutfit();
      modal.innerHTML = `
        <div class="dw-lookbook-dialog dw-gacha-pop" role="dialog" aria-label="潮服幸运扭蛋机">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%">
            <b style="color:#1E1B18;font-size:14.5px">🎰 随身衣橱幸运扭蛋机 · 100%必出新衣</b>
            <button type="button" class="dw-pill-btn" id="dw-gc-close">收起 ×</button>
          </div>
          <div style="font-size:12px;font-weight:700;color:${res.ok === false ? '#B91C1C' : '#15803D'};text-align:center">${esc(res.message)}</div>
          <canvas id="dw-gacha-cvs" class="dw-stage-cvs" style="width:152px;height:166px" width="152" height="166"></canvas>
          <div style="text-align:center">
            <div style="font-size:15.5px;font-weight:900;color:#1E1B18">${esc(o.code || '')} ${esc(o.name)}</div>
            <div style="font-size:11.5px;color:#574B3F;margin-top:2px">${esc(o.seriesName || '')} · ${esc(o.desc || '')}</div>
          </div>
          <div style="width:100%">
            <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:#574B3F;margin-bottom:3px">
              <span>📊 衣橱总收集进度</span>
              <b>${gStatus.unlockedCount} / ${gStatus.totalCount} 套 (${pct}%)</b>
            </div>
            <div class="dw-prog-track"><div class="dw-prog-fill" style="width:${pct}%"></div></div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;width:100%">
            <button type="button" class="dw-pill-btn cta" style="width:auto;padding:6px 16px" id="dw-gc-again">
              ${gStatus.freeAvailable
                ? '🎁 免费首抽扭蛋（必出新衣！）'
                : (gStatus.allCollected ? `🏆 再抽领满贯礼 (${gStatus.paidCost}✨)` : `🎰 再抽一颗 (${gStatus.paidCost}✨ · 剩${gStatus.remainingLocked}款未集)`)}
            </button>
            <button type="button" class="dw-pill-btn" id="dw-gc-wear">✨ 穿好继续溜达</button>
          </div>
        </div>
      `;
      const gCvs = modal.querySelector('#dw-gacha-cvs');
      if (gCvs) renderAvatarPreviewCanvas(gCvs, o, 0.18);
      modal.querySelector('#dw-gc-close')?.addEventListener('click', () => modal.remove());
      modal.querySelector('#dw-gc-wear')?.addEventListener('click', () => {
        if (o && o.id) equipOutfit(o.id, { force: true });
        if (typeof onAfterRoll === 'function') onAfterRoll(curRes);
        modal.remove();
      });
      modal.querySelector('#dw-gc-again')?.addEventListener('click', () => {
        curRes = rollWardrobeGacha({ openModal: false });
        if (typeof onAfterRoll === 'function') onAfterRoll(curRes);
        renderCapsuleBody(curRes);
      });
    };

    modal.onclick = (ev) => {
      if (ev.target === modal) modal.remove();
    };
    renderCapsuleBody(curRes);
    return modal;
  }

  // --------------------------------------------------------------------------
  // 7. AAA 3-TAB CALM SLATE WARDROBE INTERACTIVE PANEL (`renderWardrobePanel`)
  // --------------------------------------------------------------------------
  function ensureWardrobeStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('diorama-wardrobe-css')) return;
    const style = document.createElement('style');
    style.id = 'diorama-wardrobe-css';
    style.textContent = `
      #rpg-self-pizza-strip {
        display: none !important;
      }
      .dw-root {
        font-family: "Nunito", "Quicksand", -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
        color: #1E1B18;
        box-sizing: border-box;
      }
      .dw-root *, .dw-root *::before, .dw-root *::after {
        box-sizing: border-box;
      }
      .dw-top-header-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
        margin-bottom: 10px;
      }
      .dw-seg-nav {
        flex: 1;
        min-width: 260px;
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 5px;
        background: #F4E4C1;
        border: 2px solid #1E1B18;
        border-radius: 14px;
        padding: 4px;
        margin-bottom: 0;
      }
      .dw-starlight-badge {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        height: 38px;
        padding: 0 14px;
        border-radius: 999px;
        background: #FEF3C7;
        border: 2px solid #1E1B18;
        box-shadow: 0 3px 0 #1E1B18;
        color: #1E1B18;
        font-size: 13px;
        font-weight: 800;
        white-space: nowrap;
        flex-shrink: 0;
      }
      .dw-starlight-badge b {
        color: #B45309;
        font-size: 14.5px;
        font-weight: 900;
        font-variant-numeric: tabular-nums;
      }
      .dw-seg-tab {
        position: relative;
        height: 32px;
        border-radius: 10px;
        border: 2px solid transparent;
        background: transparent;
        color: #574B3F;
        font-size: 12.5px;
        font-weight: 800;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        padding: 0 8px;
        white-space: nowrap;
        transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
      }
      .dw-seg-tab:hover {
        color: #1E1B18;
        background: #FFF8EA;
      }
      .dw-seg-tab.active {
        background: #1E1B18;
        color: #FFF8EA;
        border-color: #1E1B18;
      }
      .dw-tab-dot {
        width: 7px;
        height: 7px;
        border-radius: 999px;
        background: #D97706;
        border: 1px solid #FFF8EA;
        flex-shrink: 0;
      }
      .dw-flash {
        margin-bottom: 9px;
        padding: 8px 12px;
        border-radius: 12px;
        background: #FEF3C7;
        border: 2px solid #2A231D;
        color: #1E1B18;
        font-size: 12.5px;
        font-weight: 700;
        line-height: 1.48;
      }
      .dw-flash.is-warn {
        background: #FFE4E6;
        border: 2px solid #1E1B18;
        color: #1E1B18;
        font-weight: 800;
        box-shadow: 0 3px 0 #1E1B18;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
        animation: dwInsufficientShake 0.42s cubic-bezier(0.36, 0.07, 0.19, 0.97);
      }
      @keyframes dwInsufficientShake {
        0%, 100% { transform: translateX(0); }
        16% { transform: translateX(-6px); }
        32% { transform: translateX(6px); }
        48% { transform: translateX(-5px); }
        64% { transform: translateX(5px); }
        80% { transform: translateX(-3px); }
      }
      .dw-shake {
        animation: dwInsufficientShake 0.42s cubic-bezier(0.36, 0.07, 0.19, 0.97) !important;
        border-color: #E11D48 !important;
      }
      /* Tab 1: 2-Column Clean Dress-Up Split (220px Left Showcase + Fluid Right Grid) */
      .dw-shell {
        display: grid;
        grid-template-columns: 220px minmax(0, 1fr);
        gap: 12px;
        align-items: start;
      }
      @media (max-width: 720px) {
        .dw-shell {
          grid-template-columns: 1fr;
        }
      }
      .dw-stage-card {
        position: sticky;
        top: 0;
        background: #FFFFFF;
        border: 2px solid #2A231D;
        border-radius: 16px;
        padding: 12px 11px;
        box-shadow: 0 4px 0 #1E1B18;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 9px;
      }
      .dw-canvas-wrap {
        position: relative;
        width: 100%;
        height: 158px;
        border-radius: 12px;
        background: radial-gradient(circle at 50% 45%, #FEF3C7 0%, #F5EBD6 78%);
        border: 2px solid #2A231D;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
      }
      .dw-stage-cvs {
        width: 144px;
        height: 154px;
        border-radius: 10px;
        cursor: grab;
        display: block;
      }
      .dw-stage-cvs:active {
        cursor: grabbing;
      }
      .dw-turn-arrow {
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        width: 26px;
        height: 26px;
        border-radius: 999px;
        border: 2px solid #1E1B18;
        background: #FFF8EA;
        color: #1E1B18;
        font-size: 15px;
        font-weight: 800;
        line-height: 1;
        padding: 0;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: background-color 0.14s ease, color 0.14s ease;
      }
      .dw-turn-arrow.left { left: 6px; }
      .dw-turn-arrow.right { right: 6px; }
      .dw-turn-arrow:hover {
        background: #FDE68A;
        color: #1E1B18;
      }
      .dw-stage-meta {
        width: 100%;
        text-align: center;
      }
      .dw-stage-name {
        font-size: 13.5px;
        font-weight: 800;
        color: #1E1B18;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .dw-stage-progress {
        font-size: 11.5px;
        color: #574B3F;
        font-weight: 700;
        margin-top: 2px;
      }
      .dw-stage-bar {
        width: 100%;
        height: 6px;
        border-radius: 999px;
        background: #F5EBD6;
        border: 1.5px solid #2A231D;
        overflow: hidden;
        margin-top: 6px;
      }
      .dw-stage-bar-fill {
        height: 100%;
        border-radius: 999px;
        background: #16A34A;
        transition: width 0.24s ease;
      }
      .dw-cta-btn {
        width: 100%;
        height: 36px;
        border-radius: 11px;
        border: 2px solid #1E1B18;
        background: #16A34A;
        color: #FFFFFF;
        font-size: 13px;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 0 3px 0 #1E1B18;
        transition: background-color 0.14s ease, transform 0.12s ease;
      }
      .dw-cta-btn:hover {
        background: #15803D;
        transform: translateY(-1px);
      }
      .dw-cta-btn.is-unlock {
        border-color: #1E1B18;
        background: #F59E0B;
        color: #1E1B18;
        box-shadow: 0 3px 0 #1E1B18;
      }
      .dw-stage-ghost-row {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 6px;
        width: 100%;
      }
      .dw-ghost-btn {
        height: 30px;
        border-radius: 9px;
        border: 2px solid #2A231D;
        background: #FAF1DE;
        color: #1E1B18;
        font-size: 11.5px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        padding: 0 6px;
        box-shadow: 0 2px 0 #1E1B18;
        transition: background-color 0.14s ease, transform 0.12s ease;
      }
      .dw-ghost-btn:hover {
        background: #FDE68A;
        transform: translateY(-1px);
      }
      /* Tab 1 Right Filter Row & 3-Column Visual Cards */
      .dw-filter-row {
        display: flex;
        align-items: center;
        gap: 7px;
        margin-bottom: 9px;
      }
      .dw-cat-select {
        height: 33px;
        border-radius: 10px;
        border: 2px solid #2A231D;
        background: #FFFFFF;
        color: #1E1B18;
        font-size: 12px;
        font-weight: 700;
        padding: 0 8px;
        outline: none;
        cursor: pointer;
        max-width: 180px;
        flex-shrink: 0;
      }
      .dw-cat-select:focus {
        border-color: #D97706;
      }
      .dw-search {
        flex: 1;
        min-width: 110px;
        height: 33px;
        border-radius: 10px;
        border: 2px solid #2A231D;
        background: #FFFFFF;
        color: #1E1B18;
        padding: 0 10px;
        font-size: 12px;
        font-weight: 600;
        outline: none;
      }
      .dw-search::placeholder {
        color: #78695B;
      }
      .dw-search:focus {
        border-color: #D97706;
      }
      .dw-mix-toggle {
        height: 33px;
        border-radius: 10px;
        border: 2px solid #2A231D;
        background: #FAF1DE;
        color: #1E1B18;
        font-size: 12px;
        font-weight: 800;
        padding: 0 12px;
        cursor: pointer;
        white-space: nowrap;
        flex-shrink: 0;
        box-shadow: 0 2px 0 #1E1B18;
        transition: background-color 0.14s ease, color 0.14s ease;
      }
      .dw-mix-toggle:hover {
        background: #FDE68A;
      }
      .dw-mix-toggle.active {
        background: #1E1B18;
        border-color: #1E1B18;
        color: #FFF8EA;
      }
      .dw-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
      }
      @media (max-width: 640px) {
        .dw-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      .dw-card {
        border-radius: 12px;
        padding: 9px 10px;
        background: #FFFFFF;
        border: 2px solid #2A231D;
        display: flex;
        flex-direction: column;
        gap: 5px;
        cursor: pointer;
        min-width: 0;
        transition: transform 0.13s ease, border-color 0.14s ease, background-color 0.14s ease;
      }
      .dw-card:hover {
        transform: translateY(-1px);
        border-color: #D97706;
        background: #FFFBF0;
      }
      .dw-card.is-worn {
        background: #DCFCE7;
        border: 2.5px solid #1E1B18;
        box-shadow: 0 3px 0 #1E1B18;
      }
      .dw-card.is-preview:not(.is-worn) {
        border-color: #D97706;
        background: #FEF3C7;
      }
      .dw-card-top {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
      }
      .dw-swatch {
        display: inline-block;
        width: 12px;
        height: 12px;
        border-radius: 999px;
        border: 1.5px solid #1E1B18;
        flex-shrink: 0;
      }
      .dw-card-name {
        flex: 1;
        min-width: 0;
        font-size: 12px;
        font-weight: 800;
        color: #1E1B18;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .dw-card-bottom {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
        font-size: 11px;
      }
      .dw-card-status.is-worn {
        color: #15803D;
        font-weight: 800;
      }
      .dw-card-status.is-owned {
        color: #574B3F;
        font-weight: 700;
      }
      .dw-card-status.is-locked {
        color: #1E1B18;
        background: #FEF3C7;
        border: 1.5px solid #1E1B18;
        padding: 1px 7px;
        border-radius: 999px;
        font-size: 10.5px;
        font-weight: 800;
      }
      .dw-gacha-excl-pill {
        display: inline-flex;
        align-items: center;
        padding: 0 6px;
        border-radius: 999px;
        background: #F3E8FF;
        border: 1.5px solid #1E1B18;
        color: #6B21A8;
        font-size: 9.5px;
        font-weight: 900;
        white-space: nowrap;
      }
      .dw-card-code {
        font-size: 10px;
        font-weight: 700;
        color: #78695B;
        flex-shrink: 0;
      }
      .dw-fav-btn {
        width: 22px;
        height: 22px;
        border-radius: 999px;
        border: 1px solid transparent;
        background: transparent;
        color: #78695B;
        font-size: 13px;
        line-height: 1;
        padding: 0;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        transition: transform 0.13s ease, color 0.14s ease;
      }
      .dw-fav-btn:hover {
        transform: scale(1.12);
        color: #E11D48;
      }
      .dw-fav-btn.is-fav {
        color: #E11D48;
      }
      /* Mix-and-Match Sub-Panel */
      .dw-mix-subtabs {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 4px;
        background: #F4E4C1;
        border: 2px solid #2A231D;
        border-radius: 11px;
        padding: 3px;
        margin-bottom: 8px;
      }
      .dw-mix-subtab {
        height: 28px;
        border-radius: 8px;
        border: 1.5px solid transparent;
        background: transparent;
        color: #574B3F;
        font-size: 11.5px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        transition: all 0.14s ease;
      }
      .dw-mix-subtab:hover {
        color: #1E1B18;
        background: #FFF8EA;
      }
      .dw-mix-subtab.active {
        background: #1E1B18;
        color: #FFF8EA;
        border-color: #1E1B18;
      }
      .dw-mix-box {
        border-radius: 13px;
        padding: 10px;
        background: #FAF1DE;
        border: 2px solid #2A231D;
      }
      .dw-part-chips {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 6px;
      }
      @media (max-width: 640px) {
        .dw-part-chips {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      .dw-part-btn {
        border-radius: 10px;
        border: 2px solid #2A231D;
        background: #FFFFFF;
        color: #1E1B18;
        padding: 6px 8px;
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        min-width: 0;
        text-align: left;
        transition: all 0.13s ease;
      }
      .dw-part-btn:hover {
        background: #FEF3C7;
        border-color: #D97706;
      }
      .dw-part-btn.active {
        background: #FDE68A;
        border-color: #1E1B18;
        color: #1E1B18;
        font-weight: 800;
        box-shadow: 0 2px 0 #1E1B18;
      }
      .dw-part-btn span.dw-part-lbl {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      /* Coworker Runway (inside Tab 1 dropdown) */
      .dw-runway-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
      }
      @media (max-width: 640px) {
        .dw-runway-grid {
          grid-template-columns: 1fr;
        }
      }
      .dw-runway-card {
        display: flex;
        gap: 9px;
        align-items: center;
        padding: 9px 11px;
        border-radius: 13px;
        background: #FFFFFF;
        border: 2px solid #2A231D;
      }
      .dw-runway-cvs {
        width: 64px;
        height: 74px;
        border-radius: 10px;
        background: #F5EBD6;
        border: 1.5px solid #2A231D;
        flex-shrink: 0;
      }
      /* Tab 2 & Tab 3 Warm Parchment Structured Sections */
      .dw-panel-stack {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .dw-section-card {
        background: #FFFFFF;
        border: 2px solid #2A231D;
        border-radius: 15px;
        padding: 12px 14px;
        display: flex;
        flex-direction: column;
        gap: 9px;
      }
      .dw-section-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }
      .dw-section-title {
        font-size: 13.5px;
        font-weight: 800;
        color: #1E1B18;
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .dw-section-sub {
        font-size: 11.5px;
        font-weight: 600;
        color: #574B3F;
      }
      .dw-maturity-chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 10px;
        border-radius: 999px;
        background: #FEF3C7;
        border: 1.5px solid #1E1B18;
        color: #1E1B18;
        font-size: 11.5px;
        font-weight: 800;
        white-space: nowrap;
      }
      .dw-role-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
      }
      @media (max-width: 640px) {
        .dw-role-grid {
          grid-template-columns: 1fr;
        }
      }
      .dw-role-card {
        border-radius: 12px;
        padding: 9px 11px;
        background: #FAF1DE;
        border: 2px solid #2A231D;
        color: #1E1B18;
        text-align: left;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        gap: 4px;
        transition: background-color 0.14s ease, border-color 0.14s ease;
      }
      .dw-role-card:hover {
        background: #FEF3C7;
      }
      .dw-role-card.active {
        background: #FDE68A;
        border: 2.5px solid #1E1B18;
        box-shadow: 0 3px 0 #1E1B18;
        color: #1E1B18;
      }
      .dw-four-dims-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 7px;
      }
      @media (max-width: 680px) {
        .dw-four-dims-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      .dw-dim-card {
        display: flex;
        flex-direction: column;
        gap: 3px;
        padding: 8px 9px;
        border-radius: 11px;
        background: #FAF1DE;
        border: 2px solid #2A231D;
        color: #1E1B18;
        font-size: 11px;
        line-height: 1.38;
      }
      .dw-dim-card.is-lit {
        background: #DCFCE7;
        border-color: #1E1B18;
      }
      .dw-mood-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 7px;
      }
      @media (max-width: 640px) {
        .dw-mood-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      .dw-mood-pill {
        height: 33px;
        border-radius: 10px;
        border: 2px solid #2A231D;
        background: #FAF1DE;
        color: #1E1B18;
        padding: 0 10px;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
        transition: background-color 0.14s ease, border-color 0.14s ease;
      }
      .dw-mood-pill:hover {
        background: #FEF3C7;
      }
      .dw-mood-pill.active {
        background: #FDE68A;
        border: 2px solid #1E1B18;
        box-shadow: 0 2px 0 #1E1B18;
        color: #1E1B18;
        font-weight: 800;
      }
      .dw-subtle-btn {
        height: 30px;
        border-radius: 9px;
        border: 2px solid #1E1B18;
        background: #FAF1DE;
        color: #1E1B18;
        padding: 0 11px;
        font-size: 11.5px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        box-shadow: 0 2px 0 #1E1B18;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        transition: background-color 0.14s ease, transform 0.12s ease;
      }
      .dw-subtle-btn:hover {
        background: #FDE68A;
        transform: translateY(-1px);
      }
      .dw-subtle-btn.accent {
        background: #16A34A;
        border-color: #1E1B18;
        color: #FFFFFF;
        font-weight: 800;
      }
      .dw-subtle-btn.accent:hover {
        background: #15803D;
      }
      .dw-gifts-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 9px;
      }
      @media (max-width: 720px) {
        .dw-gifts-grid {
          grid-template-columns: 1fr;
        }
      }
      .dw-species-card {
        background: #FAF1DE;
        border: 2px solid #2A231D;
        border-radius: 14px;
        padding: 10px 12px;
        margin-bottom: 10px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .dw-species-grid {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 6px;
      }
      @media (max-width: 720px) {
        .dw-species-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      .dw-species-pill {
        height: 31px;
        border-radius: 9px;
        border: 2px solid #2A231D;
        background: #FFFFFF;
        color: #1E1B18;
        padding: 0 6px;
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        min-width: 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        transition: background-color 0.14s ease, transform 0.12s ease;
      }
      .dw-species-pill:hover {
        background: #FEF3C7;
        transform: translateY(-1px);
      }
      .dw-species-pill.active {
        background: #FDE68A;
        border: 2px solid #1E1B18;
        box-shadow: 0 2px 0 #1E1B18;
        color: #1E1B18;
        font-weight: 900;
      }
      .dw-rand-species-btn {
        height: 30px;
        border-radius: 10px;
        border: 2px solid #1E1B18;
        background: #F59E0B;
        color: #1E1B18;
        padding: 0 12px;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        box-shadow: 0 2px 0 #1E1B18;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        transition: transform 0.12s ease, background-color 0.14s ease;
      }
      .dw-rand-species-btn:hover {
        background: #FBBF24;
        transform: translateY(-1px);
      }
      .dw-tier-box {
        background: #FAF1DE;
        border: 2px solid #2A231D;
        border-radius: 12px;
        padding: 10px 12px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .dw-tier-ladder {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 6px;
      }
      .dw-tier-step {
        padding: 5px 7px;
        border-radius: 9px;
        background: #FFFFFF;
        border: 1.5px solid #2A231D;
        color: #574B3F;
        font-size: 11.5px;
        font-weight: 700;
        text-align: center;
        white-space: nowrap;
      }
      .dw-tier-step.is-reached {
        color: #15803D;
        background: #DCFCE7;
        border-color: #1E1B18;
      }
      .dw-tier-step.is-current {
        background: #FDE68A;
        border: 2px solid #1E1B18;
        color: #1E1B18;
        font-weight: 900;
      }
      .dw-gift-card {
        background: #FFFFFF;
        border: 2px solid #2A231D;
        border-radius: 14px;
        padding: 12px 13px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 8px;
      }
      .dw-presets-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 7px;
      }
      @media (max-width: 680px) {
        .dw-presets-grid {
          grid-template-columns: 1fr;
        }
      }
      .dw-preset-card {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        padding: 7px 9px;
        border-radius: 11px;
        background: #FAF1DE;
        border: 2px solid #2A231D;
        min-width: 0;
      }
      .dw-preset-main {
        flex: 1;
        min-width: 0;
        border: none;
        background: transparent;
        color: #1E1B18;
        text-align: left;
        cursor: pointer;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 1px;
      }
      .dw-preset-main:hover {
        color: #B45309;
      }
      .dw-dept-grid {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .dw-color-dot {
        display: inline-block;
        width: 9px;
        height: 9px;
        border-radius: 999px;
        border: 1.5px solid #1E1B18;
        flex-shrink: 0;
      }
      .dw-lookcode-row {
        display: flex;
        align-items: center;
        gap: 7px;
        flex-wrap: wrap;
      }
      .dw-lookcode-inp {
        flex: 1;
        min-width: 170px;
        height: 32px;
        border-radius: 9px;
        border: 2px solid #2A231D;
        background: #FFFFFF;
        color: #1E1B18;
        padding: 0 10px;
        font-size: 12px;
        font-weight: 600;
        outline: none;
      }
      .dw-lookcode-inp:focus {
        border-color: #D97706;
      }
      /* Shared Polaroid & Gacha Modal Styles (Warm Parchment + Black Border) */
      .dw-pill-btn {
        border-radius: 9px;
        border: 2px solid #1E1B18;
        background: #FAF1DE;
        color: #1E1B18;
        padding: 4px 10px;
        font-size: 11.5px;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 0 2px 0 #1E1B18;
        transition: background-color 0.14s ease, transform 0.12s ease;
        white-space: nowrap;
      }
      .dw-pill-btn:hover {
        background: #FDE68A;
        transform: translateY(-1px);
      }
      .dw-pill-btn.active {
        background: #1E1B18;
        border-color: #1E1B18;
        color: #FFF8EA;
        font-weight: 800;
      }
      .dw-pill-btn.cta {
        width: 100%;
        padding: 7px 12px;
        background: #16A34A;
        border-color: #1E1B18;
        color: #FFFFFF;
        font-size: 12.5px;
        font-weight: 800;
      }
      .dw-lookbook-backdrop {
        position: fixed;
        inset: 0;
        z-index: 260;
        background: rgba(30, 27, 24, 0.56);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
      }
      .dw-lookbook-dialog {
        width: min(460px, calc(100vw - 28px));
        max-height: calc(100vh - 32px);
        overflow-y: auto;
        border-radius: 20px;
        padding: 18px 20px;
        background: #FFF8EA;
        border: 3px solid #1E1B18;
        box-shadow: 0 8px 0 #1E1B18, 0 18px 40px rgba(30, 27, 24, 0.28);
        color: #1E1B18;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
      }
      .dw-lookbook-img {
        width: min(310px, 100%);
        height: auto;
        border-radius: 14px;
        border: 2px solid #1E1B18;
        box-shadow: 0 6px 0 #1E1B18;
      }
      .dw-prog-track {
        width: 100%;
        height: 7px;
        border-radius: 999px;
        background: #F5EBD6;
        border: 1.5px solid #2A231D;
        overflow: hidden;
      }
      .dw-prog-fill {
        height: 100%;
        border-radius: 999px;
        background: #16A34A;
        transition: width 0.26s ease;
      }
      @keyframes dwGachaPop {
        0% { transform: scale(0.92); opacity: 0; }
        100% { transform: scale(1); opacity: 1; }
      }
      .dw-gacha-pop {
        animation: dwGachaPop 0.22s cubic-bezier(0.16, 1, 0.3, 1);
      }
    `;
    document.head.appendChild(style);
  }

  let activeTurntableRaf = 0;
  let globalDragBound = false;
  let activeDragSession = null;
  const mountedContainers = new Set();

  function ensureGlobalTurntableDragListener() {
    if (globalDragBound || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    globalDragBound = true;
    window.addEventListener('pointermove', ev => {
      if (!activeDragSession || !activeDragSession.dragging) return;
      const dx = ev.clientX - activeDragSession.lastX;
      activeDragSession.lastX = ev.clientX;
      activeDragSession.onDelta(dx * 0.035);
    }, { passive: true });
    window.addEventListener('pointerup', () => {
      if (activeDragSession) activeDragSession.dragging = false;
    }, { passive: true });
  }

  function isOwnedWardrobeContainer(el, token) {
    if (!el) return false;
    if (typeof el.isConnected === 'boolean' && !el.isConnected) {
      mountedContainers.delete(el);
      return false;
    }
    if (!el.dataset || el.dataset.mountOwner !== 'wardrobe') {
      mountedContainers.delete(el);
      return false;
    }
    if (token && el._dwMountToken !== token) {
      return false;
    }
    return true;
  }

  function resolveMainTabKey(optsOrKey) {
    if (typeof optsOrKey === 'string') {
      const s = optsOrKey.trim().toLowerCase();
      if (s === 'identity' || s === 'role' || s === 'pizza' || s === 'status' || s === 'profile' || s === 'mood') return 'identity';
      if (s === 'gifts' || s === 'daily' || s === 'gacha' || s === 'commission' || s === 'lookcode' || s === 'presets') return 'gifts';
      return 'wardrobe';
    }
    const opts = isPlainObj(optsOrKey) ? optsOrKey : {};
    if (opts.mainTab) return resolveMainTabKey(String(opts.mainTab));
    const focusRaw = String(opts.focus || opts.section || '').trim().toLowerCase();
    if (focusRaw) {
      const fromFocus = resolveMainTabKey(focusRaw);
      if (fromFocus !== 'wardrobe') return fromFocus;
    }
    const tabRaw = String(opts.tab || '').trim().toLowerCase();
    if (tabRaw) {
      const fromTab = resolveMainTabKey(tabRaw);
      if (fromTab !== 'wardrobe') return fromTab;
    }
    if (opts.lookCode) return 'gifts';
    return 'wardrobe';
  }

  function buildPizzaIdentityStripHtml() {
    const ds = getDS();
    const curAnon = ds && ds.state && ds.state.anonId ? String(ds.state.anonId).trim() : '绿洲同事';
    const isNickLocked = Boolean(ds && ds.state && (ds.state.customNicknameLocked || ds.state.customNicknameSet));
    const deptList = (ds && Array.isArray(ds.DEPARTMENTS_11) && ds.DEPARTMENTS_11.length > 0)
      ? ds.DEPARTMENTS_11
      : [{ id: 'dept_agent', name: '新加坡智能体组', icon: '🌴', farmName: '晴空椰林菜园' }];
    const curDeptId = (ds && typeof ds.getMyDeptId === 'function') ? ds.getMyDeptId() : 'dept_agent';
    const pizzaInfo = getPizzaRoleState();
    const tierProg = pizzaInfo.tierProgress || getSafeOasisTierProgress();
    const moodInfo = getInfoflowMoodState();
    const fourDims = pizzaInfo.fourDims || resolveOrganicFourDims(getDS(), null);
    const orderedRoles = ['BizDriver', 'Architect', 'ProdBuilder'].map(resolvePizzaRoleMeta);
    const moodShortLabels = {
      online_focus: '🟢 专注干活中',
      collab_discuss: '🟡 随时可聊',
      ai_pair: '🟣 AI结对中',
      coffee_break: '🔵 喝茶休息中',
    };
    const tierSteps = [
      { num: 1, label: '🌱 1阶·新芽' },
      { num: 2, label: '🌟 2阶·巧匠' },
      { num: 3, label: '👑 3阶·宗师' },
    ];
    return `
      <div class="dw-panel-stack" data-pizza-strip="1" role="region" aria-label="🧭 身份与状态">
        <div class="dw-section-card">
          <div class="dw-section-head">
            <span class="dw-section-title">🪪 我的绿洲身份卡 · 名字与所属部门</span>
            <span class="dw-section-sub">改名与切部门即刻同步联机队友</span>
          </div>
          <div style="display:flex;gap:7px;flex-wrap:wrap;align-items:center">
            <input type="text" class="dw-search" id="dw-nick-inp" maxlength="16" value="${esc(curAnon)}" placeholder="输入你的绿洲名字（如：水獭摸鱼侠）…" style="flex:1;min-width:140px" />
            <button type="button" class="dw-subtle-btn accent" id="dw-nick-save-btn">✏️ 保存改名</button>
            ${isNickLocked ? `<button type="button" class="dw-subtle-btn" id="dw-nick-reset-btn" title="恢复随萌宠自动变化的称号">🎲 随机称号</button>` : ''}
          </div>
          <div style="display:flex;gap:7px;flex-wrap:wrap;align-items:center;margin-top:2px">
            <span style="font-size:12px;font-weight:800;color:#1E1B18">🏡 所属部门（11大菜园）：</span>
            <select class="dw-cat-select" id="dw-dept-select" style="flex:1;max-width:none;min-width:170px">
              ${deptList.map(d => `<option value="${esc(d.id)}"${d.id === curDeptId ? ' selected' : ''}>${esc(d.icon || '🏡')} ${esc(d.name)}（${esc(d.farmName || '')}）</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="dw-section-card">
          <div class="dw-section-head">
            <span class="dw-section-title">🍕 New Pizza Team 角色与阶梯成长</span>
            <span class="dw-maturity-chip" title="${esc(tierProg.nextHint)}">
              ${esc(tierProg.tierBadge)}
            </span>
          </div>
          <div class="dw-tier-box" data-oasis-tier-box="1">
            <div class="dw-tier-ladder">
              ${tierSteps.map(st => {
                const isCur = tierProg.tierNum === st.num;
                const isReached = tierProg.tierNum >= st.num;
                return `<div class="dw-tier-step ${isCur ? 'is-current' : (isReached ? 'is-reached' : '')}">${esc(st.label)}${isCur ? ' · 当前' : ''}</div>`;
              }).join('')}
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11.5px">
              <span style="color:#1E1B18;font-weight:800">${tierProg.isMax ? '👑 已满阶登顶' : `升级经验进度：${tierProg.exp} / ${tierProg.nextExp} EXP (${tierProg.pct}%)`}</span>
              <span style="color:#B45309;font-weight:700;font-size:11px">${esc(tierProg.nextHint)}</span>
            </div>
            <div class="dw-prog-track"><div class="dw-prog-fill" style="width:${tierProg.pct}%;background:linear-gradient(90deg,#16A34A,#F59E0B)"></div></div>
          </div>
          <div class="dw-role-grid">
            ${orderedRoles.map(r => {
              const isAct = pizzaInfo.roleId === r.id;
              return `
                <button type="button" class="dw-role-card ${isAct ? 'active' : ''}" data-pizza-role="${esc(r.id)}" title="${esc(r.label)} · ${esc(r.desc)}">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:4px">
                    <span style="font-size:12.5px;font-weight:800;color:#1E1B18">${esc(r.icon)} ${esc(r.code)}</span>
                    <span style="font-size:11px;font-weight:800;color:${isAct ? '#15803D' : '#574B3F'}">${isAct ? '✓ 当前' : esc(r.zhName)}</span>
                  </div>
                  <div style="font-size:11px;color:#574B3F;line-height:1.4">${esc(r.desc)}</div>
                </button>
              `;
            }).join('')}
          </div>
          <div class="dw-section-head" style="padding-top:2px">
            <span style="font-size:11px;color:#574B3F;line-height:1.38">${esc(pizzaInfo.note)}</span>
            <div style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap">
              <button type="button" class="dw-subtle-btn" id="dw-btn-open-onboard" data-dw-open-onboard="1" title="查看三大角色立身说明或重选主修身份">
                🔄 重选立身说明
              </button>
              <button type="button" class="dw-subtle-btn accent" id="dw-btn-goto-laomo" data-dw-goto-laomo="1" title="前往东门基地找老墨上传 Skill 作品种进空田地，加速升阶">
                🐪 去东门传作品升阶
              </button>
            </div>
          </div>
        </div>

        <div class="dw-section-card">
          <div class="dw-section-head">
            <span class="dw-section-title">✨ 四维自然点亮 <span style="font-weight:600;color:#574B3F;font-size:11.5px">· ${esc(PIZZA_DIMS_MANTRA)}</span></span>
            <span class="dw-section-sub">已点亮 <b style="color:#15803D">${fourDims.litCount}/${fourDims.totalCount}</b></span>
          </div>
          <div class="dw-four-dims-grid" data-four-dims-strip="1" aria-label="Think × Build × AI first × Own 四维自然点亮条">
            ${fourDims.items.map(dim => `
              <div class="dw-dim-card ${dim.lit ? 'is-lit' : ''}" data-four-dim="${esc(dim.id)}" title="${esc(dim.fullHint)}">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:4px">
                  <span style="font-size:11.5px;font-weight:800;color:#1E1B18">${esc(dim.icon)} ${esc(dim.label)}</span>
                  <span style="font-size:10.5px;font-weight:800;color:${dim.lit ? '#15803D' : '#78695B'}">${dim.lit ? '★ 已点亮' : '☆ 待点亮'}</span>
                </div>
                <div style="color:#574B3F">${esc(dim.hint)}</div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="dw-section-card">
          <div class="dw-section-head">
            <span class="dw-section-title">💬 大厅四色在线状态</span>
            <span class="dw-section-sub" style="color:${moodInfo.claimedToday ? '#15803D' : '#574B3F'};font-weight:700">
              ${moodInfo.claimedToday ? '✓ 今日 +10✨ 已领' : `首同步奖励 +${moodInfo.bonus}✨`}
            </span>
          </div>
          <div class="dw-mood-grid">
            ${INFOFLOW_MOOD_STATUSES.map(m => {
              const mAct = moodInfo.statusId === m.id;
              const compactLbl = moodShortLabels[m.id] || m.label;
              return `
                <button type="button" class="dw-mood-pill ${mAct ? 'active' : ''}" data-infoflow-mood="${esc(m.id)}" title="${esc(compactLbl)} · ${esc(m.hint)}">
                  ${esc(compactLbl)}
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function buildDailyGiftsTabHtml(studioCtx = {}) {
    const w = ensureWardrobeState();
    const theme = studioCtx.theme || getDailyTheme();
    const presets = studioCtx.presets || getOutfitPresets();
    const gachaInfo = studioCtx.gachaInfo || getGachaStatus();
    const luckyInfo = studioCtx.luckyInfo || getTodayLuckyColor();

    return `
      <div class="dw-panel-stack" data-gifts-panel="1" role="region" aria-label="🎁 每日穿搭礼">
        <div class="dw-gifts-grid">
          <div class="dw-gift-card">
            <div>
              <div class="dw-section-head">
                <span class="dw-section-title">🎁 每日免费抽新衣</span>
                <span class="dw-section-sub">${gachaInfo.unlockedCount}/${gachaInfo.totalCount}</span>
              </div>
              <div style="font-size:11.5px;color:#574B3F;margin-top:4px;line-height:1.4">
                ${gachaInfo.allCollected ? '全图鉴已集齐，抽蛋额外赠满贯礼' : '每日免费 1 抽 · 100% 必出尚未拥有的全新服饰'}
              </div>
            </div>
            <button type="button" class="dw-subtle-btn ${gachaInfo.freeAvailable ? 'accent' : ''}" style="width:100%;height:30px" id="dw-btn-gacha">
              ${gachaInfo.freeAvailable
                ? '🎁 每日免费抽新衣'
                : (gachaInfo.allCollected ? `🏆 满贯扭蛋 (${gachaInfo.paidCost}✨)` : `🎰 再抽一件 (${gachaInfo.paidCost}✨ · 剩${gachaInfo.remainingLocked})`)}
            </button>
          </div>

          <div class="dw-gift-card">
            <div>
              <div class="dw-section-head">
                <span class="dw-section-title">✨ 今日主题</span>
                <span class="dw-section-sub" style="color:${theme.claimed ? '#15803D' : (theme.matched ? '#B45309' : '#574B3F')};font-weight:800">
                  ${theme.claimed ? '✓ 已领' : (theme.matched ? '已匹配' : '+25✨')}
                </span>
              </div>
              <div style="font-size:11.5px;color:#1E1B18;font-weight:700;margin-top:4px;line-height:1.4">
                ${esc(theme.title)}
              </div>
            </div>
            <div style="display:flex;gap:6px">
              ${!theme.matched ? `<button type="button" class="dw-subtle-btn" style="flex:1;height:30px" id="dw-btn-theme-fit">穿主题款</button>` : ''}
              <button type="button" class="dw-subtle-btn ${theme.canClaim ? 'accent' : ''}" style="flex:1;height:30px" id="dw-btn-claim-ootd">
                ${theme.claimed ? '✓ 已领 +25✨' : '🎁 领 +25✨'}
              </button>
            </div>
          </div>
        </div>

        <div class="dw-section-card">
          <div class="dw-section-head">
            <span class="dw-section-title">❤️ 常用 3 槽秒换</span>
            <button type="button" class="dw-subtle-btn" id="dw-btn-lucky-color" title="换上契合今日幸运色的潮服">
              <span class="dw-color-dot" style="background:${esc(luckyInfo.hex)}"></span>
              今日幸运色·${esc(luckyInfo.name)}${luckyInfo.bonusClaimed ? '' : ` (+${luckyInfo.bonus}✨)`}
            </button>
          </div>
          <div class="dw-presets-grid">
            ${presets.map(p => `
              <div class="dw-preset-card">
                <button type="button" class="dw-preset-main" data-preset-apply="${esc(p.key)}" title="一键换上：${esc(p.name)}">
                  <span style="font-size:11.5px;font-weight:800;color:#1E1B18">${esc(p.icon)} ${esc(p.label)}</span>
                  <span style="font-size:11px;color:#574B3F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.name)}</span>
                </button>
                <button type="button" class="dw-subtle-btn" style="height:24px;padding:0 7px;font-size:10.5px" data-preset-save="${esc(p.key)}" title="将当前穿搭存入此槽位">存当前</button>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="dw-section-card">
          <div class="dw-section-head">
            <span class="dw-section-title">🚩 六部应援服</span>
            <span class="dw-section-sub">点击免费一键试穿部门代表装</span>
          </div>
          <div class="dw-dept-grid">
            ${DEPT_SIGNATURE_OUTFITS.map(d => {
              const deptWorn = w.mode === 'set' && w.equippedOutfitId === d.outfitId;
              return `
                <button type="button" class="dw-subtle-btn ${deptWorn ? 'accent' : ''}" data-dept-fit="${esc(d.deptId)}" title="换上【${esc(d.deptName)}】代表潮服 ${esc(d.code)} ${esc(d.outfitName)}">
                  <span class="dw-color-dot" style="background:${esc(d.accent)}"></span>
                  ${esc(d.badgeLabel)}
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function buildWardrobeTabHtml(studioCtx = {}) {
    const w = ensureWardrobeState();
    const prev = studioCtx.prev || getEquippedOutfit();
    const gachaInfo = studioCtx.gachaInfo || getGachaStatus();
    const unlockedCnt = typeof studioCtx.unlockedCnt === 'number' ? studioCtx.unlockedCnt : w.unlockedOutfits.length;
    const totalCnt = OUTFIT_CATALOG.length;
    const progPct = Math.min(100, Math.round((unlockedCnt / totalCnt) * 100));
    const isPrevCustom = Boolean(prev && prev.isCustom);
    const prevUnlocked = studioCtx.prevUnlocked !== undefined ? studioCtx.prevUnlocked : (isPrevCustom ? true : isUnlocked(prev.id));
    const rightHtml = studioCtx.rightHtml || '';
    const speciesList = getAvatarSpeciesCatalog();
    const curSpeciesId = getPlayerAvatarSpecies();
    const curSpeciesMeta = speciesList.find(s => s.id === curSpeciesId) || speciesList[0];

    return `
      <div class="dw-shell">
        <div class="dw-stage-card">
          <div class="dw-canvas-wrap">
            <button type="button" class="dw-turn-arrow left" id="dw-rot-left" title="向左旋转" aria-label="向左旋转">‹</button>
            <canvas class="dw-stage-cvs" id="dw-preview-cvs" width="144" height="154" data-base-w="144" data-base-h="154" title="拖动旋转 360° 预览"></canvas>
            <button type="button" class="dw-turn-arrow right" id="dw-rot-right" title="向右旋转" aria-label="向右旋转">›</button>
          </div>
          <div class="dw-stage-meta">
            <div style="font-size:11.5px;font-weight:800;color:#B45309;margin-bottom:2px">${esc(curSpeciesMeta.icon)} ${esc(curSpeciesMeta.name)} · 👑 ${Number(studioCtx.curPts || 0)}✨</div>
            <div class="dw-stage-name" title="${esc(prev.code || '')} ${esc(prev.name)}">${esc(prev.name)}</div>
            <div class="dw-stage-progress">已集齐 ${unlockedCnt}/${totalCnt}</div>
            <div class="dw-stage-bar"><div class="dw-stage-bar-fill" style="width:${progPct}%"></div></div>
          </div>
          <button type="button" class="dw-cta-btn ${prevUnlocked ? '' : 'is-unlock'} ${studioCtx.shakeBtn ? 'dw-shake' : ''}" id="dw-btn-apply" data-dw-primary-action="${prevUnlocked ? 'done' : 'unlock'}">
            ${prevUnlocked
              ? '✨ 穿好出发'
              : (Number(studioCtx.curPts || 0) < Number(prev.unlockCost || 35)
                ? `🔒 ${prev.unlockCost}✨ 解锁 (差${Math.max(1, Number(prev.unlockCost || 35) - Number(studioCtx.curPts || 0))}✨)`
                : `🔒 ${prev.unlockCost}✨ 立即解锁`)}
          </button>
          <div class="dw-stage-ghost-row">
            <button type="button" class="dw-ghost-btn" id="dw-btn-random">🎲 随机换一身</button>
            <button type="button" class="dw-ghost-btn" id="dw-btn-lookbook">📸 拍立得</button>
          </div>
        </div>
        <div style="min-width:0">
          <div class="dw-species-card" data-species-selector="1" role="region" aria-label="🐾 本体萌宠形象（10款）">
            <div class="dw-section-head">
              <span class="dw-section-title">🐾 本体萌宠形象（10款）</span>
              <div style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap">
                <button type="button" class="dw-rand-species-btn" id="dw-btn-random-species" title="一键随机变身为 10 款可爱动物/云团形象之一">
                  🎲 随机变身
                </button>
                <button type="button" class="dw-subtle-btn ${gachaInfo.freeAvailable ? 'accent' : ''}" id="dw-btn-quick-gacha" title="每日免费抽一件尚未拥有的新衣">
                  ${gachaInfo.freeAvailable ? '🎁 每日免费抽新衣' : `🎰 抽新衣 (${gachaInfo.paidCost}✨)`}
                </button>
              </div>
            </div>
            <div class="dw-species-grid">
              ${speciesList.map(sp => {
                const isAct = sp.id === curSpeciesId;
                return `
                  <button type="button" class="dw-species-pill ${isAct ? 'active' : ''}" data-avatar-species="${esc(sp.id)}" title="切换本体形象为：${esc(sp.icon)} ${esc(sp.name)}">
                    <span>${esc(sp.icon)}</span><span>${esc(sp.name)}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
          ${rightHtml}
        </div>
      </div>
    `;
  }

  function buildMirrorStudioHtml(studioCtx = {}) {
    const mainTab = resolveMainTabKey(studioCtx.mainTab || 'wardrobe');
    const flashMsg = studioCtx.flashMsg || '';
    const theme = studioCtx.theme || getDailyTheme();
    const gachaInfo = studioCtx.gachaInfo || getGachaStatus();
    const hasGiftNotice = Boolean(gachaInfo.freeAvailable || theme.canClaim);
    const ds = getDS();
    const livePts = studioCtx.curPts !== undefined
      ? Math.max(0, Math.floor(Number(studioCtx.curPts) || 0))
      : (ds && ds.state ? Math.max(0, Math.floor(Number(ds.state.points) || 0)) : 240);

    let bodyHtml = '';
    if (mainTab === 'identity') {
      bodyHtml = buildPizzaIdentityStripHtml();
    } else if (mainTab === 'gifts') {
      bodyHtml = buildDailyGiftsTabHtml(studioCtx);
    } else {
      bodyHtml = buildWardrobeTabHtml(studioCtx);
    }

    return `
      <div class="dw-root" data-dw-active-tab="${esc(mainTab)}">
        <div class="dw-top-header-bar">
          <div class="dw-seg-nav" role="tablist" aria-label="随身衣橱功能导航">
            <button type="button" role="tab" aria-selected="${mainTab === 'wardrobe' ? 'true' : 'false'}" class="dw-seg-tab ${mainTab === 'wardrobe' ? 'active' : ''}" data-dw-main-tab="wardrobe">
              👗 换装衣橱
            </button>
            <button type="button" role="tab" aria-selected="${mainTab === 'identity' ? 'true' : 'false'}" class="dw-seg-tab ${mainTab === 'identity' ? 'active' : ''}" data-dw-main-tab="identity">
              🧭 身份与状态
            </button>
            <button type="button" role="tab" aria-selected="${mainTab === 'gifts' ? 'true' : 'false'}" class="dw-seg-tab ${mainTab === 'gifts' ? 'active' : ''}" data-dw-main-tab="gifts">
              🎁 每日穿搭礼${hasGiftNotice ? '<span class="dw-tab-dot" aria-hidden="true"></span>' : ''}
            </button>
          </div>
          <div class="dw-starlight-badge" id="dw-starlight-balance-badge" data-starlight-balance="1" title="在东门种作品、完成今日主题穿搭(+25✨)均可轻松获取星光">
            <span>✦ 当前星光余额：</span><b id="dw-starlight-balance-num">${livePts}</b><span>✨</span>
          </div>
        </div>
        ${flashMsg ? `
          <div class="dw-flash ${studioCtx.flashWarn ? 'is-warn' : ''}" role="status" aria-live="polite">
            <span>${esc(flashMsg)}</span>
            ${studioCtx.flashWarn ? `
              <span style="display:inline-flex;gap:6px;flex-wrap:wrap;flex-shrink:0">
                <button type="button" class="dw-subtle-btn accent" id="dw-warn-theme-btn">🎁 穿今日主题款 +25✨</button>
                <button type="button" class="dw-subtle-btn" style="background:#FEF3C7;color:#1E1B18" data-dw-goto-laomo="1">🚀 传送去作品铺 +50✨</button>
              </span>
            ` : ''}
          </div>
        ` : ''}
        ${bodyHtml}
      </div>
    `;
  }

  function renderWardrobePanel(containerEl, opts = {}) {
    if (!containerEl) return;
    ensureWardrobeStyles();
    const w = ensureWardrobeState();

    if (activeTurntableRaf) {
      cancelAnimationFrame(activeTurntableRaf);
      activeTurntableRaf = 0;
    }

    if (!containerEl.dataset) containerEl.dataset = {};
    containerEl.dataset.mountOwner = 'wardrobe';
    const mountToken = Symbol('wardrobe_mount');
    containerEl._dwMountToken = mountToken;
    mountedContainers.forEach(oldEl => {
      if (oldEl !== containerEl && (!oldEl.isConnected || !oldEl.dataset || oldEl.dataset.mountOwner !== 'wardrobe')) {
        mountedContainers.delete(oldEl);
      }
    });
    if (mountedContainers.size >= 4) {
      const oldest = mountedContainers.values().next().value;
      if (oldest && oldest !== containerEl) mountedContainers.delete(oldest);
    }
    mountedContainers.add(containerEl);

    const initMainTab = resolveMainTabKey(opts);
    const rawModeOrTab = normalizeCategoryKey(opts.mode || opts.tab || '');
    const initCat = (rawModeOrTab === 'runway' || rawModeOrTab === 'custom')
      ? rawModeOrTab
      : normalizeCategoryKey(opts.category || opts.tab || opts.mode || opts.rackIdx || 'all');
    const uiState = {
      mainTab: initMainTab,
      tab: (opts.mode === 'custom' || opts.tab === 'custom' || initCat === 'custom') ? 'custom' : 'sets',
      mixSlot: 'headId',
      category: initCat === 'custom' ? 'all' : initCat,
      colorFilter: normalizeMoodColorKey(opts.color || opts.colorKey || opts.colorFilter || 'all'),
      search: String(opts.search || ''),
      lookCodeInput: String(opts.lookCode || (w.mode === 'custom' ? buildCurrentLookCode({ mode: 'custom', customParts: w.customParts }).code : '')),
      previewId: w.mode === 'custom' ? 'custom_mix' : w.equippedOutfitId,
      angle: 0.22,
      autoSpin: true,
      flashMsg: '',
      flashWarn: false,
      shakeOid: '',
      draftParts: Object.assign({}, w.customParts),
    };

    function getPreviewTarget() {
      if (uiState.tab === 'custom' || uiState.previewId === 'custom_mix') {
        return resolveCustomAppearance(uiState.draftParts);
      }
      return getOutfitById(uiState.previewId);
    }

    function filterOutfits(favSetOpt) {
      return searchOutfits(uiState.search, {
        category: uiState.category,
        colorFilter: uiState.colorFilter,
        favSet: favSetOpt || (uiState.category === 'favorites' ? new Set(getFavoriteIds()) : null),
      });
    }

    function buildMixRightHtml() {
      const slots = [
        { key: 'headId', label: '🎩 头饰', list: HEADWEAR_CATALOG, isDye: false },
        { key: 'topId',  label: '🧥 上装', list: TOP_CATALOG,      isDye: false },
        { key: 'accId',  label: '🧋 配饰', list: ACCESSORY_CATALOG, isDye: false },
        { key: 'dyeId',  label: '🎨 染色', list: DYE_PALETTE,       isDye: true },
      ];
      const activeSlot = slots.find(s => s.key === uiState.mixSlot) || slots[0];
      const q = String(uiState.search || '').trim().toLowerCase();
      const visibleParts = q
        ? activeSlot.list.filter(item => String(item.name || '').toLowerCase().includes(q))
        : activeSlot.list;
      return `
        <div class="dw-mix-subtabs" role="tablist" aria-label="自由混搭部位">
          ${slots.map(s => `
            <button type="button" role="tab" aria-selected="${activeSlot.key === s.key ? 'true' : 'false'}" class="dw-mix-subtab ${activeSlot.key === s.key ? 'active' : ''}" data-mix-subtab="${esc(s.key)}">
              ${esc(s.label)}
            </button>
          `).join('')}
        </div>
        <div class="dw-mix-box">
          ${visibleParts.length === 0
            ? `<div style="text-align:center;color:#574B3F;font-size:12px;padding:18px 0">没有找到匹配的部件，换个关键词试试吧</div>`
            : `<div class="dw-part-chips">
                ${visibleParts.map(item => {
                  const isAct = uiState.draftParts[activeSlot.key] === item.id;
                  const lead = activeSlot.isDye
                    ? `<span class="dw-swatch" style="background:${esc(item.swatch)}"></span>`
                    : `<span>${esc(item.icon)}</span>`;
                  return `
                    <button type="button" class="dw-part-btn ${isAct ? 'active' : ''}" data-part-slot="${esc(activeSlot.key)}" data-part-id="${esc(item.id)}" title="${esc(item.name)}">
                      ${lead}<span class="dw-part-lbl">${esc(item.name)}</span>
                    </button>
                  `;
                }).join('')}
              </div>`}
        </div>
      `;
    }

    function renderContent() {
      if (!isOwnedWardrobeContainer(containerEl, mountToken)) return;
      const theme = getDailyTheme();
      const prev = getPreviewTarget();
      const unlockedCnt = w.unlockedOutfits.length;
      const ds = getDS();
      const curPts = ds && ds.state ? Math.floor(ds.state.points || 0) : 240;

      const isPrevCustom = Boolean(prev.isCustom);
      const prevUnlocked = isPrevCustom ? true : isUnlocked(prev.id);
      const isCurrentlyWorn = isPrevCustom
        ? (w.mode === 'custom' &&
          w.customParts.headId === uiState.draftParts.headId &&
          w.customParts.topId === uiState.draftParts.topId &&
          w.customParts.accId === uiState.draftParts.accId &&
          w.customParts.dyeId === uiState.draftParts.dyeId)
        : (w.mode === 'set' && w.equippedOutfitId === prev.id);

      let rightHtml = '';
      if (uiState.mainTab === 'wardrobe') {
        const favIds = getFavoriteIds();
        const favSet = new Set(favIds);
        const seriesProg = getSeriesProgress();
        const selectedCat = uiState.tab === 'custom' ? 'all' : uiState.category;

        const filterRowHtml = `
          <div class="dw-filter-row">
            <select class="dw-cat-select" id="dw-cat-select" aria-label="服装分类">
              <option value="all"${selectedCat === 'all' ? ' selected' : ''}>全部 (${unlockedCnt}/${OUTFIT_CATALOG.length})</option>
              ${seriesProg.map(s => `
                <option value="${esc(s.id)}"${selectedCat === s.id ? ' selected' : ''}>${esc(s.shortName)} (${s.unlocked}/${s.total})</option>
              `).join('')}
              <option value="favorites"${selectedCat === 'favorites' ? ' selected' : ''}>❤️ 我的收藏 (${favSet.size})</option>
              <option value="runway"${selectedCat === 'runway' ? ' selected' : ''}>🌟 同事秀场</option>
            </select>
            <input type="text" class="dw-search" id="dw-search-inp" value="${esc(uiState.search)}" placeholder="${uiState.tab === 'custom' ? '筛选当前部位部件...' : '搜索服装 / 风格 / 配饰...'}" />
            <button type="button" class="dw-mix-toggle ${uiState.tab === 'custom' ? 'active' : ''}" id="dw-btn-toggle-tab" title="切换自由部位混搭模式">
              🎨 混搭
            </button>
          </div>
        `;

        if (uiState.tab === 'custom') {
          rightHtml = `${filterRowHtml}${buildMixRightHtml()}`;
        } else if (uiState.category === 'runway') {
          const runwayInfo = getRunwayShowcase();
          rightHtml = `
            ${filterRowHtml}
            <div class="dw-runway-grid">
              ${runwayInfo.items.map(r => `
                <div class="dw-runway-card">
                  <canvas class="dw-runway-cvs" data-rw-oid="${esc(r.outfitId)}" data-rw-sp="${esc(r.species)}" width="64" height="74" data-base-w="64" data-base-h="74"></canvas>
                  <div style="min-width:0;flex:1">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:4px">
                      <b style="font-size:12px;color:#1E1B18;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(r.name)} · ${esc(r.desk)}</b>
                      <span style="font-size:10.5px;color:#574B3F;flex-shrink:0">♥ ${r.likes}</span>
                    </div>
                    <div style="font-size:11px;color:#574B3F;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(r.dept)} · ${esc(r.outfitName)}</div>
                    <div style="display:flex;gap:5px;margin-top:6px">
                      <button type="button" class="dw-subtle-btn ${r.praised ? '' : 'accent'}" style="height:24px;padding:0 8px;font-size:10.5px" data-runway-praise="${esc(r.id)}">
                        ${r.praised ? '👏 已夸' : (runwayInfo.remaining > 0 ? '👏 夸夸 +5✨' : '👏 夸夸')}
                      </button>
                      <button type="button" class="dw-subtle-btn" style="height:24px;padding:0 8px;font-size:10.5px" data-runway-try="${esc(r.outfitId)}" data-runway-who="${esc(r.name)}">
                        试穿同款
                      </button>
                    </div>
                  </div>
                </div>
              `).join('')}
            </div>
          `;
        } else {
          const list = filterOutfits(favSet);
          const emptyHint = uiState.category === 'favorites'
            ? '暂无收藏服饰，点击卡片右上角 ♡ 即可收藏'
            : '没有找到匹配的服饰，试试切换分类或关键词';
          rightHtml = `
            ${filterRowHtml}
            ${list.length === 0 ? `<div class="dw-mix-box" style="text-align:center;color:#574B3F;font-size:12px;padding:24px 12px">${emptyHint}</div>` : `
              <div class="dw-grid">
                ${list.map(o => {
                  const owned = isUnlocked(o.id);
                  const worn = w.mode === 'set' && w.equippedOutfitId === o.id;
                  const isPrev = prev.id === o.id;
                  const fav = favSet.has(o.id);
                  const swBg = `linear-gradient(135deg, ${o.colors.primary}, ${o.colors.secondary})`;
                  const statusCls = worn ? 'is-worn' : (owned ? 'is-owned' : 'is-locked');
                  const statusTxt = worn ? '✓ 穿着中' : (owned ? '点击试穿' : `🔒 ${o.unlockCost}✨ 解锁`);
                  const isShaking = uiState.shakeOid === o.id;
                  return `
                    <div class="dw-card ${worn ? 'is-worn' : ''} ${isPrev && !worn ? 'is-preview' : ''} ${isShaking ? 'dw-shake' : ''}" data-oid="${esc(o.id)}" title="${esc(o.code)} ${esc(o.name)} · ${esc(o.desc)}">
                      <div class="dw-card-top">
                        <span class="dw-swatch" style="background:${esc(swBg)}"></span>
                        <span class="dw-card-name">${esc(o.name)}</span>
                        <button type="button" class="dw-fav-btn ${fav ? 'is-fav' : ''}" data-fav-toggle="${esc(o.id)}" title="${fav ? '移出收藏' : '加入收藏'}" aria-label="${fav ? '取消收藏' : '加入收藏'}">${fav ? '♥' : '♡'}</button>
                      </div>
                      <div class="dw-card-bottom">
                        <span class="dw-card-status ${statusCls}">${statusTxt}</span>
                        ${o.gachaExclusive ? '<span class="dw-gacha-excl-pill">🌟4★限定</span>' : `<span class="dw-card-code">${esc(o.code)}</span>`}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            `}
          `;
        }
      }

      const presets = getOutfitPresets();
      const gachaInfo = getGachaStatus();
      const luckyInfo = getTodayLuckyColor();

      containerEl.innerHTML = buildMirrorStudioHtml({
        mainTab: uiState.mainTab,
        theme,
        prev,
        unlockedCnt,
        curPts,
        prevUnlocked,
        isCurrentlyWorn,
        presets,
        gachaInfo,
        luckyInfo,
        flashMsg: uiState.flashMsg,
        flashWarn: uiState.flashWarn,
        shakeBtn: Boolean(uiState.shakeOid && prev && uiState.shakeOid === prev.id),
        autoSpin: uiState.autoSpin,
        tab: uiState.tab,
        rightHtml,
      });

      // Prevent legacy `#rpg-self-pizza-strip` in `rpg_dialogue.js` from popping up over Tab 1
      if (uiState.mainTab !== 'identity') {
        const legacyStrip = containerEl.parentNode && typeof containerEl.parentNode.querySelector === 'function'
          ? containerEl.parentNode.querySelector('#rpg-self-pizza-strip')
          : null;
        if (legacyStrip) {
          legacyStrip.style.display = 'none';
          if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
            const guard = document.createElement('span');
            guard.setAttribute('data-pizza-role', '__tab_guard__');
            guard.hidden = true;
            guard.style.display = 'none';
            containerEl.appendChild(guard);
            const clearGuard = () => { try { guard.remove(); } catch (_) {} };
            if (typeof queueMicrotask === 'function') queueMicrotask(clearGuard);
            else Promise.resolve().then(clearGuard);
          }
        }
      }

      // 1. Top 3-Tab Segmented Navigation Bar
      containerEl.querySelectorAll('[data-dw-main-tab]').forEach(tbtn => {
        tbtn.addEventListener('click', () => {
          const nextTab = resolveMainTabKey(tbtn.getAttribute('data-dw-main-tab') || 'wardrobe');
          if (nextTab === uiState.mainTab) return;
          uiState.mainTab = nextTab;
          uiState.flashMsg = '';
          if (nextTab === 'wardrobe') {
            uiState.previewId = w.mode === 'custom' ? 'custom_mix' : w.equippedOutfitId;
          }
          renderContent();
        });
      });

      // 2. Tab 2 (`🧭 身份与状态`) Listeners
      const dwNickInp = containerEl.querySelector('#dw-nick-inp');
      const dwNickSaveBtn = containerEl.querySelector('#dw-nick-save-btn');
      const dwNickResetBtn = containerEl.querySelector('#dw-nick-reset-btn');
      const dwDeptSelect = containerEl.querySelector('#dw-dept-select');
      const saveDwNickname = () => {
        if (!dwNickInp || !ds || typeof ds.setCustomNickname !== 'function') return;
        const r = ds.setCustomNickname(dwNickInp.value);
        if (r && r.ok) {
          uiState.flashWarn = false;
          uiState.flashMsg = `✨ 已保存你的名字为【${r.anonId}】，联机队友即刻可见！`;
          try { global.DioramaUI?.syncHud?.(); } catch (_) {}
          try { global.OasisModules?.LiveCoop?.syncNow?.('nick_changed'); } catch (_) {}
          renderContent();
        } else {
          uiState.flashWarn = true;
          uiState.flashMsg = '💡 请输入 1～16 个字的名字后再点保存哟～';
          renderContent();
        }
      };
      if (dwNickInp) {
        dwNickInp.addEventListener('keydown', ev => {
          if (ev.key === 'Enter') {
            ev.preventDefault();
            ev.stopPropagation();
            saveDwNickname();
            return;
          }
          if (ev.key !== 'Escape') ev.stopPropagation();
        });
      }
      if (dwNickSaveBtn) dwNickSaveBtn.addEventListener('click', saveDwNickname);
      if (dwNickResetBtn) {
        dwNickResetBtn.addEventListener('click', () => {
          if (ds && typeof ds.resetToAutoNickname === 'function') {
            const r = ds.resetToAutoNickname();
            if (r && r.ok) {
              uiState.flashWarn = false;
              uiState.flashMsg = `🎲 已切换回随萌宠变化的称号：【${r.anonId}】`;
              renderContent();
            }
          }
        });
      }
      if (dwDeptSelect) {
        dwDeptSelect.addEventListener('change', () => {
          if (ds && typeof ds.setMyDeptId === 'function') {
            const r = ds.setMyDeptId(dwDeptSelect.value);
            if (r && r.ok) {
              uiState.flashWarn = false;
              uiState.flashMsg = `${r.icon || '🏡'} 已切换所属部门为【${r.deptName}】（菜园主题：${r.farmName}）！`;
              renderContent();
            }
          }
        });
      }

      containerEl.querySelectorAll('button[data-pizza-role]').forEach(rbtn => {
        rbtn.addEventListener('click', () => {
          const rid = rbtn.getAttribute('data-pizza-role') || 'ProdBuilder';
          const res = setPizzaRole(rid);
          if (res && res.message) uiState.flashMsg = res.message;
          renderContent();
        });
      });

      containerEl.querySelectorAll('[data-infoflow-mood]').forEach(mbtn => {
        mbtn.addEventListener('click', () => {
          const sid = mbtn.getAttribute('data-infoflow-mood') || 'online_focus';
          const res = setInfoflowStatus(sid);
          if (res && res.message) uiState.flashMsg = res.message;
          renderContent();
        });
      });

      containerEl.querySelectorAll('[data-dw-open-onboard]').forEach(obtn => {
        obtn.addEventListener('click', () => {
          closeInstantWardrobe(containerEl, opts);
          if (global.DioramaUI && typeof global.DioramaUI.openRoleOnboardingModal === 'function') {
            global.DioramaUI.openRoleOnboardingModal();
          }
        });
      });

      containerEl.querySelectorAll('[data-dw-goto-laomo]').forEach(lbtn => {
        lbtn.addEventListener('click', () => {
          closeInstantWardrobe(containerEl, opts);
          if (global.DioramaUI && typeof global.DioramaUI.goToLaoMoAppraisal === 'function') {
            global.DioramaUI.goToLaoMoAppraisal();
            return;
          }
          const dsRef = getDS();
          const deRef = global.DioramaEngine;
          const odRef = global.OasisDialogue;
          if (dsRef && dsRef.state && dsRef.state.currentMap !== 'workshop') {
            if (deRef && typeof deRef.switchScene === 'function') {
              deRef.switchScene('workshop', { x: 0.545, y: 0.535 }, { viaPortal: true });
            } else if (typeof dsRef.switchMap === 'function') {
              dsRef.switchMap('workshop', { viaPortal: true });
            }
          }
          if (odRef && typeof odRef.openWanderingMerchantDialogue === 'function') {
            odRef.openWanderingMerchantDialogue({ id: 'wandering_merchant', kind: 'wandering_merchant', tab: 'appraisal' }, { tab: 'appraisal', focus: 'appraisal' });
          } else if (odRef && typeof odRef.openForEntity === 'function') {
            odRef.openForEntity({ id: 'wandering_merchant', kind: 'wandering_merchant', tab: 'appraisal' }, { tab: 'appraisal', focus: 'appraisal' });
          }
        });
      });

      // 3. Tab 1 (`👗 换装衣橱`) Showcase & Grid Listeners
      const cvs = containerEl.querySelector('#dw-preview-cvs');
      if (cvs) {
        renderAvatarPreviewCanvas(cvs, prev, uiState.angle);
        ensureGlobalTurntableDragListener();
        cvs.addEventListener('pointerdown', ev => {
          uiState.autoSpin = false;
          activeDragSession = {
            dragging: true,
            lastX: ev.clientX,
            onDelta: (dAngle) => {
              uiState.angle += dAngle;
              renderAvatarPreviewCanvas(cvs, getPreviewTarget(), uiState.angle);
            },
          };
        });
      }

      const rotLeft = containerEl.querySelector('#dw-rot-left');
      const rotRight = containerEl.querySelector('#dw-rot-right');
      if (rotLeft) {
        rotLeft.addEventListener('click', () => {
          uiState.autoSpin = false;
          uiState.angle -= 0.55;
          if (cvs) renderAvatarPreviewCanvas(cvs, getPreviewTarget(), uiState.angle);
        });
      }
      if (rotRight) {
        rotRight.addEventListener('click', () => {
          uiState.autoSpin = false;
          uiState.angle += 0.55;
          if (cvs) renderAvatarPreviewCanvas(cvs, getPreviewTarget(), uiState.angle);
        });
      }

      const warnThemeBtn = containerEl.querySelector('#dw-warn-theme-btn');
      if (warnThemeBtn) {
        warnThemeBtn.addEventListener('click', () => {
          const curTheme = getDailyTheme();
          if (!curTheme.matched) {
            const fitPool = OUTFIT_CATALOG.filter(o => o.category === curTheme.seriesId && isUnlocked(o.id));
            if (fitPool.length > 0) {
              const pick = fitPool[Math.floor(Math.random() * fitPool.length)];
              equipOutfit(pick.id, { silent: true });
              uiState.previewId = pick.id;
            }
          }
          const claimRes = claimDailyThemeBonus();
          uiState.flashWarn = false;
          uiState.shakeOid = '';
          uiState.flashMsg = claimRes.message || '🎁 今日主题穿搭 +25✨ 已领取！';
          if (claimRes.ok) {
            try { global.DioramaBiz?.playSfx?.('coin'); } catch (_) {}
            try { global.DioramaUI?.showWhisper?.(uiState.flashMsg); } catch (_) {}
          }
          renderContent();
        });
      }

      const applyBtn = containerEl.querySelector('#dw-btn-apply');
      if (applyBtn) {
        applyBtn.addEventListener('click', () => {
          const action = applyBtn.getAttribute('data-dw-primary-action') || 'done';
          if (action === 'unlock' && !prevUnlocked && !prev.isCustom) {
            const r = craftOutfit(prev.id);
            uiState.flashWarn = !r.ok;
            uiState.shakeOid = r.ok ? '' : prev.id;
            uiState.flashMsg = r.ok
              ? `✨ 解锁成功，已换上 ${prev.code}【${prev.name}】！`
              : r.message;
            if (!r.ok) {
              try { global.DioramaBiz?.playSfx?.('choice'); } catch (_) {}
              try { global.DioramaUI?.showWhisper?.(r.message); } catch (_) {}
              try { global.OasisDialogue?.say?.(r.message); } catch (_) {}
            } else {
              try { global.DioramaBiz?.playSfx?.('coin'); } catch (_) {}
            }
            renderContent();
            return;
          }
          if (uiState.tab === 'custom' || prev.isCustom) {
            equipCustomCombo(uiState.draftParts);
          } else if (isUnlocked(prev.id) && (w.mode !== 'set' || w.equippedOutfitId !== prev.id)) {
            equipOutfit(prev.id);
          }
          closeInstantWardrobe(containerEl, opts);
        });
      }

      const randBtn = containerEl.querySelector('#dw-btn-random');
      if (randBtn) {
        randBtn.addEventListener('click', () => {
          uiState.flashMsg = '';
          if (uiState.tab === 'custom') {
            const r = rollHarmonicCustomCombo({ silent: true });
            uiState.draftParts = Object.assign({}, r.customParts);
            uiState.lookCodeInput = r.code;
          } else {
            const r = equipRandomOutfit({ category: uiState.category });
            uiState.previewId = r.outfit.id;
            uiState.lookCodeInput = buildCurrentLookCode({ outfitId: r.outfit.id }).code;
          }
          renderContent();
        });
      }

      const lbBtn = containerEl.querySelector('#dw-btn-lookbook');
      if (lbBtn) {
        lbBtn.addEventListener('click', () => {
          const res = exportOotdLookbookPng({ angle: uiState.angle, openModal: true });
          if (res && res.message) uiState.flashMsg = res.message;
          renderContent();
        });
      }

      const toggleTabBtn = containerEl.querySelector('#dw-btn-toggle-tab');
      if (toggleTabBtn) {
        toggleTabBtn.addEventListener('click', () => {
          uiState.tab = uiState.tab === 'custom' ? 'sets' : 'custom';
          uiState.previewId = uiState.tab === 'custom' ? 'custom_mix' : w.equippedOutfitId;
          uiState.flashMsg = '';
          if (uiState.tab === 'custom') {
            uiState.lookCodeInput = buildCurrentLookCode({ mode: 'custom', customParts: uiState.draftParts }).code;
          }
          renderContent();
        });
      }

      const catSelect = containerEl.querySelector('#dw-cat-select');
      if (catSelect) {
        catSelect.addEventListener('change', () => {
          uiState.tab = 'sets';
          uiState.category = normalizeCategoryKey(catSelect.value || 'all');
          uiState.colorFilter = 'all';
          uiState.flashMsg = '';
          renderContent();
        });
      }

      containerEl.querySelectorAll('[data-mix-subtab]').forEach(sbtn => {
        sbtn.addEventListener('click', () => {
          uiState.mixSlot = sbtn.getAttribute('data-mix-subtab') || 'headId';
          renderContent();
        });
      });

      containerEl.querySelectorAll('[data-part-slot]').forEach(btn => {
        btn.addEventListener('click', () => {
          const slot = btn.getAttribute('data-part-slot');
          const pid = btn.getAttribute('data-part-id');
          uiState.draftParts[slot] = pid;
          equipCustomCombo(uiState.draftParts);
          uiState.lookCodeInput = buildCurrentLookCode({ mode: 'custom', customParts: uiState.draftParts }).code;
          renderContent();
        });
      });

      containerEl.querySelectorAll('canvas.dw-runway-cvs').forEach(rcvs => {
        const oid = rcvs.getAttribute('data-rw-oid') || 'outfit_001';
        const sp = rcvs.getAttribute('data-rw-sp') || 'otter';
        renderAvatarPreviewCanvas(rcvs, { outfitId: oid, species: sp }, 0.2);
      });

      containerEl.querySelectorAll('[data-runway-praise]').forEach(btn => {
        btn.addEventListener('click', () => {
          const rid = btn.getAttribute('data-runway-praise');
          const res = praiseRunwayEntry(rid);
          uiState.flashMsg = res.message;
          renderContent();
        });
      });

      containerEl.querySelectorAll('[data-runway-try]').forEach(btn => {
        btn.addEventListener('click', () => {
          const oid = btn.getAttribute('data-runway-try');
          const who = btn.getAttribute('data-runway-who') || '同事';
          const res = equipOutfit(oid, { force: true });
          uiState.previewId = res.outfit.id;
          uiState.flashMsg = `已试穿 ${who} 同款【${res.outfit.name}】`;
          renderContent();
        });
      });

      containerEl.querySelectorAll('[data-fav-toggle]').forEach(fbtn => {
        fbtn.addEventListener('click', ev => {
          ev.stopPropagation();
          const oid = fbtn.getAttribute('data-fav-toggle');
          toggleFavorite(oid);
          renderContent();
        });
      });

      containerEl.querySelectorAll('[data-oid]').forEach(card => {
        card.addEventListener('click', () => {
          const oid = card.getAttribute('data-oid');
          const wasPreview = uiState.previewId === oid;
          uiState.previewId = oid;
          if (isUnlocked(oid)) {
            uiState.flashMsg = '';
            uiState.flashWarn = false;
            uiState.shakeOid = '';
            equipOutfit(oid);
            renderContent();
            return;
          }
          const targetOutfit = getOutfitById(oid);
          const cost = Math.max(0, Number(targetOutfit.unlockCost || 35));
          const latestPts = ds && ds.state ? Math.floor(ds.state.points || 0) : 240;
          if (latestPts < cost) {
            const diff = Math.max(1, cost - latestPts);
            const warnMsg = `🔒 解锁【${targetOutfit.name}】还差 ${diff}✨ 星光！（穿今日主题款立领 +25✨，或点下方传送去传作品 +60✨）`;
            uiState.flashMsg = warnMsg;
            uiState.flashWarn = true;
            uiState.shakeOid = '';
            renderContent();
            requestAnimationFrame(() => {
              uiState.shakeOid = oid;
              const targetCard = containerEl.querySelector(`[data-oid="${oid}"]`);
              const btnEl = containerEl.querySelector('#dw-btn-apply');
              if (targetCard) targetCard.classList.add('dw-shake');
              if (btnEl) btnEl.classList.add('dw-shake');
            });
            try { global.DioramaBiz?.playSfx?.('choice'); } catch (_) {}
            try { global.DioramaUI?.showWhisper?.(warnMsg); } catch (_) {}
            try { global.OasisDialogue?.say?.(warnMsg); } catch (_) {}
            return;
          }
          if (wasPreview) {
            const r = craftOutfit(oid);
            uiState.flashWarn = !r.ok;
            uiState.shakeOid = '';
            uiState.flashMsg = r.ok
              ? `✨ 解锁成功，已换上 ${targetOutfit.code}【${targetOutfit.name}】！`
              : r.message;
            try { global.DioramaBiz?.playSfx?.(r.ok ? 'coin' : 'choice'); } catch (_) {}
            renderContent();
            return;
          }
          uiState.flashWarn = false;
          uiState.shakeOid = '';
          uiState.flashMsg = `💡 正在试看锁定的【${targetOutfit.name}】（需 ${cost}✨）——再点一次卡片或点左侧按钮即可立即解锁换上！`;
          renderContent();
        });
      });

      const searchInp = containerEl.querySelector('#dw-search-inp');
      if (searchInp) {
        searchInp.addEventListener('keydown', ev => {
          if (ev.key !== 'Escape') ev.stopPropagation();
        });
        searchInp.addEventListener('input', ev => {
          const pos = ev.target.selectionStart || 0;
          uiState.search = ev.target.value || '';
          renderContent();
          const nextInp = containerEl.querySelector('#dw-search-inp');
          if (nextInp) {
            nextInp.focus();
            try { nextInp.setSelectionRange(pos, pos); } catch (_) {}
          }
        });
      }

      const triggerGachaRollAndModal = () => {
        const res = rollWardrobeGacha({ openModal: false });
        if (res.ok && res.outfit) {
          uiState.previewId = res.outfit.id;
          uiState.tab = 'sets';
        }
        uiState.flashMsg = res.message;
        renderContent();
        openGachaModal(res, (nextR) => {
          if (nextR && nextR.outfit) uiState.previewId = nextR.outfit.id;
          uiState.flashMsg = nextR.message;
          renderContent();
        });
      };

      containerEl.querySelectorAll('[data-avatar-species]').forEach(spBtn => {
        spBtn.addEventListener('click', () => {
          const spId = spBtn.getAttribute('data-avatar-species') || 'otter';
          const res = selectAvatarSpecies(spId);
          uiState.flashMsg = res.message;
          renderContent();
        });
      });

      const randSpeciesBtn = containerEl.querySelector('#dw-btn-random-species');
      if (randSpeciesBtn) {
        randSpeciesBtn.addEventListener('click', () => {
          const res = rollRandomAvatarSpecies();
          uiState.flashMsg = res.message;
          renderContent();
        });
      }

      const quickGachaBtn = containerEl.querySelector('#dw-btn-quick-gacha');
      if (quickGachaBtn) {
        quickGachaBtn.addEventListener('click', triggerGachaRollAndModal);
      }

      // 4. Tab 3 (`🎁 每日穿搭礼`) Listeners
      const gachaBtn = containerEl.querySelector('#dw-btn-gacha');
      if (gachaBtn) {
        gachaBtn.addEventListener('click', triggerGachaRollAndModal);
      }

      const themeFitBtn = containerEl.querySelector('#dw-btn-theme-fit');
      if (themeFitBtn) {
        themeFitBtn.addEventListener('click', () => {
          const recId = theme.recommendedOutfitId || 'outfit_037';
          equipOutfit(recId, { force: true });
          uiState.tab = 'sets';
          uiState.previewId = recId;
          uiState.flashMsg = '✨ 已换上今日主题推荐款，点击右侧「领 +25✨」即可领取奖励';
          renderContent();
        });
      }

      const ootdBtn = containerEl.querySelector('#dw-btn-claim-ootd');
      if (ootdBtn) {
        ootdBtn.addEventListener('click', () => {
          const res = claimDailyThemeBonus();
          uiState.flashMsg = res.message;
          renderContent();
        });
      }

      const luckyBtn = containerEl.querySelector('#dw-btn-lucky-color');
      if (luckyBtn) {
        luckyBtn.addEventListener('click', () => {
          const res = equipRandomLuckyColorOutfit();
          if (res && res.outfit) {
            uiState.tab = 'sets';
            uiState.previewId = res.outfit.id;
            uiState.flashMsg = res.message;
          }
          renderContent();
        });
      }

      containerEl.querySelectorAll('[data-preset-apply]').forEach(btn => {
        btn.addEventListener('click', () => {
          const slot = btn.getAttribute('data-preset-apply');
          const r = applyOutfitPreset(slot);
          if (r && r.ok) {
            uiState.tab = r.preset.mode === 'custom' ? 'custom' : 'sets';
            uiState.previewId = r.preset.mode === 'custom' ? 'custom_mix' : r.outfit.id;
            if (r.preset.customParts) uiState.draftParts = Object.assign({}, r.preset.customParts);
            uiState.flashMsg = r.message;
            renderContent();
          }
        });
      });

      containerEl.querySelectorAll('[data-preset-save]').forEach(btn => {
        btn.addEventListener('click', () => {
          const slot = btn.getAttribute('data-preset-save');
          const r = saveOutfitPreset(slot);
          if (r && r.ok) {
            uiState.flashMsg = r.message;
            renderContent();
          }
        });
      });

      containerEl.querySelectorAll('[data-dept-fit]').forEach(dbtn => {
        dbtn.addEventListener('click', () => {
          const deptId = dbtn.getAttribute('data-dept-fit');
          const res = equipDeptSignatureOutfit(deptId);
          if (res && res.ok) {
            uiState.tab = 'sets';
            uiState.previewId = res.outfitId;
            uiState.flashMsg = res.message;
          }
          renderContent();
        });
      });
    }

    if (containerEl._dwPointsOff) {
      try { containerEl._dwPointsOff(); } catch (_) {}
      containerEl._dwPointsOff = null;
    }
    const dsForPts = getDS();
    if (dsForPts && typeof dsForPts.on === 'function') {
      const syncLiveStarlightBadge = () => {
        if (!isOwnedWardrobeContainer(containerEl, mountToken)) {
          if (containerEl._dwPointsOff) {
            try { containerEl._dwPointsOff(); } catch (_) {}
            containerEl._dwPointsOff = null;
          }
          return;
        }
        const numEl = containerEl.querySelector('#dw-starlight-balance-num');
        if (numEl && dsForPts.state) {
          numEl.textContent = String(Math.max(0, Math.floor(Number(dsForPts.state.points) || 0)));
        }
      };
      const off1 = dsForPts.on('points:changed', syncLiveStarlightBadge);
      const off2 = dsForPts.on('state:changed', syncLiveStarlightBadge);
      containerEl._dwPointsOff = () => {
        if (typeof off1 === 'function') off1();
        else if (typeof dsForPts.off === 'function') dsForPts.off('points:changed', syncLiveStarlightBadge);
        if (typeof off2 === 'function') off2();
        else if (typeof dsForPts.off === 'function') dsForPts.off('state:changed', syncLiveStarlightBadge);
      };
    }

    renderContent();

    function spinTick() {
      if (!isOwnedWardrobeContainer(containerEl, mountToken)) {
        activeTurntableRaf = 0;
        return;
      }
      if (uiState.autoSpin && uiState.mainTab === 'wardrobe') {
        const cvs = containerEl.querySelector('#dw-preview-cvs');
        if (cvs) {
          uiState.angle = (uiState.angle + 0.022) % (Math.PI * 2);
          renderAvatarPreviewCanvas(cvs, getPreviewTarget(), uiState.angle);
        }
      }
      activeTurntableRaf = requestAnimationFrame(spinTick);
    }
    if (typeof requestAnimationFrame === 'function') {
      activeTurntableRaf = requestAnimationFrame(spinTick);
    }
  }

  // --------------------------------------------------------------------------
  // 8. HOOK DAILY BLINDBOX & DAILY GOALS FOR FREE OUTFIT COLLECTION DROPS
  // --------------------------------------------------------------------------
  let lastObservedRolloverYmd = '';
  function syncMidnightRollover(nextDateOpt) {
    if (typeof nextDateOpt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(nextDateOpt.trim())) {
      manualRolloverYmd = nextDateOpt.trim();
    } else if (nextDateOpt === null || nextDateOpt === false) {
      manualRolloverYmd = '';
    }
    const curYmd = getTodayKey();
    const rolledOver = Boolean(lastObservedRolloverYmd && lastObservedRolloverYmd !== curYmd);
    lastObservedRolloverYmd = curYmd;
    const ds = getDS();
    if (ds && ds.raw && isPlainObj(ds.raw.wardrobe) && ds.raw.wardrobe._v13Ready !== curYmd) {
      delete ds.raw.wardrobe._v13Ready;
    }
    if (isPlainObj(localFallbackWardrobe) && localFallbackWardrobe._v13Ready !== curYmd) {
      delete localFallbackWardrobe._v13Ready;
    }
    const w = ensureWardrobeState();
    return {
      ok: true,
      dateKey: curYmd,
      rolledOver,
      dailyThemeId: w.dailyTheme ? w.dailyTheme.id : '',
      freeGachaAvailable: hasFreeGachaToday(),
      luckyColorCanClaim: getTodayLuckyColor(curYmd).canClaimBonus,
      commissionCanClaim: !getDailyCommission(curYmd).claimed,
      lookCodeCanClaim: getLookCodeStatus().canClaim,
      moodSyncCanClaim: getInfoflowMoodState(curYmd).canClaimBonus,
    };
  }

  function getMemoryDiagnostics() {
    mountedContainers.forEach(el => {
      if (!el || !el.isConnected || !el.dataset || el.dataset.mountOwner !== 'wardrobe') {
        mountedContainers.delete(el);
      }
    });
    const w = ensureWardrobeState();
    return {
      ok: true,
      version: '17.1.0-lts-rock-solid',
      mountedContainersCount: mountedContainers.size,
      unlockedCount: Array.isArray(w.unlockedOutfits) ? w.unlockedOutfits.length : 0,
      favoritesCount: Array.isArray(w.favoriteIds) ? w.favoriteIds.length : 0,
      praisedCount: Array.isArray(w.runwayPraisedIds) ? w.runwayPraisedIds.length : 0,
      zeroUnboundedGrowth: mountedContainers.size <= 4 &&
        (Array.isArray(w.unlockedOutfits) ? w.unlockedOutfits.length <= OUTFIT_CATALOG.length : true) &&
        (Array.isArray(w.favoriteIds) ? w.favoriteIds.length <= OUTFIT_CATALOG.length : true),
    };
  }

  let wardrobeBusBound = false;
  function bindWardrobeBus() {
    if (wardrobeBusBound) return;
    const ds = getDS();
    if (!ds || typeof ds.on !== 'function') return;
    wardrobeBusBound = true;
    lastObservedRolloverYmd = getTodayKey();
    ensureWardrobeState();
    ds.on('daily:blindboxOpened', () => {
      grantRandomLockedOutfit('blindbox');
    });
    ds.on('daily:allCompleted', () => {
      grantRandomLockedOutfit('daily_goals');
    });
    const syncRoleFromCore = (payload) => {
      try {
        const w = ensureWardrobeState();
        const rCandidate = payload && (payload.roleId || (payload.role && payload.role.id));
        if (rCandidate) {
          w.pizzaRole = resolvePizzaRoleMeta(rCandidate).id;
          saveStoredWardrobe(w);
        }
      } catch (_) {}
    };
    ds.on('pizza:onboarded', syncRoleFromCore);
    ds.on('pizza:roleChanged', syncRoleFromCore);
    ds.on('pizza:levelChanged', syncRoleFromCore);
    ds.on('state:reset', () => {
      localFallbackWardrobe = null;
      localFallbackAvatarSpecies = 'otter';
      manualRolloverYmd = '';
      ensureWardrobeState();
    });
    ds.on('save:imported', () => {
      localFallbackWardrobe = null;
      if (ds.raw && isPlainObj(ds.raw.wardrobe)) {
        delete ds.raw.wardrobe._v6Ready;
        delete ds.raw.wardrobe._v10Ready;
        delete ds.raw.wardrobe._v11Ready;
        delete ds.raw.wardrobe._v12Ready;
        delete ds.raw.wardrobe._v13Ready;
      }
      saveStoredWardrobe(ensureWardrobeState());
    });
    const onRollover = (payload) => {
      const nextKey = (payload && typeof payload === 'object' && typeof payload.dateKey === 'string')
        ? payload.dateKey
        : undefined;
      syncMidnightRollover(nextKey);
    };
    ds.on('daily:rollover', onRollover);
    ds.on('daily:midnightRollover', onRollover);
    ds.on('day:rollover', onRollover);
    ds.on('date:changed', onRollover);
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) syncMidnightRollover();
      });
    }
  }

  if (getDS()) {
    bindWardrobeBus();
  } else if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', bindWardrobeBus, { once: true });
  }

  function openDuoLookbookWith(partnerId = 'coco') {
    return exportOotdLookbookPng({ partnerId, openModal: true });
  }

  // --------------------------------------------------------------------------
  // 8B. v17.0 ALL-108 OUTFITS x 4-POSE OFFSCREEN RENDER SELF-AUDIT (`#344`)
  // --------------------------------------------------------------------------
  function createAuditFallbackCanvas(w, h) {
    let depth = 0;
    let ops = 0;
    const grad = { addColorStop() {} };
    const ctx = new Proxy({
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'round',
      lineJoin: 'round',
      font: '',
      textAlign: 'left',
      globalAlpha: 1,
      imageSmoothingEnabled: true,
      save() { depth++; },
      restore() { depth--; },
      createLinearGradient() { return grad; },
      createRadialGradient() { return grad; },
      getStackDepth() { return depth; },
      getOps() { return ops; },
      resetOps() { ops = 0; },
    }, {
      get(target, prop) {
        if (prop in target) return target[prop];
        return function () { ops++; };
      },
      set(target, prop, val) {
        target[prop] = val;
        return true;
      },
    });
    return {
      width: w,
      height: h,
      dataset: { baseW: String(w), baseH: String(h) },
      style: {},
      getContext() { return ctx; },
      _auditCtx: ctx,
    };
  }

  function auditAll108OutfitsRender() {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const poses = ['stand', 'walk', 'mirror', 'seated'];
    const errors = [];
    let passedOutfits = 0;
    let passedPoses = 0;
    let balancedSaveRestore = true;

    let offCvs = null;
    let realCtx = null;
    if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
      const candidate = document.createElement('canvas');
      if (candidate && typeof candidate.getContext === 'function') {
        const c2d = candidate.getContext('2d');
        if (c2d && typeof c2d.save === 'function' && typeof c2d.bezierCurveTo === 'function') {
          candidate.width = 148;
          candidate.height = 164;
          if (!candidate.dataset) candidate.dataset = {};
          candidate.dataset.baseW = '148';
          candidate.dataset.baseH = '164';
          if (!candidate.style) candidate.style = {};
          offCvs = candidate;
          realCtx = c2d;
        }
      }
    }
    if (!offCvs) {
      offCvs = createAuditFallbackCanvas(148, 164);
      realCtx = offCvs.getContext('2d');
    }

    let trackedDepth = 0;
    const origSave = realCtx.save.bind(realCtx);
    const origRestore = realCtx.restore.bind(realCtx);
    realCtx.save = function () { trackedDepth++; return origSave(); };
    realCtx.restore = function () { trackedDepth--; return origRestore(); };

    const speciesList = Object.keys(SPECIES_FUR_PALETTE);
    for (let i = 0; i < OUTFIT_CATALOG.length; i++) {
      const o = OUTFIT_CATALOG[i];
      const sp = speciesList[i % speciesList.length];
      let outfitOk = true;
      if (!PART_BY_ID.has(o.headId) || !PART_BY_ID.has(o.topId) || !PART_BY_ID.has(o.accId)) {
        outfitOk = false;
        errors.push(`${o.code}: invalid part ref`);
      }

      for (let p = 0; p < poses.length; p++) {
        const pose = poses[p];
        const depthBefore = trackedDepth;
        try {
          realCtx.clearRect(0, 0, 148, 164);
          if (pose === 'stand') {
            renderAvatarPreviewCanvas(offCvs, { outfitId: o.id, species: sp }, 0.0);
            renderWorldAvatar(realCtx, 74, 126, 54, { pose: 'stand', facing: 1, species: sp, outfitId: o.id });
            renderEquippedOverlay(realCtx, 74, 126, 54, { pose: 'stand', facing: 1, bob: 0, outfitId: o.id });
          } else if (pose === 'walk') {
            renderWorldAvatar(realCtx, 74, 126, 54, { pose: 'walk', facing: -1, walkPhase: 1.15, bob: 2.2, species: sp, outfitId: o.id });
            renderWorldAvatar(realCtx, 74, 126, 54, { pose: 'walk', facing: 1, walkPhase: 2.35, bob: 1.8, species: sp, outfitId: o.id });
          } else if (pose === 'mirror') {
            renderAvatarPreviewCanvas(offCvs, o, 0.58);
            renderWorldAvatar(realCtx, 74, 126, 52, { pose: 'mirror', facing: -1, angle: 0.58, alpha: 0.56, species: sp, outfitId: o.id });
          } else {
            renderWorldAvatar(realCtx, 74, 126, 58, { pose: 'seated', facing: -1, bob: 0.8, species: sp, outfitId: o.id });
            renderWorldAvatar(realCtx, 74, 126, 58, { pose: 'seated', facing: 1, bob: 0.8, species: sp, outfitId: o.id });
          }
          if (trackedDepth !== depthBefore) {
            balancedSaveRestore = false;
            outfitOk = false;
            errors.push(`${o.code}:${pose} unbalanced ctx save/restore (${trackedDepth - depthBefore})`);
            trackedDepth = depthBefore;
          } else {
            passedPoses++;
          }
        } catch (err) {
          outfitOk = false;
          errors.push(`${o.code}:${pose} ${err && err.message ? err.message : String(err)}`);
        }
      }
      if (outfitOk) passedOutfits++;
    }

    realCtx.save = origSave;
    realCtx.restore = origRestore;

    const coaxialCenterOffsetPx = Math.max(
      Math.abs(COAXIAL_RIG.torsoCx),
      Math.abs(COAXIAL_RIG.headCx),
      Math.abs(COAXIAL_RIG.hatHx),
      Math.abs(COAXIAL_RIG.neckNx)
    );
    if (coaxialCenterOffsetPx !== 0) {
      errors.push(`coaxialCenterOffsetPx=${coaxialCenterOffsetPx}`);
    }

    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const elapsedMs = Math.max(0, Math.round((t1 - t0) * 100) / 100);
    const ok = errors.length === 0 && coaxialCenterOffsetPx === 0 && passedOutfits === OUTFIT_CATALOG.length && passedPoses === OUTFIT_CATALOG.length * poses.length && balancedSaveRestore;
    const summary = ok
      ? `✅ 全 108 套潮服 × ${speciesList.length} 萌宠物种 × 四态同轴全身纸娃娃（站立/行走/魔镜/D-08转椅坐姿 = ${passedPoses} 组）100% 零偏移（0px）零异常通过（耗时 ${elapsedMs}ms）！`
      : `⚠️ 渲染自检发现 ${errors.length} 项异常`;

    const report = {
      ok,
      version: '19.0.0-coaxial-world-avatar',
      totalOutfits: OUTFIT_CATALOG.length,
      passedOutfits,
      speciesChecked: speciesList,
      posesChecked: poses,
      totalPoseRenders: OUTFIT_CATALOG.length * poses.length,
      passedPoses,
      coaxialCenterOffsetPx,
      coaxialRig: COAXIAL_RIG,
      zeroExceptions: errors.length === 0,
      balancedSaveRestore,
      errors,
      elapsedMs,
      summary,
    };
    Object.defineProperty(report, 'toString', { value: () => summary, enumerable: false });
    return report;
  }

  // --------------------------------------------------------------------------
  // 9. PUBLIC GLOBAL EXPORT (`window.DioramaWardrobe`)
  // --------------------------------------------------------------------------
  const DioramaWardrobe = {
    version: '21.0.0-starhub-pizza-wardrobe',
    VERSION: '21.0.0-starhub-pizza-wardrobe',
    COAXIAL_RIG,
    AVATAR_SPECIES_LIST: DEFAULT_AVATAR_SPECIES_LIST,
    SPECIES_FUR_PALETTE,
    SERIES_META,
    MOOD_COLORS,
    HARMONIC_MIX_ARCHETYPES,
    LUCKY_COLOR_BONUS,
    DAILY_COMMISSION_BONUS,
    LOOK_CODE_BONUS,
    MOOD_SYNC_DAILY_BONUS,
    PIZZA_ROLE_CATALOG,
    PIZZA_MATURITY_TIERS,
    ORGANIC_FOUR_DIMS_SPEC,
    PIZZA_DIMS_MANTRA,
    PIZZA_REASSURING_NOTE,
    INFOFLOW_MOOD_STATUSES,
    COCO_COMMISSIONS,
    DEPT_SIGNATURE_OUTFITS,
    OUTFIT_CATALOG,
    HEADWEAR_CATALOG,
    TOP_CATALOG,
    ACCESSORY_CATALOG,
    DYE_PALETTE,
    DAILY_THEMES,
    PRESET_SLOTS,
    LOOKBOOK_QUOTES,
    DUO_LOOKBOOK_QUOTES,
    LOOKBOOK_FRAMES,
    LOOKBOOK_SCENES,
    RUNWAY_SHOWCASE,
    GACHA_PAID_COST,
    GACHA_FULL_BONUS,
    DEFAULT_UNLOCKED_COUNT,

    getWardrobeState: ensureWardrobeState,
    normalizeOutfitId,
    getOutfitById,
    getOutfitSearchTags,
    searchOutfits,
    queryOutfits: searchOutfits,
    isUnlocked,
    getEquippedOutfit,
    resolveAppearance: resolveAppearanceFromInput,
    equipOutfit,
    equipCustomCombo,
    setCustomCombo: equipCustomCombo,
    rollHarmonicCustomCombo,
    equipRandomHarmonicCombo: rollHarmonicCustomCombo,
    equipRandomOutfit,
    unlockOutfit,
    craftOutfit,
    grantRandomLockedOutfit,
    grantGachaExclusiveOutfit,
    GACHA_EXCLUSIVE_OUTFIT_IDS,
    auditAll108OutfitsRender,

    // v5.0 ~ v14.0 Presets, Runway, Lookbook, Gacha, Lucky Color, Commission, LookCode, Favorites & 6-Dept Signature Outfits
    getDeptSignatureOutfit,
    getDeptSignatureOutfits,
    equipDeptSignatureOutfit,
    wearDeptSignatureOutfit: equipDeptSignatureOutfit,
    getPizzaRoleState,
    resolveOrganicFourDims,
    setPizzaRole,
    selectPizzaRole: setPizzaRole,
    getInfoflowMoodState,
    setInfoflowStatus,
    syncInfoflowMoodStatus: setInfoflowStatus,
    buildPizzaIdentityStripHtml,
    buildDailyGiftsTabHtml,
    buildWardrobeTabHtml,
    buildMirrorStudioHtml,
    closeInstantWardrobe,
    getFavoriteIds,
    isFavorite,
    getFavoriteOutfits,
    toggleFavorite,
    toggleFavoriteOutfit: toggleFavorite,
    getOutfitPresets,
    saveOutfitPreset,
    applyOutfitPreset,
    equipPreset: applyOutfitPreset,
    loadOutfitPreset: applyOutfitPreset,
    tryCoworkerOutfit,
    getRunwayShowcase,
    praiseRunwayEntry,
    applaudRunwayOutfit: praiseRunwayEntry,
    setLookbookFrame,
    resolveLookbookScene,
    setLookbookScene,
    getLookbookPartners,
    resolveLookbookPartner,
    exportOotdLookbookPng,
    copyOotdLookbookToClipboard,
    copyLookbookToClipboard: copyOotdLookbookToClipboard,
    generateLookbookCardDataUrl,
    openLookbookModal,
    openPolaroidLookbook: openLookbookModal,
    openDuoLookbookWith,
    getSeriesProgress,
    getGachaStatus,
    hasFreeGachaToday,
    rollWardrobeGacha,
    rollGacha: rollWardrobeGacha,
    spinGacha: rollWardrobeGacha,
    openGachaModal,
    getMoodColorCounts,
    getTodayLuckyColor,
    equipRandomLuckyColorOutfit,
    wearTodayLuckyColor: equipRandomLuckyColorOutfit,
    tryTodayLuckyColor: equipRandomLuckyColorOutfit,
    isMatchingDailyCommission,
    getDailyCommission,
    getCocoCommission: getDailyCommission,
    submitDailyCommission,
    claimDailyCommission: submitDailyCommission,
    completeDailyCommission: submitDailyCommission,
    getLookCodeStatus,
    exportLookCode,
    copyLookCode,
    generateLookCode: exportLookCode,
    importLookCode,
    applyLookCode: importLookCode,
    pasteLookCode: importLookCode,
    safeCopyText,
    getLastCopiedText,
    getClipboardDiagnostics,
    syncMidnightRollover,
    checkMidnightRollover: syncMidnightRollover,
    getMemoryDiagnostics,

    getDailyTheme,
    isMatchingDailyTheme,
    claimDailyThemeBonus,
    getCoworkerOutfit,
    getAvatarSpeciesCatalog,
    getPlayerAvatarSpecies,
    selectAvatarSpecies,
    setAvatarSpecies: selectAvatarSpecies,
    rollRandomAvatarSpecies,
    randomizeAvatarSpecies: rollRandomAvatarSpecies,
    getSafeOasisTierProgress,
    resolveAvatarSpecies,
    auditWorldAvatarAlignment: auditAll108OutfitsRender,

    renderWorldAvatar,
    drawWorldAvatar: renderWorldAvatar,
    renderEquippedOverlay,
    renderAvatarPreviewCanvas,
    renderWardrobePanel,
    mountSelfWardrobeSlot: renderWardrobePanel,
  };

  let specialSpeciesSyncStarted = false;
  let cachedDioramaCanvas = null;

  function renderLocalSpecialSpeciesOutfitPass() {
    // M3 scene_engine.js natively draws outfits/headwear/accessories for all 10 species (including corgi/goose/nailong/cloudspirit).
    if (global.DioramaScene) return;
    if (typeof document === 'undefined' || document.hidden) return;
    const ds = getDS();
    const st = ds && ds.state ? ds.state : null;
    const eng = global.DioramaEngine;
    if (!st || !eng || st.astral) return;

    const species = resolveAvatarSpecies(st.avatarSpecies || 'otter');
    if (!SPECIAL_QUAD_SPECIES.has(species)) return;

    const nowMs = typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now();
    if (nowMs - lastLocalWorldRenderMs < 40) return;

    if (!cachedDioramaCanvas || !cachedDioramaCanvas.isConnected) {
      cachedDioramaCanvas = document.getElementById('diorama-canvas');
    }
    if (!cachedDioramaCanvas || typeof cachedDioramaCanvas.getContext !== 'function') return;
    const ctx = cachedDioramaCanvas.getContext('2d');
    if (!ctx) return;

    const app = resolveAppearanceFromInput(null);
    if (!app) return;

    const pl = typeof eng.getPlayer === 'function' ? eng.getPlayer() : null;
    if (!pl || !Number.isFinite(pl.x) || !Number.isFinite(pl.y)) return;

    const isSeated = Boolean(st.currentMap === 'studio' && st.seatedAtDesk);
    let wx = pl.x;
    let wy = pl.y;
    if (isSeated && typeof eng.getMyAssignedDesk === 'function') {
      const myDesk = eng.getMyAssignedDesk();
      if (myDesk && Number.isFinite(myDesk.x) && Number.isFinite(myDesk.y)) {
        wx = myDesk.x;
        wy = myDesk.y;
      }
    }

    let scrX = wx * cachedDioramaCanvas.width;
    let scrY = wy * cachedDioramaCanvas.height;
    let zoom = 1;
    let scaleToPhysX = 1;
    let scaleToPhysY = 1;

    if (global.DioramaScene && typeof global.DioramaScene.worldToScreen === 'function') {
      const pt = global.DioramaScene.worldToScreen(wx, wy);
      if (pt && Number.isFinite(pt.x) && Number.isFinite(pt.y)) {
        scrX = pt.x;
        scrY = pt.y;
        zoom = Number.isFinite(pt.scale) && pt.scale > 0 ? pt.scale : 1;
        const perf = typeof eng.getPerformanceDiagnostics === 'function' ? eng.getPerformanceDiagnostics() : null;
        if (perf && perf.renderScaleX) {
          scaleToPhysX = perf.renderScaleX;
          scaleToPhysY = perf.renderScaleY || perf.renderScaleX;
        }
      }
    } else if (typeof eng.getCamera === 'function') {
      const cam = eng.getCamera();
      const perf = typeof eng.getPerformanceDiagnostics === 'function' ? eng.getPerformanceDiagnostics() : null;
      if (cam && Number.isFinite(cam.cx) && Number.isFinite(cam.cy) && Number.isFinite(cam.effectiveZoom)) {
        const vW = (perf && perf.logicalWidth) || 1376;
        const vH = (perf && perf.logicalHeight) || 768;
        const mW = eng.MAP_W || 1376;
        const mH = eng.MAP_H || 768;
        zoom = cam.effectiveZoom || 1;
        scrX = (wx - cam.cx) * mW * zoom + vW * 0.5;
        scrY = (wy - cam.cy) * mH * zoom + vH * 0.5;
        scaleToPhysX = (perf && perf.renderScaleX) || (cachedDioramaCanvas.width / vW);
        scaleToPhysY = (perf && perf.renderScaleY) || (cachedDioramaCanvas.height / vH);
      }
    }

    const baseSize = species === 'corgi' ? 46 : 52;
    const drawSize = baseSize * zoom;
    const facing = (pl.facing != null ? pl.facing : 1) >= 0 ? 1 : -1;
    const walkBob = (!isSeated && pl.walkPhase > 0) ? Math.abs(Math.sin(pl.walkPhase)) * 3.4 * zoom : 0;
    const tSec = nowMs * 0.001;

    ctx.save();
    if (typeof ctx.setTransform === 'function') {
      ctx.setTransform(scaleToPhysX, 0, 0, scaleToPhysY, 0, 0);
    }
    ctx.translate(Math.round(scrX), Math.round(scrY - walkBob));
    drawSpeciesOutfitAuraAndCollar(ctx, drawSize, species, app, tSec, isSeated);
    ctx.scale(facing, 1);
    drawBackAccessorySmooth(ctx, drawSize, app, tSec, isSeated);
    const headApp = (!app.headId || app.headId === 'head_none')
      ? Object.assign({}, app, { headId: app.category === 'legend' ? 'head_worldtree_crown' : (app.category === 'hanfu' ? 'head_lotus_crown' : 'head_beret') })
      : app;
    const frontApp = (!app.accId || app.accId === 'acc_none')
      ? Object.assign({}, app, { accId: app.category === 'fantasy' || app.category === 'legend' ? 'acc_sparkle_wand' : 'acc_iced_kopi' })
      : app;
    drawHeadwearSmooth(ctx, drawSize, headApp, isSeated);
    drawFrontAccessorySmooth(ctx, drawSize, frontApp, tSec, isSeated);
    ctx.restore();
  }

  function startSpecialSpeciesWorldOutfitSync() {
    if (global.DioramaScene) return;
    if (specialSpeciesSyncStarted || typeof requestAnimationFrame !== 'function' || typeof document === 'undefined') return;
    specialSpeciesSyncStarted = true;
    const step = () => {
      try { renderLocalSpecialSpeciesOutfitPass(); } catch (_) {}
      requestAnimationFrame(step);
    };
    setTimeout(() => requestAnimationFrame(step), 120);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', startSpecialSpeciesWorldOutfitSync, { once: true });
    } else {
      startSpecialSpeciesWorldOutfitSync();
    }
  }

  global.DioramaWardrobe = DioramaWardrobe;
})(typeof window !== 'undefined' ? window : globalThis);
