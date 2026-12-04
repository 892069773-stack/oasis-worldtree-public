/**
 * modules/oasis_backpack_and_pets_ui.js — v33.1 Royal RPG Backpack & Kitsune Spirit Pet Hub
 *
 * Exports:
 *   - `window.OasisBackpackUI`
 *   - `window.OasisModules.BackpackUI` / `window.OasisModules.OasisBackpackUI`
 *
 * Core DOM Anchors:
 *   - `#oasis-backpack-fab`      (Bottom-right gilded leather satchel button, left of zoom multiplier pill)
 *   - `#oasis-backpack-badge`    (Unread reward drop badge: `NEW` / `+N`)
 *   - `#oasis-backpack-overlay`  (4-tab collectible RPG inventory showcase)
 *   - `#oasis-pet-hub-fab`       (Top-right handcrafted SVG Kitsune/Fox head button)
 *   - `#oasis-pet-hub-overlay`   (3-tab Spirit Pet Dashboard, `.zip`/AI Instant Forge & 1-Hour Character Studio)
 */
(function (global) {
  'use strict';

  const MODULE_NAME = 'BackpackUI';
  const VERSION = '33.2.0-royal-backpack-fox-hub';

  const STYLE_ID = 'oasis-backpack-pets-styles-v33';
  const BACKPACK_FAB_ID = 'oasis-backpack-fab';
  const BACKPACK_BADGE_ID = 'oasis-backpack-badge';
  const BACKPACK_OVERLAY_ID = 'oasis-backpack-overlay';
  const PET_FAB_ID = 'oasis-pet-hub-fab';
  const PET_UNREAD_BADGE_ID = 'oasis-pet-hub-unread-badge';
  const PET_OVERLAY_ID = 'oasis-pet-hub-overlay';
  const TOAST_ID = 'oasis-bp-royal-toast';

  const DROPS_LS_KEY = 'oasis_recent_reward_drops_v1';
  const MAX_RECENT_DROPS = 40;
  const UNREAD_LS_KEY = 'oasis_backpack_unread_cnt_v1';
  const UNSEEN_PETS_LS_KEY = 'oasis_unseen_pet_ids_v1';
  const EARNED_OUTFITS_LS_KEY = 'oasis_earned_outfits_v1';
  const PET_ROSTER_LS_KEY = 'oasis_pet_roster_v1';
  const FORGED_CODE_PETS_LS_KEY = 'oasis_forged_code_pets_v1';
  const GACHA_PETS_LS_KEY_A = 'oasis_gacha_pets_v1';
  const GACHA_PETS_LS_KEY_B = 'oasis_gacha_unlocked_pets_v1';
  const GACHA_VOUCHERS_LS_KEY_A = 'oasis_gacha_lucky_vouchers_v1';
  const GACHA_VOUCHERS_LS_KEY_B = 'oasis_gacha_gift_vouchers_v1';
  const PET_UPGRADE_PROGRESS_LS_KEY = 'oasis_pet_starlight_upgrades_v1';
  const STARLIGHT_FEED_COST = 20;
  const PET_MAX_LEVEL = 30;

  const OUTFIT_ART_MAP = Object.freeze({
    outfit_091: 'sprites/gacha/item_ssr_swan_wings.webp?v=33.2',
    outfit_096: 'sprites/gacha/item_ssr_starry_cloak.webp?v=33.2',
    outfit_101: 'sprites/gacha/item_ssr_cloud_hanfu.webp?v=33.2',
    outfit_107: 'sprites/gacha/item_ssr_aurora_tech.webp?v=33.2',
    outfit_108: 'sprites/gacha/item_ssr_worldtree_crown.webp?v=33.2',
    outfit_073: 'sprites/gacha/item_sr_sakura_coat.webp?v=33.2',
    outfit_082: 'sprites/gacha/item_sr_sakura_coat.webp?v=33.2',
    outfit_078: 'sprites/gacha/item_sr_velvet_dress.webp?v=33.2',
    outfit_086: 'sprites/gacha/item_sr_velvet_dress.webp?v=33.2',
  });

  const LEGENDARY_SSR_OUTFIT_CATALOG = Object.freeze([
    {
      id: 'outfit_091',
      nameZh: '晨曦天鹅绒 · 流光羽翼礼服',
      nameEn: 'Morning Velvet · Luminous Wing Gown',
      nameJa: '朝焼けベルベット・流光羽翼ドレス',
      icon: '🪽',
      artSrc: OUTFIT_ART_MAP.outfit_091,
      fxTag: '温润天鹅绒高定 · 舒展流光羽翼光环',
      accent: '#F59E0B',
      bgGrad: 'linear-gradient(145deg, #2B1A08 0%, #4A2C0A 55%, #1E1307 100%)',
      palaceGoodId: 'g_ssr_outfit_091',
      cost: 680,
    },
    {
      id: 'outfit_096',
      nameZh: '极夜星河 · 织金披风礼装',
      nameEn: 'Polar Starlight · Gold-Woven Cloak',
      nameJa: '極夜星河・金織りマント礼装',
      icon: '🌌',
      artSrc: OUTFIT_ART_MAP.outfit_096,
      fxTag: '深海丝绒织金披风 · 细碎星河微光',
      accent: '#38BDF8',
      bgGrad: 'linear-gradient(145deg, #092234 0%, #0E3A53 55%, #071826 100%)',
      palaceGoodId: 'g_ssr_outfit_096',
      cost: 680,
    },
    {
      id: 'outfit_101',
      nameZh: '云海青莲 · 国风雅韵礼装',
      nameEn: 'Cloud Sea Lotus · Oriental Couture',
      nameJa: '雲海青蓮・東洋雅韻礼装',
      icon: '🗡️',
      artSrc: OUTFIT_ART_MAP.outfit_101,
      fxTag: '云海流纹剪裁 · 青莲雅韵流光环绕',
      accent: '#A855F7',
      bgGrad: 'linear-gradient(145deg, #1E1035 0%, #361B5C 55%, #140A24 100%)',
      palaceGoodId: 'g_ssr_outfit_101',
      cost: 760,
    },
    {
      id: 'outfit_107',
      nameZh: '极光流影 · 轻机能套装',
      nameEn: 'Aurora Drift · Light Techwear Set',
      nameJa: 'オーロラ流影・ライトテックウェア',
      icon: '✨',
      artSrc: OUTFIT_ART_MAP.outfit_107,
      fxTag: '都市轻机能高定 · 柔和极光流影环身',
      accent: '#FB7185',
      bgGrad: 'linear-gradient(145deg, #331018 0%, #571929 55%, #220910 100%)',
      palaceGoodId: 'g_ssr_outfit_107',
      cost: 820,
    },
    {
      id: 'outfit_108',
      nameZh: '世界树翠冠 · 晨露典藏礼服',
      nameEn: 'World-Tree Emerald Crown Gown',
      nameJa: '世界樹翠冠・朝露コレクション礼服',
      icon: '🌳',
      artSrc: OUTFIT_ART_MAP.outfit_108,
      fxTag: '世界树翡翠花冠 · 满阶典藏高定礼服',
      accent: '#34D399',
      bgGrad: 'linear-gradient(145deg, #082B22 0%, #0F4A3A 55%, #061D17 100%)',
      palaceGoodId: '',
      cost: 0,
    },
  ]);

  const RARITY_THEME = Object.freeze({
    SSR: { label: '5★ SSR 传说', bg: 'linear-gradient(135deg, #FEF08A 0%, #F59E0B 50%, #FDE047 100%)', fg: '#451A03', border: '#F59E0B', cardGlow: '0 0 18px rgba(245, 158, 11, 0.32)' },
    SR:  { label: '4★ SR 史诗',  bg: 'linear-gradient(135deg, #E9D5FF 0%, #A855F7 100%)', fg: '#2E1065', border: '#A855F7', cardGlow: '0 0 14px rgba(168, 85, 247, 0.24)' },
    S:   { label: 'S 珍稀',      bg: 'linear-gradient(135deg, #FDE68A 0%, #FB923C 100%)', fg: '#431407', border: '#FB923C', cardGlow: 'none' },
    A:   { label: 'A 精良',      bg: 'linear-gradient(135deg, #BAE6FD 0%, #38BDF8 100%)', fg: '#082F49', border: '#38BDF8', cardGlow: 'none' },
    B:   { label: 'B 优秀',      bg: 'linear-gradient(135deg, #A7F3D0 0%, #34D399 100%)', fg: '#064E3B', border: '#34D399', cardGlow: 'none' },
    C:   { label: 'C 灵萌',      bg: 'linear-gradient(135deg, #E7E5E4 0%, #A8A29E 100%)', fg: '#1C1917', border: '#78716C', cardGlow: 'none' },
    R:   { label: '3★ R 精选',   bg: 'linear-gradient(135deg, #CCFBF1 0%, #2DD4BF 100%)', fg: '#134E4A', border: '#14B8A6', cardGlow: 'none' },
  });

  const PET_CATEGORY_THEME = Object.freeze({
    '东方瑞兽': { icon: '🐉', bg: 'linear-gradient(135deg, #FEF08A 0%, #F59E0B 100%)', fg: '#451A03', border: '#D97706' },
    '治愈萌兽': { icon: '🐾', bg: 'linear-gradient(135deg, #FED7AA 0%, #FB923C 100%)', fg: '#431407', border: '#EA580C' },
    '星灵奇幻': { icon: '✨', bg: 'linear-gradient(135deg, #E9D5FF 0%, #A855F7 100%)', fg: '#2E1065', border: '#9333EA' },
    '赛博机甲': { icon: '🤖', bg: 'linear-gradient(135deg, #BAE6FD 0%, #38BDF8 100%)', fg: '#082F49', border: '#0284C7' },
  });

  function resolvePetCategory(pet) {
    if (!pet || typeof pet !== 'object') return '治愈萌兽';
    const explicit = [pet.petCategory, pet.category, pet.element]
      .map(v => String(v || '').trim())
      .find(v => Object.prototype.hasOwnProperty.call(PET_CATEGORY_THEME, v));
    if (explicit) return explicit;
    const hay = `${pet.id || ''} ${pet.name || ''} ${pet.nameZh || ''} ${pet.species || ''} ${pet.title || ''}`.toLowerCase();
    if (/cyber|mecha|robot|terminator|t-?800|iron|gundam|corgi|赛博|机甲|机械|终结者|钢铁侠|高达|星核|护目镜|全息/.test(hay)) {
      return '赛博机甲';
    }
    if (/qilin|koi|dragon|star_fox|jade_dragon|moon_bunny|white_tiger|麒麟|锦鲤|青龙|灵狐|白虎|玉兔|瑞兽|神兽|奶龙|青丘|九尾/.test(hay)) {
      return '东方瑞兽';
    }
    if (/unicorn|phoenix|cloud_deer|snow_owl|frog|sasuke|naruto|gojo|独角兽|凤凰|灵鹿|雪鸮|旅行小蛙|星灵|星穹|佐助|鸣人|五条|仙/.test(hay)) {
      return '星灵奇幻';
    }
    return '治愈萌兽';
  }

  function renderPetCategoryBadgeHtml(category, compact = false) {
    const key = Object.prototype.hasOwnProperty.call(PET_CATEGORY_THEME, category) ? category : '治愈萌兽';
    const theme = PET_CATEGORY_THEME[key];
    const pad = compact ? '1px 6px' : '2px 8px';
    const fs = compact ? '10px' : '11px';
    return `<span style="display:inline-flex;align-items:center;gap:3px;padding:${pad};border-radius:999px;background:${theme.bg};color:${theme.fg};border:1.5px solid ${theme.border};font-size:${fs};font-weight:900;line-height:1.25;white-space:nowrap">${theme.icon} ${escHtml(key)}</span>`;
  }

  let memoryPetUpgrades = null;

  function loadPetUpgradeProgress() {
    if (memoryPetUpgrades && typeof memoryPetUpgrades === 'object') {
      return Object.assign({}, memoryPetUpgrades);
    }
    const raw = safeLsGet(PET_UPGRADE_PROGRESS_LS_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          memoryPetUpgrades = parsed;
          return Object.assign({}, parsed);
        }
      } catch (_) {}
    }
    memoryPetUpgrades = {};
    return {};
  }

  function savePetUpgradeProgress(map) {
    const clean = (map && typeof map === 'object' && !Array.isArray(map)) ? map : {};
    memoryPetUpgrades = Object.assign({}, clean);
    safeLsSet(PET_UPGRADE_PROGRESS_LS_KEY, JSON.stringify(memoryPetUpgrades));
    return memoryPetUpgrades;
  }

  function getSavedPetUpgrade(pet) {
    if (!pet || typeof pet !== 'object') return null;
    const map = loadPetUpgradeProgress();
    const rawId = String(pet.id || pet.petId || '').trim();
    const strippedId = rawId.replace(/^gacha_pet_/, '');
    const cleanName = String(pet.name || '').trim();
    return map[rawId] || (strippedId ? map[strippedId] : null) || (cleanName ? map[`name:${cleanName}`] : null) || null;
  }

  function persistPetStarlightUpgrade(pet) {
    if (!pet || typeof pet !== 'object') return null;
    const rawId = String(pet.id || pet.petId || '').trim();
    const strippedId = rawId.replace(/^gacha_pet_/, '');
    const cleanName = String(pet.name || '').trim();
    const record = {
      level: Math.max(1, Math.min(PET_MAX_LEVEL, Math.floor(Number(pet.level) || 1))),
      speedStat: Math.min(100, Math.max(20, Math.round(Number(pet.speedStat) || 82))),
      guardStat: Math.min(100, Math.max(20, Math.round(Number(pet.guardStat) || 80))),
      lootStat: Math.min(100, Math.max(20, Math.round(Number(pet.lootStat) || 78))),
      raidBonusPct: Math.min(65, Math.max(10, Math.round(Number(pet.raidBonusPct) || 16))),
      petCategory: resolvePetCategory(pet),
      updatedAt: Date.now(),
    };
    const map = loadPetUpgradeProgress();
    if (rawId) map[rawId] = record;
    if (strippedId && strippedId !== rawId) map[strippedId] = record;
    if (cleanName) map[`name:${cleanName}`] = record;
    savePetUpgradeProgress(map);

    // Sync upgraded level & boosted stats into cached pet localStorage lists as well
    [PET_ROSTER_LS_KEY, FORGED_CODE_PETS_LS_KEY, GACHA_PETS_LS_KEY_A, GACHA_PETS_LS_KEY_B].forEach(lsKey => {
      const raw = safeLsGet(lsKey);
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          let touched = false;
          const next = parsed.map(item => {
            if (!item || typeof item !== 'object') return item;
            const iid = String(item.id || '').trim();
            const isMatch = (rawId && (iid === rawId || iid === strippedId || `gacha_pet_${iid}` === rawId))
              || (cleanName && cleanCharacterOrPetNameLocal(item.name || '', '') === cleanName);
            if (!isMatch) return item;
            touched = true;
            return Object.assign({}, item, {
              level: record.level,
              speedStat: record.speedStat,
              guardStat: record.guardStat,
              lootStat: record.lootStat,
              raidBonusPct: record.raidBonusPct,
              petCategory: record.petCategory,
              element: record.petCategory,
            });
          });
          if (touched) safeLsSet(lsKey, JSON.stringify(next));
        }
      } catch (_) {}
    });
    return record;
  }

  const state = {
    initialized: false,
    backpackOpen: false,
    backpackTab: 'outfits', // 'outfits' | 'pets' | 'vouchers' | 'materials'
    petHubOpen: false,
    petHubTab: 'dashboard', // 'dashboard' | 'forge' | 'studio'
    focusOrderId: '',
    forgeUseTicket: false,
    forgePromptText: '',
    forgeZipBundle: null,
    forgeCodeText: '',
    forgeFileName: '',
    forgeZipSummary: '',
    forgeBusy: false,
    lastForgedPet: null,
    studioZipBundle: null,
    studioCodeText: '',
    studioFileName: '',
    studioZipSummary: '',
    studioPromptText: '',
    pixelAnimFrame: 0,
    uiTickerId: null,
    recordedDropFingerprints: new Set(),
    lastGachaBatchSig: '',
    lastGachaBatchTs: 0,
    recentGachaBatchSigs: new Map(),
  };

  let memoryDrops = null;
  let memoryUnread = null;

  function escHtml(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getLang() {
    try {
      if (global.OasisI18n && typeof global.OasisI18n.getLang === 'function') {
        const l = global.OasisI18n.getLang();
        if (l === 'en' || l === 'ja' || l === 'zh') return l;
      }
    } catch (_) {}
    return 'zh';
  }

  function tr(zh, en, ja) {
    const l = getLang();
    if (l === 'en') return en || zh;
    if (l === 'ja') return ja || zh;
    return zh;
  }

  function safeLsGet(key) {
    try {
      if (global.localStorage && typeof global.localStorage.getItem === 'function') {
        return global.localStorage.getItem(key);
      }
    } catch (_) {}
    return null;
  }

  function safeLsSet(key, val) {
    try {
      if (global.localStorage && typeof global.localStorage.setItem === 'function') {
        global.localStorage.setItem(key, String(val));
        return true;
      }
    } catch (_) {}
    return false;
  }

  function playUiSfx(kind) {
    try {
      if (global.DioramaAudio && typeof global.DioramaAudio.play === 'function') {
        global.DioramaAudio.play(kind || 'click');
      }
    } catch (_) {}
  }

  function showToast(msg) {
    const text = String(msg || '').trim();
    if (!text) return;
    try {
      if (global.DioramaUI && typeof global.DioramaUI.showWhisper === 'function') {
        global.DioramaUI.showWhisper(text);
      }
    } catch (_) {}
    if (typeof document === 'undefined' || !document.body) return;
    ensureStyles();
    let el = document.getElementById(TOAST_ID);
    if (!el) {
      el = document.createElement('div');
      el.id = TOAST_ID;
      el.className = 'obp-royal-toast';
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.classList.add('show');
    if (el._timer) clearTimeout(el._timer);
    el._timer = setTimeout(() => {
      try { el.classList.remove('show'); } catch (_) {}
    }, 3200);
    if (el._timer && typeof el._timer.unref === 'function') el._timer.unref();
  }

  // ---------------------------------------------------------------------------
  // Clean Character / Pet Name & Local `.zip` Fallback Helpers
  // ---------------------------------------------------------------------------
  function cleanCharacterOrPetNameLocal(rawText, fallback = '星枢神宠') {
    if (global.DioramaAI && typeof global.DioramaAI.extractCleanCharacterOrPetName === 'function') {
      const cleaned = global.DioramaAI.extractCleanCharacterOrPetName(rawText, fallback);
      if (cleaned) return cleaned;
    }
    let s = String(rawText == null ? '' : rawText).trim();
    if (!s) return fallback;
    for (let pass = 0; pass < 3; pass++) {
      const prev = s;
      s = s
        .replace(/^(?:请问|能不能|可以|麻烦|快|先|现在|立刻|马上)?\s*(?:我想要个|我想要一只|我想要一个|我想要位|我想要款|我想要|我想做个|我想做一只|我想做一个|我想做|我想捏个|我想捏一个|我想捏|我想弄个|我想整一个|我想要造个|我要个|我要一只|我要一个|我要做个|我要|想要个|想要一只|想要一个|想要|帮我做个|帮我做一只|帮我做一个|帮我做|帮我弄个|帮我整一个|帮我捏个|帮我画个|帮我生成个|帮我召唤个|帮我定制个|帮我打造个|给我来个|给我来一只|给我做个|给我弄个|给我整一个|做个|做一个|做一只|弄个|来个|来一只|捏个|召唤个|召唤一只|定制个|定制一个|生成个|生成一个)\s*/u, '')
        .replace(/^(?:一个|一只|一位|一套|一款|一名|个|只|位|套|款)\s*/u, '')
        .trim();
      if (s === prev) break;
    }
    s = s
      .replace(/(?:的)?(?:像素)?(?:灵宠|宠物|角色|人物|形象|外观|皮肤|手办|吧|呀|啊|呢|哦|嘛|呗)+[！!。.~～？?\s]*$/u, '')
      .trim();
    if (/^(?:终结者|t-?800|terminator)$/i.test(s)) return '终结者 T-800';
    return s.slice(0, 18) || fallback;
  }

  async function extractZipOrSourceFile(file) {
    if (!file) return { ok: false, combinedCode: '', summary: '' };
    const fname = String(file.name || 'source_bundle');
    if (/\.zip$/i.test(fname)) {
      if (global.DioramaAI && typeof global.DioramaAI.extractZipSourceBundle === 'function') {
        try {
          const res = await global.DioramaAI.extractZipSourceBundle(file);
          if (res && res.ok && res.combinedCode) {
            return res;
          }
        } catch (_) {}
      }
      // Lightweight pure-JS Store-entry fallback if DioramaAI is absent
      try {
        const buf = typeof file.arrayBuffer === 'function' ? await file.arrayBuffer() : null;
        if (buf) {
          const bytes = new Uint8Array(buf);
          const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
          const dec = typeof TextDecoder === 'function' ? new TextDecoder('utf-8', { fatal: false }) : null;
          let pos = 0;
          const snippets = [];
          const names = [];
          while (pos + 30 <= bytes.length && view.getUint32(pos, true) === 0x04034b50) {
            const method = view.getUint16(pos + 8, true);
            const compSize = view.getUint32(pos + 18, true);
            const nameLen = view.getUint16(pos + 26, true);
            const extraLen = view.getUint16(pos + 28, true);
            const entryName = dec ? dec.decode(bytes.subarray(pos + 30, pos + 30 + nameLen)) : `file_${names.length + 1}`;
            const dataStart = pos + 30 + nameLen + extraLen;
            const dataEnd = Math.min(bytes.length, dataStart + compSize);
            if (method === 0 && dec && compSize > 0 && !entryName.endsWith('/')) {
              names.push(entryName);
              snippets.push(`// File: ${entryName}\n` + dec.decode(bytes.subarray(dataStart, Math.min(dataEnd, dataStart + 6000))));
            }
            pos = dataEnd;
          }
          if (snippets.length > 0) {
            const combined = snippets.join('\n\n').slice(0, 24000);
            return {
              ok: true,
              fileCount: names.length,
              fileNames: names,
              combinedCode: combined,
              summary: `📦 已解析压缩包《${fname}》内 ${names.length} 份源码文件（${names.slice(0, 3).join('、')}）`,
            };
          }
        }
      } catch (_) {}
    }
    try {
      const txt = typeof file.text === 'function' ? await file.text() : '';
      return {
        ok: Boolean(txt),
        fileCount: 1,
        fileNames: [fname],
        combinedCode: String(txt || '').slice(0, 24000),
        summary: `📄 已读取源码《${fname}》（${String(txt || '').length} 字符）`,
      };
    } catch (_) {
      return { ok: false, combinedCode: '', summary: `⚠️ 无法读取文件《${fname}》` };
    }
  }

  function renderPixelSvgUrlFromSpec(palette, frameRows) {
    if (global.OasisAiCharStudio && typeof global.OasisAiCharStudio.renderPixelSvgDataUrl === 'function') {
      const u = global.OasisAiCharStudio.renderPixelSvgDataUrl(palette, frameRows);
      if (u) return u;
    }
    if (!palette || typeof palette !== 'object' || !Array.isArray(frameRows)) return '';
    const rects = [];
    for (let r = 0; r < 16; r++) {
      const row = String(frameRows[r] || '').padEnd(16, '.').slice(0, 16);
      for (let c = 0; c < 16; c++) {
        const ch = row[c];
        if (!ch || ch === '.' || ch === ' ') continue;
        const hex = palette[ch];
        if (!hex || !/^#[0-9a-fA-F]{3,8}$/.test(hex)) continue;
        rects.push(`<rect x="${c}" y="${r}" width="1" height="1" fill="${hex}"/>`);
      }
    }
    if (!rects.length) return '';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="128" height="128" shape-rendering="crispEdges">${rects.join('')}</svg>`;
    try {
      if (typeof btoa === 'function') return 'data:image/svg+xml;base64,' + btoa(svg);
      if (typeof Buffer !== 'undefined') return 'data:image/svg+xml;base64,' + Buffer.from(svg, 'utf8').toString('base64');
    } catch (_) {}
    return '';
  }

  function getPetSpriteUrls(pet) {
    if (!pet || typeof pet !== 'object') return [];
    if (Array.isArray(pet.spriteDataUrls) && pet.spriteDataUrls.length > 0) {
      return pet.spriteDataUrls.filter(Boolean);
    }
    const frames = Array.isArray(pet.pixelFrames) ? pet.pixelFrames : (Array.isArray(pet.frames) ? pet.frames : []);
    if (pet.palette && frames.length > 0) {
      return frames.slice(0, 2).map(fr => renderPixelSvgUrlFromSpec(pet.palette, fr)).filter(Boolean);
    }
    return [];
  }

  // ---------------------------------------------------------------------------
  // Recent Drops & Unread Counter Persistence
  // ---------------------------------------------------------------------------
  const MAT_ICON_LABELS = Object.freeze({
    wood: '🪵木头',
    leaf: '🍃绿叶',
    dew: '💧露水',
    amber: '💎紫水晶',
    blueprint: '📜图纸',
  });

  function formatMatsSummary(matsObj) {
    if (!matsObj || typeof matsObj !== 'object' || Array.isArray(matsObj)) return '';
    const parts = [];
    Object.keys(MAT_ICON_LABELS).forEach(k => {
      const n = Math.floor(Number(matsObj[k]) || 0);
      if (n > 0) parts.push(`${MAT_ICON_LABELS[k]}+${n}`);
    });
    return parts.join(' · ');
  }

  function recordEarnedOutfitLocal(outfitId) {
    const clean = String(outfitId || '').trim();
    if (!/^outfit_\d{3}$/.test(clean)) return;
    const num = parseInt(clean.slice(7), 10) || 0;
    if (num <= 4) return;
    const DS = global.DioramaState;
    if (DS && typeof DS.recordEarnedOutfitId === 'function') {
      try { DS.recordEarnedOutfitId(clean); } catch (_) {}
    }
    const raw = safeLsGet(EARNED_OUTFITS_LS_KEY);
    let arr = [];
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) arr = parsed.slice();
      } catch (_) {}
    }
    if (!arr.includes(clean)) {
      arr.push(clean);
      safeLsSet(EARNED_OUTFITS_LS_KEY, JSON.stringify(arr));
    }
  }

  function loadRecentDrops() {
    const raw = safeLsGet(DROPS_LS_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          memoryDrops = parsed.slice(0, MAX_RECENT_DROPS);
          return memoryDrops;
        }
      } catch (_) {}
    }
    if (!Array.isArray(memoryDrops)) memoryDrops = [];
    return memoryDrops;
  }

  function saveRecentDrops(list) {
    const trimmed = (Array.isArray(list) ? list : []).slice(0, MAX_RECENT_DROPS);
    memoryDrops = trimmed;
    safeLsSet(DROPS_LS_KEY, JSON.stringify(trimmed));
    return trimmed;
  }

  function getUnreadCount() {
    if (typeof memoryUnread === 'number') return memoryUnread;
    const raw = safeLsGet(UNREAD_LS_KEY);
    const n = Math.max(0, parseInt(raw || '0', 10) || 0);
    memoryUnread = n;
    return n;
  }

  function setUnreadCount(n) {
    const clean = Math.max(0, Math.min(99, Math.floor(Number(n) || 0)));
    memoryUnread = clean;
    safeLsSet(UNREAD_LS_KEY, String(clean));
    syncFloatingButtons();
    return clean;
  }

  let memoryUnseenPetIds = null;
  let sessionHighlightedPetIds = new Set();

  function getUnseenPetIds() {
    if (Array.isArray(memoryUnseenPetIds)) return memoryUnseenPetIds.slice();
    const raw = safeLsGet(UNSEEN_PETS_LS_KEY);
    if (!raw) {
      memoryUnseenPetIds = [];
      return [];
    }
    try {
      const parsed = JSON.parse(raw);
      memoryUnseenPetIds = Array.isArray(parsed) ? parsed.filter(Boolean).map(String) : [];
    } catch (_) {
      memoryUnseenPetIds = [];
    }
    return memoryUnseenPetIds.slice();
  }

  function hasUnseenPets() {
    return getUnseenPetIds().length > 0;
  }

  function markNewPetUnseen(petIdOrName) {
    const key = String(petIdOrName || '').trim();
    if (!key) return false;
    const list = getUnseenPetIds();
    if (!list.includes(key)) {
      list.push(key);
      memoryUnseenPetIds = list.slice(-30);
      safeLsSet(UNSEEN_PETS_LS_KEY, JSON.stringify(memoryUnseenPetIds));
    }
    sessionHighlightedPetIds.add(key);
    syncFloatingButtons();
    return true;
  }

  function clearUnseenPets() {
    memoryUnseenPetIds = [];
    safeLsSet(UNSEEN_PETS_LS_KEY, '[]');
    syncFloatingButtons();
    return true;
  }

  function clearUnreadCount() {
    const drops = loadRecentDrops();
    let changed = false;
    for (let i = 0; i < drops.length; i++) {
      if (drops[i] && drops[i].isNew) {
        drops[i].isNew = false;
        changed = true;
      }
    }
    if (changed) saveRecentDrops(drops);
    return setUnreadCount(0);
  }

  function formatShortTime(tsMs) {
    try {
      const d = new Date(Number(tsMs) || Date.now());
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const hh = String(d.getHours()).padStart(2, '0');
      const mi = String(d.getMinutes()).padStart(2, '0');
      return `${mm}-${dd} ${hh}:${mi}`;
    } catch (_) {
      return '';
    }
  }

  function normalizeDropSourceLabel(rawSource) {
    const s = String(rawSource || '').trim();
    if (!s || s === 'palace' || s === 'royal_palace' || s === 'store') return '👑 皇室兑奖圣殿';
    return s.slice(0, 28);
  }

  function recordRewardDrop(dropInput, opts = {}) {
    if (!dropInput || typeof dropInput !== 'object') return null;
    const nowMs = Number(dropInput.tsMs) || Date.now();
    const fp = String(
      dropInput.dedupeKey ||
      `${dropInput.kind || 'item'}:${dropInput.id || dropInput.outfitId || dropInput.code || dropInput.name || ''}:${Math.floor(nowMs / 1500)}`
    );
    if (state.recordedDropFingerprints.has(fp)) return null;
    state.recordedDropFingerprints.add(fp);

    const oidCandidate = String(dropInput.outfitId || dropInput.id || '').trim();
    const artSrc = String(
      dropInput.artSrc ||
      dropInput.img ||
      (OUTFIT_ART_MAP[oidCandidate] || '')
    ).slice(0, 240);
    const matsObj = (dropInput.mats && typeof dropInput.mats === 'object' && !Array.isArray(dropInput.mats))
      ? Object.assign({}, dropInput.mats)
      : null;
    const matsSummary = String(dropInput.matsSummary || formatMatsSummary(matsObj) || '').slice(0, 96);
    const addQty = Math.max(1, Number(dropInput.count ?? dropInput.qty) || 1);
    const ownedQtyVal = Number.isFinite(Number(dropInput.ownedQty)) ? Math.max(0, Math.floor(Number(dropInput.ownedQty))) : undefined;
    const normSource = normalizeDropSourceLabel(dropInput.source || '星光圣殿');
    const normName = String(dropInput.name || '星光珍藏奖励').slice(0, 60);
    const normKind = String(dropInput.kind || 'reward');
    const normGoodId = String(dropInput.goodId || '').trim();
    const stackGroup = String(dropInput.stackGroup || '').trim();

    const list = loadRecentDrops();
    const STACK_WINDOW_MS = 10 * 60 * 1000;
    let entry = null;

    if (stackGroup) {
      const hitIdx = list.findIndex(existing => {
        if (!existing || typeof existing !== 'object') return false;
        const ageMs = nowMs - (Number(existing.tsMs) || 0);
        if (ageMs < -5000 || ageMs > STACK_WINDOW_MS) return false;
        if (existing.stackGroup && existing.stackGroup === stackGroup) return true;
        // Also merge with legacy ungrouped entries for the same palace consumable
        if (!existing.code && existing.name === normName && (existing.kind === normKind || existing.goodId === normGoodId)) {
          return normalizeDropSourceLabel(existing.source) === normSource;
        }
        return false;
      });
      if (hitIdx >= 0) {
        entry = list[hitIdx];
        entry.count = Math.max(1, Number(entry.count ?? entry.qty) || 1) + addQty;
        entry.qty = entry.count;
        if (ownedQtyVal !== undefined) entry.ownedQty = ownedQtyVal;
        if (normGoodId) entry.goodId = normGoodId;
        entry.stackGroup = stackGroup;
        entry.source = normSource;
        entry.tsMs = nowMs;
        entry.timeStr = formatShortTime(nowMs);
        entry.isNew = !state.backpackOpen;
        if (hitIdx > 0) {
          list.splice(hitIdx, 1);
          list.unshift(entry);
        }
        saveRecentDrops(list);
      }
    }

    if (!entry) {
      entry = {
        uid: 'drop_' + nowMs.toString(36) + '_' + Math.random().toString(36).slice(2, 6),
        kind: normKind,
        id: String(dropInput.id || dropInput.outfitId || normGoodId || ''),
        goodId: normGoodId,
        stackGroup,
        name: normName,
        icon: String(dropInput.icon || '✨').slice(0, 8),
        artSrc,
        mats: matsObj,
        matsSummary,
        rarity: String(dropInput.rarity || 'SR').toUpperCase(),
        source: normSource,
        code: String(dropInput.code || '').slice(0, 32),
        count: addQty,
        qty: addQty,
        ownedQty: ownedQtyVal,
        tsMs: nowMs,
        timeStr: formatShortTime(nowMs),
        isNew: !state.backpackOpen,
      };
      list.unshift(entry);
      saveRecentDrops(list);
    }

    const dropKind = normKind.toLowerCase();
    if ((dropKind === 'pet' || dropKind === 'forged_pet') && !state.petHubOpen) {
      markNewPetUnseen(entry.id || entry.name);
    }

    if (!state.backpackOpen && opts.silentBadge !== true) {
      setUnreadCount(getUnreadCount() + 1);
      pulseBackpackFab();
    } else {
      syncFloatingButtons();
    }
    if (state.backpackOpen) {
      renderBackpackModal();
    }
    return entry;
  }

  function recordGachaBatch(resultsList) {
    if (!Array.isArray(resultsList) || !resultsList.length) return 0;
    const baseTs = Date.now();
    const BATCH_DEDUPE_WINDOW_MS = 2500;
    // Short-window batch signature deduplication across duplicate emitter calls
    // (preserves genuinely duplicate items INSIDE the same 10-pull resultsList array)
    const batchSig = resultsList
      .map((it, idx) => {
        if (!it || typeof it !== 'object') return `_${idx}`;
        return [
          String(it.uid || ''),
          String(it.id || ''),
          String(it.outfitId || ''),
          String(it.baseId || ''),
          String(it.voucherCode || it.code || ''),
          String(it.kind || ''),
          String(it.rarity || it.stars || ''),
          String(it.nameZh || it.name || it.title || ''),
        ].join(':');
      })
      .join('|');
    if (batchSig) {
      state.recentGachaBatchSigs.forEach((ts, sig) => {
        if (baseTs - ts > BATCH_DEDUPE_WINDOW_MS) {
          state.recentGachaBatchSigs.delete(sig);
        }
      });
      const prevSigTs = state.recentGachaBatchSigs.get(batchSig) || 0;
      if (
        (prevSigTs && baseTs - prevSigTs <= BATCH_DEDUPE_WINDOW_MS) ||
        (state.lastGachaBatchSig === batchSig && baseTs - state.lastGachaBatchTs <= BATCH_DEDUPE_WINDOW_MS)
      ) {
        return 0;
      }
      state.lastGachaBatchSig = batchSig;
      state.lastGachaBatchTs = baseTs;
      state.recentGachaBatchSigs.set(batchSig, baseTs);
    }

    let added = 0;
    const batchNonce = `${baseTs.toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const DS = global.DioramaState;
    const DW = global.DioramaWardrobe;

    resultsList.forEach((it, idx) => {
      if (!it || typeof it !== 'object') return;
      const r = String(it.rarity || (it.stars === 5 ? 'SSR' : it.stars === 4 ? 'SR' : 'R')).toUpperCase();
      const icon = it.icon || it.emoji || (r === 'SSR' ? '👑' : r === 'SR' ? '💜' : '💎');
      const rawId = String(it.outfitId || it.baseId || it.id || '').trim();
      const matchedOid = /^outfit_\d{3}$/.test(String(it.outfitId || '').trim())
        ? String(it.outfitId).trim()
        : (/^outfit_\d{3}$/.test(rawId) ? rawId : '');
      if (matchedOid) {
        recordEarnedOutfitLocal(matchedOid);
        try {
          const rawAliases = safeLsGet('oasis_gacha_outfit_aliases_v1');
          const aliasMap = rawAliases ? JSON.parse(rawAliases) : {};
          aliasMap[matchedOid] = {
            gachaName: String(it.nameZh || it.name || it.title || '').slice(0, 48),
            artSrc: String(it.artSrc || it.img || ''),
            rarity: r,
            tsMs: baseTs + idx,
          };
          safeLsSet('oasis_gacha_outfit_aliases_v1', JSON.stringify(aliasMap));
        } catch (_) {}
        try {
          if (DS && typeof DS.unlockOutfit === 'function') DS.unlockOutfit(matchedOid, { free: true, source: 'starlight_gacha' });
          if (DW && typeof DW.unlockOutfit === 'function') DW.unlockOutfit(matchedOid, { source: 'starlight_gacha' });
        } catch (_) {}
      }
      const ssrOverride = matchedOid ? LEGENDARY_SSR_OUTFIT_CATALOG.find(x => x.id === matchedOid) : null;
      const name = (ssrOverride ? `${ssrOverride.icon} ${ssrOverride.nameZh}` : '') || it.nameZh || it.name || it.title || '星光祈愿掉落';
      const artSrc = it.artSrc || it.img || (matchedOid ? OUTFIT_ART_MAP[matchedOid] : '') || '';
      const matsObj = (it.mats && typeof it.mats === 'object' && !Array.isArray(it.mats))
        ? it.mats
        : ((it.kind === 'mat' && it.mat) ? { [it.mat]: Number(it.amount) || 1 } : null);
      const matsSummary = formatMatsSummary(matsObj);
      const uniqueKey = it.uid
        ? `gacha_uid:${it.uid}:${idx}`
        : `gacha_batch:${batchNonce}:${idx}:${rawId || name}`;

      const rec = recordRewardDrop({
        dedupeKey: uniqueKey,
        kind: it.kind || 'gacha_drop',
        id: matchedOid || rawId,
        outfitId: matchedOid,
        name,
        icon,
        artSrc,
        mats: matsObj,
        matsSummary,
        rarity: r,
        source: it.bannerTitle ? `🎰 ${String(it.bannerTitle).slice(0, 18)}` : '🎰 星光心愿馆',
        code: it.voucherCode || it.code || '',
        tsMs: baseTs + idx,
      }, { silentBadge: true });
      if (it.kind === 'pet' || it.petSpecies || it.petStar) {
        markNewPetUnseen(rawId || name);
      }
      if (rec) added++;
    });
    if (added > 0 && !state.backpackOpen) {
      setUnreadCount(getUnreadCount() + added);
      pulseBackpackFab();
    } else {
      syncFloatingButtons();
    }
    if (state.backpackOpen) renderBackpackModal();
    return added;
  }

  function pulseBackpackFab() {
    if (typeof document === 'undefined') return;
    const fab = document.getElementById(BACKPACK_FAB_ID);
    if (!fab) return;
    fab.classList.remove('obp-drop-pulse');
    void fab.offsetWidth;
    fab.classList.add('obp-drop-pulse');
  }

  // ---------------------------------------------------------------------------
  // Aggregated Data Readers (Outfits, Pets, Vouchers, Materials, 1h Orders)
  // ---------------------------------------------------------------------------
  function getWardrobeSnapshot() {
    const DS = global.DioramaState;
    const DW = global.DioramaWardrobe;
    const wState = (DS && typeof DS.getWardrobeState === 'function')
      ? DS.getWardrobeState()
      : ((DS && DS.state && DS.state.wardrobe) || { equippedOutfitId: 'outfit_001', unlockedOutfits: ['outfit_001', 'outfit_002', 'outfit_003', 'outfit_004'] });
    const rawUnlocked = Array.isArray(wState.unlockedOutfits)
      ? wState.unlockedOutfits
      : (Array.isArray(wState.unlockedIds) ? wState.unlockedIds : ['outfit_001', 'outfit_002', 'outfit_003', 'outfit_004']);
    const unlockedSet = new Set(rawUnlocked);
    const earnedRaw = safeLsGet(EARNED_OUTFITS_LS_KEY);
    if (earnedRaw) {
      try {
        const earnedArr = JSON.parse(earnedRaw);
        if (Array.isArray(earnedArr)) {
          earnedArr.forEach(oid => {
            if (typeof oid === 'string' && /^outfit_\d{3}$/.test(oid.trim())) {
              unlockedSet.add(oid.trim());
            }
          });
        }
      } catch (_) {}
    }
    const equippedId = String(wState.equippedOutfitId || wState.equippedId || 'outfit_001');
    const catalog = (DW && Array.isArray(DW.OUTFIT_CATALOG))
      ? DW.OUTFIT_CATALOG
      : (typeof DW?.getCatalog === 'function' ? DW.getCatalog() : []);
    return { equippedId, unlockedSet, catalog };
  }

  function migrateLegacyTerminatorPetObj(p) {
    if (!p || typeof p !== 'object') return { pet: p, migrated: false };
    const rawName = String(p.name || p.nameZh || p.title || '');
    if (rawName.includes('终结者') && (p.emoji === '🐱' || p.icon === '🐱')) {
      const upgraded = Object.assign({}, p, {
        emoji: '🕶️',
        name: '终结者 T-800',
        skillName: '🕶️ 钛合金重装护卫',
      });
      if (upgraded.icon === '🐱') upgraded.icon = '🕶️';
      return { pet: upgraded, migrated: true };
    }
    return { pet: p, migrated: false };
  }

  function getAggregatedPets() {
    const DS = global.DioramaState;
    const byKey = new Map();

    const pushPet = (rawPet, defaultSource) => {
      if (!rawPet || typeof rawPet !== 'object') return;
      if (rawPet.id === 'starter_kitsune_fox' && defaultSource !== '星光祈愿') return;
      const { pet: p } = migrateLegacyTerminatorPetObj(rawPet);
      const cleanName = cleanCharacterOrPetNameLocal(p.name || p.nameZh || p.title || '', '');
      if (!cleanName) return;
      const key = String(p.id || p.petId || cleanName).trim();
      if (!key) return;
      const dedupeKey = key.replace(/^gacha_pet_/, '');
      const existing = byKey.get(dedupeKey);
      const artSrc = String(p.artSrc || p.img || p.image || existing?.artSrc || '').trim();
      const preferredId = (existing && String(existing.id || '').startsWith('gacha_pet_'))
        ? existing.id
        : String(p.id || p.petId || key);
      const merged = Object.assign({}, existing || {}, p, {
        id: preferredId,
        name: cleanName,
        rarity: String(p.rarity || existing?.rarity || 'A').toUpperCase(),
        level: Math.max(1, Number(p.level || existing?.level) || 1),
        exp: Math.max(0, Number(p.exp || existing?.exp) || 0),
        emoji: p.emoji || p.icon || existing?.emoji || '🐾',
        artSrc,
        sourceTag: p.sourceTag || existing?.sourceTag || defaultSource || '绿洲灵宠',
      });
      merged.petCategory = resolvePetCategory(merged);
      merged.element = merged.element || merged.petCategory;

      const savedUpgrade = getSavedPetUpgrade(merged);
      if (savedUpgrade) {
        merged.level = Math.max(merged.level, Math.min(PET_MAX_LEVEL, Math.floor(Number(savedUpgrade.level) || 1)));
      }
      const lvSteps = Math.max(0, merged.level - 1);
      const baseSpd = Math.min(100, Math.max(20, Number(merged.speedStat) || 82));
      const baseGrd = Math.min(100, Math.max(20, Number(merged.guardStat) || 80));
      const baseLot = Math.min(100, Math.max(20, Number(merged.lootStat) || 78));
      const effSpd = Math.min(100, Math.max(baseSpd, Number(savedUpgrade?.speedStat) || (baseSpd + lvSteps * 2)));
      const effGrd = Math.min(100, Math.max(baseGrd, Number(savedUpgrade?.guardStat) || (baseGrd + lvSteps * 2)));
      const effLot = Math.min(100, Math.max(baseLot, Number(savedUpgrade?.lootStat) || (baseLot + lvSteps * 2)));
      const baseRaid = Number(merged.raidBonusPct) || (merged.rarity === 'SSR' ? 30 : merged.rarity === 'SR' ? 20 : 12);
      const effRaid = Math.min(65, Math.max(baseRaid, Number(savedUpgrade?.raidBonusPct) || (baseRaid + lvSteps * 2)));
      const effShield = Math.min(68, (merged.rarity === 'SSR' ? 28 : merged.rarity === 'SR' ? 20 : 14) + lvSteps * 2);

      merged.speedStat = effSpd;
      merged.guardStat = effGrd;
      merged.lootStat = effLot;
      merged.raidBonusPct = effRaid;
      merged.spriteUrls = getPetSpriteUrls(merged);

      const pga = global.OasisModules && global.OasisModules.PetGardenAI;
      let pgaStats = null;
      if (pga && typeof pga.computePetCombatStats === 'function') {
        try {
          pgaStats = pga.computePetCombatStats(merged);
        } catch (_) {}
      }
      const rMult = merged.rarity === 'SSR' ? 1.55 : merged.rarity === 'SR' ? 1.32 : merged.rarity === 'S' ? 1.18 : 1.0;
      const extraLevelsAbove5 = Math.max(0, merged.level - 5);
      const baseComputedCp = pgaStats && Number.isFinite(Number(pgaStats.combatPower))
        ? Number(pgaStats.combatPower)
        : Math.round((240 + Math.min(5, merged.level) * 28) * rMult);
      const totalCp = Math.round(baseComputedCp + extraLevelsAbove5 * Math.round(48 * rMult));
      merged.combatStats = Object.assign({}, pgaStats || {}, {
        level: merged.level,
        combatPower: totalCp,
        cp: totalCp,
        speedStat: effSpd,
        guardStat: effGrd,
        lootStat: effLot,
        raidSuccessBonusPct: effRaid,
        raidBonusPct: effRaid,
        shieldBlockPct: effShield,
      });
      byKey.set(dedupeKey, merged);
    };

    if (DS && typeof DS.getCustomAiPet === 'function') {
      const activeCustom = DS.getCustomAiPet();
      if (activeCustom) {
        const mig = migrateLegacyTerminatorPetObj(activeCustom);
        if (mig.migrated && typeof DS.saveCustomAiPet === 'function') {
          try { DS.saveCustomAiPet(mig.pet, { silent: true }); } catch (_) {}
        }
        pushPet(Object.assign({}, mig.pet, { isActiveCompanion: true }), '随行主战');
      }
    }
    if (DS && typeof DS.getPetRoster === 'function') {
      const roster = DS.getPetRoster();
      if (Array.isArray(roster)) roster.forEach(p => pushPet(p, '灵宠编队'));
    }
    [PET_ROSTER_LS_KEY, FORGED_CODE_PETS_LS_KEY, GACHA_PETS_LS_KEY_A, GACHA_PETS_LS_KEY_B].forEach(lsKey => {
      const raw = safeLsGet(lsKey);
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          let anyMigrated = false;
          const nextArr = parsed.map(item => {
            if (!item || typeof item !== 'object') return item;
            const mig = migrateLegacyTerminatorPetObj(item);
            if (mig.migrated) anyMigrated = true;
            return mig.pet;
          });
          if (anyMigrated) safeLsSet(lsKey, JSON.stringify(nextArr));
          nextArr.forEach(p => {
            if (p && typeof p === 'object') {
              pushPet(p, lsKey.includes('gacha') ? '星光祈愿' : 'AI锻造');
            }
          });
        } else if (parsed && typeof parsed === 'object') {
          Object.values(parsed).forEach(p => {
            if (p && typeof p === 'object') {
              pushPet(p, lsKey.includes('gacha') ? '星光祈愿' : 'AI锻造');
            }
          });
        }
      } catch (_) {}
    });

    const pga = global.OasisModules && global.OasisModules.PetGardenAI;
    if (pga && typeof pga.getOwnedPets === 'function') {
      try {
        const pgaList = pga.getOwnedPets();
        if (Array.isArray(pgaList)) {
          pgaList.forEach(p => {
            if (p && !p.isDefaultStarter && p.id !== 'starter_kitsune_fox') {
              pushPet(p, '果园守护');
            }
          });
        }
      } catch (_) {}
    }

    const activeCustom = DS && typeof DS.getCustomAiPet === 'function' ? DS.getCustomAiPet() : null;
    const activeId = activeCustom && (activeCustom.id || activeCustom.name);
    const rarityRank = { SSR: 6, SR: 5, S: 4, A: 3, B: 2, C: 1 };
    const list = Array.from(byKey.values()).map(p => {
      const isAct = Boolean(p.isActiveCompanion || (activeId && (p.id === activeId || p.name === activeCustom?.name)));
      return Object.assign({}, p, { isActiveCompanion: isAct });
    });

    list.sort((a, b) => {
      if (a.isActiveCompanion !== b.isActiveCompanion) return a.isActiveCompanion ? -1 : 1;
      const rDiff = (rarityRank[b.rarity] || 0) - (rarityRank[a.rarity] || 0);
      if (rDiff !== 0) return rDiff;
      return (b.combatStats?.combatPower || 0) - (a.combatStats?.combatPower || 0);
    });
    if (list.length > 0 && !list.some(x => x.isActiveCompanion)) {
      list[0].isActiveCompanion = true;
    }
    return list;
  }

  function getAggregatedVouchers() {
    const DS = global.DioramaState;
    const byCode = new Map();
    const addV = (v, fallbackSrc) => {
      if (!v || typeof v !== 'object') return;
      const code = String(v.code || v.voucherCode || '').trim();
      if (!code) return;
      if (byCode.has(code)) return;
      byCode.set(code, {
        id: String(v.id || code),
        code,
        name: String(v.name || v.title || '绿洲实物好礼兑换券'),
        icon: String(v.icon || '🎁'),
        ts: String(v.ts || v.createdAt || formatShortTime(Date.now())),
        desc: String(v.venueHint || v.desc || '凭此唯一匿名码线下找行政/BP领奖，全程不登记姓名工号'),
        source: fallbackSrc,
      });
    };
    if (DS && typeof DS.getVoucherWallet === 'function') {
      const w = DS.getVoucherWallet();
      if (Array.isArray(w)) w.forEach(v => addV(v, '👑 皇室兑奖圣殿'));
    } else if (DS && DS.state && Array.isArray(DS.state.voucherWallet)) {
      DS.state.voucherWallet.forEach(v => addV(v, '👑 皇室兑奖圣殿'));
    }
    [GACHA_VOUCHERS_LS_KEY_A, GACHA_VOUCHERS_LS_KEY_B].forEach(k => {
      const raw = safeLsGet(k);
      if (!raw) return;
      try {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) arr.forEach(v => addV(v, '🎰 星光祈愿欧皇券'));
      } catch (_) {}
    });
    return Array.from(byCode.values());
  }

  function getStudioOrdersSafe() {
    if (global.OasisAiCharStudio && typeof global.OasisAiCharStudio.getOrders === 'function') {
      try {
        return global.OasisAiCharStudio.getOrders() || [];
      } catch (_) {}
    }
    return [];
  }

  // ---------------------------------------------------------------------------
  // Hand-Crafted SVG Icons (Gilded Leather Satchel & Kitsune Fox Head Crest)
  // ---------------------------------------------------------------------------
  function renderSatchelSvg() {
    return `
      <svg class="obp-satchel-svg" viewBox="0 0 28 28" width="22" height="22" aria-hidden="true">
        <defs>
          <linearGradient id="obpLeatherGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#D97706"/>
            <stop offset="55%" stop-color="#92400E"/>
            <stop offset="100%" stop-color="#451A03"/>
          </linearGradient>
          <linearGradient id="obpGoldRim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FEF08A"/>
            <stop offset="50%" stop-color="#F59E0B"/>
            <stop offset="100%" stop-color="#B45309"/>
          </linearGradient>
        </defs>
        <path d="M9 7 C9 3.8, 19 3.8, 19 7" fill="none" stroke="url(#obpGoldRim)" stroke-width="2.4" stroke-linecap="round"/>
        <rect x="4" y="7.5" width="20" height="16.5" rx="5" fill="url(#obpLeatherGrad)" stroke="#1E1B18" stroke-width="2"/>
        <path d="M4.5 10.5 Q14 16.5 23.5 10.5 L23.5 9.5 Q23.5 7.5 20.5 7.5 L7.5 7.5 Q4.5 7.5 4.5 9.5 Z" fill="#B45309" stroke="#FDE68A" stroke-width="1.1"/>
        <rect x="11.3" y="11.2" width="5.4" height="5.8" rx="1.6" fill="url(#obpGoldRim)" stroke="#1E1B18" stroke-width="1.4"/>
        <circle cx="14" cy="14.1" r="1.2" fill="#FFFBEB"/>
        <circle cx="21" cy="6.2" r="1.6" fill="#FEF08A"/>
      </svg>
    `;
  }

  function renderFoxHeadSvg(size = 24) {
    return `
      <svg class="obp-fox-svg" viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true">
        <defs>
          <linearGradient id="obpFoxFur" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#FB923C"/>
            <stop offset="60%" stop-color="#EA580C"/>
            <stop offset="100%" stop-color="#C2410C"/>
          </linearGradient>
        </defs>
        <!-- Left & Right Pointed Kitsune Ears -->
        <path d="M5 14 L3.5 3.5 L12.8 9.2 Z" fill="url(#obpFoxFur)" stroke="#1E1B18" stroke-width="2" stroke-linejoin="round"/>
        <path d="M27 14 L28.5 3.5 L19.2 9.2 Z" fill="url(#obpFoxFur)" stroke="#1E1B18" stroke-width="2" stroke-linejoin="round"/>
        <path d="M6.2 12.2 L5.4 6.2 L10.8 9.6 Z" fill="#FDE68A"/>
        <path d="M25.8 12.2 L26.6 6.2 L21.2 9.6 Z" fill="#FDE68A"/>
        <!-- Fox Head Contour -->
        <path d="M5 14.5 C5 9, 27 9, 27 14.5 C27 21.5, 20.5 27.5, 16 28.5 C11.5 27.5, 5 21.5, 5 14.5 Z" fill="url(#obpFoxFur)" stroke="#1E1B18" stroke-width="2"/>
        <!-- Cream Cheeks & Snout -->
        <path d="M6.3 17.5 C9.5 16.5, 13 20.5, 16 27.3 C19 20.5, 22.5 16.5, 25.7 17.5 C24.6 23, 19.8 27.2, 16 28 C12.2 27.2, 7.4 23, 6.3 17.5 Z" fill="#FFFBEB"/>
        <!-- Golden Star Mark on Forehead -->
        <path d="M16 10.5 L17.1 13 L19.6 13.4 L17.6 15 L18.1 17.4 L16 16 L13.9 17.4 L14.4 15 L12.4 13.4 L14.9 13 Z" fill="#FEF08A"/>
        <!-- Crisp Happy Eyes & Nose -->
        <ellipse cx="11.4" cy="17.8" rx="1.5" ry="1.8" fill="#1E1B18"/>
        <circle cx="11.9" cy="17.2" r="0.55" fill="#FFFFFF"/>
        <ellipse cx="20.6" cy="17.8" rx="1.5" ry="1.8" fill="#1E1B18"/>
        <circle cx="21.1" cy="17.2" r="0.55" fill="#FFFFFF"/>
        <polygon points="14.5,22.2 17.5,22.2 16,24.2" fill="#1E1B18"/>
      </svg>
    `;
  }

  // ---------------------------------------------------------------------------
  // Scoped Royal RPG CSS Styles
  // ---------------------------------------------------------------------------
  function ensureStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById(STYLE_ID)) return;
    const styleEl = document.createElement('style');
    styleEl.id = STYLE_ID;
    styleEl.textContent = `
      /* Cancel legacy top-bar 百宝箱 button cleanly */
      #hud-bag-btn {
        display: none !important;
      }

      /* Bottom-Right Gilded RPG Backpack FAB (Dynamically tracks scaled canvas Zoom Pill width with zero overlap!) */
      #${BACKPACK_FAB_ID} {
        position: fixed;
        right: var(--oasis-zoom-pill-space, 196px);
        bottom: 14px;
        z-index: 42;
        height: 36px;
        padding: 0 13px 0 11px;
        border-radius: 999px;
        border: 2px solid #1E1B18;
        background: linear-gradient(180deg, #3B2514 0%, #1F130A 100%);
        box-shadow: inset 0 0 0 1.5px rgba(251, 191, 36, 0.78), 0 4px 0 #1E1B18, 0 8px 22px rgba(245, 158, 11, 0.34);
        color: #FEF3C7;
        display: inline-flex;
        align-items: center;
        gap: 7px;
        cursor: pointer;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
        font-size: 13.5px;
        font-weight: 900;
        letter-spacing: 0.4px;
        overflow: visible;
        transition: transform 0.15s ease, box-shadow 0.15s ease, opacity 0.2s ease;
        user-select: none;
      }
      #${BACKPACK_FAB_ID}::after {
        content: "";
        position: absolute;
        inset: 2px;
        border-radius: 999px;
        background: linear-gradient(115deg, transparent 30%, rgba(254, 240, 138, 0.26) 48%, transparent 66%);
        background-size: 220% 100%;
        animation: obpShimmerSweep 4.2s infinite linear;
        pointer-events: none;
      }
      #${BACKPACK_FAB_ID}:hover {
        transform: translateY(-2px) scale(1.03);
        box-shadow: inset 0 0 0 2px #FDE047, 0 6px 0 #1E1B18, 0 12px 28px rgba(245, 158, 11, 0.5);
      }
      #${BACKPACK_FAB_ID}:active {
        transform: translateY(1px);
        box-shadow: inset 0 0 0 1.5px #F59E0B, 0 2px 0 #1E1B18;
      }
      #${BACKPACK_FAB_ID}.obp-hidden-cutscene,
      #${PET_FAB_ID}.obp-hidden-cutscene {
        opacity: 0 !important;
        pointer-events: none !important;
      }
      #${BACKPACK_FAB_ID}.obp-drop-pulse {
        animation: obpFabBounce 0.62s cubic-bezier(0.22, 1, 0.36, 1);
      }
      #${BACKPACK_BADGE_ID} {
        position: absolute;
        top: -8px;
        right: -6px;
        min-width: 22px;
        height: 19px;
        padding: 0 6px;
        border-radius: 999px;
        background: linear-gradient(135deg, #EF4444 0%, #DC2626 60%, #B91C1C 100%);
        color: #FEF08A;
        border: 2px solid #1E1B18;
        box-shadow: 0 2px 6px rgba(220, 38, 38, 0.55);
        font-size: 10.5px;
        font-weight: 900;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        letter-spacing: 0.2px;
        z-index: 2;
      }
      #${BACKPACK_BADGE_ID}[hidden] {
        display: none !important;
      }

      /* Top-Right Compact Fox + "宠物" Button with Top-Left Unread "!" Badge */
      #${PET_FAB_ID} {
        position: fixed;
        top: 62px;
        right: 14px;
        z-index: 42;
        height: 36px;
        padding: 0 11px 0 8px;
        gap: 5px;
        border-radius: 12px;
        border: 2.2px solid #1E1B18;
        background: linear-gradient(180deg, #FFFBEB 0%, #FDE68A 100%);
        box-shadow: inset 0 1px 0 #FFFFFF, 0 3px 0 #1E1B18, 0 6px 14px rgba(234, 88, 12, 0.22);
        color: #1E1B18;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
        font-size: 13px;
        font-weight: 900;
        overflow: visible;
        transition: transform 0.15s ease, box-shadow 0.15s ease, opacity 0.18s ease;
        user-select: none;
      }
      #${PET_FAB_ID}:hover {
        transform: translateY(-2px) scale(1.04);
        background: linear-gradient(180deg, #FEF9C3 0%, #FCD34D 100%);
        box-shadow: inset 0 1px 0 #FFFFFF, 0 5px 0 #1E1B18, 0 10px 20px rgba(234, 88, 12, 0.34);
      }
      #${PET_FAB_ID} .obp-pet-fab-title {
        display: inline-block;
        font-size: 13px;
        font-weight: 900;
        line-height: 1;
        color: #1E1B18;
        letter-spacing: 0.3px;
        white-space: nowrap;
      }
      #${PET_UNREAD_BADGE_ID} {
        position: absolute;
        top: -7px;
        left: -7px;
        width: 19px;
        height: 19px;
        border-radius: 999px;
        background: linear-gradient(135deg, #EF4444 0%, #DC2626 65%, #B91C1C 100%);
        color: #FEF08A;
        border: 2px solid #1E1B18;
        box-shadow: 0 2px 6px rgba(220, 38, 38, 0.6);
        font-size: 12px;
        font-weight: 900;
        line-height: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        z-index: 3;
        pointer-events: none;
        animation: obpSoftPulse 1.35s infinite ease-in-out;
      }
      #${PET_UNREAD_BADGE_ID}[hidden] {
        display: none !important;
      }
      .obp-pet-fab-sub {
        position: absolute;
        top: -7px;
        right: -6px;
        font-size: 9.5px;
        font-weight: 900;
        line-height: 1;
        padding: 2px 5px;
        border-radius: 999px;
        background: #FEF08A;
        border: 1.5px solid #1E1B18;
        color: #713F12;
        white-space: nowrap;
        pointer-events: none;
      }
      .obp-pet-fab-sub[hidden] {
        display: none !important;
      }
      .obp-pet-fab-sub.crafting {
        background: #FEF08A;
        border-color: #1E1B18;
        color: #713F12;
        animation: obpSoftPulse 1.6s infinite ease-in-out;
      }
      .obp-pet-fab-sub.ready {
        background: #DCFCE7;
        border-color: #166534;
        color: #14532D;
      }

      /* Shared Fullscreen Showcase Backdrop */
      #${BACKPACK_OVERLAY_ID},
      #${PET_OVERLAY_ID} {
        position: fixed;
        inset: 0;
        z-index: 10650;
        background: radial-gradient(circle at 50% 24%, rgba(30, 27, 75, 0.68), rgba(10, 10, 18, 0.82));
        backdrop-filter: blur(6px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
      }
      #${BACKPACK_OVERLAY_ID}[hidden],
      #${PET_OVERLAY_ID}[hidden] {
        display: none !important;
      }

      /* Royal RPG Showcase Card */
      .obp-modal-shell {
        width: min(920px, 96vw);
        max-height: 88vh;
        display: flex;
        flex-direction: column;
        border-radius: 24px;
        border: 3px solid #1E1B18;
        background: linear-gradient(180deg, #1B1626 0%, #13111C 100%);
        box-shadow: inset 0 0 0 2px rgba(245, 158, 11, 0.62), 0 14px 0 #1E1B18, 0 28px 64px rgba(0, 0, 0, 0.65);
        color: #F8FAFC;
        overflow: hidden;
      }
      .obp-modal-shell.warm-fox {
        width: min(860px, 96vw);
        background: linear-gradient(180deg, #FFFDF7 0%, #FDF6E7 100%);
        box-shadow: inset 0 0 0 2px rgba(234, 88, 12, 0.35), 0 14px 0 #1E1B18, 0 28px 60px rgba(0, 0, 0, 0.48);
        color: #1E1B18;
      }
      .obp-modal-header {
        padding: 16px 20px 12px;
        background: linear-gradient(90deg, rgba(245, 158, 11, 0.18) 0%, rgba(139, 92, 246, 0.14) 60%, rgba(245, 158, 11, 0.12) 100%);
        border-bottom: 2px solid rgba(245, 158, 11, 0.42);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
        flex-shrink: 0;
      }
      .obp-modal-shell.warm-fox .obp-modal-header {
        background: linear-gradient(90deg, #FFEDD5 0%, #FEF3C7 60%, #FFEDD5 100%);
        border-bottom: 2.5px solid #1E1B18;
      }
      .obp-tabs-bar {
        display: flex;
        align-items: center;
        flex-shrink: 0;
        gap: 8px;
        padding: 10px 20px;
        background: rgba(15, 23, 42, 0.55);
        border-bottom: 1.5px solid rgba(245, 158, 11, 0.25);
        overflow-x: auto;
      }
      .obp-modal-shell.warm-fox .obp-tabs-bar {
        background: #F5EBD6;
        border-bottom: 2px solid #1E1B18;
      }
      .obp-tab-btn {
        appearance: none;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        flex-shrink: 0;
        min-height: 34px;
        line-height: 1.2;
        padding: 7px 14px;
        border-radius: 999px;
        border: 2px solid rgba(245, 158, 11, 0.42);
        background: rgba(30, 41, 59, 0.75);
        color: #E2E8F0;
        font-size: 13px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        transition: all 0.14s ease;
      }
      .obp-tab-btn.active {
        background: linear-gradient(135deg, #FEF08A 0%, #F59E0B 100%);
        color: #271300;
        border-color: #FFFBEB;
        box-shadow: 0 3px 12px rgba(245, 158, 11, 0.45);
      }
      .obp-modal-shell.warm-fox .obp-tab-btn {
        background: #FFFDF9;
        color: #44403C;
        border: 2px solid #1E1B18;
      }
      .obp-modal-shell.warm-fox .obp-tab-btn.active {
        background: linear-gradient(135deg, #FB923C 0%, #F59E0B 100%);
        color: #FFFFFF;
        box-shadow: 0 2px 0 #1E1B18;
      }

      .obp-modal-body {
        padding: 16px 20px 20px;
        overflow-y: auto;
        flex: 1;
      }

      /* Collectible Cards Grid */
      .obp-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(228px, 1fr));
        gap: 12px;
      }
      .obp-card {
        border-radius: 16px;
        padding: 12px;
        background: linear-gradient(160deg, rgba(30, 41, 59, 0.92) 0%, rgba(15, 23, 42, 0.96) 100%);
        border: 2px solid rgba(148, 163, 184, 0.35);
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 8px;
        position: relative;
        transition: transform 0.14s ease, border-color 0.14s ease;
      }
      .obp-card:hover {
        transform: translateY(-2px);
        border-color: #FBBF24;
      }
      .obp-card.ssr-foil {
        border-color: #F59E0B;
        box-shadow: 0 0 20px rgba(245, 158, 11, 0.25);
      }
      .obp-rarity-chip {
        display: inline-flex;
        align-items: center;
        padding: 1.5px 8px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 900;
      }

      /* Buttons inside Modals */
      .obp-act-btn {
        appearance: none;
        border-radius: 10px;
        border: 2px solid #1E1B18;
        padding: 6px 12px;
        font-size: 12.5px;
        font-weight: 900;
        cursor: pointer;
        background: linear-gradient(180deg, #FEF08A 0%, #F59E0B 100%);
        color: #1E1B18;
        box-shadow: 0 2px 0 #1E1B18;
        transition: transform 0.12s ease, filter 0.12s ease;
      }
      .obp-act-btn:hover { filter: brightness(1.06); transform: translateY(-1px); }
      .obp-act-btn:disabled { opacity: 0.55; cursor: not-allowed; transform: none; }
      .obp-act-btn.emerald { background: linear-gradient(180deg, #A7F3D0 0%, #10B981 100%); color: #052E16; }
      .obp-act-btn.violet  { background: linear-gradient(180deg, #DDD6FE 0%, #8B5CF6 100%); color: #FFFFFF; }
      .obp-act-btn.ghost   { background: rgba(255, 255, 255, 0.12); color: #F8FAFC; border-color: rgba(255,255,255,0.32); box-shadow: none; }
      .obp-modal-shell.warm-fox .obp-act-btn.ghost { background: #F5F5F4; color: #292524; border-color: #1E1B18; }

      .obp-pixel-frame {
        image-rendering: pixelated;
        image-rendering: crisp-edges;
      }

      .obp-royal-toast {
        position: fixed;
        top: 64px;
        left: 50%;
        transform: translateX(-50%) translateY(-12px);
        z-index: 12500;
        padding: 9px 18px;
        border-radius: 999px;
        background: #1E1B18;
        color: #FEF08A;
        border: 2px solid #F59E0B;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.42);
        font-size: 13px;
        font-weight: 800;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.18s ease, transform 0.18s ease;
      }
      .obp-royal-toast.show {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }

      @keyframes obpShimmerSweep {
        0% { background-position: 200% 0; }
        100% { background-position: -200% 0; }
      }
      @keyframes obpFabBounce {
        0%, 100% { transform: scale(1); }
        35% { transform: translateY(-6px) scale(1.1); }
        65% { transform: translateY(1px) scale(0.97); }
      }
      @keyframes obpSoftPulse {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.05); }
      }

      @media (max-width: 680px) {
        #${BACKPACK_FAB_ID} {
          right: 158px;
          bottom: 10px;
          height: 34px;
          padding: 0 11px 0 9px;
          font-size: 12px;
        }
        #${PET_FAB_ID} {
          top: 56px;
          right: 10px;
          height: 32px;
          padding: 0 9px 0 7px;
          font-size: 12px;
        }
        .obp-pet-fab-sub {
          max-width: 78px;
        }
      }
    `;
    document.head.appendChild(styleEl);
  }

  // ---------------------------------------------------------------------------
  // Mount & Sync Floating Buttons (`#oasis-backpack-fab` & `#oasis-pet-hub-fab`)
  // ---------------------------------------------------------------------------
  function ensureFloatingButtons() {
    if (typeof document === 'undefined' || !document.body) return;
    ensureStyles();

    let bpFab = document.getElementById(BACKPACK_FAB_ID);
    if (!bpFab) {
      bpFab = document.createElement('button');
      bpFab.type = 'button';
      bpFab.id = BACKPACK_FAB_ID;
      bpFab.setAttribute('data-action', 'open-backpack');
      bpFab.title = '打开【🎒 星光珍藏背包】（快捷键 [B]）：查看已抽到的 5★ 神装、灵宠、传说自制券与实物兑换码';
      bpFab.innerHTML = `
        ${renderSatchelSvg()}
        <span class="obp-bp-fab-label">${escHtml(tr('背包', 'Bag', 'バッグ'))}</span>
        <span id="${BACKPACK_BADGE_ID}" hidden>NEW</span>
      `;
      bpFab.addEventListener('click', ev => {
        ev.stopPropagation();
        toggleBackpack();
      });
      document.body.appendChild(bpFab);
    }

    let petFab = document.getElementById(PET_FAB_ID);
    if (!petFab) {
      petFab = document.createElement('button');
      petFab.type = 'button';
      petFab.id = PET_FAB_ID;
      petFab.setAttribute('data-action', 'open-pet-hub');
      petFab.title = '打开【🦊 宠物中心】：查看已抽到/锻造的宠物、上传 .zip 源码造宠与 1 小时 AI 角色定制';
      petFab.innerHTML = `
        <span id="${PET_UNREAD_BADGE_ID}" hidden title="有新获得的宠物待查看！">!</span>
        ${renderFoxHeadSvg(22)}
        <span class="obp-pet-fab-title">${escHtml(tr('宠物', 'Pets', 'ペット'))}</span>
        <span class="obp-pet-fab-sub" id="oasis-pet-hub-sub" hidden></span>
      `;
      petFab.addEventListener('click', ev => {
        ev.stopPropagation();
        togglePetHub();
      });
      document.body.appendChild(petFab);
    }

    let bpOverlay = document.getElementById(BACKPACK_OVERLAY_ID);
    if (!bpOverlay) {
      bpOverlay = document.createElement('section');
      bpOverlay.id = BACKPACK_OVERLAY_ID;
      bpOverlay.setAttribute('role', 'dialog');
      bpOverlay.setAttribute('aria-modal', 'true');
      bpOverlay.setAttribute('aria-label', '星光珍藏背包');
      bpOverlay.hidden = true;
      bpOverlay.addEventListener('click', onBackpackOverlayClick);
      document.body.appendChild(bpOverlay);
    }

    let petOverlay = document.getElementById(PET_OVERLAY_ID);
    if (!petOverlay) {
      petOverlay = document.createElement('section');
      petOverlay.id = PET_OVERLAY_ID;
      petOverlay.setAttribute('role', 'dialog');
      petOverlay.setAttribute('aria-modal', 'true');
      petOverlay.setAttribute('aria-label', '灵宠与 AI 角色定制中心');
      petOverlay.hidden = true;
      petOverlay.addEventListener('click', onPetHubOverlayClick);
      document.body.appendChild(petOverlay);
    }

    syncFloatingButtons();
  }

  function isPopupModalOpenById(id) {
    if (typeof document === 'undefined') return false;
    const el = document.getElementById(id);
    if (!el || el.hidden) return false;
    if (el.style && (el.style.display === 'none' || el.style.visibility === 'hidden')) return false;
    if (typeof el.getAttribute === 'function' && el.getAttribute('aria-hidden') === 'true') return false;
    return true;
  }

  function syncFloatingButtons() {
    if (typeof document === 'undefined') return;
    const bpFab = document.getElementById(BACKPACK_FAB_ID);
    const badgeEl = document.getElementById(BACKPACK_BADGE_ID);
    const petFab = document.getElementById(PET_FAB_ID);

    // Auto-hide BOTH FABs whenever ANY popup/modal/dialogue is open so they never overlap or block UI
    const anyPopupOpen = Boolean(
      (global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function' && global.OasisDialogue.isOpen()) ||
      isPopupModalOpenById('oasis-cameo-dialogue-modal') ||
      isPopupModalOpenById('oasis-gacha-cinema-overlay') ||
      isPopupModalOpenById('oasis-gacha-hall-overlay') ||
      isPopupModalOpenById('oasis-legendary-pet-forge-modal') ||
      isPopupModalOpenById('oasis-palace-store-modal') ||
      isPopupModalOpenById('oasis-vinyl-jukebox-modal') ||
      isPopupModalOpenById('oasis-sanctuary-mode-picker') ||
      state.backpackOpen ||
      state.petHubOpen
    );

    if (bpFab) {
      bpFab.classList.toggle('obp-hidden-cutscene', anyPopupOpen);
      const lbl = bpFab.querySelector('.obp-bp-fab-label');
      if (lbl) lbl.textContent = tr('背包', 'Bag', 'バッグ');
    }

    const orders = getStudioOrdersSafe();
    const readyOrd = orders.find(o => o && o.status === 'ready');
    const craftingOrd = orders.find(o => o && o.status === 'crafting');
    const pets = getAggregatedPets();
    const active = pets[0] || null;

    if (petFab) {
      petFab.classList.toggle('obp-hidden-cutscene', anyPopupOpen);
      const titleEl = petFab.querySelector('.obp-pet-fab-title');
      if (titleEl) titleEl.textContent = tr('宠物', 'Pets', 'ペット');
      const petUnreadBadge = document.getElementById(PET_UNREAD_BADGE_ID);
      if (petUnreadBadge) {
        petUnreadBadge.hidden = !hasUnseenPets();
      }
      const petStatusTxt = active
        ? `当前随行：${active.emoji || '🦊'} ${active.name} (${active.rarity || 'SR'} Lv.${active.level || 1})`
        : '当前暂未派驻随行灵宠';
      const ordStatusTxt = readyOrd
        ? ` · 🎉 1h定制【${readyOrd.targetName}】已出炉可领`
        : (craftingOrd ? ` · ⏳ 1h定制【${craftingOrd.targetName}】精雕中` : '');
      petFab.title = `🦊 宠物与 AI 角色定制中心（${petStatusTxt}${ordStatusTxt}）`;
    }

    if (badgeEl) {
      const unread = getUnreadCount();
      if (unread > 0) {
        badgeEl.hidden = false;
        badgeEl.textContent = unread === 1 ? 'NEW' : `+${unread}`;
      } else {
        badgeEl.hidden = true;
      }
    }

    const subEl = document.getElementById('oasis-pet-hub-sub');
    if (subEl) {
      subEl.classList.remove('crafting', 'ready');
      if (readyOrd) {
        subEl.hidden = false;
        subEl.classList.add('ready');
        subEl.textContent = '🎉';
      } else if (craftingOrd) {
        subEl.hidden = false;
        subEl.classList.add('crafting');
        subEl.textContent = '⏳';
      } else {
        subEl.hidden = true;
        subEl.textContent = '';
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Backpack Modal Rendering (`#oasis-backpack-overlay` — 4 Tabs)
  // ---------------------------------------------------------------------------
  function buildBackpackOutfitsTabHtml() {
    const { equippedId, unlockedSet, catalog } = getWardrobeSnapshot();
    const equippedCustom = global.OasisAiCharStudio && typeof global.OasisAiCharStudio.getEquippedPlayerAvatar === 'function'
      ? global.OasisAiCharStudio.getEquippedPlayerAvatar()
      : null;
    const orders = getStudioOrdersSafe().filter(o => o && (o.status === 'ready' || o.status === 'claimed'));

    // Top Current Appearance Spotlight
    let currentBannerHtml = '';
    if (equippedCustom) {
      const spUrl = (equippedCustom.spriteDataUrls && equippedCustom.spriteDataUrls[state.pixelAnimFrame % equippedCustom.spriteDataUrls.length])
        || renderPixelSvgUrlFromSpec(equippedCustom.palette, equippedCustom.pixelFrames && equippedCustom.pixelFrames[0]);
      currentBannerHtml = `
        <div style="margin-bottom:14px;padding:12px 15px;border-radius:16px;background:linear-gradient(135deg, rgba(16,185,129,0.22), rgba(6,78,59,0.55));border:2px solid #34D399;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
          <div style="display:flex;align-items:center;gap:12px">
            ${spUrl ? `<img src="${escHtml(spUrl)}" class="obp-pixel-frame" data-obp-anim-urls="${escHtml(JSON.stringify(equippedCustom.spriteDataUrls || [spUrl]))}" style="width:54px;height:54px;border-radius:12px;border:2px solid #FEF08A;background:#0F172A" alt="${escHtml(equippedCustom.name)}"/>` : `<span style="font-size:32px">${escHtml(equippedCustom.emoji || '✨')}</span>`}
            <div>
              <div style="font-size:13.5px;font-weight:900;color:#FEF08A">👑 当前全图出战外观：【${escHtml(equippedCustom.name)}】（AI 专属像素真身）</div>
              <div style="font-size:11.5px;color:#D1FAE5;margin-top:2px">漫步绿洲全地图实时展示专属光环与双帧像素动画！</div>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="obp-act-btn ghost" data-bp-action="clear-custom-avatar">🔄 恢复默认小动物穿搭</button>
            <button type="button" class="obp-act-btn violet" data-bp-action="open-full-wardrobe">👗 完整衣橱 (${unlockedSet.size}/108)</button>
          </div>
        </div>
      `;
    } else {
      const curSsrHit = LEGENDARY_SSR_OUTFIT_CATALOG.find(x => x.id === equippedId);
      const curMeta = curSsrHit
        ? { id: curSsrHit.id, name: `${curSsrHit.icon} ${tr(curSsrHit.nameZh, curSsrHit.nameEn, curSsrHit.nameJa)}` }
        : (catalog.find(x => x && x.id === equippedId) || { id: equippedId, name: equippedId });
      currentBannerHtml = `
        <div style="margin-bottom:14px;padding:12px 15px;border-radius:16px;background:linear-gradient(135deg, rgba(245,158,11,0.2), rgba(30,27,75,0.65));border:2px solid rgba(245,158,11,0.55);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
          <div>
            <div style="font-size:13.5px;font-weight:900;color:#FEF08A">👗 当前穿戴时装：【${escHtml(curMeta.name || curMeta.title || equippedId)}】 · 已拥有 ${unlockedSet.size} 套</div>
            <div style="font-size:11.5px;color:#E2E8F0;margin-top:2px">背包仅清爽展示你已真正拥有的穿搭与礼服，抽中或兑换后将自动收入此处！</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="obp-act-btn" data-bp-action="open-gacha">🎰 星光心愿馆</button>
            <button type="button" class="obp-act-btn violet" data-bp-action="open-full-wardrobe">👗 打开完整衣橱</button>
          </div>
        </div>
      `;
    }

    // Strict Owned-Only 5★ Legendary SSR Showcase (ZERO locked cards!)
    const ownedSsrOutfits = LEGENDARY_SSR_OUTFIT_CATALOG.filter(it => unlockedSet.has(it.id));
    const ssrSectionBodyHtml = ownedSsrOutfits.length > 0
      ? `<div class="obp-grid">${ownedSsrOutfits.map(it => {
          const isEquipped = !equippedCustom && equippedId === it.id;
          const nameTxt = tr(it.nameZh, it.nameEn, it.nameJa);
          const artUrl = it.artSrc || OUTFIT_ART_MAP[it.id] || '';
          return `
            <div class="obp-card ssr-foil" style="background:${it.bgGrad};border-color:${it.accent}">
              <div>
                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
                  <span class="obp-rarity-chip" style="background:${RARITY_THEME.SSR.bg};color:${RARITY_THEME.SSR.fg}">5★ SSR 限定礼服</span>
                  <span style="font-size:11px;font-weight:900;color:#86EFAC">✓ 已拥有</span>
                </div>
                <div style="display:flex;align-items:center;gap:10px;margin-top:10px">
                  ${artUrl
                    ? `<img src="${escHtml(artUrl)}" style="width:52px;height:52px;border-radius:14px;object-fit:cover;border:1.5px solid ${it.accent};background:rgba(15,23,42,0.85);box-shadow:0 0 14px ${it.accent}55;flex-shrink:0" alt="${escHtml(nameTxt)}"/>`
                    : `<div style="width:52px;height:52px;border-radius:14px;background:rgba(255,255,255,0.1);border:1.5px solid ${it.accent};display:flex;align-items:center;justify-content:center;font-size:26px;box-shadow:0 0 14px ${it.accent}55;flex-shrink:0">${it.icon}</div>`
                  }
                  <div style="min-width:0;flex:1">
                    <div style="font-size:13.5px;font-weight:900;color:#FFFBEB">${escHtml(it.icon)} ${escHtml(nameTxt)}</div>
                    <div style="font-size:11px;color:#FDE68A;margin-top:2px">✨ ${escHtml(it.fxTag)}</div>
                  </div>
                </div>
              </div>
              <div style="display:flex;gap:6px;margin-top:6px">
                <button type="button" class="obp-act-btn ${isEquipped ? 'emerald' : ''}" style="flex:1" data-bp-equip-outfit="${escHtml(it.id)}">${isEquipped ? '👑 正在穿戴中' : '✨ 立即穿戴'}</button>
              </div>
            </div>
          `;
        }).join('')}</div>`
      : `
        <div style="padding:11px 14px;border-radius:12px;background:rgba(30,41,59,0.62);border:1.5px dashed rgba(245,158,11,0.48);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:12.5px;color:#FDE68A">
          <span>✨ 暂未获得 5★ 限定礼服，可前往【星光心愿馆】抽取或【皇室圣殿】兑换</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="obp-act-btn" style="padding:4px 10px;font-size:11.5px" data-bp-action="open-gacha">🎰 星光心愿馆</button>
            <button type="button" class="obp-act-btn violet" style="padding:4px 10px;font-size:11.5px" data-bp-action="open-palace-outfits">👑 皇室圣殿</button>
          </div>
        </div>
      `;

    // Claimed / Ready 1-Hour AI Custom Characters (Owned Only)
    const customCharCardsHtml = orders.map(ord => {
      const urls = (Array.isArray(ord.spriteDataUrls) && ord.spriteDataUrls.length)
        ? ord.spriteDataUrls
        : [renderPixelSvgUrlFromSpec(ord.palette, ord.pixelFrames && ord.pixelFrames[0])].filter(Boolean);
      const isActiveChar = equippedCustom && (equippedCustom.id === ord.id || equippedCustom.name === ord.targetName);
      return `
        <div class="obp-card ssr-foil">
          <div style="display:flex;align-items:center;gap:10px">
            ${urls[0] ? `<img src="${escHtml(urls[0])}" class="obp-pixel-frame" data-obp-anim-urls="${escHtml(JSON.stringify(urls))}" style="width:48px;height:48px;border-radius:12px;border:2px solid #F59E0B;background:#0F172A" alt="${escHtml(ord.targetName)}"/>` : `<div style="font-size:26px">${escHtml(ord.emoji || '✨')}</div>`}
            <div style="min-width:0;flex:1">
              <span class="obp-rarity-chip" style="background:${RARITY_THEME.SSR.bg};color:${RARITY_THEME.SSR.fg}">SSR 专属定制人物</span>
              <div style="font-size:13.5px;font-weight:900;color:#FEF08A;margin-top:3px">${escHtml(ord.targetName)}</div>
              <div style="font-size:11px;color:#CBD5E1">${escHtml(ord.title || 'gpt-6.2-sol 精雕角色')}</div>
            </div>
          </div>
          <button type="button" class="obp-act-btn ${isActiveChar ? 'emerald' : ''}" data-bp-equip-char="${escHtml(ord.id)}">${isActiveChar ? '👑 当前正变身该角色' : '✨ 立即变身穿戴'}</button>
        </div>
      `;
    }).join('');

    const customCharSectionHtml = customCharCardsHtml
      ? `
        <div style="display:flex;align-items:center;justify-content:space-between;margin:16px 0 8px;gap:8px;flex-wrap:wrap">
          <span style="font-size:13px;font-weight:900;color:#C4B5FD">🎨 已拥有的 AI 定制人物形象（${orders.length} 位）</span>
          <button type="button" class="obp-act-btn violet" style="padding:4px 10px;font-size:11.5px" data-bp-action="open-studio">➕ 定制新人物</button>
        </div>
        <div class="obp-grid">${customCharCardsHtml}</div>
      `
      : '';

    // Strictly Owned 4★ SR & Everyday Starter Outfits (filtered strictly by unlockedSet.has, prioritizing newly gacha-pulled outfits!)
    let gachaAliases = {};
    try {
      const rawA = safeLsGet('oasis_gacha_outfit_aliases_v1');
      if (rawA) gachaAliases = JSON.parse(rawA) || {};
    } catch (_) {}
    const legendaryIds = new Set(LEGENDARY_SSR_OUTFIT_CATALOG.map(x => x.id));
    const ownedCatalogItems = catalog.length > 0
      ? catalog.filter(it => it && unlockedSet.has(it.id) && !legendaryIds.has(it.id))
      : Array.from(unlockedSet).filter(id => !legendaryIds.has(id)).map(id => ({ id, name: `日常穿搭 ${id.replace('outfit_', '#')}` }));
    const sortedOwnedOutfits = ownedCatalogItems.slice().sort((a, b) => {
      const ta = Number(gachaAliases[a.id]?.tsMs || 0);
      const tb = Number(gachaAliases[b.id]?.tsMs || 0);
      if (ta !== tb) return tb - ta;
      const na = parseInt(String(a.id).replace(/\D+/g, ''), 10) || 1;
      const nb = parseInt(String(b.id).replace(/\D+/g, ''), 10) || 1;
      return nb - na;
    });

    const otherCardsHtml = sortedOwnedOutfits.map(meta => {
      const oid = meta.id;
      const gAlias = gachaAliases[oid] || null;
      const num = parseInt(String(oid).replace(/\D+/g, ''), 10) || 1;
      const isSsr = num >= 91;
      const isSr = !isSsr && (num >= 69 || (gAlias && gAlias.rarity === 'SR'));
      const rTheme = isSsr ? RARITY_THEME.SSR : (isSr ? RARITY_THEME.SR : RARITY_THEME.R);
      const isEq = !equippedCustom && equippedId === oid;
      const artSrc = (gAlias && gAlias.artSrc) || meta.artSrc || OUTFIT_ART_MAP[oid] || '';
      const primaryTitle = (gAlias && gAlias.gachaName) ? gAlias.gachaName : (meta.name || meta.title || oid);
      const subTitle = (gAlias && gAlias.gachaName && meta.name && !gAlias.gachaName.includes(meta.name))
        ? `衣橱款：${meta.name} · ${meta.seriesName || '抽卡已解锁'}`
        : (meta.seriesName || meta.theme || meta.series || '绿洲随身衣橱穿搭');
      return `
        <div class="obp-card ${isSsr ? 'ssr-foil' : ''}">
          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
              <span class="obp-rarity-chip" style="background:${rTheme.bg};color:${rTheme.fg}">${gAlias ? '🎰 抽卡获得穿搭' : (num <= 4 ? '日常初始穿搭' : rTheme.label)}</span>
              <span style="font-size:11px;color:#86EFAC;font-weight:800">✓ 已拥有 · ${escHtml(oid.replace('outfit_', '#'))}</span>
            </div>
            <div style="display:flex;align-items:center;gap:10px;margin-top:8px">
              ${artSrc
                ? `<img src="${escHtml(artSrc)}" style="width:46px;height:46px;border-radius:12px;object-fit:cover;border:1.5px solid ${rTheme.border};background:#0F172A;flex-shrink:0" alt="${escHtml(primaryTitle)}"/>`
                : `<div style="width:42px;height:42px;border-radius:10px;background:rgba(15,23,42,0.75);border:1.5px solid rgba(148,163,184,0.35);display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0">${escHtml(meta.icon || '👗')}</div>`
              }
              <div style="min-width:0;flex:1">
                <div style="font-size:13px;font-weight:800;color:#F8FAFC">${escHtml(primaryTitle)}</div>
                <div style="font-size:11px;color:#94A3B8;margin-top:2px">${escHtml(subTitle)}</div>
              </div>
            </div>
          </div>
          <button type="button" class="obp-act-btn ${isEq ? 'emerald' : 'ghost'}" data-bp-equip-outfit="${escHtml(oid)}">${isEq ? '✓ 已穿戴' : '👕 立即穿上'}</button>
        </div>
      `;
    }).join('');

    return `
      ${currentBannerHtml}
      <div style="font-size:13px;font-weight:900;color:#FDE047;margin:4px 0 8px">👑 已拥有的 5★ 限定礼服（${ownedSsrOutfits.length} 套）</div>
      ${ssrSectionBodyHtml}
      ${customCharSectionHtml}
      <div style="display:flex;align-items:center;justify-content:space-between;margin:16px 0 8px;gap:8px;flex-wrap:wrap">
        <span style="font-size:13px;font-weight:900;color:#93C5FD">👗 已拥有的高定与日常穿搭（共 ${sortedOwnedOutfits.length} 套）</span>
        ${!customCharSectionHtml ? `<button type="button" class="obp-act-btn violet" style="padding:4px 10px;font-size:11.5px" data-bp-action="open-studio">🎨 1h AI 定制人物外观</button>` : ''}
      </div>
      <div class="obp-grid">${otherCardsHtml}</div>
    `;
  }

  function buildBackpackPetsTabHtml() {
    const pets = getAggregatedPets();
    const cardsHtml = pets.map(p => {
      const rTheme = RARITY_THEME[p.rarity] || RARITY_THEME.A;
      const urls = p.spriteUrls || [];
      const cp = p.combatStats?.combatPower || 260;
      const raidPct = p.combatStats?.raidSuccessBonusPct || p.raidBonusPct || 12;
      const skillTxt = p.skillName || (Array.isArray(p.skills) && p.skills[0] && p.skills[0].name) || '⚡ 星枢护园斩';
      let avatarHtml = '';
      if (p.artSrc) {
        avatarHtml = `<img src="${escHtml(p.artSrc)}" style="width:50px;height:50px;border-radius:12px;object-fit:cover;border:2px solid ${rTheme.border};background:#0F172A;flex-shrink:0" alt="${escHtml(p.name)}"/>`;
      } else if (urls[0]) {
        avatarHtml = `<img src="${escHtml(urls[0])}" class="obp-pixel-frame" data-obp-anim-urls="${escHtml(JSON.stringify(urls))}" style="width:50px;height:50px;border-radius:12px;border:2px solid ${rTheme.border};background:#0F172A;flex-shrink:0" alt="${escHtml(p.name)}"/>`;
      } else {
        avatarHtml = `<div style="width:50px;height:50px;border-radius:12px;border:2px solid ${rTheme.border};background:rgba(15,23,42,0.85);display:flex;align-items:center;justify-content:center;font-size:26px;flex-shrink:0">${escHtml(p.emoji || '🐾')}</div>`;
      }
      return `
        <div class="obp-card ${p.rarity === 'SSR' ? 'ssr-foil' : ''}" style="box-shadow:${rTheme.cardGlow}">
          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap">
              <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
                <span class="obp-rarity-chip" style="background:${rTheme.bg};color:${rTheme.fg}">${escHtml(p.rarity)} · Lv.${p.level || 1}</span>
                ${renderPetCategoryBadgeHtml(p.petCategory, true)}
              </div>
              <span style="font-size:11.5px;font-weight:900;color:#FDE047">⚔️ CP ${cp}</span>
            </div>
            <div style="display:flex;align-items:center;gap:10px;margin-top:9px">
              ${avatarHtml}
              <div style="min-width:0;flex:1">
                <div style="font-size:13.5px;font-weight:900;color:#FFFBEB;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escHtml(p.emoji ? `${p.emoji} ` : '')}${escHtml(p.name)}</div>
                <div style="font-size:11px;color:#FDE68A;margin-top:2px">绝技：${escHtml(skillTxt)}</div>
                <div style="font-size:10.5px;color:#94A3B8;margin-top:2px">采风加成 +${raidPct}% · 敏${p.combatStats?.speedStat || 80}/守${p.combatStats?.guardStat || 80}</div>
              </div>
            </div>
          </div>
          <button type="button" class="obp-act-btn ${p.isActiveCompanion ? 'emerald' : ''}" data-bp-deploy-pet="${escHtml(p.id)}">
            ${p.isActiveCompanion ? '🐾 正在随行出战中' : '⚡ 设为随行出战'}
          </button>
        </div>
      `;
    }).join('');

    const emptyPetsHtml = `
      <div style="padding:20px 18px;border-radius:16px;background:rgba(30,41,59,0.62);border:1.5px dashed rgba(251,146,60,0.48);text-align:center;color:#E2E8F0">
        <div style="font-size:28px;margin-bottom:6px">🐾</div>
        <div style="font-size:13.5px;font-weight:900;color:#FED7AA">暂未领养或抽取灵宠伙伴</div>
        <div style="font-size:12px;color:#CBD5E1;margin-top:4px">可前往【星光心愿馆】抽取限定灵宠，或上传 .zip 源码包 / 输入角色名锻造专属像素神宠！</div>
        <div style="display:flex;justify-content:center;gap:8px;margin-top:12px;flex-wrap:wrap">
          <button type="button" class="obp-act-btn" data-bp-action="open-gacha">🎰 前往星光心愿馆抽取</button>
          <button type="button" class="obp-act-btn violet" data-bp-action="open-pet-forge">🤖 源码 / AI 锻造灵宠</button>
        </div>
      </div>
    `;

    return `
      <div style="margin-bottom:14px;padding:12px 15px;border-radius:16px;background:linear-gradient(135deg, rgba(249,115,22,0.22), rgba(30,41,59,0.82));border:2px solid rgba(251,146,60,0.6);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <div>
          <div style="font-size:13.5px;font-weight:900;color:#FED7AA">🦊 已拥有灵宠伙伴：${pets.length} 只（支持上传 .zip 源码包融合锻造专属像素神宠！）</div>
          <div style="font-size:11.5px;color:#E2E8F0;margin-top:2px">出战灵宠会实时跟随漫步、自动守护部门 Skill 果圃，并在隔壁基地切磋中施放专属绝技！</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="obp-act-btn" data-bp-action="open-pet-forge">🤖 源码/.zip 锻造新神宠</button>
          <button type="button" class="obp-act-btn violet" data-bp-action="go-neighbor-raid">⚔️ 去隔壁基地切磋</button>
        </div>
      </div>
      ${pets.length > 0 ? `<div class="obp-grid">${cardsHtml}</div>` : emptyPetsHtml}
    `;
  }

  function buildBackpackVouchersTabHtml() {
    const DS = global.DioramaState;
    const ticketCnt = (DS && typeof DS.getLegendaryPetTickets === 'function')
      ? DS.getLegendaryPetTickets()
      : Math.max(0, Number(DS?.state?.legendaryPetTickets) || 0);
    const potions = Math.max(0, Number(DS?.state?.potions) || 0);
    const ftokens = Math.max(0, Number(DS?.state?.friendTokens) || 0);
    const vouchers = getAggregatedVouchers();

    const voucherRowsHtml = vouchers.length
      ? vouchers.map(v => `
          <div style="padding:11px 14px;border-radius:14px;background:linear-gradient(90deg, rgba(30,41,59,0.95), rgba(15,23,42,0.95));border:2px dashed #F59E0B;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
            <div style="min-width:0;flex:1">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <span style="font-size:18px">${escHtml(v.icon)}</span>
                <b style="font-size:13.5px;color:#FEF08A">${escHtml(v.name)}</b>
                <span style="font-size:10.5px;padding:1px 7px;border-radius:999px;background:rgba(245,158,11,0.2);color:#FDE68A;font-weight:800">${escHtml(v.source)}</span>
              </div>
              <div style="margin-top:4px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:13px;font-weight:900;color:#6EE7B7;letter-spacing:0.6px">兑换码：${escHtml(v.code)}</div>
              <div style="font-size:11px;color:#94A3B8;margin-top:2px">${escHtml(v.desc)} · ${escHtml(v.ts)}</div>
            </div>
            <button type="button" class="obp-act-btn emerald" data-bp-copy-code="${escHtml(v.code)}">📋 复制兑换码</button>
          </div>
        `).join('')
      : `<div style="padding:18px;border-radius:14px;background:rgba(30,41,59,0.55);border:1.5px dashed rgba(148,163,184,0.4);text-align:center;color:#CBD5E1;font-size:12.5px">暂未兑换实物礼券～前往【👑 皇室星辉兑奖圣殿】或【🎰 星光抽卡】即可免费赢取星巴克咖啡券、保温杯、客制化键盘等好礼！</div>`;

    return `
      <!-- Golden Legendary Pet DIY Ticket Highlight Card -->
      <div style="margin-bottom:14px;padding:15px 18px;border-radius:18px;background:linear-gradient(135deg, #451A03 0%, #78350F 50%, #3B1506 100%);border:2.5px solid #FDE047;box-shadow:0 0 24px rgba(245,158,11,0.32);display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap">
        <div style="display:flex;align-items:center;gap:12px">
          <div style="width:54px;height:54px;border-radius:14px;background:rgba(254,240,138,0.18);border:2px solid #FDE047;display:flex;align-items:center;justify-content:center;font-size:28px">📜</div>
          <div>
            <div style="font-size:15px;font-weight:900;color:#FEF08A">📜 传说级 SR/SSR 宠物自制券 × <span style="font-size:19px;color:#FFFFFF">${ticketCnt}</span> 张</div>
            <div style="font-size:12px;color:#FDE68A;margin-top:3px">100% 必出 SR 或 SSR 像素神宠！支持上传 .zip 压缩包源码或输入任意喜爱角色名字！</div>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="obp-act-btn" data-bp-action="use-legendary-ticket">🔮 立即上传源码/召唤神宠</button>
          <button type="button" class="obp-act-btn violet" data-bp-action="open-palace-tickets">👑 去圣殿兑换自制券</button>
        </div>
      </div>

      <!-- Pocket Potions & Utility Strip -->
      <div style="margin-bottom:16px;padding:11px 14px;border-radius:14px;background:rgba(30,41,59,0.78);border:1.5px solid rgba(148,163,184,0.35);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
          <span style="font-size:12.5px;font-weight:800;color:#E2E8F0">🧪 摸鱼替身药水：<b style="color:#FDE047">${potions}</b> 瓶</span>
          <span style="font-size:12.5px;font-weight:800;color:#E2E8F0">🤝 好友纪念信物：<b style="color:#93C5FD">${ftokens}</b> 枚</span>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="obp-act-btn violet" data-bp-action="use-decoy-potion">🧪 释放替身药水 [P]</button>
          <button type="button" class="obp-act-btn ghost" data-bp-action="toggle-focus">🍅 番茄专注钟</button>
        </div>
      </div>

      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;gap:8px;flex-wrap:wrap">
        <span style="font-size:13.5px;font-weight:900;color:#FEF08A">🎁 我的实物礼券匿名兑换码（共 ${vouchers.length} 张 · 线下凭码即领）</span>
        <button type="button" class="obp-act-btn ghost" style="padding:4px 10px;font-size:11.5px" data-bp-action="open-palace-physical">🎁 去皇室兑奖圣殿换好礼</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:9px">${voucherRowsHtml}</div>
    `;
  }

  function buildBackpackMaterialsTabHtml() {
    const DS = global.DioramaState;
    const st = (DS && DS.state) || {};
    const mats = st.mats || st.materials || {};
    const matDefs = [
      { key: 'wood', icon: '🪵', name: '结实木头', count: Number(mats.wood) || 0, desc: '基地扩建与鲁班合成基础建材' },
      { key: 'leaf', icon: '🍃', name: '新鲜绿叶', count: Number(mats.leaf) || 0, desc: '世界树共鸣与灵宠温养绿叶' },
      { key: 'dew', icon: '💧', name: '清晨露水', count: Number(mats.dew) || 0, desc: '浇灌灵果与炼金调和甘露' },
      { key: 'amber', icon: '💎', name: '紫水晶', count: Number(mats.amber) || 0, desc: '高阶工坊进阶与神宠淬炼晶石' },
      { key: 'blueprint', icon: '📜', name: '鲁班图纸', count: Number(mats.blueprint) || 0, desc: '升满 3 级传奇建筑核心蓝图' },
    ];

    const matPillsHtml = matDefs.map(m => `
      <div style="padding:10px 12px;border-radius:14px;background:rgba(30,41,59,0.88);border:1.5px solid rgba(245,158,11,0.35);display:flex;align-items:center;gap:10px">
        <span style="font-size:24px">${m.icon}</span>
        <div style="min-width:0;flex:1">
          <div style="font-size:12.5px;font-weight:900;color:#FEF08A">${escHtml(m.name)} × <span style="font-size:15px;color:#FFFFFF">${m.count}</span></div>
          <div style="font-size:10.5px;color:#94A3B8">${escHtml(m.desc)}</div>
        </div>
      </div>
    `).join('');

    // Owned consumables, tickets, boosts, stacked mall purchases & vouchers
    const potionsCount = Math.max(0, Math.floor(Number(st.potions) || 0));
    const ticketCount = (DS && typeof DS.getLegendaryPetTickets === 'function')
      ? Math.max(0, Math.floor(Number(DS.getLegendaryPetTickets()) || 0))
      : Math.max(0, Math.floor(Number(st.legendaryPetTickets) || 0));
    const friendTokenCount = Math.max(0, Math.floor(Number(st.friendTokens) || 0));
    const deerBoostCount = Math.max(
      0,
      Math.floor(Number(st.deerBoosts ?? st.speedGears ?? st.boostStock ?? 0) || 0)
    );
    const boostUsedCount = Math.max(
      0,
      Math.floor(Number(st.boostUsedTotal ?? st.dailyBoostCount ?? 0) || 0)
    );
    const vouchers = getAggregatedVouchers();
    const voucherQtyByName = new Map();
    const voucherQtyByGoodId = new Map();
    vouchers.forEach(v => {
      const vName = String(v.name || '实物好礼兑换券').trim();
      const vGid = String(v.goodId || v.id || '').trim();
      if (vName) {
        const prev = voucherQtyByName.get(vName) || { icon: v.icon || '🎁', name: vName, qty: 0 };
        prev.qty += 1;
        voucherQtyByName.set(vName, prev);
      }
      if (vGid) {
        voucherQtyByGoodId.set(vGid, (voucherQtyByGoodId.get(vGid) || 0) + 1);
      }
    });

    const ownedCards = [
      {
        key: 'g_potion',
        icon: '🧪',
        name: '摸鱼替身药水',
        qty: potionsCount,
        qtyText: `×${potionsCount}`,
        desc: '按 [P] 释放假人替身，真身隐身溜去串门淘宝',
        accent: '#A78BFA',
        actionHtml: potionsCount > 0
          ? `<button type="button" class="obp-act-btn violet" style="padding:3px 9px;font-size:11px" data-bp-action="use-decoy-potion">🧪 使用 [P]</button>`
          : '',
      },
      {
        key: 'legendary_pet_ticket',
        icon: '📜',
        name: '传说宠物自制券',
        qty: ticketCount,
        qtyText: `×${ticketCount}`,
        desc: '100% 保底 SR/SSR 源码锻造神宠',
        accent: '#F59E0B',
        actionHtml: ticketCount > 0
          ? `<button type="button" class="obp-act-btn" style="padding:3px 9px;font-size:11px" data-bp-action="use-legendary-ticket">🔮 去锻造</button>`
          : '',
      },
      {
        key: 'g_boost',
        icon: deerBoostCount > 0 ? '🦌' : '⚡',
        name: deerBoostCount > 0 ? '小鹿加速发条' : '小院加速发条',
        qty: deerBoostCount > 0 ? deerBoostCount : boostUsedCount,
        qtyText: deerBoostCount > 0 ? `×${deerBoostCount}` : `已用 ×${boostUsedCount}`,
        desc: deerBoostCount > 0 ? '可用库存，拧动即刻收获额外星光' : '即买即生效加速道具（今日上限 2 次）',
        accent: '#38BDF8',
        actionHtml: '',
      },
      {
        key: 'friend_token',
        icon: '🤝',
        name: '好友纪念信物',
        qty: friendTokenCount,
        qtyText: `×${friendTokenCount}`,
        desc: '与绿洲好友互赠增进默契',
        accent: '#34D399',
        actionHtml: '',
      },
    ];

    // Also include any stacked consumables/mall goods from st.inventory or st.mallOrders / st.mallPurchases
    const extraOwnedMap = new Map();
    const pushExtraOwned = (key, icon, name, qty, desc) => {
      const cleanName = String(name || '').trim();
      const n = Math.max(0, Math.floor(Number(qty) || 0));
      if (!cleanName || n <= 0) return;
      if (/摸鱼替身药水|传说.*自制券|好友.*信物|加速发条/.test(cleanName)) return;
      const k = String(key || cleanName);
      const prev = extraOwnedMap.get(k);
      if (prev) prev.qty += n;
      else extraOwnedMap.set(k, { key: k, icon: icon || '🎁', name: cleanName, qty: n, desc: desc || '已入背包道具/礼券' });
    };
    if (st.inventory && typeof st.inventory === 'object') {
      if (Array.isArray(st.inventory)) {
        st.inventory.forEach(it => {
          if (it && typeof it === 'object') pushExtraOwned(it.id || it.goodId || it.name, it.icon, it.name || it.title, it.qty ?? it.count ?? 1, it.desc);
        });
      } else {
        Object.keys(st.inventory).forEach(k => {
          const val = st.inventory[k];
          if (typeof val === 'number') pushExtraOwned(k, '📦', k, val, '随身背包库存');
          else if (val && typeof val === 'object') pushExtraOwned(val.id || k, val.icon, val.name || k, val.qty ?? val.count ?? 1, val.desc);
        });
      }
    }
    const mallList = Array.isArray(st.mallOrders) ? st.mallOrders : (Array.isArray(st.mallPurchases) ? st.mallPurchases : []);
    mallList.forEach(ord => {
      if (ord && typeof ord === 'object') {
        pushExtraOwned(ord.goodId || ord.id || ord.name, ord.icon, ord.name || ord.title, ord.qty ?? ord.count ?? 1, '皇室圣殿已购臻品');
      }
    });
    voucherQtyByName.forEach(v => {
      pushExtraOwned(`voucher:${v.name}`, v.icon, v.name, v.qty, '实物兑换券 · 可在「实物兑换码」页复制领奖');
    });
    extraOwnedMap.forEach(extra => {
      ownedCards.push({
        key: extra.key,
        icon: extra.icon,
        name: extra.name,
        qty: extra.qty,
        qtyText: `×${extra.qty}`,
        desc: extra.desc,
        accent: '#FBBF24',
        actionHtml: '',
      });
    });

    const ownedItemsHtml = ownedCards.map(item => `
      <div data-bp-owned-item="${escHtml(item.key)}" style="padding:10px 12px;border-radius:14px;background:rgba(15,23,42,0.92);border:1.5px solid ${item.qty > 0 ? item.accent : 'rgba(148,163,184,0.28)'};display:flex;align-items:center;justify-content:space-between;gap:10px">
        <div style="display:flex;align-items:center;gap:9px;min-width:0;flex:1">
          <span style="font-size:22px;line-height:1;flex-shrink:0">${escHtml(item.icon)}</span>
          <div style="min-width:0;flex:1">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span style="font-size:12.5px;font-weight:900;color:#F8FAFC">${escHtml(item.name)}</span>
              <span style="display:inline-flex;align-items:center;padding:1.5px 8px;border-radius:999px;background:${item.qty > 0 ? '#FEF3C7' : 'rgba(148,163,184,0.2)'};color:${item.qty > 0 ? '#78350F' : '#CBD5E1'};border:1.5px solid ${item.qty > 0 ? '#D97706' : 'rgba(148,163,184,0.35)'};font-size:11.5px;font-weight:900">${escHtml(item.qtyText)}</span>
            </div>
            <div style="font-size:10.5px;color:#94A3B8;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escHtml(item.desc)}</div>
          </div>
        </div>
        ${item.actionHtml ? `<div style="flex-shrink:0">${item.actionHtml}</div>` : ''}
      </div>
    `).join('');

    const resolveLiveOwnedBadgeForDrop = (d) => {
      const idStr = String(d.goodId || d.id || '').toLowerCase();
      const nameStr = String(d.name || '');
      const kindStr = String(d.kind || '').toLowerCase();
      if (idStr === 'g_potion' || /potion/.test(idStr) || /摸鱼替身药水/.test(nameStr)) {
        return potionsCount > 0 ? `当前持有 ×${potionsCount}` : '';
      }
      if (kindStr === 'legendary_pet_ticket' || kindStr === 'ticket' || /自制券/.test(nameStr)) {
        return ticketCount > 0 ? `当前持有 ×${ticketCount}` : '';
      }
      if (idStr === 'g_boost' || /boost|speed_gear|deer/.test(idStr) || /加速发条/.test(nameStr)) {
        if (deerBoostCount > 0) return `当前持有 ×${deerBoostCount}`;
        return boostUsedCount > 0 ? `已使用 ×${boostUsedCount}` : '';
      }
      if (idStr === 'friend_token' || /信物/.test(nameStr)) {
        return friendTokenCount > 0 ? `当前持有 ×${friendTokenCount}` : '';
      }
      if (kindStr === 'voucher' || d.code) {
        const byGid = d.goodId ? (voucherQtyByGoodId.get(String(d.goodId)) || 0) : 0;
        const byName = voucherQtyByName.get(nameStr)?.qty || 0;
        const vQty = Math.max(byGid, byName);
        return vQty > 0 ? `当前持有 ×${vQty}` : '';
      }
      if (Number.isFinite(Number(d.ownedQty)) && Number(d.ownedQty) > 0) {
        return `当前持有 ×${Math.floor(Number(d.ownedQty))}`;
      }
      return '';
    };

    const drops = loadRecentDrops();
    const dropRowsHtml = drops.length
      ? drops.slice(0, MAX_RECENT_DROPS).map(d => {
          const rTheme = RARITY_THEME[d.rarity] || RARITY_THEME.SR;
          const matsInfo = d.matsSummary || formatMatsSummary(d.mats);
          const itemQty = Math.max(1, Math.floor(Number(d.count ?? d.qty) || 1));
          const ownedLabel = resolveLiveOwnedBadgeForDrop(d);
          const normSource = normalizeDropSourceLabel(d.source);
          const showQtyPill = itemQty > 1 || d.kind === 'prop' || d.kind === 'ticket' || d.kind === 'legendary_pet_ticket' || d.kind === 'voucher' || normSource.includes('圣殿');
          const thumbHtml = d.artSrc
            ? `<img src="${escHtml(d.artSrc)}" style="width:32px;height:32px;border-radius:8px;object-fit:cover;border:1.5px solid ${rTheme.border};background:#0F172A;flex-shrink:0" alt="${escHtml(d.name)}"/>`
            : `<span style="font-size:19px;flex-shrink:0">${escHtml(d.icon || '✨')}</span>`;
          return `
            <div style="padding:8px 12px;border-radius:12px;background:rgba(15,23,42,0.82);border:1.5px solid rgba(148,163,184,0.28);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
              <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;flex-wrap:wrap">
                ${thumbHtml}
                <span class="obp-rarity-chip" style="background:${rTheme.bg};color:${rTheme.fg}">${escHtml(d.rarity)}</span>
                <b style="font-size:12.5px;color:#F8FAFC;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escHtml(d.name)}</b>
                ${showQtyPill ? `<span style="display:inline-flex;align-items:center;padding:1px 7px;border-radius:999px;background:#FEF3C7;color:#78350F;border:1.5px solid #D97706;font-size:11px;font-weight:900;white-space:nowrap">×${itemQty}</span>` : ''}
                ${ownedLabel ? `<span style="display:inline-flex;align-items:center;padding:1px 7px;border-radius:999px;background:#DCFCE7;color:#14532D;border:1.5px solid #16A34A;font-size:10.5px;font-weight:800;white-space:nowrap">${escHtml(ownedLabel)}</span>` : ''}
                ${matsInfo ? `<span style="font-size:11px;color:#A7F3D0;font-weight:800;white-space:nowrap">（${escHtml(matsInfo)}）</span>` : ''}
                ${d.isNew ? `<span style="padding:1px 6px;border-radius:999px;background:#EF4444;color:#FEF08A;font-size:10px;font-weight:900">NEW</span>` : ''}
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex-shrink:0">
                ${d.outfitId ? `<button type="button" class="obp-act-btn emerald" style="padding:3px 9px;font-size:11.5px" data-bp-equip-outfit="${escHtml(d.outfitId)}">👕 立即穿上</button>` : ''}
                <div style="font-size:11px;color:#94A3B8">${escHtml(normSource)} · ${escHtml(d.timeStr || '')}</div>
              </div>
            </div>
          `;
        }).join('')
      : `<div style="padding:16px;border-radius:12px;background:rgba(30,41,59,0.5);border:1.5px dashed rgba(148,163,184,0.35);text-align:center;color:#94A3B8;font-size:12px">还没有新的抽卡或圣殿兑换掉落记录哦～去抽一发十连试试手气吧！</div>`;

    return `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;gap:8px;flex-wrap:wrap">
        <span style="font-size:13.5px;font-weight:900;color:#FEF08A">🎒 已拥有道具与随身库存（实时数量）</span>
        <button type="button" class="obp-act-btn ghost" style="padding:4px 10px;font-size:11.5px" data-bp-action="open-palace-all">👑 前往皇室兑奖圣殿</button>
      </div>
      <div data-bp-owned-items="1" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:9px;margin-bottom:16px">${ownedItemsHtml}</div>

      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;gap:8px;flex-wrap:wrap">
        <span style="font-size:13.5px;font-weight:900;color:#FEF08A">🌳 世界树五种纯建材库存</span>
        <button type="button" class="obp-act-btn ghost" style="padding:4px 10px;font-size:11.5px" data-bp-action="go-workshop">🏡 前往本部门 Skill 基地</button>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(162px,1fr));gap:9px;margin-bottom:16px">${matPillsHtml}</div>

      <!-- Quick Scene & Save Utility Strip -->
      <div style="margin-bottom:16px;padding:10px 12px;border-radius:14px;background:rgba(30,41,59,0.65);border:1.5px solid rgba(148,163,184,0.28);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
        <span style="font-size:12px;font-weight:800;color:#CBD5E1">🧭 随身快捷工具</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="obp-act-btn ghost" style="padding:4px 9px;font-size:11.5px" data-bp-teleport="plaza">🏛️ 中央广场</button>
          <button type="button" class="obp-act-btn ghost" style="padding:4px 9px;font-size:11.5px" data-bp-teleport="courtyard">🌸 后花园</button>
          <button type="button" class="obp-act-btn ghost" style="padding:4px 9px;font-size:11.5px" data-bp-teleport="gacha_hall">🎰 抽卡大厅</button>
          <button type="button" class="obp-act-btn ghost" style="padding:4px 9px;font-size:11.5px" data-bp-teleport="palace">👑 兑奖圣殿</button>
          <button type="button" class="obp-act-btn ghost" style="padding:4px 9px;font-size:11.5px" data-bp-action="export-backup">💾 备份存档</button>
          <button type="button" class="obp-act-btn ghost" style="padding:4px 9px;font-size:11.5px" data-bp-action="toggle-mute">🔊 音效开关</button>
        </div>
      </div>

      <div style="font-size:13.5px;font-weight:900;color:#FDE047;margin-bottom:8px">✨ 最近获得战利品记录（抽卡 / 皇室圣殿 / AI 定制）</div>
      <div style="display:flex;flex-direction:column;gap:6px">${dropRowsHtml}</div>
    `;
  }

  function renderBackpackModal() {
    if (typeof document === 'undefined') return;
    const overlay = document.getElementById(BACKPACK_OVERLAY_ID);
    if (!overlay || overlay.hidden) return;

    const DS = global.DioramaState;
    const unlimited = DS && typeof DS.isStarlightUnlimited === 'function' && DS.isStarlightUnlimited();
    const ptsTxt = unlimited ? '∞' : String(Math.floor(Number(DS?.state?.points) || 0));
    const ticketCnt = (DS && typeof DS.getLegendaryPetTickets === 'function')
      ? DS.getLegendaryPetTickets()
      : Math.max(0, Number(DS?.state?.legendaryPetTickets) || 0);

    let bodyHtml = '';
    if (state.backpackTab === 'pets') bodyHtml = buildBackpackPetsTabHtml();
    else if (state.backpackTab === 'vouchers') bodyHtml = buildBackpackVouchersTabHtml();
    else if (state.backpackTab === 'materials') bodyHtml = buildBackpackMaterialsTabHtml();
    else bodyHtml = buildBackpackOutfitsTabHtml();

    overlay.innerHTML = `
      <div class="obp-modal-shell" role="document">
        <div class="obp-modal-header">
          <div style="display:flex;align-items:center;gap:10px">
            ${renderSatchelSvg()}
            <div>
              <div style="font-size:18px;font-weight:900;color:#FEF08A;letter-spacing:0.4px">🎒 星光珍藏背包 · Royal Starlight Satchel</div>
              <div style="font-size:11.5px;color:#CBD5E1">所有祈愿神装、灵宠伙伴、传说自制券与实物好礼兑换码全部安全收纳于此</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <span style="padding:4px 11px;border-radius:999px;background:rgba(15,23,42,0.85);border:1.5px solid #F59E0B;font-size:12.5px;font-weight:900;color:#FEF08A">✨ 星光 ${escHtml(ptsTxt)} · 📜 自制券 ${ticketCnt}</span>
            <button type="button" class="obp-act-btn" data-bp-action="open-gacha">🎰 去星光抽卡</button>
            <button type="button" class="obp-act-btn violet" data-bp-action="open-palace-all">👑 皇室兑奖圣殿</button>
            <button type="button" class="obp-act-btn ghost" data-bp-close="1">✕ 关闭</button>
          </div>
        </div>
        <div class="obp-tabs-bar" role="tablist">
          <button type="button" class="obp-tab-btn ${state.backpackTab === 'outfits' ? 'active' : ''}" data-bp-tab="outfits">👑 时装与角色外观</button>
          <button type="button" class="obp-tab-btn ${state.backpackTab === 'pets' ? 'active' : ''}" data-bp-tab="pets">🦊 灵宠伙伴</button>
          <button type="button" class="obp-tab-btn ${state.backpackTab === 'vouchers' ? 'active' : ''}" data-bp-tab="vouchers">🎟️ 传说券与实物兑换码</button>
          <button type="button" class="obp-tab-btn ${state.backpackTab === 'materials' ? 'active' : ''}" data-bp-tab="materials">💎 建材与最近战利品</button>
        </div>
        <div class="obp-modal-body">
          ${bodyHtml}
        </div>
      </div>
    `;
  }

  // ---------------------------------------------------------------------------
  // Fox-Head Spirit Pet Hub Rendering (`#oasis-pet-hub-overlay` — 3 Clean Tabs)
  // ---------------------------------------------------------------------------
  function buildPetHubDashboardTabHtml() {
    const pets = getAggregatedPets();
    const active = pets.find(p => p.isActiveCompanion) || pets[0] || null;
    if (!active) {
      return `
        <div style="padding:24px 20px;border-radius:18px;background:linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%);border:2.5px solid #1E1B18;box-shadow:0 4px 0 #1E1B18;text-align:center">
          <div style="font-size:40px;margin-bottom:8px">🦊</div>
          <div style="font-size:17px;font-weight:900;color:#1E1B18">暂未派驻随行灵宠伙伴</div>
          <div style="font-size:12.5px;color:#57534E;margin-top:6px">你可以上传 <code>.zip</code> 源码包或输入任意喜爱的角色名实时锻造像素灵宠，或前往【星光心愿馆】祈愿抽取！</div>
          <div style="display:flex;justify-content:center;gap:10px;margin-top:14px;flex-wrap:wrap">
            <button type="button" class="obp-act-btn" data-ph-tab="forge">🤖 源码 / AI 即刻造宠</button>
            <button type="button" class="obp-act-btn violet" data-ph-tab="studio">⏳ 1小时 AI 角色深度定制</button>
          </div>
        </div>
      `;
    }
    const DS = global.DioramaState;
    const unlimited = Boolean(DS && typeof DS.isStarlightUnlimited === 'function' && DS.isStarlightUnlimited());
    const curPts = Math.max(0, Math.floor(Number(DS?.state?.points) || 0));
    const ptsLabel = unlimited ? '∞' : `${curPts}✨`;
    const isMaxLv = (Number(active.level) || 1) >= PET_MAX_LEVEL;
    const rTheme = RARITY_THEME[active.rarity] || RARITY_THEME.SR;
    const urls = active.spriteUrls || [];
    const curFrameUrl = urls.length ? urls[state.pixelAnimFrame % urls.length] : '';
    const cp = active.combatStats?.combatPower || 280;
    const spd = Math.min(100, Math.max(20, Number(active.combatStats?.speedStat || active.speedStat) || 82));
    const grd = Math.min(100, Math.max(20, Number(active.combatStats?.guardStat || active.guardStat) || 80));
    const lot = Math.min(100, Math.max(20, Number(active.combatStats?.lootStat || active.lootStat) || 78));

    const switcherHtml = pets.map(p => {
      const isNewPet = sessionHighlightedPetIds.has(p.id) || sessionHighlightedPetIds.has(p.name);
      const newPill = isNewPet
        ? '<span style="display:inline-block;margin-left:4px;padding:1px 5px;border-radius:999px;background:#EF4444;color:#FEF08A;font-size:10px;font-weight:900;border:1px solid #1E1B18">! 新</span>'
        : '';
      return `
      <button type="button" class="obp-act-btn ${p.id === active.id ? '' : 'ghost'}" style="padding:5px 10px;font-size:12px;display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap" data-ph-select-pet="${escHtml(p.id)}">
        <span>${escHtml(p.emoji || '🐾')} ${escHtml(p.name)} (${escHtml(p.rarity)} · Lv.${p.level || 1})</span>
        ${renderPetCategoryBadgeHtml(p.petCategory, true)}${newPill}
      </button>
    `;
    }).join('');

    let activePortraitHtml = '';
    if (active.artSrc) {
      activePortraitHtml = `<img src="${escHtml(active.artSrc)}" style="width:74px;height:74px;border-radius:12px;object-fit:cover" alt="${escHtml(active.name)}"/>`;
    } else if (curFrameUrl) {
      activePortraitHtml = `<img src="${escHtml(curFrameUrl)}" class="obp-pixel-frame" data-obp-anim-urls="${escHtml(JSON.stringify(urls))}" style="width:72px;height:72px" alt="${escHtml(active.name)}"/>`;
    } else {
      activePortraitHtml = `<span style="font-size:46px">${escHtml(active.emoji || '🦊')}</span>`;
    }

    return `
      <div style="padding:16px;border-radius:18px;background:linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%);border:2.5px solid #1E1B18;box-shadow:0 4px 0 #1E1B18;display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;align-items:center">
        <div style="display:flex;align-items:center;gap:14px">
          <div style="width:88px;height:88px;border-radius:18px;background:#1E1B18;border:3px solid ${rTheme.border};display:flex;align-items:center;justify-content:center;flex-shrink:0;box-shadow:0 6px 16px rgba(0,0,0,0.2)">
            ${activePortraitHtml}
          </div>
          <div style="min-width:0;flex:1">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span class="obp-rarity-chip" style="background:${rTheme.bg};color:${rTheme.fg};border:1.5px solid #1E1B18">${escHtml(active.rarity)}</span>
              ${renderPetCategoryBadgeHtml(active.petCategory, false)}
              <span style="font-size:12px;font-weight:900;color:#B45309">Lv.${active.level || 1} · ⚔️ CP ${cp}</span>
            </div>
            <div style="font-size:18px;font-weight:900;color:#1E1B18;margin-top:4px">${escHtml(active.name)}</div>
            <div style="font-size:12px;color:#57534E;margin-top:2px">${escHtml(active.skillName || '⚡ 星枢守护技')}</div>
            <div style="font-size:11.5px;color:#9A3412;margin-top:4px;font-weight:700">${escHtml(active.battleCry || '「主人放心，本部门果园和采风都交给我！」')}</div>
          </div>
        </div>

        <!-- Balanced Stats & One-Click Starlight Direct Upgrade -->
        <div style="display:flex;flex-direction:column;gap:7px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <div style="font-size:12px;font-weight:900;color:#44403C">⚖️ 灵宠三维属性（采风率 +${active.combatStats?.raidSuccessBonusPct || 14}% · 护园盾 +${active.combatStats?.shieldBlockPct || 18}%）</div>
            <span style="font-size:11.5px;font-weight:900;color:#92400E;padding:1px 8px;border-radius:999px;background:#FEF08A;border:1.5px solid #1E1B18">✨ 余额 ${escHtml(ptsLabel)}</span>
          </div>
          <div style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:800">
            <span style="width:66px">⚡ 敏捷 ${spd}</span>
            <div style="flex:1;height:10px;border-radius:999px;background:#E7E5E4;border:1.5px solid #1E1B18;overflow:hidden"><div style="width:${spd}%;height:100%;background:#F59E0B"></div></div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:800">
            <span style="width:66px">🛡️ 守护 ${grd}</span>
            <div style="flex:1;height:10px;border-radius:999px;background:#E7E5E4;border:1.5px solid #1E1B18;overflow:hidden"><div style="width:${grd}%;height:100%;background:#10B981"></div></div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:800">
            <span style="width:66px">🍀 灵巧 ${lot}</span>
            <div style="flex:1;height:10px;border-radius:999px;background:#E7E5E4;border:1.5px solid #1E1B18;overflow:hidden"><div style="width:${lot}%;height:100%;background:#8B5CF6"></div></div>
          </div>
          <div style="display:flex;gap:8px;margin-top:5px;flex-wrap:wrap">
            <button type="button"
                    class="obp-act-btn"
                    id="oasis-pethub-starlight-levelup-btn"
                    data-ph-action="feed-pet-starlight"
                    ${isMaxLv ? 'disabled' : ''}
                    style="background:linear-gradient(135deg,#FDE047 0%,#F59E0B 100%);color:#1E1B18;border:2px solid #1E1B18;box-shadow:0 3px 0 #1E1B18;font-weight:900">
              ${isMaxLv ? '👑 已达满级 Lv.30' : `✨ 投喂星光升级宠物（消耗 ${STARLIGHT_FEED_COST}✨，+1 级）`}
            </button>
            <button type="button" class="obp-act-btn violet" data-ph-action="go-neighbor">⚔️ 去隔壁基地采风/切磋</button>
          </div>
        </div>
      </div>

      <div style="margin-top:16px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;gap:8px;flex-wrap:wrap">
          <b style="font-size:13.5px;color:#1E1B18">🐾 一键切换随行出战灵宠（共 ${pets.length} 只）</b>
          <button type="button" class="obp-act-btn" style="padding:4px 10px;font-size:11.5px" data-ph-tab="forge">➕ 源码 / AI 定制新灵宠</button>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">${switcherHtml}</div>
      </div>
    `;
  }

  function buildPetHubForgeTabHtml() {
    const DS = global.DioramaState;
    const ticketCnt = (DS && typeof DS.getLegendaryPetTickets === 'function')
      ? DS.getLegendaryPetTickets()
      : Math.max(0, Number(DS?.state?.legendaryPetTickets) || 0);
    const unlimited = DS && typeof DS.isStarlightUnlimited === 'function' && DS.isStarlightUnlimited();
    const canUseTicket = ticketCnt > 0 || unlimited;

    let previewCardHtml = '';
    if (state.lastForgedPet) {
      const fp = state.lastForgedPet;
      const urls = getPetSpriteUrls(fp);
      const rTheme = RARITY_THEME[fp.rarity] || RARITY_THEME.SSR;
      previewCardHtml = `
        <div style="margin-top:14px;padding:14px;border-radius:16px;background:#1E1B18;color:#FEF3C7;border:2.5px solid #F59E0B;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
          <div style="display:flex;align-items:center;gap:12px">
            ${urls[0] ? `<img src="${escHtml(urls[0])}" class="obp-pixel-frame" data-obp-anim-urls="${escHtml(JSON.stringify(urls))}" style="width:60px;height:60px;border-radius:12px;border:2px solid #FDE047;background:#0F172A" alt="${escHtml(fp.name)}"/>` : `<span style="font-size:36px">${escHtml(fp.emoji || '🤖')}</span>`}
            <div>
              <span class="obp-rarity-chip" style="background:${rTheme.bg};color:${rTheme.fg}">${escHtml(fp.rarity)} · gpt-6.2-sol 实时出炉</span>
              <div style="font-size:16px;font-weight:900;color:#FEF08A;margin-top:3px">${escHtml(fp.emoji || '✨')} ${escHtml(fp.name)}</div>
              <div style="font-size:12px;color:#E2E8F0;margin-top:2px">招牌绝技：${escHtml(fp.skillName || (fp.skills && fp.skills[0]?.name) || '⚡ 源码觉醒斩')}</div>
            </div>
          </div>
          <button type="button" class="obp-act-btn emerald" data-ph-deploy-forged="1">⚡ 设为随行灵宠</button>
        </div>
      `;
    }

    return `
      <div style="padding:16px;border-radius:18px;background:#FFFBEB;border:2.5px solid #1E1B18;box-shadow:0 4px 0 #1E1B18">
        <div style="font-size:14.5px;font-weight:900;color:#1E1B18">🤖 源码压缩包 (.zip) × AI 即刻像素造宠（gpt-6.2-sol 实时绘制）</div>
        <div style="font-size:12px;color:#57534E;margin-top:3px">输入你想要的角色名（自动剥离口语前缀，如「我想要个终结者」精准锻造【🤖 终结者 T-800】），或上传真实代码/.zip 压缩包生成对应像素形象！</div>

        <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
          <input type="text" id="oasis-pethub-forge-prompt" value="${escHtml(state.forgePromptText)}" maxlength="120" placeholder="例如：终结者 T-800 / 宇智波佐助 / 钢铁侠 / 海绵宝宝…" style="flex:1;min-width:220px;height:40px;padding:0 12px;border-radius:12px;border:2px solid #1E1B18;font-size:13.5px;font-weight:700;background:#FFFFFF;color:#1E1B18" />
          <label class="obp-act-btn violet" style="display:inline-flex;align-items:center;gap:5px;height:40px;box-sizing:border-box">
            📦 上传 .zip / 源码文件
            <input type="file" id="oasis-pethub-zip-input" accept=".zip,.py,.js,.mjs,.ts,.tsx,.go,.rs,.java,.cpp,.md,.json" style="display:none" />
          </label>
        </div>

        <!-- Quick Iconic Presets -->
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:8px">
          <span style="font-size:11.5px;color:#78716C;font-weight:700">快捷灵感：</span>
          <button type="button" class="obp-act-btn ghost" style="padding:2px 8px;font-size:11.5px" data-ph-preset="终结者 T-800">🤖 终结者 T-800</button>
          <button type="button" class="obp-act-btn ghost" style="padding:2px 8px;font-size:11.5px" data-ph-preset="钢铁侠">🦾 钢铁侠</button>
          <button type="button" class="obp-act-btn ghost" style="padding:2px 8px;font-size:11.5px" data-ph-preset="宇智波佐助">⚡ 宇智波佐助</button>
          <button type="button" class="obp-act-btn ghost" style="padding:2px 8px;font-size:11.5px" data-ph-preset="皮卡丘">⚡ 皮卡丘</button>
        </div>

        ${state.forgeZipSummary ? `<div style="margin-top:9px;padding:8px 11px;border-radius:10px;background:#EDE9FE;border:1.5px solid #6D28D9;color:#4C1D95;font-size:12px;font-weight:800">${escHtml(state.forgeZipSummary)}</div>` : ''}

        <!-- Legendary DIY Ticket Toggle -->
        <div style="margin-top:12px;padding:10px 12px;border-radius:12px;background:#FEF3C7;border:2px solid #D97706;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
          <label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer;font-size:13px;font-weight:900;color:#78350F">
            <input type="checkbox" id="oasis-pethub-use-ticket" ${state.forgeUseTicket && canUseTicket ? 'checked' : ''} ${canUseTicket ? '' : 'disabled'} style="width:17px;height:17px;accent-color:#D97706" />
            📜 使用传说自制券（100% 必出 SR / SSR 像素神宠 · 当前拥有 ${unlimited ? '∞' : ticketCnt} 张）
          </label>
          ${!canUseTicket ? `<button type="button" class="obp-act-btn violet" style="padding:4px 9px;font-size:11.5px" data-ph-action="go-palace-tickets">👑 去圣殿兑换自制券</button>` : ''}
        </div>

        <div style="margin-top:12px;display:flex;justify-content:flex-end">
          <button type="button" class="obp-act-btn" id="oasis-pethub-forge-submit" ${state.forgeBusy ? 'disabled' : ''} style="padding:9px 20px;font-size:14px">
            ${state.forgeBusy ? '🎨 gpt-6.2-sol 正在解析源码与像素精绘…' : '🔮 立即锻造专属像素灵宠'}
          </button>
        </div>
      </div>
      ${previewCardHtml}
    `;
  }

  function buildPetHubStudioTabHtml() {
    const studio = global.OasisAiCharStudio;
    const equipped = studio && typeof studio.getEquippedPlayerAvatar === 'function' ? studio.getEquippedPlayerAvatar() : null;
    const orders = getStudioOrdersSafe();

    const equippedBanner = equipped
      ? `
        <div style="margin-bottom:12px;padding:10px 14px;border-radius:14px;background:#ECFDF5;border:2px solid #059669;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
          <div style="font-size:13px;font-weight:900;color:#064E3B">👑 当前绿洲人物外观已变身为：【${escHtml(equipped.name)}】（全地图像素真身出战中）</div>
          <button type="button" class="obp-act-btn ghost" data-ph-action="clear-avatar">🐾 恢复标准动物衣橱</button>
        </div>
      `
      : '';

    const orderCards = orders.length
      ? orders.map(ord => {
          const urls = (Array.isArray(ord.spriteDataUrls) && ord.spriteDataUrls.length)
            ? ord.spriteDataUrls
            : [renderPixelSvgUrlFromSpec(ord.palette, ord.pixelFrames && ord.pixelFrames[0])].filter(Boolean);
          const isCrafting = ord.status === 'crafting';
          const remMs = isCrafting ? Math.max(0, Number(ord.readyAtMs || 0) - Date.now()) : 0;
          const durMs = Math.max(1000, Number(ord.durationMs) || 3600000);
          const pct = isCrafting ? Math.min(99, Math.max(4, Math.round(((durMs - remMs) / durMs) * 100))) : 100;
          const hms = studio && typeof studio.formatRemainingHMS === 'function'
            ? studio.formatRemainingHMS(ord)
            : '01:00:00';
          const highlighted = state.focusOrderId && state.focusOrderId === ord.id ? 'outline:3px solid #F59E0B;' : '';
          return `
            <div style="padding:12px 14px;border-radius:16px;background:#FFFBEB;border:2px solid #1E1B18;box-shadow:0 3px 0 #1E1B18;${highlighted}">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
                <div style="display:flex;align-items:center;gap:12px;min-width:0;flex:1">
                  ${urls[0] ? `<img src="${escHtml(urls[0])}" class="obp-pixel-frame" data-obp-anim-urls="${escHtml(JSON.stringify(urls))}" style="width:56px;height:56px;border-radius:12px;border:2px solid #1E1B18;background:#1E1B18;flex-shrink:0" alt="${escHtml(ord.targetName)}"/>` : `<span style="font-size:32px">${escHtml(ord.emoji || '✨')}</span>`}
                  <div style="min-width:0;flex:1">
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                      <span class="obp-rarity-chip" style="background:${RARITY_THEME.SSR.bg};color:${RARITY_THEME.SSR.fg};border:1.5px solid #1E1B18">SSR 1h高定</span>
                      <b style="font-size:14.5px;color:#1E1B18">${escHtml(ord.targetName)}</b>
                      <span style="font-size:11px;padding:1px 7px;border-radius:999px;background:#EDE9FE;color:#4C1D95;font-weight:800">${ord.aiStatus === 'generating' ? '🎨 gpt-6.2-sol 绘制中…' : '✨ gpt-6.2-sol 已精绘'}</span>
                    </div>
                    <div style="font-size:11.5px;color:#57534E;margin-top:3px">${escHtml(ord.title || '')}</div>
                    <div style="margin-top:6px;display:flex;align-items:center;gap:8px">
                      <div style="flex:1;max-width:220px;height:9px;border-radius:999px;background:#E7E5E4;border:1.5px solid #1E1B18;overflow:hidden">
                        <div style="width:${pct}%;height:100%;background:${isCrafting ? '#F59E0B' : '#10B981'}"></div>
                      </div>
                      <span style="font-size:12px;font-weight:900;color:${isCrafting ? '#B45309' : '#15803D'}" data-char-order-timer="${escHtml(ord.id)}">
                        ${isCrafting ? `⏳ ${escHtml(hms)}` : '🎉 00:00:00 · 已出炉'}
                      </span>
                    </div>
                  </div>
                </div>
                <div style="display:flex;gap:7px;flex-wrap:wrap">
                  ${isCrafting
                    ? `<button type="button" class="obp-act-btn" data-ph-accel-order="${escHtml(ord.id)}">⚡ 星光加速立即出炉</button>`
                    : `
                      <button type="button" class="obp-act-btn" data-ph-equip-order="${escHtml(ord.id)}">✨ 变身为该人物外观</button>
                      <button type="button" class="obp-act-btn emerald" data-ph-pet-order="${escHtml(ord.id)}">🐾 设为随行灵宠</button>
                    `
                  }
                </div>
              </div>
            </div>
          `;
        }).join('')
      : `<div style="padding:18px;border-radius:14px;background:#F5F5F4;border:2px dashed #A8A29E;text-align:center;color:#57534E;font-size:12.5px;font-weight:700">暂无 1 小时深度定制委托～在上方输入任意想要的角色名（或附带 .zip 源码包）即可开启，出炉后还能直接变身为你在绿洲行走的人物形象！</div>`;

    return `
      ${equippedBanner}
      <div style="margin-bottom:14px;padding:14px;border-radius:16px;background:#FEFCE8;border:2.5px solid #1E1B18;box-shadow:0 3px 0 #1E1B18">
        <div style="font-size:13.5px;font-weight:900;color:#1E1B18">➕ 新建 1 小时 AI 角色深度定制委托（可穿戴为人物真身或设为 SSR 灵宠）</div>
        <div style="display:flex;gap:8px;margin-top:9px;flex-wrap:wrap">
          <input type="text" id="oasis-pethub-1h-prompt" value="${escHtml(state.studioPromptText)}" maxlength="120" placeholder="输入想变身或定制的角色（如：终结者 T-800 / 五条悟 / 钢铁侠 / 初音未来）…" style="flex:1;min-width:210px;height:38px;padding:0 12px;border-radius:10px;border:2px solid #1E1B18;font-size:13px;font-weight:700;background:#FFFFFF;color:#1E1B18" />
          <label class="obp-act-btn violet" style="display:inline-flex;align-items:center;gap:4px">
            📦 附带 .zip 源码
            <input type="file" id="oasis-pethub-1h-zip" accept=".zip,.py,.js,.mjs,.ts,.tsx,.go,.rs,.java,.md,.json" style="display:none" />
          </label>
          <button type="button" class="obp-act-btn" id="oasis-pethub-1h-submit">✨ 开启 1h 定制</button>
        </div>
        ${state.studioZipSummary ? `<div style="margin-top:7px;font-size:11.5px;font-weight:800;color:#4C1D95">${escHtml(state.studioZipSummary)}</div>` : ''}
      </div>
      <div style="display:flex;flex-direction:column;gap:10px">${orderCards}</div>
    `;
  }

  function renderPetHubModal() {
    if (typeof document === 'undefined') return;
    const overlay = document.getElementById(PET_OVERLAY_ID);
    if (!overlay || overlay.hidden) return;

    const orders = getStudioOrdersSafe();
    const activeOrdersCnt = orders.filter(o => o && (o.status === 'crafting' || o.status === 'ready')).length;

    let bodyHtml = '';
    if (state.petHubTab === 'forge') bodyHtml = buildPetHubForgeTabHtml();
    else if (state.petHubTab === 'studio') bodyHtml = buildPetHubStudioTabHtml();
    else bodyHtml = buildPetHubDashboardTabHtml();

    overlay.innerHTML = `
      <div class="obp-modal-shell warm-fox" role="document">
        <div class="obp-modal-header">
          <div style="display:flex;align-items:center;gap:10px">
            ${renderFoxHeadSvg(30)}
            <div>
              <div style="font-size:18px;font-weight:900;color:#1E1B18">🦊 灵宠与 AI 角色定制中心</div>
              <div style="font-size:11.5px;color:#57534E">随行灵宠看板 · 上传 .zip 源码包即刻造宠 · 1小时 AI 人物外观深度定制</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px">
            <button type="button" class="obp-act-btn ghost" data-ph-action="open-backpack">🎒 我的背包</button>
            <button type="button" class="obp-act-btn ghost" data-ph-close="1">✕ 关闭</button>
          </div>
        </div>
        <div class="obp-tabs-bar" role="tablist">
          <button type="button" class="obp-tab-btn ${state.petHubTab === 'dashboard' ? 'active' : ''}" data-ph-tab="dashboard">🐾 我的灵宠看板</button>
          <button type="button" class="obp-tab-btn ${state.petHubTab === 'forge' ? 'active' : ''}" data-ph-tab="forge">🤖 源码与AI即刻造宠</button>
          <button type="button" class="obp-tab-btn ${state.petHubTab === 'studio' ? 'active' : ''}" data-ph-tab="studio">⏳ 1小时 AI 角色深度定制 ${activeOrdersCnt > 0 ? `(${activeOrdersCnt})` : ''}</button>
        </div>
        <div class="obp-modal-body">
          ${bodyHtml}
        </div>
      </div>
    `;

    bindPetHubInputs(overlay);
  }

  function bindPetHubInputs(overlay) {
    const forgePromptEl = overlay.querySelector('#oasis-pethub-forge-prompt');
    if (forgePromptEl) {
      forgePromptEl.addEventListener('input', () => { state.forgePromptText = forgePromptEl.value; });
      forgePromptEl.addEventListener('keydown', ev => {
        ev.stopPropagation();
        if (ev.key === 'Enter' && !ev.isComposing) {
          ev.preventDefault();
          runInstantPetForge();
        }
      });
    }
    const useTicketEl = overlay.querySelector('#oasis-pethub-use-ticket');
    if (useTicketEl) {
      useTicketEl.addEventListener('change', () => { state.forgeUseTicket = Boolean(useTicketEl.checked); });
    }
    const zipEl = overlay.querySelector('#oasis-pethub-zip-input');
    if (zipEl) {
      zipEl.addEventListener('change', async () => {
        const f = zipEl.files && zipEl.files[0];
        if (!f) return;
        const parsed = await extractZipOrSourceFile(f);
        state.forgeZipBundle = /\.zip$/i.test(f.name || '') ? f : null;
        state.forgeFileName = f.name || '';
        state.forgeCodeText = parsed.combinedCode || '';
        state.forgeZipSummary = parsed.summary || '';
        if (!state.forgePromptText && parsed.detectedTheme && parsed.detectedTheme.suggestedPrompt) {
          state.forgePromptText = parsed.detectedTheme.suggestedPrompt;
        }
        renderPetHubModal();
      });
    }
    const forgeBtn = overlay.querySelector('#oasis-pethub-forge-submit');
    if (forgeBtn) {
      forgeBtn.addEventListener('click', () => runInstantPetForge());
    }

    const studioPromptEl = overlay.querySelector('#oasis-pethub-1h-prompt');
    if (studioPromptEl) {
      studioPromptEl.addEventListener('input', () => { state.studioPromptText = studioPromptEl.value; });
      studioPromptEl.addEventListener('keydown', ev => {
        ev.stopPropagation();
        if (ev.key === 'Enter' && !ev.isComposing) {
          ev.preventDefault();
          runStart1hCommission();
        }
      });
    }
    const studioZipEl = overlay.querySelector('#oasis-pethub-1h-zip');
    if (studioZipEl) {
      studioZipEl.addEventListener('change', async () => {
        const f = studioZipEl.files && studioZipEl.files[0];
        if (!f) return;
        const parsed = await extractZipOrSourceFile(f);
        state.studioZipBundle = /\.zip$/i.test(f.name || '') ? f : null;
        state.studioFileName = f.name || '';
        state.studioCodeText = parsed.combinedCode || '';
        state.studioZipSummary = parsed.summary || '';
        renderPetHubModal();
      });
    }
    const studioBtn = overlay.querySelector('#oasis-pethub-1h-submit');
    if (studioBtn) {
      studioBtn.addEventListener('click', () => runStart1hCommission());
    }
  }

  async function runInstantPetForge() {
    if (state.forgeBusy) return;
    const rawPrompt = String(state.forgePromptText || '').trim();
    if (!rawPrompt && !state.forgeCodeText && !state.forgeZipBundle) {
      showToast('💡 请输入想要的角色/灵宠名称（如「终结者 T-800」），或上传 .zip 源码包！');
      return;
    }

    const DS = global.DioramaState;
    const unlimited = DS && typeof DS.isStarlightUnlimited === 'function' && DS.isStarlightUnlimited();
    const ticketCnt = (DS && typeof DS.getLegendaryPetTickets === 'function') ? DS.getLegendaryPetTickets() : 0;
    const useTicket = Boolean(state.forgeUseTicket && (ticketCnt > 0 || unlimited));

    state.forgeBusy = true;
    renderPetHubModal();

    try {
      const cleanPrompt = rawPrompt ? cleanCharacterOrPetNameLocal(rawPrompt, rawPrompt) : '';
      let forged = null;
      if (global.DioramaAI && typeof global.DioramaAI.forgeCustomPetFromCode === 'function') {
        forged = await global.DioramaAI.forgeCustomPetFromCode({
          promptText: cleanPrompt,
          codeText: state.forgeCodeText,
          fileName: state.forgeFileName,
          zipBundle: state.forgeZipBundle,
          useLegendaryTicket: useTicket,
          lang: getLang(),
        });
      } else if (global.DioramaEconomy && typeof global.DioramaEconomy.forgeCustomAiPetAction === 'function') {
        const r = await global.DioramaEconomy.forgeCustomAiPetAction({
          prompt: cleanPrompt,
          codeSnippet: state.forgeCodeText,
          fileName: state.forgeFileName,
          useLegendaryTicket: useTicket,
        });
        forged = r && r.pet ? r.pet : null;
      }

      if (forged) {
        forged.name = cleanCharacterOrPetNameLocal(forged.name || cleanPrompt, '星枢神宠');
        if (!forged.id || String(forged.id).length < 6) {
          forged.id = `pet_code_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        }
        if (useTicket && !unlimited && DS && typeof DS.consumeLegendaryPetTicket === 'function') {
          DS.consumeLegendaryPetTicket();
        }
        // Explicitly persist compact forged pet into FORGED_CODE_PETS_LS_KEY so multiple AI-forged pets NEVER disappear!
        try {
          const compact = Object.assign({}, forged);
          if (compact.palette && Array.isArray(compact.pixelFrames) && compact.pixelFrames.length > 0) {
            delete compact.spriteDataUrls;
          }
          const prevRaw = safeLsGet(FORGED_CODE_PETS_LS_KEY);
          const prevList = prevRaw ? JSON.parse(prevRaw) : [];
          const nextList = [compact, ...(Array.isArray(prevList) ? prevList.filter(x => x && x.id !== compact.id) : [])].slice(0, 24);
          safeLsSet(FORGED_CODE_PETS_LS_KEY, JSON.stringify(nextList));
        } catch (_) {}
        deployPetAsActiveCompanion(forged, { silentToast: true });
        state.lastForgedPet = forged;
        recordRewardDrop({
          kind: 'forged_pet',
          id: forged.id,
          name: `${forged.name}（${forged.rarity || 'SR'} 灵宠）`,
          icon: forged.emoji || '🤖',
          rarity: forged.rarity || 'SR',
          source: state.forgeFileName ? `📦 源码锻造 (${state.forgeFileName})` : '🤖 AI 造宠工坊',
        });
        playUiSfx('reward');
        showToast(`🎉 锻造成功！【${forged.rarity || 'SR'} · ${forged.name}】已加入灵宠编队并随行出战！`);
      }
    } catch (_) {
      showToast('⚠️ 锻造遇到小波动，请稍后再试～');
    } finally {
      state.forgeBusy = false;
      renderPetHubModal();
      syncFloatingButtons();
    }
  }

  async function runStart1hCommission() {
    const studio = global.OasisAiCharStudio;
    const raw = String(state.studioPromptText || '').trim();
    if (!raw && !state.studioCodeText) {
      showToast('💡 请输入想定制的人物或角色名（如「终结者 T-800」「钢铁侠」），或上传 .zip 源码包！');
      return;
    }
    if (!studio || typeof studio.startCommission !== 'function') {
      showToast('⚠️ 1小时角色精雕模块尚未加载');
      return;
    }
    const ord = await studio.startCommission(raw || state.studioFileName.replace(/\.[a-z0-9]+$/i, '') || '星枢英雄', {
      codeText: state.studioCodeText,
      fileName: state.studioFileName,
      zipBundle: state.studioZipBundle,
    });
    state.studioPromptText = '';
    state.studioZipBundle = null;
    state.studioCodeText = '';
    state.studioFileName = '';
    state.studioZipSummary = '';
    state.focusOrderId = ord ? ord.id : '';
    playUiSfx('astral');
    showToast(`✨ 已开启【${ord.targetName}】1小时精雕定制！随时可点击【⚡ 星光加速立即出炉】！`);
    renderPetHubModal();
    syncFloatingButtons();
  }

  function deployPetAsActiveCompanion(petObj, opts = {}) {
    if (!petObj || typeof petObj !== 'object') return false;
    const DS = global.DioramaState;
    try {
      if (DS && typeof DS.saveCustomAiPet === 'function') {
        DS.saveCustomAiPet(petObj, opts.silentToast ? { silent: true } : undefined);
      } else if (DS && typeof DS.addPetToRoster === 'function') {
        DS.addPetToRoster(petObj);
      }
    } catch (_) {}
    try {
      const pga = global.OasisModules && global.OasisModules.PetGardenAI;
      if (pga && typeof pga.addCustomForgedPet === 'function') {
        pga.addCustomForgedPet(petObj);
      }
      if (pga && typeof pga.setActivePet === 'function') {
        pga.setActivePet(petObj.id);
      }
    } catch (_) {}
    if (!opts.silentToast) {
      playUiSfx('reward');
      showToast(`🦊 已派驻【${petObj.name}】随行出战！`);
    }
    syncFloatingButtons();
    return true;
  }

  // ---------------------------------------------------------------------------
  // Delegated Click Handlers for Both Modals
  // ---------------------------------------------------------------------------
  function onBackpackOverlayClick(ev) {
    const overlay = document.getElementById(BACKPACK_OVERLAY_ID);
    if (!overlay) return;
    if (ev.target === overlay || ev.target.closest('[data-bp-close]')) {
      closeBackpack();
      return;
    }
    const tabBtn = ev.target.closest('[data-bp-tab]');
    if (tabBtn) {
      playUiSfx('click');
      state.backpackTab = tabBtn.getAttribute('data-bp-tab') || 'outfits';
      renderBackpackModal();
      return;
    }
    const eqOutfitBtn = ev.target.closest('[data-bp-equip-outfit]');
    if (eqOutfitBtn) {
      const oid = eqOutfitBtn.getAttribute('data-bp-equip-outfit');
      if (global.OasisAiCharStudio && typeof global.OasisAiCharStudio.clearEquippedPlayerAvatar === 'function') {
        if (global.OasisAiCharStudio.getEquippedPlayerAvatar()) {
          global.OasisAiCharStudio.clearEquippedPlayerAvatar();
        }
      }
      if (global.DioramaWardrobe && typeof global.DioramaWardrobe.equipOutfit === 'function') {
        global.DioramaWardrobe.equipOutfit(oid);
      } else if (global.DioramaState && typeof global.DioramaState.equipOutfit === 'function') {
        global.DioramaState.equipOutfit(oid);
      }
      playUiSfx('reward');
      showToast(`✨ 已换上时装【${oid}】！`);
      renderBackpackModal();
      return;
    }
    const eqCharBtn = ev.target.closest('[data-bp-equip-char]');
    if (eqCharBtn && global.OasisAiCharStudio?.claimAndEquipAsAvatar) {
      global.OasisAiCharStudio.claimAndEquipAsAvatar(eqCharBtn.getAttribute('data-bp-equip-char'));
      renderBackpackModal();
      return;
    }
    const depPetBtn = ev.target.closest('[data-bp-deploy-pet]');
    if (depPetBtn) {
      const pid = depPetBtn.getAttribute('data-bp-deploy-pet');
      const hit = getAggregatedPets().find(x => x.id === pid);
      if (hit) {
        deployPetAsActiveCompanion(hit);
        renderBackpackModal();
      }
      return;
    }
    const copyBtn = ev.target.closest('[data-bp-copy-code]');
    if (copyBtn) {
      const code = copyBtn.getAttribute('data-bp-copy-code') || '';
      if (global.navigator?.clipboard?.writeText) {
        global.navigator.clipboard.writeText(code).catch(() => {});
      }
      playUiSfx('reward');
      showToast(`📋 已复制唯一匿名兑换码：${code}`);
      return;
    }
    const tpBtn = ev.target.closest('[data-bp-teleport]');
    if (tpBtn) {
      const m = tpBtn.getAttribute('data-bp-teleport');
      closeBackpack();
      if (m === 'palace' && global.DioramaUI?.goToStarlightShop) {
        global.DioramaUI.goToStarlightShop();
      } else if (global.DioramaUI?.quickTeleport) {
        global.DioramaUI.quickTeleport(m);
      }
      return;
    }
    const actBtn = ev.target.closest('[data-bp-action]');
    if (actBtn) {
      const act = actBtn.getAttribute('data-bp-action');
      if (act === 'clear-custom-avatar') {
        global.OasisAiCharStudio?.clearEquippedPlayerAvatar?.();
        renderBackpackModal();
      } else if (act === 'open-full-wardrobe') {
        closeBackpack();
        global.DioramaUI?.openInstantWardrobe?.();
      } else if (act === 'open-gacha') {
        closeBackpack();
        if (global.DioramaUI?.openStarlightGacha) global.DioramaUI.openStarlightGacha();
        else global.OasisModules?.GachaCinema?.openHallModal?.();
      } else if (act === 'open-palace-all' || act === 'open-palace-outfits' || act === 'open-palace-tickets' || act === 'open-palace-physical') {
        const tabMap = {
          'open-palace-all': 'all',
          'open-palace-outfits': 'outfits',
          'open-palace-tickets': 'tickets',
          'open-palace-physical': 'physical',
        };
        closeBackpack();
        if (global.DioramaEconomy?.openGachaStoreModal) {
          global.DioramaEconomy.openGachaStoreModal({ tab: tabMap[act] || 'all' });
        } else {
          global.DioramaUI?.goToStarlightShop?.({ tab: tabMap[act] || 'all' });
        }
      } else if (act === 'open-studio') {
        closeBackpack();
        openPetHub('studio');
      } else if (act === 'open-pet-forge' || act === 'use-legendary-ticket') {
        closeBackpack();
        state.forgeUseTicket = act === 'use-legendary-ticket';
        openPetHub('forge');
      } else if (act === 'go-neighbor-raid') {
        closeBackpack();
        global.DioramaUI?.quickTeleport?.('neighbor');
      } else if (act === 'go-workshop') {
        closeBackpack();
        global.DioramaUI?.quickTeleport?.('workshop');
      } else if (act === 'use-decoy-potion') {
        closeBackpack();
        global.DioramaUI?.triggerDecoyPotion?.();
      } else if (act === 'toggle-focus') {
        global.DioramaUI?.toggleFocus?.();
      } else if (act === 'export-backup') {
        global.DioramaUI?.exportSaveBackup?.();
      } else if (act === 'toggle-mute') {
        global.DioramaUI?.toggleAudioMute?.();
      }
    }
  }

  async function onPetHubOverlayClick(ev) {
    const overlay = document.getElementById(PET_OVERLAY_ID);
    if (!overlay) return;
    if (ev.target === overlay || ev.target.closest('[data-ph-close]')) {
      closePetHub();
      return;
    }
    const tabBtn = ev.target.closest('[data-ph-tab]');
    if (tabBtn) {
      playUiSfx('click');
      state.petHubTab = normalizePetHubTab(tabBtn.getAttribute('data-ph-tab'));
      if (state.petHubTab === 'dashboard') {
        getUnseenPetIds().forEach(k => sessionHighlightedPetIds.add(k));
        clearUnseenPets();
      }
      renderPetHubModal();
      return;
    }
    const presetBtn = ev.target.closest('[data-ph-preset]');
    if (presetBtn) {
      state.forgePromptText = presetBtn.getAttribute('data-ph-preset') || '';
      renderPetHubModal();
      return;
    }
    const selPetBtn = ev.target.closest('[data-ph-select-pet]');
    if (selPetBtn) {
      const pid = selPetBtn.getAttribute('data-ph-select-pet');
      const hit = getAggregatedPets().find(x => x.id === pid);
      if (hit) {
        deployPetAsActiveCompanion(hit);
        renderPetHubModal();
      }
      return;
    }
    if (ev.target.closest('[data-ph-deploy-forged]') && state.lastForgedPet) {
      deployPetAsActiveCompanion(state.lastForgedPet);
      state.petHubTab = 'dashboard';
      renderPetHubModal();
      return;
    }
    const accelBtn = ev.target.closest('[data-ph-accel-order]');
    if (accelBtn && global.OasisAiCharStudio?.accelerateOrderNow) {
      const oid = accelBtn.getAttribute('data-ph-accel-order');
      accelBtn.disabled = true;
      accelBtn.textContent = '⚡ 正在加速出炉…';
      await global.OasisAiCharStudio.accelerateOrderNow(oid);
      renderPetHubModal();
      syncFloatingButtons();
      return;
    }
    const eqOrdBtn = ev.target.closest('[data-ph-equip-order]');
    if (eqOrdBtn && global.OasisAiCharStudio?.claimAndEquipAsAvatar) {
      global.OasisAiCharStudio.claimAndEquipAsAvatar(eqOrdBtn.getAttribute('data-ph-equip-order'));
      renderPetHubModal();
      syncFloatingButtons();
      return;
    }
    const petOrdBtn = ev.target.closest('[data-ph-pet-order]');
    if (petOrdBtn && global.OasisAiCharStudio?.claimAndDeployAsPet) {
      global.OasisAiCharStudio.claimAndDeployAsPet(petOrdBtn.getAttribute('data-ph-pet-order'));
      renderPetHubModal();
      syncFloatingButtons();
      return;
    }
    const actBtn = ev.target.closest('[data-ph-action]');
    if (actBtn) {
      const act = actBtn.getAttribute('data-ph-action');
      if (act === 'open-backpack') {
        closePetHub();
        openBackpack();
      } else if (act === 'go-neighbor') {
        closePetHub();
        global.DioramaUI?.quickTeleport?.('neighbor');
      } else if (act === 'go-palace-tickets') {
        closePetHub();
        if (global.DioramaEconomy?.openGachaStoreModal) {
          global.DioramaEconomy.openGachaStoreModal({ tab: 'tickets' });
        }
      } else if (act === 'clear-avatar') {
        global.OasisAiCharStudio?.clearEquippedPlayerAvatar?.();
        renderPetHubModal();
      } else if (act === 'feed-pet-starlight' || act === 'feed-pet') {
        const DS = global.DioramaState;
        const pets = getAggregatedPets();
        const active = pets.find(p => p.isActiveCompanion) || pets[0];
        if (!active) {
          showToast('🐾 还没有随行灵宠～先去星光抽卡馆抽一只灵宠伙伴吧！');
          return;
        }
        const curLv = Math.max(1, Math.floor(Number(active.level) || 1));
        if (curLv >= PET_MAX_LEVEL) {
          showToast(`👑 【${active.name}】已达满级 Lv.${PET_MAX_LEVEL}！`);
          return;
        }
        const unlimited = Boolean(DS && typeof DS.isStarlightUnlimited === 'function' && DS.isStarlightUnlimited());
        const curPts = Math.max(0, Math.floor(Number(DS?.state?.points) || 0));
        if (!unlimited && curPts < STARLIGHT_FEED_COST) {
          showToast(`✨ 星光不足（升级需消耗 ${STARLIGHT_FEED_COST}✨，当前 ${curPts}✨），去打卡或世界树攒点星光吧！`);
          return;
        }
        if (DS && typeof DS.spendPoints === 'function') {
          const spentOk = DS.spendPoints(STARLIGHT_FEED_COST, 'pet_starlight_levelup');
          if (!unlimited && spentOk === false) {
            showToast(`✨ 星光不足（需要 ${STARLIGHT_FEED_COST}✨）！`);
            return;
          }
        } else if (!unlimited && DS && typeof DS.addPoints === 'function') {
          DS.addPoints(-STARLIGHT_FEED_COST, 'pet_starlight_levelup');
        }
        const nextLv = Math.min(PET_MAX_LEVEL, curLv + 1);
        const curSpd = Math.min(100, Math.max(20, Number(active.combatStats?.speedStat || active.speedStat) || 82));
        const curGrd = Math.min(100, Math.max(20, Number(active.combatStats?.guardStat || active.guardStat) || 80));
        const curLot = Math.min(100, Math.max(20, Number(active.combatStats?.lootStat || active.lootStat) || 78));
        const curRaid = Math.min(65, Math.max(10, Number(active.combatStats?.raidSuccessBonusPct || active.raidBonusPct) || 16));
        const updated = Object.assign({}, active, {
          level: nextLv,
          exp: 0,
          speedStat: Math.min(100, curSpd + 2),
          guardStat: Math.min(100, curGrd + 2),
          lootStat: Math.min(100, curLot + 2),
          raidBonusPct: Math.min(65, curRaid + 2),
          petCategory: resolvePetCategory(active),
          element: resolvePetCategory(active),
        });
        persistPetStarlightUpgrade(updated);
        deployPetAsActiveCompanion(updated, { silentToast: true });
        playUiSfx('reward');
        const refreshedActive = getAggregatedPets().find(p => p.id === updated.id) || updated;
        const nextCp = refreshedActive.combatStats?.combatPower || '';
        showToast(
          `✨ 星光投喂成功${unlimited ? '（无限星光）' : `（消耗 ${STARLIGHT_FEED_COST}✨）`}！【${updated.name}】升至 Lv.${nextLv}${nextCp ? ` · ⚔️ CP ${nextCp}` : ''}！`
        );
        renderPetHubModal();
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Public Open / Close / Toggle Controllers
  // ---------------------------------------------------------------------------
  function normalizeBackpackTab(tab) {
    const t = String(tab || '').toLowerCase().trim();
    if (t === 'pets' || t === 'pet') return 'pets';
    if (t === 'vouchers' || t === 'tickets' || t === 'wallet' || t === 'codes') return 'vouchers';
    if (t === 'materials' || t === 'mats' || t === 'drops' || t === 'recent') return 'materials';
    return 'outfits';
  }

  function normalizePetHubTab(tab) {
    const t = String(tab || '').toLowerCase().trim();
    if (t === 'forge' || t === 'code' || t === 'zip' || t === 'ai_forge') return 'forge';
    if (t === 'studio' || t === 'custom_1h' || t === '1h' || t === 'orders') return 'studio';
    return 'dashboard';
  }

  function openBackpack(tabOrEvent) {
    ensureFloatingButtons();
    closePetHub();
    try {
      global.DioramaUI?.closeCloudvers?.();
      document.getElementById('bag-popover')?.classList.remove('show');
    } catch (_) {}
    if (typeof tabOrEvent === 'string' && tabOrEvent) {
      state.backpackTab = normalizeBackpackTab(tabOrEvent);
    } else if (tabOrEvent && typeof tabOrEvent === 'object' && typeof tabOrEvent.tab === 'string') {
      state.backpackTab = normalizeBackpackTab(tabOrEvent.tab);
    }
    state.backpackOpen = true;
    clearUnreadCount();
    const overlay = document.getElementById(BACKPACK_OVERLAY_ID);
    if (overlay) {
      overlay.hidden = false;
      renderBackpackModal();
    }
    syncFloatingButtons();
    playUiSfx('click');
    return true;
  }

  function closeBackpack() {
    state.backpackOpen = false;
    if (typeof document !== 'undefined') {
      const overlay = document.getElementById(BACKPACK_OVERLAY_ID);
      if (overlay) overlay.hidden = true;
    }
    syncFloatingButtons();
    return true;
  }

  function toggleBackpack(evOrTab) {
    if (evOrTab && typeof evOrTab.stopPropagation === 'function') evOrTab.stopPropagation();
    if (state.backpackOpen) return closeBackpack();
    return openBackpack(typeof evOrTab === 'string' ? evOrTab : undefined);
  }

  function openPetHub(tabOrOpts, focusOrderId) {
    ensureFloatingButtons();
    closeBackpack();
    try { global.DioramaUI?.closeCloudvers?.(); } catch (_) {}
    if (typeof tabOrOpts === 'string' && tabOrOpts) {
      state.petHubTab = normalizePetHubTab(tabOrOpts);
    } else if (tabOrOpts && typeof tabOrOpts === 'object') {
      if (tabOrOpts.tab) state.petHubTab = normalizePetHubTab(tabOrOpts.tab);
      if (tabOrOpts.useTicket != null) state.forgeUseTicket = Boolean(tabOrOpts.useTicket);
      if (tabOrOpts.focusOrderId) state.focusOrderId = String(tabOrOpts.focusOrderId);
    }
    if (focusOrderId) state.focusOrderId = String(focusOrderId);
    state.petHubOpen = true;
    if (state.petHubTab === 'dashboard') {
      getUnseenPetIds().forEach(k => sessionHighlightedPetIds.add(k));
      clearUnseenPets();
    }
    const overlay = document.getElementById(PET_OVERLAY_ID);
    if (overlay) {
      overlay.hidden = false;
      renderPetHubModal();
    }
    syncFloatingButtons();
    playUiSfx('click');
    return true;
  }

  function closePetHub() {
    state.petHubOpen = false;
    sessionHighlightedPetIds.clear();
    if (typeof document !== 'undefined') {
      const overlay = document.getElementById(PET_OVERLAY_ID);
      if (overlay) overlay.hidden = true;
    }
    syncFloatingButtons();
    return true;
  }

  function togglePetHub(evOrTab) {
    if (evOrTab && typeof evOrTab.stopPropagation === 'function') evOrTab.stopPropagation();
    if (state.petHubOpen) return closePetHub();
    return openPetHub(typeof evOrTab === 'string' ? evOrTab : undefined);
  }

  // ---------------------------------------------------------------------------
  // Global Event Subscriptions, [B] / [Esc] Shortcuts & 2-Frame Pixel Animator
  // ---------------------------------------------------------------------------
  function stepSpriteAnimationsAndBadges() {
    state.pixelAnimFrame = (state.pixelAnimFrame + 1) % 2;
    syncFloatingButtons();
    if (typeof document === 'undefined') return;
    if (!state.backpackOpen && !state.petHubOpen) return;
    const imgs = document.querySelectorAll('img[data-obp-anim-urls]');
    for (let i = 0; i < imgs.length; i++) {
      const img = imgs[i];
      try {
        const urls = JSON.parse(img.getAttribute('data-obp-anim-urls') || '[]');
        if (Array.isArray(urls) && urls.length > 1) {
          const nextSrc = urls[state.pixelAnimFrame % urls.length];
          if (nextSrc && img.getAttribute('src') !== nextSrc) {
            img.setAttribute('src', nextSrc);
          }
        }
      } catch (_) {}
    }
  }

  function bindEventsOnce() {
    if (state.initialized) return;
    state.initialized = true;

    if (typeof global.addEventListener === 'function') {
      global.addEventListener('oasis:gacha-rewards-claimed', ev => {
        const items = ev && ev.detail && ev.detail.items;
        if (Array.isArray(items)) {
          if (ev && ev.detail && typeof ev.detail === 'object') {
            ev.detail.handled = true;
          }
          recordGachaBatch(items);
        }
      });
      global.addEventListener('oasis:new-pet-obtained', ev => {
        const d = (ev && ev.detail) || {};
        markNewPetUnseen(d.id || d.name || 'new_pet');
      });
      global.addEventListener('oasis:reward-dropped', ev => {
        const d = (ev && ev.detail) || {};
        recordRewardDrop({
          kind: d.kind || 'commission',
          id: d.orderId || d.id || '',
          name: d.name ? `${d.name}（已出炉可领取）` : '专属定制奖励已出炉',
          icon: '🎨',
          rarity: d.rarity || 'SSR',
          source: '⏳ 1小时角色工坊',
        });
        syncFloatingButtons();
      });
      global.addEventListener('oasis:char-orders-updated', () => {
        syncFloatingButtons();
        if (state.petHubOpen && state.petHubTab === 'studio') renderPetHubModal();
        if (state.backpackOpen && state.backpackTab === 'outfits') renderBackpackModal();
      });
      global.addEventListener('oasis:custom-avatar-changed', () => {
        if (state.backpackOpen) renderBackpackModal();
        if (state.petHubOpen) renderPetHubModal();
      });
      global.addEventListener('oasis:pet-roster-updated', () => {
        syncFloatingButtons();
        if (state.backpackOpen && state.backpackTab === 'pets') renderBackpackModal();
        if (state.petHubOpen && state.petHubTab === 'dashboard') renderPetHubModal();
      });
      global.addEventListener('keydown', ev => {
        if (!ev || ev.defaultPrevented) return;
        const tag = (ev.target && ev.target.tagName) ? String(ev.target.tagName).toUpperCase() : '';
        const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(ev.target && ev.target.isContentEditable);
        if (ev.key === 'Escape') {
          if (state.backpackOpen) {
            ev.stopPropagation();
            closeBackpack();
          } else if (state.petHubOpen) {
            ev.stopPropagation();
            closePetHub();
          }
          return;
        }
        if (!inInput && !ev.metaKey && !ev.ctrlKey && !ev.altKey && (ev.key === 'b' || ev.key === 'B')) {
          ev.preventDefault();
          ev.stopPropagation();
          toggleBackpack();
        }
      }, true);
    }

    const hookDioramaState = () => {
      const DS = global.DioramaState;
      if (!DS || typeof DS.on !== 'function' || DS._oasisBpSubscribed) return;
      DS._oasisBpSubscribed = true;
      DS.on('voucher:added', v => {
        if (v) {
          recordRewardDrop({
            dedupeKey: `voucher:${v.code || v.id || ''}`,
            kind: 'voucher',
            id: v.id || v.goodId || '',
            goodId: v.goodId || '',
            name: v.name || '实物好礼匿名兑换券',
            icon: v.icon || '🎁',
            rarity: 'SSR',
            count: 1,
            code: v.code || '',
            source: '👑 皇室兑奖圣殿',
          });
        }
      });
      DS.on('wardrobe:unlocked', info => {
        const oid = typeof info === 'string' ? info : (info && (info.outfitId || info.id));
        if (!oid) return;
        const ssrHit = LEGENDARY_SSR_OUTFIT_CATALOG.find(x => x.id === oid);
        if (ssrHit) {
          recordRewardDrop({
            dedupeKey: `outfit:${oid}`,
            kind: 'legendary_outfit',
            id: oid,
            outfitId: oid,
            name: ssrHit.nameZh,
            icon: ssrHit.icon,
            rarity: 'SSR',
            source: '👑 传说神装解锁',
          });
        }
      });
      DS.on('gacha:legendaryTicketChanged', payload => {
        if (payload && Number(payload.delta) > 0) {
          recordRewardDrop({
            dedupeKey: `ticket_delta_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            stackGroup: 'palace:legendary_pet_ticket',
            kind: 'legendary_pet_ticket',
            id: 'legendary_pet_ticket',
            goodId: 'legendary_pet_ticket',
            name: '📜 传说级 SR/SSR 宠物自制券',
            icon: '📜',
            rarity: 'SSR',
            count: Number(payload.delta) || 1,
            ownedQty: Number(payload.tickets) || undefined,
            source: '👑 皇室兑奖圣殿',
          });
        }
        syncFloatingButtons();
      });
      DS.on('economy:redeemed', () => {
        syncFloatingButtons();
        if (state.backpackOpen) renderBackpackModal();
      });
      DS.on('economy:mats', () => {
        if (state.backpackOpen && state.backpackTab === 'materials') renderBackpackModal();
      });
      DS.on('economy:points', () => {
        if (state.petHubOpen && state.petHubTab === 'dashboard') renderPetHubModal();
        if (state.backpackOpen) renderBackpackModal();
      });
      DS.on('i18n:changed', () => syncFloatingButtons());
    };

    hookDioramaState();

    const attachModalMutationObserver = () => {
      try {
        if (typeof MutationObserver === 'function' && typeof document !== 'undefined' && document.body && !state._bodyMo) {
          state._bodyMo = new MutationObserver(() => syncFloatingButtons());
          state._bodyMo.observe(document.body, { childList: true });
        }
      } catch (_) {}
    };

    if (typeof document !== 'undefined') {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
          ensureFloatingButtons();
          hookDioramaState();
          attachModalMutationObserver();
        });
      } else {
        ensureFloatingButtons();
        attachModalMutationObserver();
      }
    }

    if (!state.uiTickerId && typeof setInterval === 'function') {
      state.uiTickerId = setInterval(stepSpriteAnimationsAndBadges, 600);
      if (state.uiTickerId && typeof state.uiTickerId.unref === 'function') {
        state.uiTickerId.unref();
      }
    }
  }

  function init() {
    bindEventsOnce();
    ensureFloatingButtons();
    return OasisBackpackUI;
  }

  bindEventsOnce();

  const OasisBackpackUI = {
    NAME: MODULE_NAME,
    VERSION,
    BACKPACK_FAB_ID,
    BACKPACK_BADGE_ID,
    BACKPACK_OVERLAY_ID,
    PET_FAB_ID,
    PET_UNREAD_BADGE_ID,
    PET_OVERLAY_ID,
    LEGENDARY_SSR_OUTFIT_CATALOG,
    init,
    openBackpack,
    closeBackpack,
    toggleBackpack,
    isBackpackOpen: () => Boolean(state.backpackOpen),
    openPetHub,
    closePetHub,
    togglePetHub,
    isPetHubOpen: () => Boolean(state.petHubOpen),
    recordRewardDrop,
    recordGachaBatch,
    getRecentDrops: () => loadRecentDrops().slice(),
    getUnreadCount,
    clearUnreadCount,
    getUnseenPetIds,
    hasUnseenPets,
    markNewPetUnseen,
    clearUnseenPets,
    getAggregatedPets,
    getAggregatedVouchers,
    cleanCharacterOrPetNameLocal,
    syncFloatingButtons,
  };

  global.OasisBackpackUI = OasisBackpackUI;
  global.OasisModules = global.OasisModules || {};
  global.OasisModules.BackpackUI = OasisBackpackUI;
  global.OasisModules.OasisBackpackUI = OasisBackpackUI;
  if (typeof global.OasisModules.register === 'function') {
    try { global.OasisModules.register(MODULE_NAME, OasisBackpackUI); } catch (_) {}
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = OasisBackpackUI;
  }
})(typeof window !== 'undefined' ? window : globalThis);
