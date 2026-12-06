/* ============================================================================
 * 《绿洲 · 世界树（v22.0 极简清朗视觉减负版）》 2.5x/4K 超清同轴纸娃娃、团队IM在线与跨部资产复用引擎
 * File: scene_engine.js
 * Global Export: window.DioramaEngine
 * Owner: @scene-engine
 * ============================================================================ */
(function (global) {
  'use strict';

  function isMvpMode() {
    return global.OASIS_MVP_MODE !== false;
  }

  let sanctuaryMode = 'tree'; // 'tree' | 'bp_healing'
  let sanctuaryPrivacyMode = false;
  let sanctuaryPrivacyVisual = 0;

  function normalizeTreeVisualState(raw) {
    const s = String(raw || '').trim().toLowerCase();
    if (s === 'withered' || s === 'wilted' || s === 'ash' || s === 'burning' || s === 'overtime' || s === 'composite' || s === 'foggy') {
      return 'withered';
    }
    if (s === 'petrified' || s === 'frozen' || s === 'ice' || s === 'dormant') {
      return 'petrified';
    }
    return 'thriving';
  }

  function resolveSanctuaryTreeVisualState(stOpt) {
    const ov = global.__oasisTreeVisualOverride;
    if (typeof ov === 'string' && ov.trim() && ov.trim().toLowerCase() !== 'auto') {
      return normalizeTreeVisualState(ov);
    }
    const st = stOpt || getState();
    const raw = st?.treeState || st?.worldTreeState || st?.treeMode || 'thriving';
    return normalizeTreeVisualState(raw);
  }

  function setOasisTreeVisualState(rawState) {
    const ds = getDS();
    if (rawState == null || String(rawState).trim() === '' || String(rawState).trim().toLowerCase() === 'auto' || String(rawState).trim().toLowerCase() === 'reset') {
      global.__oasisTreeVisualOverride = null;
    } else {
      const nextVis = normalizeTreeVisualState(rawState);
      global.__oasisTreeVisualOverride = nextVis;
      try {
        if (ds && typeof ds.setTreeMode === 'function') {
          ds.setTreeMode(nextVis);
        } else if (ds && ds.state) {
          ds.state.treeMode = nextVis;
        }
      } catch (_) {}
      if (sanctuaryMode !== 'tree') {
        setOasisSanctuaryMode('tree', { closePicker: true, silent: true });
      }
    }
    const resolvedVis = resolveSanctuaryTreeVisualState();
    try { syncSanctuaryOverlayUI(); } catch (_) {}
    try {
      if (typeof global.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
        global.dispatchEvent(new CustomEvent('oasis:tree-visual-changed', { detail: { state: resolvedVis } }));
      }
    } catch (_) {}
    try {
      if (global.OasisBgmEngine && typeof global.OasisBgmEngine.syncToCurrentMap === 'function') {
        global.OasisBgmEngine.syncToCurrentMap();
      }
    } catch (_) {}
    return resolvedVis;
  }

  function getOasisTreeVisualState() {
    return resolveSanctuaryTreeVisualState();
  }

  function getOasisSanctuaryMode() {
    return sanctuaryMode === 'bp_healing' ? 'bp_healing' : 'tree';
  }

  function setOasisSanctuaryMode(mode, opts = {}) {
    const next = (mode === 'bp_healing' || mode === 'bp' || mode === 'healing' || mode === true) ? 'bp_healing' : 'tree';
    const prev = sanctuaryMode;
    sanctuaryMode = next;
    sanctuaryPrivacyMode = next === 'bp_healing';
    if (opts.closePicker !== false) {
      try { closeSanctuaryModePicker(); } catch (_) {}
    }
    invalidateEntitiesCache();

    const st = getState();
    if (st && st.currentMap === 'sanctuary') {
      player.waypoints = [];
      player.onArrive = null;
      pendingInteractEntity = null;
      if (next === 'bp_healing') {
        player.x = 0.500;
        player.y = 0.600;
        player.facing = 1;
        if (st.playerPos) { st.playerPos.x = 0.500; st.playerPos.y = 0.600; }
        if (!opts.silent && prev !== next) {
          spawnFloatText(0.500, 0.440, '🌙 已进入月光 BP 治愈神殿 · 仅自己可见，安心倾诉', '#C8D7F4');
        }
      } else if (prev === 'bp_healing') {
        const clamped = clampToMapWalkable('sanctuary', 0.500, 0.755, Boolean(st.astral));
        player.x = clamped.x;
        player.y = clamped.y;
        if (st.playerPos) { st.playerPos.x = clamped.x; st.playerPos.y = clamped.y; }
        if (!opts.silent) {
          spawnFloatText(0.500, 0.640, '🌳 已切回世界树与部门公告模式', '#86EFAC');
        }
      }
      try { updateCamera(0.016, 'sanctuary', true); } catch (_) {}
    }

    try { syncSanctuaryOverlayUI(); } catch (_) {}
    const ds = getDS();
    if (ds && typeof ds.emit === 'function') {
      try { ds.emit('sanctuary:modeChanged', { mode: sanctuaryMode, privateMode: sanctuaryPrivacyMode }); } catch (_) {}
    }
    return sanctuaryMode;
  }

  function setSanctuaryPrivacyMode(isPrivate) {
    setOasisSanctuaryMode(Boolean(isPrivate) ? 'bp_healing' : 'tree', { silent: true, closePicker: true });
    return sanctuaryPrivacyMode;
  }

  function getSanctuaryPrivacyMode() {
    return Boolean(sanctuaryPrivacyMode || sanctuaryMode === 'bp_healing');
  }

  function notifyHudUnlockForMap(mapId) {
    const hudUnlock = global.OasisHudUnlock;
    if (!hudUnlock || typeof hudUnlock.unlock !== 'function') return;
    try {
      if (mapId === 'plaza') {
        hudUnlock.unlock('friends');
        hudUnlock.unlock('wardrobe');
      } else if (mapId === 'sanctuary') {
        hudUnlock.unlock('worldtree');
      } else if (mapId === 'workshop' || mapId === 'neighbor') {
        hudUnlock.unlock('bag');
        hudUnlock.unlock('daily');
      } else if (mapId === 'palace' || mapId === 'gallery' || isGallerySubMap(mapId)) {
        hudUnlock.unlock('daily');
      }
    } catch (_) {}
  }

  function getSceneLang(dsOpt) {
    const i18n = global.OasisI18n;
    if (i18n && typeof i18n.getLang === 'function') {
      const l = String(i18n.getLang() || 'zh').trim().toLowerCase();
      if (l.startsWith('ja')) return 'ja';
      if (l.startsWith('en')) return 'en';
      return 'zh';
    }
    const d = dsOpt || getDS();
    if (d && typeof d.getLang === 'function') {
      const l = String(d.getLang() || 'zh').trim().toLowerCase();
      if (l.startsWith('ja')) return 'ja';
      if (l.startsWith('en')) return 'en';
    }
    return 'zh';
  }

  function triScene(zh, en, ja, langOpt) {
    const l = langOpt || getSceneLang();
    if (l === 'ja') return ja || en || zh;
    if (l === 'en') return en || zh;
    return zh;
  }

  function ensureDualPromptText(rawLabel, isEnOrLang = false, fallbackAction = '打开') {
    const curLang = typeof isEnOrLang === 'string'
      ? isEnOrLang
      : (isEnOrLang ? 'en' : getSceneLang());
    const isEn = curLang === 'en';
    const isJa = curLang === 'ja';
    let s = String(rawLabel || '').trim();
    if (!s) {
      return isEn
        ? 'Click or Press [E] to Open'
        : (isJa ? 'クリック / [E] で開く' : `点击或按 [E] ${fallbackAction}`);
    }
    if (isJa && /[\u4e00-\u9fff]/.test(s) && !/[\u3040-\u30ff]/.test(s) && global.OasisI18n && typeof global.OasisI18n.translateRuntimeText === 'function') {
      try { s = global.OasisI18n.translateRuntimeText(s, 'ja'); } catch (_) {}
    }
    if (s.includes('[E]')) return s;
    if (/点我/.test(s)) {
      return s.replace(/点我/g, '点击或按 [E] ');
    }
    if (/クリック/.test(s)) {
      return s.replace(/クリック/, 'クリック / [E]');
    }
    if (/Click/i.test(s)) {
      return s.replace(/Click/i, 'Click or [E]');
    }
    if (isJa) return `${s} · クリック / [E]`;
    return isEn ? `${s} · Click or [E]` : `${s} · 点击或按 [E] ${fallbackAction}`;
  }

  // --------------------------------------------------------------------------
  // 0B. v32.6 4 MEGA COUNTRY OFFICE WINGS (CN / US / SG / JP — 80 SEATS EACH = 320 TOTAL!)
  // --------------------------------------------------------------------------
  const COUNTRY_WING_STORAGE_KEY = 'oasis_country_wing_v32';
  const COUNTRY_WINGS_4 = Object.freeze({
    cn: Object.freeze({
      id: 'cn',
      codePrefix: 'CN',
      zoneLegacy: 'zone_1',
      bgKey: 'studio_cn',
      bg: 'maps/map_studio_cn.webp?v=32.1',
      flag: '🇨🇳',
      nameZh: '中国工区',
      styleZh: '新中式竹韵阳光',
      fullZh: '🇨🇳 中国工区 · 新中式竹韵阳光',
      nameEn: 'China Hub',
      styleEn: 'Sunlit Bamboo Courtyard',
      fullEn: '🇨🇳 China Hub · Sunlit Bamboo Courtyard',
      nameJa: '中国オフィス',
      styleJa: '新中式・竹林サンライト',
      fullJa: '🇨🇳 中国オフィス・竹林サンライト',
      accent: '#F59E0B',
    }),
    us: Object.freeze({
      id: 'us',
      codePrefix: 'US',
      zoneLegacy: 'zone_2',
      bgKey: 'studio_us',
      bg: 'maps/map_studio_us.webp?v=32.1',
      flag: '🇺🇸',
      nameZh: '美国工区',
      styleZh: '硅谷红砖工业风',
      fullZh: '🇺🇸 美国工区 · 硅谷红砖工业风',
      nameEn: 'US Hub',
      styleEn: 'Silicon Valley Brick Loft',
      fullEn: '🇺🇸 US Hub · Silicon Valley Brick Loft',
      nameJa: '米国オフィス',
      styleJa: 'シリコンバレー赤レンガ風',
      fullJa: '🇺🇸 米国オフィス・赤レンガロフト',
      accent: '#3B82F6',
    }),
    sg: Object.freeze({
      id: 'sg',
      codePrefix: 'SG',
      zoneLegacy: 'zone_3',
      bgKey: 'studio_sg',
      bg: 'maps/map_studio_sg.webp?v=32.1',
      flag: '🇸🇬',
      nameZh: '新加坡工区',
      styleZh: '热带花园露台',
      fullZh: '🇸🇬 新加坡工区 · 热带花园露台',
      nameEn: 'Singapore Hub',
      styleEn: 'Tropical Garden Terrace',
      fullEn: '🇸🇬 Singapore Hub · Tropical Garden Terrace',
      nameJa: 'シンガポールオフィス',
      styleJa: 'トロピカルガーデンテラス',
      fullJa: '🇸🇬 シンガポールオフィス・ガーデンテラス',
      accent: '#10B981',
    }),
    jp: Object.freeze({
      id: 'jp',
      codePrefix: 'JP',
      zoneLegacy: 'zone_4',
      bgKey: 'studio_jp',
      bg: 'maps/map_studio_jp.webp?v=32.1',
      flag: '🇯🇵',
      nameZh: '日本工区',
      styleZh: '侘寂原木樱庭',
      fullZh: '🇯🇵 日本工区 · 侘寂原木樱庭',
      nameEn: 'Japan Hub',
      styleEn: 'Wabi-Sabi Sakura Timber',
      fullEn: '🇯🇵 Japan Hub · Wabi-Sabi Sakura Timber',
      nameJa: '日本オフィス',
      styleJa: '侘び寂び桜と木の温もり',
      fullJa: '🇯🇵 日本オフィス・桜と木のホール',
      accent: '#F472B6',
    }),
  });
  const COUNTRY_WING_LIST = Object.freeze([
    COUNTRY_WINGS_4.cn,
    COUNTRY_WINGS_4.us,
    COUNTRY_WINGS_4.sg,
    COUNTRY_WINGS_4.jp,
  ]);
  const COURTYARD_CTRL_ID = 'oasis-courtyard-ctrl';
  const COURTYARD_CTRL_COLLAPSED_KEY = 'oasis_courtyard_ctrl_collapsed_v2';
  const SANCTUARY_CTRL_COLLAPSED_KEY = 'oasis_sanctuary_ctrl_collapsed_v1';
  const SKILL_GARDEN_CTRL_ID = 'oasis-skill-garden-ctrl';
  const SKILL_GARDEN_CTRL_COLLAPSED_KEY = 'oasis_skill_garden_ctrl_collapsed_v1';

  // v33.5 Panoramic Skill Garden Plaza (`1720x960` = exact 1.25x 16:9 so 0.95x & 0.85x stay zero-black-bars!)
  const SKILL_PLAZA_WORLD_W = 1720;
  const SKILL_PLAZA_WORLD_H = 960;
  const FALLBACK_SKILL_ROLE_ZONES = Object.freeze({
    synclub:  Object.freeze({ id: 'synclub',  icon: '🤖', labelZh: 'SynClub 菜园',  labelEn: 'SynClub Garden',  labelJa: 'SynClub 菜園',  shortZh: 'SynClub',  accent: '#0F766E' }),
    gravity:  Object.freeze({ id: 'gravity',  icon: '🌌', labelZh: 'Gravity 菜园',  labelEn: 'Gravity Garden',  labelJa: 'Gravity 菜園',  shortZh: 'Gravity',  accent: '#4F46E5' }),
    mediago:  Object.freeze({ id: 'mediago',  icon: '📣', labelZh: 'MediaGo 菜园',  labelEn: 'MediaGo Garden',  labelJa: 'MediaGo 菜園',  shortZh: 'MediaGo',  accent: '#D97706' }),
    inapp:    Object.freeze({ id: 'inapp',    icon: '📱', labelZh: 'InApp 菜园',    labelEn: 'InApp Garden',    labelJa: 'InApp 菜園',    shortZh: 'InApp',    accent: '#0284C7' }),
    facemoji: Object.freeze({ id: 'facemoji', icon: '🎭', labelZh: 'Facemoji 菜园', labelEn: 'Facemoji Garden', labelJa: 'Facemoji 菜園', shortZh: 'Facemoji', accent: '#DB2777' }),
    simeji:   Object.freeze({ id: 'simeji',   icon: '🍄', labelZh: 'Simeji 菜园',   labelEn: 'Simeji Garden',   labelJa: 'Simeji 菜園',   shortZh: 'Simeji',   accent: '#EA580C' }),
    voiskey:  Object.freeze({ id: 'voiskey',  icon: '🎙️', labelZh: 'Voiskey 菜园',  labelEn: 'Voiskey Garden',  labelJa: 'Voiskey 菜園',  shortZh: 'Voiskey',  accent: '#7C3AED' }),
  });
  const FALLBACK_SKILL_GARDEN_MAPS = Object.freeze({
    cn: Object.freeze({ id: 'cn', flag: '🇨🇳', labelZh: '中国 · 青绿梯田园', labelEn: 'China · Emerald Terrace', labelJa: '中国・青緑段々菜園', shortZh: '🇨🇳 青绿梯田', shortEn: '🇨🇳 Emerald Terrace', shortJa: '🇨🇳 青緑梯田', bgKey: 'skill_garden_cn', bg: 'maps/map_skill_garden_cn.webp?v=33.6', fallbackBgKey: 'dept_farm_07', accent: '#0F766E' }),
    us: Object.freeze({ id: 'us', flag: '🇺🇸', labelZh: '美国 · 阳光果庄园', labelEn: 'US · Sunlit Orchard', labelJa: '米国・陽光フルーツ農園', shortZh: '🇺🇸 阳光果庄', shortEn: '🇺🇸 Sunlit Orchard', shortJa: '🇺🇸 陽光果樹園', bgKey: 'skill_garden_us', bg: 'maps/map_skill_garden_us.webp?v=33.6', fallbackBgKey: 'dept_farm_08', accent: '#D97706' }),
    sg: Object.freeze({ id: 'sg', flag: '🇸🇬', labelZh: '新加坡 · 热带花田', labelEn: 'Singapore · Tropical Bloom', labelJa: 'シンガポール・熱帯花畑', shortZh: '🇸🇬 热带花田', shortEn: '🇸🇬 Tropical Bloom', shortJa: '🇸🇬 熱帯花畑', bgKey: 'skill_garden_sg', bg: 'maps/map_skill_garden_sg.webp?v=33.6', fallbackBgKey: 'dept_farm_01', accent: '#059669' }),
    jp: Object.freeze({ id: 'jp', flag: '🇯🇵', labelZh: '日本 · 樱木森田园', labelEn: 'Japan · Sakura Timber', labelJa: '日本・桜木森の菜園', shortZh: '🇯🇵 樱木森田', shortEn: '🇯🇵 Sakura Timber', shortJa: '🇯🇵 桜木森田', bgKey: 'skill_garden_jp', bg: 'maps/map_skill_garden_jp.webp?v=33.6', fallbackBgKey: 'dept_farm_11', accent: '#DB2777' }),
  });
  const SKILL_GARDEN_MAP_ORDER = Object.freeze(['cn', 'us', 'sg', 'jp']);

  // v34.0 Each Skill Plaza archway (business line) owns a unique hand-painted garden;
  // the CN/US/SG/JP toggle becomes an atmosphere grade on top of that garden.
  const ROLE_GARDEN_THEMES = Object.freeze({
    synclub:  Object.freeze({ bgKey: 'skill_garden_role_synclub',  bg: 'maps/map_skill_garden_role_synclub.webp?v=34.0',  motes: 'firefly', moteColor: '153, 246, 228' }),
    gravity:  Object.freeze({ bgKey: 'skill_garden_role_gravity',  bg: 'maps/map_skill_garden_role_gravity.webp?v=34.0',  motes: 'star',    moteColor: '199, 210, 254' }),
    mediago:  Object.freeze({ bgKey: 'skill_garden_role_mediago',  bg: 'maps/map_skill_garden_role_mediago.webp?v=34.0',  motes: 'dust',    moteColor: '253, 230, 138' }),
    inapp:    Object.freeze({ bgKey: 'skill_garden_role_inapp',    bg: 'maps/map_skill_garden_role_inapp.webp?v=34.0',    motes: 'sparkle', moteColor: '186, 230, 253' }),
    facemoji: Object.freeze({ bgKey: 'skill_garden_role_facemoji', bg: 'maps/map_skill_garden_role_facemoji.webp?v=34.0', motes: 'petal',   moteColor: '251, 207, 232' }),
    simeji:   Object.freeze({ bgKey: 'skill_garden_role_simeji',   bg: 'maps/map_skill_garden_role_simeji.webp?v=34.0',   motes: 'leaf',    moteColor: '251, 146, 60' }),
    voiskey:  Object.freeze({ bgKey: 'skill_garden_role_voiskey',  bg: 'maps/map_skill_garden_role_voiskey.webp?v=34.0',  motes: 'note',    moteColor: '221, 214, 254' }),
  });
  // Country atmosphere grades: soft-light wash + sky gradient (subtle, keeps plots readable)
  const GARDEN_COUNTRY_GRADES = Object.freeze({
    cn: Object.freeze({ wash: 'rgba(167, 243, 208, 0.16)', top: 'rgba(236, 253, 245, 0.22)', bottom: 'rgba(6, 78, 59, 0.10)' }),
    us: Object.freeze({ wash: 'rgba(253, 186, 116, 0.18)', top: 'rgba(255, 237, 213, 0.20)', bottom: 'rgba(124, 45, 18, 0.10)' }),
    sg: Object.freeze({ wash: 'rgba(110, 231, 183, 0.14)', top: 'rgba(204, 251, 241, 0.18)', bottom: 'rgba(19, 78, 74, 0.10)' }),
    jp: Object.freeze({ wash: 'rgba(249, 168, 212, 0.18)', top: 'rgba(253, 242, 248, 0.22)', bottom: 'rgba(80, 7, 36, 0.12)' }),
  });

  function getRoleGardenTheme(roleZone) {
    return ROLE_GARDEN_THEMES[String(roleZone || '').toLowerCase()] || null;
  }

  const gardenMotes = [];
  function drawSkillGardenAtmosphere(ctx, zone, w, h, t) {
    if (!ctx || !zone) return;
    const grade = GARDEN_COUNTRY_GRADES[zone.gardenMap] || GARDEN_COUNTRY_GRADES.cn;
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = grade.wash;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, grade.top);
    sky.addColorStop(0.32, 'rgba(255, 255, 255, 0)');
    sky.addColorStop(0.82, 'rgba(255, 255, 255, 0)');
    sky.addColorStop(1, grade.bottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    const theme = getRoleGardenTheme(zone.roleZone);
    if (theme) {
      if (gardenMotes.length < 26) {
        for (let i = gardenMotes.length; i < 26; i++) {
          gardenMotes.push({ x: Math.random(), y: Math.random(), s: 0.6 + Math.random() * 0.9, p: Math.random() * Math.PI * 2, v: 0.004 + Math.random() * 0.01 });
        }
      }
      const kind = theme.motes;
      const rgb = theme.moteColor;
      for (const m of gardenMotes) {
        const fall = (kind === 'petal' || kind === 'leaf');
        const rise = (kind === 'firefly' || kind === 'note' || kind === 'dust');
        const yy = fall ? ((m.y + t * m.v) % 1) : rise ? (1 - ((m.y + t * m.v * 0.6) % 1)) : m.y;
        const xx = (m.x + Math.sin(t * 0.6 + m.p) * 0.012 + 1) % 1;
        const px = xx * w;
        const py = yy * h;
        const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.6 + m.p));
        ctx.globalAlpha = 0.55 * tw;
        if (kind === 'petal' || kind === 'leaf') {
          ctx.fillStyle = `rgba(${rgb}, 0.9)`;
          ctx.beginPath();
          ctx.ellipse(px, py, 4.2 * m.s, 2.2 * m.s, t * 1.4 + m.p, 0, Math.PI * 2);
          ctx.fill();
        } else if (kind === 'note') {
          ctx.fillStyle = `rgba(${rgb}, 0.95)`;
          ctx.font = `${Math.round(11 + 6 * m.s)}px serif`;
          ctx.fillText(m.p > 3 ? '♪' : '♫', px, py);
        } else {
          const r = (kind === 'star' || kind === 'sparkle' ? 1.6 : 2.2) * m.s;
          const g = ctx.createRadialGradient(px, py, 0, px, py, r * 4);
          g.addColorStop(0, `rgba(${rgb}, 0.95)`);
          g.addColorStop(1, `rgba(${rgb}, 0)`);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, r * 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function getActiveSkillGardenZone(dsOpt, stOpt) {
    const ds = dsOpt || getDS();
    const st = stOpt || getState();
    if (ds && typeof ds.getSkillGardenZone === 'function') {
      try {
        const z = ds.getSkillGardenZone();
        if (z && z.roleZone && z.gardenMap) {
          const roleMeta = z.roleMeta || (ds.SKILL_ROLE_ZONES && ds.SKILL_ROLE_ZONES[z.roleZone]) || FALLBACK_SKILL_ROLE_ZONES[z.roleZone] || FALLBACK_SKILL_ROLE_ZONES.prodbuilder;
          const mapMeta = z.mapMeta || (ds.SKILL_GARDEN_MAPS && ds.SKILL_GARDEN_MAPS[z.gardenMap]) || FALLBACK_SKILL_GARDEN_MAPS[z.gardenMap] || FALLBACK_SKILL_GARDEN_MAPS.cn;
          return {
            ...z,
            roleMeta,
            mapMeta,
            labelZh: z.labelZh || `${roleMeta.icon} ${roleMeta.shortZh || roleMeta.labelZh} · ${mapMeta.shortZh}`,
            fullLabelZh: z.fullLabelZh || `${roleMeta.icon} ${roleMeta.labelZh} · ${mapMeta.labelZh}`,
          };
        }
      } catch (_) {}
    }
    const rawRole = String(st?.skillRoleZone || st?.myDeptId || 'synclub').toLowerCase().replace(/[\s_-]+/g, '');
    const roleZone = FALLBACK_SKILL_ROLE_ZONES[rawRole]
      ? rawRole
      : (rawRole.includes('gravity') ? 'gravity'
        : rawRole.includes('mediago') || rawRole.includes('biz') ? 'mediago'
        : rawRole.includes('inapp') ? 'inapp'
        : rawRole.includes('facemoji') || rawRole.includes('prod') ? 'facemoji'
        : rawRole.includes('simeji') ? 'simeji'
        : rawRole.includes('voiskey') || rawRole.includes('arch') ? 'voiskey'
        : 'synclub');
    const rawMap = String(st?.skillGardenMap || st?.countryWing || 'cn').toLowerCase();
    const gardenMap = FALLBACK_SKILL_GARDEN_MAPS[rawMap] ? rawMap : 'cn';
    const roleMeta = FALLBACK_SKILL_ROLE_ZONES[roleZone];
    const mapMeta = FALLBACK_SKILL_GARDEN_MAPS[gardenMap];
    return {
      roleZone,
      gardenMap,
      zoneKey: `${roleZone}:${gardenMap}`,
      roleMeta,
      mapMeta,
      labelZh: `${roleMeta.icon} ${roleMeta.shortZh} · ${mapMeta.shortZh}`,
      fullLabelZh: `${roleMeta.icon} ${roleMeta.labelZh} · ${mapMeta.labelZh}`,
      labelEn: `${roleMeta.icon} ${roleMeta.labelEn} · ${mapMeta.shortEn}`,
      labelJa: `${roleMeta.icon} ${roleMeta.labelJa} · ${mapMeta.shortJa}`,
    };
  }

  function getAdjacentSkillGardenMaps(gardenMapId) {
    const idx = Math.max(0, SKILL_GARDEN_MAP_ORDER.indexOf(gardenMapId || 'cn'));
    const prevId = SKILL_GARDEN_MAP_ORDER[(idx + SKILL_GARDEN_MAP_ORDER.length - 1) % SKILL_GARDEN_MAP_ORDER.length];
    const nextId = SKILL_GARDEN_MAP_ORDER[(idx + 1) % SKILL_GARDEN_MAP_ORDER.length];
    const ds = getDS();
    const mapDict = (ds && ds.SKILL_GARDEN_MAPS) || FALLBACK_SKILL_GARDEN_MAPS;
    return {
      prevMap: mapDict[prevId] || FALLBACK_SKILL_GARDEN_MAPS[prevId],
      nextMap: mapDict[nextId] || FALLBACK_SKILL_GARDEN_MAPS[nextId],
    };
  }

  function syncSkillGardenMapMeta(dsOpt, stOpt) {
    const ds = dsOpt || getDS();
    const st = stOpt || getState();
    if (!ds || !ds.MAPS) return null;
    const z = getActiveSkillGardenZone(ds, st);
    const { roleMeta, mapMeta } = z;
    const roleTheme = getRoleGardenTheme(z.roleZone);
    const zoneBg = (roleTheme && roleTheme.bg) || mapMeta.bg;
    if (ds.MAPS.workshop) {
      ds.MAPS.workshop.bg = zoneBg;
      ds.MAPS.workshop.icon = roleMeta.icon || '🌾';
      ds.MAPS.workshop.shortZh = `${roleMeta.shortZh || roleMeta.labelZh} · ${mapMeta.shortZh}`;
      ds.MAPS.workshop.shortEn = `${roleMeta.labelEn} · ${mapMeta.shortEn}`;
      ds.MAPS.workshop.shortJa = `${roleMeta.labelJa} · ${mapMeta.shortJa}`;
      ds.MAPS.workshop.titleZh = `${roleMeta.icon} ${roleMeta.labelZh} · ${mapMeta.labelZh}`;
      ds.MAPS.workshop.titleEn = `${roleMeta.icon} ${roleMeta.labelEn} · ${mapMeta.labelEn}`;
      ds.MAPS.workshop.titleJa = `${roleMeta.icon} ${roleMeta.labelJa} · ${mapMeta.labelJa}`;
    }
    if (ds.MAPS.neighbor) {
      ds.MAPS.neighbor.bg = zoneBg;
      ds.MAPS.neighbor.icon = mapMeta.flag || '🌾';
      ds.MAPS.neighbor.shortZh = `${roleMeta.shortZh || roleMeta.labelZh} · ${mapMeta.shortZh}`;
      ds.MAPS.neighbor.shortEn = `${roleMeta.labelEn} · ${mapMeta.shortEn}`;
      ds.MAPS.neighbor.titleZh = `${roleMeta.icon} ${roleMeta.labelZh} · ${mapMeta.labelZh}（匿名串门田园）`;
      ds.MAPS.neighbor.titleEn = `${roleMeta.icon} ${roleMeta.labelEn} · ${mapMeta.labelEn}`;
    }
    return z;
  }

  // v32.6 2.58x Expanded Panoramic Country Courtyards (`2200x1240` world area vs `1376x768` = 2.58x!)
  const COURTYARD_WORLD_W = 2200;
  const COURTYARD_WORLD_H = 1240;
  // v33.1 2.0x Panoramic Royal Starlight Palace Hall (`2752x1536` world dimensions!)
  const PALACE_WORLD_W = 2752;
  const PALACE_WORLD_H = 1536;
  const COURTYARD_THEMES_4 = Object.freeze({
    cn: Object.freeze({
      id: 'cn',
      flag: '🇨🇳',
      icon: '🏔️',
      bgKey: 'courtyard_cn',
      bg: 'maps/map_courtyard_cn.webp?v=33.0',
      accent: '#0F766E',
      polaroidCalib: Object.freeze({ x: 0.844, y: 0.282, skewY: 0.44, skewX: 0.0, w: 132, h: 92 }),
      vfxType: 'ink_mist',
      portalLabelZh: '🏔️ 水墨山水庭院 · 后花园',
      portalLabelEn: '🏔️ Ink-Wash Courtyard',
      portalLabelJa: '🏔️ 水墨山水庭園・後庭園',
      shortZh: '🇨🇳 水墨山水庭院',
      shortEn: '🇨🇳 Ink-Wash Courtyard',
      shortJa: '🇨🇳 水墨山水庭園',
      pillShortZh: '🏔️ 水墨庭院',
      pillShortEn: '🏔️ Ink Courtyard',
      pillShortJa: '🏔️ 水墨庭園',
      titleZh: '🇨🇳 中国 · 水墨山水庭院（匿名朋友圈）',
      titleEn: '🇨🇳 China · Ink-Wash Courtyard (Moments)',
      titleJa: '🇨🇳 中国・水墨山水庭園（匿名モーメンツ）',
      subtitleZh: '青绿远山 · 飞瀑荷塘 · 逛匿名朋友圈、偶遇大圣或用留声机点歌',
      subtitleEn: 'Grand Ink-Wash Garden · Anonymous Moments, Daily Cameo & Vinyl Gramophone',
      subtitleJa: '青緑水墨の庭園 · 匿名モーメンツ、目玉キャラ、蓄音機ジュークボックス',
      boardPos: Object.freeze({ x: 0.845, y: 0.310, standX: 0.755, standY: 0.465, r: 0.105 }),
      cameoPos: Object.freeze({ x: 0.555, y: 0.655, standX: 0.625, standY: 0.680, r: 0.095 }),
      gramophonePos: Object.freeze({ x: 0.285, y: 0.595, standX: 0.355, standY: 0.635, r: 0.088 }),
      returnPortal: Object.freeze({ x: 0.780, y: 0.805, standX: 0.685, standY: 0.740, r: 0.085 }),
      defaultSpawn: Object.freeze({ x: 0.665, y: 0.715 }),
      walkBounds: Object.freeze({ minX: 0.080, maxX: 0.920, minY: 0.260, maxY: 0.900 }),
    }),
    us: Object.freeze({
      id: 'us',
      flag: '🇺🇸',
      icon: '🌅',
      bgKey: 'courtyard_us',
      bg: 'maps/map_courtyard_us.webp?v=33.0',
      accent: '#EA580C',
      polaroidCalib: Object.freeze({ x: 0.771, y: 0.278, skewY: 0.43, skewX: 0.0, w: 124, h: 88 }),
      vfxType: 'california_sunset',
      portalLabelZh: '🌅 加州落日庭院 · 后花园',
      portalLabelEn: '🌅 California Sunset Courtyard',
      portalLabelJa: '🌅 カリフォルニア夕日庭園・後庭園',
      shortZh: '🇺🇸 加州落日庭院',
      shortEn: '🇺🇸 CA Sunset Courtyard',
      shortJa: '🇺🇸 カリフォルニア夕日庭園',
      pillShortZh: '🌅 落日庭院',
      pillShortEn: '🌅 Sunset Courtyard',
      pillShortJa: '🌅 夕日の庭園',
      titleZh: '🇺🇸 美国 · 加州落日庭院（匿名朋友圈）',
      titleEn: '🇺🇸 US · California Sunset Courtyard (Moments)',
      titleJa: '🇺🇸 米国・カリフォルニア夕日庭園（匿名モーメンツ）',
      subtitleZh: '太平洋橘子海晚霞 · 篝火红木露台 · 逛匿名朋友圈、彩蛋与留声机点歌',
      subtitleEn: 'Pacific Golden-Hour Terrace · Anonymous Moments, Cameo & Vinyl Gramophone',
      subtitleJa: '太平洋のサンセットテラス · 匿名モーメンツ、目玉キャラ、蓄音機選曲',
      boardPos: Object.freeze({ x: 0.770, y: 0.335, standX: 0.690, standY: 0.445, r: 0.105 }),
      cameoPos: Object.freeze({ x: 0.505, y: 0.565, standX: 0.575, standY: 0.605, r: 0.095 }),
      gramophonePos: Object.freeze({ x: 0.275, y: 0.445, standX: 0.340, standY: 0.490, r: 0.088 }),
      returnPortal: Object.freeze({ x: 0.825, y: 0.775, standX: 0.715, standY: 0.715, r: 0.085 }),
      defaultSpawn: Object.freeze({ x: 0.685, y: 0.685 }),
      walkBounds: Object.freeze({ minX: 0.080, maxX: 0.920, minY: 0.260, maxY: 0.900 }),
    }),
    sg: Object.freeze({
      id: 'sg',
      flag: '🇸🇬',
      icon: '🦁',
      bgKey: 'courtyard_sg',
      bg: 'maps/map_courtyard_sg.webp?v=33.0',
      accent: '#059669',
      polaroidCalib: Object.freeze({ x: 0.816, y: 0.395, skewY: 0.20, skewX: 0.0, w: 102, h: 72 }),
      vfxType: 'merlion_spray',
      portalLabelZh: '🦁 花园城市狮城庭院 · 后花园',
      portalLabelEn: '🦁 Merlion Garden Courtyard',
      portalLabelJa: '🦁 マーライオン庭園・後庭園',
      shortZh: '🇸🇬 花园城市狮城庭院',
      shortEn: '🇸🇬 Merlion Courtyard',
      shortJa: '🇸🇬 マーライオン庭園',
      pillShortZh: '🦁 狮城庭院',
      pillShortEn: '🦁 Merlion Courtyard',
      pillShortJa: '🦁 マーライオン庭園',
      titleZh: '🇸🇬 新加坡 · 花园城市狮城庭院（匿名朋友圈）',
      titleEn: '🇸🇬 Singapore · Merlion Courtyard (Moments)',
      titleJa: '🇸🇬 シンガポール・マーライオン庭園（匿名モーメンツ）',
      subtitleZh: '鱼尾狮喷泉泻湖 · 娘惹花砖长廊 · 逛匿名朋友圈、彩蛋与留声机点歌',
      subtitleEn: 'Merlion Lagoon & Peranakan Terrace · Anonymous Moments, Cameo & Gramophone',
      subtitleJa: 'マーライオン池とプラナカン回廊 · 匿名モーメンツ、目玉キャラ、蓄音機選曲',
      boardPos: Object.freeze({ x: 0.825, y: 0.405, standX: 0.740, standY: 0.515, r: 0.105 }),
      cameoPos: Object.freeze({ x: 0.585, y: 0.645, standX: 0.655, standY: 0.675, r: 0.095 }),
      gramophonePos: Object.freeze({ x: 0.205, y: 0.515, standX: 0.265, standY: 0.555, r: 0.088 }),
      returnPortal: Object.freeze({ x: 0.825, y: 0.790, standX: 0.725, standY: 0.725, r: 0.085 }),
      defaultSpawn: Object.freeze({ x: 0.700, y: 0.700 }),
      walkBounds: Object.freeze({ minX: 0.080, maxX: 0.920, minY: 0.260, maxY: 0.900 }),
    }),
    jp: Object.freeze({
      id: 'jp',
      flag: '🇯🇵',
      icon: '🌸',
      bgKey: 'courtyard_jp',
      bg: 'maps/map_courtyard_jp.webp?v=33.0',
      accent: '#DB2777',
      polaroidCalib: Object.freeze({ x: 0.873, y: 0.236, skewY: 0.44, skewX: 0.0, w: 112, h: 80 }),
      vfxType: 'sakura_petals',
      portalLabelZh: '🌸 樱花庭院 · 后花园',
      portalLabelEn: '🌸 Sakura Courtyard',
      portalLabelJa: '🌸 桜の庭園・後庭園',
      shortZh: '🇯🇵 樱花庭院',
      shortEn: '🇯🇵 Sakura Courtyard',
      shortJa: '🇯🇵 桜の枯山水庭園',
      pillShortZh: '🌸 樱花庭院',
      pillShortEn: '🌸 Sakura Courtyard',
      pillShortJa: '🌸 桜の庭園',
      titleZh: '🇯🇵 日本 · 樱花庭院（匿名朋友圈）',
      titleEn: '🇯🇵 Japan · Sakura Zen Courtyard (Moments)',
      titleJa: '🇯🇵 日本・桜の枯山水庭園（匿名モーメンツ）',
      subtitleZh: '京都垂枝粉樱 · 枯山水与朱红拱桥 · 逛匿名朋友圈、偶遇五条悟与留声机点歌',
      subtitleEn: 'Grand Kyoto Sakura Estate · Anonymous Moments, Gojo Cameo & Vinyl Gramophone',
      subtitleJa: '枝垂れ桜と枯山水の庭園 · 匿名モーメンツ、目玉キャラ、蓄音機選曲',
      boardPos: Object.freeze({ x: 0.865, y: 0.245, standX: 0.790, standY: 0.365, r: 0.105 }),
      cameoPos: Object.freeze({ x: 0.435, y: 0.565, standX: 0.510, standY: 0.605, r: 0.095 }),
      gramophonePos: Object.freeze({ x: 0.245, y: 0.475, standX: 0.305, standY: 0.525, r: 0.088 }),
      returnPortal: Object.freeze({ x: 0.815, y: 0.765, standX: 0.700, standY: 0.705, r: 0.085 }),
      defaultSpawn: Object.freeze({ x: 0.655, y: 0.675 }),
      walkBounds: Object.freeze({ minX: 0.080, maxX: 0.920, minY: 0.240, maxY: 0.900 }),
    }),
  });

  function getCourtyardThemeMeta(wingOrNull, stOpt) {
    const wMeta = getCountryWingMeta(wingOrNull, stOpt);
    return COURTYARD_THEMES_4[wMeta.id] || COURTYARD_THEMES_4.cn;
  }

  function syncCourtyardMapMeta(ds, st) {
    if (!ds || !ds.MAPS) return;
    const ct = getCourtyardThemeMeta(null, st);
    const wingMeta = getCountryWingMeta(null, st);
    ds.MAPS.courtyard = {
      id: 'courtyard',
      bg: ct.bg,
      icon: ct.icon,
      shortZh: ct.shortZh,
      shortEn: ct.shortEn,
      shortJa: ct.shortJa,
      titleZh: ct.titleZh,
      titleEn: ct.titleEn,
      titleJa: ct.titleJa,
      subtitleZh: ct.subtitleZh,
      subtitleEn: ct.subtitleEn,
      subtitleJa: ct.subtitleJa,
      boardPos: { ...ct.boardPos },
      cameoPos: { ...ct.cameoPos },
      gramophonePos: { ...ct.gramophonePos },
      defaultSpawn: { ...ct.defaultSpawn },
      walkBounds: { ...ct.walkBounds },
      portals: [
        {
          id: 'portal_courtyard_to_studio',
          to: 'studio',
          dir: 'E',
          x: ct.returnPortal.x,
          y: ct.returnPortal.y,
          standX: ct.returnPortal.standX,
          standY: ct.returnPortal.standY,
          r: ct.returnPortal.r,
          targetSpawn: { x: 0.145, y: 0.520 },
          labelZh: `🏢 回${wingMeta.nameZh}`,
          labelEn: `🏢 Back to ${wingMeta.nameEn}`,
          labelJa: `🏢 ${wingMeta.nameJa || wingMeta.nameEn}へ戻る`,
          color: ct.accent,
          vfx: 'return_arch',
        },
      ],
    };
  }
  const MEGA_80_DESKS_CACHE = Object.create(null);
  let activeCountryWingCache = '';
  let settingCountryWingGuard = false;

  function tScene(key, fallbackZh, fallbackEn, fallbackJa) {
    const i18n = global.OasisI18n;
    const lang = getSceneLang();
    if (i18n && typeof i18n.t === 'function') {
      try {
        const res = i18n.t(key);
        if (typeof res === 'string' && res.trim() && res !== key) return res;
      } catch (_) {}
    }
    if (lang === 'ja' && fallbackJa) return fallbackJa;
    if (lang === 'en' && fallbackEn) return fallbackEn;
    if (lang !== 'zh' && i18n && typeof i18n.translateRuntimeText === 'function') {
      return i18n.translateRuntimeText(fallbackZh, lang);
    }
    return fallbackZh;
  }

  function normalizeCountryWing(raw) {
    if (raw && typeof raw === 'object') {
      raw = raw.wingId || raw.countryWing || raw.id || (typeof raw.wing === 'string' ? raw.wing : raw.wing?.id) || '';
    }
    if (raw === 1 || raw === '1') return 'cn';
    if (raw === 2 || raw === '2') return 'us';
    if (raw === 3 || raw === '3') return 'sg';
    if (raw === 4 || raw === '4') return 'jp';
    const s = String(raw || '').trim().toLowerCase();
    if (s === 'cn' || s === 'china' || s === 'studio_cn' || s === 'zone_1' || s === 'wing1' || s === 'studio') return 'cn';
    if (s === 'us' || s === 'usa' || s === 'america' || s === 'studio_us' || s === 'zone_2' || s === 'wing2' || s === 'studio_wing2') return 'us';
    if (s === 'sg' || s === 'singapore' || s === 'studio_sg' || s === 'zone_3' || s === 'wing3' || s === 'studio_wing3') return 'sg';
    if (s === 'jp' || s === 'japan' || s === 'studio_jp' || s === 'zone_4' || s === 'wing4' || s === 'studio_wing4') return 'jp';
    return 'cn';
  }

  function getCountryWing(stOpt) {
    const st = stOpt || getState();
    if (st && st.countryWing != null && String(st.countryWing).trim() !== '') {
      activeCountryWingCache = normalizeCountryWing(st.countryWing);
      return activeCountryWingCache;
    }
    if (activeCountryWingCache && COUNTRY_WINGS_4[activeCountryWingCache]) {
      return activeCountryWingCache;
    }
    try {
      if (typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem(COUNTRY_WING_STORAGE_KEY);
        if (saved && saved.trim()) {
          activeCountryWingCache = normalizeCountryWing(saved);
          return activeCountryWingCache;
        }
      }
    } catch (_) {}
    if (st && st.studioZone != null) {
      activeCountryWingCache = normalizeCountryWing(st.studioZone);
      return activeCountryWingCache;
    }
    activeCountryWingCache = 'cn';
    return 'cn';
  }

  function getCountryWingMeta(wingOpt, stOpt) {
    const id = wingOpt ? normalizeCountryWing(wingOpt) : getCountryWing(stOpt);
    return COUNTRY_WINGS_4[id] || COUNTRY_WINGS_4.cn;
  }

  // 80-Seat Symmetrical Mega-Hall Grid (4 Bays × 4 Rows × 5 Cols = 80 seats per country wing!)
  function buildMega80StudioDesks(wingOpt) {
    const meta = getCountryWingMeta(wingOpt);
    if (MEGA_80_DESKS_CACHE[meta.id]) return MEGA_80_DESKS_CACHE[meta.id];
    const bays = [
      { zone: 'NW', zoneLabel: '西北工位区', xMin: 0.150, xMax: 0.410, yMin: 0.260, yMax: 0.430 },
      { zone: 'NE', zoneLabel: '东北工位区', xMin: 0.590, xMax: 0.850, yMin: 0.260, yMax: 0.430 },
      { zone: 'SW', zoneLabel: '西南工位区', xMin: 0.130, xMax: 0.410, yMin: 0.630, yMax: 0.870 },
      { zone: 'SE', zoneLabel: '东南工位区', xMin: 0.590, xMax: 0.870, yMin: 0.630, yMax: 0.870 },
    ];
    const desks = [];
    let idx = 0;
    for (let b = 0; b < bays.length; b++) {
      const bay = bays[b];
      for (let r = 0; r < 4; r++) {
        const y = Number((bay.yMin + (bay.yMax - bay.yMin) * (r / 3)).toFixed(3));
        for (let c = 0; c < 5; c++) {
          const x = Number((bay.xMin + (bay.xMax - bay.xMin) * (c / 4)).toFixed(3));
          desks.push({
            idx,
            code: `${meta.codePrefix}-${String(idx + 1).padStart(2, '0')}`,
            countryWing: meta.id,
            zone: bay.zone,
            zoneLabel: `${meta.nameZh}·${bay.zoneLabel}`,
            x,
            y,
          });
          idx++;
        }
      }
    }
    MEGA_80_DESKS_CACHE[meta.id] = desks;
    return desks;
  }

  function getActiveStudioDeskTemplateList(stOpt) {
    if (isMvpMode()) {
      return buildMega80StudioDesks(getCountryWing(stOpt));
    }
    return V4_STUDIO_DESKS;
  }

  function openFallbackCountryWingModal() {
    if (typeof document === 'undefined' || !document.body) return false;
    const modalId = 'oasis-country-wing-fallback-modal';
    const prev = document.getElementById(modalId);
    if (prev) prev.remove();
    const curWing = getCountryWing();
    const wrap = document.createElement('div');
    wrap.id = modalId;
    wrap.style.cssText = 'position:fixed;inset:0;z-index:10965;background:rgba(30,27,24,0.62);display:flex;align-items:center;justify-content:center;padding:18px;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",system-ui,sans-serif;';
    const cardsHtml = COUNTRY_WING_LIST.map(w => {
      const active = w.id === curWing;
      return [
        `<button type="button" data-cw-pick="${w.id}" style="text-align:left;padding:14px 16px;border-radius:16px;border:2.5px solid #1E1B18;box-shadow:0 4px 0 #1E1B18;background:${active ? '#FEF3C7' : '#FFFDF7'};color:#1E1B18;cursor:pointer;display:flex;flex-direction:column;gap:5px;">`,
        '  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">',
        `    <span style="font-size:15.5px;font-weight:900;">${w.flag} ${w.nameZh}</span>`,
        `    <span style="font-size:11px;font-weight:900;padding:2px 8px;border-radius:999px;border:1.5px solid #1E1B18;background:${active ? '#86EFAC' : '#FAF0DC'};">${active ? '当前工区' : '80 工位'}</span>`,
        '  </div>',
        `  <div style="font-size:12px;font-weight:700;color:#57534E;">${w.styleZh} · 席位 ${w.codePrefix}-01 ~ ${w.codePrefix}-80</div>`,
        '</button>',
      ].join('');
    }).join('');
    wrap.innerHTML = [
      '<div role="dialog" aria-label="切换全球 4 大国家工区" style="width:min(640px,95vw);background:#FFF8EA;border:3px solid #1E1B18;border-radius:20px;box-shadow:0 10px 0 #1E1B18,0 24px 48px rgba(30,27,24,0.42);padding:18px 20px;color:#1E1B18;">',
      '  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;border-bottom:2.5px solid #1E1B18;padding-bottom:11px;margin-bottom:14px;">',
      '    <div>',
      '      <div style="font-size:17px;font-weight:900;">🌍 切换全球 4 大国家工区（共 320 专属工位）</div>',
      '      <div style="font-size:12px;font-weight:700;color:#57534E;margin-top:2px;">中 / 美 / 新 / 日四大特色办公大厅，一键切换并自动落座你的专属工位</div>',
      '    </div>',
      '    <button type="button" data-cw-close="1" style="background:#FAF0DC;border:2px solid #1E1B18;box-shadow:0 2px 0 #1E1B18;border-radius:10px;padding:5px 11px;font-size:13px;font-weight:900;color:#1E1B18;cursor:pointer;">✕</button>',
      '  </div>',
      `  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:11px;">${cardsHtml}</div>`,
      '</div>',
    ].join('');
    wrap.addEventListener('pointerdown', e => e.stopPropagation());
    wrap.addEventListener('click', e => {
      e.stopPropagation();
      if (e.target === wrap || (e.target.closest && e.target.closest('[data-cw-close]'))) {
        wrap.remove();
        return;
      }
      const btn = e.target.closest && e.target.closest('[data-cw-pick]');
      if (btn) {
        const wId = btn.getAttribute('data-cw-pick');
        wrap.remove();
        setCountryWing(wId);
      }
    });
    document.body.appendChild(wrap);
    return true;
  }

  function openCountryWingPickerSafe() {
    if (global.OasisCountryWingPicker && typeof global.OasisCountryWingPicker.open === 'function') {
      try {
        global.OasisCountryWingPicker.open();
        return true;
      } catch (_) {}
    }
    return openFallbackCountryWingModal();
  }

  function setCountryWing(wingId, opts = {}) {
    if (settingCountryWingGuard) return getCountryWing();
    const nextWing = normalizeCountryWing(wingId);
    const meta = COUNTRY_WINGS_4[nextWing] || COUNTRY_WINGS_4.cn;
    const ds = getDS();
    const st = getState();
    const prevWing = opts.prevWing
      ? normalizeCountryWing(opts.prevWing)
      : (activeCountryWingCache || getCountryWing());

    // Deduplicate back-to-back synchronous events (`studio:countryWingChanged` + `studio:wingChanged` + `oasis:countryWingChanged`)
    if (
      opts.fromEvent &&
      activeCountryWingCache === nextWing &&
      ds && Array.isArray(ds.STUDIO_DESKS) && ds.STUDIO_DESKS.length === 80 &&
      String(ds.STUDIO_DESKS[0]?.code || '').startsWith(`${meta.codePrefix}-`)
    ) {
      return nextWing;
    }

    settingCountryWingGuard = true;
    activeCountryWingCache = nextWing;

    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(COUNTRY_WING_STORAGE_KEY, nextWing);
      }
    } catch (_) {}

    try {
      if (!opts.fromEvent && ds && typeof ds.setCountryWing === 'function') {
        try { ds.setCountryWing(nextWing, { silent: true }); } catch (_) {}
      }
      if (st) {
        st.countryWing = nextWing;
        st.studioZone = nextWing === 'cn' ? 1 : (nextWing === 'us' ? 2 : (nextWing === 'sg' ? 3 : 4));
      }
      if (ds) {
        if (isMvpMode()) {
          const desks80 = buildMega80StudioDesks(nextWing);
          if (typeof ds.setStudioDesks === 'function') {
            ds.setStudioDesks(desks80);
          } else {
            ds.STUDIO_DESKS = desks80;
          }
          if (ds.MAPS && ds.MAPS.studio) {
            ds.MAPS.studio.bg = meta.bg;
            ds.MAPS.studio.icon = meta.flag;
            ds.MAPS.studio.shortZh = tScene(`studio.wing.${meta.id}.short`, `${meta.flag} ${meta.nameZh}`, `${meta.flag} ${meta.nameEn}`);
            ds.MAPS.studio.shortEn = `${meta.flag} ${meta.nameEn}`;
            ds.MAPS.studio.titleZh = tScene(`studio.wing.${meta.id}.title`, `${meta.fullZh}（80 工位）`, `${meta.fullEn} (80 Desks)`);
            ds.MAPS.studio.titleEn = `${meta.fullEn} (80 Desks)`;
            const ctMeta = COURTYARD_THEMES_4[nextWing] || COURTYARD_THEMES_4.cn;
            if (Array.isArray(ds.MAPS.studio.portals)) {
              const ctPortal = ds.MAPS.studio.portals.find(p => p.id === 'portal_studio_to_courtyard');
              if (ctPortal) {
                ctPortal.labelZh = ctMeta.portalLabelZh;
                ctPortal.labelEn = ctMeta.portalLabelEn;
                ctPortal.color = ctMeta.accent;
                ctPortal.targetSpawn = { ...ctMeta.defaultSpawn };
              }
            }
          }
        }
        syncCourtyardMapMeta(ds, st);
        ensurePlayerOnSwivelChairDesk({ forceWingPrefix: true, wingId: nextWing });
        rebuildCoworkers();
        invalidateEntitiesCache();

        if (st && st.currentMap === 'studio' && !st.astral) {
          const myDesk = getMyAssignedDesk(ds, st);
          if (myDesk) {
            player.x = myDesk.x;
            player.y = myDesk.y;
            player.waypoints = [];
            player.onArrive = null;
            st.seatedAtDesk = true;
            if (st.playerPos) {
              st.playerPos.x = myDesk.x;
              st.playerPos.y = myDesk.y;
            }
          }
          try { updateCamera(0.016, 'studio', true); } catch (_) {}
        } else if (st && st.currentMap === 'courtyard') {
          const ctNext = COURTYARD_THEMES_4[nextWing] || COURTYARD_THEMES_4.cn;
          player.x = ctNext.defaultSpawn.x;
          player.y = ctNext.defaultSpawn.y;
          player.waypoints = [];
          player.onArrive = null;
          st.seatedAtDesk = false;
          if (st.playerPos) {
            st.playerPos.x = player.x;
            st.playerPos.y = player.y;
          }
          camera.lastMapId = '';
          try { updateCamera(0.016, 'courtyard', true); } catch (_) {}
          try { syncCourtyardOverlayUI(); } catch (_) {}
        }
        try {
          if (global.OasisBgmEngine && typeof global.OasisBgmEngine.setScene === 'function') {
            global.OasisBgmEngine.setScene(st.currentMap || 'studio', nextWing);
          }
        } catch (_) {}

        if (!opts.silent && (!opts.fromEvent || prevWing !== nextWing)) {
          let toastMsg;
          if (st.currentMap === 'courtyard') {
            const ctToast = COURTYARD_THEMES_4[nextWing] || COURTYARD_THEMES_4.cn;
            toastMsg = tScene(
              `courtyard.wingSwitched.${nextWing}`,
              `已漫步至 ${ctToast.flag} ${ctToast.icon} ${ctToast.titleZh}`,
              `Strolled into ${ctToast.flag} ${ctToast.icon} ${ctToast.titleEn}`
            );
          } else {
            toastMsg = tScene(
              `studio.wingSwitched.${nextWing}`,
              `已切换至 ${meta.fullZh}（80 工位超大空间）`,
              `Switched to ${meta.fullEn} (80-Seat Mega Hall)`
            );
          }
          spawnFloatText(player.x, Math.max(0.10, player.y - 0.14), toastMsg, meta.accent || '#fde047');
        }

        if (!opts.fromEvent && typeof ds.setCountryWing !== 'function' && typeof ds.emit === 'function') {
          try {
            ds.emit('studio:countryWingChanged', { wing: nextWing, wingId: nextWing, countryWing: nextWing, prevWingId: prevWing, meta, fromEngine: true });
          } catch (_) {}
        }
      }
    } finally {
      settingCountryWingGuard = false;
    }
    return nextWing;
  }

  const MAP_W = 1376;
  const MAP_H = 768;
  let viewW = MAP_W;
  let viewH = MAP_H;
  let renderDpr = 1.5;
  let renderScaleX = 1.5;
  let renderScaleY = 1.5;
  let uiScale = 1;
  let lastSyncedVw = 0;
  let lastSyncedVh = 0;
  let lastSyncedDpr = 0;
  let cachedCanvasRect = null;
  let liveFps = 60;
  let fpsFrameCount = 0;
  let fpsLastStamp = 0;

  // v30.0 Quality Mode & Adaptive DPR Governor (`auto` | `smooth` | `4k`)
  const QUALITY_STORAGE_KEY = 'diorama_quality_mode';
  const AUTO_DPR_STEPS = Object.freeze([2.0, 1.5, 1.25, 1.0]);
  const AUTO_PARTICLE_STEPS = Object.freeze([1.0, 0.65, 0.50, 0.50]);
  let qualityMode = (function readInitialQualityMode() {
    try {
      const saved = global.localStorage && typeof global.localStorage.getItem === 'function'
        ? String(global.localStorage.getItem(QUALITY_STORAGE_KEY) || '').trim().toLowerCase()
        : '';
      if (saved === 'smooth' || saved === '4k' || saved === 'auto') return saved;
    } catch (_) {}
    return 'auto';
  })();
  let autoDprStepIdx = 0;
  let emaFrameMs = 16.67;
  let slowAccumSec = 0;
  let fastAccumSec = 0;
  let lastSyncedQualitySig = '';
  let lastHudPillSyncMs = 0;

  function normalizeQualityMode(raw) {
    const s = String(raw || '').trim().toLowerCase();
    if (s === 'smooth' || s === 'low' || s === 'fast' || s === 'eco') return 'smooth';
    if (s === '4k' || s === 'ultra' || s === 'high' || s === 'uhd') return '4k';
    return 'auto';
  }

  function getEffectiveDprCap(rawDprOpt) {
    const rawDpr = Math.max(1, Number(rawDprOpt != null ? rawDprOpt : (global.devicePixelRatio || 1)) || 1);
    if (qualityMode === 'smooth') return Math.min(rawDpr, 1.25);
    if (qualityMode === '4k') return Math.min(rawDpr, 3.0);
    const stepCap = AUTO_DPR_STEPS[Math.max(0, Math.min(AUTO_DPR_STEPS.length - 1, autoDprStepIdx))] || 1.0;
    return Math.min(rawDpr, stepCap);
  }

  function getQualityParticleScale() {
    if (qualityMode === 'smooth') return 0.45;
    if (qualityMode === '4k') return 1.0;
    return AUTO_PARTICLE_STEPS[Math.max(0, Math.min(AUTO_PARTICLE_STEPS.length - 1, autoDprStepIdx))] || 0.50;
  }

  function isLowShadowQuality() {
    return qualityMode === 'smooth' || (qualityMode === 'auto' && autoDprStepIdx >= 2);
  }

  function getQualityMode() {
    return qualityMode;
  }

  function getQualityDiagnostics() {
    const rawDpr = Math.max(1, Number(global.devicePixelRatio) || 1);
    return {
      mode: qualityMode,
      labelZh: qualityMode === 'smooth' ? '⚡ 流畅' : (qualityMode === '4k' ? '🖥️ 4K' : '✨ 智能'),
      autoStepIdx: autoDprStepIdx,
      autoStepCap: AUTO_DPR_STEPS[autoDprStepIdx] || 1.0,
      effectiveDprCap: Number(getEffectiveDprCap(rawDpr).toFixed(3)),
      renderDpr,
      particleScale: getQualityParticleScale(),
      lowShadow: isLowShadowQuality(),
      emaFrameMs: Number(emaFrameMs.toFixed(2)),
      fps: liveFps,
    };
  }

  function emitQualityModeChanged(reason = 'manual') {
    const detail = Object.assign({ reason }, getQualityDiagnostics());
    const ds = getDS();
    if (ds && typeof ds.emit === 'function') {
      try { ds.emit('scene:qualityModeChanged', detail); } catch (_) {}
    }
    const vfx = global.DioramaVFX;
    if (vfx) {
      if (typeof vfx.setQualityMode === 'function') {
        try { vfx.setQualityMode(qualityMode, detail); } catch (_) {}
      } else if (typeof vfx.setParticleScale === 'function') {
        try { vfx.setParticleScale(detail.particleScale); } catch (_) {}
      }
    }
    if (typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
      try {
        global.dispatchEvent(new global.CustomEvent('diorama:qualityModeChanged', { detail }));
      } catch (_) {}
    }
    return detail;
  }

  function setQualityMode(nextRawMode, opts = {}) {
    const nextMode = normalizeQualityMode(nextRawMode);
    qualityMode = nextMode;
    autoDprStepIdx = 0;
    emaFrameMs = 16.67;
    slowAccumSec = 0;
    fastAccumSec = 0;
    try {
      if (global.localStorage && typeof global.localStorage.setItem === 'function') {
        global.localStorage.setItem(QUALITY_STORAGE_KEY, nextMode);
      }
    } catch (_) {}
    syncViewportCanvas(false, true);
    return emitQualityModeChanged((opts && opts.reason) || 'user');
  }

  function updateAdaptiveDprGovernor(rawDeltaMs, dt) {
    if (qualityMode !== 'auto') return;
    if (!Number.isFinite(rawDeltaMs) || rawDeltaMs <= 0 || rawDeltaMs > 250) return;
    // 60-frame EMA smoothing (`alpha = 2 / (60 + 1)`)
    const alpha = 2 / 61;
    emaFrameMs = emaFrameMs + (rawDeltaMs - emaFrameMs) * alpha;
    const rawDpr = Math.max(1, Number(global.devicePixelRatio) || 1);
    const curCap = getEffectiveDprCap(rawDpr);

    if (emaFrameMs > 28) {
      slowAccumSec += dt;
      fastAccumSec = 0;
      if (slowAccumSec >= 2.0) {
        slowAccumSec = 0;
        let nextIdx = autoDprStepIdx;
        for (let i = autoDprStepIdx + 1; i < AUTO_DPR_STEPS.length; i++) {
          if (AUTO_DPR_STEPS[i] < curCap - 0.01) {
            nextIdx = i;
            break;
          }
        }
        // Even on 1x DPR screens, still step down particle & shadow tier when slow!
        if (nextIdx === autoDprStepIdx && autoDprStepIdx < AUTO_DPR_STEPS.length - 1) {
          nextIdx = autoDprStepIdx + 1;
        }
        if (nextIdx > autoDprStepIdx) {
          autoDprStepIdx = nextIdx;
          emaFrameMs = 20.0;
          syncViewportCanvas(false, true);
          emitQualityModeChanged('auto_step_down');
        }
      }
    } else if (emaFrameMs < 18.18 && autoDprStepIdx > 0) {
      fastAccumSec += dt;
      slowAccumSec = 0;
      if (fastAccumSec >= 8.0) {
        fastAccumSec = 0;
        const prevIdx = Math.max(0, autoDprStepIdx - 1);
        if (prevIdx < autoDprStepIdx) {
          autoDprStepIdx = prevIdx;
          syncViewportCanvas(false, true);
          emitQualityModeChanged('auto_step_up');
        }
      }
    } else {
      slowAccumSec = Math.max(0, slowAccumSec - dt * 0.5);
      fastAccumSec = Math.max(0, fastAccumSec - dt * 0.5);
    }
  }

  const NATIVE_LEFT_SPRITES = new Set([
    'char_otter', 'char_ghost', 'char_capybara', 'char_cat',
    'char_shiba', 'char_redpanda', 'char_stylist',
  ]);
  const badgeTextWidthCache = new Map();
  const cachedUiFontMap = new Map();
  const cachedCardGradMap = new Map();
  let frameTickId = 0;
  let cachedEntitiesFrameId = -1;
  let cachedEntitiesMapKey = '';
  let cachedEntitiesList = null;

  function invalidateEntitiesCache() {
    cachedEntitiesFrameId = -1;
    cachedEntitiesMapKey = '';
    cachedEntitiesList = null;
  }

  function getCachedUiFont(weight, px, family = '-apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif') {
    const key = `${weight}|${px}|${family}`;
    let f = cachedUiFontMap.get(key);
    if (!f) {
      if (cachedUiFontMap.size >= 64) cachedUiFontMap.clear();
      f = `${weight} ${px}px ${family}`;
      cachedUiFontMap.set(key, f);
    }
    return f;
  }

  const AVATAR_SPECIES_META_LIST = Object.freeze([
    Object.freeze({ id: 'otter',       icon: '🦦', nameZh: '小水獭',     nameEn: 'Otter',        sprite: 'char_otter',    seatSprite: 'seat_otter',    wardrobeSpecies: 'otter' }),
    Object.freeze({ id: 'capybara',    icon: '🦫', nameZh: '卡皮巴拉',   nameEn: 'Capybara',     sprite: 'char_capybara', seatSprite: 'seat_otter',    wardrobeSpecies: 'capybara' }),
    Object.freeze({ id: 'fox',         icon: '🦊', nameZh: '青丘灵狐',   nameEn: 'Spirit Fox',   sprite: null,            seatSprite: null,            wardrobeSpecies: 'redpanda', zodiac: 'fox' }),
    Object.freeze({ id: 'bunny',       icon: '🐰', nameZh: '生肖·玉兔',  nameEn: 'Zodiac Bunny', sprite: 'char_stylist',  seatSprite: 'seat_cat',      wardrobeSpecies: 'bunny' }),
    Object.freeze({ id: 'rat',         icon: '🐭', nameZh: '生肖·机灵鼠', nameEn: 'Zodiac Rat',   sprite: null,            seatSprite: null,            wardrobeSpecies: 'otter',    zodiac: 'rat' }),
    Object.freeze({ id: 'ox',          icon: '🐮', nameZh: '生肖·奶香牛', nameEn: 'Zodiac Ox',    sprite: null,            seatSprite: null,            wardrobeSpecies: 'capybara', zodiac: 'ox' }),
    Object.freeze({ id: 'tiger',       icon: '🐯', nameZh: '生肖·威风虎', nameEn: 'Zodiac Tiger', sprite: null,            seatSprite: null,            wardrobeSpecies: 'cat',      zodiac: 'tiger' }),
    Object.freeze({ id: 'dragon',      icon: '🐲', nameZh: '生肖·碧海龙', nameEn: 'Zodiac Dragon',sprite: null,            seatSprite: null,            wardrobeSpecies: 'otter',    zodiac: 'dragon' }),
    Object.freeze({ id: 'snake',       icon: '🐍', nameZh: '生肖·白素蛇', nameEn: 'Zodiac Snake', sprite: null,            seatSprite: null,            wardrobeSpecies: 'cat',      zodrobe: true, zodiac: 'snake' }),
    Object.freeze({ id: 'horse',       icon: '🐴', nameZh: '生肖·追风马', nameEn: 'Zodiac Horse', sprite: null,            seatSprite: null,            wardrobeSpecies: 'shiba',    zodiac: 'horse' }),
    Object.freeze({ id: 'goat',        icon: '🐑', nameZh: '生肖·云朵羊', nameEn: 'Zodiac Goat',  sprite: null,            seatSprite: null,            wardrobeSpecies: 'bunny',    zodiac: 'goat' }),
    Object.freeze({ id: 'monkey',      icon: '🐵', nameZh: '生肖·齐天猴', nameEn: 'Zodiac Monkey',sprite: null,            seatSprite: null,            wardrobeSpecies: 'otter',    zodiac: 'monkey' }),
    Object.freeze({ id: 'rooster',     icon: '🐔', nameZh: '生肖·晨曦鸡', nameEn: 'Zodiac Rooster',sprite: null,           seatSprite: null,            wardrobeSpecies: 'bunny',    zodiac: 'rooster' }),
    Object.freeze({ id: 'shiba',       icon: '🐕', nameZh: '生肖·元气柴犬', nameEn: 'Shiba Inu',  sprite: 'char_shiba',    seatSprite: 'seat_shiba',    wardrobeSpecies: 'shiba' }),
    Object.freeze({ id: 'pig',         icon: '🐷', nameZh: '生肖·福气猪', nameEn: 'Zodiac Pig',   sprite: null,            seatSprite: null,            wardrobeSpecies: 'capybara', zodiac: 'pig' }),
    Object.freeze({ id: 'redpanda',    icon: '🐾', nameZh: '小熊猫',     nameEn: 'Red Panda',    sprite: 'char_redpanda', seatSprite: 'seat_redpanda', wardrobeSpecies: 'redpanda' }),
    Object.freeze({ id: 'cat',         icon: '🐱', nameZh: '奶糖三花猫', nameEn: 'Calico Cat',   sprite: 'char_cat',      seatSprite: 'seat_cat',      wardrobeSpecies: 'cat' }),
    Object.freeze({ id: 'corgi',       icon: '🐶', nameZh: '短腿柯基',   nameEn: 'Short Corgi',  sprite: 'pet_corgi_walk1', seatSprite: 'pet_corgi_sit', wardrobeSpecies: null }),
    Object.freeze({ id: 'goose',       icon: '🦢', nameZh: '大白鹅',     nameEn: 'White Goose',  sprite: 'prop_goose',    seatSprite: 'prop_goose',    wardrobeSpecies: null }),
    Object.freeze({ id: 'nailong',     icon: '🦕', nameZh: '软萌小奶龙', nameEn: 'Baby Nailong', sprite: null,            seatSprite: null,            wardrobeSpecies: null }),
    Object.freeze({ id: 'cloudspirit', icon: '☁️', nameZh: '棉花糖云团', nameEn: 'Cloud Spirit', sprite: null,            seatSprite: null,            wardrobeSpecies: null }),
  ]);
  const AVATAR_SPECIES_META_BY_ID = Object.freeze(
    AVATAR_SPECIES_META_LIST.reduce((acc, item) => { acc[item.id] = item; return acc; }, {})
  );

  function getPlayerAvatarSpecies(ds, st) {
    const s = st || getState();
    const d = ds || getDS();
    const raw = String(
      s?.avatarSpecies ||
      (d && typeof d.getAvatarSpecies === 'function' ? d.getAvatarSpecies() : '') ||
      'otter'
    ).trim().toLowerCase();
    return AVATAR_SPECIES_META_BY_ID[raw] ? raw : 'otter';
  }

  function getAvatarSpeciesMeta(idOrSpecies) {
    const key = String(idOrSpecies || 'otter').trim().toLowerCase();
    return AVATAR_SPECIES_META_BY_ID[key] || AVATAR_SPECIES_META_BY_ID.otter;
  }

  const SPRITE_KEYS = [
    'tree_thriving', 'tree_overtime', 'tree_petrified', 'tree_foggy',
    'char_otter', 'char_ghost', 'char_capybara', 'char_cat',
    'char_shiba', 'char_redpanda', 'char_stylist',
    'seat_otter', 'seat_shiba', 'seat_cat', 'seat_redpanda',
    'pet_corgi_walk1', 'pet_corgi_walk2', 'pet_corgi_sit', 'pet_corgi_hop',
    'prop_goose', 'prop_aicollector',
    'prop_workshop', 'prop_beacon', 'prop_teaplot', 'prop_alchemist',
    'portrait_merchant', 'portrait_broker', 'portrait_curator',
  ];

  const MAP_BG_FILES = {
    studio:               'maps/map_studio.webp?v=31.0',
    studio_cn:            'maps/map_studio_cn.webp?v=32.1',
    studio_us:            'maps/map_studio_us.webp?v=32.1',
    studio_sg:            'maps/map_studio_sg.webp?v=32.1',
    studio_jp:            'maps/map_studio_jp.webp?v=32.1',
    courtyard:            'maps/map_courtyard_cn.webp?v=33.0',
    courtyard_cn:         'maps/map_courtyard_cn.webp?v=33.0',
    courtyard_us:         'maps/map_courtyard_us.webp?v=33.0',
    courtyard_sg:         'maps/map_courtyard_sg.webp?v=33.0',
    courtyard_jp:         'maps/map_courtyard_jp.webp?v=33.0',
    plaza:                'maps/map_plaza.webp?v=32.1',
    skill_plaza:          'maps/map_skill_plaza.webp?v=33.9',
    skill_garden_cn:      'maps/map_skill_garden_cn.webp?v=33.6',
    skill_garden_us:      'maps/map_skill_garden_us.webp?v=33.6',
    skill_garden_sg:      'maps/map_skill_garden_sg.webp?v=33.6',
    skill_garden_jp:      'maps/map_skill_garden_jp.webp?v=33.6',
    // v34.0 Unique hand-painted garden per Skill Plaza archway (7 business-line entrances)
    skill_garden_role_synclub:  'maps/map_skill_garden_role_synclub.webp?v=34.0',
    skill_garden_role_gravity:  'maps/map_skill_garden_role_gravity.webp?v=34.0',
    skill_garden_role_mediago:  'maps/map_skill_garden_role_mediago.webp?v=34.0',
    skill_garden_role_inapp:    'maps/map_skill_garden_role_inapp.webp?v=34.0',
    skill_garden_role_facemoji: 'maps/map_skill_garden_role_facemoji.webp?v=34.0',
    skill_garden_role_simeji:   'maps/map_skill_garden_role_simeji.webp?v=34.0',
    skill_garden_role_voiskey:  'maps/map_skill_garden_role_voiskey.webp?v=34.0',
    studio_wing2:         'maps/map_studio_wing2.webp?v=31.0',
    studio_wing3:         'maps/map_studio_wing3.webp?v=31.0',
    studio_wing4:         'maps/map_studio_wing4.webp?v=31.0',
    pizza_kitchen:        'maps/map_pizza_kitchen.webp?v=31.0',
    gacha:                'maps/map_gacha.webp?v=31.0',
    gacha_hall:           'maps/map_gacha_hall.webp?v=33.0',
    gallery:              'maps/map_gallery.webp?v=33.0',
    gallery_futuristic:   'maps/map_gallery_futuristic.webp?v=31.0',
    gallery_pizza_museum: 'maps/map_gallery_pizza_museum.webp?v=31.0',
    palace:               'maps/map_palace.webp?v=34.0',
    sanctuary:            'maps/map_sanctuary.webp?v=31.0',
    sanctuary_withered:   'maps/map_sanctuary_withered.webp?v=32.1',
    sanctuary_frozen:     'maps/map_sanctuary_frozen.webp?v=32.1',
    sanctuary_bp_temple:  'maps/map_sanctuary_bp_temple.webp?v=32.1',
    lighthouse:           'maps/map_lighthouse.webp?v=31.0',
    workshop:             'maps/dept_farm_01.webp',
    neighbor:             'maps/dept_farm_02.webp',
    dept_farm_01:         'maps/dept_farm_01.webp',
    dept_farm_02:         'maps/dept_farm_02.webp',
    dept_farm_03:         'maps/dept_farm_03.webp',
    dept_farm_04:         'maps/dept_farm_04.webp',
    dept_farm_05:         'maps/dept_farm_05.webp',
    dept_farm_06:         'maps/dept_farm_06.webp',
    dept_farm_07:         'maps/dept_farm_07.webp',
    dept_farm_08:         'maps/dept_farm_08.webp',
    dept_farm_09:         'maps/dept_farm_09.webp',
    dept_farm_10:         'maps/dept_farm_10.webp',
    dept_farm_11:         'maps/dept_farm_11.webp',
  };

  // v32.6 GPD Top Skill Museum Sub-Galleries (`gallery_pizza`, `gallery_architect`, `gallery_prod`, `gallery_biz`)
  const GALLERY_TILE_SLOTS = Object.freeze([0.135, 0.378, 0.622, 0.865]);
  const GALLERY_SUB_WINGS = Object.freeze({
    gallery_pizza: Object.freeze({
      id: 'gallery_pizza',
      roleKey: 'pizza',
      icon: '🍕',
      shortZh: '披萨共创馆',
      shortEn: 'Pizza Co-Creation Wing',
      shortJa: 'ピザ共創館',
      titleZh: '🍕 披萨共创馆 · GPD Top Skill',
      titleEn: '🍕 Pizza Co-Creation Wing · GPD Top Skill',
      titleJa: '🍕 ピザ共創館・GPD Top Skill',
      bgKey: 'gallery_pizza_museum',
      bg: 'maps/map_gallery_pizza_museum.webp?v=31.0',
      tintRgba: 'rgba(249, 115, 22, 0.06)',
      glowHex: '#fb923c',
      accentHex: '#ea580c',
      defaultTag: '🍕 披萨满配',
      doorX: 0.145, doorY: 0.355, standX: 0.215, standY: 0.415,
    }),
    gallery_architect: Object.freeze({
      id: 'gallery_architect',
      roleKey: 'architect',
      icon: '🏗️',
      shortZh: '技术架构馆',
      shortEn: 'Architecture Wing',
      shortJa: '技術アーキ館',
      titleZh: '🏗️ 技术架构馆 · GPD Top Skill',
      titleEn: '🏗️ Architecture Wing · GPD Top Skill',
      titleJa: '🏗️ 技術アーキ館・GPD Top Skill',
      bgKey: 'gallery_futuristic',
      bg: 'maps/map_gallery_futuristic.webp?v=31.0',
      tintRgba: 'rgba(56, 189, 248, 0.09)',
      glowHex: '#38bdf8',
      accentHex: '#0284c7',
      defaultTag: 'Agent 5★',
      doorX: 0.855, doorY: 0.355, standX: 0.785, standY: 0.415,
    }),
    gallery_prod: Object.freeze({
      id: 'gallery_prod',
      roleKey: 'prod',
      icon: '🚀',
      shortZh: '产品创造馆',
      shortEn: 'Product Wing',
      shortJa: 'プロダクト館',
      titleZh: '🚀 产品创造馆 · GPD Top Skill',
      titleEn: '🚀 Product Wing · GPD Top Skill',
      titleJa: '🚀 プロダクト館・GPD Top Skill',
      bgKey: 'gallery_futuristic',
      bg: 'maps/map_gallery_futuristic.webp?v=31.0',
      tintRgba: 'rgba(168, 85, 247, 0.09)',
      glowHex: '#c084fc',
      accentHex: '#9333ea',
      defaultTag: 'AI First',
      doorX: 0.145, doorY: 0.675, standX: 0.215, standY: 0.690,
    }),
    gallery_biz: Object.freeze({
      id: 'gallery_biz',
      roleKey: 'biz',
      icon: '📈',
      shortZh: '业务增长馆',
      shortEn: 'Growth Wing',
      shortJa: 'グロース館',
      titleZh: '📈 业务增长馆 · GPD Top Skill',
      titleEn: '📈 Growth Wing · GPD Top Skill',
      titleJa: '📈 グロース館・GPD Top Skill',
      bgKey: 'gallery_futuristic',
      bg: 'maps/map_gallery_futuristic.webp?v=31.0',
      tintRgba: 'rgba(16, 185, 129, 0.09)',
      glowHex: '#34d399',
      accentHex: '#059669',
      defaultTag: 'Prompt 精选',
      doorX: 0.855, doorY: 0.675, standX: 0.785, standY: 0.690,
    }),
  });
  const GALLERY_SUB_WING_LIST = Object.freeze([
    GALLERY_SUB_WINGS.gallery_pizza,
    GALLERY_SUB_WINGS.gallery_architect,
    GALLERY_SUB_WINGS.gallery_prod,
    GALLERY_SUB_WINGS.gallery_biz,
  ]);

  // Aligned 1:1 with the 3 real architectural arched doorways in `maps/map_gallery.webp?v=32.6`!
  const MVP_GALLERY_SUB_WING_LIST = Object.freeze([
    Object.freeze({ ...GALLERY_SUB_WINGS.gallery_architect, doorX: 0.182, doorY: 0.430, thresholdX: 0.185, thresholdY: 0.545, plaqueX: 0.182, plaqueY: 0.252, standX: 0.215, standY: 0.555 }),
    Object.freeze({ ...GALLERY_SUB_WINGS.gallery_prod,      doorX: 0.500, doorY: 0.340, thresholdX: 0.500, thresholdY: 0.445, plaqueX: 0.500, plaqueY: 0.168, standX: 0.500, standY: 0.465 }),
    Object.freeze({ ...GALLERY_SUB_WINGS.gallery_biz,       doorX: 0.818, doorY: 0.430, thresholdX: 0.815, thresholdY: 0.545, plaqueX: 0.818, plaqueY: 0.252, standX: 0.785, standY: 0.555 }),
  ]);

  // Zero side filler pedestals/plaques in v32.6 rotunda hall — keeps floor 100% uncluttered!
  const MVP_GALLERY_AMBIENT_PEDESTALS = Object.freeze([]);

  function getActiveGallerySubWingList() {
    return isMvpMode() ? MVP_GALLERY_SUB_WING_LIST : GALLERY_SUB_WING_LIST;
  }

  function getGalleryWingDefForMap(mapId) {
    const active = getActiveGallerySubWingList().find(w => w.id === mapId);
    return active || GALLERY_SUB_WINGS[mapId] || GALLERY_SUB_WINGS.gallery_architect;
  }

  function isGallerySubMap(mapId) {
    return Boolean(mapId && GALLERY_SUB_WINGS[mapId]);
  }

  const FALLBACK_MUSEUM_ARTWORKS = Object.freeze({
    gallery_pizza: Object.freeze([
      { id: 'art_p1', wing: 'gallery_pizza', roleKey: 'pizza', title: '跨海全栈智能工单披萨', author: '林哲 × 吴奈 × 周敏', rating: 5.0, aiTag: '🍕 披萨满配', badge: 'AI First', summary: '研发搭流式Agent + 产品定体验卡 + 业务控ROI，工单解决提速4.2倍！', palette: ['#f97316', '#fde047', '#7c2d12'] },
      { id: 'art_p2', wing: 'gallery_pizza', roleKey: 'pizza', title: '狮城多语种极速客服披萨', author: '王凯 × 郑洁', rating: 4.9, aiTag: 'Agent 5★', badge: '🍕 披萨满配', summary: '中英马来三语毫秒级意图识别与知识库自动更新闭环。', palette: ['#ea580c', '#fed7aa', '#431407'] },
      { id: 'art_p3', wing: 'gallery_pizza', roleKey: 'pizza', title: '大促黄金爆款素材炉', author: '陈默 × 周敏', rating: 4.9, aiTag: 'AI First', badge: 'Prompt 精选', summary: '多模态视觉生成 + 海外合规秒检 + 投放归因一条龙。', palette: ['#d97706', '#fef08a', '#78350f'] },
      { id: 'art_p4', wing: 'gallery_pizza', roleKey: 'pizza', title: '团队IM群聊30秒拍板神器', author: '孙悦 × 吴奈', rating: 4.8, aiTag: 'Prompt 精选', badge: '🍕 披萨满配', summary: '免开会决策卡自动提炼、风险打标、一键抄送责任人。', palette: ['#f59e0b', '#ffedd5', '#713f12'] },
      { id: 'art_p5', wing: 'gallery_pizza', roleKey: 'pizza', title: '东南亚新品冷启动引擎', author: '赵阳 × 郑洁 × 瑞灿', rating: 4.8, aiTag: 'Agent 5★', badge: 'AI First', summary: '用户洞察抓取到落地页A/B测试自动发布。', palette: ['#fb923c', '#fef3c7', '#7c2d12'] },
      { id: 'art_p6', wing: 'gallery_pizza', roleKey: 'pizza', title: '代码评审与PRD对齐披萨', author: '瑞灿 × 吴奈', rating: 4.8, aiTag: 'AI First', badge: '🍕 披萨满配', summary: 'PR提交自动对照需求文档验收标准，遗漏项标红提醒。', palette: ['#c2410c', '#fde68a', '#451a03'] },
      { id: 'art_p7', wing: 'gallery_pizza', roleKey: 'pizza', title: '数据波动自动归因厨房', author: '赵阳 × 周敏', rating: 4.7, aiTag: 'Prompt 精选', badge: 'Agent 5★', summary: '晨间指标异动自动下钻8个维度并输出人话复盘建议。', palette: ['#f97316', '#fef9c3', '#78350f'] },
      { id: 'art_p8', wing: 'gallery_pizza', roleKey: 'pizza', title: '全员AI安全护栏共创包', author: '孙悦 × 文奈', rating: 4.9, aiTag: 'Agent 5★', badge: 'AI First', summary: '发版前30秒隐私脱敏、越狱攻防与红队自动化回归。', palette: ['#ea580c', '#fde047', '#431407'] },
    ]),
    gallery_architect: Object.freeze([
      { id: 'art_a1', wing: 'gallery_architect', roleKey: 'architect', title: '零延迟 Multi-Agent 编排内核', author: '林哲 · 搜索架构组', rating: 5.0, aiTag: 'Agent 5★', badge: 'AI First', summary: '毫秒级工具路由、并行推理流式回传与断点续跑引擎。', palette: ['#0284c7', '#7dd3fc', '#082f49'] },
      { id: 'art_a2', wing: 'gallery_architect', roleKey: 'architect', title: '慢查询自动诊断手术刀', author: '王凯 · 云原生基建组', rating: 4.9, aiTag: 'AI First', badge: 'Agent 5★', summary: '捕获火焰图与SQL执行计划，直接生成可验证索引PR。', palette: ['#0369a1', '#bae6fd', '#0c4a6e'] },
      { id: 'art_a3', wing: 'gallery_architect', roleKey: 'architect', title: '多模态视觉Diff哨兵', author: '陈默 · 多模态大模型组', rating: 4.9, aiTag: 'Agent 5★', badge: 'Prompt 精选', summary: '逐像素对齐设计稿与前端真机截图，自动标注偏差。', palette: ['#0ea5e9', '#e0f2fe', '#0f172a'] },
      { id: 'art_a4', wing: 'gallery_architect', roleKey: 'architect', title: '跨表对账SQL一键生成', author: '赵阳 · 数据平台基座组', rating: 4.8, aiTag: 'Prompt 精选', badge: 'AI First', summary: '自然语言描述口径，自动关联血缘表并生成校验脚本。', palette: ['#0284c7', '#93c5fd', '#172554'] },
      { id: 'art_a5', wing: 'gallery_architect', roleKey: 'architect', title: '红队提示词安全网关', author: '孙悦 · AI安全风控组', rating: 4.9, aiTag: 'Agent 5★', badge: 'AI First', summary: '实时拦截敏感泄露与注入攻击，P99耗时低于12ms。', palette: ['#0891b2', '#a5f3fc', '#083344'] },
      { id: 'art_a6', wing: 'gallery_architect', roleKey: 'architect', title: 'Agent 回归评测黄金集', author: '文奈 · 评测与标准组', rating: 4.8, aiTag: 'Agent 5★', badge: 'Prompt 精选', summary: '改完Prompt 2分钟跑完300条边界评测并输出雷达图。', palette: ['#2563eb', '#bfdbfe', '#1e1b4b'] },
      { id: 'art_a7', wing: 'gallery_architect', roleKey: 'architect', title: 'Git提交人话变更说明', author: '瑞灿 · 研发效能组', rating: 4.8, aiTag: 'AI First', badge: 'Prompt 精选', summary: '自动汇总周度发布清单、风险影响面与回滚手册。', palette: ['#0284c7', '#7dd3fc', '#0f172a'] },
      { id: 'art_a8', wing: 'gallery_architect', roleKey: 'architect', title: '弹性算力潮汐调度器', author: '王凯 · 云原生基建组', rating: 4.7, aiTag: 'Agent 5★', badge: 'AI First', summary: '预测推理波峰提前预热GPU实例，月度成本直降28%。', palette: ['#0369a1', '#67e8f9', '#082f49'] },
    ]),
    gallery_prod: Object.freeze([
      { id: 'art_pr1', wing: 'gallery_prod', roleKey: 'prod', title: '1页纸AI需求原型画板', author: '吴奈 · 核心产品体验组', rating: 5.0, aiTag: 'AI First', badge: 'Prompt 精选', summary: '粘贴群聊讨论记录，30秒产出交互草图+验收清单！', palette: ['#9333ea', '#e9d5ff', '#3b0764'] },
      { id: 'art_pr2', wing: 'gallery_prod', roleKey: 'prod', title: '多语种用户原声洞察仪', author: '郑洁 · 用户运营增长组', rating: 4.9, aiTag: 'Prompt 精选', badge: 'AI First', summary: '千条海外商店评论自动聚类痛点与高优先级需求。', palette: ['#7c3aed', '#ddd6fe', '#2e1065'] },
      { id: 'art_pr3', wing: 'gallery_prod', roleKey: 'prod', title: 'AI 交互走查体验官', author: '陈默 · 多模态大模型组', rating: 4.9, aiTag: 'Agent 5★', badge: 'AI First', summary: '模拟新用户走完主路径，定位卡顿文案与冗余弹窗。', palette: ['#a855f7', '#f3e8ff', '#4c1d95'] },
      { id: 'art_pr4', wing: 'gallery_prod', roleKey: 'prod', title: '零代码场景验证沙盒', author: '吴奈 · 核心产品体验组', rating: 4.8, aiTag: 'AI First', badge: 'Agent 5★', summary: 'PM一句描述立刻生成可点可测的真实交互原型。', palette: ['#8b5cf6', '#ede9fe', '#2e1065'] },
      { id: 'art_pr5', wing: 'gallery_prod', roleKey: 'prod', title: '竞品周报动态雷达', author: '文奈 · Agent评测组', rating: 4.8, aiTag: 'Prompt 精选', badge: 'AI First', summary: '自动追踪海外AI产品发版亮点与差异化机会点。', palette: ['#9333ea', '#f5d0fe', '#3b0764'] },
      { id: 'art_pr6', wing: 'gallery_prod', roleKey: 'prod', title: '高情商PRD评审助手', author: '郑洁 · 用户运营增长组', rating: 4.7, aiTag: 'Prompt 精选', badge: 'Agent 5★', summary: '会前自动补齐异常态、埋点口径与灰度策略。', palette: ['#7e22ce', '#e9d5ff', '#3b0764'] },
      { id: 'art_pr7', wing: 'gallery_prod', roleKey: 'prod', title: '智能Onboarding路线设计师', author: '吴奈 · 核心产品体验组', rating: 4.9, aiTag: 'AI First', badge: 'Agent 5★', summary: '按新同事角色自动定制首日3分钟通关引导流。', palette: ['#a855f7', '#fae8ff', '#4c1d95'] },
      { id: 'art_pr8', wing: 'gallery_prod', roleKey: 'prod', title: '语音会议纪要行动派', author: '陈默 · 多模态大模型组', rating: 4.8, aiTag: 'Agent 5★', badge: 'Prompt 精选', summary: '中英混说语音实时转写并自动分配Action Owner。', palette: ['#6d28d9', '#ddd6fe', '#2e1065'] },
    ]),
    gallery_biz: Object.freeze([
      { id: 'art_b1', wing: 'gallery_biz', roleKey: 'biz', title: '东南亚节庆增长爆款矩阵', author: '周敏 · 商业化增长组', rating: 5.0, aiTag: 'AI First', badge: 'ROI 标杆', summary: '本地化节庆钩子+高转化投放文案一键批量产出，CTR +38%！', palette: ['#059669', '#a7f3d0', '#064e3b'] },
      { id: 'art_b2', wing: 'gallery_biz', roleKey: 'biz', title: 'B2B大客户定制方案生成器', author: '郑洁 · 用户运营增长组', rating: 4.9, aiTag: 'Prompt 精选', badge: 'AI First', summary: '输入行业与痛点，5分钟生成12页客户价值提案大纲。', palette: ['#10b981', '#d1fae5', '#022c22'] },
      { id: 'art_b3', wing: 'gallery_biz', roleKey: 'biz', title: '经营周报异动洞察师', author: '赵阳 · 数据智能平台组', rating: 4.9, aiTag: 'Agent 5★', badge: 'ROI 标杆', summary: '自动拆解留存/收入/渠道贡献，直给可执行增长动作。', palette: ['#047857', '#bbf7d0', '#052e16'] },
      { id: 'art_b4', wing: 'gallery_biz', roleKey: 'biz', title: '海外合规投放自检盾', author: '孙悦 · 狮城本地化合规组', rating: 4.8, aiTag: 'AI First', badge: 'Agent 5★', summary: '广告语与视觉素材出海前自动排查地区法规红线。', palette: ['#059669', '#fef08a', '#064e3b'] },
      { id: 'art_b5', wing: 'gallery_biz', roleKey: 'biz', title: '智能线索分层打分卡', author: '周敏 · 商业化增长组', rating: 4.8, aiTag: 'Agent 5★', badge: 'Prompt 精选', summary: '结合行为意图预测成交概率，销售跟进人效翻倍。', palette: ['#16a34a', '#dcfce7', '#14532d'] },
      { id: 'art_b6', wing: 'gallery_biz', roleKey: 'biz', title: '客户成功流失预警雷达', author: '郑洁 · 用户运营增长组', rating: 4.8, aiTag: 'Agent 5★', badge: 'AI First', summary: '提前14天识别活跃下滑账号并生成专属回访话术。', palette: ['#0d9488', '#ccfbf1', '#134e4a'] },
      { id: 'art_b7', wing: 'gallery_biz', roleKey: 'biz', title: '活动复盘ROI一图流', author: '周敏 · 商业化增长组', rating: 4.7, aiTag: 'Prompt 精选', badge: 'ROI 标杆', summary: '自动拉通成本与新增LTV，一键输出管理层复盘卡片。', palette: ['#059669', '#fde68a', '#064e3b'] },
      { id: 'art_b8', wing: 'gallery_biz', roleKey: 'biz', title: '跨国合作伙伴共创手册', author: '智能体组长 · 新加坡组', rating: 4.9, aiTag: 'AI First', badge: 'Prompt 精选', summary: '双语联合路演脚本+案例模板库，跨区合作零障碍。', palette: ['#10b981', '#a7f3d0', '#064e3b'] },
    ]),
  });

  function getGalleryWingArtworks(mapId) {
    const wing = GALLERY_SUB_WINGS[mapId];
    if (!wing) return [];
    const gm = global.OasisGalleryMuseum || (global.OasisModules && global.OasisModules.GalleryMuseum);
    let live = null;
    if (gm) {
      try {
        if (typeof gm.getWingArtworks === 'function') live = gm.getWingArtworks(mapId);
        else if (typeof gm.getArtworksByWing === 'function') live = gm.getArtworksByWing(mapId);
        else if (typeof gm.getArtworks === 'function') live = gm.getArtworks(wing.roleKey);
      } catch (_) {}
    }
    const base = FALLBACK_MUSEUM_ARTWORKS[mapId] || [];
    if (Array.isArray(live) && live.length > 0) {
      return live.map((item, idx) => ({
        ...base[idx % base.length],
        ...item,
        id: item.id || `${mapId}_live_${idx}`,
        wing: mapId,
        roleKey: wing.roleKey,
        title: item.title || item.name || (base[idx % base.length] && base[idx % base.length].title) || '未来博物馆精选作品',
        author: item.author || item.authorName || item.creator || '绿洲共创同事',
        rating: Number.isFinite(Number(item.rating ?? item.score)) ? Number(item.rating ?? item.score) : 4.9,
        aiTag: item.aiTag || (Array.isArray(item.tags) && item.tags[0]) || wing.defaultTag,
        badge: item.badge || (Array.isArray(item.tags) && item.tags[1]) || 'AI First',
      }));
    }
    return base.slice();
  }

  function getGalleryWingTiles(mapId) {
    if (!isGallerySubMap(mapId)) return 1;
    const items = getGalleryWingArtworks(mapId);
    return Math.max(2, Math.min(3, Math.ceil(Math.max(8, items.length) / 4)));
  }

  function getMapWorldWidth(mapIdOpt) {
    const m = mapIdOpt || getState()?.currentMap || 'studio';
    if (m === 'courtyard') {
      return COURTYARD_WORLD_W;
    }
    if (m === 'palace') {
      return PALACE_WORLD_W;
    }
    if (m === 'skill_plaza') {
      return SKILL_PLAZA_WORLD_W;
    }
    if (isGallerySubMap(m)) {
      return MAP_W * getGalleryWingTiles(m);
    }
    return MAP_W;
  }

  function getMapWorldHeight(mapIdOpt) {
    const m = mapIdOpt || getState()?.currentMap || 'studio';
    if (m === 'courtyard') {
      return COURTYARD_WORLD_H;
    }
    if (m === 'palace') {
      return PALACE_WORLD_H;
    }
    if (m === 'skill_plaza') {
      return SKILL_PLAZA_WORLD_H;
    }
    return MAP_H;
  }

  function getGalleryTop4Showcases() {
    const gm = global.OasisGalleryMuseum || (global.OasisModules && global.OasisModules.GalleryMuseum);
    let raw = null;
    if (gm && typeof gm.getTopShowcase === 'function') {
      try { raw = gm.getTopShowcase(); } catch (_) {}
    }
    const defs = isMvpMode()
      ? [
          { slotKey: 'architect', wingKey: 'architect', wingId: 'gallery_architect', roleLabel: '🏗️ 技术架构 · TOP 1', compactZh: '🏆 架构 TOP 1', compactEn: '🏆 Arch TOP 1', compactJa: '🏆 技術 TOP 1', icon: '🏗️', x: 0.300, y: 0.625, standX: 0.300, standY: 0.735, drawCenterPlinth: false, accent: '#38bdf8', accentHex: '#38bdf8', defaultItem: FALLBACK_MUSEUM_ARTWORKS.gallery_architect[0] },
          { slotKey: 'prod',      wingKey: 'prod',      wingId: 'gallery_prod',      roleLabel: '🚀 产品创造 · TOP 1', compactZh: '🏆 产品 TOP 1', compactEn: '🏆 Product TOP 1', compactJa: '🏆 製品 TOP 1', icon: '🚀', x: 0.500, y: 0.625, standX: 0.500, standY: 0.735, drawCenterPlinth: false, accent: '#c084fc', accentHex: '#c084fc', defaultItem: FALLBACK_MUSEUM_ARTWORKS.gallery_prod[0] },
          { slotKey: 'biz',       wingKey: 'biz',       wingId: 'gallery_biz',       roleLabel: '📈 业务增长 · TOP 1', compactZh: '🏆 增长 TOP 1', compactEn: '🏆 Growth TOP 1', compactJa: '🏆 成長 TOP 1', icon: '📈', x: 0.700, y: 0.625, standX: 0.700, standY: 0.735, drawCenterPlinth: false, accent: '#34d399', accentHex: '#34d399', defaultItem: FALLBACK_MUSEUM_ARTWORKS.gallery_biz[0] },
        ]
      : [
          { slotKey: 'pizza',     wingKey: 'pizza',     wingId: 'gallery_pizza',     roleLabel: '🍕 披萨共创 · TOP 1', compactZh: '🏆 披萨 TOP 1', compactEn: '🏆 Pizza TOP 1', compactJa: '🏆 ピザ TOP 1', icon: '🍕', x: 0.345, y: 0.435, standX: 0.405, standY: 0.485, accent: '#f97316', accentHex: '#f97316', defaultItem: FALLBACK_MUSEUM_ARTWORKS.gallery_pizza[0] },
          { slotKey: 'architect', wingKey: 'architect', wingId: 'gallery_architect', roleLabel: '🏗️ 技术架构 · TOP 1', compactZh: '🏆 架构 TOP 1', compactEn: '🏆 Arch TOP 1', compactJa: '🏆 技術 TOP 1', icon: '🏗️', x: 0.655, y: 0.435, standX: 0.595, standY: 0.485, accent: '#38bdf8', accentHex: '#38bdf8', defaultItem: FALLBACK_MUSEUM_ARTWORKS.gallery_architect[0] },
          { slotKey: 'prod',      wingKey: 'prod',      wingId: 'gallery_prod',      roleLabel: '🚀 产品创造 · TOP 1', compactZh: '🏆 产品 TOP 1', compactEn: '🏆 Product TOP 1', compactJa: '🏆 製品 TOP 1', icon: '🚀', x: 0.295, y: 0.615, standX: 0.365, standY: 0.645, accent: '#c084fc', accentHex: '#c084fc', defaultItem: FALLBACK_MUSEUM_ARTWORKS.gallery_prod[0] },
          { slotKey: 'biz',       wingKey: 'biz',       wingId: 'gallery_biz',       roleLabel: '📈 业务增长 · TOP 1', compactZh: '🏆 增长 TOP 1', compactEn: '🏆 Growth TOP 1', compactJa: '🏆 成長 TOP 1', icon: '📈', x: 0.705, y: 0.615, standX: 0.635, standY: 0.645, accent: '#34d399', accentHex: '#34d399', defaultItem: FALLBACK_MUSEUM_ARTWORKS.gallery_biz[0] },
        ];
    return defs.map((d, idx) => {
      let picked = null;
      if (Array.isArray(raw)) {
        picked = raw.find(r => r && (r.roleKey === d.slotKey || r.category === d.slotKey || r.wing === d.wingId)) || raw[idx] || null;
      } else if (raw && typeof raw === 'object') {
        picked = raw[d.slotKey] || raw[d.wingId] || null;
      }
      const merged = Object.assign({}, d.defaultItem, picked || {});
      return {
        ...d,
        item: {
          ...merged,
          title: merged.title || merged.name || d.defaultItem.title,
          author: merged.author || merged.authorName || d.defaultItem.author,
          rating: Number.isFinite(Number(merged.rating ?? merged.score)) ? Number(merged.rating ?? merged.score) : 5.0,
          aiTag: merged.aiTag || (Array.isArray(merged.tags) && merged.tags[0]) || d.defaultItem.aiTag,
          wing: d.wingId,
          roleKey: d.slotKey,
        },
      };
    });
  }

  function openGalleryArtworkDetailSafe(item) {
    if (!item) return false;
    const gm = global.OasisGalleryMuseum || (global.OasisModules && global.OasisModules.GalleryMuseum);
    if (gm && typeof gm.openArtworkDetail === 'function') {
      try {
        gm.openArtworkDetail(item);
        return true;
      } catch (_) {}
    }
    if (typeof document === 'undefined' || !document.body) return false;
    const modalId = 'oasis-gallery-fallback-artwork-modal';
    const prev = document.getElementById(modalId);
    if (prev) prev.remove();
    const ratingVal = Number(item.rating || 4.9).toFixed(1);
    const wrap = document.createElement('div');
    wrap.id = modalId;
    wrap.style.cssText = 'position:fixed;inset:0;z-index:10980;background:rgba(30,27,24,0.58);display:flex;align-items:center;justify-content:center;padding:18px;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;';
    wrap.innerHTML = [
      '<div role="dialog" style="width:min(540px,94vw);background:#FFF8EA;border:3px solid #1E1B18;border-radius:20px;box-shadow:0 10px 0 #1E1B18,0 24px 52px rgba(30,27,24,0.38);padding:20px 22px;color:#1E1B18;">',
      '  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;border-bottom:2.5px solid #1E1B18;padding-bottom:12px;margin-bottom:14px;">',
      `    <div style="font-size:18px;font-weight:900;">🏛️ ${escHtmlScene(item.title || '博物馆精选作品')}</div>`,
      '    <button type="button" data-art-close="1" style="background:#FAF0DC;border:2px solid #1E1B18;box-shadow:0 2px 0 #1E1B18;border-radius:9px;padding:5px 12px;font-weight:900;cursor:pointer;color:#1E1B18;">✕</button>',
      '  </div>',
      '  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">',
      `    <span style="padding:3px 10px;border-radius:999px;background:#FDE68A;border:2px solid #1E1B18;font-size:12px;font-weight:900;">★ ${escHtmlScene(ratingVal)} 同事评分</span>`,
      `    <span style="padding:3px 10px;border-radius:999px;background:#BAE6FD;border:2px solid #1E1B18;font-size:12px;font-weight:900;">${escHtmlScene(item.aiTag || 'AI First')}</span>`,
      `    <span style="padding:3px 10px;border-radius:999px;background:#DCFCE7;border:2px solid #1E1B18;font-size:12px;font-weight:900;">👤 ${escHtmlScene(item.author || '绿洲同事')}</span>`,
      '  </div>',
      `  <div style="padding:13px 15px;border-radius:13px;background:#FAF0DC;border:2px solid #1E1B18;font-size:13.5px;line-height:1.6;font-weight:700;color:#3F3326;">${escHtmlScene(item.summary || '跨部门精选高复用 AI 组织资产，可直接复用模板与 Prompt！')}</div>`,
      '  <div style="margin-top:14px;display:flex;justify-content:flex-end;gap:10px;">',
      '    <button type="button" data-art-close="1" style="padding:9px 18px;border-radius:11px;background:#FDE68A;border:2.5px solid #1E1B18;box-shadow:0 3px 0 #1E1B18;font-size:13px;font-weight:900;cursor:pointer;color:#1E1B18;">✨ 收下灵感继续逛</button>',
      '  </div>',
      '</div>',
    ].join('');
    wrap.addEventListener('click', ev => {
      if (ev.target === wrap || (ev.target.closest && ev.target.closest('[data-art-close]'))) wrap.remove();
    });
    document.body.appendChild(wrap);
    return true;
  }

  function notifyGalleryMuseumMapChanged(toMap) {
    const gm = global.OasisGalleryMuseum || (global.OasisModules && global.OasisModules.GalleryMuseum);
    if (gm && typeof gm.onMapChanged === 'function') {
      try { gm.onMapChanged(toMap); } catch (_) {}
    }
  }

  // v34.0 Lazy map loading: any read of bgImages[id] / bgReady[id] kicks off that single map's
  // download on demand, so first paint fetches ~1 map instead of all 48 (~20 MB).
  const bgImagesRaw = {};
  const bgReadyRaw = {};
  function isBgLoaded(id) {
    return Boolean(id && bgReadyRaw[id] && bgImagesRaw[id] && bgImagesRaw[id].naturalWidth);
  }
  function ensureMapBgLoaded(id, opts = {}) {
    if (!id || typeof id !== 'string' || !MAP_BG_FILES[id]) return null;
    if (bgImagesRaw[id]) return bgImagesRaw[id];
    if (typeof Image === 'undefined') return null;
    const img = new Image();
    img.decoding = 'async';
    try { img.fetchPriority = opts.low ? 'low' : 'high'; } catch (_) {}
    img.onload = () => { bgReadyRaw[id] = true; };
    img.onerror = () => { bgReadyRaw[id] = false; };
    img.src = MAP_BG_FILES[id];
    bgImagesRaw[id] = img;
    if (id.startsWith('dept_farm_')) {
      sprites[id] = img;
    }
    return img;
  }
  const bgImages = (typeof Proxy === 'function')
    ? new Proxy(bgImagesRaw, {
        get(target, id) {
          if (typeof id === 'string' && !(id in target) && MAP_BG_FILES[id]) ensureMapBgLoaded(id);
          return target[id];
        },
      })
    : bgImagesRaw;
  const mapImages = bgImages;
  const bgReady = (typeof Proxy === 'function')
    ? new Proxy(bgReadyRaw, {
        get(target, id) {
          if (typeof id === 'string' && !(id in bgImagesRaw) && MAP_BG_FILES[id]) ensureMapBgLoaded(id);
          return target[id];
        },
      })
    : bgReadyRaw;
  const sprites = {};
  let gramophonePropImg = null;
  let gramophoneImgReady = false;

  let bpHoodedElderImg = null;
  let bpHoodedElderImgReady = false;

  function preloadAssets() {
    // Maps are now fetched lazily by the render loop (see bgImages Proxy above).
    // After first paint, gently warm the 2 most common next hops at low priority.
    if (typeof setTimeout === 'function') {
      setTimeout(() => {
        ['plaza', 'skill_plaza'].forEach(k => { try { ensureMapBgLoaded(k, { low: true }); } catch (_) {} });
      }, 3500);
    }

    SPRITE_KEYS.forEach(key => {
      const img = new Image();
      img.decoding = 'async';
      img.onerror = () => { sprites[key] = null; };
      img.src = `sprites/${key}.webp`;
      sprites[key] = img;
    });

    if (typeof Image !== 'undefined') {
      const gImg = new Image();
      gImg.decoding = 'async';
      gImg.onload = () => { gramophoneImgReady = true; };
      gImg.onerror = () => { gramophoneImgReady = false; };
      gImg.src = 'sprites/cameos/prop_gramophone.png?v=33.0';
      gramophonePropImg = gImg;

      const bpImg = new Image();
      bpImg.decoding = 'async';
      bpImg.onload = () => {
        bpHoodedElderImgReady = true;
        sprites.npc_bp_hooded_elder = bpImg;
      };
      bpImg.onerror = () => { bpHoodedElderImgReady = false; };
      bpImg.src = 'sprites/npcs/npc_bp_hooded_elder.png?v=33.0';
      bpHoodedElderImg = bpImg;
      sprites.npc_bp_hooded_elder = bpImg;
    }
  }

  function getDS() {
    return global.DioramaState || null;
  }

  function getState() {
    const ds = getDS();
    return ds ? ds.state : null;
  }

  // --------------------------------------------------------------------------
  // 1. V4.0 CALIBRATED LAYOUTS, 6 NAMED DEPT GARDENS & SMOOTH SPLINE NAVMESH
  // --------------------------------------------------------------------------
  // v30.0 Enlarged 6-Island 36-Seat Office Hall (`D-01..D-36` in Zone 1, mirrored for `D-37..D-72` in Zone 2)
  // Aligned cleanly onto the front & back swivel chair rows of all 6 spacious workstation islands!
  const V4_STUDIO_DESKS = [
    // NW Island (D-01 ~ D-06)
    { code: 'D-01', zone: 'A', zoneLabel: '西北办公岛', x: 0.205, y: 0.278 },
    { code: 'D-02', zone: 'A', zoneLabel: '西北办公岛', x: 0.275, y: 0.278 },
    { code: 'D-03', zone: 'A', zoneLabel: '西北办公岛', x: 0.345, y: 0.278 },
    { code: 'D-04', zone: 'A', zoneLabel: '西北办公岛', x: 0.205, y: 0.408 },
    { code: 'D-05', zone: 'A', zoneLabel: '西北办公岛', x: 0.275, y: 0.408 },
    { code: 'D-06', zone: 'A', zoneLabel: '西北办公岛', x: 0.345, y: 0.408 },
    // NE Island (D-07 ~ D-12 — D-08 idx 7 front swivel chair right near central crystal & music lounge!)
    { code: 'D-07', zone: 'B', zoneLabel: '东北办公岛', x: 0.655, y: 0.408 },
    { code: 'D-08', zone: 'B', zoneLabel: '东北办公岛', x: 0.725, y: 0.408 },
    { code: 'D-09', zone: 'B', zoneLabel: '东北办公岛', x: 0.795, y: 0.408 },
    { code: 'D-10', zone: 'B', zoneLabel: '东北办公岛', x: 0.655, y: 0.278 },
    { code: 'D-11', zone: 'B', zoneLabel: '东北办公岛', x: 0.725, y: 0.278 },
    { code: 'D-12', zone: 'B', zoneLabel: '东北办公岛', x: 0.795, y: 0.278 },
    // MW Island (D-13 ~ D-18)
    { code: 'D-13', zone: 'C', zoneLabel: '中左办公岛', x: 0.198, y: 0.498 },
    { code: 'D-14', zone: 'C', zoneLabel: '中左办公岛', x: 0.268, y: 0.498 },
    { code: 'D-15', zone: 'C', zoneLabel: '中左办公岛', x: 0.338, y: 0.498 },
    { code: 'D-16', zone: 'C', zoneLabel: '中左办公岛', x: 0.198, y: 0.628 },
    { code: 'D-17', zone: 'C', zoneLabel: '中左办公岛', x: 0.268, y: 0.628 },
    { code: 'D-18', zone: 'C', zoneLabel: '中左办公岛', x: 0.338, y: 0.628 },
    // ME Island (D-19 ~ D-24)
    { code: 'D-19', zone: 'D', zoneLabel: '中右办公岛', x: 0.662, y: 0.498 },
    { code: 'D-20', zone: 'D', zoneLabel: '中右办公岛', x: 0.732, y: 0.498 },
    { code: 'D-21', zone: 'D', zoneLabel: '中右办公岛', x: 0.802, y: 0.498 },
    { code: 'D-22', zone: 'D', zoneLabel: '中右办公岛', x: 0.662, y: 0.628 },
    { code: 'D-23', zone: 'D', zoneLabel: '中右办公岛', x: 0.732, y: 0.628 },
    { code: 'D-24', zone: 'D', zoneLabel: '中右办公岛', x: 0.802, y: 0.628 },
    // SW Island (D-25 ~ D-30)
    { code: 'D-25', zone: 'C', zoneLabel: '西南办公岛', x: 0.188, y: 0.718 },
    { code: 'D-26', zone: 'C', zoneLabel: '西南办公岛', x: 0.260, y: 0.718 },
    { code: 'D-27', zone: 'C', zoneLabel: '西南办公岛', x: 0.332, y: 0.718 },
    { code: 'D-28', zone: 'C', zoneLabel: '西南办公岛', x: 0.188, y: 0.848 },
    { code: 'D-29', zone: 'C', zoneLabel: '西南办公岛', x: 0.260, y: 0.848 },
    { code: 'D-30', zone: 'C', zoneLabel: '西南办公岛', x: 0.332, y: 0.848 },
    // SE Island (D-31 ~ D-36)
    { code: 'D-31', zone: 'D', zoneLabel: '东南办公岛', x: 0.668, y: 0.718 },
    { code: 'D-32', zone: 'D', zoneLabel: '东南办公岛', x: 0.740, y: 0.718 },
    { code: 'D-33', zone: 'D', zoneLabel: '东南办公岛', x: 0.812, y: 0.718 },
    { code: 'D-34', zone: 'D', zoneLabel: '东南办公岛', x: 0.668, y: 0.848 },
    { code: 'D-35', zone: 'D', zoneLabel: '东南办公岛', x: 0.740, y: 0.848 },
    { code: 'D-36', zone: 'D', zoneLabel: '东南办公岛', x: 0.812, y: 0.848 },
  ];

  // Unified 16-Plot Symmetrical Manor Grid (`P-01..P-16` on `workshop`, `T-01..T-16` on `neighbor`)
  const FARM_16_PLOTS = [
    // Left Wing (Cols x = 0.20, 0.34; Rows y = 0.36, 0.50, 0.64, 0.78)
    { idx: 0,  col: 0, row: 0, code: 'P-01', label: '1号木框菜田',  x: 0.20, y: 0.36 },
    { idx: 1,  col: 1, row: 0, code: 'P-02', label: '2号木框菜田',  x: 0.34, y: 0.36 },
    { idx: 2,  col: 0, row: 1, code: 'P-03', label: '3号木框菜田',  x: 0.20, y: 0.50 },
    { idx: 3,  col: 1, row: 1, code: 'P-04', label: '4号木框菜田',  x: 0.34, y: 0.50 },
    { idx: 4,  col: 0, row: 2, code: 'P-05', label: '5号木框菜田',  x: 0.20, y: 0.64 },
    { idx: 5,  col: 1, row: 2, code: 'P-06', label: '6号木框菜田',  x: 0.34, y: 0.64 },
    { idx: 6,  col: 0, row: 3, code: 'P-07', label: '7号木框菜田',  x: 0.20, y: 0.78 },
    { idx: 7,  col: 1, row: 3, code: 'P-08', label: '8号木框菜田',  x: 0.34, y: 0.78 },
    // Right Wing (Cols x = 0.66, 0.80; Rows y = 0.36, 0.50, 0.64, 0.78)
    { idx: 8,  col: 2, row: 0, code: 'P-09', label: '9号木框菜田',  x: 0.66, y: 0.36 },
    { idx: 9,  col: 3, row: 0, code: 'P-10', label: '10号木框菜田', x: 0.80, y: 0.36 },
    { idx: 10, col: 2, row: 1, code: 'P-11', label: '11号木框菜田', x: 0.66, y: 0.50 },
    { idx: 11, col: 3, row: 1, code: 'P-12', label: '12号木框菜田', x: 0.80, y: 0.50 },
    { idx: 12, col: 2, row: 2, code: 'P-13', label: '13号木框菜田', x: 0.66, y: 0.64 },
    { idx: 13, col: 3, row: 2, code: 'P-14', label: '14号木框菜田', x: 0.80, y: 0.64 },
    { idx: 14, col: 2, row: 3, code: 'P-15', label: '15号木框菜田', x: 0.66, y: 0.78 },
    { idx: 15, col: 3, row: 3, code: 'P-16', label: '16号木框菜田', x: 0.80, y: 0.78 },
  ];
  const V4_WORKSHOP_PADS = FARM_16_PLOTS;
  const STD_NEIGHBOR_SPOTS = FARM_16_PLOTS;

  const LEGACY_NEIGHBOR_ID_MAP = Object.freeze({
    n1: 'dept_search',
    n2: 'dept_growth',
    n3: 'dept_overseas_sg',
    n4: 'dept_agent',
    dept_sg_local: 'dept_overseas_sg',
    dept_global_mena: 'dept_overseas_global',
    dept_data_intel: 'dept_data',
    dept_sec_trust: 'dept_security',
    dept_voice_speech: 'dept_product',
    dept_design_ux: 'dept_product',
    dept_rec_engine: 'dept_eval',
    dept_dev_eff: 'dept_platform',
    dept_biz_ops: 'dept_ops',
  });

  // Single Canonical 11 Physical O-3 Department Farms (`idx 0..10`) + 3 Overseas Showcases (`idx 11..13` for shelf/admin)
  const NEIGHBOR_DEPTS_META = [
    {
      id: 'dept_agent',
      farmIdx: 0,
      group: 'pilot',
      lead: '智能体组长',
      flag: '🌴',
      deptName: '新加坡智能体组',
      deptEn: 'SG Agent Pilot',
      gardenName: '晴空椰林 Skill 基地',
      gardenEn: 'Sunny Coconut Skill Base',
      bgKey: 'dept_farm_01',
      bg: 'maps/dept_farm_01.webp',
      accent: '#38bdf8',
      badgeBgTop: 'rgba(15, 52, 78, 0.94)',
      badgeBgBot: 'rgba(9, 30, 48, 0.96)',
      tintRgba: 'rgba(56, 189, 248, 0.04)',
      vitality: 92,
      gooseName: '提问词纠察长',
      gooseHonk: '🦢 提问词纠察长：嘎！欢迎来到新加坡智能体组【晴空椰林 Skill 基地】，16块大田随便逛！',
      matKey: 'dew',
      matQty: 2,
      spots: FARM_16_PLOTS,
    },
    {
      id: 'dept_search',
      farmIdx: 1,
      neighborIdx: 0,
      group: 'o3',
      lead: '林哲',
      flag: '🌾',
      deptName: '搜索架构组',
      deptEn: 'Search Arch',
      gardenName: '金穗水车 Skill 基地',
      gardenEn: 'Golden Waterwheel Skill Base',
      bgKey: 'dept_farm_02',
      bg: 'maps/dept_farm_02.webp',
      accent: '#f59e0b',
      badgeBgTop: 'rgba(84, 46, 12, 0.94)',
      badgeBgBot: 'rgba(46, 24, 7, 0.96)',
      tintRgba: 'rgba(251, 191, 36, 0.05)',
      vitality: 91,
      gooseName: '毫秒必争',
      gooseHonk: '🦢 毫秒必争：嘎！欢迎串门搜索架构组【金穗水车 Skill 基地】，慢查询排查工具包随便下！',
      matKey: 'wood',
      matQty: 2,
      spots: FARM_16_PLOTS,
    },
    {
      id: 'dept_multimodal',
      farmIdx: 2,
      neighborIdx: 1,
      group: 'o3',
      lead: '陈默',
      flag: '🔮',
      deptName: '多模态大模型组',
      deptEn: 'Multimodal Lab',
      gardenName: '星露花谷 Skill 基地',
      gardenEn: 'Stardew Blossom Skill Base',
      bgKey: 'dept_farm_03',
      bg: 'maps/dept_farm_03.webp',
      accent: '#c084fc',
      badgeBgTop: 'rgba(56, 24, 84, 0.94)',
      badgeBgBot: 'rgba(30, 12, 48, 0.96)',
      tintRgba: 'rgba(168, 85, 247, 0.06)',
      vitality: 93,
      gooseName: '千里眼护卫',
      gooseHonk: '🦢 千里眼护卫：嘎！多模态大模型组【星露花谷 Skill 基地】的视觉比对秘籍都在田里啦！',
      matKey: 'amber',
      matQty: 1,
      spots: FARM_16_PLOTS,
    },
    {
      id: 'dept_growth',
      farmIdx: 3,
      neighborIdx: 2,
      group: 'o3',
      lead: '周敏',
      flag: '🍑',
      deptName: '商业化增长组',
      deptEn: 'Biz Growth',
      gardenName: '蜜桃暖风 Skill 基地',
      gardenEn: 'Peach Breeze Skill Base',
      bgKey: 'dept_farm_04',
      bg: 'maps/dept_farm_04.webp',
      accent: '#fb7185',
      badgeBgTop: 'rgba(82, 24, 42, 0.94)',
      badgeBgBot: 'rgba(46, 12, 24, 0.96)',
      tintRgba: 'rgba(251, 113, 133, 0.05)',
      vitality: 89,
      gooseName: '增长领航鹅',
      gooseHonk: '🦢 增长领航鹅：嘎！欢迎来到商业化增长组【蜜桃暖风 Skill 基地】，活动标题与转化包欢迎复用！',
      matKey: 'leaf',
      matQty: 2,
      spots: FARM_16_PLOTS,
    },
    {
      id: 'dept_infra',
      farmIdx: 4,
      neighborIdx: 3,
      group: 'o3',
      lead: '王凯',
      flag: '🌲',
      deptName: '云原生基建组',
      deptEn: 'Cloud Infra',
      gardenName: '苍翠松溪 Skill 基地',
      gardenEn: 'Emerald Pine Skill Base',
      bgKey: 'dept_farm_05',
      bg: 'maps/dept_farm_05.webp',
      accent: '#2dd4bf',
      badgeBgTop: 'rgba(15, 58, 56, 0.94)',
      badgeBgBot: 'rgba(8, 32, 32, 0.96)',
      tintRgba: 'rgba(45, 212, 191, 0.04)',
      vitality: 90,
      gooseName: '零故障大侠',
      gooseHonk: '🦢 零故障大侠：嘎！云原生基建组【苍翠松溪 Skill 基地】全年稳如泰山，发版自检单欢迎带走！',
      matKey: 'wood',
      matQty: 2,
      spots: FARM_16_PLOTS,
    },
    {
      id: 'dept_data',
      farmIdx: 5,
      neighborIdx: 4,
      group: 'o3',
      lead: '赵阳',
      flag: '💧',
      deptName: '数据智能平台组',
      deptEn: 'Data Platform',
      gardenName: '晶泉石阶 Skill 基地',
      gardenEn: 'Crystal Spring Skill Base',
      bgKey: 'dept_farm_06',
      bg: 'maps/dept_farm_06.webp',
      accent: '#60a5fa',
      badgeBgTop: 'rgba(20, 44, 88, 0.94)',
      badgeBgBot: 'rgba(10, 24, 52, 0.96)',
      tintRgba: 'rgba(96, 165, 250, 0.05)',
      vitality: 91,
      gooseName: '基准线考官',
      gooseHonk: '🦢 基准线考官：嘎！数据智能平台组【晶泉石阶 Skill 基地】的实验去噪模板欢迎一键复用！',
      matKey: 'dew',
      matQty: 2,
      spots: FARM_16_PLOTS,
    },
    {
      id: 'dept_security',
      farmIdx: 6,
      neighborIdx: 5,
      group: 'o3',
      lead: '孙悦',
      flag: '🎋',
      deptName: 'AI安全与风控组',
      deptEn: 'AI Trust & Safety',
      gardenName: '翠竹青石 Skill 基地',
      gardenEn: 'Bamboo Stone Skill Base',
      bgKey: 'dept_farm_07',
      bg: 'maps/dept_farm_07.webp',
      accent: '#fbbf24',
      badgeBgTop: 'rgba(78, 48, 12, 0.94)',
      badgeBgBot: 'rgba(42, 24, 8, 0.96)',
      tintRgba: 'rgba(251, 191, 36, 0.05)',
      vitality: 94,
      gooseName: '铁壁巡察鹅',
      gooseHonk: '🦢 铁壁巡察鹅：嘎！AI安全与风控组【翠竹青石 Skill 基地】脱敏护栏包已备好，欢迎取用！',
      matKey: 'amber',
      matQty: 1,
      spots: FARM_16_PLOTS,
    },
    {
      id: 'dept_product',
      farmIdx: 7,
      neighborIdx: 6,
      group: 'o3',
      lead: '吴奈',
      flag: '🌻',
      deptName: '核心产品体验组',
      deptEn: 'Core Product UX',
      gardenName: '向日葵风车 Skill 基地',
      gardenEn: 'Sunflower Mill Skill Base',
      bgKey: 'dept_farm_08',
      bg: 'maps/dept_farm_08.webp',
      accent: '#fb923c',
      badgeBgTop: 'rgba(78, 34, 18, 0.94)',
      badgeBgBot: 'rgba(42, 18, 10, 0.96)',
      tintRgba: 'rgba(251, 146, 60, 0.05)',
      vitality: 92,
      gooseName: '像素审美家',
      gooseHonk: '🦢 像素审美家：嘎！核心产品体验组【向日葵风车 Skill 基地】交互减负规范欢迎打包带走！',
      matKey: 'dew',
      matQty: 2,
      spots: FARM_16_PLOTS,
    },
    {
      id: 'dept_eval',
      farmIdx: 8,
      neighborIdx: 7,
      group: 'o3',
      lead: '文奈',
      flag: '⭐',
      deptName: 'Agent评测与标准组',
      deptEn: 'Agent Eval & Standards',
      gardenName: '白石星盘 Skill 基地',
      gardenEn: 'Astrolabe Eval Skill Base',
      bgKey: 'dept_farm_09',
      bg: 'maps/dept_farm_09.webp',
      accent: '#a78bfa',
      badgeBgTop: 'rgba(48, 28, 86, 0.94)',
      badgeBgBot: 'rgba(26, 14, 48, 0.96)',
      tintRgba: 'rgba(167, 139, 250, 0.05)',
      vitality: 96,
      gooseName: '星级评测官',
      gooseHonk: '🦢 星级评测官：嘎！Agent评测与标准组【白石星盘 Skill 基地】五星自测标尺欢迎下载对标！',
      matKey: 'amber',
      matQty: 1,
      spots: FARM_16_PLOTS,
    },
    {
      id: 'dept_platform',
      farmIdx: 9,
      neighborIdx: 8,
      group: 'o3',
      lead: '瑞灿',
      flag: '🧱',
      deptName: '研发效能工程组',
      deptEn: 'DevEx Platform',
      gardenName: '红砖钟楼 Skill 基地',
      gardenEn: 'Clocktower Brick Skill Base',
      bgKey: 'dept_farm_10',
      bg: 'maps/dept_farm_10.webp',
      accent: '#34d399',
      badgeBgTop: 'rgba(14, 62, 48, 0.94)',
      badgeBgBot: 'rgba(8, 34, 26, 0.96)',
      tintRgba: 'rgba(52, 211, 153, 0.05)',
      vitality: 95,
      gooseName: '流水线快手',
      gooseHonk: '🦢 流水线快手：嘎！研发效能工程组【红砖钟楼 Skill 基地】脚手架与单测工具随时下载！',
      matKey: 'wood',
      matQty: 2,
      spots: FARM_16_PLOTS,
    },
    {
      id: 'dept_ops',
      farmIdx: 10,
      neighborIdx: 9,
      group: 'o3',
      lead: '郑洁',
      flag: '🌸',
      deptName: '用户运营增长组',
      deptEn: 'User Ops & Growth',
      gardenName: '樱花茶垄 Skill 基地',
      gardenEn: 'Sakura Tea Skill Base',
      bgKey: 'dept_farm_11',
      bg: 'maps/dept_farm_11.webp',
      accent: '#f472b6',
      badgeBgTop: 'rgba(78, 22, 52, 0.94)',
      badgeBgBot: 'rgba(44, 12, 28, 0.96)',
      tintRgba: 'rgba(244, 114, 182, 0.05)',
      vitality: 90,
      gooseName: '排期协调官',
      gooseHonk: '🦢 排期协调官：嘎！用户运营增长组【樱花茶垄 Skill 基地】跨团队对齐卡全在这里啦！',
      matKey: 'leaf',
      matQty: 2,
      spots: FARM_16_PLOTS,
    },
    {
      id: 'dept_overseas_sg',
      farmIdx: -1,
      group: 'overseas',
      lead: 'Alex Tan',
      flag: '🇸🇬',
      deptName: '海外·狮城研发中心',
      deptEn: 'SG R&D Center',
      gardenName: '斑兰椰林茶园',
      gardenEn: 'Pandan Coconut Showcase',
      bgKey: 'dept_farm_01',
      bg: 'maps/dept_farm_01.webp',
      accent: '#34d399',
      badgeBgTop: 'rgba(14, 62, 46, 0.94)',
      badgeBgBot: 'rgba(8, 34, 26, 0.96)',
      tintRgba: 'rgba(52, 211, 153, 0.04)',
      vitality: 95,
      gooseName: '南洋向导鹅',
      gooseHonk: '🦢 南洋向导鹅：嘎！新马泰本地化词条与合规自查包全天开放下载！',
      matKey: 'dew',
      matQty: 2,
      spots: FARM_16_PLOTS,
    },
    {
      id: 'dept_overseas_apac',
      farmIdx: -1,
      group: 'overseas',
      lead: 'Grace Lim',
      flag: '🌏',
      deptName: '海外·亚太本地化组',
      deptEn: 'APAC Localization',
      gardenName: '霞光海岛果园',
      gardenEn: 'APAC Island Showcase',
      bgKey: 'dept_farm_04',
      bg: 'maps/dept_farm_04.webp',
      accent: '#fb7185',
      badgeBgTop: 'rgba(82, 24, 42, 0.94)',
      badgeBgBot: 'rgba(46, 12, 24, 0.96)',
      tintRgba: 'rgba(251, 113, 133, 0.05)',
      vitality: 90,
      gooseName: '多语领航鹅',
      gooseHonk: '🦢 多语领航鹅：嘎！亚太本地化多语词库包欢迎复用！',
      matKey: 'leaf',
      matQty: 2,
      spots: FARM_16_PLOTS,
    },
    {
      id: 'dept_overseas_global',
      farmIdx: -1,
      group: 'overseas',
      lead: 'David Lee',
      flag: '🌍',
      deptName: '海外·全球合规运营组',
      deptEn: 'Global Compliance Ops',
      gardenName: '绿洲星砂展台',
      gardenEn: 'Oasis Starlight Showcase',
      bgKey: 'dept_farm_06',
      bg: 'maps/dept_farm_06.webp',
      accent: '#2dd4bf',
      badgeBgTop: 'rgba(15, 58, 56, 0.94)',
      badgeBgBot: 'rgba(8, 32, 32, 0.96)',
      tintRgba: 'rgba(45, 212, 191, 0.05)',
      vitality: 91,
      gooseName: '跨时区信使',
      gooseHonk: '🦢 跨时区信使：嘎！阿语RTL排版自检与跨时区异步交接包随时打包带走！',
      matKey: 'amber',
      matQty: 1,
      spots: FARM_16_PLOTS,
    },
  ];

  // Derived 11-Farm Table (single source of truth; normalizes `ds.DEPT_FARMS_11` schema with `NEIGHBOR_DEPTS_META`)
  const DEPT_FARMS_11 = (function buildDeptFarms11() {
    const ds = getDS();
    const metaById = Object.create(null);
    const metaByFarmIdx = Object.create(null);
    NEIGHBOR_DEPTS_META.forEach(m => {
      if (m && m.id) metaById[m.id] = m;
      if (m && Number.isInteger(m.farmIdx) && m.farmIdx >= 0) metaByFarmIdx[m.farmIdx] = m;
    });
    if (ds && Array.isArray(ds.DEPT_FARMS_11) && ds.DEPT_FARMS_11.length === 11) {
      return ds.DEPT_FARMS_11.map((f, i) => {
        const meta = (f && f.deptId && metaById[f.deptId])
          || metaByFarmIdx[Number.isInteger(f?.idx) ? f.idx : i]
          || NEIGHBOR_DEPTS_META[i]
          || {};
        const rawBg = (f && typeof f.bg === 'string' && f.bg) ? f.bg : (meta.bg || 'maps/dept_farm_01.webp');
        const strippedBgKey = typeof rawBg === 'string' ? rawBg.replace(/^maps\//, '').replace(/\.webp$/, '') : '';
        const rawLead = (f && typeof f.lead === 'string') ? f.lead.trim() : '';
        const blockedLegacyLead = '\u675c\u5efa\u91d1';
        const safeLead = (rawLead && rawLead !== blockedLegacyLead) ? rawLead : (meta.lead || '智能体组长');
        return {
          ...meta,
          ...f,
          idx: Number.isInteger(f?.idx) ? f.idx : (Number.isInteger(meta.farmIdx) ? meta.farmIdx : i),
          deptId: (f && f.deptId) || meta.id || `dept_${i}`,
          flag: (f && (f.flag || f.icon)) || meta.flag || '🌱',
          deptName: (f && (f.deptName || f.name)) || meta.deptName || '部门 Skill 基地',
          gardenName: (f && (f.gardenName || f.farmName)) || meta.gardenName || '绿洲 Skill 基地',
          bg: rawBg,
          bgKey: (f && f.bgKey) || strippedBgKey || meta.bgKey || 'dept_farm_01',
          lead: safeLead,
          isHome: typeof f?.isHome === 'boolean' ? f.isHome : (i === 0),
        };
      });
    }
    return NEIGHBOR_DEPTS_META
      .filter(d => d.farmIdx >= 0)
      .sort((a, b) => a.farmIdx - b.farmIdx)
      .map(d => ({
        ...d,
        idx: d.farmIdx,
        deptId: d.id,
        bgKey: d.bgKey,
        bg: d.bg,
        deptName: d.deptName,
        gardenName: d.gardenName,
        flag: d.flag,
        isHome: d.farmIdx === 0,
        lead: d.lead,
      }));
  })();

  function getDynamicNeighborDeptsMeta() {
    const ds = getDS();
    if (ds && Array.isArray(ds.NEIGHBOR_DEPTS) && ds.NEIGHBOR_DEPTS.length > 0) {
      return ds.NEIGHBOR_DEPTS;
    }
    return NEIGHBOR_DEPTS_META;
  }

  function resolveNeighborFarmIdxFromState(ds, st) {
    if (st && Number.isInteger(st.activeNeighborIdx) && st.activeNeighborIdx >= 0 && st.activeNeighborIdx <= 9) {
      const fFromIdx = DEPT_FARMS_11[st.activeNeighborIdx + 1];
      if (!st.activeNeighborDeptId || st.activeNeighborDeptId === fFromIdx.deptId) {
        return st.activeNeighborIdx;
      }
    }
    const rawId = String(
      st?.activeNeighborDeptId ||
      (ds && ds.getCurrentNeighborDept && ds.getCurrentNeighborDept()?.id) ||
      'dept_search'
    ).trim();
    const mappedId = LEGACY_NEIGHBOR_ID_MAP[rawId] || rawId;
    const hitFarm = DEPT_FARMS_11.find(f => f.idx >= 1 && f.deptId === mappedId);
    if (hitFarm) {
      return hitFarm.idx - 1; // 0..9
    }
    if (st && Number.isInteger(st.activeNeighborIdx) && st.activeNeighborIdx >= 0 && st.activeNeighborIdx <= 9) {
      return st.activeNeighborIdx;
    }
    return 0; // Farm 1 (`dept_search`, `maps/dept_farm_02.webp`)
  }

  function getMyHomeDeptId(dsOpt, stOpt) {
    const ds = dsOpt || getDS();
    const st = stOpt || getState();
    const raw = (ds && typeof ds.getMyDeptId === 'function' ? ds.getMyDeptId() : '')
      || (st && (st.myDeptId || (st.employee && st.employee.deptId)))
      || 'dept_agent';
    const mapped = LEGACY_NEIGHBOR_ID_MAP[String(raw).trim()] || String(raw).trim();
    return DEPT_FARMS_11.some(f => f.deptId === mapped) ? mapped : 'dept_agent';
  }

  function getMyHomeFarmDef(dsOpt, stOpt) {
    const myId = getMyHomeDeptId(dsOpt, stOpt);
    return DEPT_FARMS_11.find(f => f.deptId === myId) || DEPT_FARMS_11[0];
  }

  function getFarm11Context(mapId, ds, st) {
    const homeFarm = getMyHomeFarmDef(ds, st);
    const curFarmIdx = mapId === 'workshop' ? homeFarm.idx : (resolveNeighborFarmIdxFromState(ds, st) + 1);
    const curFarm = DEPT_FARMS_11[curFarmIdx] || homeFarm;
    const prevFarm = DEPT_FARMS_11[(curFarmIdx + DEPT_FARMS_11.length - 1) % DEPT_FARMS_11.length];
    const nextFarm = DEPT_FARMS_11[(curFarmIdx + 1) % DEPT_FARMS_11.length];
    return { curFarmIdx, curFarm, prevFarm, nextFarm, homeFarm };
  }

  function getActiveNeighborDeptMeta(ds, st) {
    const econ = global.DioramaEconomy;
    const nbIdx = resolveNeighborFarmIdxFromState(ds, st); // 0..9 -> Farms 1..10
    const farm = DEPT_FARMS_11[nbIdx + 1] || DEPT_FARMS_11[1];
    const base = NEIGHBOR_DEPTS_META.find(m => m.id === farm.deptId) || NEIGHBOR_DEPTS_META[1];
    const prevFarm = DEPT_FARMS_11[(farm.idx + DEPT_FARMS_11.length - 1) % DEPT_FARMS_11.length];
    const nextFarm = DEPT_FARMS_11[(farm.idx + 1) % DEPT_FARMS_11.length];
    const prev = NEIGHBOR_DEPTS_META.find(m => m.id === prevFarm.deptId) || prevFarm;
    const next = NEIGHBOR_DEPTS_META.find(m => m.id === nextFarm.deptId) || nextFarm;

    let vitality = base.vitality;
    let gooseName = base.gooseName;
    if (econ && typeof econ.getNeighborDeptById === 'function') {
      try {
        const eObj = econ.getNeighborDeptById(base.id);
        if (eObj) {
          if (Number.isFinite(eObj.vitality)) vitality = eObj.vitality;
          if (eObj.gooseName) gooseName = eObj.gooseName;
        }
      } catch (_) {}
    }

    return {
      ...base,
      idx: farm.idx,
      activeNeighborIdx: nbIdx,
      lead: farm.lead,
      vitality,
      gooseName,
      prev,
      next,
    };
  }

  // Calibrated v31.0 Stormy Misty Lighthouse Wooden Bridge (`maps/map_lighthouse.webp?v=31.0`)
  // Left stormy shore (`x: 0.06..0.28`) -> wooden suspension bridge -> warm golden right lighthouse terrace (`x: 0.78..0.90`)
  const LIGHTHOUSE_CTRL_PTS = [
    { x: 0.060, y: 0.678 },
    { x: 0.140, y: 0.668 },
    { x: 0.220, y: 0.646 },
    { x: 0.295, y: 0.622 },
    { x: 0.395, y: 0.590 },
    { x: 0.505, y: 0.556 },
    { x: 0.610, y: 0.514 },
    { x: 0.710, y: 0.470 },
    { x: 0.795, y: 0.448 },
  ];

  function catmullRomPoint(p0, p1, p2, p3, t) {
    const t2 = t * t;
    const t3 = t2 * t;
    return {
      x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
      y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
    };
  }

  function buildSmoothBridgeSpline(ctrl, subSteps = 8) {
    const pts = [];
    const n = ctrl.length;
    for (let i = 0; i < n - 1; i++) {
      const p0 = ctrl[Math.max(0, i - 1)];
      const p1 = ctrl[i];
      const p2 = ctrl[Math.min(n - 1, i + 1)];
      const p3 = ctrl[Math.min(n - 1, i + 2)];
      const steps = i === n - 2 ? subSteps + 1 : subSteps;
      for (let s = 0; s < steps; s++) {
        pts.push(catmullRomPoint(p0, p1, p2, p3, s / subSteps));
      }
    }
    return pts;
  }

  const FALLBACK_LIGHTHOUSE_GEOM = Object.freeze({
    plazaCx: 0.825,
    plazaCy: 0.442,
    rx: 0.095,
    ry: 0.060,
    bridgeHalfWidth: 0.042,
    subSteps: 16,
    ctrlPts: LIGHTHOUSE_CTRL_PTS,
  });

  function getLighthouseGeom() {
    return global.OasisModules?.Pathfinder?.LIGHTHOUSE_GEOM || FALLBACK_LIGHTHOUSE_GEOM;
  }

  const LIGHTHOUSE_CURVE = buildSmoothBridgeSpline(LIGHTHOUSE_CTRL_PTS, FALLBACK_LIGHTHOUSE_GEOM.subSteps);
  const BRIDGE_HALF_WIDTH = FALLBACK_LIGHTHOUSE_GEOM.bridgeHalfWidth;

  // v17.0 Precomputed C1-Continuous Tangents & Cumulative Arc-Length Table for Zero-Stutter Bridge Walk!
  const LIGHTHOUSE_ARC_LEN = [0];
  const LIGHTHOUSE_TANGENTS = [];
  for (let i = 1; i < LIGHTHOUSE_CURVE.length; i++) {
    const prev = LIGHTHOUSE_CURVE[i - 1];
    const cur = LIGHTHOUSE_CURVE[i];
    LIGHTHOUSE_ARC_LEN.push(LIGHTHOUSE_ARC_LEN[i - 1] + Math.hypot(cur.x - prev.x, cur.y - prev.y));
  }
  const LIGHTHOUSE_TOTAL_ARC = LIGHTHOUSE_ARC_LEN[LIGHTHOUSE_ARC_LEN.length - 1] || 1;
  for (let i = 0; i < LIGHTHOUSE_CURVE.length; i++) {
    const pPrev = LIGHTHOUSE_CURVE[Math.max(0, i - 1)];
    const pNext = LIGHTHOUSE_CURVE[Math.min(LIGHTHOUSE_CURVE.length - 1, i + 1)];
    const vx = pNext.x - pPrev.x;
    const vy = pNext.y - pPrev.y;
    const len = Math.max(1e-6, Math.hypot(vx, vy));
    LIGHTHOUSE_TANGENTS.push({ tx: vx / len, ty: vy / len });
  }

  function sampleLighthouseSpineByArc(targetS) {
    const s = Math.max(0, Math.min(LIGHTHOUSE_TOTAL_ARC, targetS));
    let lo = 0;
    let hi = LIGHTHOUSE_ARC_LEN.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (LIGHTHOUSE_ARC_LEN[mid] <= s) lo = mid;
      else hi = mid;
    }
    const s0 = LIGHTHOUSE_ARC_LEN[lo];
    const s1 = LIGHTHOUSE_ARC_LEN[hi];
    const u = s1 > s0 ? (s - s0) / (s1 - s0) : 0;
    const a = LIGHTHOUSE_CURVE[lo];
    const b = LIGHTHOUSE_CURVE[hi];
    const ta = LIGHTHOUSE_TANGENTS[lo];
    const tb = LIGHTHOUSE_TANGENTS[hi];
    const rtx = ta.tx + (tb.tx - ta.tx) * u;
    const rty = ta.ty + (tb.ty - ta.ty) * u;
    const tLen = Math.max(1e-6, Math.hypot(rtx, rty));
    const tx = rtx / tLen;
    const ty = rty / tLen;
    return {
      x: a.x + (b.x - a.x) * u,
      y: a.y + (b.y - a.y) * u,
      tx,
      ty,
      nx: -ty,
      ny: tx,
      arcS: s,
    };
  }

  const GOOSE_PATROL_LOOP = [
    { x: 0.485, y: 0.340 },
    { x: 0.515, y: 0.540 },
    { x: 0.500, y: 0.760 },
    { x: 0.480, y: 0.540 },
  ];

  const XIAODU_PATROL_SPOTS = [
    { x: 0.532, y: 0.488, pause: 2.4 },
    { x: 0.498, y: 0.275, pause: 2.6 },
    { x: 0.545, y: 0.325, pause: 2.8 },
    { x: 0.498, y: 0.568, pause: 1.8 },
    { x: 0.288, y: 0.265, pause: 2.5 },
    { x: 0.498, y: 0.725, pause: 2.2 },
  ];

  function closestPointOnSegment(px, py, ax, ay, bx, by) {
    const vx = bx - ax;
    const vy = by - ay;
    const lenSq = vx * vx + vy * vy;
    if (lenSq < 1e-9) return { x: ax, y: ay, t: 0, dist: Math.hypot(px - ax, py - ay), tx: 1, ty: 0 };
    const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq));
    const cx = ax + t * vx;
    const cy = ay + t * vy;
    const len = Math.sqrt(lenSq);
    return { x: cx, y: cy, t, dist: Math.hypot(px - cx, py - cy), tx: vx / len, ty: vy / len };
  }

  function queryLighthouseCurve(x, y) {
    const lg = getLighthouseGeom();
    const plazaCx = lg.plazaCx, plazaCy = lg.plazaCy, rx = lg.rx, ry = lg.ry;
    const bridgeHalf = lg.bridgeHalfWidth || BRIDGE_HALF_WIDTH;
    const normPlaza = Math.hypot((x - plazaCx) / rx, (y - plazaCy) / ry);

    let best = null;
    for (let i = 0; i < LIGHTHOUSE_CURVE.length - 1; i++) {
      const a = LIGHTHOUSE_CURVE[i];
      const b = LIGHTHOUSE_CURVE[i + 1];
      const cp = closestPointOnSegment(x, y, a.x, a.y, b.x, b.y);
      if (!best || cp.dist < best.dist) {
        const ta = LIGHTHOUSE_TANGENTS[i];
        const tb = LIGHTHOUSE_TANGENTS[i + 1];
        const rtx = ta.tx + (tb.tx - ta.tx) * cp.t;
        const rty = ta.ty + (tb.ty - ta.ty) * cp.t;
        const tLen = Math.max(1e-6, Math.hypot(rtx, rty));
        const tx = rtx / tLen;
        const ty = rty / tLen;
        const arcS = LIGHTHOUSE_ARC_LEN[i] + (LIGHTHOUSE_ARC_LEN[i + 1] - LIGHTHOUSE_ARC_LEN[i]) * cp.t;
        const lat = (x - cp.x) * (-ty) + (y - cp.y) * tx;
        best = {
          x: cp.x,
          y: cp.y,
          dist: cp.dist,
          curvePos: i + cp.t,
          arcS,
          lat,
          tx,
          ty,
        };
      }
    }

    if (normPlaza <= 1.0) {
      return {
        inside: true,
        onPlaza: true,
        onBridgeBand: Boolean(best && best.dist <= bridgeHalf),
        x,
        y,
        spineX: best ? best.x : x,
        spineY: best ? best.y : y,
        curvePos: best ? best.curvePos : (LIGHTHOUSE_CURVE.length - 1),
        arcS: best ? best.arcS : LIGHTHOUSE_TOTAL_ARC,
        lat: best ? best.lat : 0,
        tx: best ? best.tx : -0.8,
        ty: best ? best.ty : -0.6,
      };
    }

    if (best && best.dist <= bridgeHalf) {
      return {
        inside: true,
        onPlaza: false,
        onBridgeBand: true,
        x,
        y,
        spineX: best.x,
        spineY: best.y,
        curvePos: best.curvePos,
        arcS: best.arcS,
        lat: best.lat,
        tx: best.tx,
        ty: best.ty,
      };
    }

    const ang = Math.atan2((y - plazaCy) / ry, (x - plazaCx) / rx);
    const rimX = plazaCx + Math.cos(ang) * rx * 0.96;
    const rimY = plazaCy + Math.sin(ang) * ry * 0.96;
    const rimDist = Math.hypot(x - rimX, y - rimY);

    if (best && best.dist - bridgeHalf < rimDist) {
      const dx = x - best.x;
      const dy = y - best.y;
      const d = Math.max(1e-6, Math.hypot(dx, dy));
      const clampedDist = Math.min(d, bridgeHalf * 0.94);
      return {
        inside: false,
        onPlaza: false,
        onBridgeBand: false,
        x: best.x + (dx / d) * clampedDist,
        y: best.y + (dy / d) * clampedDist,
        spineX: best.x,
        spineY: best.y,
        curvePos: best.curvePos,
        arcS: best.arcS,
        lat: Math.max(-bridgeHalf * 0.94, Math.min(bridgeHalf * 0.94, best.lat)),
        tx: best.tx,
        ty: best.ty,
      };
    }

    const rimTx = -Math.sin(ang) * rx;
    const rimTy = Math.cos(ang) * ry;
    const rimTLen = Math.max(1e-6, Math.hypot(rimTx, rimTy));
    return {
      inside: false,
      onPlaza: true,
      onBridgeBand: false,
      x: rimX,
      y: rimY,
      spineX: plazaCx,
      spineY: plazaCy,
      curvePos: LIGHTHOUSE_CURVE.length - 1,
      arcS: LIGHTHOUSE_TOTAL_ARC,
      lat: 0,
      tx: rimTx / rimTLen,
      ty: rimTy / rimTLen,
    };
  }

  // Physical Sliding Obstacle Colliders (`studio`, `sanctuary`, `workshop`, `neighbor`)
  // Consumes single source of truth from `OasisModules.Pathfinder` when loaded (with identical fallback!).
  const FALLBACK_STUDIO_RECT_OBSTACLES = Object.freeze([
    Object.freeze({ id: 'nw_wall',          x1: 0.000, y1: 0.000, x2: 0.245, y2: 0.180 }),
    Object.freeze({ id: 'jukebox_counter',  x1: 0.865, y1: 0.155, x2: 0.958, y2: 0.245 }),
    Object.freeze({ id: 'island_nw',        x1: 0.168, y1: 0.315, x2: 0.382, y2: 0.365 }),
    Object.freeze({ id: 'island_ne',        x1: 0.618, y1: 0.315, x2: 0.812, y2: 0.365 }),
    Object.freeze({ id: 'island_mw',        x1: 0.158, y1: 0.535, x2: 0.376, y2: 0.585 }),
    Object.freeze({ id: 'island_me',        x1: 0.624, y1: 0.535, x2: 0.842, y2: 0.585 }),
    Object.freeze({ id: 'island_sw',        x1: 0.148, y1: 0.755, x2: 0.372, y2: 0.805 }),
    Object.freeze({ id: 'island_se',        x1: 0.628, y1: 0.755, x2: 0.852, y2: 0.805 }),
  ]);
  const FALLBACK_STUDIO_CRYSTAL_ELLIPSE = Object.freeze({ cx: 0.500, cy: 0.530, rx: 0.028, ry: 0.020 });

  // Upper-roof storefront collider on `workshop` & `neighbor` (prevents standing/walking on roof while front porch `y >= 0.27` & all 16 plots stay 100% open!)
  const FALLBACK_WORKSHOP_RECT_OBSTACLES = Object.freeze([
    Object.freeze({ id: 'north_shop_roof', x1: 0.405, y1: 0.000, x2: 0.595, y2: 0.255 }),
  ]);

  const FALLBACK_SANCTUARY_POND_GEOM = Object.freeze({
    isWishingPoolCenter: true,
    cx: 0.500,
    cy: 0.588,
    rxIn: 0.156,
    ryIn: 0.112,
    rxOut: 0.308,
    ryOut: 0.224,
    bridgeHalfAng: 0.35,
    trunkCx: 0.500,
    trunkCy: 0.310,
    trunkRx: 0.220,
    trunkRy: 0.125,
  });

  const FALLBACK_GACHA_WALK_GEOM = Object.freeze({
    plazaCx: 0.500,
    plazaCy: 0.610,
    plazaRx: 0.250,
    plazaRy: 0.230,
    bridgeMinX: 0.060,
    bridgeMaxX: 0.940,
    bridgeMinY: 0.500,
    bridgeMaxY: 0.600,
    stairMinX: 0.440,
    stairMaxX: 0.560,
    stairMinY: 0.800,
    stairMaxY: 0.920,
  });

  const FALLBACK_SANCTUARY_BP_TEMPLE_GEOM = Object.freeze({
    courtCx: 0.500,
    courtCy: 0.560,
    courtRx: 0.245,
    courtRy: 0.145,
    stepsMinX: 0.375,
    stepsMaxX: 0.625,
    stepsMinY: 0.440,
    stepsMaxY: 0.540,
    bridgeMinX: 0.440,
    bridgeMaxX: 0.560,
    bridgeMinY: 0.640,
    bridgeMaxY: 0.920,
  });

  const FALLBACK_MAP_OUTER_BOUNDS = Object.freeze({
    studio:            Object.freeze({ minX: 0.042, maxX: 0.958, minY: 0.145, maxY: 0.935 }),
    courtyard:         Object.freeze({ minX: 0.080, maxX: 0.920, minY: 0.240, maxY: 0.900 }),
    plaza:             Object.freeze({ minX: 0.080, maxX: 0.920, minY: 0.220, maxY: 0.880 }),
    skill_plaza:       Object.freeze({ minX: 0.080, maxX: 0.920, minY: 0.340, maxY: 0.930 }),
    pizza_kitchen:     Object.freeze({ minX: 0.120, maxX: 0.880, minY: 0.360, maxY: 0.900 }),
    workshop:          Object.freeze({ minX: 0.025, maxX: 0.975, minY: 0.120, maxY: 0.960 }),
    sanctuary:         Object.freeze({ minX: 0.085, maxX: 0.915, minY: 0.380, maxY: 0.935 }),
    palace:            Object.freeze({ minX: 0.065, maxX: 0.935, minY: 0.255, maxY: 0.925 }),
    gallery:           Object.freeze({ minX: 0.110, maxX: 0.890, minY: 0.425, maxY: 0.895 }),
    gallery_pizza:     Object.freeze({ minX: 0.030, maxX: 0.970, minY: 0.580, maxY: 0.900 }),
    gallery_architect: Object.freeze({ minX: 0.030, maxX: 0.970, minY: 0.580, maxY: 0.900 }),
    gallery_prod:      Object.freeze({ minX: 0.030, maxX: 0.970, minY: 0.580, maxY: 0.900 }),
    gallery_biz:       Object.freeze({ minX: 0.030, maxX: 0.970, minY: 0.580, maxY: 0.900 }),
    neighbor:          Object.freeze({ minX: 0.025, maxX: 0.975, minY: 0.120, maxY: 0.960 }),
    lighthouse:        Object.freeze({ minX: 0.045, maxX: 0.930, minY: 0.355, maxY: 0.745 }),
    gacha:             Object.freeze({ minX: 0.060, maxX: 0.940, minY: 0.380, maxY: 0.920 }),
    gacha_hall:        Object.freeze({ minX: 0.115, maxX: 0.885, minY: 0.295, maxY: 0.885 }),
  });

  function getStudioRectObstacles() {
    return global.OasisModules?.Pathfinder?.STUDIO_RECT_OBSTACLES || FALLBACK_STUDIO_RECT_OBSTACLES;
  }
  function getStudioCrystalEllipse() {
    return global.OasisModules?.Pathfinder?.STUDIO_CRYSTAL_ELLIPSE || FALLBACK_STUDIO_CRYSTAL_ELLIPSE;
  }
  function getWorkshopRectObstacles() {
    return global.OasisModules?.Pathfinder?.WORKSHOP_RECT_OBSTACLES || FALLBACK_WORKSHOP_RECT_OBSTACLES;
  }
  function getSanctuaryPondGeom() {
    return global.OasisModules?.Pathfinder?.SANCTUARY_POND_GEOM || FALLBACK_SANCTUARY_POND_GEOM;
  }
  function getSanctuaryBpTempleGeom() {
    return global.OasisModules?.Pathfinder?.SANCTUARY_BP_TEMPLE_GEOM || FALLBACK_SANCTUARY_BP_TEMPLE_GEOM;
  }
  function getGachaWalkGeom() {
    return global.OasisModules?.Pathfinder?.GACHA_WALK_GEOM || FALLBACK_GACHA_WALK_GEOM;
  }
  function getMapOuterBounds(mapId) {
    if (mapId === 'palace') return FALLBACK_MAP_OUTER_BOUNDS.palace;
    const tbl = global.OasisModules?.Pathfinder?.MAP_OUTER_BOUNDS || FALLBACK_MAP_OUTER_BOUNDS;
    return tbl[mapId] || tbl.studio || FALLBACK_MAP_OUTER_BOUNDS.studio;
  }

  const SANCTUARY_BRIDGE_WAYPOINTS = Object.freeze([
    { id: 'sw', ang:  Math.PI * 0.75, outerX: 0.318, outerY: 0.665, innerX: 0.405, innerY: 0.585 },
    { id: 'se', ang:  Math.PI * 0.25, outerX: 0.682, outerY: 0.665, innerX: 0.595, innerY: 0.585 },
    { id: 'nw', ang: -Math.PI * 0.75, outerX: 0.318, outerY: 0.335, innerX: 0.402, innerY: 0.422 },
    { id: 'ne', ang: -Math.PI * 0.25, outerX: 0.682, outerY: 0.335, innerX: 0.598, innerY: 0.422 },
  ]);

  function isPointInRectBox(x, y, r) {
    return x > r.x1 && x < r.x2 && y > r.y1 && y < r.y2;
  }

  function minRectEdgeClearance(x, y, r) {
    return Math.min(x - r.x1, r.x2 - x, y - r.y1, r.y2 - y);
  }

  function resolveRectObstacle(px, py, nx, ny, r) {
    if (!isPointInRectBox(nx, ny, r)) return { x: nx, y: ny };
    const eps = 0.0012;
    const hasPrev = Number.isFinite(px) && Number.isFinite(py);
    if (hasPrev && isPointInRectBox(px, py, r)) {
      // Never trap if starting inside: allow any outward progress toward nearest edge!
      if (minRectEdgeClearance(nx, ny, r) <= minRectEdgeClearance(px, py, r) + 1e-6) {
        return { x: nx, y: ny };
      }
      return { x: px, y: py };
    }

    if (hasPrev) {
      const canSlideX = !isPointInRectBox(nx, py, r);
      const canSlideY = !isPointInRectBox(px, ny, r);
      if (canSlideX && !canSlideY) {
        const clampedY = py <= (r.y1 + r.y2) * 0.5 ? Math.min(py, r.y1 - eps) : Math.max(py, r.y2 + eps);
        return { x: nx, y: clampedY };
      }
      if (canSlideY && !canSlideX) {
        const clampedX = px <= (r.x1 + r.x2) * 0.5 ? Math.min(px, r.x1 - eps) : Math.max(px, r.x2 + eps);
        return { x: clampedX, y: ny };
      }
      if (canSlideX && canSlideY) {
        if (Math.abs(nx - px) >= Math.abs(ny - py)) {
          const clampedY = py <= (r.y1 + r.y2) * 0.5 ? Math.min(py, r.y1 - eps) : Math.max(py, r.y2 + eps);
          return { x: nx, y: clampedY };
        }
        const clampedX = px <= (r.x1 + r.x2) * 0.5 ? Math.min(px, r.x1 - eps) : Math.max(px, r.x2 + eps);
        return { x: clampedX, y: ny };
      }
    }

    const dLeft = nx - r.x1;
    const dRight = r.x2 - nx;
    const dTop = ny - r.y1;
    const dBot = r.y2 - ny;
    const minD = Math.min(dLeft, dRight, dTop, dBot);
    if (minD === dBot) return { x: nx, y: r.y2 + eps };
    if (minD === dTop) return { x: nx, y: r.y1 - eps };
    if (minD === dLeft) return { x: r.x1 - eps, y: ny };
    return { x: r.x2 + eps, y: ny };
  }

  function resolveEllipseObstacle(px, py, nx, ny, cx, cy, rx, ry) {
    const dNext = Math.hypot((nx - cx) / rx, (ny - cy) / ry);
    if (dNext >= 1.0) return { x: nx, y: ny };

    const hasPrev = Number.isFinite(px) && Number.isFinite(py);
    if (hasPrev) {
      const dPrev = Math.hypot((px - cx) / rx, (py - cy) / ry);
      if (dPrev < 0.992) {
        if (dNext >= dPrev - 1e-6) return { x: nx, y: ny };
        return { x: px, y: py };
      }
      const ang = Math.atan2((py - cy) / ry, (px - cx) / rx);
      const rtx = -Math.sin(ang) * rx;
      const rty = Math.cos(ang) * ry;
      const rLen = Math.max(1e-6, Math.hypot(rtx, rty));
      const ux = rtx / rLen;
      const uy = rty / rLen;
      const moveX = nx - px;
      const moveY = ny - py;
      const dot = moveX * ux + moveY * uy;
      const sx = px + ux * dot;
      const sy = py + uy * dot;
      const sAng = Math.atan2((sy - cy) / ry, (sx - cx) / rx);
      const sDist = Math.hypot((sx - cx) / rx, (sy - cy) / ry);
      if (sDist < 1.004) {
        return {
          x: cx + Math.cos(sAng) * rx * 1.005,
          y: cy + Math.sin(sAng) * ry * 1.005,
        };
      }
      return { x: sx, y: sy };
    }

    const ang = Math.atan2((ny - cy) / ry, (nx - cx) / rx);
    return {
      x: cx + Math.cos(ang) * rx * 1.01,
      y: cy + Math.sin(ang) * ry * 1.01,
    };
  }

  function isOnSanctuaryStoneBridge(theta, halfAng = getSanctuaryPondGeom().bridgeHalfAng) {
    const absT = Math.abs(theta);
    return (
      Math.abs(absT - Math.PI * 0.25) <= halfAng ||
      Math.abs(absT - Math.PI * 0.75) <= halfAng
    );
  }

  function resolveSanctuaryPondAndTrunk(px, py, nx, ny) {
    const g = getSanctuaryPondGeom();
    let cur = resolveEllipseObstacle(px, py, nx, ny, g.trunkCx, g.trunkCy, g.trunkRx, g.trunkRy);
    if (g.isWishingPoolCenter) {
      return resolveEllipseObstacle(px, py, cur.x, cur.y, g.cx, g.cy, g.rxIn, g.ryIn);
    }
    const rIn = Math.hypot((cur.x - g.cx) / g.rxIn, (cur.y - g.cy) / g.ryIn);
    const rOut = Math.hypot((cur.x - g.cx) / g.rxOut, (cur.y - g.cy) / g.ryOut);
    if (rIn <= 1.0 || rOut >= 1.0) {
      return cur;
    }

    const theta = Math.atan2((cur.y - g.cy) / g.ryOut, (cur.x - g.cx) / g.rxOut);
    if (isOnSanctuaryStoneBridge(theta, g.bridgeHalfAng)) {
      return cur;
    }

    const hasPrev = Number.isFinite(px) && Number.isFinite(py);
    if (hasPrev) {
      const prevRIn = Math.hypot((px - g.cx) / g.rxIn, (py - g.cy) / g.ryIn);
      const prevROut = Math.hypot((px - g.cx) / g.rxOut, (py - g.cy) / g.ryOut);
      const prevTheta = Math.atan2((py - g.cy) / g.ryOut, (px - g.cx) / g.rxOut);
      const prevInWater = prevRIn > 1.005 && prevROut < 0.995 && !isOnSanctuaryStoneBridge(prevTheta, g.bridgeHalfAng);
      if (prevInWater) {
        // Never trap if already in water: allow walking toward inner platform, outer bank, or bridge!
        const prevBankDist = Math.min(prevRIn - 1.0, 1.0 - prevROut);
        const nextBankDist = Math.min(rIn - 1.0, 1.0 - rOut);
        if (nextBankDist <= prevBankDist + 1e-5) return cur;
      }

      if (prevRIn > 0.96 && prevROut < 1.04 && isOnSanctuaryStoneBridge(prevTheta, g.bridgeHalfAng + 0.04)) {
        // Smoothly glide along stone bridge railing without stalling!
        const diagAngles = [Math.PI * 0.25, Math.PI * 0.75, -Math.PI * 0.25, -Math.PI * 0.75];
        let bestCenter = diagAngles[0];
        let bestDiff = Infinity;
        for (const da of diagAngles) {
          let df = Math.atan2(Math.sin(theta - da), Math.cos(theta - da));
          if (Math.abs(df) < bestDiff) {
            bestDiff = Math.abs(df);
            bestCenter = da;
          }
        }
        const signedDiff = Math.atan2(Math.sin(theta - bestCenter), Math.cos(theta - bestCenter));
        const clampedAng = bestCenter + Math.sign(signedDiff || 1) * (g.bridgeHalfAng * 0.96);
        return {
          x: g.cx + Math.cos(clampedAng) * g.rxOut * rOut,
          y: g.cy + Math.sin(clampedAng) * g.ryOut * rOut,
        };
      }

      if (prevRIn <= 1.03) {
        // Came from central stone rune platform -> slide tangentially along inner stone rim toward nearest bridge
        const rtx = -Math.sin(prevTheta) * g.rxIn;
        const rty = Math.cos(prevTheta) * g.ryIn;
        const rLen = Math.max(1e-6, Math.hypot(rtx, rty));
        const ux = rtx / rLen, uy = rty / rLen;
        const dot = (cur.x - px) * ux + (cur.y - py) * uy;
        const sx = px + ux * dot;
        const sy = py + uy * dot;
        const sAng = Math.atan2((sy - g.cy) / g.ryIn, (sx - g.cx) / g.rxIn);
        return {
          x: g.cx + Math.cos(sAng) * g.rxIn * 0.992,
          y: g.cy + Math.sin(sAng) * g.ryIn * 0.992,
        };
      }

      // Came from outer grass bank -> slide tangentially along outer pond bank toward nearest stone bridge
      const rtx = -Math.sin(prevTheta) * g.rxOut;
      const rty = Math.cos(prevTheta) * g.ryOut;
      const rLen = Math.max(1e-6, Math.hypot(rtx, rty));
      const ux = rtx / rLen, uy = rty / rLen;
      const dot = (cur.x - px) * ux + (cur.y - py) * uy;
      const sx = px + ux * dot;
      const sy = py + uy * dot;
      const sAng = Math.atan2((sy - g.cy) / g.ryOut, (sx - g.cx) / g.rxOut);
      return {
        x: g.cx + Math.cos(sAng) * g.rxOut * 1.006,
        y: g.cy + Math.sin(sAng) * g.ryOut * 1.006,
      };
    }

    // Static push-out (e.g. click goal inside pond water -> snap to nearest rim or bridge)
    if (rIn - 1.0 < 1.0 - rOut) {
      const angIn = Math.atan2((cur.y - g.cy) / g.ryIn, (cur.x - g.cx) / g.rxIn);
      return { x: g.cx + Math.cos(angIn) * g.rxIn * 0.985, y: g.cy + Math.sin(angIn) * g.ryIn * 0.985 };
    }
    return { x: g.cx + Math.cos(theta) * g.rxOut * 1.012, y: g.cy + Math.sin(theta) * g.ryOut * 1.012 };
  }

  function segmentIntersectsRectBox(ax, ay, bx, by, r) {
    for (let i = 1; i <= 12; i++) {
      const u = i / 13;
      const sx = ax + (bx - ax) * u;
      const sy = ay + (by - ay) * u;
      if (isPointInRectBox(sx, sy, r)) return true;
    }
    return false;
  }

  function clampToMapWalkable(mapId, nx, ny, isAstral, prevX, prevY) {
    const x = Math.max(0.025, Math.min(0.975, nx));
    const y = Math.max(0.080, Math.min(0.960, ny));

    if (mapId === 'lighthouse') {
      const q = queryLighthouseCurve(x, y);
      return { x: q.x, y: q.y };
    }

    const b = getMapOuterBounds(mapId);

    if (mapId === 'plaza') {
      return {
        x: Math.max(b.minX, Math.min(b.maxX, x)),
        y: Math.max(b.minY, Math.min(b.maxY, y)),
      };
    }

    if (mapId === 'skill_plaza') {
      let sx = Math.max(b.minX, Math.min(b.maxX, x));
      let sy = Math.max(b.minY, Math.min(b.maxY, y));
      if (!isAstral) {
        const c = resolveEllipseObstacle(prevX, prevY, sx, sy, 0.500, 0.585, 0.118, 0.105);
        sx = Math.max(b.minX, Math.min(b.maxX, c.x));
        sy = Math.max(b.minY, Math.min(b.maxY, c.y));
      }
      return { x: sx, y: sy };
    }

    if (mapId === 'courtyard') {
      const cb = getCourtyardThemeMeta(null, getState()).walkBounds || b;
      return {
        x: Math.max(cb.minX, Math.min(cb.maxX, x)),
        y: Math.max(cb.minY, Math.min(cb.maxY, y)),
      };
    }

    if (mapId === 'pizza_kitchen' || isGallerySubMap(mapId)) {
      return {
        x: Math.max(b.minX, Math.min(b.maxX, x)),
        y: Math.max(b.minY, Math.min(b.maxY, y)),
      };
    }

    if (mapId === 'palace') {
      // Full-bleed rectangular Royal Starlight Treasury hall (`v33.9`, zero diamond black void!)
      const getPalaceLimits = (valX) => {
        const cx = Math.max(0.065, Math.min(0.935, valX));
        const minY = 0.255;
        // Bottom crimson benches/urns start around y=0.835; center south doorway opens cleanly to y=0.925.
        const maxY = (cx >= 0.435 && cx <= 0.565) ? 0.925 : 0.835;
        return { minY, maxY };
      };
      let px = Math.max(0.065, Math.min(0.935, x));
      let lim = getPalaceLimits(px);
      let py = Math.max(lim.minY, Math.min(lim.maxY, y));
      if (!isAstral) {
        // Curved grand reception desk (`0.500, 0.285`), left outfits dais (`0.200, 0.505`), right scroll vault dais (`0.800, 0.505`)
        let c = resolveEllipseObstacle(prevX, prevY, px, py, 0.500, 0.285, 0.105, 0.068);
        c = resolveEllipseObstacle(prevX, prevY, c.x, c.y, 0.200, 0.505, 0.095, 0.105);
        c = resolveEllipseObstacle(prevX, prevY, c.x, c.y, 0.800, 0.505, 0.095, 0.105);
        px = Math.max(0.065, Math.min(0.935, c.x));
        lim = getPalaceLimits(px);
        py = Math.max(lim.minY, Math.min(lim.maxY, c.y));
      }
      return { x: px, y: py };
    }

    if (mapId === 'gallery') {
      let gx = Math.max(b.minX, Math.min(b.maxX, x));
      let gy = Math.max(b.minY, Math.min(b.maxY, y));
      if (!isAstral && !isMvpMode()) {
        const c = resolveEllipseObstacle(prevX, prevY, gx, gy, 0.500, 0.285, 0.048, 0.030);
        gx = Math.max(b.minX, Math.min(b.maxX, c.x));
        gy = Math.max(b.minY, Math.min(b.maxY, c.y));
      }
      return { x: gx, y: gy };
    }

    if (mapId === 'neighbor' || mapId === 'workshop') {
      let wx = Math.max(b.minX, Math.min(b.maxX, x));
      let wy = Math.max(b.minY, Math.min(b.maxY, y));
      const wsObs = getWorkshopRectObstacles();
      if (!isAstral && wsObs.length > 0) {
        for (let i = 0; i < wsObs.length; i++) {
          const c = resolveRectObstacle(prevX, prevY, wx, wy, wsObs[i]);
          wx = c.x;
          wy = c.y;
        }
        wx = Math.max(b.minX, Math.min(b.maxX, wx));
        wy = Math.max(b.minY, Math.min(b.maxY, wy));
      }
      return { x: wx, y: wy };
    }

    if (mapId === 'gacha_hall') {
      const getGachaLimits = (valX) => {
        const cx = Math.max(0.115, Math.min(0.885, valX));
        let minY = 0.300;
        if (cx > 0.68) minY = Math.max(minY, 0.300 + 0.58 * (cx - 0.68));
        let maxY = 0.885;
        if (cx < 0.26) maxY = Math.min(maxY, 0.780 + 0.65 * (cx - 0.115));
        return { minY, maxY: Math.max(minY, maxY) };
      };
      let gx = Math.max(0.115, Math.min(0.885, x));
      let glim = getGachaLimits(gx);
      let gy = Math.max(glim.minY, Math.min(glim.maxY, y));
      if (!isAstral) {
        // Smoothly slide around the central golden armillary sphere plinth (`0.500, 0.495`)
        const c = resolveEllipseObstacle(prevX, prevY, gx, gy, 0.500, 0.495, 0.086, 0.054);
        gx = Math.max(0.115, Math.min(0.885, c.x));
        glim = getGachaLimits(gx);
        gy = Math.max(glim.minY, Math.min(glim.maxY, c.y));
      }
      return { x: gx, y: gy };
    }

    if (mapId === 'gacha') {
      const g = getGachaWalkGeom();
      const gx = Math.max(b.minX, Math.min(b.maxX, x));
      const gy = Math.max(b.minY, Math.min(b.maxY, y));
      if (isAstral) return { x: gx, y: gy };
      const inPlaza = Math.hypot((gx - g.plazaCx) / g.plazaRx, (gy - g.plazaCy) / g.plazaRy) <= 1.0;
      const inBridge = gx >= g.bridgeMinX && gx <= g.bridgeMaxX && gy >= g.bridgeMinY && gy <= g.bridgeMaxY;
      const inStair = gx >= g.stairMinX && gx <= g.stairMaxX && gy >= g.stairMinY && gy <= g.stairMaxY;
      if (inPlaza || inBridge || inStair) return { x: gx, y: gy };

      // Project onto closest point of the 3 walkable stone regions (Plaza ellipse / Side Bridges / South Stair)
      const ang = Math.atan2((gy - g.plazaCy) / g.plazaRy, (gx - g.plazaCx) / g.plazaRx);
      const pPlaza = {
        x: g.plazaCx + Math.cos(ang) * (g.plazaRx - 0.004),
        y: g.plazaCy + Math.sin(ang) * (g.plazaRy - 0.004),
      };
      const pBridge = {
        x: Math.max(g.bridgeMinX, Math.min(g.bridgeMaxX, gx)),
        y: Math.max(g.bridgeMinY, Math.min(g.bridgeMaxY, gy)),
      };
      const pStair = {
        x: Math.max(g.stairMinX, Math.min(g.stairMaxX, gx)),
        y: Math.max(g.stairMinY, Math.min(g.stairMaxY, gy)),
      };
      const cands = [pPlaza, pBridge, pStair];
      let best = pPlaza;
      let bestD = Infinity;
      for (let i = 0; i < cands.length; i++) {
        const d = Math.hypot(cands[i].x - gx, cands[i].y - gy);
        if (d < bestD) { bestD = d; best = cands[i]; }
      }
      return best;
    }

    if (mapId === 'sanctuary') {
      const cx = Math.max(b.minX, Math.min(b.maxX, x));
      const cy = Math.max(b.minY, Math.min(b.maxY, y));
      if (isAstral) return { x: cx, y: cy };
      if (sanctuaryMode === 'bp_healing') {
        const bp = getSanctuaryBpTempleGeom();
        const inCourt = Math.hypot((cx - bp.courtCx) / bp.courtRx, (cy - bp.courtCy) / bp.courtRy) <= 1.0;
        const inSteps = cx >= bp.stepsMinX && cx <= bp.stepsMaxX && cy >= bp.stepsMinY && cy <= bp.stepsMaxY;
        const inBridge = cx >= bp.bridgeMinX && cx <= bp.bridgeMaxX && cy >= bp.bridgeMinY && cy <= bp.bridgeMaxY;
        if (inCourt || inSteps || inBridge) return { x: cx, y: cy };
        const ang = Math.atan2((cy - bp.courtCy) / bp.courtRy, (cx - bp.courtCx) / bp.courtRx);
        const pCourt = {
          x: bp.courtCx + Math.cos(ang) * (bp.courtRx - 0.004),
          y: bp.courtCy + Math.sin(ang) * (bp.courtRy - 0.004),
        };
        const pSteps = {
          x: Math.max(bp.stepsMinX, Math.min(bp.stepsMaxX, cx)),
          y: Math.max(bp.stepsMinY, Math.min(bp.stepsMaxY, cy)),
        };
        const pBridge = {
          x: Math.max(bp.bridgeMinX, Math.min(bp.bridgeMaxX, cx)),
          y: Math.max(bp.bridgeMinY, Math.min(bp.bridgeMaxY, cy)),
        };
        const cands = [pCourt, pSteps, pBridge];
        let best = pCourt;
        let bestD = Infinity;
        for (let i = 0; i < cands.length; i++) {
          const d = Math.hypot(cands[i].x - cx, cands[i].y - cy);
          if (d < bestD) { bestD = d; best = cands[i]; }
        }
        return best;
      }
      const res = resolveSanctuaryPondAndTrunk(prevX, prevY, cx, cy);
      return {
        x: Math.max(b.minX, Math.min(b.maxX, res.x)),
        y: Math.max(b.minY, Math.min(b.maxY, res.y)),
      };
    }

    // Default: `studio`
    // v32.1 Mega 80-Seat Country Office Wings (CN / US / SG / JP):
    // Wide open central cross corridors (`x: 0.44..0.56`, `y: 0.47..0.57`) + open walkable aisles across all 4 bays!
    if (isMvpMode()) {
      const inEastHall = y >= 0.435 && y <= 0.585;
      let sx = Math.max(0.075, Math.min(inEastHall ? 0.938 : 0.915, x));
      let sy = Math.max(0.145, Math.min(0.915, y));
      if (!isAstral && sy < 0.192 && (sx < 0.340 || sx > 0.660)) {
        sy = 0.192;
      }
      return { x: sx, y: sy };
    }

    let sx = Math.max(b.minX, Math.min(b.maxX, x));
    let sy = Math.max(b.minY, Math.min(b.maxY, y));
    if (!isAstral) {
      const stObs = getStudioRectObstacles();
      for (let i = 0; i < stObs.length; i++) {
        const c = resolveRectObstacle(prevX, prevY, sx, sy, stObs[i]);
        sx = c.x;
        sy = c.y;
      }
      const cryMeta = getStudioCrystalEllipse();
      const cry = resolveEllipseObstacle(
        prevX, prevY, sx, sy,
        cryMeta.cx, cryMeta.cy,
        cryMeta.rx, cryMeta.ry
      );
      sx = Math.max(b.minX, Math.min(b.maxX, cry.x));
      sy = Math.max(b.minY, Math.min(b.maxY, cry.y));
    }
    return { x: sx, y: sy };
  }

  function isPositionBlocked(rawX, rawY, mapIdOpt, isAstralOpt) {
    const mapId = String(mapIdOpt || getState()?.currentMap || 'studio');
    const isAstral = isAstralOpt !== undefined ? Boolean(isAstralOpt) : Boolean(getState()?.astral);
    const curW = getMapWorldWidth(mapId);
    const curH = getMapWorldHeight(mapId);
    const nx = Math.abs(rawX) > 2 ? (Number(rawX) / curW) : Number(rawX);
    const ny = Math.abs(rawY) > 2 ? (Number(rawY) / curH) : Number(rawY);
    if (!Number.isFinite(nx) || !Number.isFinite(ny)) return true;

    if (mapId === 'courtyard') {
      const cb = getCourtyardThemeMeta(null, getState()).walkBounds || FALLBACK_MAP_OUTER_BOUNDS.courtyard;
      return nx < cb.minX || nx > cb.maxX || ny < cb.minY || ny > cb.maxY;
    }

    const b = getMapOuterBounds(mapId);
    if (nx < b.minX || nx > b.maxX || ny < b.minY || ny > b.maxY) return true;

    if (mapId === 'lighthouse') {
      return !queryLighthouseCurve(nx, ny).inside;
    }

    if (mapId === 'workshop' || mapId === 'neighbor') {
      if (isAstral) return false;
      const wsObs = getWorkshopRectObstacles();
      for (let i = 0; i < wsObs.length; i++) {
        if (isPointInRectBox(nx, ny, wsObs[i])) return true;
      }
      return false;
    }

    if (isAstral) return false;

    if (mapId === 'plaza') {
      return false;
    }

    if (mapId === 'skill_plaza') {
      return Math.hypot((nx - 0.500) / 0.118, (ny - 0.585) / 0.105) < 1.0;
    }

    if (mapId === 'pizza_kitchen' || isGallerySubMap(mapId)) {
      return false;
    }

    if (mapId === 'palace') {
      if (nx < 0.065 || nx > 0.935) return true;
      const minY = 0.255;
      const maxY = (nx >= 0.435 && nx <= 0.565) ? 0.925 : 0.835;
      if (ny < minY || ny > maxY) return true;
      if (Math.hypot((nx - 0.500) / 0.105, (ny - 0.285) / 0.068) < 1.0) return true;
      if (Math.hypot((nx - 0.200) / 0.095, (ny - 0.505) / 0.105) < 1.0) return true;
      if (Math.hypot((nx - 0.800) / 0.095, (ny - 0.505) / 0.105) < 1.0) return true;
      return false;
    }

    if (mapId === 'gallery') {
      return !isMvpMode() && Math.hypot((nx - 0.500) / 0.048, (ny - 0.285) / 0.030) < 1.0;
    }

    if (mapId === 'gacha_hall') {
      if (nx < 0.115 || nx > 0.885) return true;
      const minY = nx > 0.68 ? 0.300 + 0.58 * (nx - 0.68) : 0.300;
      const maxY = nx < 0.26 ? 0.780 + 0.65 * (nx - 0.115) : 0.885;
      if (ny < minY || ny > maxY) return true;
      return Math.hypot((nx - 0.500) / 0.086, (ny - 0.495) / 0.054) < 1.0;
    }

    if (mapId === 'gacha') {
      const g = getGachaWalkGeom();
      if (Math.hypot((nx - g.plazaCx) / g.plazaRx, (ny - g.plazaCy) / g.plazaRy) <= 1.0) return false;
      if (nx >= g.bridgeMinX && nx <= g.bridgeMaxX && ny >= g.bridgeMinY && ny <= g.bridgeMaxY) return false;
      if (nx >= g.stairMinX && nx <= g.stairMaxX && ny >= g.stairMinY && ny <= g.stairMaxY) return false;
      return true;
    }

    if (mapId === 'sanctuary') {
      if (sanctuaryMode === 'bp_healing') {
        const bp = getSanctuaryBpTempleGeom();
        if (Math.hypot((nx - bp.courtCx) / bp.courtRx, (ny - bp.courtCy) / bp.courtRy) <= 1.0) return false;
        if (nx >= bp.stepsMinX && nx <= bp.stepsMaxX && ny >= bp.stepsMinY && ny <= bp.stepsMaxY) return false;
        if (nx >= bp.bridgeMinX && nx <= bp.bridgeMaxX && ny >= bp.bridgeMinY && ny <= bp.bridgeMaxY) return false;
        return true;
      }
      const g = getSanctuaryPondGeom();
      if (Math.hypot((nx - g.trunkCx) / g.trunkRx, (ny - g.trunkCy) / g.trunkRy) < 1.0) {
        return true;
      }
      if (g.isWishingPoolCenter) {
        return Math.hypot((nx - g.cx) / g.rxIn, (ny - g.cy) / g.ryIn) < 1.0;
      }
      const rIn = Math.hypot((nx - g.cx) / g.rxIn, (ny - g.cy) / g.ryIn);
      const rOut = Math.hypot((nx - g.cx) / g.rxOut, (ny - g.cy) / g.ryOut);
      if (rIn <= 1.0 || rOut >= 1.0) return false;
      const theta = Math.atan2((ny - g.cy) / g.ryOut, (nx - g.cx) / g.rxOut);
      return !isOnSanctuaryStoneBridge(theta, g.bridgeHalfAng);
    }

    // Default: `studio`
    if (isMvpMode()) {
      if (nx < 0.085 || nx > 0.915 || ny < 0.145 || ny > 0.915) return true;
      if (ny < 0.192 && (nx < 0.340 || nx > 0.660)) return true;
      return false;
    }

    const stObs = getStudioRectObstacles();
    for (let i = 0; i < stObs.length; i++) {
      if (isPointInRectBox(nx, ny, stObs[i])) return true;
    }
    const cry = getStudioCrystalEllipse();
    if (Math.hypot((nx - cry.cx) / cry.rx, (ny - cry.cy) / cry.ry) < 1.0) {
      return true;
    }
    return false;
  }

  function stepWasdWithTangentSlide(mapId, px, py, dirX, dirY, stepLen, isAstral) {
    const rawNx = px + dirX * stepLen;
    const rawNy = py + dirY * stepLen;

    if (mapId === 'lighthouse') {
      const qRaw = queryLighthouseCurve(rawNx, rawNy);
      if (qRaw.inside) {
        return { x: qRaw.x, y: qRaw.y };
      }
      const qCur = queryLighthouseCurve(px, py);
      if (qCur.onPlaza && !qCur.onBridgeBand) {
        const lg = getLighthouseGeom();
        const plazaCx = lg.plazaCx, plazaCy = lg.plazaCy, rx = lg.rx, ry = lg.ry;
        const ang = Math.atan2((py - plazaCy) / ry, (px - plazaCx) / rx);
        const rtx = -Math.sin(ang) * rx;
        const rty = Math.cos(ang) * ry;
        const rLen = Math.max(1e-6, Math.hypot(rtx, rty));
        const ux = rtx / rLen, uy = rty / rLen;
        const dotRim = dirX * ux + dirY * uy;
        if (Math.abs(dotRim) > 0.06) {
          const sign = dotRim >= 0 ? 1 : -1;
          const sFactor = Math.max(0.76, Math.abs(dotRim));
          const sx = px + ux * sign * stepLen * sFactor + (plazaCx - px) * stepLen * 1.2;
          const sy = py + uy * sign * stepLen * sFactor + (plazaCy - py) * stepLen * 1.2;
          const qPl = queryLighthouseCurve(sx, sy);
          return { x: qPl.x, y: qPl.y };
        }
        return { x: qRaw.x, y: qRaw.y };
      }

      const dot = dirX * qCur.tx + dirY * qCur.ty;
      if (Math.abs(dot) > 0.05) {
        const sign = dot >= 0 ? 1 : -1;
        const glideSpeed = stepLen * Math.max(0.80, Math.abs(dot));
        const nextArcS = Math.max(0, Math.min(LIGHTHOUSE_TOTAL_ARC, qCur.arcS + sign * glideSpeed));
        const sp = sampleLighthouseSpineByArc(nextArcS);
        const maxLat = BRIDGE_HALF_WIDTH * 0.88;
        const nextLat = Math.max(-maxLat, Math.min(maxLat, qCur.lat * 0.92));
        const gx = sp.x + sp.nx * nextLat;
        const gy = sp.y + sp.ny * nextLat;
        const qGlide = queryLighthouseCurve(gx, gy);
        return { x: qGlide.x, y: qGlide.y };
      }
      return { x: qRaw.x, y: qRaw.y };
    }

    // Smooth axis-separated wall sliding (`if blocked(nx, ny), try (nx, curY), else try (curX, ny)`)
    if (!isPositionBlocked(rawNx, rawNy, mapId, isAstral)) {
      return { x: rawNx, y: rawNy };
    }
    if (Math.abs(dirX) > 1e-5 && !isPositionBlocked(rawNx, py, mapId, isAstral)) {
      return { x: rawNx, y: py };
    }
    if (Math.abs(dirY) > 1e-5 && !isPositionBlocked(px, rawNy, mapId, isAstral)) {
      return { x: px, y: rawNy };
    }

    return clampToMapWalkable(mapId, rawNx, rawNy, isAstral, px, py);
  }

  function computeMapWaypoints(mapId, fx, fy, rawTx, rawTy, isAstral) {
    const goal = clampToMapWalkable(mapId, rawTx, rawTy, isAstral);

    if (mapId === 'lighthouse') {
      const qStart = queryLighthouseCurve(fx, fy);
      const qGoal = queryLighthouseCurve(goal.x, goal.y);
      const arcDiff = qGoal.arcS - qStart.arcS;
      const wps = [];
      if (Math.abs(arcDiff) > 0.024) {
        const numSteps = Math.max(6, Math.min(48, Math.ceil(Math.abs(arcDiff) / 0.015)));
        const maxLat = BRIDGE_HALF_WIDTH * 0.85;
        const startLat = Math.max(-maxLat, Math.min(maxLat, qStart.lat));
        const endLat = qGoal.onPlaza ? 0 : Math.max(-maxLat, Math.min(maxLat, qGoal.lat));
        for (let step = 1; step < numSteps; step++) {
          const u = step / numSteps;
          const uSmooth = u * u * (3 - 2 * u);
          const s = qStart.arcS + arcDiff * u;
          const sp = sampleLighthouseSpineByArc(s);
          const lat = startLat + (endLat - startLat) * uSmooth;
          let wx = sp.x + sp.nx * lat;
          let wy = sp.y + sp.ny * lat;
          if (qGoal.onPlaza && u > 0.78) {
            const blend = (u - 0.78) / 0.22;
            const bSmooth = blend * blend * (3 - 2 * blend);
            wx = wx * (1 - bSmooth) + goal.x * bSmooth;
            wy = wy * (1 - bSmooth) + goal.y * bSmooth;
          }
          const cw = clampToMapWalkable('lighthouse', wx, wy, isAstral);
          wps.push({ x: cw.x, y: cw.y });
        }
      }
      wps.push({ x: goal.x, y: goal.y });
      return wps;
    }

    if (mapId === 'palace' && !isAstral) {
      const wps = [];
      const midX = (fx + goal.x) * 0.5;
      const midY = (fy + goal.y) * 0.5;
      if (Math.hypot((midX - 0.500) / 0.078, (midY - 0.295) / 0.052) < 1.0) {
        wps.push({ x: fx < 0.5 ? 0.410 : 0.590, y: 0.365 });
      }
      wps.push({ x: goal.x, y: goal.y });
      return wps;
    }

    if (!isAstral && global.OasisModules && global.OasisModules.Pathfinder && typeof global.OasisModules.Pathfinder.findSmoothPath === 'function') {
      const aStarPts = global.OasisModules.Pathfinder.findSmoothPath(mapId, fx, fy, goal.x, goal.y, {
        isAstral: false,
        isWalkableFn: (tx, ty) => {
          const cl = clampToMapWalkable(mapId, tx, ty, false);
          return Math.hypot(cl.x - tx, cl.y - ty) < 0.0025;
        },
      });
      if (Array.isArray(aStarPts) && aStarPts.length > 0) {
        return aStarPts;
      }
    }

    if (mapId === 'sanctuary' && !isAstral) {
      const g = getSanctuaryPondGeom();
      const startRIn = Math.hypot((fx - g.cx) / g.rxIn, (fy - g.cy) / g.ryIn);
      const goalRIn = Math.hypot((goal.x - g.cx) / g.rxIn, (goal.y - g.cy) / g.ryIn);
      const startInner = startRIn <= 1.05;
      const goalInner = goalRIn <= 1.05;
      const wps = [];
      if (startInner !== goalInner) {
        // Route across the closest of the 4 diagonal stone bridges!
        let bestBr = SANCTUARY_BRIDGE_WAYPOINTS[0];
        let bestCost = Infinity;
        for (const br of SANCTUARY_BRIDGE_WAYPOINTS) {
          const pA = startInner ? { x: br.innerX, y: br.innerY } : { x: br.outerX, y: br.outerY };
          const pB = startInner ? { x: br.outerX, y: br.outerY } : { x: br.innerX, y: br.innerY };
          const cost = Math.hypot(fx - pA.x, fy - pA.y) + Math.hypot(pB.x - goal.x, pB.y - goal.y);
          if (cost < bestCost) {
            bestCost = cost;
            bestBr = br;
          }
        }
        if (startInner) {
          wps.push({ x: bestBr.innerX, y: bestBr.innerY });
          wps.push({ x: bestBr.outerX, y: bestBr.outerY });
        } else {
          wps.push({ x: bestBr.outerX, y: bestBr.outerY });
          wps.push({ x: bestBr.innerX, y: bestBr.innerY });
        }
      } else if (!startInner && !goalInner) {
        // Outer bank to outer bank: check if straight line cuts across the water moat
        const midX = (fx + goal.x) * 0.5;
        const midY = (fy + goal.y) * 0.5;
        const midROut = Math.hypot((midX - g.cx) / g.rxOut, (midY - g.cy) / g.ryOut);
        if (midROut < 0.96) {
          // Route via central island bridges or outer southern/northern bank
          const southDetourY = 0.785;
          wps.push({ x: fx < 0.5 ? 0.305 : 0.695, y: southDetourY });
          wps.push({ x: goal.x < 0.5 ? 0.305 : 0.695, y: southDetourY });
        }
      }
      wps.push({ x: goal.x, y: goal.y });
      return wps;
    }

    if (mapId === 'studio' && !isAstral) {
      const stObs = getStudioRectObstacles();
      const hitsDesk = stObs.some(r => segmentIntersectsRectBox(fx, fy, goal.x, goal.y, r));
      if (hitsDesk) {
        const wps = [];
        const crossY = (fy >= 0.416 && fy <= 0.688) ? fy : 0.495;
        const centralX = fx <= 0.5 ? 0.456 : 0.544;
        if (Math.abs(fy - crossY) > 0.025 && !stObs.some(r => segmentIntersectsRectBox(fx, fy, centralX, fy, r))) {
          wps.push({ x: centralX, y: fy });
        } else {
          wps.push({ x: fx, y: crossY });
          wps.push({ x: centralX, y: crossY });
        }
        if (!stObs.some(r => segmentIntersectsRectBox(centralX, goal.y, goal.x, goal.y, r))) {
          wps.push({ x: centralX, y: goal.y });
        } else {
          const safeGoalAisleY = goal.y < 0.31 ? 0.285 : (goal.y > 0.845 ? 0.865 : 0.495);
          wps.push({ x: centralX, y: safeGoalAisleY });
          wps.push({ x: goal.x, y: safeGoalAisleY });
        }
        wps.push({ x: goal.x, y: goal.y });
        return wps;
      }
    }

    return [{ x: goal.x, y: goal.y }];
  }

  // 6 Symmetrical Gilded Exhibit Frames in `gallery` (`MAPS.gallery.frames`)
  const GALLERY_EXHIBIT_FRAMES = [
    { frameIdx: 0, x: 0.118, y: 0.585, standX: 0.172, standY: 0.612, wing: 'W' },
    { frameIdx: 1, x: 0.200, y: 0.435, standX: 0.252, standY: 0.468, wing: 'W' },
    { frameIdx: 2, x: 0.285, y: 0.340, standX: 0.336, standY: 0.378, wing: 'W' },
    { frameIdx: 3, x: 0.715, y: 0.340, standX: 0.664, standY: 0.378, wing: 'E' },
    { frameIdx: 4, x: 0.800, y: 0.435, standX: 0.748, standY: 0.468, wing: 'E' },
    { frameIdx: 5, x: 0.882, y: 0.585, standX: 0.828, standY: 0.612, wing: 'E' },
  ];

  // v22.0 6-Map Star-Hub World Layout (Minimal Clean Labels across `studio`, `gallery`, `workshop`, `palace`, `sanctuary`, `lighthouse`)
  function patchV4WorldLayout() {
    const ds = getDS();
    if (!ds || !ds.MAPS) return;
    const st = ds.state;

    const mvp = isMvpMode();

    // 1A. Ensure `gallery` (`🏆 GPD Top Skill` in MVP: 3 Centered Role TOP 1 + 3 Architectural Sub-Gallery Wings)
    if (!ds.MAPS.gallery) {
      ds.MAPS.gallery = {
        id: 'gallery',
        bg: 'maps/map_gallery.webp?v=33.0',
        icon: mvp ? '🏆' : '🏛️',
        shortZh: mvp ? 'GPD Top Skill' : '知识画廊',
        shortEn: mvp ? 'GPD Top Skill' : 'Knowledge Gallery',
        shortJa: mvp ? 'GPD Top Skill' : 'ナレッジギャラリー',
        titleZh: mvp ? '🏆 GPD Top Skill · 3大方向 TOP 1 & 主题展馆' : '🏛️ 知识画廊 · 中央主厅 & 四大未来科技展馆',
        titleEn: mvp ? '🏆 GPD Top Skill · 3 Role TOP 1 & Wings' : '🏛️ Knowledge Gallery · Main Hall & 4 Futuristic Wings',
        titleJa: mvp ? '🏆 GPD Top Skill · 3部門 TOP 1 & テーマ展示館' : '🏛️ ナレッジギャラリー',
        subtitleZh: mvp ? '点击中央 3 座大理石 TOP 1 展台，或步入北侧 3 座拱门展馆直接逛展复用' : '中央 4 座巅峰 TOP 1 精品 · 推门步入四大未来科技长廊展馆',
        subtitleEn: mvp ? 'Click 3 Marble TOP 1 Pedestals or Walk Through the 3 North Archways' : '4 Pinnacle TOP 1 Pedestals · 4 Futuristic Museum Wings',
        curatorPos: mvp
          ? { x: 0.145, y: 0.650, standPos: { x: 0.215, y: 0.680 }, r: 0.100 }
          : { x: 0.500, y: 0.255, standPos: { x: 0.500, y: 0.335 }, r: 0.105 },
        frames: GALLERY_EXHIBIT_FRAMES.map(f => ({ ...f })),
        defaultSpawn: { x: 0.500, y: 0.745 },
        walkBounds: { minX: 0.110, maxX: 0.890, minY: 0.425, maxY: 0.895 },
        portals: [],
      };
    }
    ds.MAPS.gallery.bg = 'maps/map_gallery.webp?v=33.0';
    ds.MAPS.gallery.icon = mvp ? '🏆' : '🏛️';
    ds.MAPS.gallery.shortZh = mvp ? 'GPD Top Skill' : '知识画廊';
    ds.MAPS.gallery.shortEn = mvp ? 'GPD Top Skill' : 'Knowledge Gallery';
    ds.MAPS.gallery.shortJa = mvp ? 'GPD Top Skill' : 'ナレッジギャラリー';
    ds.MAPS.gallery.titleZh = mvp ? '🏆 GPD Top Skill · 3大方向 TOP 1 & 主题展馆' : '🏛️ 知识画廊 · 中央主厅 & 四大未来科技展馆';
    ds.MAPS.gallery.titleEn = mvp ? '🏆 GPD Top Skill · 3 Role TOP 1 & Wings' : '🏛️ Knowledge Gallery · Main Hall & 4 Futuristic Wings';
    ds.MAPS.gallery.titleJa = mvp ? '🏆 GPD Top Skill · 3部門 TOP 1 & テーマ展示館' : '🏛️ ナレッジギャラリー';
    ds.MAPS.gallery.subtitleZh = mvp ? '点击中央 3 座大理石 TOP 1 展台，或步入北侧 3 座拱门展馆直接逛展复用' : '中央 4 座巅峰 TOP 1 精品 · 推门步入四大未来科技长廊展馆';
    ds.MAPS.gallery.curatorPos = mvp
      ? { x: 0.145, y: 0.650, standPos: { x: 0.215, y: 0.680 }, r: 0.100 }
      : { x: 0.500, y: 0.255, standPos: { x: 0.500, y: 0.335 }, r: 0.105 };
    if (!Array.isArray(ds.MAPS.gallery.frames) || ds.MAPS.gallery.frames.length < 6) {
      ds.MAPS.gallery.frames = GALLERY_EXHIBIT_FRAMES.map(f => ({ ...f }));
    }
    ds.MAPS.gallery.defaultSpawn = { x: 0.500, y: 0.745 };
    ds.MAPS.gallery.portals = [
      {
        id: mvp ? 'portal_gallery_to_plaza' : 'portal_gallery_to_studio',
        to: mvp ? 'plaza' : 'studio',
        dir: 'S',
        x: 0.500,
        y: 0.895,
        standX: 0.500,
        standY: 0.765,
        r: 0.082,
        targetSpawn: mvp ? { x: 0.680, y: 0.350 } : { x: 0.580, y: 0.295 },
        labelZh: mvp ? '🚪 回广场' : '🚪 回大厅',
        labelEn: mvp ? '🚪 Back to Plaza' : '🚪 Office Hall',
        labelJa: mvp ? '🚪 プラザへ戻る' : '🚪 ホールへ戻る',
        color: '#38bdf8',
        vfx: 'return_arch',
      },
    ];

    // 1A-2. Register Futuristic Extended Museum Sub-Galleries (comfortable spawn `0.175, 0.740` >= 0.139 away from return door!)
    GALLERY_SUB_WING_LIST.forEach(wing => {
      const activeWing = getGalleryWingDefForMap(wing.id);
      ds.MAPS[wing.id] = {
        id: wing.id,
        bg: wing.bg,
        icon: wing.icon,
        shortZh: wing.shortZh,
        shortEn: wing.shortEn,
        shortJa: wing.shortJa,
        titleZh: wing.titleZh,
        titleEn: wing.titleEn,
        titleJa: wing.titleJa,
        subtitleZh: '漫步未来科技长廊 · 点击任意大屏作品直接查看与一键复用',
        subtitleEn: 'Stroll Futuristic Museum Corridor · Click Any Artwork to Inspect & Reuse',
        defaultSpawn: { x: 0.175, y: 0.740 },
        walkBounds: { minX: 0.030, maxX: 0.970, minY: 0.580, maxY: 0.900 },
        portals: [
          {
            id: `portal_${wing.id}_to_gallery`,
            to: 'gallery',
            dir: 'W',
            x: 0.036,
            y: 0.730,
            r: 0.048,
            targetSpawn: { x: activeWing.standX, y: activeWing.standY },
            labelZh: mvp ? '🚪 返回 GPD Top Skill 主厅' : '🚪 返回知识画廊大厅',
            labelEn: '🚪 Back to GPD Top Skill Hall',
            labelJa: '🚪 GPD Top Skill ホールへ戻る',
            color: wing.glowHex,
            vfx: 'return_arch',
          },
        ],
      };
    });

    // 1B. Ensure `palace` (`👑 皇室星辉兑奖圣殿`, 2.0x Panoramic Hall) map metadata exists
    if (!ds.MAPS.palace) {
      ds.MAPS.palace = {
        id: 'palace',
        bg: 'maps/map_palace.webp?v=34.0',
        worldScale: 2.0,
        worldWidth: PALACE_WORLD_W,
        worldHeight: PALACE_WORLD_H,
        icon: '👑',
        shortZh: '星光兑换',
        shortEn: 'Royal Starlight Treasury',
        titleZh: '👑 皇室星辉兑奖圣殿 · 实物豪礼与传说臻品',
        titleEn: '👑 Royal Starlight Treasury · Gifts, Scrolls & Legendary Outfits',
        subtitleZh: '2.0x 超大恢弘皇室珍宝殿堂 · 可兑现实实物豪礼、📜 传说 SR/SSR 宠物自制券与 👑 5★ 全图特效神装',
        subtitleEn: 'Grand Panoramic Royal Treasury · Redeem Physical Gifts, Legendary Pet Scrolls & 5★ Outfits',
        conciergePos: { x: 0.500, y: 0.245, standPos: { x: 0.500, y: 0.375 }, r: 0.115 },
        legendaryOutfitsPos: { x: 0.200, y: 0.515, standPos: { x: 0.305, y: 0.555 }, r: 0.115 },
        petScrollVaultPos: { x: 0.800, y: 0.515, standPos: { x: 0.695, y: 0.555 }, r: 0.115 },
        defaultSpawn: { x: 0.500, y: 0.545 },
        walkBounds: { minX: 0.065, maxX: 0.935, minY: 0.255, maxY: 0.925 },
        portals: [],
      };
    }
    ds.MAPS.palace.bg = 'maps/map_palace.webp?v=34.0';
    ds.MAPS.palace.worldScale = 2.0;
    ds.MAPS.palace.worldWidth = PALACE_WORLD_W;
    ds.MAPS.palace.worldHeight = PALACE_WORLD_H;
    ds.MAPS.palace.icon = '👑';
    ds.MAPS.palace.shortZh = '星光兑换';
    ds.MAPS.palace.shortEn = 'Royal Starlight Treasury';
    ds.MAPS.palace.titleZh = '👑 皇室星辉兑奖圣殿 · 实物豪礼与传说臻品';
    ds.MAPS.palace.titleEn = '👑 Royal Starlight Treasury · Gifts, Scrolls & Legendary Outfits';
    ds.MAPS.palace.subtitleZh = '2.0x 超大恢弘皇室珍宝殿堂 · 可兑现实实物豪礼、📜 传说 SR/SSR 宠物自制券与 👑 5★ 全图特效神装';
    ds.MAPS.palace.subtitleEn = 'Grand Panoramic Royal Treasury · Redeem Physical Gifts, Legendary Pet Scrolls & 5★ Outfits';
    ds.MAPS.palace.conciergePos = { x: 0.500, y: 0.245, standPos: { x: 0.500, y: 0.375 }, r: 0.115 };
    ds.MAPS.palace.legendaryOutfitsPos = { x: 0.200, y: 0.515, standPos: { x: 0.305, y: 0.555 }, r: 0.115 };
    ds.MAPS.palace.petScrollVaultPos = { x: 0.800, y: 0.515, standPos: { x: 0.695, y: 0.555 }, r: 0.115 };
    ds.MAPS.palace.defaultSpawn = { x: 0.500, y: 0.545 };
    ds.MAPS.palace.walkBounds = { minX: 0.065, maxX: 0.935, minY: 0.255, maxY: 0.925 };
    ds.MAPS.palace.portals = [
      {
        id: 'portal_palace_to_plaza',
        to: mvp ? 'plaza' : 'studio',
        dir: 'S',
        x: 0.500,
        y: 0.900,
        standX: 0.500,
        standY: 0.820,
        r: 0.085,
        targetSpawn: mvp ? { x: 0.500, y: 0.660 } : { x: 0.500, y: 0.785 },
        labelZh: '🏛️ 返回绿洲中央广场',
        labelEn: '🏛️ Back to Oasis Central Plaza',
        labelJa: '🏛️ オアシス中央プラザへ戻る',
        color: '#fbbf24',
        vfx: 'return_arch',
      },
    ];

    try {
      delete ds.MAPS.bazaar;
      delete ds.MAPS.wardrobe;
    } catch (_) {}

    // 1C. Register Brand-New Airy Central Hub `plaza` (`🏛️ 绿洲中央广场`, `maps/map_plaza.webp?v=32.1`)
    // ZERO desks! 5 pixel-verified iconic architectural gateways around the sunlit plaza perimeter!
    ds.MAPS.plaza = {
      id: 'plaza',
      bg: 'maps/map_plaza.webp?v=32.1',
      icon: '🏛️',
      shortZh: '绿洲中央广场',
      shortEn: 'Oasis Central Plaza',
      shortJa: 'オアシス中央プラザ',
      titleZh: '🏛️ 绿洲中央广场 · 5大标志入口',
      titleEn: '🏛️ Oasis Central Plaza · 5 Iconic Gateways',
      titleJa: '🏛️ オアシス中央プラザ · 5大ランドマーク入口',
      subtitleZh: '点击或走近四周 5 座标志建筑大门，一键畅游世界树、GPD Top Skill、部门 Skill 基地与星光兑换',
      subtitleEn: 'Click or walk into any of the 5 iconic gateways around the sunlit plaza',
      defaultSpawn: { x: 0.500, y: 0.520 },
      walkBounds: { minX: 0.080, maxX: 0.920, minY: 0.220, maxY: 0.880 },
      portals: [
        {
          id: 'portal_plaza_to_sanctuary',
          to: 'sanctuary',
          dir: 'N',
          x: 0.500,
          y: 0.210,
          standX: 0.500,
          standY: 0.295,
          r: 0.076,
          targetSpawn: { x: 0.500, y: 0.755 },
          labelZh: '🌳 世界树（公开心声 / 公告 / 🔒 匿名与 BP 对话）',
          labelEn: '🌳 World Tree (Voices / Board / 🔒 Anonymous BP Chat)',
          labelJa: '🌳 世界樹（公開の声 / お知らせ / 🔒 匿名 BP 相談）',
          color: '#10b981',
          vfx: 'emerald_arch',
        },
        {
          id: 'portal_plaza_to_gallery',
          to: 'gallery',
          dir: 'NE',
          x: 0.770,
          y: 0.240,
          standX: 0.720,
          standY: 0.320,
          r: 0.074,
          targetSpawn: { x: 0.500, y: 0.740 },
          labelZh: '🏆 GPD Top Skill',
          labelEn: '🏆 GPD Top Skill',
          labelJa: '🏆 GPD Top Skill',
          color: '#38bdf8',
          vfx: 'holo_arch',
        },
        {
          id: 'portal_plaza_to_workshop',
          to: 'skill_plaza',
          dir: 'E',
          x: 0.890,
          y: 0.450,
          standX: 0.805,
          standY: 0.480,
          r: 0.074,
          targetSpawn: { x: 0.330, y: 0.780 },
          labelZh: '🌾 Skill 菜园广场（7 大业务线 × 4 国田园）',
          labelEn: '🌾 Skill Garden Plaza (7 Business Lines × 4 Maps)',
          labelJa: '🌾 スキル菜園広場（7事業ライン × 4菜園）',
          color: '#f59e0b',
          vfx: 'amber_gears',
        },
        {
          id: 'portal_plaza_to_palace',
          to: 'palace',
          dir: 'S',
          x: 0.500,
          y: 0.790,
          standX: 0.500,
          standY: 0.700,
          r: 0.074,
          targetSpawn: { x: 0.500, y: 0.545 },
          labelZh: '👑 星光兑奖圣殿（实物豪礼 · 传说宠物券 · 5★神装）',
          labelEn: '👑 Royal Starlight Treasury (Gifts · Pet Scrolls · 5★ Outfits)',
          labelJa: '👑 皇室スターライト聖殿（実物景品・伝説ペット券・5★衣装）',
          color: '#fbbf24',
          vfx: 'royal_carpet',
        },
        {
          id: 'portal_plaza_to_studio',
          to: 'studio',
          dir: 'W',
          x: 0.120,
          y: 0.480,
          standX: 0.215,
          standY: 0.500,
          r: 0.074,
          returnToOwnDesk: true,
          labelZh: '🏢 回我的工区（全球产品事业群）',
          labelEn: '🏢 Back to My Hub (GPD)',
          labelJa: '🏢 マイオフィスへ戻る（GPD）',
          color: '#a78bfa',
          vfx: 'office_arch',
        },
      ],
    };

    // 1D. Register Brand-New Walkable Skill Garden Plaza Hub (`skill_plaza` — 3 Role Gateways × 4 Country Gardens!)
    ds.MAPS.skill_plaza = {
      id: 'skill_plaza',
      bg: 'maps/map_skill_plaza.webp?v=33.9',
      fallbackBg: 'maps/map_plaza.webp?v=32.1',
      icon: '🌾',
      shortZh: tScene('landmark.skillPlaza', '🌾 Skill 菜园广场', '🌾 Skill Garden Plaza', '🌾 スキル菜園広場'),
      shortEn: 'Skill Garden Plaza',
      shortJa: 'スキル菜園広場',
      titleZh: '🌾 Skill 菜园广场 · 7 大业务线分区入口',
      titleEn: '🌾 Skill Garden Plaza · 7 Business Line Gateways',
      titleJa: '🌾 スキル菜園広場・7事業ライン入口',
      subtitleZh: '选择任意业务线分区（SynClub / Gravity / MediaGo / InApp / Facemoji / Simeji / Voiskey），自由切换中/美/新/日四国田园！',
      subtitleEn: 'Choose SynClub / Gravity / MediaGo / InApp / Facemoji / Simeji / Voiskey to explore 4 Country Gardens!',
      subtitleJa: '7事業ラインゲートから中/米/SG/日の4菜園へ！',
      defaultSpawn: { x: 0.500, y: 0.765 },
      walkBounds: { minX: 0.065, maxX: 0.935, minY: 0.275, maxY: 0.930 },
      portals: [
        {
          id: 'portal_skill_plaza_to_synclub',
          to: 'workshop',
          roleZone: 'synclub',
          dir: 'W',
          x: 0.095,
          y: 0.560,
          standX: 0.145,
          standY: 0.595,
          r: 0.062,
          targetSpawn: { x: 0.500, y: 0.770 },
          labelZh: '🤖 SynClub 菜园',
          labelEn: '🤖 SynClub Garden',
          labelJa: '🤖 SynClub 菜園',
          subZh: 'AI 社交与角色陪伴 Skill',
          color: '#0F766E',
          vfx: 'skill_role_arch',
        },
        {
          id: 'portal_skill_plaza_to_gravity',
          to: 'workshop',
          roleZone: 'gravity',
          dir: 'NW',
          x: 0.212,
          y: 0.405,
          standX: 0.250,
          standY: 0.455,
          r: 0.062,
          targetSpawn: { x: 0.500, y: 0.770 },
          labelZh: '🌌 Gravity 菜园',
          labelEn: '🌌 Gravity Garden',
          labelJa: '🌌 Gravity 菜園',
          subZh: '互动社区与引力增长 Skill',
          color: '#4F46E5',
          vfx: 'skill_role_arch',
        },
        {
          id: 'portal_skill_plaza_to_mediago',
          to: 'workshop',
          roleZone: 'mediago',
          dir: 'NW',
          x: 0.340,
          y: 0.315,
          standX: 0.365,
          standY: 0.385,
          r: 0.062,
          targetSpawn: { x: 0.500, y: 0.770 },
          labelZh: '📣 MediaGo 菜园',
          labelEn: '📣 MediaGo Garden',
          labelJa: '📣 MediaGo 菜園',
          subZh: '智能投放与商业化引擎 Skill',
          color: '#D97706',
          vfx: 'skill_role_arch',
        },
        {
          id: 'portal_skill_plaza_to_inapp',
          to: 'workshop',
          roleZone: 'inapp',
          dir: 'N',
          x: 0.500,
          y: 0.300,
          standX: 0.500,
          standY: 0.385,
          r: 0.064,
          targetSpawn: { x: 0.500, y: 0.770 },
          labelZh: '📱 InApp 菜园',
          labelEn: '📱 InApp Garden',
          labelJa: '📱 InApp 菜園',
          subZh: '应用内生态与产品矩阵 Skill',
          color: '#0284C7',
          vfx: 'skill_role_arch',
        },
        {
          id: 'portal_skill_plaza_to_facemoji',
          to: 'workshop',
          roleZone: 'facemoji',
          dir: 'NE',
          x: 0.660,
          y: 0.315,
          standX: 0.635,
          standY: 0.385,
          r: 0.062,
          targetSpawn: { x: 0.500, y: 0.770 },
          labelZh: '🎭 Facemoji 菜园',
          labelEn: '🎭 Facemoji Garden',
          labelJa: '🎭 Facemoji 菜園',
          subZh: '全球输入法与创意表情 Skill',
          color: '#DB2777',
          vfx: 'skill_role_arch',
        },
        {
          id: 'portal_skill_plaza_to_simeji',
          to: 'workshop',
          roleZone: 'simeji',
          dir: 'NE',
          x: 0.790,
          y: 0.405,
          standX: 0.750,
          standY: 0.455,
          r: 0.062,
          targetSpawn: { x: 0.500, y: 0.770 },
          labelZh: '🍄 Simeji 菜园',
          labelEn: '🍄 Simeji Garden',
          labelJa: '🍄 Simeji 菜園',
          subZh: '日本输入法与潮玩体验 Skill',
          color: '#EA580C',
          vfx: 'skill_role_arch',
        },
        {
          id: 'portal_skill_plaza_to_voiskey',
          to: 'workshop',
          roleZone: 'voiskey',
          dir: 'E',
          x: 0.908,
          y: 0.560,
          standX: 0.855,
          standY: 0.595,
          r: 0.062,
          targetSpawn: { x: 0.500, y: 0.770 },
          labelZh: '🎙️ Voiskey 菜园',
          labelEn: '🎙️ Voiskey Garden',
          labelJa: '🎙️ Voiskey 菜園',
          subZh: 'AI 语音与智能交互 Skill',
          color: '#7C3AED',
          vfx: 'skill_role_arch',
        },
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
    };

    // 2. Patch `studio` (`🏢 我的工区（全球产品事业群）` — 4 Mega Country Wings CN/US/SG/JP × 80 seats = 320 seats!):
    // In MVP mode: Calm enclosed office wing with 80 desks, colleagues, Country Wing Globe Signpost, and ONE grand North doorway `(0.500, 0.145)` to `plaza`!
    if (ds.MAPS.studio) {
      const wingMeta = getCountryWingMeta(null, st);
      if (st && !st.countryWing) st.countryWing = wingMeta.id;
      ds.MAPS.studio.bg = mvp ? wingMeta.bg : 'maps/map_studio.webp?v=31.0';
      ds.MAPS.studio.icon = mvp ? wingMeta.flag : '🏢';
      if (mvp) {
        ds.MAPS.studio.shortZh = tScene(`studio.wing.${wingMeta.id}.short`, `${wingMeta.flag} ${wingMeta.nameZh}`, `${wingMeta.flag} ${wingMeta.nameEn}`, `${wingMeta.flag} ${wingMeta.nameJa}`);
        ds.MAPS.studio.shortEn = `${wingMeta.flag} ${wingMeta.nameEn}`;
        ds.MAPS.studio.shortJa = `${wingMeta.flag} ${wingMeta.nameJa}`;
        ds.MAPS.studio.titleZh = tScene(`studio.wing.${wingMeta.id}.title`, `${wingMeta.fullZh}（80 工位）`, `${wingMeta.fullEn} (80 Desks)`, `${wingMeta.fullJa}（80 席）`);
        ds.MAPS.studio.titleEn = `${wingMeta.fullEn} (80 Desks)`;
        ds.MAPS.studio.titleJa = `${wingMeta.fullJa}（80 席）`;
        ds.MAPS.studio.subtitleZh = '专注办公与实时同事 · 点击北侧中央大门前往【🏛️ 绿洲中央广场】或切换国家工区';
        ds.MAPS.studio.subtitleEn = 'Focused 80-Seat Country Hub · Enter North Grand Gate to Oasis Central Plaza';
      }
      ds.MAPS.studio.holoConsole = mvp ? null : { x: 0.500, y: 0.530, r: 0.072, labelZh: '💎 演示沙盘与汇报页', labelEn: '💎 Demo Table & Deck' };
      try { delete ds.MAPS.studio.kopitiamBar; } catch (_) { ds.MAPS.studio.kopitiamBar = null; }
      if (mvp) {
        try { delete ds.MAPS.studio.pizzaDoor; } catch (_) { ds.MAPS.studio.pizzaDoor = null; }
      } else {
        ds.MAPS.studio.pizzaDoor = { x: 0.790, y: 0.210, standX: 0.790, standY: 0.300, r: 0.095, labelZh: '🍕 披萨共创厨房 · 点我进入', labelEn: '🍕 Pizza Kitchen · Click to Enter' };
      }
      if (mvp) {
        const ctMeta = getCourtyardThemeMeta(null, st);
        ds.MAPS.studio.portals = [
          {
            id: 'portal_studio_to_plaza',
            to: 'plaza',
            dir: 'N',
            x: 0.500,
            y: 0.145,
            standX: 0.500,
            standY: 0.225,
            r: 0.076,
            targetSpawn: { x: 0.240, y: 0.500 },
            labelZh: tScene('portal.toPlaza', '🏛️ 前往绿洲中央广场', '🏛️ To Oasis Central Plaza', '🏛️ オアシス中央プラザへ'),
            labelEn: '🏛️ To Oasis Central Plaza',
            labelJa: '🏛️ オアシス中央プラザへ',
            color: '#fbbf24',
            vfx: 'plaza_grand_arch',
          },
          {
            id: 'portal_studio_to_courtyard',
            to: 'courtyard',
            dir: 'W',
            x: 0.068,
            y: 0.520,
            standX: 0.135,
            standY: 0.520,
            r: 0.080,
            targetSpawn: { ...ctMeta.defaultSpawn },
            labelZh: ctMeta.portalLabelZh,
            labelEn: ctMeta.portalLabelEn,
            labelJa: ctMeta.portalLabelJa,
            color: ctMeta.accent,
            vfx: 'courtyard_garden_arch',
          },
          {
            id: 'portal_studio_to_gacha_hall',
            to: 'gacha_hall',
            dir: 'E',
            x: 0.935,
            y: 0.500,
            standX: 0.875,
            standY: 0.515,
            r: 0.084,
            targetSpawn: { x: 0.500, y: 0.715 },
            labelZh: tScene('portal.toGachaHall', '🎰 星光抽卡大厅', '🎰 Starlight Gacha Hall', '🎰 星光ガチャ聖殿'),
            labelEn: '🎰 Starlight Gacha Hall',
            labelJa: '🎰 星光ガチャ聖殿',
            color: '#F59E0B',
            vfx: 'gacha_astral_arch',
          },
        ];
      } else {
        const ctMetaFull = getCourtyardThemeMeta(null, st);
        const studioPortals = [
          {
            id: 'portal_studio_to_courtyard',
            to: 'courtyard',
            dir: 'W',
            x: 0.068,
            y: 0.365,
            standX: 0.135,
            standY: 0.385,
            r: 0.074,
            targetSpawn: { ...ctMetaFull.defaultSpawn },
            labelZh: ctMetaFull.portalLabelZh,
            labelEn: ctMetaFull.portalLabelEn,
            color: ctMetaFull.accent,
            vfx: 'courtyard_garden_arch',
          },
          {
            id: 'portal_studio_to_sanctuary',
            to: 'sanctuary',
            dir: 'N',
            x: 0.498,
            y: 0.178,
            r: 0.068,
            targetSpawn: { x: 0.500, y: 0.755 },
            labelZh: '🌳 世界树',
            labelEn: '🌳 World Tree',
            lockedLabelZh: '🌳 世界树',
            lockedLabelEn: '🌳 World Tree',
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
            targetSpawn: { x: 0.500, y: 0.735 },
            labelZh: '🏛️ 知识画廊',
            labelEn: '🏛️ Gallery',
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
            targetSpawn: { x: 0.500, y: 0.770 },
            labelZh: '🌴 部门 Skill 基地',
            labelEn: '🌴 Dept Skill Base',
            color: '#f59e0b',
            vfx: 'amber_gears',
          },
          {
            id: 'portal_studio_to_palace',
            to: 'palace',
            dir: 'S',
            x: 0.500,
            y: 0.905,
            r: 0.072,
            targetSpawn: { x: 0.500, y: 0.545 },
            labelZh: '👑 礼遇殿',
            labelEn: '👑 Palace',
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
            targetSpawn: { x: 0.180, y: 0.655 },
            labelZh: '🗼 匿名灯塔',
            labelEn: '🗼 Lighthouse',
            color: '#38bdf8',
            vfx: 'mist_pier',
          },
        ];
        ds.MAPS.studio.portals = studioPortals;
      }
    }

    // 2A-2. Sync 4-Country Scenic Backyard Courtyard (`courtyard` — JP Sakura / CN Ink-Wash / SG Merlion / US California Sunset)
    syncCourtyardMapMeta(ds, st);

    // 2B. Dedicated v31.0 `pizza_kitchen` Map (`🍕 披萨共创厨房`, `maps/map_pizza_kitchen.webp?v=31.0`)
    ds.MAPS.pizza_kitchen = {
      id: 'pizza_kitchen',
      icon: '🍕',
      shortZh: '披萨厨房',
      shortEn: 'Pizza Kitchen',
      titleZh: '🍕 披萨共创厨房 · 砖窑烤炉拼作品',
      titleEn: '🍕 Pizza Co-Creation Kitchen',
      subtitleZh: '研发揉面上传胚子 · 产品与业务加料品鉴 · 砖窑烤出高能共创披萨',
      subtitleEn: 'Architect Dough · ProdBuilder & BizDriver Toppings · Brick Oven Co-Creation',
      bg: 'maps/map_pizza_kitchen.webp?v=31.0',
      defaultSpawn: { x: 0.500, y: 0.740 },
      walkBounds: { minX: 0.120, maxX: 0.880, minY: 0.360, maxY: 0.900 },
      portals: [
        {
          id: 'portal_pizza_to_studio',
          to: 'studio',
          dir: 'S',
          x: 0.500,
          y: 0.900,
          r: 0.085,
          targetSpawn: { x: 0.790, y: 0.300 },
          labelZh: '🚪 返回办公大厅',
          labelEn: '🚪 Back to Office Hall',
          color: '#f97316',
          vfx: 'return_arch',
        },
      ],
    };

    // 3. Patch `sanctuary`, `workshop`, `neighbor`, `lighthouse` portals & safe spawns (>= 0.12 from return portals!)
    if (ds.MAPS.sanctuary) {
      ds.MAPS.sanctuary.bg = 'maps/map_sanctuary.webp?v=31.0';
      ds.MAPS.sanctuary.titleZh = '🌳 世界树 · 心声 / 公告 / 月光BP治愈';
      ds.MAPS.sanctuary.titleEn = '🌳 World Tree · Voices / Announcements / BP Healing';
      ds.MAPS.sanctuary.altarCenter = { x: 0.500, y: 0.560, r: 0.165, treeHeightPx: 360, waterMirrorCenter: { x: 0.500, y: 0.588 } };
      ds.MAPS.sanctuary.sunlightBoardPos = { x: 0.865, y: 0.455, r: 0.105, labelZh: '📢 部门公告 · 点击或按 [E] 查看', labelEn: '📢 Dept Announcements · Click or [E]' };
      ds.MAPS.sanctuary.defaultSpawn = { x: 0.500, y: 0.755 };
      if (!Array.isArray(ds.MAPS.sanctuary.portals) || !ds.MAPS.sanctuary.portals[0]) {
        ds.MAPS.sanctuary.portals = [{ id: 'portal_sanctuary_to_plaza', dir: 'S', r: 0.075, color: '#10b981', vfx: 'return_arch' }];
      }
      ds.MAPS.sanctuary.portals[0].id = mvp ? 'portal_sanctuary_to_plaza' : 'portal_sanctuary_to_studio';
      ds.MAPS.sanctuary.portals[0].to = mvp ? 'plaza' : 'studio';
      ds.MAPS.sanctuary.portals[0].x = 0.500;
      ds.MAPS.sanctuary.portals[0].y = 0.890;
      ds.MAPS.sanctuary.portals[0].targetSpawn = mvp ? { x: 0.500, y: 0.340 } : { x: 0.498, y: 0.310 };
      ds.MAPS.sanctuary.portals[0].labelZh = mvp ? '🏛️ 返回绿洲中央广场' : '🚪 回大厅';
      ds.MAPS.sanctuary.portals[0].labelEn = mvp ? '🏛️ Back to Central Plaza' : '🚪 Office Hall';
    }

    if (ds.MAPS.workshop) {
      const sgZone = getActiveSkillGardenZone(ds, st);
      ds.MAPS.workshop.bg = sgZone.mapMeta.bg || 'maps/map_skill_garden_cn.webp?v=33.6';
      ds.MAPS.workshop.icon = sgZone.roleMeta.icon || '🌾';
      ds.MAPS.workshop.shortZh = `${sgZone.roleMeta.shortZh} · ${sgZone.mapMeta.shortZh}`;
      ds.MAPS.workshop.shortEn = `${sgZone.roleMeta.labelEn} · ${sgZone.mapMeta.shortEn}`;
      ds.MAPS.workshop.titleZh = `${sgZone.roleMeta.icon} ${sgZone.roleMeta.labelZh} · ${sgZone.mapMeta.labelZh}`;
      ds.MAPS.workshop.titleEn = `${sgZone.roleMeta.icon} ${sgZone.roleMeta.labelEn} · ${sgZone.mapMeta.labelEn}`;
      ds.MAPS.workshop.subtitleZh = '16块匿名木框 Skill 田 · 点击或按 [E] 上传 Skill、领养灵宠，右上角自由切换 3大角色 × 4国田园！';
      ds.MAPS.workshop.subtitleEn = '16 Anonymous Skill Plots · Upload Skills, Adopt Pets & Switch 3 Role Zones × 4 Country Gardens!';
      ds.MAPS.workshop.forgePos = { x: 0.340, y: 0.270, r: 0.088, sparkOrigin: { x: 0.340, y: 0.225 }, labelZh: '🔥 炼金炉 · 点击或按 [E] 领养灵宠', labelEn: '🔥 AI Pet Forge' };
      ds.MAPS.workshop.merchantPos = { x: 0.500, y: 0.305, r: 0.115, labelZh: '🏪 掌柜老墨 · 点击或按 [E] 上传 Skill / 看货架', labelEn: '🏪 Boss Lao Mo · Upload & Shelf' };
      ds.MAPS.workshop.waypointPos = { x: 0.660, y: 0.270, r: 0.088, labelZh: '💠 传送锚点 · 点击或按 [E] 切换角色与四国田园', labelEn: '💠 Teleport Waypoint · Switch Role & 4 Gardens' };
      ds.MAPS.workshop.defaultSpawn = { x: 0.500, y: 0.770 };
      ds.MAPS.workshop.walkBounds = { minX: 0.025, maxX: 0.975, minY: 0.120, maxY: 0.960 };
      ds.MAPS.workshop.portals = [
        {
          id: 'portal_workshop_to_skill_plaza',
          to: 'skill_plaza',
          dir: 'S',
          x: 0.500,
          y: 0.920,
          r: 0.072,
          targetSpawn: { x: 0.330, y: 0.780 },
          labelZh: '🌾 回 Skill 菜园广场',
          labelEn: '🌾 Back to Skill Plaza',
          labelJa: '🌾 スキル菜園広場へ',
          color: '#f59e0b',
          vfx: 'return_arch',
        },
      ];
    }

    if (!ds.MAPS.neighbor) {
      ds.MAPS.neighbor = {
        id: 'neighbor',
        bg: 'maps/map_skill_garden_us.webp?v=33.6',
        icon: '🌾',
        shortZh: '匿名 Skill 串门田园',
        shortEn: 'Anonymous Skill Garden',
        titleZh: '🌾 匿名 Skill 田园 · 灵宠串门采风 & 切磋',
        titleEn: '🌾 Anonymous Skill Garden · Pet Visit & Skill Exchange',
        subtitleZh: '点击或按 [E] 切磋采风 Skill · 右上角自由切换 7 大业务线 × 4 国田园',
        subtitleEn: 'Click or [E] on Plots or Guardian Pets to Clash & Exchange Skills',
        defaultSpawn: { x: 0.500, y: 0.720 },
        walkBounds: { minX: 0.025, maxX: 0.975, minY: 0.120, maxY: 0.960 },
        portals: [],
      };
    }
    const sgZoneNb = getActiveSkillGardenZone(ds, st);
    ds.MAPS.neighbor.bg = sgZoneNb.mapMeta.bg || 'maps/map_skill_garden_us.webp?v=33.6';
    ds.MAPS.neighbor.shortZh = `${sgZoneNb.roleMeta.shortZh} · ${sgZoneNb.mapMeta.shortZh}`;
    ds.MAPS.neighbor.titleZh = `${sgZoneNb.roleMeta.icon} ${sgZoneNb.roleMeta.labelZh} · ${sgZoneNb.mapMeta.labelZh}`;
    ds.MAPS.neighbor.defaultSpawn = { x: 0.500, y: 0.720 };
    ds.MAPS.neighbor.walkBounds = { minX: 0.025, maxX: 0.975, minY: 0.120, maxY: 0.960 };
    ds.MAPS.neighbor.portals = [
      {
        id: 'portal_neighbor_to_studio',
        to: 'studio',
        dir: 'S',
        x: 0.240,
        y: 0.920,
        r: 0.072,
        returnToOwnDesk: true,
        labelZh: '🏢 直接回我的工区',
        labelEn: '🏢 Back to My Office',
        labelJa: '🏢 オフィスへ戻る',
        color: '#f59e0b',
        vfx: 'return_arch',
      },
      {
        id: 'portal_neighbor_to_skill_plaza',
        to: 'skill_plaza',
        dir: 'S',
        x: 0.500,
        y: 0.920,
        r: 0.072,
        targetSpawn: { x: 0.330, y: 0.780 },
        labelZh: '🌾 回 Skill 菜园广场',
        labelEn: '🌾 Back to Skill Plaza',
        labelJa: '🌾 スキル菜園広場へ',
        color: '#34d399',
        vfx: 'return_arch',
      },
    ];

    if (ds.MAPS.lighthouse) {
      ds.MAPS.lighthouse.bg = 'maps/map_lighthouse.webp?v=31.0';
      ds.MAPS.lighthouse.beaconLightPos = { x: 0.812, y: 0.102 };
      ds.MAPS.lighthouse.towerDoorPos = { x: 0.850, y: 0.418, r: 0.098, standPos: { x: 0.805, y: 0.452 }, labelZh: '🕯️ 守塔老者', labelEn: '🕯️ Lighthouse Keeper' };
      try { delete ds.MAPS.lighthouse.astralPrismPos; } catch (_) { ds.MAPS.lighthouse.astralPrismPos = null; }
      ds.MAPS.lighthouse.defaultSpawn = { x: 0.180, y: 0.655 };
      if (Array.isArray(ds.MAPS.lighthouse.portals) && ds.MAPS.lighthouse.portals[0]) {
        ds.MAPS.lighthouse.portals[0].x = 0.055;
        ds.MAPS.lighthouse.portals[0].y = 0.678;
        ds.MAPS.lighthouse.portals[0].targetSpawn = { x: 0.180, y: 0.535 };
        ds.MAPS.lighthouse.portals[0].labelZh = '🚪 回大厅';
        ds.MAPS.lighthouse.portals[0].labelEn = '🚪 Office Hall';
      }
    }

    // Dedicated `gacha` Sanctuary (`🌌 命运金果祈愿殿`, `maps/map_gacha.webp?v=31.0`)
    if (!ds.MAPS.gacha) {
      ds.MAPS.gacha = {
        id: 'gacha',
        icon: '🌠',
        shortZh: '祈愿殿',
        shortEn: 'Gacha Hall',
        titleZh: '🌌 命运金果祈愿殿 · 抽卡大厅',
        titleEn: 'Golden Fruit Gacha Sanctuary',
        subtitleZh: '全屏星穹跃迁剧场 · 80抽保底重磅好礼',
        subtitleEn: 'Fullscreen Starlight Gacha Cinema · 80-Pull Guaranteed SSR',
        bg: 'maps/map_gacha.webp?v=31.0',
        defaultSpawn: { x: 0.50, y: 0.72 },
        walkBounds: { minX: 0.06, maxX: 0.94, minY: 0.38, maxY: 0.92 },
        portals: [
          {
            id: 'portal_gacha_to_studio',
            to: 'studio',
            dir: 'S',
            x: 0.50,
            y: 0.90,
            r: 0.09,
            targetSpawn: { x: 0.60, y: 0.80 },
            labelZh: '🚪 返回办公大厅',
            labelEn: '🚪 Back to Hall',
            color: '#a78bfa',
            vfx: 'return_arch',
          },
        ],
      };
    } else {
      ds.MAPS.gacha.bg = 'maps/map_gacha.webp?v=31.0';
      ds.MAPS.gacha.defaultSpawn = ds.MAPS.gacha.defaultSpawn || { x: 0.50, y: 0.72 };
      ds.MAPS.gacha.walkBounds = { minX: 0.06, maxX: 0.94, minY: 0.38, maxY: 0.92 };
      if (!Array.isArray(ds.MAPS.gacha.portals) || ds.MAPS.gacha.portals.length === 0) {
        ds.MAPS.gacha.portals = [
          {
            id: 'portal_gacha_to_studio',
            to: 'studio',
            dir: 'S',
            x: 0.50,
            y: 0.90,
            r: 0.09,
            targetSpawn: { x: 0.60, y: 0.80 },
            labelZh: '🚪 返回办公大厅',
            labelEn: '🚪 Back to Hall',
            color: '#a78bfa',
            vfx: 'return_arch',
          },
        ];
      } else if (ds.MAPS.gacha.portals[0]) {
        ds.MAPS.gacha.portals[0].targetSpawn = { x: 0.60, y: 0.80 };
      }
    }

    // v33.0 Walkable `gacha_hall` (`🎰 星光祈愿抽卡大厅` — Direct Right-Side Annex of `studio`)
    ds.MAPS.gacha_hall = {
      id: 'gacha_hall',
      icon: '🎰',
      shortZh: tScene('gachaHall.short', '星光抽卡大厅', 'Starlight Gacha Hall', '星光ガチャ聖殿'),
      shortEn: 'Starlight Gacha Hall',
      shortJa: '星光ガチャ聖殿',
      titleZh: tScene('gachaHall.title', '🎰 星光祈愿抽卡大厅 · 多品类5★萌宠 & 传说华服', '🎰 Starlight Gacha Hall · 5★ Pets & Legendary Outfits', '🎰 星光ガチャ聖殿・5★ペット＆伝説衣装'),
      titleEn: '🎰 Starlight Gacha Hall · 5★ Pets & Legendary Outfits',
      titleJa: '🎰 星光ガチャ聖殿・5★ペット＆伝説衣装',
      subtitleZh: '中央星盘抽卡直抽多品类5★SSR萌宠/华服/好礼 · 左侧展台试穿5★华服 · 左下木门回我的工区',
      subtitleEn: 'Center Astrolabe Gacha Pool (5★ Pets, Outfits & Rewards) · Left SSR Outfit Stage · SW Archway to Office',
      subtitleJa: '中央天球儀ガチャプール・左ステージSSR試着・左下扉でオフィスへ',
      bg: 'maps/map_gacha_hall.webp?v=33.0',
      defaultSpawn: { x: 0.500, y: 0.715 },
      walkBounds: { minX: 0.115, maxX: 0.885, minY: 0.295, maxY: 0.885 },
      portals: [
        {
          id: 'portal_gacha_hall_to_studio',
          to: 'studio',
          dir: 'SW',
          x: 0.148,
          y: 0.745,
          standX: 0.245,
          standY: 0.735,
          r: 0.088,
          targetSpawn: { x: 0.875, y: 0.515 },
          labelZh: tScene('gachaHall.returnOffice', '🚪 返回我的工区', '🚪 Back to My Office', '🚪 オフィスへ戻る'),
          labelEn: '🚪 Back to My Office',
          labelJa: '🚪 オフィスへ戻る',
          color: '#F59E0B',
          vfx: 'return_arch',
        },
      ],
    };

    // 4. Sync Studio Desks (MVP: 80-seat Mega Country Hall `CN/US/SG/JP-01..80`; Legacy: 36-seat) & 16 Symmetrical Farm Plots
    const targetDeskTemplates = getActiveStudioDeskTemplateList(st);
    const desksNeedSync = !Array.isArray(ds.STUDIO_DESKS)
      || ds.STUDIO_DESKS.length !== targetDeskTemplates.length
      || targetDeskTemplates.some((vd, idx) => {
        const cur = ds.STUDIO_DESKS[idx];
        return !cur || cur.code !== vd.code || Math.abs((Number(cur.x) || 0) - vd.x) > 0.004 || Math.abs((Number(cur.y) || 0) - vd.y) > 0.004;
      });
    if (desksNeedSync) {
      if (typeof ds.setStudioDesks === 'function') {
        ds.setStudioDesks(targetDeskTemplates);
      } else {
        ds.STUDIO_DESKS = targetDeskTemplates;
      }
    }
    if (!Array.isArray(ds.WORKSHOP_PADS) || ds.WORKSHOP_PADS.length < 16 || Math.abs((ds.WORKSHOP_PADS[0]?.x || 0) - 0.20) > 0.005) {
      if (typeof ds.setWorkshopPads === 'function') {
        ds.setWorkshopPads(FARM_16_PLOTS);
      }
    }
    if (st && Array.isArray(st.pads) && st.pads.length < 16) {
      while (st.pads.length < 16) st.pads.push(null);
    }

    // 5. Sync `activeNeighborIdx` (0..9 -> Farms 1..10) & `activeNeighborDeptId`
    if (st) {
      const nbIdx = resolveNeighborFarmIdxFromState(ds, st);
      st.activeNeighborIdx = nbIdx;
      st.activeNeighborDeptId = DEPT_FARMS_11[nbIdx + 1].deptId;
      st.activeWorkshopDeptId = 'home';
      if (!st.avatarSpecies || !AVATAR_SPECIES_META_BY_ID[st.avatarSpecies]) {
        st.avatarSpecies = 'otter';
      }
      if (st.currentMap === 'wardrobe') {
        st.currentMap = 'studio';
      } else if (st.currentMap === 'bazaar') {
        st.currentMap = 'workshop';
        if (st.playerPos) { st.playerPos.x = 0.500; st.playerPos.y = 0.300; }
      }
    }
  }
  const ensureV4LayoutsAndState = patchV4WorldLayout;
  // Sync V4 desk coordinates (including D-02) immediately if `DioramaState` is already loaded
  if (getDS()) {
    try { patchV4WorldLayout(); } catch (_) {}
  }

  // --------------------------------------------------------------------------
  // 2. 36 DESKS, 4-COLOR ONLINE STATUS & 22 COWORKERS (FULL-MAP FRIEND SIGHT!)
  // --------------------------------------------------------------------------
  const INFOFLOW_STATUS_META = Object.freeze({
    focus:   Object.freeze({ key: 'focus',   color: '#22c55e', glow: 'rgba(34, 197, 94, 0.38)',  labelZh: '专注干活中', labelEn: 'Focus Working',   shortZh: '🟢 专注干活中', tinyZh: '🟢专注' }),
    collab:  Object.freeze({ key: 'collab',  color: '#facc15', glow: 'rgba(250, 204, 21, 0.38)', labelZh: '随时可聊',   labelEn: 'Open to Chat',    shortZh: '🟡 随时可聊',   tinyZh: '🟡可聊' }),
    ai_pair: Object.freeze({ key: 'ai_pair', color: '#c084fc', glow: 'rgba(192, 132, 252, 0.40)', labelZh: 'AI结对中',  labelEn: 'AI Pairing',      shortZh: '🟣 AI结对中',   tinyZh: '🟣AI结对' }),
    break:   Object.freeze({ key: 'break',   color: '#38bdf8', glow: 'rgba(56, 189, 248, 0.38)', labelZh: '喝茶休息中', labelEn: 'Tea Break',       shortZh: '🔵 喝茶休息中', tinyZh: '🔵休息' }),
  });

  function resolveInfoflowStatusMeta(rawState) {
    const s = String(rawState || 'focus').toLowerCase();
    if (s === 'collab' || s === 'discuss' || s === 'sync') return INFOFLOW_STATUS_META.collab;
    if (s === 'ai_pair' || s === 'ai' || s === 'dnd') return INFOFLOW_STATUS_META.ai_pair;
    if (s === 'break' || s === 'idle' || s === 'tea') return INFOFLOW_STATUS_META.break;
    return INFOFLOW_STATUS_META.focus;
  }

  const COWORKER_TEMPLATES = [
    { seatSprite: 'seat_shiba',    standSprite: 'char_capybara', species: '水豚阿呆',   num: '089', role: 'Architect',       state: 'focus',   bubble: '🟢 正盯着双屏查接口响应耗时呢' },
    { seatSprite: 'seat_cat',      standSprite: 'char_cat',      species: '三花猫小橘', num: '512', role: 'Business Driver', state: 'collab',  bubble: '🟡 刚在团队IM跟新加坡同事对齐完排期表' },
    { seatSprite: 'seat_shiba',    standSprite: 'char_shiba',    species: '柴犬旺财',   num: '607', role: 'Product Builder', state: 'ai_pair', bubble: '🟣 结对跑通 AI 提问词，省了半天活！' },
    { seatSprite: 'seat_redpanda', standSprite: 'char_redpanda', species: '小熊猫团子', num: '315', role: 'Business Driver', state: 'focus',   bubble: '🟢 开着番茄钟清爽整理本周进展呢' },
    { seatSprite: 'seat_otter',    standSprite: 'char_otter',    species: '水獭阿泽',   num: '204', role: 'Product Builder', state: 'collab',  bubble: '🟡 写张免开会拍板卡发团队IM，今晚准点溜' },
    { seatSprite: 'seat_cat',      standSprite: 'char_capybara', species: '水豚慢吞吞', num: '418', role: 'Architect',       state: 'ai_pair', bubble: '🟣 正跟 AI 助手结对重构推理模块呢' },
    { seatSprite: 'seat_cat',      standSprite: 'char_cat',      species: '三花猫咪咪', num: '731', role: 'Product Builder', state: 'focus',   bubble: '🟢 中午去吃亚坤咖椰吐司还是海南鸡饭呢' },
    { seatSprite: 'seat_shiba',    standSprite: 'char_shiba',    species: '柴犬小黄',   num: '146', role: 'Architect',       state: 'focus',   bubble: '🟢 冰美式续命成功，手感丝滑火热！' },
    { seatSprite: 'seat_redpanda', standSprite: 'char_redpanda', species: '小熊猫果果', num: '829', role: 'Product Builder', state: 'break',   bubble: '🔵 刚点自己切换了萌宠形象与新潮服！' },
    { seatSprite: 'seat_otter',    standSprite: 'char_otter',    species: '水獭圆圆',   num: '903', role: 'Architect',       state: 'focus',   bubble: '🟢 待会儿去北门过石桥看看咱组世界树' },
    { seatSprite: 'seat_shiba',    standSprite: 'char_capybara', species: '水豚波波',   num: '256', role: 'Business Driver', state: 'collab',  bubble: '🟡 正在给亚太伙伴回双语协作邮件呢' },
    { seatSprite: 'seat_cat',      standSprite: 'char_cat',      species: '三花猫花花', num: '394', role: 'Architect',       state: 'ai_pair', bubble: '🟣 AI 结对攒星光，准备去南门珍宝殿兑键盘' },
    { seatSprite: 'seat_shiba',    standSprite: 'char_shiba',    species: '柴犬阿柴',   num: '571', role: 'Product Builder', state: 'focus',   bubble: '🟢 东门基地空木框还能种上传的作品灵田！' },
    { seatSprite: 'seat_redpanda', standSprite: 'char_redpanda', species: '小熊猫栗子', num: '662', role: 'Business Driver', state: 'collab',  bubble: '🟡 帮新同学在团队IM同步狮城安家指南呢' },
    { seatSprite: 'seat_otter',    standSprite: 'char_capybara', species: '水豚阿噗',   num: '708', role: 'Product Builder', state: 'ai_pair', bubble: '🟣 团队IM群消息一键总结，30秒理清待办啦' },
    { seatSprite: 'seat_cat',      standSprite: 'char_cat',      species: '三花猫年糕', num: '185', role: 'Architect',       state: 'break',   bubble: '🔵 茶歇充个电，伸个懒腰活动下肩膀～' },
    { seatSprite: 'seat_shiba',    standSprite: 'char_shiba',    species: '柴犬豆丁',   num: '440', role: 'Business Driver', state: 'focus',   bubble: '🟢 核对多语言文案有没有超长截断' },
    { seatSprite: 'seat_redpanda', standSprite: 'char_redpanda', species: '小熊猫松果', num: '952', role: 'Architect',       state: 'ai_pair', bubble: '🟣 AI 结对跑完上线前隐私自检，稳稳当当' },
    { seatSprite: 'seat_otter',    standSprite: 'char_otter',    species: '水獭云泡',   num: '337', role: 'Product Builder', state: 'focus',   bubble: '🟢 刚去北门给世界树浇了水，领到木头啦' },
    { seatSprite: 'seat_cat',      standSprite: 'char_capybara', species: '水豚橘子',   num: '619', role: 'Architect',       state: 'collab',  bubble: '🟡 刚从中央广场东门逛遍了 6 大兄弟 Skill 基地！' },
    { seatSprite: 'seat_cat',      standSprite: 'char_cat',      species: '三花猫布丁', num: '804', role: 'Business Driver', state: 'focus',   bubble: '🟢 打算去东门基地找游走商人老墨换图纸' },
    { seatSprite: 'seat_shiba',    standSprite: 'char_shiba',    species: '柴犬麦麦',   num: '293', role: 'Product Builder', state: 'break',   bubble: '🔵 喝口热拉茶茶歇充电两分钟～' },
  ];

  // All 36 Office Desks (`D-01..D-36`) are real seated swivel chairs across the 6 workstation islands!
  // Front-facing rows (`y = 0.408, 0.628, 0.848`) step South into open aisle; Back-facing rows (`y = 0.278, 0.498, 0.718`) step North!
  const FRONT_SWIVEL_CHAIR_INDICES = [3, 4, 5, 6, 7, 8, 15, 16, 17, 21, 22, 23, 27, 28, 29, 33, 34, 35];
  const BACK_SWIVEL_CHAIR_INDICES = [0, 1, 2, 9, 10, 11, 12, 13, 14, 18, 19, 20, 24, 25, 26, 30, 31, 32];
  const FRONT_CHAIR_SET = new Set(FRONT_SWIVEL_CHAIR_INDICES);
  const BACK_CHAIR_SET = new Set(BACK_SWIVEL_CHAIR_INDICES);
  const ALL_SWIVEL_CHAIR_SET = new Set([...FRONT_SWIVEL_CHAIR_INDICES, ...BACK_SWIVEL_CHAIR_INDICES]);
  const AGILE_STANDING_INDICES = [0, 1, 2, 9, 10, 11, 12, 13, 14, 18, 19, 20, 24, 25, 26, 30, 31, 32];
  const LOUNGE_FALLBACK_SPOT = { idx: -1, code: 'K-01', zoneLabel: '茶水间休闲区', x: 0.565, y: 0.245 };
  const PERSONAL_SEAT_SEED_STORAGE_KEY = 'OASIS_PERSONAL_SEAT_SEED_V32';
  const PERSONAL_SEAT_ASSIGNED_STORAGE_KEY = 'OASIS_PERSONAL_SEAT_ASSIGNED_V32';

  function hashPersonalSeatSeed(seedStr) {
    const s = String(seedStr || 'oasis_default_peer');
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function resolvePlayerSeatSeed(st) {
    const livePeerId = global.OasisModules?.LiveCoop?.getMyPeerId?.();
    if (typeof livePeerId === 'string' && livePeerId.trim()) return livePeerId.trim();
    if (st && typeof st.peerId === 'string' && st.peerId.trim()) return st.peerId.trim();
    if (st && typeof st.clientId === 'string' && st.clientId.trim()) return st.clientId.trim();
    try {
      if (typeof localStorage !== 'undefined') {
        const coopPeer = localStorage.getItem('OASIS_LIVE_PEER_ID_V1');
        if (coopPeer && coopPeer.trim()) return coopPeer.trim();
        let savedSeed = localStorage.getItem(PERSONAL_SEAT_SEED_STORAGE_KEY);
        if (!savedSeed) {
          savedSeed = `seat_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
          localStorage.setItem(PERSONAL_SEAT_SEED_STORAGE_KEY, savedSeed);
        }
        return savedSeed;
      }
    } catch (_) {}
    return String(st?.anonName || st?.nickname || 'oasis_desk_peer');
  }

  function parseStudioDeskCode(codeStr) {
    if (typeof codeStr !== 'string') return null;
    const trimmed = codeStr.trim();
    const countryMatch = trimmed.match(/^(CN|US|SG|JP)-(\d{1,3})$/i);
    if (countryMatch) {
      const prefix = countryMatch[1].toUpperCase();
      const num = parseInt(countryMatch[2], 10);
      if (!Number.isFinite(num) || num < 1 || num > 80) return null;
      return {
        num,
        localIdx: num - 1,
        countryWing: prefix.toLowerCase(),
        zoneId: 'zone_1',
        code: `${prefix}-${String(num).padStart(2, '0')}`,
      };
    }
    const m = trimmed.match(/^D-(\d{1,3})$/i);
    if (!m) return null;
    const num = parseInt(m[1], 10);
    if (!Number.isFinite(num) || num < 1 || num > 80) return null;
    return {
      num,
      localIdx: (num - 1) % (isMvpMode() ? 80 : 36),
      countryWing: null,
      zoneId: num > 36 ? 'zone_2' : 'zone_1',
      code: `D-${String(num).padStart(2, '0')}`,
    };
  }

  function getMyAssignedDesk(ds, st) {
    const d = ds || getDS();
    const s = st || getState();
    const mvp = isMvpMode();
    const wingMeta = getCountryWingMeta(null, s);
    const fallbackDesks = getActiveStudioDeskTemplateList(s);
    const desks = (d && Array.isArray(d.STUDIO_DESKS) && d.STUDIO_DESKS.length === fallbackDesks.length)
      ? d.STUDIO_DESKS
      : fallbackDesks;

    if (mvp) {
      const rawCode = String(s?.seatCode || s?.assignedDeskCode || s?.deskCode || '').trim();
      const parsed = parseStudioDeskCode(rawCode);
      if (parsed && parsed.countryWing === wingMeta.id && desks[parsed.localIdx]) {
        const base = desks[parsed.localIdx];
        return { ...base, idx: parsed.localIdx, code: base.code || parsed.code, countryWing: wingMeta.id, zoneId: 'zone_1' };
      }
      const detIdx = (parsed && parsed.countryWing && desks[parsed.localIdx])
        ? parsed.localIdx
        : (hashPersonalSeatSeed(resolvePlayerSeatSeed(s)) % desks.length);
      const base = desks[detIdx] || desks[0];
      const code = base.code || `${wingMeta.codePrefix}-${String(detIdx + 1).padStart(2, '0')}`;
      return { ...base, idx: detIdx, code, countryWing: wingMeta.id, zoneId: 'zone_1' };
    }

    const zoneMod = global.OasisModules && global.OasisModules.OfficeZones;
    const rawAssignedCode = String(
      s?.seatCode ||
      s?.assignedDeskCode ||
      (zoneMod && typeof zoneMod.getAssignedDeskCode === 'function' ? zoneMod.getAssignedDeskCode() : '') ||
      s?.deskCode ||
      ''
    ).trim();
    const parsed = parseStudioDeskCode(rawAssignedCode);
    if (parsed && desks[parsed.localIdx]) {
      const base = desks[parsed.localIdx];
      return {
        ...base,
        idx: parsed.localIdx,
        code: parsed.code,
        zoneId: parsed.zoneId,
      };
    }
    const seedIdx = hashPersonalSeatSeed(resolvePlayerSeatSeed(s)) % desks.length;
    const fbIdx = Number.isInteger(s?.deskIndex) && desks[s.deskIndex] ? s.deskIndex : seedIdx;
    const fbBase = desks[fbIdx] || desks[0];
    const curZone = (zoneMod && typeof zoneMod.getCurrentZone === 'function' && zoneMod.getCurrentZone()) || s?.officeZone || 'zone_1';
    const fbCode = (zoneMod && typeof zoneMod.getDeskDisplayCode === 'function')
      ? zoneMod.getDeskDisplayCode(fbIdx, curZone)
      : (s?.deskCode || fbBase?.code || `D-${String(fbIdx + 1).padStart(2, '0')}`);
    return fbBase
      ? { ...fbBase, idx: fbIdx, code: fbCode, zoneId: curZone }
      : { idx: seedIdx, code: fbCode, zoneId: curZone, x: 0.725, y: 0.408, zone: 'B', zoneLabel: '东北办公岛' };
  }

  function ensurePlayerOnSwivelChairDesk(opts = {}) {
    const ds = getDS();
    if (!ds || !Array.isArray(ds.STUDIO_DESKS) || ds.STUDIO_DESKS.length < 32) return;
    const st = ds.state;
    const mvp = isMvpMode();
    const wingMeta = getCountryWingMeta(opts.wingId || null, st);
    if (mvp && ds.STUDIO_DESKS.length !== 80) {
      const desks80 = buildMega80StudioDesks(wingMeta.id);
      if (typeof ds.setStudioDesks === 'function') ds.setStudioDesks(desks80);
      else ds.STUDIO_DESKS = desks80;
    }
    const desks = ds.STUDIO_DESKS;

    // Deterministic personal desk from explicit `st.seatCode` / `st.assignedDeskCode` OR hashed `peerId`
    // MVP: spread cleanly across all 80 seats (`CN-01..80` / `US-01..80` / `SG-01..80` / `JP-01..80`)!
    let targetDesk = null;
    const explicitSeat = parseStudioDeskCode(st.seatCode || st.assignedDeskCode || '');
    if (mvp) {
      if (explicitSeat && explicitSeat.countryWing && desks[explicitSeat.localIdx]) {
        targetDesk = desks[explicitSeat.localIdx];
      } else {
        const seed = resolvePlayerSeatSeed(st);
        const detIdx = hashPersonalSeatSeed(seed) % desks.length;
        targetDesk = desks[detIdx] || desks[0];
      }
    } else if (explicitSeat && desks[explicitSeat.localIdx]) {
      targetDesk = desks[explicitSeat.localIdx];
    } else {
      let savedPersonalCode = '';
      try {
        if (typeof localStorage !== 'undefined') {
          savedPersonalCode = String(localStorage.getItem(PERSONAL_SEAT_ASSIGNED_STORAGE_KEY) || '').trim();
        }
      } catch (_) {}
      const savedParsed = parseStudioDeskCode(savedPersonalCode);
      if (savedParsed && desks[savedParsed.localIdx]) {
        targetDesk = desks[savedParsed.localIdx];
      } else {
        const seed = resolvePlayerSeatSeed(st);
        const detIdx = hashPersonalSeatSeed(seed) % desks.length;
        targetDesk = desks[detIdx] || desks[0];
      }
    }

    if (targetDesk) {
      const idx = Number.isInteger(targetDesk.idx) ? targetDesk.idx : desks.indexOf(targetDesk);
      const safeIdx = idx >= 0 ? idx : 0;
      const code = mvp
        ? `${wingMeta.codePrefix}-${String(safeIdx + 1).padStart(2, '0')}`
        : (targetDesk.code || `D-${String(safeIdx + 1).padStart(2, '0')}`);
      const needsSync = st.deskIndex !== safeIdx || st.deskCode !== code || st.seatCode !== code || st.assignedDeskCode !== code || (mvp && st.countryWing !== wingMeta.id);
      if (needsSync || st.seatedAtDesk === undefined) {
        ds.batch(s => {
          s.deskIndex = safeIdx;
          s.deskCode = code;
          s.seatCode = code;
          s.assignedDeskCode = code;
          if (mvp) s.countryWing = wingMeta.id;
          if (s.seatedAtDesk === undefined) s.seatedAtDesk = true;
          if (s.currentMap === 'studio' && !s.astral && s.seatedAtDesk) {
            s.playerPos.x = targetDesk.x;
            s.playerPos.y = targetDesk.y;
          }
          if (s.decoy) {
            s.decoy.deskCode = code;
            s.decoy.x = targetDesk.x;
            s.decoy.y = targetDesk.y;
          }
        });
      } else if (st.currentMap === 'studio' && !st.astral && st.seatedAtDesk) {
        st.playerPos.x = targetDesk.x;
        st.playerPos.y = targetDesk.y;
      }

      if (ds.MAPS && ds.MAPS.studio) {
        ds.MAPS.studio.defaultSpawn = { x: targetDesk.x, y: targetDesk.y };
      }

      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(PERSONAL_SEAT_ASSIGNED_STORAGE_KEY, code);
          if (ds.FIXED_DESK_KEY) {
            localStorage.setItem(ds.FIXED_DESK_KEY, JSON.stringify({ code, idx: safeIdx }));
          }
        }
      } catch (_) {}
    }
  }
  if (getDS()) {
    try { ensurePlayerOnSwivelChairDesk(); } catch (_) {}
  }

  function isStandingLoungeDesk(desk) {
    if (!desk) return true;
    if (isMvpMode() && Number.isInteger(desk.idx) && desk.idx >= 0 && desk.idx < 80) {
      return false;
    }
    return !ALL_SWIVEL_CHAIR_SET.has(desk.idx);
  }

  function getDeskVisualSeat(desk) {
    if (!desk) return { x: 0.392, y: 0.422 };
    return { x: desk.x, y: desk.y };
  }

  function getSeatedScreenFlip(desk, idxHint = 0) {
    if (!desk) return 1;
    return idxHint % 2 === 0 ? 1 : -1;
  }

  function getDecoyDeskSeat(ds, st) {
    const desks = (ds && Array.isArray(ds.STUDIO_DESKS) && ds.STUDIO_DESKS.length > 0) ? ds.STUDIO_DESKS : V4_STUDIO_DESKS;
    const assigned = getMyAssignedDesk(ds, st);
    const parsedDecoy = parseStudioDeskCode(st?.decoy?.deskCode);
    let decoyDeskObj = assigned;
    if (
      parsedDecoy &&
      desks[parsedDecoy.localIdx] &&
      (!st?.assignedDeskCode || parsedDecoy.code === assigned.code)
    ) {
      decoyDeskObj = {
        ...desks[parsedDecoy.localIdx],
        idx: parsedDecoy.localIdx,
        code: parsedDecoy.code,
        zoneId: parsedDecoy.zoneId,
      };
    }
    if (decoyDeskObj) {
      return {
        ...getDeskVisualSeat(decoyDeskObj),
        deskObj: decoyDeskObj,
        code: decoyDeskObj.code,
        zoneId: decoyDeskObj.zoneId,
        seated: !isStandingLoungeDesk(decoyDeskObj),
        seatFlip: getSeatedScreenFlip(decoyDeskObj, 0),
      };
    }
    return { x: assigned.x ?? 0.392, y: assigned.y ?? 0.422, code: assigned.code, zoneId: assigned.zoneId, seated: true, seatFlip: 1 };
  }

  let coworkers = [];

  function rebuildCoworkers() {
    // Removed all fake ambient coworker NPCs per team feedback — maps display ONLY real live multiplayer colleagues + functional NPCs!
    coworkers = [];
    return;
    const ds = getDS();
    if (!ds) return;
    const desks = ds.STUDIO_DESKS || [];
    const myIdx = ds.state.deskIndex;

    const chosenDesks = [];
    if (desks.length >= 80) {
      // Spread 22 coworkers evenly across all 4 mega country hall bays (NW / NE / SW / SE)!
      const megaSpread = [1, 4, 8, 12, 16, 21, 25, 29, 33, 37, 41, 45, 49, 53, 57, 61, 65, 69, 73, 77, 10, 30, 50, 70];
      for (const idx of megaSpread) {
        if (chosenDesks.length >= 22) break;
        if (idx < desks.length && idx !== myIdx) {
          chosenDesks.push(desks[idx]);
        }
      }
    } else {
      for (const chairIdx of FRONT_SWIVEL_CHAIR_INDICES) {
        if (chairIdx < desks.length && chairIdx !== myIdx) {
          chosenDesks.push(desks[chairIdx]);
        }
      }
      for (const standIdx of AGILE_STANDING_INDICES) {
        if (chosenDesks.length >= 22) break;
        if (standIdx < desks.length && standIdx !== myIdx) {
          chosenDesks.push(desks[standIdx]);
        }
      }
    }
    while (chosenDesks.length < 22) {
      chosenDesks.push(LOUNGE_FALLBACK_SPOT);
    }

    coworkers = COWORKER_TEMPLATES.slice(0, 22).map((tpl, i) => {
      const d = chosenDesks[i] || desks[0];
      const seat = getDeskVisualSeat(d);
      const isBarFront = false;
      const isLounge = isStandingLoungeDesk(d);
      const profBase = Array.isArray(ds.COWORKER_PROFILES) ? ds.COWORKER_PROFILES[i] : null;
      const name = `${tpl.species} #${tpl.num}`;
      const stKey = isBarFront ? 'break' : tpl.state;
      const infMeta = resolveInfoflowStatusMeta(stKey);
      const cwRoleMeta = resolveCoworkerRoleMeta(tpl.role, i, profBase);
      return {
        id: `cw_${i}`,
        cwId: `cw_${i}`,
        legacyId: `cw_${d.code}_${i}`,
        idx: i,
        num: tpl.num,
        species: tpl.species,
        alias: (profBase && profBase.alias) || tpl.species.slice(-2),
        anonName: (profBase && profBase.anonName) || name,
        trueDept: (profBase && profBase.trueDept) || '绿洲国际 GPD · 搜索策略组',
        trueDeptShort: (profBase && profBase.trueDeptShort) || 'GPD 搜索组',
        deskIdx: d.idx,
        deskCode: d.code,
        zoneLabel: d.zoneLabel,
        sprite: tpl.standSprite,
        seatSprite: tpl.seatSprite,
        isSeated: !isLounge,
        seatFlip: getSeatedScreenFlip(d, i),
        name,
        role: tpl.role,
        roleId: cwRoleMeta.roleId,
        roleIcon: cwRoleMeta.icon,
        roleShort: cwRoleMeta.shortName,
        maturityLevel: cwRoleMeta.level,
        roleBadge: cwRoleMeta.badge,
        state: stKey,
        infoflowStatus: infMeta.key,
        infoflowColor: infMeta.color,
        infoflowLabel: infMeta.labelZh,
        bubble: isBarFront ? '🔵 喝茶休息中：端杯南洋冰拉茶充会儿电～' : tpl.bubble,
        pacesAtBar: isBarFront,
        homeX: seat.x,
        homeY: seat.y,
        x: seat.x,
        y: seat.y,
        flip: (seat.x < 0.5 ? 1 : -1),
        phase: i * 1.37,
      };
    });
    invalidateEntitiesCache();
  }

  // v22.0 Clean Role Badge Resolver: strictly ZERO tier letters anywhere on canvas!
  function resolveCleanPizzaRoleMeta(rawRole) {
    const pRole = String(rawRole || '').toLowerCase();
    if (pRole.includes('arch')) {
      return { roleId: 'architect', icon: '🏗️', shortName: 'Architect', badge: '🏗️ Architect' };
    }
    if (pRole.includes('driver') || pRole.includes('biz') || pRole.includes('business')) {
      return { roleId: 'biz_driver', icon: '🧭', shortName: 'BizDriver', badge: '🧭 BizDriver' };
    }
    return { roleId: 'prod_builder', icon: '🚀', shortName: 'ProdBuilder', badge: '🚀 ProdBuilder' };
  }

  function resolveCoworkerRoleMeta(rawRole, idxHint = 0, prof = null) {
    const clean = resolveCleanPizzaRoleMeta(prof?.pizzaRole || prof?.roleId || prof?.role || rawRole || '');
    return {
      roleId: clean.roleId,
      icon: clean.icon,
      shortName: clean.shortName,
      level: '',
      badge: clean.badge,
    };
  }

  function getCoworkerSocialSnapshot(cw, ds, st) {
    const profile = (ds && typeof ds.getCoworkerProfile === 'function')
      ? ds.getCoworkerProfile(cw.id)
      : (Array.isArray(ds?.COWORKER_PROFILES) ? ds.COWORKER_PROFILES[cw.idx] : null);
    const isFriend = Boolean(
      (st?.friends && st.friends[cw.id]) ||
      (ds && typeof ds.isFriend === 'function' && ds.isFriend(cw.id))
    );
    const alias = (profile && profile.alias) || cw.alias || cw.species || cw.name;
    const anonName = (profile && profile.anonName) || cw.anonName || cw.name;
    const dept = (profile && (profile.trueDept || profile.dept)) || cw.trueDept || '绿洲国际 GPD · 搜索策略组';
    const deptShort = (profile && (profile.trueDeptShort || profile.deptShort)) || cw.trueDeptShort || 'GPD 搜索组';
    const infMeta = resolveInfoflowStatusMeta(profile?.infoflowStatus || cw.infoflowStatus || cw.state);
    const roleMeta = resolveCoworkerRoleMeta(cw.role, cw.idx || 0, profile);
    return {
      isFriend,
      alias,
      anonName,
      dept,
      deptShort,
      roleId: roleMeta.roleId,
      roleIcon: roleMeta.icon,
      roleShort: roleMeta.shortName,
      maturityLevel: roleMeta.level,
      roleBadge: roleMeta.badge,
      statusShort: infMeta.shortZh,
      statusTiny: infMeta.tinyZh,
      infoflowColor: infMeta.color,
      infoflowGlow: infMeta.glow,
      infoflowLabel: infMeta.labelZh,
      infoflowLabelEn: infMeta.labelEn,
    };
  }

  // --------------------------------------------------------------------------
  // 3. RUNTIME ENGINE, SMOOTH CAMERA-FOLLOW WORLD & CORGI GUIDE "小绿" STATE
  // --------------------------------------------------------------------------
  let canvas = null;
  let ctx = null;
  let initialized = false;
  let rafId = null;
  let lastNow = 0;
  let bootElapsedSec = 0;
  let lastSitFloatStamp = 0;
  let lastDeptBridgeStamp = 0;
  let lastWorkshopGateStepAt = 0;

  const player = {
    x: 0.392,
    y: 0.422,
    targetX: null,
    targetY: null,
    waypoints: [],
    facing: 1,
    walkPhase: 0,
    speed: 0.255,
    onArrive: null,
  };

  // v33.4 Adaptive Hall Camera + 0.85x Panoramic Default for Royal Palace & Courtyard + Locked 1.85x Stormy Lighthouse:
  // - Palace (`palace`) & Backyard Courtyard (`courtyard`): default to `0.85x` wide panoramic zoom on entry so oversized
  //   2.0x/1.6x scenic rooms reveal key landmarks right away while keeping zero black bars and full manual zoom control.
  // - Studio: targets ~1.72x effective magnification on full-screen wide monitors for exploration immersion
  //   while clamping smartly on narrow/half-screen windows (`Math.min(1.72, 1.95 / effMin)`).
  // - Lighthouse: strictly LOCKED at `1.85x` so the player spawns enveloped in dense rain & fog and
  //   cannot zoom out to peek at the right-side lighthouse until walking across the bridge!
  // - Extended Museum Sub-Galleries (`gallery_*`): `~1.56x` smooth follow along wide seamless corridors.
  const CAMERA_MIN_ZOOM = 1.0;
  const CAMERA_MAX_ZOOM = 2.4;
  const PANORAMIC_DEFAULT_ZOOM = 0.85;
  function getDefaultUserZoomForMap(mapId) {
    const id = mapId || 'studio';
    if (id === 'lighthouse') return 1.85;
    if (id === 'palace') {
      // Wide grand-hall panoramic framing on entry (`~0.62x` or viewport cover min, zero black bars)
      return Number(Math.max(getMinUserZoomForMap(id), 0.62).toFixed(2));
    }
    if (id === 'courtyard') {
      return Number(Math.max(getMinUserZoomForMap(id), PANORAMIC_DEFAULT_ZOOM).toFixed(2));
    }
    if (id === 'skill_plaza') return 0.95;
    if (id === 'plaza') return 1.0;
    const effMin = computeEffectiveMinZoom(id);
    if (id === 'studio') {
      if (isMvpMode()) {
        return 1.05;
      }
      return Number(Math.max(CAMERA_MIN_ZOOM, Math.min(1.72, 1.95 / Math.max(1.0, effMin))).toFixed(2));
    }
    if (isGallerySubMap(id)) {
      return Number(Math.max(CAMERA_MIN_ZOOM, Math.min(1.30, 1.44 / Math.max(1.0, effMin))).toFixed(2));
    }
    return 1.0;
  }
  const initialStudioZoom = isMvpMode() ? 1.05 : 1.72;
  const camera = {
    cx: 0.500,
    cy: 0.460,
    vx: 0,
    vy: 0,
    panOffsetX: 0,
    panOffsetY: 0,
    targetPanOffsetX: 0,
    targetPanOffsetY: 0,
    userZoom: initialStudioZoom,
    targetUserZoom: initialStudioZoom,
    userZoomTouched: false,
    effectiveMinZoom: 1.004,
    effectiveZoom: initialStudioZoom,
    halfVisX: 0.40,
    halfVisY: 0.40,
    lastMapId: '',
  };

  const pet = {
    name: '小绿',
    x: 0.542,
    y: 0.492,
    facing: -1,
    mode: 'welcome_wait',
    waypoints: [],
    patrolIdx: 0,
    pauseTimer: 0,
    animClock: 0,
    leadTargetKey: null,
    barkBubble: '',
    barkTimer: 0,
  };

  const WORKSHOP_GOOSE_PATROL = [
    { x: 0.395, y: 0.580 },
    { x: 0.448, y: 0.585 },
    { x: 0.442, y: 0.625 },
    { x: 0.392, y: 0.618 },
  ];

  const goose = {
    x: WORKSHOP_GOOSE_PATROL[0].x,
    y: WORKSHOP_GOOSE_PATROL[0].y,
    wpIdx: 1,
    flip: 1,
    honkCooldown: 0,
  };

  const merchant = {
    x: 0.275,
    y: 0.365,
    facing: 1,
  };

  function startGardenPetExpedition(deptIdOrAuto = 'auto', opts = {}) {
    const petAI = global.OasisModules && global.OasisModules.PetGardenAI;
    return petAI ? petAI.startExpedition(deptIdOrAuto, opts) : { ok: false, reason: 'module_not_loaded' };
  }

  const keys = Object.create(null);
  let hoverPt = { x: -1, y: -1, vx: -1, vy: -1 };
  let isHoveringSelfPlayer = false;
  let activeProximityEntity = null;
  let hoveredEntity = null;
  let mapEnteredAtMs = 0;
  let lastTransitionStartMs = 0;
  let activeBubbleHitbox = null;
  let selfNameplateHitbox = null;
  let selfWardrobePillHitbox = null;
  let compassHitbox = null;
  let zoomMinusHitbox = null;
  let zoomResetHitbox = null;
  let zoomPlusHitbox = null;
  let deptPrevHitbox = null;
  let deptNextHitbox = null;
  let deptCenterHitbox = null;
  let tourStopHitbox = null;
  let pendingInteractEntity = null;
  let portalCooldownUntil = 0;

  const SCENE_MICRO_POOL_CAP = 72;
  const floatingTexts = [];
  const clickRipples = [];
  const sceneMicroParticles = [];
  let polaroidFlashAlpha = 0;
  let playerFootstepAcc = 0;
  let petFootstepAcc = 0;

  function pushMicroParticle(pt) {
    const effCap = Math.max(20, Math.round(SCENE_MICRO_POOL_CAP * getQualityParticleScale()));
    while (sceneMicroParticles.length >= effCap) {
      sceneMicroParticles.shift();
    }
    sceneMicroParticles.push(pt);
  }

  // v16.0 Studio Ghibli Anti-Aliased Footstep Micro-Ecology (Water Ripples / Clover Leaf Stardust / Warm Oak Puffs)
  function spawnFootstepEcology(nx, ny, mapId, actorKind = 'player') {
    if (!Number.isFinite(nx) || !Number.isFinite(ny)) return;
    const curMap = mapId || getState()?.currentMap || 'studio';
    const curMapW = getMapWorldWidth(curMap);
    const curMapH = getMapWorldHeight(curMap);
    const wx = nx * curMapW;
    const wy = ny * curMapH + (actorKind === 'pet' ? 3 : 5);

    const vfx = global.DioramaVFX;
    if (vfx) {
      try {
        if (typeof vfx.spawnFootstepPuff === 'function') vfx.spawnFootstepPuff(nx, ny, { mapId: curMap, actor: actorKind });
        else if (typeof vfx.spawnFootstep === 'function') vfx.spawnFootstep(nx, ny, { mapId: curMap, actor: actorKind });
      } catch (_) {}
    }

    // 1. Sanctuary Water-Mirror Pond & Dewy Altar: Soft Concentric Aqua Ripples!
    const inSanctuaryWater =
      curMap === 'sanctuary' &&
      Math.hypot((nx - 0.500) / 0.305, (ny - 0.505) / 0.235) <= 1.0;

    if (inSanctuaryWater) {
      pushMicroParticle({
        kind: 'water_ripple',
        x: wx,
        y: wy,
        vx: 0,
        vy: 0,
        size: actorKind === 'pet' ? 4.5 : 6.0,
        growRate: actorKind === 'pet' ? 24 : 30,
        color: 'rgba(103, 232, 249, 0.72)',
        life: 0.68,
        maxLife: 0.68,
      });
      pushMicroParticle({
        kind: 'dust_puff',
        x: wx + (Math.random() - 0.5) * 8,
        y: wy - 2,
        vx: (Math.random() - 0.5) * 10,
        vy: -12 - Math.random() * 8,
        size: 2.2 + Math.random() * 1.4,
        swayPhase: Math.random() * Math.PI * 2,
        color: 'rgba(186, 230, 253, 0.68)',
        life: 0.52,
        maxLife: 0.52,
      });
      return;
    }

    // 2. Lush Outdoor Grasslands (`sanctuary` outer moss, `skill_plaza`, `workshop`, `neighbor`, `lighthouse`)
    const isGrassMap = curMap === 'sanctuary' || curMap === 'skill_plaza' || curMap === 'workshop' || curMap === 'neighbor' || curMap === 'lighthouse';
    if (isGrassMap) {
      const grassColors = ['#86efac', '#6ee7b7', '#bbf7d0', '#fde68a'];
      pushMicroParticle({
        kind: 'dust_puff',
        x: wx + (Math.random() - 0.5) * 7,
        y: wy,
        vx: (Math.random() - 0.5) * 12,
        vy: -7 - Math.random() * 7,
        size: (actorKind === 'pet' ? 3.2 : 4.2) + Math.random() * 1.8,
        swayPhase: Math.random() * Math.PI * 2,
        color: 'rgba(220, 252, 231, 0.48)',
        life: 0.55,
        maxLife: 0.55,
      });
      pushMicroParticle({
        kind: 'leaf_mote',
        x: wx + (Math.random() - 0.5) * 10,
        y: wy - 2,
        vx: (Math.random() - 0.5) * 18,
        vy: -15 - Math.random() * 12,
        size: 2.6 + Math.random() * 1.6,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 4.5,
        swayPhase: Math.random() * Math.PI * 2,
        color: grassColors[Math.floor(Math.random() * grassColors.length)],
        life: 0.66,
        maxLife: 0.66,
      });
      return;
    }

    // 3. Warm Sunlit Oak Hall (`studio`), Knowledge Gallery (`gallery`) & Royal Palace (`palace`)
    const puffColor = 'rgba(254, 243, 199, 0.50)';

    for (let i = 0; i < 2; i++) {
      pushMicroParticle({
        kind: 'dust_puff',
        x: wx + (i === 0 ? -3.5 : 3.5) + (Math.random() - 0.5) * 4,
        y: wy + (Math.random() - 0.5) * 2,
        vx: (i === 0 ? -8 : 8) + (Math.random() - 0.5) * 6,
        vy: -6 - Math.random() * 6,
        size: (actorKind === 'pet' ? 2.8 : 3.6) + Math.random() * 1.6,
        swayPhase: Math.random() * Math.PI * 2,
        color: puffColor,
        life: 0.48 + i * 0.08,
        maxLife: 0.56,
      });
    }
  }

  function spawnPolaroidSparkleBurst(nx, ny) {
    const curMap = getState()?.currentMap || 'studio';
    const wx = (Number.isFinite(nx) ? nx : player.x) * getMapWorldWidth(curMap);
    const wy = (Number.isFinite(ny) ? ny : player.y - 0.04) * getMapWorldHeight(curMap);
    polaroidFlashAlpha = 0.52;
    const palette = ['#fef08a', '#fde047', '#f9a8d4', '#bae6fd', '#ffffff'];
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const spd = 34 + Math.random() * 56;
      pushMicroParticle({
        kind: 'star',
        x: wx + (Math.random() - 0.5) * 14,
        y: wy - 18 + (Math.random() - 0.5) * 14,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 16,
        size: 4.2 + Math.random() * 4.4,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 4.0,
        color: palette[i % palette.length],
        life: 0.95 + Math.random() * 0.45,
        maxLife: 1.35,
      });
    }
  }

  function spawnTeaGiftHeartBurst(nx, ny) {
    const curMap = getState()?.currentMap || 'studio';
    const wx = (Number.isFinite(nx) ? nx : player.x) * getMapWorldWidth(curMap);
    const wy = (Number.isFinite(ny) ? ny : player.y - 0.04) * getMapWorldHeight(curMap);
    const heartCols = ['#fb7185', '#f472b6', '#fda4af', '#fde047'];
    for (let i = 0; i < 11; i++) {
      pushMicroParticle({
        kind: i % 3 === 2 ? 'tea_aroma' : 'heart',
        x: wx + (Math.random() - 0.5) * 28,
        y: wy - 26 + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 22,
        vy: -(24 + Math.random() * 28),
        size: i % 3 === 2 ? (3.4 + Math.random() * 2.8) : (4.8 + Math.random() * 3.2),
        swayPhase: Math.random() * Math.PI * 2,
        color: i % 3 === 2 ? 'rgba(254, 243, 199, 0.88)' : heartCols[i % heartCols.length],
        life: 1.15 + Math.random() * 0.45,
        maxLife: 1.55,
      });
    }
  }

  function spawnAchievementHaloBurst(nx, ny) {
    const curMap = getState()?.currentMap || 'studio';
    const wx = (Number.isFinite(nx) ? nx : player.x) * getMapWorldWidth(curMap);
    const wy = (Number.isFinite(ny) ? ny : player.y - 0.02) * getMapWorldHeight(curMap);
    pushMicroParticle({
      kind: 'medal_ring',
      x: wx,
      y: wy - 10,
      vx: 0,
      vy: 0,
      size: 16,
      color: '#fde047',
      life: 1.15,
      maxLife: 1.15,
    });
    const goldPalette = ['#fde047', '#fbbf24', '#fef08a', '#ffffff'];
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const spd = 28 + (i % 3) * 14;
      pushMicroParticle({
        kind: 'star',
        x: wx + Math.cos(ang) * 12,
        y: wy - 18 + Math.sin(ang) * 7,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.65 - 20,
        size: 4.5 + (i % 2) * 2.2,
        rot: ang,
        vRot: 2.6,
        color: goldPalette[i % goldPalette.length],
        life: 1.05,
        maxLife: 1.25,
      });
    }
  }

  function spawnGachaConfettiBurst(nx, ny) {
    const curMap = getState()?.currentMap || 'studio';
    const wx = (Number.isFinite(nx) ? nx : player.x) * getMapWorldWidth(curMap);
    const wy = (Number.isFinite(ny) ? ny : player.y - 0.03) * getMapWorldHeight(curMap);
    const confettiPalette = ['#fb7185', '#34d399', '#38bdf8', '#fde047', '#c084fc', '#f472b6'];
    pushMicroParticle({
      kind: 'medal_ring',
      x: wx,
      y: wy - 12,
      vx: 0,
      vy: 0,
      size: 14,
      color: '#f472b6',
      life: 1.05,
      maxLife: 1.05,
    });
    for (let i = 0; i < 20; i++) {
      const ang = (i / 20) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const spd = 36 + Math.random() * 64;
      pushMicroParticle({
        kind: i % 2 === 0 ? 'ribbon' : 'star',
        x: wx + (Math.random() - 0.5) * 16,
        y: wy - 20 + (Math.random() - 0.5) * 14,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 26,
        size: i % 2 === 0 ? (5.2 + Math.random() * 2.8) : (4.4 + Math.random() * 3.2),
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 6.0,
        color: confettiPalette[i % confettiPalette.length],
        life: 1.05 + Math.random() * 0.45,
        maxLife: 1.45,
      });
    }
  }

  function spawnToastClinkBurst(nx, ny) {
    const curMap = getState()?.currentMap || 'studio';
    const wx = (Number.isFinite(nx) ? nx : player.x) * getMapWorldWidth(curMap);
    const wy = (Number.isFinite(ny) ? ny : player.y - 0.03) * getMapWorldHeight(curMap);
    const warmGold = ['#fde047', '#fbbf24', '#f472b6', '#fef3c7', '#fb923c'];
    pushMicroParticle({
      kind: 'medal_ring',
      x: wx,
      y: wy - 18,
      vx: 0,
      vy: 0,
      size: 12,
      color: '#fde047',
      life: 0.92,
      maxLife: 0.92,
    });
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      const spd = 24 + (i % 3) * 16;
      pushMicroParticle({
        kind: i % 3 === 0 ? 'heart' : (i % 3 === 1 ? 'star' : 'tea_aroma'),
        x: wx + (Math.random() - 0.5) * 12,
        y: wy - 22 + (Math.random() - 0.5) * 8,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.65 - 24,
        size: 3.8 + (i % 3) * 1.4,
        rot: ang,
        vRot: 2.8,
        swayPhase: i * 0.9,
        color: warmGold[i % warmGold.length],
        life: 1.15,
        maxLife: 1.35,
      });
    }
  }

  function spawnWaypointArrivalBurst(nx, ny) {
    const curMap = getState()?.currentMap || 'studio';
    const wx = (Number.isFinite(nx) ? nx : player.x) * getMapWorldWidth(curMap);
    const wy = (Number.isFinite(ny) ? ny : player.y) * getMapWorldHeight(curMap);
    const cols = ['#38bdf8', '#7dd3fc', '#fde047', '#fbbf24', '#e0f2fe'];
    clickRipples.push({ x: wx, y: wy, r: 8, alpha: 0.95, color: '#38bdf8' });
    clickRipples.push({ x: wx, y: wy, r: 18, alpha: 0.85, color: '#fde047' });
    pushMicroParticle({
      kind: 'halo_ring',
      x: wx,
      y: wy - 4,
      rx: 14,
      ry: 7,
      vrx: 118,
      vry: 56,
      color: '#38bdf8',
      life: 0.68,
      maxLife: 0.68,
    });
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const spd = 34 + (i % 3) * 22;
      pushMicroParticle({
        kind: i % 2 === 0 ? 'star' : 'ribbon',
        x: wx + (Math.random() - 0.5) * 10,
        y: wy - 18 + (Math.random() - 0.5) * 8,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.62 - 28,
        size: 4.2 + (i % 3) * 1.4,
        rot: ang,
        vRot: 3.6,
        swayPhase: i * 0.7,
        color: cols[i % cols.length],
        life: 0.88,
        maxLife: 1.05,
      });
    }
  }

  const transition = {
    active: false,
    elapsed: 0,
    duration: 0.72,
    switched: false,
    title: '',
    subtitle: '',
    onMidpoint: null,
    delegatedToVfx: false,
  };

  function getSceneBaseScale(mapId) {
    if (mapId === 'studio') return isMvpMode() ? 1.25 : 1.72;
    if (mapId === 'lighthouse') return 1.85;
    if (isGallerySubMap(mapId)) return 1.30;
    return 1.00;
  }

  function computeEffectiveMinZoom(mapIdOpt) {
    const m = mapIdOpt || getState()?.currentMap || 'studio';
    const curW = getMapWorldWidth(m);
    const curH = getMapWorldHeight(m);
    const coverX = viewW / curW;
    const coverY = viewH / curH;
    return Math.max(1.0, coverX, coverY) + 0.004;
  }

  function getMinUserZoomForMap(mapIdOpt) {
    const m = mapIdOpt || getState()?.currentMap || 'studio';
    if (m === 'courtyard') {
      const coverMin = Math.max(viewW / COURTYARD_WORLD_W, viewH / COURTYARD_WORLD_H) + 0.008;
      return Math.max(0.65, Math.min(1.0, Number(coverMin.toFixed(2))));
    }
    if (m === 'palace') {
      const coverMin = Math.max(viewW / PALACE_WORLD_W, viewH / PALACE_WORLD_H) + 0.008;
      return Math.max(0.55, Math.min(1.0, Number(coverMin.toFixed(2))));
    }
    if (m === 'skill_plaza') {
      return 0.85;
    }
    return CAMERA_MIN_ZOOM;
  }

  function syncViewportCanvas(snapCamera = false, forceResize = false) {
    if (!canvas) return { viewW, viewH, vw: MAP_W, vh: MAP_H, dpr: renderDpr, qualityMode };
    const rawVw = Number(global.innerWidth) || 0;
    const rawVh = Number(global.innerHeight) || 0;
    const rawDpr = Math.max(1, Number(global.devicePixelRatio) || 1);
    const qualitySig = `${qualityMode}|${autoDprStepIdx}`;
    if (
      !snapCamera &&
      !forceResize &&
      rawVw > 0 &&
      rawVh > 0 &&
      rawVw === lastSyncedVw &&
      rawVh === lastSyncedVh &&
      rawDpr === lastSyncedDpr &&
      qualitySig === lastSyncedQualitySig &&
      canvas.width > 0 &&
      canvas.height > 0
    ) {
      return { viewW, viewH, vw: rawVw, vh: rawVh, dpr: renderDpr, qualityMode };
    }

    if (canvas.style) {
      if (canvas.style.width !== '100vw') canvas.style.width = '100vw';
      if (canvas.style.height !== '100vh') canvas.style.height = '100vh';
      if (canvas.style.maxWidth !== '100vw') canvas.style.maxWidth = '100vw';
      if (canvas.style.maxHeight !== '100vh') canvas.style.maxHeight = '100vh';
      if (canvas.style.borderRadius !== '0px') canvas.style.borderRadius = '0px';
    }
    const vw = Math.max(320, rawVw || canvas.clientWidth || MAP_W);
    const vh = Math.max(240, rawVh || canvas.clientHeight || MAP_H);
    const vpAspect = vw / vh;
    const mapAspect = MAP_W / MAP_H;
    let nextW = MAP_W;
    let nextH = MAP_H;
    if (vpAspect <= mapAspect) {
      nextW = MAP_W;
      nextH = Math.max(MAP_H, Math.round(MAP_W / vpAspect));
    } else {
      nextH = MAP_H;
      nextW = Math.max(MAP_W, Math.round(MAP_H * vpAspect));
    }

    // Quality Mode & Adaptive DPR Governor:
    //  - 'auto': starts <= 2.0 DPR, steps down 2.0 -> 1.5 -> 1.25 -> 1.0 if rolling EMA > 28ms
    //  - 'smooth': caps DPR at 1.25 (max 1920x1200) for ultra-smooth multi-tab Chrome iGPU play
    //  - '4k': unlocks up to 3.0 DPR & 4096x2560 ultra-sharp rendering
    const dprCap = getEffectiveDprCap(rawDpr);
    let maxPhysW = 2880;
    let maxPhysH = 1800;
    let effectiveScale = dprCap;
    if (qualityMode === 'smooth') {
      maxPhysW = 1920;
      maxPhysH = 1200;
      effectiveScale = Math.max(1, Math.min(1.25, dprCap));
    } else if (qualityMode === '4k') {
      maxPhysW = 4096;
      maxPhysH = 2560;
      const targetPhysW = Math.min(4096, Math.round(vw * rawDpr));
      effectiveScale = Math.max(1, Math.min(3.0, Math.max(dprCap, targetPhysW / Math.max(1, nextW))));
    } else {
      maxPhysW = 2880;
      maxPhysH = 1800;
      effectiveScale = Math.max(1, Math.min(2.0, dprCap));
    }
    const nextDpr = Number(effectiveScale.toFixed(4));
    const physW = Math.min(maxPhysW, Math.round(nextW * nextDpr));
    const physH = Math.min(maxPhysH, Math.round(nextH * nextDpr));
    uiScale = Number(Math.min(1.30, Math.max(1.0, nextW / Math.max(960, vw))).toFixed(3));

    lastSyncedVw = vw;
    lastSyncedVh = vh;
    lastSyncedDpr = rawDpr;
    lastSyncedQualitySig = qualitySig;
    cachedCanvasRect = canvas && typeof canvas.getBoundingClientRect === 'function'
      ? canvas.getBoundingClientRect()
      : { left: 0, top: 0, right: vw, bottom: vh, width: vw, height: vh };

    if (canvas.width !== physW || canvas.height !== physH || viewW !== nextW || viewH !== nextH || renderDpr !== nextDpr) {
      viewW = nextW;
      viewH = nextH;
      renderDpr = nextDpr;
      canvas.width = physW;
      canvas.height = physH;
      renderScaleX = physW / viewW;
      renderScaleY = physH / viewH;
      if (canvas.style && typeof canvas.style.setProperty === 'function') {
        canvas.style.setProperty('--cw', String(nextW));
        canvas.style.setProperty('--ch', String(nextH));
      }
      if (ctx) {
        ctx.setTransform(renderScaleX, 0, 0, renderScaleY, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = isLowShadowQuality() ? 'medium' : 'high';
      }
      updateCamera(0.016, getState()?.currentMap || 'studio', true);
    } else {
      renderScaleX = physW / viewW;
      renderScaleY = physH / viewH;
      if (snapCamera) {
        updateCamera(0.016, getState()?.currentMap || 'studio', true);
      }
    }
    return { viewW, viewH, vw, vh, dpr: renderDpr, uiScale, qualityMode };
  }

  function updateCamera(dt, mapId, instant = false) {
    const activeMap = mapId || 'studio';
    const isLighthouseLocked = activeMap === 'lighthouse';
    if (camera.lastMapId !== activeMap) {
      const defZoom = getDefaultUserZoomForMap(activeMap);
      camera.userZoom = defZoom;
      camera.targetUserZoom = defZoom;
      camera.userZoomTouched = false;
      camera.vx = 0;
      camera.vy = 0;
      camera.panOffsetX = 0;
      camera.panOffsetY = 0;
      camera.targetPanOffsetX = 0;
      camera.targetPanOffsetY = 0;
      camera.lastMapId = activeMap;
    } else if (isLighthouseLocked) {
      camera.userZoom = 1.85;
      camera.targetUserZoom = 1.85;
      camera.userZoomTouched = false;
      camera.panOffsetX = 0;
      camera.panOffsetY = 0;
      camera.targetPanOffsetX = 0;
      camera.targetPanOffsetY = 0;
    } else if (!camera.userZoomTouched) {
      const defZoom = getDefaultUserZoomForMap(activeMap);
      camera.targetUserZoom = defZoom;
      if (instant) camera.userZoom = defZoom;
    }

    const curMapW = getMapWorldWidth(activeMap);
    const curMapH = getMapWorldHeight(activeMap);
    const coverMin = Math.max(viewW / curMapW, viewH / curMapH) + 0.004;
    const effMin = computeEffectiveMinZoom(activeMap);
    const minUserZoom = getMinUserZoomForMap(activeMap);
    camera.effectiveMinZoom = effMin;
    if (isLighthouseLocked) {
      camera.userZoom = 1.85;
      camera.targetUserZoom = 1.85;
      camera.effectiveZoom = Math.max(1.85, effMin * 1.85);
    } else {
      const zEase = instant ? 1 : (dt > 0 ? (1 - Math.exp(-9.0 * dt)) : 0);
      camera.targetUserZoom = Math.max(minUserZoom, Math.min(CAMERA_MAX_ZOOM, Number.isFinite(camera.targetUserZoom) ? camera.targetUserZoom : getDefaultUserZoomForMap(activeMap)));
      camera.userZoom += (camera.targetUserZoom - camera.userZoom) * zEase;
      camera.userZoom = Math.max(minUserZoom, Math.min(CAMERA_MAX_ZOOM, Number.isFinite(camera.userZoom) ? camera.userZoom : getDefaultUserZoomForMap(activeMap)));

      // Map `userZoom` cleanly to `[coverMin .. effMin * 2.4]` (100% zero black bars at ANY aspect ratio!)
      const maxEffZoom = effMin * CAMERA_MAX_ZOOM;
      const mappedEff = effMin * camera.userZoom;
      camera.effectiveZoom = Math.max(coverMin, Math.min(maxEffZoom + 0.02, Number.isFinite(mappedEff) ? mappedEff : effMin));
    }

    const halfVisX = Math.min(0.5, viewW / (2 * curMapW * camera.effectiveZoom));
    const halfVisY = Math.min(0.5, viewH / (2 * curMapH * camera.effectiveZoom));
    camera.halfVisX = halfVisX;
    camera.halfVisY = halfVisY;
    const rawTargetCy = isGallerySubMap(activeMap)
      ? Math.max(0.42, player.y - 0.17)
      : player.y;

    // Clamp pan offsets cleanly within map bounds so reversing trackpad scroll responds with zero lag!
    const minPanX = halfVisX - player.x;
    const maxPanX = (1 - halfVisX) - player.x;
    const minPanY = halfVisY - rawTargetCy;
    const maxPanY = (1 - halfVisY) - rawTargetCy;
    camera.targetPanOffsetX = Math.max(minPanX, Math.min(maxPanX, Number(camera.targetPanOffsetX) || 0));
    camera.targetPanOffsetY = Math.max(minPanY, Math.min(maxPanY, Number(camera.targetPanOffsetY) || 0));
    const pEase = instant ? 1 : (dt > 0 ? (1 - Math.exp(-12.0 * dt)) : 0);
    camera.panOffsetX += (camera.targetPanOffsetX - camera.panOffsetX) * pEase;
    camera.panOffsetY += (camera.targetPanOffsetY - camera.panOffsetY) * pEase;

    const targetCx = Math.max(halfVisX, Math.min(1 - halfVisX, player.x + camera.panOffsetX));
    const targetCy = Math.max(halfVisY, Math.min(1 - halfVisY, rawTargetCy + camera.panOffsetY));

    if (instant) {
      camera.cx = targetCx;
      camera.cy = targetCy;
      camera.vx = 0;
      camera.vy = 0;
    } else if (dt > 0) {
      // Critically damped spring-follow so walking & trackpad panning feel silky smooth!
      const clampedDt = Math.min(dt, 0.05);
      const omega = 9.2;
      const exp = Math.exp(-omega * clampedDt);
      const dx = camera.cx - targetCx;
      const dy = camera.cy - targetCy;
      const nextCx = targetCx + (dx + (camera.vx + omega * dx) * clampedDt) * exp;
      const nextCy = targetCy + (dy + (camera.vy + omega * dy) * clampedDt) * exp;
      camera.vx = (camera.vx - (camera.vx + omega * dx) * omega * clampedDt) * exp;
      camera.vy = (camera.vy - (camera.vy + omega * dy) * omega * clampedDt) * exp;
      camera.cx = nextCx;
      camera.cy = nextCy;
    }
    const clampedCx = Math.max(halfVisX, Math.min(1 - halfVisX, camera.cx));
    const clampedCy = Math.max(halfVisY, Math.min(1 - halfVisY, camera.cy));
    if (clampedCx !== camera.cx) camera.vx = 0;
    if (clampedCy !== camera.cy) camera.vy = 0;
    camera.cx = clampedCx;
    camera.cy = clampedCy;
  }

  function applyWorldCameraTransform(c) {
    const curMap = getState()?.currentMap || 'studio';
    const curMapW = getMapWorldWidth(curMap);
    const curMapH = getMapWorldHeight(curMap);
    c.translate(viewW / 2, viewH / 2);
    c.scale(camera.effectiveZoom, camera.effectiveZoom);
    c.translate(-camera.cx * curMapW, -camera.cy * curMapH);
  }

  function worldNormToScreenPx(nx, ny) {
    const curMap = getState()?.currentMap || 'studio';
    const curMapW = getMapWorldWidth(curMap);
    const curMapH = getMapWorldHeight(curMap);
    return {
      x: (nx - camera.cx) * curMapW * camera.effectiveZoom + viewW / 2,
      y: (ny - camera.cy) * curMapH * camera.effectiveZoom + viewH / 2,
    };
  }

  function getCanvasCssMetrics() {
    const vw = Math.max(1, Number(global.innerWidth) || viewW);
    const vh = Math.max(1, Number(global.innerHeight) || viewH);
    const rawRect = cachedCanvasRect || (canvas && typeof canvas.getBoundingClientRect === 'function'
      ? (cachedCanvasRect = canvas.getBoundingClientRect())
      : { left: 0, top: 0, right: vw, bottom: vh, width: vw, height: vh });
    const cssW = Math.max(1, Number(rawRect.width) || vw);
    const cssH = Math.max(1, Number(rawRect.height) || vh);
    const scaleCssX = cssW / Math.max(1, viewW);
    const scaleCssY = cssH / Math.max(1, viewH);
    const curMap = getState()?.currentMap || 'studio';
    const curMapW = getMapWorldWidth(curMap);
    const curMapH = getMapWorldHeight(curMap);
    const bgLeft = (Number(rawRect.left) || 0) + (-camera.cx * curMapW * camera.effectiveZoom + viewW / 2) * scaleCssX;
    const bgTop = (Number(rawRect.top) || 0) + (-camera.cy * curMapH * camera.effectiveZoom + viewH / 2) * scaleCssY;
    const bgW = curMapW * camera.effectiveZoom * scaleCssX;
    const bgH = curMapH * camera.effectiveZoom * scaleCssY;
    return {
      left: Number(rawRect.left) || 0,
      top: Number(rawRect.top) || 0,
      cssW,
      cssH,
      scaleCssX,
      scaleCssY,
      bgRect: { x: bgLeft, y: bgTop, left: bgLeft, top: bgTop, width: bgW, height: bgH },
    };
  }

  // Exact CSS-pixel `worldToScreen(wx, wy)` & `screenToWorld(sx, sy)` (`0px` offset for `live_coop_sync.js`!)
  function worldToScreen(wx, wy) {
    const curMap = getState()?.currentMap || 'studio';
    const curMapW = getMapWorldWidth(curMap);
    const curMapH = getMapWorldHeight(curMap);
    const numX = Number(wx);
    const numY = Number(wy);
    const isMapPixels = Math.abs(numX) > 2 || Math.abs(numY) > 2;
    const nx = isMapPixels ? (numX / curMapW) : numX;
    const ny = isMapPixels ? (numY / curMapH) : numY;
    const m = getCanvasCssMetrics();
    const lx = (nx - camera.cx) * curMapW * camera.effectiveZoom + viewW / 2;
    const ly = (ny - camera.cy) * curMapH * camera.effectiveZoom + viewH / 2;
    const sx = lx * m.scaleCssX;
    const sy = ly * m.scaleCssY;
    const scale = camera.effectiveZoom * m.scaleCssX;
    return {
      x: sx,
      y: sy,
      scale,
      clientX: m.left + sx,
      clientY: m.top + sy,
      lx,
      ly,
      cameraZoom: camera.effectiveZoom,
      bgRect: m.bgRect,
    };
  }

  function screenToWorld(sx, sy) {
    const curMap = getState()?.currentMap || 'studio';
    const curMapW = getMapWorldWidth(curMap);
    const curMapH = getMapWorldHeight(curMap);
    const m = getCanvasCssMetrics();
    const lx = Number(sx) / m.scaleCssX;
    const ly = Number(sy) / m.scaleCssY;
    const nx = (lx - viewW / 2) / (curMapW * camera.effectiveZoom) + camera.cx;
    const ny = (ly - viewH / 2) / (curMapH * camera.effectiveZoom) + camera.cy;
    const scale = camera.effectiveZoom * m.scaleCssX;
    return {
      x: nx,
      y: ny,
      wx: nx * curMapW,
      wy: ny * curMapH,
      scale,
    };
  }

  function getViewportDiagnostics() {
    syncViewportCanvas(false);
    const curMap = getState()?.currentMap || 'studio';
    updateCamera(0, curMap, false);
    const curMapW = getMapWorldWidth(curMap);
    const curMapH = getMapWorldHeight(curMap);
    const vw = Math.max(1, Number(global.innerWidth) || viewW);
    const vh = Math.max(1, Number(global.innerHeight) || viewH);
    const rawRect = canvas && typeof canvas.getBoundingClientRect === 'function'
      ? canvas.getBoundingClientRect()
      : { left: 0, top: 0, right: vw, bottom: vh, width: vw, height: vh };
    const canvasRect = {
      left: Number(rawRect.left.toFixed(2)),
      top: Number(rawRect.top.toFixed(2)),
      right: Number(rawRect.right.toFixed(2)),
      bottom: Number(rawRect.bottom.toFixed(2)),
      width: Number(rawRect.width.toFixed(2)),
      height: Number(rawRect.height.toFixed(2)),
    };

    const bgLogicalLeft = -camera.cx * curMapW * camera.effectiveZoom + viewW / 2;
    const bgLogicalTop = -camera.cy * curMapH * camera.effectiveZoom + viewH / 2;
    const bgLogicalWidth = curMapW * camera.effectiveZoom;
    const bgLogicalHeight = curMapH * camera.effectiveZoom;
    const bgLogicalRight = bgLogicalLeft + bgLogicalWidth;
    const bgLogicalBottom = bgLogicalTop + bgLogicalHeight;

    const scaleCssX = (rawRect.width || vw) / Math.max(1, viewW);
    const scaleCssY = (rawRect.height || vh) / Math.max(1, viewH);
    const coverageRect = {
      left: Number((rawRect.left + bgLogicalLeft * scaleCssX).toFixed(2)),
      top: Number((rawRect.top + bgLogicalTop * scaleCssY).toFixed(2)),
      right: Number((rawRect.left + bgLogicalRight * scaleCssX).toFixed(2)),
      bottom: Number((rawRect.top + bgLogicalBottom * scaleCssY).toFixed(2)),
      width: Number((bgLogicalWidth * scaleCssX).toFixed(2)),
      height: Number((bgLogicalHeight * scaleCssY).toFixed(2)),
    };

    const blackBarPx = {
      left: Number(Math.max(0, coverageRect.left).toFixed(2)),
      top: Number(Math.max(0, coverageRect.top).toFixed(2)),
      right: Number(Math.max(0, vw - coverageRect.right).toFixed(2)),
      bottom: Number(Math.max(0, vh - coverageRect.bottom).toFixed(2)),
    };
    const coversFullCanvas =
      bgLogicalLeft <= 0.5 && bgLogicalTop <= 0.5 &&
      bgLogicalRight >= viewW - 0.5 && bgLogicalBottom >= viewH - 0.5;
    const coversFullViewport =
      blackBarPx.left <= 0.5 && blackBarPx.top <= 0.5 &&
      blackBarPx.right <= 0.5 && blackBarPx.bottom <= 0.5;

    return {
      viewportWidth: vw,
      viewportHeight: vh,
      viewportAspect: Number((vw / vh).toFixed(4)),
      logicalWidth: viewW,
      logicalHeight: viewH,
      physicalWidth: canvas ? canvas.width : Math.round(viewW * renderDpr),
      physicalHeight: canvas ? canvas.height : Math.round(viewH * renderDpr),
      dpr: renderDpr,
      renderDpr,
      qualityMode,
      effectiveDprCap: Number(getEffectiveDprCap().toFixed(3)),
      particleScale: getQualityParticleScale(),
      emaFrameMs: Number(emaFrameMs.toFixed(2)),
      uiScale,
      renderScaleX: Number(renderScaleX.toFixed(3)),
      renderScaleY: Number(renderScaleY.toFixed(3)),
      fps: liveFps,
      mapWidth: curMapW,
      mapHeight: curMapH,
      userZoom: Number(camera.userZoom.toFixed(4)),
      targetUserZoom: Number(camera.targetUserZoom.toFixed(4)),
      effectiveMinZoom: Number(camera.effectiveMinZoom.toFixed(4)),
      effectiveZoom: Number(camera.effectiveZoom.toFixed(4)),
      cx: Number(camera.cx.toFixed(4)),
      cy: Number(camera.cy.toFixed(4)),
      halfVisX: Number(camera.halfVisX.toFixed(4)),
      halfVisY: Number(camera.halfVisY.toFixed(4)),
      canvasRect,
      coverageRect,
      bgCoverageRect: coverageRect,
      renderRect: coverageRect,
      left: coverageRect.left,
      top: coverageRect.top,
      right: coverageRect.right,
      bottom: coverageRect.bottom,
      width: coverageRect.width,
      height: coverageRect.height,
      blackBarPx,
      coversFullCanvas,
      coversFullViewport,
      zeroBlackBars: Boolean(coversFullCanvas && coversFullViewport),
    };
  }

  let lastLighthouseZoomLockToastAt = 0;
  function setCameraZoom(nextZoom, opts = {}) {
    const curMap = getState()?.currentMap || 'studio';
    if (curMap === 'lighthouse') {
      camera.lastMapId = 'lighthouse';
      camera.userZoom = 1.85;
      camera.targetUserZoom = 1.85;
      camera.userZoomTouched = false;
      updateCamera(0.016, 'lighthouse', Boolean(opts && opts.instant));
      if (!opts?.silent && Date.now() - lastLighthouseZoomLockToastAt > 2600) {
        lastLighthouseZoomLockToastAt = Date.now();
        spawnFloatText(player.x, Math.max(0.12, player.y - 0.12), '🌫️ 迷雾灯塔沉浸视角锁定 1.85x · 向右走过木桥驱散浓雾', '#bae6fd');
      }
      return 1.85;
    }
    const fallbackZoom = getDefaultUserZoomForMap(curMap);
    const minUserZ = getMinUserZoomForMap(curMap);
    camera.lastMapId = curMap;
    camera.userZoomTouched = true;
    camera.targetUserZoom = Math.max(minUserZ, Math.min(CAMERA_MAX_ZOOM, Number(nextZoom) || fallbackZoom));
    if (opts && opts.instant) {
      camera.userZoom = camera.targetUserZoom;
      updateCamera(0.016, curMap, true);
    } else {
      updateCamera(0.016, curMap, false);
    }
    return camera.targetUserZoom;
  }

  // Smooth Mac Trackpad Two-Finger Scroll & Mouse Wheel Panning (NEVER zooms!)
  function panCameraByWheel(deltaX, deltaY) {
    const curMap = getState()?.currentMap || 'studio';
    if (curMap === 'lighthouse') return { cx: camera.cx, cy: camera.cy };
    const curMapW = getMapWorldWidth(curMap);
    const curMapH = getMapWorldHeight(curMap);
    const zoom = Math.max(0.5, Number(camera.effectiveZoom) || 1.0);
    const halfVisX = Math.min(0.5, viewW / (2 * curMapW * zoom));
    const halfVisY = Math.min(0.5, viewH / (2 * curMapH * zoom));
    const rawTargetCy = isGallerySubMap(curMap) ? Math.max(0.42, player.y - 0.17) : player.y;

    const dnx = ((Number(deltaX) || 0) / (curMapW * zoom)) * 1.15;
    const dny = ((Number(deltaY) || 0) / (curMapH * zoom)) * 1.15;

    const minPanX = halfVisX - player.x;
    const maxPanX = (1 - halfVisX) - player.x;
    const minPanY = halfVisY - rawTargetCy;
    const maxPanY = (1 - halfVisY) - rawTargetCy;

    camera.targetPanOffsetX = Math.max(minPanX, Math.min(maxPanX, (Number(camera.targetPanOffsetX) || 0) + dnx));
    camera.targetPanOffsetY = Math.max(minPanY, Math.min(maxPanY, (Number(camera.targetPanOffsetY) || 0) + dny));
    updateCamera(0.016, curMap, false);
    return {
      cx: camera.cx,
      cy: camera.cy,
      panOffsetX: camera.targetPanOffsetX,
      panOffsetY: camera.targetPanOffsetY,
    };
  }

  function pausePetLeadWalking() {
    pet.waypoints = [];
    pet.leadTargetKey = null;
    if (pet.mode === 'leading') {
      pet.mode = 'welcome_wait';
    }
    pet.barkTimer = 0;
    pet.barkBubble = '';
    return true;
  }

  let imeComposingNow = false;
  if (typeof global !== 'undefined' && typeof global.addEventListener === 'function') {
    global.addEventListener('compositionstart', () => { imeComposingNow = true; }, true);
    global.addEventListener('compositionend', () => { imeComposingNow = false; }, true);
  }

  function isEditableElement(el) {
    if (!el || typeof el !== 'object') return false;
    const tag = String(el.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (el.isContentEditable) return true;
    if (typeof el.closest === 'function' && el.closest('input, textarea, select, [contenteditable="true"]')) {
      return true;
    }
    return false;
  }

  function isGoldenGuideActionPermitted(actionCtx) {
    const gg = global.OasisGoldenGuide;
    if (!gg || typeof gg.isActive !== 'function' || !gg.isActive()) return true;
    if (typeof gg.isActionAllowed === 'function') {
      try {
        return gg.isActionAllowed(actionCtx) !== false;
      } catch (_) {
        return true;
      }
    }
    return true;
  }

  function resolveGoldenGuideCanvasTarget(mapId, ds, st) {
    const gg = global.OasisGoldenGuide;
    if (!gg || typeof gg.isActive !== 'function' || !gg.isActive()) return null;
    let raw = null;
    try {
      if (typeof gg.getCurrentTarget === 'function') raw = gg.getCurrentTarget();
      else if (typeof gg.getTarget === 'function') raw = gg.getTarget();
    } catch (_) {}
    const stepId = String((raw && (raw.stepId || raw.id || raw.step)) || (typeof gg.getCurrentStepId === 'function' ? gg.getCurrentStepId() : '') || '').toLowerCase();
    const targetMap = String((raw && (raw.mapId || raw.map)) || '').trim();
    if (targetMap && targetMap !== mapId) return null;

    if (raw && Number.isFinite(Number(raw.x)) && Number.isFinite(Number(raw.y))) {
      const normR = Number.isFinite(Number(raw.r))
        ? Number(raw.r)
        : (Number.isFinite(Number(raw.radius)) ? Number(raw.radius) : 0.085);
      return {
        x: Number(raw.x),
        y: Number(raw.y),
        r: normR,
        radius: normR,
        label: String(raw.label || raw.labelZh || raw.title || '').trim(),
        stepId,
      };
    }
    if (mapId === 'studio') {
      if (stepId.includes('mood') || stepId.includes('desk') || stepId === '1' || stepId === 'step_1') {
        const myDesk = getMyAssignedDesk(ds, st);
        const seat = myDesk ? getDeskVisualSeat(myDesk) : { x: 0.42, y: 0.44 };
        return { x: seat.x, y: seat.y, r: 0.085, radius: 0.085, label: '✨ 点击工位或顶部【今日心情】设置状态', stepId };
      }
      if (stepId.includes('gacha') || stepId.includes('portal') || stepId === '2' || stepId === 'step_2') {
        return { x: 0.935, y: 0.500, r: 0.088, radius: 0.088, label: '✨ 顺金光前往右侧【🎰 星光抽卡大厅】', stepId };
      }
    }
    if (mapId === 'gacha_hall') {
      return { x: 0.500, y: 0.500, r: 0.115, radius: 0.115, label: '🎰 点击中央星盘抽卡池体验星光抽卡', stepId };
    }
    return null;
  }

  function isCourtyardMomentsOpen() {
    return Boolean(
      (global.OasisCourtyardMoments && typeof global.OasisCourtyardMoments.isOpen === 'function' && global.OasisCourtyardMoments.isOpen()) ||
      (global.OasisCourtyardCameos && typeof global.OasisCourtyardCameos.isOpen === 'function' && global.OasisCourtyardCameos.isOpen()) ||
      (global.OasisBgmEngine && typeof global.OasisBgmEngine.isJukeboxModalOpen === 'function' && global.OasisBgmEngine.isJukeboxModalOpen()) ||
      (global.OasisBgmEngine && typeof global.OasisBgmEngine.isJukeboxOpen === 'function' && global.OasisBgmEngine.isJukeboxOpen()) ||
      (global.OasisModules?.GachaCinema && typeof global.OasisModules.GachaCinema.isOpen === 'function' && global.OasisModules.GachaCinema.isOpen()) ||
      (typeof document !== 'undefined' && (
        document.getElementById('oasis-vinyl-jukebox-modal') ||
        document.getElementById('oasis-legendary-pet-forge-modal') ||
        document.getElementById('oasis-pet-duel-modal')
      ))
    );
  }

  function isTypingInInput(ev) {
    if (ev && (ev.isComposing || ev.keyCode === 229 || isEditableElement(ev.target))) {
      return true;
    }
    if (imeComposingNow) {
      return true;
    }
    if (isCourtyardMomentsOpen()) {
      return true;
    }
    if (global.OasisDialogue && typeof global.OasisDialogue.isInputFocused === 'function' && global.OasisDialogue.isInputFocused()) {
      return true;
    }
    if (typeof document === 'undefined') return false;
    return isEditableElement(document.activeElement);
  }

  function syncPlayerFromState(snapCamera = false) {
    const st = getState();
    if (!st) return;
    player.x = Number.isFinite(st.playerPos?.x) ? st.playerPos.x : 0.392;
    player.y = Number.isFinite(st.playerPos?.y) ? st.playerPos.y : 0.422;
    player.facing = st.playerPos?.facing || 1;
    player.waypoints = [];
    pendingInteractEntity = null;
    if (snapCamera) {
      updateCamera(0.016, st.currentMap || 'studio', true);
    }
  }

  function writePlayerToState() {
    const st = getState();
    if (!st || !st.playerPos) return;
    st.playerPos.x = Number(player.x.toFixed(4));
    st.playerPos.y = Number(player.y.toFixed(4));
    st.playerPos.facing = player.facing;
  }

  const OBJ_GARBAGE_RE = new RegExp('\\[object\\s+' + 'Object\\]', 'g');

  function safeUnwrapLabel(val, fallback = '') {
    if (val == null) return fallback;
    if (typeof val === 'string') return val.replace(OBJ_GARBAGE_RE, '').trim() || fallback;
    if (typeof val === 'number') return Number.isFinite(val) ? String(val) : fallback;
    if (typeof val === 'object') {
      const cand = val.text ?? val.message ?? val.name ?? val.title ?? val.label ?? val.alias ?? val.code ?? '';
      return cand !== '' && cand !== val ? safeUnwrapLabel(cand, fallback) : fallback;
    }
    return fallback;
  }

  function playSceneSfx(kind) {
    const ds = getDS();
    if (ds && typeof ds.isAudioMuted === 'function' && ds.isAudioMuted()) return;
    if (getState()?.audioMuted) return;
    if (global.DioramaBiz && typeof global.DioramaBiz.playSfx === 'function') {
      try { global.DioramaBiz.playSfx(kind); } catch (_) {}
    }
  }

  function spawnFloatText(nx, ny, text, color = '#fde047') {
    const cleanText = safeUnwrapLabel(text, '');
    if (!cleanText) return;
    const nowMs = Date.now();
    const isCoopBasketMsg = cleanText.startsWith('🌈') && /果篮|下午茶|45✨/.test(cleanText);

    // v6.0 650ms Anti-Stack Dedup Guard: prevents multi-emitter duplicate float texts (e.g. `🌈 六大部门互助果篮凑满！`)
    for (const prev of floatingTexts) {
      if (nowMs - (prev.spawnedAt || 0) < 650) {
        if (prev.text === cleanText) return;
        if (isCoopBasketMsg && prev.isCoopBasketMsg) return;
      }
    }

    const scr = worldNormToScreenPx(
      Number.isFinite(nx) ? nx : player.x,
      Number.isFinite(ny) ? ny : player.y - 0.08
    );
    let baseX = Math.max(90, Math.min(viewW - 90, scr.x));
    let baseY = Math.max(92, Math.min(viewH - 40, scr.y));
    if (activeBubbleHitbox) {
      const hbX1 = activeBubbleHitbox.x1 * viewW - 70;
      const hbX2 = activeBubbleHitbox.x2 * viewW + 70;
      const hbY1 = activeBubbleHitbox.y1 * viewH;
      const hbY2 = activeBubbleHitbox.y2 * viewH + 14;
      if (baseX >= hbX1 && baseX <= hbX2 && baseY >= hbY1 - 12 && baseY <= hbY2) {
        baseY = (hbY1 - 20 >= 92) ? (hbY1 - 20) : Math.min(viewH - 42, hbY2 + 18);
      }
    }
    const stNow = getState();
    const mapPortals = (stNow && getDS()?.MAPS?.[stNow.currentMap]?.portals) || [];
    for (const pt of mapPortals) {
      const bPos = getPortalBadgePos(pt);
      const pScr = worldNormToScreenPx(bPos.x, bPos.y);
      if (Math.abs(baseX - pScr.x) < 245 && Math.abs(baseY - pScr.y) < 72) {
        baseX = Math.max(150, Math.min(viewW - 150, baseX <= pScr.x ? pScr.x - 250 : pScr.x + 250));
      }
    }
    for (const prev of floatingTexts) {
      if (Math.abs(prev.x - baseX) < 210 && Math.abs(prev.y - baseY) < 24) {
        baseY = (prev.y - 24 >= 92) ? (prev.y - 24) : Math.min(viewH - 42, prev.y + 24);
      }
    }
    floatingTexts.push({
      x: baseX,
      y: baseY,
      text: cleanText,
      color,
      life: 1.65,
      maxLife: 1.65,
      spawnedAt: nowMs,
      isCoopBasketMsg,
    });
    if (floatingTexts.length > 8) {
      floatingTexts.splice(0, floatingTexts.length - 8);
    }
  }

  function getDailyBoxStatus() {
    const ds = getDS();
    if (ds && typeof ds.getDailyStatus === 'function') {
      try { return ds.getDailyStatus(); } catch (_) {}
    }
    const st = getState();
    return {
      blindboxOpened: Boolean(st?.daily?.blindboxOpened),
      doneCount: 0,
      totalCount: 3,
    };
  }

  function getPlayerSelfNickname(ds, st) {
    const s = st || getState();
    const raw = String(
      s?.anonId ||
      s?.nickname ||
      s?.displayName ||
      s?.employee?.name ||
      ''
    ).trim();
    if (raw) {
      const chars = Array.from(raw);
      return chars.length > 10 ? chars.slice(0, 10).join('') : raw;
    }
    return '绿洲旅人';
  }

  // Strictly clean role badge: ONLY `🧭 BizDriver` / `🏗️ Architect` / `🚀 ProdBuilder`!
  function getPlayerPizzaRoleBadge(ds, st) {
    const d = ds || getDS();
    const s = st || getState();
    if (d && typeof d.getPizzaRoleInfo === 'function') {
      try {
        const info = d.getPizzaRoleInfo();
        if (info) {
          const raw = info.id || info.roleId || info.shortZh || info.nameZh || info.legacyRole || s?.pizzaRole || '';
          return resolveCleanPizzaRoleMeta(raw).badge;
        }
      } catch (_) {}
    }
    return resolveCleanPizzaRoleMeta(s?.pizzaRole || s?.playerRole || s?.role || '').badge;
  }

  function resolveCustomPetState(ds, st) {
    const d = ds || getDS();
    const s = st || getState();
    let petObj = null;
    if (d && typeof d.getCustomAiPet === 'function') {
      try { petObj = d.getCustomAiPet(); } catch (_) {}
    }
    if (!petObj && s && s.customAiPet) {
      petObj = s.customAiPet;
    }
    if (!petObj || typeof petObj !== 'object') return null;
    if (petObj.forged === false || petObj.active === false || petObj.created === false) return null;
    if (!petObj.name && !petObj.spriteKey && !petObj.emoji) return null;
    return petObj;
  }

  function resolveCustomPetSpriteKey(customPet) {
    const raw = String(customPet?.spriteKey || customPet?.sprite || 'char_otter').trim();
    if (raw && !raw.startsWith('portrait_') && sprites[raw]) return raw;
    const low = raw.toLowerCase();
    if (low.includes('cat')) return 'char_cat';
    if (low.includes('shiba')) return 'char_shiba';
    if (low.includes('redpanda') || low.includes('panda')) return 'char_redpanda';
    if (low.includes('capy')) return 'char_capybara';
    if (low.includes('stylist') || low.includes('bunny') || low.includes('rabbit')) return 'char_stylist';
    if (low.includes('corgi') || low.includes('dog')) return 'pet_corgi_hop';
    if (low.includes('goose')) return 'prop_goose';
    return 'char_otter';
  }

  let lastSpeciesRandomVfxAt = 0;

  function openSelfWardrobe(opts = {}) {
    const payload = { id: 'self_avatar', kind: 'self_avatar', ...opts };
    if (global.OasisDialogue?.openSelfAvatarWardrobe) {
      global.OasisDialogue.openSelfAvatarWardrobe(payload);
      return true;
    }
    if (global.OasisDialogue?.openWardrobeDialogue) {
      global.OasisDialogue.openWardrobeDialogue(payload);
      return true;
    }
    if (global.OasisDialogue?.openForEntity) {
      global.OasisDialogue.openForEntity(payload);
      return true;
    }
    return false;
  }

  function triggerRandomizeSelfSpecies() {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return null;
    const prevSpecies = getPlayerAvatarSpecies(ds, st);
    let nextSpeciesId = '';

    if (typeof ds.randomizeAvatarSpecies === 'function') {
      try {
        const res = ds.randomizeAvatarSpecies();
        if (typeof res === 'string') nextSpeciesId = res;
        else if (res && typeof res === 'object') nextSpeciesId = String(res.id || res.species || res.avatarSpecies || '');
      } catch (_) {}
    }

    if (!nextSpeciesId || !AVATAR_SPECIES_META_BY_ID[nextSpeciesId]) {
      const pool = AVATAR_SPECIES_META_LIST.filter(item => item.id !== prevSpecies);
      const picked = pool[Math.floor(Math.random() * pool.length)] || AVATAR_SPECIES_META_LIST[0];
      nextSpeciesId = picked.id;
      if (typeof ds.setAvatarSpecies === 'function') {
        try { ds.setAvatarSpecies(nextSpeciesId); } catch (_) {}
      }
      st.avatarSpecies = nextSpeciesId;
      if (typeof ds.emit === 'function') {
        try { ds.emit('avatar:speciesChanged', { species: nextSpeciesId, prevSpecies }); } catch (_) {}
      }
    } else if (st.avatarSpecies !== nextSpeciesId) {
      st.avatarSpecies = nextSpeciesId;
    }

    const meta = getAvatarSpeciesMeta(st.avatarSpecies || nextSpeciesId);
    const now = Date.now();
    if (now - lastSpeciesRandomVfxAt >= 260) {
      lastSpeciesRandomVfxAt = now;
      spawnGachaConfettiBurst(player.x, player.y - 0.03);
      playSceneSfx('tea');
      const isEn = ds.getLang && ds.getLang() === 'en';
      spawnFloatText(
        player.x,
        Math.max(0.08, player.y - 0.145),
        isEn
          ? `🎲 Switched Pet Avatar: ${meta.icon} ${meta.nameEn}! (Click yourself anytime to switch)`
          : `🎲 已切换萌宠形象【${meta.icon} ${meta.nameZh}】！（点自己随时换形象）`,
        '#fde047'
      );
    }
    return meta;
  }

  function getActiveWorkshopDeptId() {
    return 'home';
  }

  function getWorkshopDeptMeta() {
    return { isHome: true, id: 'home' };
  }

  // v15.0 6-Department Garden Passport Auto-Stamping (`DioramaState.recordGardenDeptVisit`)!
  let lastPassportStampToastAt = 0;
  function stampNeighborPassportVisit(rawDeptId) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return null;
    if (rawDeptId === 'home') return null;
    const activeMeta = getActiveNeighborDeptMeta(ds, st);
    const deptId = (typeof rawDeptId === 'string' && rawDeptId.trim()) ? rawDeptId.trim() : activeMeta.id;
    if (typeof ds.recordGardenDeptVisit === 'function') {
      try {
        const res = ds.recordGardenDeptVisit(deptId);
        const isNew = Boolean(res && (res.newlyStamped || res.firstVisit || res.isNew || res.added));
        if (isNew && st.currentMap === 'neighbor') {
          const now = Date.now();
          if (now - lastPassportStampToastAt >= 550) {
            lastPassportStampToastAt = now;
            const metaList = getDynamicNeighborDeptsMeta(ds);
            const cnt = Number(res.visitedCount ?? res.stampedCount ?? res.count ?? 0);
            const cntTag = cnt > 0 ? ` (${cnt}/${metaList.length})` : '';
            const found = metaList.find(d => d.id === deptId) || activeMeta;
            spawnPolaroidSparkleBurst(player.x, player.y - 0.03);
            spawnFloatText(0.50, 0.25, `🛂 串门护照已盖章【${found.deptName}】${cntTag}！`, '#6ee7b7');
          }
        }
        return res;
      } catch (_) {}
    }
    return null;
  }

  function resolveDeptFarm11Target(deptIdOrIndex) {
    if (typeof deptIdOrIndex === 'number' && Number.isFinite(deptIdOrIndex)) {
      const clampedIdx = ((Math.trunc(deptIdOrIndex) % DEPT_FARMS_11.length) + DEPT_FARMS_11.length) % DEPT_FARMS_11.length;
      return DEPT_FARMS_11[clampedIdx] || DEPT_FARMS_11[0];
    }
    const raw = String(deptIdOrIndex ?? '').trim();
    if (!raw || raw === 'home' || raw === 'workshop') {
      return getMyHomeFarmDef();
    }
    if (/^\d+$/.test(raw)) {
      const nIdx = Number(raw);
      if (nIdx >= 0 && nIdx < DEPT_FARMS_11.length) return DEPT_FARMS_11[nIdx];
    }
    const mapped = LEGACY_NEIGHBOR_ID_MAP[raw] || raw;
    const hit = DEPT_FARMS_11.find(f => f.deptId === mapped || f.bgKey === mapped);
    return hit || getMyHomeFarmDef();
  }

  let switchingNeighborGuard = false;
  function switchWorkshopDepartment(targetOrDelta, opts = {}) {
    const myHome = getMyHomeFarmDef();
    if (targetOrDelta === 'home' || targetOrDelta === myHome.deptId) {
      const st = getState();
      if (st) st.activeWorkshopDeptId = 'home';
      if (st && st.currentMap === 'neighbor') {
        switchScene('workshop', { x: opts.spawnX ?? 0.612, y: opts.spawnY ?? 0.312 }, { viaPortal: true, force: true });
      }
      return { id: 'home', deptId: myHome.deptId, isHome: true };
    }
    return switchNeighborDepartment(targetOrDelta, opts);
  }

  function switchNeighborDepartment(targetOrDelta, opts = {}) {
    if (switchingNeighborGuard) return null;
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return null;
    const myHome = getMyHomeFarmDef(ds, st);

    if (targetOrDelta === 'home' || targetOrDelta === myHome.deptId) {
      st.activeWorkshopDeptId = 'home';
      if (st.currentMap === 'neighbor') {
        switchScene('workshop', { x: opts.spawnX ?? 0.612, y: opts.spawnY ?? 0.312 }, { viaPortal: true, force: true });
      }
      return myHome;
    }

    const cur = getActiveNeighborDeptMeta(ds, st);
    let nextFarm = DEPT_FARMS_11[(cur.activeNeighborIdx ?? 0) + 1] || DEPT_FARMS_11[1];
    if (typeof targetOrDelta === 'number') {
      const siblingCount = 10; // Farms 1..10 (`activeNeighborIdx` 0..9)
      const nextNbIdx = (((cur.activeNeighborIdx ?? 0) + targetOrDelta) % siblingCount + siblingCount) % siblingCount;
      nextFarm = DEPT_FARMS_11[nextNbIdx + 1] || DEPT_FARMS_11[1];
    } else if (typeof targetOrDelta === 'string') {
      const mapped = LEGACY_NEIGHBOR_ID_MAP[targetOrDelta] || targetOrDelta;
      const foundFarm = DEPT_FARMS_11.find(f => f.idx >= 1 && f.deptId === mapped);
      if (foundFarm) nextFarm = foundFarm;
    }
    const nextMeta = NEIGHBOR_DEPTS_META.find(d => d.id === nextFarm.deptId) || cur;

    const applySwitch = () => {
      switchingNeighborGuard = true;
      try {
        st.activeWorkshopDeptId = 'home';
        st.activeNeighborIdx = nextFarm.idx - 1;
        st.activeNeighborDeptId = nextFarm.deptId;
        invalidateEntitiesCache();
        if (typeof ds.switchNeighborDept === 'function') {
          try { ds.switchNeighborDept(nextFarm.deptId); } catch (_) {}
        } else if (typeof ds.emit === 'function') {
          ds.emit('neighbor:deptChanged', { deptId: nextFarm.deptId, activeNeighborIdx: st.activeNeighborIdx, dept: nextMeta });
        }
        if (global.DioramaEconomy && typeof global.DioramaEconomy.switchNeighborDept === 'function') {
          try { global.DioramaEconomy.switchNeighborDept(nextFarm.deptId, { silent: true }); } catch (_) {}
        }
        st.activeNeighborIdx = nextFarm.idx - 1;
        st.activeNeighborDeptId = nextFarm.deptId;
        if (opts.withIris || st.currentMap === 'neighbor') {
          st.currentMap = 'neighbor';
        }
        if (st.currentMap === 'neighbor' || opts.stamp === true) {
          stampNeighborPassportVisit(nextFarm.deptId);
        }
      } finally {
        switchingNeighborGuard = false;
      }
      if (opts.spawnX != null && opts.spawnY != null) {
        player.x = opts.spawnX;
        player.y = opts.spawnY;
        if (opts.facing) player.facing = opts.facing;
        player.waypoints = [];
        writePlayerToState();
        updateCamera(0.016, 'neighbor', true);
      }
      goose.honkCooldown = 1.2;
      if (st.currentMap === 'neighbor') {
        for (let i = floatingTexts.length - 1; i >= 0; i--) {
          const ft = String(floatingTexts[i].text || '');
          if (ft.startsWith('🚩 已抵达【') || ft.startsWith('✨ 已抵达【')) {
            floatingTexts.splice(i, 1);
          }
        }
        spawnFloatText(0.50, 0.20, `✨ 已抵达【${nextFarm.flag}${nextFarm.deptName}·${nextFarm.gardenName}】`, '#fde047');
      }
    };

    if (opts.withIris && !transition.active) {
      if (st.currentMap === 'neighbor' || opts.stamp === true) {
        stampNeighborPassportVisit(nextFarm.deptId);
      }
      lastDeptBridgeStamp = performance.now();
      portalCooldownUntil = performance.now() + 1800;
      transition.active = true;
      transition.elapsed = 0;
      transition.duration = Number(opts.durationSec) > 0.15 ? Number(opts.durationSec) : 0.40;
      transition.switched = false;
      transition.title = `${nextFarm.flag} ${nextFarm.deptName} · ${nextFarm.gardenName}`;
      transition.subtitle = `部门负责人：${nextFarm.lead} · 16块宽敞木框菜田 (${nextFarm.idx + 1}/11)`;
      transition.onMidpoint = applySwitch;
      transition.delegatedToVfx = false;
      playSceneSfx('bridge');
    } else {
      applySwitch();
    }
    return nextMeta;
  }

  // Seamless East/West Stone Road Walking Across ALL 11 Department Farms (`idx 0..10`)!
  function stepWalkBetweenDeptFarms(delta, opts = {}) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st || transition.active) return null;

    const homeFarm = getMyHomeFarmDef(ds, st);
    const curFarmIdx = st.currentMap === 'workshop' ? homeFarm.idx : (resolveNeighborFarmIdxFromState(ds, st) + 1);
    const stepDir = delta < 0 ? -1 : 1;
    const nextFarmIdx = (curFarmIdx + stepDir + DEPT_FARMS_11.length) % DEPT_FARMS_11.length;
    const targetFarm = DEPT_FARMS_11[nextFarmIdx] || homeFarm;
    const spawnX = opts.spawnX != null ? Number(opts.spawnX) : (stepDir < 0 ? 0.85 : 0.15);
    const spawnY = opts.spawnY != null ? Number(opts.spawnY) : 0.54;
    const nextFacing = stepDir < 0 ? -1 : 1;

    lastDeptBridgeStamp = performance.now();
    portalCooldownUntil = performance.now() + 1800;
    player.waypoints = [];
    pendingInteractEntity = null;

    const performWalkFarmMidpoint = () => {
      if (targetFarm.deptId === homeFarm.deptId) {
        st.activeWorkshopDeptId = 'home';
        ds.switchMap('workshop', { spawn: { x: spawnX, y: spawnY }, viaPortal: true, force: true });
        st.currentMap = 'workshop';
        st.playerPos.x = spawnX;
        st.playerPos.y = spawnY;
        st.playerPos.facing = nextFacing;
        invalidateEntitiesCache();
        mapEnteredAtMs = performance.now();
        syncPlayerFromState(true);
        player.facing = nextFacing;
        spawnFloatText(0.50, 0.20, `${targetFarm.flag} 已步行回到本部门【${targetFarm.deptName}·${targetFarm.gardenName}】`, '#fde047');
      } else {
        const nbIdx = Math.max(0, targetFarm.idx === 0 ? 0 : targetFarm.idx - 1);
        st.activeWorkshopDeptId = 'home';
        st.activeNeighborIdx = nbIdx;
        st.activeNeighborDeptId = targetFarm.deptId;
        if (st.currentMap !== 'neighbor') {
          ds.switchMap('neighbor', { spawn: { x: spawnX, y: spawnY }, viaPortal: true, force: true });
          st.currentMap = 'neighbor';
        }
        if (typeof ds.switchNeighborDept === 'function') {
          try { ds.switchNeighborDept(targetFarm.deptId); } catch (_) {}
        }
        if (global.DioramaEconomy && typeof global.DioramaEconomy.switchNeighborDept === 'function') {
          try { global.DioramaEconomy.switchNeighborDept(targetFarm.deptId, { silent: true }); } catch (_) {}
        }
        st.currentMap = 'neighbor';
        st.activeNeighborIdx = nbIdx;
        st.activeNeighborDeptId = targetFarm.deptId;
        st.playerPos.x = spawnX;
        st.playerPos.y = spawnY;
        st.playerPos.facing = nextFacing;
        goose.x = GOOSE_PATROL_LOOP[0].x;
        goose.y = GOOSE_PATROL_LOOP[0].y;
        goose.wpIdx = 1;
        goose.honkCooldown = 1.2;
        stampNeighborPassportVisit(targetFarm.deptId);
        invalidateEntitiesCache();
        mapEnteredAtMs = performance.now();
        syncPlayerFromState(true);
        player.facing = nextFacing;
        spawnFloatText(0.50, 0.20, `🚶 顺石路串门抵达【${targetFarm.flag}${targetFarm.deptName}·${targetFarm.gardenName}】(${targetFarm.idx + 1}/11)`, '#fde047');
      }
    };

    transition.active = true;
    transition.elapsed = 0;
    transition.duration = 0.38;
    transition.switched = false;
    transition.title = `${targetFarm.flag} ${targetFarm.deptName} · ${targetFarm.gardenName}`;
    transition.subtitle = `石路步行串门 (${targetFarm.idx + 1}/11) · 负责人：${targetFarm.lead}`;
    transition.onMidpoint = performWalkFarmMidpoint;
    transition.delegatedToVfx = false;
    playSceneSfx('bridge');
    return targetFarm;
  }

  // Genshin-Style Instant 0.3s Waypoint Teleport to ANY of the 11 Department Farms (`x: 0.62, y: 0.27`)!
  function teleportToDeptFarm(deptIdOrIndex, opts = {}) {
    patchV4WorldLayout();
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, reason: 'not_ready' };

    if (typeof document !== 'undefined') {
      const builtInModal = document.getElementById('oasis-genshin-map-modal');
      if (builtInModal) builtInModal.remove();
    }
    if (global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function' && global.OasisDialogue.isOpen()) {
      global.OasisDialogue.close('waypoint_teleport');
    }
    if (grandTour.active) {
      stopGrandWorldTour('waypoint_teleport');
    }

    const homeFarm = getMyHomeFarmDef(ds, st);
    const targetFarm = resolveDeptFarm11Target(deptIdOrIndex);
    const isHomeTarget = (deptIdOrIndex === 'home' || deptIdOrIndex === 'workshop' || targetFarm.deptId === homeFarm.deptId);
    const destMap = isHomeTarget ? 'workshop' : 'neighbor';
    const spawnPt = (opts.spawn && Number.isFinite(opts.spawn.x) && Number.isFinite(opts.spawn.y))
      ? { x: Number(opts.spawn.x), y: Number(opts.spawn.y) }
      : { x: 0.612, y: 0.312 };

    lastDeptBridgeStamp = performance.now();
    portalCooldownUntil = performance.now() + 1800;
    player.waypoints = [];
    pendingInteractEntity = null;

    const performTeleportMidpoint = () => {
      if (st.seatedAtDesk) st.seatedAtDesk = false;
      st.activeWorkshopDeptId = 'home';

      if (destMap === 'workshop') {
        ds.switchMap('workshop', { spawn: spawnPt, viaPortal: false, force: true });
        st.currentMap = 'workshop';
      } else {
        const nbIdx = Math.max(0, targetFarm.idx === 0 ? 0 : targetFarm.idx - 1);
        st.activeNeighborIdx = nbIdx;
        st.activeNeighborDeptId = targetFarm.deptId;
        ds.switchMap('neighbor', { spawn: spawnPt, viaPortal: false, force: true });
        if (typeof ds.switchNeighborDept === 'function') {
          try { ds.switchNeighborDept(targetFarm.deptId); } catch (_) {}
        }
        if (global.DioramaEconomy && typeof global.DioramaEconomy.switchNeighborDept === 'function') {
          try { global.DioramaEconomy.switchNeighborDept(targetFarm.deptId, { silent: true }); } catch (_) {}
        }
        st.currentMap = 'neighbor';
        st.activeNeighborIdx = nbIdx;
        st.activeNeighborDeptId = targetFarm.deptId;
        goose.x = GOOSE_PATROL_LOOP[0].x;
        goose.y = GOOSE_PATROL_LOOP[0].y;
        goose.wpIdx = 1;
        goose.honkCooldown = 1.2;
        stampNeighborPassportVisit(targetFarm.deptId);
      }

      const clamped = clampToMapWalkable(destMap, spawnPt.x, spawnPt.y, Boolean(st.astral));
      st.playerPos.x = clamped.x;
      st.playerPos.y = clamped.y;
      st.playerPos.facing = -1;
      invalidateEntitiesCache();
      mapEnteredAtMs = performance.now();
      syncPlayerFromState(true);
      player.facing = -1;

      spawnWaypointArrivalBurst(0.66, 0.27);
      spawnWaypointArrivalBurst(clamped.x, clamped.y);
      for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const ft = String(floatingTexts[i].text || '');
        if (ft.includes('抵达【')) floatingTexts.splice(i, 1);
      }
      spawnFloatText(
        0.50,
        0.19,
        `💠 锚点直传抵达【${targetFarm.flag}${targetFarm.deptName} · ${targetFarm.gardenName}】！`,
        '#7dd3fc'
      );
      if (typeof ds.emit === 'function') {
        ds.emit('farm:teleported', {
          idx: targetFarm.idx,
          deptId: targetFarm.deptId,
          deptName: targetFarm.deptName,
          gardenName: targetFarm.gardenName,
          mapId: destMap,
          spawn: clamped,
        });
      }
    };

    lastTransitionStartMs = performance.now();
    mapEnteredAtMs = lastTransitionStartMs;
    transition.active = true;
    transition.elapsed = 0;
    transition.duration = 0.30;
    transition.switched = false;
    transition.title = `💠 ${targetFarm.flag} ${targetFarm.deptName} · ${targetFarm.gardenName}`;
    transition.subtitle = `传送锚点直达 (${targetFarm.idx + 1}/11) · 16块宽敞木框菜田`;
    transition.onMidpoint = performTeleportMidpoint;
    transition.delegatedToVfx = false;
    playSceneSfx('portal');

    return {
      ok: true,
      idx: targetFarm.idx,
      deptId: targetFarm.deptId,
      deptName: targetFarm.deptName,
      gardenName: targetFarm.gardenName,
      mapId: destMap,
      bg: targetFarm.bg,
      spawn: spawnPt,
    };
  }

  function openBuiltIn11FarmTeleportModal() {
    if (typeof document === 'undefined' || !document.body) return false;
    const existing = document.getElementById('oasis-genshin-map-modal');
    if (existing) {
      existing.remove();
      return true;
    }
    const ds = getDS();
    const st = getState();
    const curZone = getActiveSkillGardenZone(ds, st);
    const roleList = (ds && ds.SKILL_ROLE_ZONE_LIST) || Object.values(FALLBACK_SKILL_ROLE_ZONES);
    const mapList = (ds && ds.SKILL_GARDEN_MAP_LIST) || Object.values(FALLBACK_SKILL_GARDEN_MAPS);

    const wrap = document.createElement('div');
    wrap.id = 'oasis-genshin-map-modal';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:9650;background:rgba(30,27,24,0.68);display:flex;align-items:center;justify-content:center;padding:16px;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;';

    const roleSectionsHtml = roleList.map(r => {
      const tiles = mapList.map(m => {
        const isHere = (st?.currentMap === 'workshop' || st?.currentMap === 'neighbor') && curZone.roleZone === r.id && curZone.gardenMap === m.id;
        return [
          `<button type="button" data-tp-skill-role="${escHtmlScene(r.id)}" data-tp-skill-map="${escHtmlScene(m.id)}" style="text-align:left;padding:9px 11px;border-radius:12px;border:2px solid #1E1B18;background:${isHere ? '#FDE68A' : '#FFFBF0'};color:#1E1B18;cursor:pointer;display:flex;flex-direction:column;gap:3px;box-shadow:0 2.5px 0 #1E1B18;">`,
          `  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">`,
          `    <span style="font-size:12.5px;font-weight:900;color:#1E1B18;">${escHtmlScene(m.shortZh)}</span>`,
          `    <span style="font-size:10px;font-weight:900;padding:1px 6px;border-radius:999px;border:1.5px solid #1E1B18;background:${isHere ? '#86EFAC' : '#FEF3C7'};color:#1E1B18;">${isHere ? '📍 当前' : '直达 →'}</span>`,
          `  </div>`,
          `  <div style="font-size:11px;color:#57534E;font-weight:700;">${escHtmlScene(m.labelZh)}</div>`,
          `</button>`,
        ].join('');
      }).join('');
      return [
        `<div style="padding:10px 12px;border-radius:14px;border:2px solid #1E1B18;background:#FAF0DC;display:flex;flex-direction:column;gap:8px;">`,
        `  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">`,
        `    <span style="font-size:13.5px;font-weight:900;color:#1E1B18;">${escHtmlScene(r.icon)} ${escHtmlScene(r.labelZh)}</span>`,
        `    <span style="font-size:11px;font-weight:700;color:#57534E;">${escHtmlScene(r.descZh || '匿名共创 Skill 分区')}</span>`,
        `  </div>`,
        `  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">${tiles}</div>`,
        `</div>`,
      ].join('');
    }).join('');

    wrap.innerHTML = [
      '<div style="width:min(860px,96vw);max-height:90vh;overflow-y:auto;background:#FFF8EA;border:3px solid #1E1B18;border-radius:18px;padding:18px 20px;color:#1E1B18;box-shadow:0 12px 0 #1E1B18,0 24px 48px rgba(30,27,24,0.45);">',
      '  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;">',
      '    <div>',
      '      <div style="font-size:17px;font-weight:900;color:#1E1B18;">🌾 Skill 田园总图 · 7 大业务线 × 4 国主题田园</div>',
      '      <div style="font-size:12px;color:#57534E;font-weight:700;margin-top:2px;">7 大业务线（SynClub / Gravity / MediaGo / InApp / Facemoji / Simeji / Voiskey）× 中国/美国/新加坡/日本 4 座主题田园，一键直达！</div>',
      '    </div>',
      '    <button type="button" data-tp-close="1" style="background:#FFFBF0;border:2px solid #1E1B18;color:#1E1B18;border-radius:999px;width:32px;height:32px;cursor:pointer;font-weight:900;box-shadow:0 2px 0 #1E1B18;">✕</button>',
      '  </div>',
      `  <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:14px;">${roleSectionsHtml}</div>`,
      '  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding-top:10px;border-top:2px dashed rgba(30,27,24,0.22);">',
      '    <span style="font-size:11.5px;color:#57534E;font-weight:700;">🔒 全站匿名归档，不展示内部子部门名称</span>',
      '    <div style="display:flex;gap:8px;flex-wrap:wrap;">',
      '      <button type="button" data-tp-map="skill_plaza" style="padding:7px 12px;border-radius:10px;border:2px solid #1E1B18;background:#FDE68A;color:#1E1B18;font-size:12px;font-weight:900;cursor:pointer;box-shadow:0 2px 0 #1E1B18;">🌾 回 Skill 菜园广场</button>',
      '      <button type="button" data-tp-map="plaza" style="padding:7px 12px;border-radius:10px;border:2px solid #1E1B18;background:#FEF3C7;color:#1E1B18;font-size:12px;font-weight:900;cursor:pointer;box-shadow:0 2px 0 #1E1B18;">🏛️ 绿洲中央广场</button>',
      '      <button type="button" data-tp-map="studio" style="padding:7px 12px;border-radius:10px;border:2px solid #1E1B18;background:#BAE6FD;color:#1E1B18;font-size:12px;font-weight:900;cursor:pointer;box-shadow:0 2px 0 #1E1B18;">🏢 我的工区</button>',
      '      <button type="button" data-tp-map="sanctuary" style="padding:7px 12px;border-radius:10px;border:2px solid #1E1B18;background:#BBF7D0;color:#1E1B18;font-size:12px;font-weight:900;cursor:pointer;box-shadow:0 2px 0 #1E1B18;">🌳 世界树</button>',
      '      <button type="button" data-tp-map="palace" style="padding:7px 12px;border-radius:10px;border:2px solid #1E1B18;background:#FECDD3;color:#1E1B18;font-size:12px;font-weight:900;cursor:pointer;box-shadow:0 2px 0 #1E1B18;">👑 星光兑换</button>',
      '    </div>',
      '  </div>',
      '</div>',
    ].join('');

    wrap.addEventListener('click', ev => {
      if (ev.target === wrap || (ev.target.closest && ev.target.closest('[data-tp-close]'))) {
        wrap.remove();
        return;
      }
      const sgBtn = ev.target.closest && ev.target.closest('[data-tp-skill-role]');
      if (sgBtn) {
        const rId = sgBtn.getAttribute('data-tp-skill-role') || curZone.roleZone;
        const mId = sgBtn.getAttribute('data-tp-skill-map') || curZone.gardenMap;
        wrap.remove();
        enterSkillGarden(rId, mId, { viaPortal: false });
        return;
      }
      const mapBtn = ev.target.closest && ev.target.closest('[data-tp-map]');
      if (mapBtn) {
        const toMap = mapBtn.getAttribute('data-tp-map') || 'skill_plaza';
        wrap.remove();
        switchScene(toMap, null, { force: true });
      }
    });

    document.body.appendChild(wrap);
    return true;
  }

  function openTeleportWaypointGuideMap() {
    const curMap = getState()?.currentMap || 'studio';
    if (curMap === 'workshop' || curMap === 'neighbor' || curMap === 'skill_plaza') {
      return openBuiltIn11FarmTeleportModal();
    }
    const onboarding = global.OasisModules && global.OasisModules.CozyOnboarding;
    if (onboarding && typeof onboarding.openHandbookModal === 'function') {
      try {
        const res = onboarding.openHandbookModal('map');
        if (res !== false) return true;
      } catch (_) {}
    }
    return openBuiltIn11FarmTeleportModal();
  }

  // Physical Sit & Stand Helpers for Permanent Personal Fixed Desk (`#98`)
  function performStandFromMyDesk(opts = {}) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st || !st.seatedAtDesk) return false;

    const myDesk = getMyAssignedDesk(ds, st);
    const seat = getDeskVisualSeat(myDesk);
    const stepOut = opts.stepOut !== false;
    const nextX = Number.isFinite(opts.x) ? opts.x : seat.x;
    // Step cleanly into the open aisle (MVP 80-seat mega-hall: step toward central avenue; legacy: North/South aisle)
    const defaultStepY = isMvpMode()
      ? (seat.y < 0.500
          ? Math.min(0.510, Number((seat.y + 0.032).toFixed(3)))
          : Math.max(0.520, Number((seat.y - 0.032).toFixed(3))))
      : (BACK_CHAIR_SET.has(myDesk.idx)
          ? Math.max(0.262, Number((seat.y - 0.032).toFixed(3)))
          : Math.min(0.90, Number((seat.y + 0.042).toFixed(3))));
    const rawNextY = Number.isFinite(opts.y)
      ? opts.y
      : (stepOut ? defaultStepY : Math.max(seat.y, player.y));
    const nextY = (!isMvpMode() && myDesk && myDesk.zone === 'A' && seat.y >= 0.415)
      ? Math.max(0.422, rawNextY)
      : rawNextY;

    if (typeof ds.standFromMyDesk === 'function') {
      ds.standFromMyDesk({
        stepOut,
        x: nextX,
        y: nextY,
        announce: Boolean(opts.announce),
      });
    } else {
      st.seatedAtDesk = false;
      if (stepOut && st.currentMap === 'studio') {
        st.playerPos.x = nextX;
        st.playerPos.y = nextY;
      }
      if (typeof ds.emit === 'function') {
        ds.emit('desk:stood', { deskCode: st.deskCode, deskIndex: st.deskIndex, x: nextX, y: nextY });
      }
    }

    invalidateEntitiesCache();
    if (stepOut && st.currentMap === 'studio') {
      const clamped = clampToMapWalkable('studio', st.playerPos.x, st.playerPos.y, Boolean(st.astral), seat.x, seat.y);
      player.x = clamped.x;
      player.y = clamped.y;
      writePlayerToState();
    }
    return true;
  }

  function completeSitDownAtMyDesk(opts = {}) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return false;
    if (st.astral && opts.endAstral) {
      ds.endAstral({ returnToDecoy: false });
    }
    if (st.astral) return false;

    const myDesk = getMyAssignedDesk(ds, st);
    const seat = getDeskVisualSeat(myDesk);
    player.x = seat.x;
    player.y = seat.y;
    player.waypoints = [];
    player.walkPhase = 0;
    player.onArrive = null;
    pendingInteractEntity = null;
    writePlayerToState();

    if (typeof ds.sitAtMyDesk === 'function') {
      ds.sitAtMyDesk({ silent: Boolean(opts.silent) });
    } else {
      st.seatedAtDesk = true;
      if (typeof ds.emit === 'function') {
        ds.emit('desk:seated', { deskCode: myDesk.code, deskIndex: myDesk.idx, x: seat.x, y: seat.y });
      }
    }

    const nowMs = Date.now();
    if (nowMs - lastSitFloatStamp > 350) {
      lastSitFloatStamp = nowMs;
      spawnFloatText(seat.x, Math.max(0.08, seat.y - 0.148), `🪑 已坐回专属工位 ${myDesk.code}`, '#34d399');
    }
    return true;
  }

  function goSitAtMyDesk(opts = {}) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return false;

    if (st.astral) {
      ds.endAstral({ returnToDecoy: false });
    }

    const myDesk = getMyAssignedDesk(ds, st);
    const seat = getDeskVisualSeat(myDesk);

    if (st.currentMap !== 'studio') {
      switchScene('studio', { x: seat.x, y: seat.y }, { force: true });
      setTimeout(() => {
        if (getState()?.currentMap === 'studio') {
          completeSitDownAtMyDesk(opts);
        }
      }, 420);
      return true;
    }

    if (Math.hypot(player.x - seat.x, player.y - seat.y) <= 0.042) {
      return completeSitDownAtMyDesk(opts);
    }

    walkTo(seat.x, seat.y, () => {
      completeSitDownAtMyDesk(opts);
    }, { keepSeatedTarget: true });
    return true;
  }

  // --------------------------------------------------------------------------
  // 4. INTERACTABLE ENTITIES REGISTRY (Per-Frame Cached + 6 Distinct Dept Gardens!)
  // --------------------------------------------------------------------------
  function getEntitiesForMap(mapId) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return [];
    const curLang = getSceneLang(ds);
    const isEn = curLang === 'en';
    const isJa = curLang === 'ja';
    const mapMeta = ds.MAPS[mapId];
    if (!mapMeta && mapId !== 'pizza_kitchen' && !isGallerySubMap(mapId)) return [];

    const mvp = isMvpMode();
    const curOfficeZone = global.OasisModules?.OfficeZones?.getCurrentZone?.() || st.officeZone || 'zone_1';
    const curCountryWing = (mapId === 'studio' && mvp) ? getCountryWing(st) : '';
    const cacheKey = `${mapId}|${mvp ? 1 : 0}|${curCountryWing}|${mapId === 'sanctuary' ? sanctuaryMode : ''}|${curOfficeZone}|${st.seatedAtDesk ? 1 : 0}|${st.astral ? 1 : 0}|${st.activeNeighborIdx ?? ''}|${st.activeNeighborDeptId || ''}|${st.skillRoleZone || ''}|${st.skillGardenMap || ''}|${curLang}`;
    if (frameTickId > 0 && cachedEntitiesFrameId === frameTickId && cachedEntitiesMapKey === cacheKey && cachedEntitiesList) {
      return cachedEntitiesList;
    }

    const list = [];

    if (mapId === 'studio') {
      const myDesk = getMyAssignedDesk(ds, st);

      if (mvp) {
        const curWingMeta = getCountryWingMeta(null, st);
        const wingDisp = triScene(curWingMeta.nameZh, curWingMeta.nameEn, curWingMeta.nameJa || curWingMeta.nameEn, curLang);
        list.push({
          id: 'studio_country_wing_kiosk',
          kind: 'studio_country_wing_kiosk',
          mapId: 'studio',
          name: tScene(
            'studio.countryKiosk.name',
            `🌍 切换国家工区（当前：${curWingMeta.flag} ${wingDisp}）`,
            `🌍 Switch Country Hub (${curWingMeta.flag} ${wingDisp})`,
            `🌍 国別オフィス切替（現在：${curWingMeta.flag} ${wingDisp}）`
          ),
          sprite: 'prop_beacon',
          x: 0.345,
          y: 0.205,
          r: 0.082,
          standX: 0.378,
          standY: 0.242,
          interactionRadius: 0.105,
          priority: 6,
          promptLabel: tScene(
            'studio.countryKiosk.prompt',
            '🌍 切换国家工区（中/美/新/日 · 点击或按 [E]）',
            '🌍 Switch Country Hub (CN/US/SG/JP · Click or [E])',
            '🌍 国別オフィス切替（中/米/星/日・クリック / [E]）'
          ),
        });
      }

      if (myDesk) {
        const seat = getDeskVisualSeat(myDesk);
        const isSeatedNow = Boolean(st.seatedAtDesk && !st.astral);
        list.push({
          id: `my_desk_${myDesk.code}`,
          kind: 'my_desk',
          mapId: 'studio',
          name: triScene(`专属工位 (${myDesk.code})`, `My Desk (${myDesk.code})`, `マイデスク (${myDesk.code})`, curLang),
          sprite: 'portrait_otter',
          x: seat.x,
          y: seat.y,
          standX: seat.x,
          standY: Math.min(0.90, seat.y + 0.024),
          interactionRadius: 0.088,
          priority: 3,
          deskCode: myDesk.code,
          promptLabel: isSeatedNow
            ? triScene(
              '💻 工位效率台 · 点击或按 [E] 打开',
              '💻 Desk Workbench · Click or [E]',
              '💻 デスクワークベンチ・クリック / [E]',
              curLang
            )
            : triScene(
              `🪑 专属工位 ${myDesk.code} · 点击或按 [E] 坐下`,
              `🪑 Sit at ${myDesk.code} · Click or [E]`,
              `🪑 マイデスク ${myDesk.code} に座る・クリック / [E]`,
              curLang
            ),
        });
      }

      const greeted = Boolean(st.petGuide && st.petGuide.greetedOnce);
      list.push({
        id: 'pet_guide_xiaodu',
        kind: 'pet_guide',
        mapId: 'studio',
        name: triScene('领路小犬 · 小绿', 'Xiaodu · Guide Corgi', '案内犬・シャオドゥ', curLang),
        sprite: 'portrait_pet',
        x: pet.x,
        y: pet.y,
        standX: pet.x + (pet.x < 0.5 ? 0.042 : -0.042),
        standY: Math.min(0.90, pet.y + 0.012),
        interactionRadius: 0.095,
        priority: greeted ? 4 : 5,
        promptLabel: triScene(
          '🐶 领路小犬小绿 · 点击或按 [E] 聊聊',
          '🐶 Ask Xiaodu · Click or [E]',
          '🐶 案内犬シャオドゥと話す・クリック / [E]',
          curLang
        ),
      });

      if (!mvp) {
        list.push({
          id: 'studio_pizza_door',
          kind: 'studio_pizza_door',
          mapId: 'studio',
          name: isEn ? '🍕 Pizza Co-Creation Kitchen' : '🍕 披萨共创厨房 · 大门入口',
          sprite: 'prop_beacon',
          x: 0.790,
          y: 0.210,
          r: 0.095,
          standX: 0.790,
          standY: 0.300,
          interactionRadius: 0.115,
          priority: 6,
          promptLabel: isEn
            ? '🍕 Pizza Co-Creation Kitchen · Click or [E]'
            : '🍕 披萨共创厨房 · 点击或按 [E] 进入',
        });

        list.push({
          id: 'jukebox_station',
          kind: 'jukebox_station',
          mapId: 'studio',
          name: isEn ? '🎵 Office Jukebox' : '🎵 大厅点歌台',
          sprite: 'prop_beacon',
          x: 0.900,
          y: 0.290,
          r: 0.095,
          standX: 0.850,
          standY: 0.360,
          interactionRadius: 0.110,
          priority: 5,
          promptLabel: isEn
            ? '🎵 Office Jukebox · Click or [E]'
            : '🎵 大厅点歌台 · 点击或按 [E] 点歌',
        });

        list.push({
          id: 'studio_gacha_portal',
          kind: 'studio_gacha_portal',
          mapId: 'studio',
          name: isEn ? '🌌 Golden Fruit Wish Hall' : '🌌 命运金果祈愿殿 · 抽卡大门',
          sprite: 'prop_beacon',
          x: 0.600,
          y: 0.880,
          r: 0.092,
          standX: 0.600,
          standY: 0.810,
          interactionRadius: 0.110,
          priority: 6,
          promptLabel: isEn
            ? '🌌 Golden Fruit Wish Hall · Click or [E]'
            : '🌌 命运金果祈愿殿 · 点击或按 [E] 进入',
        });

        list.push({
          id: 'studio_fashion_board',
          kind: 'studio_fashion_board',
          mapId: 'studio',
          name: isEn ? '🏆 Wing Fashion Top 3' : '🏆 工区穿搭颜值榜 Top 3',
          sprite: 'prop_beacon',
          x: 0.140,
          y: 0.220,
          r: 0.088,
          standX: 0.170,
          standY: 0.290,
          interactionRadius: 0.105,
          priority: 5,
          promptLabel: isEn
            ? '🏆 Wing Fashion Leaderboard · Click or [E]'
            : '🏆 工区穿搭颜值榜 · 点击或按 [E] 查看',
        });

        const holo = (mapMeta && mapMeta.holoConsole) || { x: 0.500, y: 0.530 };
        let achSummary = '';
        if (typeof ds.getAchievements === 'function') {
          try {
            const achs = ds.getAchievements();
            if (Array.isArray(achs) && achs.length > 0) {
              const lit = achs.filter(a => a && a.unlocked).length;
              achSummary = ` (${lit}/${achs.length})`;
            }
          } catch (_) {}
        }
        list.push({
          id: 'holo_console',
          kind: 'holo_console',
          mapId: 'studio',
          name: isEn ? 'Demo Table & Badges' : '演示沙盘与徽章册',
          sprite: 'prop_aicollector',
          x: 0.448,
          y: 0.548,
          standX: 0.448,
          standY: 0.585,
          interactionRadius: 0.082,
          priority: 3,
          promptLabel: isEn
            ? `💎 Demo Table & Badges${achSummary} · Click or [E]`
            : `💎 演示沙盘与徽章册${achSummary} · 点击或按 [E] 查看`,
        });

        list.push({
          id: 'studio_teleport_waypoint',
          kind: 'teleport_waypoint',
          mapId: 'studio',
          name: isEn ? '💠 Teleport Waypoint' : '💠 传送锚点',
          sprite: 'prop_beacon',
          x: holo.x,
          y: holo.y,
          r: 0.085,
          standX: 0.500,
          standY: 0.578,
          interactionRadius: 0.095,
          priority: 6,
          promptLabel: isEn
            ? '💠 Teleport Waypoint · Click or [E] for 11-Dept Map'
            : '💠 传送锚点 · 点击或按 [E] 打开 11 部门 Skill 基地直传',
        });

        const zoneMod = global.OasisModules && global.OasisModules.OfficeZones;
        if (zoneMod && typeof zoneMod.getCorridorPortalForStudio === 'function') {
          const corridorEnt = zoneMod.getCorridorPortalForStudio();
          if (corridorEnt) list.push(corridorEnt);
        }
      }

      const occupiedLiveDesks = (global.OasisModules && global.OasisModules.LiveCoop && typeof global.OasisModules.LiveCoop.getOccupiedDeskIndicesInStudio === 'function')
        ? global.OasisModules.LiveCoop.getOccupiedDeskIndicesInStudio()
        : null;

      coworkers.forEach(cw => {
        const snap = getCoworkerSocialSnapshot(cw, ds, st);
        if (!snap.isFriend && occupiedLiveDesks && occupiedLiveDesks.has(cw.deskIdx)) {
          return;
        }
        const displayName = snap.isFriend ? snap.alias : (cw.species || snap.alias || snap.anonName);
        let standX = cw.x + (cw.x < 0.5 ? 0.036 : -0.036);
        let standY = Math.min(0.905, cw.y + 0.024);
        if (cw.deskCode === 'D-13') { standX = 0.715; standY = 0.355; }
        else if (cw.deskCode === 'D-14') { standX = 0.728; standY = 0.455; }
        list.push({
          id: cw.id,
          cwId: cw.id,
          kind: 'coworker',
          mapId: 'studio',
          name: `${displayName} · ${snap.roleBadge}`,
          role: cw.role,
          roleId: snap.roleId,
          roleIcon: snap.roleIcon,
          roleShort: snap.roleShort,
          maturityLevel: '',
          roleBadge: snap.roleBadge,
          sprite: cw.sprite,
          x: cw.x,
          y: cw.y,
          standX,
          standY,
          interactionRadius: 0.076,
          priority: snap.isFriend ? 2 : 1,
          deskCode: cw.deskCode,
          coworker: cw,
          promptLabel: snap.isFriend
            ? `💛 ${displayName} · ${snap.roleShort} · 点我聊天`
            : `${snap.statusShort} · ${displayName} · 点我打招呼`,
        });
      });
    } else if (mapId === 'pizza_kitchen') {
      list.push({
        id: 'pizza_brick_oven',
        kind: 'pizza_brick_oven',
        mapId: 'pizza_kitchen',
        name: isEn ? '🔥 Brick Pizza Oven' : '🔥 砖窑披萨烤箱',
        sprite: 'prop_beacon',
        x: 0.500,
        y: 0.280,
        r: 0.150,
        standX: 0.500,
        standY: 0.420,
        interactionRadius: 0.170,
        priority: 7,
        promptLabel: isEn
          ? '🔥 Brick Pizza Oven · Click to Open'
          : '🔥 砖窑披萨烤箱 · 点我打开',
      });

      list.push({
        id: 'pizza_dough_station',
        kind: 'pizza_dough_station',
        mapId: 'pizza_kitchen',
        name: isEn ? '🥖 R&D Dough Station' : '🥖 研发揉面台',
        sprite: 'prop_aicollector',
        x: 0.180,
        y: 0.480,
        r: 0.100,
        standX: 0.250,
        standY: 0.520,
        interactionRadius: 0.125,
        priority: 5,
        promptLabel: isEn
          ? '🥖 R&D Dough Station · Click'
          : '🥖 研发揉面台 · 点我上传',
      });

      list.push({
        id: 'pizza_topping_bar',
        kind: 'pizza_topping_bar',
        mapId: 'pizza_kitchen',
        name: isEn ? '🍅 Prod & Biz Topping Bar' : '🍅 产品&业务配料吧',
        sprite: 'prop_aicollector',
        x: 0.820,
        y: 0.480,
        r: 0.100,
        standX: 0.750,
        standY: 0.520,
        interactionRadius: 0.125,
        priority: 5,
        promptLabel: isEn
          ? '🍅 Prod & Biz Topping Bar · Click'
          : '🍅 产品&业务配料吧 · 点我加料',
      });

      list.push({
        id: 'pizza_exit_south',
        kind: 'pizza_exit_south',
        mapId: 'pizza_kitchen',
        name: isEn ? '🚪 Return to Office Hall' : '🚪 返回办公大厅',
        sprite: 'prop_beacon',
        x: 0.500,
        y: 0.900,
        r: 0.095,
        standX: 0.500,
        standY: 0.820,
        interactionRadius: 0.115,
        priority: 5,
        promptLabel: isEn ? '🚪 Return to Office Hall · Click' : '🚪 返回办公大厅 · 点我返回',
      });
    } else if (mapId === 'sanctuary') {
      if (sanctuaryMode === 'bp_healing') {
        // Moonlit BP Healing Temple: ONLY BP Healing Counselor atop the raised marble dais (`0.50, 0.34`, stand `0.50, 0.48`)!
        list.push({
          id: 'bp_temple_guardian',
          kind: 'sanctuary_bp_guardian',
          mapId: 'sanctuary',
          name: triScene(
            '🩺 暖心 BP 疗愈师（🔒 匿名与 BP 对话 · BP 不知道你是谁）',
            '🩺 Warm BP Counselor (🔒 Anonymous · BP never knows who you are)',
            '🩺 メンタル BP カウンセラー（🔒 完全匿名・誰かは分かりません）',
            curLang
          ),
          labelZh: '🩺 BP 疗愈师 · 🔒 匿名与 BP 对话（BP 不知道你是谁）',
          labelEn: '🩺 BP Counselor · 🔒 Anonymous Chat (BP never knows who you are)',
          labelJa: '🩺 BP カウンセラー・🔒 匿名相談（BPには誰か分かりません）',
          sprite: 'portrait_elder',
          x: 0.500,
          y: 0.340,
          r: 0.125,
          standX: 0.500,
          standY: 0.480,
          interactionRadius: 0.185,
          priority: 8,
          promptLabel: triScene(
            '🩺 BP 疗愈师 · 🔒 匿名与 BP 对话（BP 不知道你是谁）· 点击或按 [E]',
            '🩺 BP Counselor · 🔒 Anonymous BP Chat (BP never knows who you are) · Click or [E]',
            '🩺 BP カウンセラー・🔒 匿名で BP に相談（誰かは分かりません）・クリック / [E]',
            curLang
          ),
        });
      } else {
        list.push({
          id: 'world_tree_altar',
          kind: 'world_tree',
          mapId: 'sanctuary',
          name: triScene(
            '🌳 世界树 · 点击或按 [E] 匿名留言',
            '🌳 Sacred World Tree · Click or [E]',
            '🌳 世界樹・クリック / [E] で匿名メッセージ',
            curLang
          ),
          sprite: 'portrait_treesoul',
          x: 0.500,
          y: 0.560,
          standX: 0.500,
          standY: 0.735,
          interactionRadius: 0.220,
          priority: 5,
          promptLabel: triScene(
            '🌳 世界树 · 点击或按 [E] 匿名留言',
            '🌳 World Tree · Click or [E] to Leave an Anonymous Voice',
            '🌳 世界樹・クリック / [E] で匿名メッセージを残す',
            curLang
          ),
        });

        // Quick-switch BP Cloaked Guardian beside World Tree roots -> switches into Moonlit BP Healing Temple!
        list.push({
          id: 'sanctuary_bp_guardian',
          kind: 'sanctuary_bp_guardian',
          mapId: 'sanctuary',
          name: triScene(
            '🔒 匿名与 BP 对话（BP 不知道你是谁）',
            '🔒 Anonymous BP Chat (BP never knows who you are)',
            '🔒 匿名で BP に相談（BPには誰か分かりません）',
            curLang
          ),
          labelZh: '🔒 匿名与 BP 对话（BP 不知道你是谁）· 点击或按 [E]',
          labelEn: '🔒 Anonymous BP Chat (BP never knows who you are) · Click or [E]',
          labelJa: '🔒 匿名で BP に相談（誰かは分かりません）・クリック / [E]',
          sprite: 'portrait_elder',
          x: 0.260,
          y: 0.560,
          r: 0.095,
          standX: 0.300,
          standY: 0.620,
          interactionRadius: 0.120,
          priority: 6,
          promptLabel: triScene(
            '🔒 匿名与 BP 对话（BP 不知道你是谁）· 点击或按 [E]',
            '🔒 Anonymous BP Chat (BP never knows who you are) · Click or [E]',
            '🔒 匿名で BP に相談（誰かは分かりません）・クリック / [E]',
            curLang
          ),
        });

        const sb = (mapMeta && mapMeta.sunlightBoardPos) || { x: 0.865, y: 0.455 };
        list.push({
          id: 'sunlight_board',
          kind: 'sunlight_board',
          mapId: 'sanctuary',
          name: triScene('📢 部门公告 · 点击或按 [E] 查看', '📢 Dept Announcements', '📢 部門のお知らせ', curLang),
          labelZh: '📢 部门公告 · 点击或按 [E] 查看',
          labelEn: '📢 Dept Announcements · Click or [E]',
          labelJa: '📢 部門のお知らせ・クリック / [E]',
          sprite: 'portrait_treesoul',
          x: sb.x,
          y: sb.y,
          standX: Number((sb.x - 0.055).toFixed(3)),
          standY: Number(Math.min(0.66, sb.y + 0.095).toFixed(3)),
          interactionRadius: 0.125,
          priority: 5,
          promptLabel: triScene(
            '📢 部门公告 · 点击或按 [E] 查看',
            '📢 Dept Announcements · Click or [E] to View',
            '📢 部門のお知らせ・クリック / [E] で確認',
            curLang
          ),
        });
      }
    } else if (mapId === 'courtyard') {
      const ct = getCourtyardThemeMeta(null, st);
      const bp = (mapMeta && mapMeta.boardPos) || ct.boardPos;
      const stats = global.OasisCourtyardMoments?.getFeedStats?.() || { total: 6 };
      list.push({
        id: 'courtyard_moments_board',
        kind: 'courtyard_board',
        mapId: 'courtyard',
        name: triScene('📸 匿名朋友圈看板', '📸 Anon Moments Board', '📸 匿名モーメンツ掲示板', curLang),
        labelZh: `📸 匿名朋友圈看板 (${stats.total}条动态) · 点击或按 [E]`,
        labelEn: `📸 Anon Moments Board (${stats.total} posts) · Click or [E]`,
        labelJa: `📸 匿名モーメンツ掲示板 (${stats.total}件)・クリック / [E]`,
        sprite: 'portrait_treesoul',
        x: bp.x,
        y: bp.y,
        r: bp.r || 0.105,
        standX: bp.standX,
        standY: bp.standY,
        interactionRadius: 0.145,
        priority: 8,
        promptLabel: triScene(
          '📸 匿名朋友圈看板 · 点击或按 [E] 逛动态',
          `📸 Anon Moments Board (${stats.total}) · Click or [E]`,
          `📸 匿名モーメンツ掲示板 (${stats.total}件)・クリック / [E]`,
          curLang
        ),
      });
      const gp = ct.gramophonePos || { x: 0.245, y: 0.475, standX: 0.305, standY: 0.525, r: 0.088 };
      list.push({
        id: 'courtyard_gramophone',
        kind: 'courtyard_gramophone',
        mapId: 'courtyard',
        wingId: ct.id,
        name: triScene('🎵 庭院唱片机', '🎵 Courtyard Gramophone', '🎵 庭園蓄音機', curLang),
        labelZh: '🎵 庭院唱片机 · 点击自由点歌',
        labelEn: '🎵 Courtyard Gramophone · Click to Pick Music',
        labelJa: '🎵 庭園蓄音機・クリックで選曲',
        sprite: 'prop_beacon',
        x: gp.x,
        y: gp.y,
        r: gp.r || 0.088,
        standX: gp.standX,
        standY: gp.standY,
        interactionRadius: 0.145,
        priority: 8,
        promptLabel: triScene(
          '🎵 庭院唱片机 · 点击或按 [E] 自由点歌',
          '🎵 Courtyard Gramophone · Click or [E] to Pick Music',
          '🎵 庭園蓄音機・クリック / [E] で自由選曲',
          curLang
        ),
      });
      const cp = ct.cameoPos || { x: 0.435, y: 0.565, standX: 0.510, standY: 0.605, r: 0.095 };
      const activeCameo = global.OasisCourtyardCameos && typeof global.OasisCourtyardCameos.getActiveCameoForWing === 'function'
        ? global.OasisCourtyardCameos.getActiveCameoForWing(ct.id)
        : null;
      if (activeCameo) {
        const cameoDispName = (global.OasisCourtyardCameos && typeof global.OasisCourtyardCameos.getCameoDisplayName === 'function')
          ? global.OasisCourtyardCameos.getCameoDisplayName(activeCameo, curLang)
          : triScene(activeCameo.nameZh, activeCameo.nameEn, activeCameo.nameJa || activeCameo.nameEn, curLang);
        list.push({
          id: 'courtyard_daily_cameo',
          kind: 'courtyard_cameo',
          mapId: 'courtyard',
          wingId: ct.id,
          cameo: activeCameo,
          name: `✨ ${cameoDispName}`,
          labelZh: `✨ 今日彩蛋 · ${activeCameo.nameZh} · 点击对话 / 放大招`,
          labelEn: `✨ Daily Cameo · ${activeCameo.nameEn} · Talk / Ultimate`,
          labelJa: `✨ 今日の目玉 · ${activeCameo.nameJa || cameoDispName} · 会話 / 必殺技`,
          x: cp.x,
          y: cp.y,
          r: cp.r || 0.095,
          standX: cp.standX,
          standY: cp.standY,
          interactionRadius: 0.145,
          priority: 9,
          promptLabel: triScene(
            `✨ 今日彩蛋：${cameoDispName} · 点击或按 [E] 对话/放大招`,
            `✨ ${cameoDispName} · Click or [E] to Chat & Cast Ultimate`,
            `✨ 今日の目玉：${cameoDispName}・クリック / [E] で会話・必殺技`,
            curLang
          ),
        });
      }
    } else if (mapId === 'workshop') {
      const sgZone = getActiveSkillGardenZone(ds, st);
      const adjMaps = getAdjacentSkillGardenMaps(sgZone.gardenMap);

      // 1. Front Porch Storefront Boss (`x: 0.500, y: 0.305`)
      list.push({
        id: 'wandering_merchant',
        kind: 'wandering_merchant',
        mapId: 'workshop',
        deptId: sgZone.zoneKey,
        roleZone: sgZone.roleZone,
        gardenMap: sgZone.gardenMap,
        name: isEn ? '🏪 Boss Lao Mo' : '🏪 掌柜老墨',
        sprite: 'portrait_merchant',
        x: 0.500,
        y: 0.305,
        r: 0.090,
        standX: 0.500,
        standY: 0.355,
        interactionRadius: 0.115,
        priority: 7,
        promptLabel: triScene(
          `${sgZone.roleMeta.icon} ${sgZone.roleMeta.shortZh} · ${sgZone.mapMeta.shortZh} · 点击或按 [E] 上传 Skill / 看货架`,
          `${sgZone.roleMeta.icon} ${sgZone.roleMeta.labelEn} · ${sgZone.mapMeta.shortEn} · Click or [E]`,
          `${sgZone.roleMeta.icon} ${sgZone.roleMeta.labelJa} · ${sgZone.mapMeta.shortJa}・クリック / [E]`,
          curLang
        ),
        lines: [
          `「🏪 掌柜老墨拍拍宽敞的金丝楠木货架：欢迎来到匿名 Skill 田园【${sgZone.fullLabelZh}】！外边有整整 16 块大木框田，所有作品均按角色与四国田园匿名归档，点击或按 [E] 就能上传原创 Skill 或下载复用～」`,
        ],
        choices: [
          {
            key: '1',
            label: '🏪 打开匿名 Skill 作品货架（全站检索 + 一键上传）',
            variant: 'amber',
            action: () => global.OasisDialogue?.openBazaarDialogue?.({ id: 'wandering_merchant', kind: 'wandering_merchant', tab: 'ai_works' }),
          },
        ],
      });

      // 2. Top-Left Alchemy Forge (`x: 0.340, y: 0.270`)
      const fg = (mapMeta && mapMeta.forgePos) || { x: 0.340, y: 0.270 };
      list.push({
        id: 'alchemy_anvil',
        kind: 'alchemy_anvil',
        mapId: 'workshop',
        name: isEn ? '🔥 Alchemy Forge' : '🔥 炼金炉',
        labelZh: '🔥 炼金炉 · 点我领养灵宠',
        labelEn: '🔥 Alchemy Forge · Click',
        sprite: 'portrait_artisan',
        x: fg.x,
        y: fg.y,
        r: 0.088,
        standX: fg.x,
        standY: 0.312,
        interactionRadius: 0.098,
        priority: 5,
        promptLabel: isEn ? '🔥 Alchemy Forge · Click to Adopt Pet' : '🔥 炼金炉 · 点我领养看田灵宠',
      });

      // 3. Top-Right Genshin-Style Teleport Waypoint Spire (`x: 0.660, y: 0.270`)
      const wpPos = (mapMeta && mapMeta.waypointPos) || { x: 0.660, y: 0.270 };
      list.push({
        id: 'workshop_teleport_waypoint',
        kind: 'teleport_waypoint',
        mapId: 'workshop',
        deptId: sgZone.zoneKey,
        name: triScene('💠 菜园传送锚点', '💠 Skill Garden Waypoint', '💠 菜園転送ポイント', curLang),
        sprite: 'prop_beacon',
        x: wpPos.x,
        y: wpPos.y,
        r: 0.088,
        standX: 0.612,
        standY: 0.312,
        interactionRadius: 0.098,
        priority: 6,
        promptLabel: triScene(
          '💠 菜园传送锚点 · 点击或按 [E] 切换 7 大业务线 × 4 国田园',
          '💠 Skill Garden Waypoint · Switch 3 Roles × 4 Gardens',
          '💠 菜園転送ポイント・3役割 × 4菜園を切替',
          curLang
        ),
      });

      // 3B. Phase 2/3 Pet Fusion & Egg Hatchery Nest (hidden in MVP!)
      if (!mvp) {
        list.push({
          id: 'workshop_egg_hatchery',
          kind: 'workshop_egg_hatchery',
          mapId: 'workshop',
          deptId: 'home',
          name: isEn ? '🥚 Pet Fusion Egg Hatchery' : '🥚 灵宠融合孵蛋巢',
          sprite: 'prop_beacon',
          x: 0.850,
          y: 0.240,
          r: 0.090,
          standX: 0.800,
          standY: 0.310,
          interactionRadius: 0.110,
          priority: 6,
          promptLabel: isEn
            ? '🥚 Pet Fusion Egg Hatchery · Click'
            : '🥚 灵宠融合孵蛋巢 · 点我打开',
        });
      }

      // 4. West & East Stone Road Walking Portals -> Step cleanly across the 4 Country Gardens (CN/US/SG/JP)!
      list.push({
        id: 'farm_walk_prev',
        kind: 'farm_walk_prev',
        mapId: 'workshop',
        gardenMap: adjMaps.prevMap.id,
        name: `◀ 去【${adjMaps.prevMap.shortZh}】`,
        sprite: 'portrait_goose',
        x: 0.060,
        y: 0.560,
        r: 0.075,
        standX: 0.090,
        standY: 0.560,
        interactionRadius: 0.092,
        priority: 5,
        promptLabel: triScene(
          `◀ 点我去【${adjMaps.prevMap.labelZh}】`,
          `◀ Visit [${adjMaps.prevMap.labelEn}] · Click`,
          `◀ 【${adjMaps.prevMap.labelJa}】へ移動`,
          curLang
        ),
      });
      list.push({
        id: 'farm_walk_next',
        kind: 'farm_walk_next',
        mapId: 'workshop',
        gardenMap: adjMaps.nextMap.id,
        name: `去【${adjMaps.nextMap.shortZh}】 ▶`,
        sprite: 'portrait_goose',
        x: 0.940,
        y: 0.560,
        r: 0.075,
        standX: 0.910,
        standY: 0.560,
        interactionRadius: 0.092,
        priority: 5,
        promptLabel: triScene(
          `点我去【${adjMaps.nextMap.labelZh}】 ▶`,
          `Visit [${adjMaps.nextMap.labelEn}] ▶ Click`,
          `【${adjMaps.nextMap.labelJa}】へ移動 ▶`,
          curLang
        ),
      });

      // 5. All 16 Symmetrical Raised Timber Farm Plots (`P-01..P-16`)
      if (!Array.isArray(st.pads)) st.pads = new Array(16).fill(null);
      while (st.pads.length < 16) st.pads.push(null);
      const pads = FARM_16_PLOTS;
      const myCoopPeerId = global.OasisModules?.LiveCoop?.getMyPeerId?.() || '';
      pads.forEach(pad => {
        const rawSlot = st.pads[pad.idx];
        const slot = (rawSlot && (rawSlot.buildingId || rawSlot.plantedSkill || (rawSlot.type && rawSlot.type !== 'empty'))) ? rawSlot : null;
        const planted = (slot && (slot.buildingId === 'skill_plot' || slot.type === 'skill_plot' || slot.plantedSkill)) ? (slot.plantedSkill || {}) : null;
        const b = slot
          ? (ds.BUILDINGS?.[slot.buildingId] || (planted ? { id: 'skill_plot', name: '作品灵田', nameEn: 'Skill Plot', icon: planted.icon || '📦', sprite: 'prop_aicollector', spriteH: 80 } : null))
          : null;
        const isSharedPeer = Boolean(
          slot && (
            slot.isSharedFromPeer === true ||
            (slot.isSharedFromPeer === undefined && slot.ownerName && (!slot.ownerPeerId || slot.ownerPeerId !== myCoopPeerId))
          )
        );

        let entName = `${pad.code} · 空木框田`;
        let entPrompt = isEn
          ? `🌱 ${pad.code} Empty Skill Bed · Click to Plant Skill`
          : `🌱 ${pad.code} 空木框田 · 点我上传/种 Skill`;
        if (planted) {
          const rawTitle = String(planted.title || planted.fileName || '匿名共创 Skill').trim();
          const shortTitle = Array.from(rawTitle).slice(0, 8).join('');
          const rawOwner = String(slot.ownerName || planted.authorName || '').trim();
          const shortOwner = rawOwner ? Array.from(rawOwner).slice(0, 6).join('') : '匿名伙伴';
          if (isSharedPeer) {
            entName = `${pad.code} · 📦《${shortTitle}》· ${shortOwner}`;
            entPrompt = isEn
              ? `📦《${shortTitle}》(${shortOwner}) · Click to Download`
              : `📦《${shortTitle}》(${shortOwner}) · 点我下载 / 帮浇水`;
          } else {
            const readyCnt = Number(planted.readyBatches || 0);
            entName = `${pad.code} · 📦《${shortTitle}》· ${shortOwner}`;
            entPrompt = readyCnt > 0
              ? (isEn ? `🌾 Harvest《${shortTitle}》(×${readyCnt}) · Click` : `🌾《${shortTitle}》· 点我收获(×${readyCnt})`)
              : (isEn ? `📦《${shortTitle}》· Click to View` : `📦《${shortTitle}》· 点我查看 / 下载`);
          }
        } else if (b) {
          const ownerSuffix = isSharedPeer && slot.ownerName ? ` · ${Array.from(String(slot.ownerName).trim()).slice(0, 6).join('')}` : '';
          entName = `${pad.code} · ${b.name} (Lv.${slot.level || 1})${ownerSuffix}`;
          entPrompt = b.id === 'friend_kiosk'
            ? (isEn ? `💌 ${b.nameEn} · Click` : `💌 ${b.name} · 点我打开`)
            : (isEn ? `${b.nameEn} · Click` : `${b.icon}${b.name} · 点我打开`);
        }

        list.push({
          id: `pad_${pad.idx}`,
          kind: 'pad',
          mapId: 'workshop',
          padIdx: pad.idx,
          buildingId: slot?.buildingId || (planted ? 'skill_plot' : null),
          plantedSkill: slot?.plantedSkill || null,
          isSharedFromPeer: isSharedPeer,
          ownerName: slot?.ownerName || null,
          name: entName,
          sprite: 'portrait_artisan',
          x: pad.x,
          y: pad.y + 0.012,
          standX: pad.x,
          standY: Math.min(0.88, pad.y + 0.048),
          interactionRadius: 0.078,
          priority: 3,
          promptLabel: entPrompt,
        });
      });

      const customPet = resolveCustomPetState(ds, st);
      const petSt = global.OasisModules?.PetGardenAI?.getStatus();
      if (customPet && (!petSt || petSt.mode !== 'away_in_neighbor')) {
        const pEmoji = customPet.emoji || '🐡';
        const pName = customPet.name || 'AI灵宠';
        const cpx = Number.isFinite(petSt?.x) ? petSt.x : 0.480;
        const cpy = Number.isFinite(petSt?.y) ? petSt.y : 0.500;
        list.push({
          id: 'custom_ai_pet',
          kind: 'custom_ai_pet',
          mapId: 'workshop',
          deptId: 'home',
          name: `${pEmoji} ${pName}`,
          labelZh: `${pEmoji} ${pName}`,
          sprite: resolveCustomPetSpriteKey(customPet),
          customPet,
          x: cpx,
          y: cpy,
          r: 0.055,
          standX: Math.max(0.10, cpx - 0.042),
          standY: Math.min(0.88, cpy + 0.022),
          interactionRadius: 0,
          noKeyboardPrompt: true,
          priority: 0,
          promptLabel: isEn
            ? `🐾 ${pEmoji} ${pName} · Click to Dispatch Pet Steal`
            : `🐾 点我派灵宠去偷Skill (${pEmoji}${pName})`,
        });
      }

      const peerPetsWs = global.OasisModules?.LiveCoop?.getLivePeerPetsForMap?.('workshop', null) || [];
      if (Array.isArray(peerPetsWs)) {
        peerPetsWs.forEach(pp => {
          if (!pp || !pp.pet || !pp.peerId) return;
          const ppx = Number.isFinite(Number(pp.x)) ? Number(pp.x) : 0.48;
          const ppy = Number.isFinite(Number(pp.y)) ? Number(pp.y) : 0.52;
          const pEmoji = pp.pet.emoji || '🐾';
          const pName = pp.pet.name || '灵宠';
          const ownerShort = pp.ownerShortName || pp.ownerName || '队友';
          list.push({
            id: `live_peer_pet_${pp.peerId}`,
            kind: 'live_peer_pet',
            mapId: 'workshop',
            peerId: pp.peerId,
            peerPetData: pp,
            name: `${pEmoji} ${pName} (${ownerShort})`,
            x: ppx,
            y: ppy,
            r: 0.050,
            standX: ppx,
            standY: ppy,
            interactionRadius: 0,
            noKeyboardPrompt: true,
            priority: 0,
            promptLabel: `🐾【${ownerShort}】的灵宠 ${pEmoji}${pName}`,
          });
        });
      }
    } else if (mapId === 'lighthouse') {
      const td = (mapMeta && mapMeta.towerDoorPos) || { x: 0.850, y: 0.418 };
      list.push({
        id: 'lighthouse_keeper',
        kind: 'lighthouse_keeper',
        mapId: 'lighthouse',
        name: isEn ? 'Cloaked Lighthouse Elder' : '🕯️ 守塔老者',
        sprite: 'portrait_elder',
        x: td.x,
        y: td.y,
        standX: 0.805,
        standY: 0.452,
        interactionRadius: 0.115,
        priority: 5,
        promptLabel: isEn
          ? '🕯️ Cloaked Elder · Click for Confidential BP Chat'
          : `🕯️ 守塔老者 · 点我私聊 HRBP${st.bpLiveOnline ? '（在线）' : ''}`,
      });
    } else if (mapId === 'palace') {
      const curLangPal = getSceneLang();
      // 1. Central Royal Physical Gifts Concierge Counter (`x: 0.50, y: 0.245` behind curved desk)
      list.push({
        id: 'palace_concierge',
        kind: 'palace_mall',
        storeCategory: 'physical',
        storeTier: 'all',
        storeTab: 'physical',
        mapId: 'palace',
        name: triScene('🎁 皇室实物豪礼总台', '🎁 Royal Physical Gifts Desk', '🎁 皇室実物ギフト総台', curLangPal),
        sprite: 'portrait_butler',
        x: 0.500,
        y: 0.245,
        standX: 0.500,
        standY: 0.375,
        interactionRadius: 0.130,
        priority: 6,
        promptLabel: triScene(
          '🎁 皇室实物豪礼总台 · 点击或按 [E] 兑换实物大奖',
          '🎁 Royal Physical Gifts · Click or [E] to Redeem',
          '🎁 皇室実物ギフト総台・クリック / [E] で交換',
          curLangPal
        ),
      });

      // 2. West Grand Showcase: 5★ Legendary Outfits Pedestal (`x: 0.20, y: 0.515`)
      list.push({
        id: 'palace_legendary_outfits',
        kind: 'palace_mall',
        storeCategory: 'outfits',
        storeTier: 'all',
        storeTab: 'outfits',
        mapId: 'palace',
        name: triScene('👑 传说神装圣衣展台', '👑 Legendary 5★ Outfits Stage', '👑 伝説5★衣装ステージ', curLangPal),
        sprite: 'portrait_butler',
        x: 0.200,
        y: 0.515,
        standX: 0.305,
        standY: 0.555,
        interactionRadius: 0.125,
        priority: 5,
        promptLabel: triScene(
          '👑 传说神装圣衣展台 · 点击或按 [E] 兑换 5★ 特效时装',
          '👑 Legendary 5★ Outfits · Click or [E] to Redeem',
          '👑 伝説5★衣装ステージ・クリック / [E] で交換',
          curLangPal
        ),
      });

      // 3. East Grand Vault: Legendary SR/SSR Pet DIY Scrolls (`x: 0.80, y: 0.515`)
      list.push({
        id: 'palace_pet_scroll_vault',
        kind: 'palace_mall',
        storeCategory: 'tickets',
        storeTier: 'all',
        storeTab: 'tickets',
        mapId: 'palace',
        name: triScene('📜 传说灵宠契约宝柜', '📜 Legendary Pet Scroll Vault', '📜 伝説ペット自作券宝庫', curLangPal),
        sprite: 'portrait_butler',
        x: 0.800,
        y: 0.515,
        standX: 0.695,
        standY: 0.555,
        interactionRadius: 0.125,
        priority: 5,
        promptLabel: triScene(
          '📜 传说灵宠契约宝柜 · 点击或按 [E] 兑换 SR/SSR 宠物自制券',
          '📜 Legendary SR/SSR Pet Scrolls · Click or [E] to Redeem',
          '📜 伝説SR/SSRペット自作券宝庫・クリック / [E] で交換',
          curLangPal
        ),
      });
    } else if (mapId === 'gacha') {
      list.push({
        id: 'gacha_altar',
        kind: 'gacha_altar',
        mapId: 'gacha',
        name: isEn ? '🌠 Starlight Wish Altar' : '🌠 星穹祈愿祭坛',
        sprite: 'prop_beacon',
        x: 0.500,
        y: 0.340,
        r: 0.140,
        standX: 0.500,
        standY: 0.440,
        interactionRadius: 0.140,
        priority: 7,
        promptLabel: isEn
          ? '🌠 Starlight Wish Altar · Click'
          : '🌠 星穹祈愿祭坛 · 点我祈愿',
      });

      list.push({
        id: 'gacha_exit_south',
        kind: 'gacha_exit_south',
        mapId: 'gacha',
        name: isEn ? '🚪 Return to Office Hall' : '🚪 返回办公大厅',
        sprite: 'prop_beacon',
        x: 0.500,
        y: 0.900,
        r: 0.090,
        standX: 0.500,
        standY: 0.830,
        interactionRadius: 0.100,
        priority: 5,
        promptLabel: isEn ? '🚪 Return to Office Hall · Click' : '🚪 返回办公大厅 · 点我返回',
      });

      list.push({
        id: 'gacha_preview_left',
        kind: 'gacha_preview_left',
        mapId: 'gacha',
        name: isEn ? '🎬 5★ Gacha Cinema Preview' : '🎬 试看 5★ 抽卡大片',
        sprite: 'prop_aicollector',
        x: 0.120,
        y: 0.540,
        r: 0.090,
        standX: 0.180,
        standY: 0.550,
        interactionRadius: 0.105,
        priority: 4,
        promptLabel: isEn
          ? '🎬 Preview 5★ Summon Cinema · Click'
          : '🎬 试看 5★ 抽卡大片 · 点我播放',
      });
    } else if (mapId === 'neighbor') {
      const dept = getActiveNeighborDeptMeta(ds, st);
      const sgZoneNb = getActiveSkillGardenZone(ds, st);
      const adjMapsNb = getAdjacentSkillGardenMaps(sgZoneNb.gardenMap);
      const econDept = global.DioramaEconomy?.getNeighborDeptById?.(dept.id) || null;
      const isStolen = Boolean(econDept?.stolen);

      // 1. Front Porch Storefront Steward (`x: 0.500, y: 0.305`) — Anonymized Role + Country Garden Label
      list.push({
        id: 'neighbor_storefront',
        kind: 'neighbor_storefront',
        mapId: 'neighbor',
        deptId: dept.id,
        name: triScene(`🏪 ${sgZoneNb.labelZh} 作品货架`, `🏪 ${sgZoneNb.labelEn} Works Shelf`, `🏪 ${sgZoneNb.labelJa} スキル棚`, curLang),
        sprite: 'portrait_merchant',
        x: 0.500,
        y: 0.305,
        r: 0.090,
        standX: 0.500,
        standY: 0.355,
        interactionRadius: 0.115,
        priority: 7,
        promptLabel: triScene(
          `🏪 ${sgZoneNb.labelZh} Skill 货架 · 点击或按 [E] 查看`,
          `🏪 ${sgZoneNb.labelEn} Skill Shelf · Click or [E]`,
          `🏪 ${sgZoneNb.labelJa} スキル棚・クリック / [E]`,
          curLang
        ),
      });

      // 2. Top-Left Garden Guestbook / Note Board (`x: 0.340, y: 0.270`)
      list.push({
        id: 'neighbor_note_board',
        kind: 'neighbor_note_board',
        mapId: 'neighbor',
        deptId: dept.id,
        name: triScene(`${sgZoneNb.labelZh} · 匿名护园留言木牌`, `${sgZoneNb.labelEn} · Garden Notes`, `${sgZoneNb.labelJa}・匿名掲示板`, curLang),
        sprite: 'portrait_goose',
        x: 0.340,
        y: 0.270,
        r: 0.082,
        standX: 0.340,
        standY: 0.312,
        interactionRadius: 0.095,
        priority: 4,
        promptLabel: triScene(
          '📋 匿名护园留言木牌 · 点我看看',
          '📋 Anonymous Garden Notes · Click',
          '📋 匿名ガーデン掲示板・クリックで見る',
          curLang
        ),
      });

      // 3. Top-Right Genshin-Style Teleport Waypoint Spire (`x: 0.660, y: 0.270`)
      list.push({
        id: 'neighbor_teleport_waypoint',
        kind: 'teleport_waypoint',
        mapId: 'neighbor',
        deptId: dept.id,
        name: triScene('💠 菜园传送锚点', '💠 Skill Garden Waypoint', '💠 菜園転送ポイント', curLang),
        sprite: 'prop_beacon',
        x: 0.660,
        y: 0.270,
        r: 0.088,
        standX: 0.612,
        standY: 0.312,
        interactionRadius: 0.098,
        priority: 6,
        promptLabel: triScene(
          '💠 菜园传送锚点 · 点击或按 [E] 切换 7 大业务线 × 4 国田园',
          '💠 Skill Garden Waypoint · Switch 3 Roles × 4 Gardens',
          '💠 菜園転送ポイント・3役割 × 4菜園を切替',
          curLang
        ),
      });

      // 3B. Central Plaza Pet Clash Duel Arena (`⚔️ 守田灵宠切磋`)
      list.push({
        id: `neighbor_pet_duel_${dept.id}`,
        kind: 'neighbor_pet_duel',
        mapId: 'neighbor',
        deptId: dept.id,
        deptName: sgZoneNb.labelZh,
        deptFlag: sgZoneNb.mapMeta.flag,
        name: triScene(`⚔️ 守田灵宠切磋 · ${sgZoneNb.labelZh}`, `⚔️ Pet Clash · ${sgZoneNb.labelEn}`, `⚔️ ペット切磋琢磨・${sgZoneNb.labelJa}`, curLang),
        sprite: 'portrait_goose',
        x: 0.500,
        y: 0.460,
        r: 0.092,
        standX: 0.500,
        standY: 0.530,
        interactionRadius: 0.115,
        priority: 6,
        promptLabel: isEn
          ? '⚔️ Pet Clash Arena · Click to Challenge (+20✨ / -10✨)'
          : '⚔️ 守田灵宠切磋 · 点我挑战（胜+20✨/败-10✨）',
      });

      // 3C. Directly Clickable Roaming Guardian Pets -> Instant Pet Clash!
      const petAIForGuards = global.OasisModules && global.OasisModules.PetGardenAI;
      if (petAIForGuards && typeof petAIForGuards.getNeighborGuardianPets === 'function') {
        const guards = petAIForGuards.getNeighborGuardianPets(dept.id, performance.now() / 1000) || [];
        guards.forEach((gp, gIdx) => {
          if (!gp || !Number.isFinite(gp.x) || !Number.isFinite(gp.y)) return;
          list.push({
            id: `neighbor_guardian_pet_${dept.id}_${gp.id || gIdx}`,
            kind: 'neighbor_guardian_pet',
            mapId: 'neighbor',
            deptId: dept.id,
            deptName: sgZoneNb.labelZh,
            deptFlag: sgZoneNb.mapMeta.flag,
            guardian: gp,
            name: `${gp.emoji || '🛡️'} ${gp.name || '护田兽'}`,
            sprite: 'portrait_goose',
            x: gp.x,
            y: gp.y,
            r: 0.068,
            standX: Math.max(0.12, Math.min(0.88, gp.x + (gp.x < 0.5 ? 0.045 : -0.045))),
            standY: Math.min(0.88, gp.y + 0.020),
            interactionRadius: 0.100,
            priority: 6,
            promptLabel: isEn
              ? `⚔️ Challenge Guardian [${gp.name}] · Click`
              : `⚔️ 守田灵宠【${gp.emoji || ''}${gp.name}】· 点我切磋`,
          });
        });
      }

      // 4. West & East Stone Road Walking Portals (`x: 0.06, y: 0.56` & `x: 0.94, y: 0.56`) -> Step across 4 Country Gardens!
      list.push({
        id: 'farm_walk_prev',
        kind: 'farm_walk_prev',
        mapId: 'neighbor',
        gardenMap: adjMapsNb.prevMap.id,
        name: `◀ 去【${adjMapsNb.prevMap.shortZh}】`,
        sprite: 'portrait_goose',
        x: 0.060,
        y: 0.560,
        r: 0.075,
        standX: 0.090,
        standY: 0.560,
        interactionRadius: 0.092,
        priority: 5,
        promptLabel: triScene(
          `◀ 点我去【${adjMapsNb.prevMap.labelZh}】`,
          `◀ Visit [${adjMapsNb.prevMap.labelEn}] · Click`,
          `◀ 【${adjMapsNb.prevMap.labelJa}】へ移動`,
          curLang
        ),
      });
      list.push({
        id: 'farm_walk_next',
        kind: 'farm_walk_next',
        mapId: 'neighbor',
        gardenMap: adjMapsNb.nextMap.id,
        name: `去【${adjMapsNb.nextMap.shortZh}】▶`,
        sprite: 'portrait_goose',
        x: 0.940,
        y: 0.560,
        r: 0.075,
        standX: 0.910,
        standY: 0.560,
        interactionRadius: 0.092,
        priority: 5,
        promptLabel: triScene(
          `点我去【${adjMapsNb.nextMap.labelZh}】▶`,
          `Visit [${adjMapsNb.nextMap.labelEn}] ▶ Click`,
          `【${adjMapsNb.nextMap.labelJa}】へ移動 ▶`,
          curLang
        ),
      });

      // 5. All 16 Symmetrical Farm Beds (`T-01..T-16`)
      const plots16 = (global.DioramaEconomy && typeof global.DioramaEconomy.getNeighborFarm16Plots === 'function')
        ? global.DioramaEconomy.getNeighborFarm16Plots(dept.id)
        : FARM_16_PLOTS.map((fp, idx) => ({
            ...fp,
            plotCode: `T-${String(idx + 1).padStart(2, '0')}`,
            isPlanted: idx < 10,
            isSeedling: idx >= 10,
            cropWork: null,
          }));
      const matIcon = ds.ITEMS?.[dept.matKey]?.icon || '🍃';

      plots16.forEach((p, idx) => {
        const cropWork = p.cropWork || null;
        const isSeedling = !cropWork;
        const shortCrop = cropWork
          ? Array.from(String(cropWork.title || '共创工具').trim()).slice(0, 10).join('')
          : '';
        const authorShort = cropWork && cropWork.authorName
          ? Array.from(String(cropWork.authorName).trim()).slice(0, 6).join('')
          : dept.lead;
        const pCode = p.plotCode || `T-${String(idx + 1).padStart(2, '0')}`;
        const promptLabel = cropWork
          ? (isStolen
              ? `📦 ${pCode}《${shortCrop}》· 点我查看 / 下载`
              : `🐾 ${pCode}《${shortCrop}》· 点我派灵宠去偷Skill (${matIcon}×${dept.matQty})`)
          : `🌱 ${pCode} 新苗育种田 · 点我查看【${dept.deptName}】货架`;

        list.push({
          id: `neighbor_plot_${dept.id}_${idx}`,
          kind: 'neighbor_plot',
          mapId: 'neighbor',
          deptId: dept.id,
          neighborId: dept.id,
          plotIdx: idx,
          plotCode: pCode,
          cropWork,
          isSeedling,
          gooseName: dept.gooseName,
          name: cropWork
            ? `${pCode} · 📦《${shortCrop}》· ${authorShort}`
            : `${pCode} · 🌱 新苗育种田（空余可种）`,
          sprite: 'portrait_goose',
          x: p.x,
          y: p.y + 0.012,
          standX: p.x,
          standY: Math.min(0.88, p.y + 0.048),
          interactionRadius: 0.078,
          priority: 3,
          promptLabel,
        });
      });
    } else if (mapId === 'gallery') {
      // Central GPD Top Skill Hall (MVP: 3 Centered Role TOP 1 Marble Pedestals + 3 Real North Architectural Archways!)
      const curPos = (mapMeta && mapMeta.curatorPos) || (mvp
        ? { x: 0.145, y: 0.650, standPos: { x: 0.215, y: 0.680 } }
        : { x: 0.500, y: 0.255, standPos: { x: 0.500, y: 0.335 } });
      list.push({
        id: 'gallery_curator',
        kind: 'gallery_curator',
        mapId: 'gallery',
        name: triScene('🦊 银狐鉴赏官·维克多', '🦊 Curator Victor', '🦊 鑑定官・ヴィクター', curLang),
        labelZh: '🦊 银狐鉴赏官·维克多 · 点我查看',
        labelEn: '🦊 Curator Victor · Click',
        labelJa: '🦊 鑑定官ヴィクター・クリック',
        portrait: 'sprites/portrait_curator.webp',
        sprite: 'portrait_curator',
        x: curPos.x,
        y: curPos.y,
        r: 0.105,
        standX: curPos.standPos ? curPos.standPos.x : curPos.x,
        standY: curPos.standPos ? curPos.standPos.y : curPos.y + 0.06,
        interactionRadius: 0.112,
        priority: 5,
        promptLabel: triScene(
          '🦊 银狐鉴赏官·维克多 · 点我逛展介绍',
          '🦊 Curator Victor · Click for Overview',
          '🦊 鑑定官ヴィクター・展示ガイドを開く',
          curLang
        ),
      });

      // 3 Centered Role TOP 1 Marble Pedestals (compact pill when dist >= 0.14; full title when hovered or dist < 0.14!)
      const topShowcases = getGalleryTop4Showcases();
      topShowcases.forEach(sc => {
        const it = sc.item || {};
        const rating = Number(it.rating || 4.9).toFixed(1);
        const titleStr = String(it.title || '巅峰精选作品');
        const compactLabel = triScene(
          sc.compactZh || sc.roleLabel,
          sc.compactEn || sc.roleLabelEn || sc.roleLabel,
          sc.compactJa || sc.roleLabelJa || sc.roleLabelEn || sc.roleLabel,
          curLang
        );
        list.push({
          id: `gallery_top_${sc.wingKey}`,
          kind: 'gallery_top_showcase',
          mapId: 'gallery',
          wingKey: sc.wingKey,
          roleLabel: sc.roleLabel,
          compactLabel,
          accentHex: sc.accentHex,
          artworkItem: it,
          item: it,
          name: `${compactLabel} ·《${titleStr}》`,
          portrait: 'sprites/portrait_curator.webp',
          sprite: 'portrait_curator',
          x: sc.x,
          y: sc.y,
          r: 0.095,
          standX: sc.standX,
          standY: sc.standY,
          interactionRadius: 0.138,
          priority: 5,
          promptLabel: triScene(
            `${compactLabel} ·《${titleStr}》★${rating} · 点我逛展`,
            `${compactLabel} · "${titleStr}" ★${rating} · Click`,
            `${compactLabel}・『${titleStr}』★${rating}・クリック`,
            curLang
          ),
        });
      });

      // 3 Architectural North Archways built directly into map_gallery.webp (ZERO tacky boxes!)
      getActiveGallerySubWingList().forEach(w => {
        const wingTitle = triScene(w.shortZh, w.shortEn, w.shortJa || w.shortEn, curLang);
        list.push({
          id: `gallery_door_${w.id}`,
          kind: 'gallery_wing_door',
          mapId: 'gallery',
          targetMap: w.id,
          wingDef: w,
          name: `${w.icon} ${wingTitle}`,
          sprite: 'prop_beacon',
          x: w.doorX,
          y: w.doorY,
          r: 0.105,
          standX: w.standX,
          standY: w.standY,
          interactionRadius: 0.132,
          priority: 6,
          promptLabel: triScene(
            `${w.icon} ${w.shortZh} · 点击或按 [E] 进馆逛展`,
            `${w.icon} ${w.shortEn} · Click or [E] to Enter`,
            `${w.icon} ${w.shortJa || w.shortEn}・クリック / [E] で入館`,
            curLang
          ),
        });
      });
    } else if (isGallerySubMap(mapId)) {
      const wing = getGalleryWingDefForMap(mapId);
      const tiles = getGalleryWingTiles(mapId);
      const artworks = getGalleryWingArtworks(mapId);

      // Left Return Doorway to Central GPD Top Skill Hall
      list.push({
        id: 'gallery_sub_exit_left',
        kind: 'gallery_sub_exit_left',
        mapId,
        wingDef: wing,
        name: triScene(
          mvp ? '🚪 返回 GPD Top Skill 主厅' : '🚪 返回知识画廊大厅',
          '🚪 Return to GPD Top Skill Hall',
          '🚪 GPD Top Skill ホールへ戻る',
          curLang
        ),
        sprite: 'prop_beacon',
        x: 0.036,
        y: 0.720,
        r: 0.088,
        standX: 0.088,
        standY: 0.720,
        interactionRadius: 0.105,
        priority: 6,
        promptLabel: triScene(
          mvp ? '🚪 返回 GPD Top Skill 主厅 · 点我返回' : '🚪 返回知识画廊大厅 · 点我返回',
          '🚪 Return to GPD Top Skill Hall · Click',
          '🚪 GPD Top Skill ホールへ戻る・クリック',
          curLang
        ),
      });

      // Recessed Oversized Museum Wall Artworks (exact normalized positions `0.135, 0.378, 0.622, 0.865` per tile!)
      const maxSlots = Math.min(artworks.length, tiles * 4);
      for (let idx = 0; idx < maxSlots; idx++) {
        const it = artworks[idx];
        const tileIdx = Math.floor(idx / 4);
        const slotIdx = idx % 4;
        const ax = (tileIdx + GALLERY_TILE_SLOTS[slotIdx]) / tiles;
        const rating = Number(it.rating || 4.8).toFixed(1);
        const titleStr = String(it.title || `作品 #${idx + 1}`);
        list.push({
          id: `gallery_art_${mapId}_${it.id || idx}`,
          kind: 'gallery_museum_artwork',
          mapId,
          wingDef: wing,
          artworkItem: it,
          item: it,
          tileIdx,
          slotIdx,
          name: `🖼️《${titleStr}》`,
          sprite: 'portrait_curator',
          x: ax,
          y: 0.330,
          artY: 0.330,
          standX: ax,
          standY: 0.615,
          r: 0.110,
          interactionRadius: 0.145,
          priority: 5,
          promptLabel: triScene(
            `🖼️《${titleStr}》★${rating} · 点我查看 / 复用`,
            `🖼️ "${titleStr}" ★${rating} · Click to View & Reuse`,
            `🖼️『${titleStr}』★${rating}・詳細 / 再利用`,
            curLang
          ),
        });
      }
    } else if (mapId === 'gacha_hall') {
      list.push({
        id: 'gacha_summon_altar',
        kind: 'gacha_summon_altar',
        mapId: 'gacha_hall',
        name: triScene('🎰 中央星盘抽卡池', '🎰 Center Astrolabe Gacha Pool', '🎰 中央天球儀ガチャプール', curLang),
        sprite: 'prop_beacon',
        x: 0.500,
        y: 0.500,
        r: 0.145,
        standX: 0.500,
        standY: 0.735,
        interactionRadius: 0.255,
        priority: 8,
        promptLabel: triScene(
          '🎰 星盘抽卡池 · 点击或按 [E] 抽卡（直抽多品类5★SSR萌宠/华服）',
          '🎰 Starlight Gacha Pool · Click or [E] to Pull (5★ Pets & Outfits)',
          '🎰 星盤ガチャプール・クリック / [E] でガチャ（5★ペット・衣装）',
          curLang
        ),
      });

      list.push({
        id: 'gacha_outfit_stage',
        kind: 'gacha_outfit_stage',
        mapId: 'gacha_hall',
        name: triScene('👑 5★ 传说华服试穿展台', '👑 5★ SSR Legendary Outfit Stage', '👑 5★ 伝説衣装プレビューステージ', curLang),
        sprite: 'char_stylist',
        x: 0.225,
        y: 0.360,
        r: 0.118,
        standX: 0.330,
        standY: 0.500,
        interactionRadius: 0.185,
        priority: 6,
        promptLabel: triScene(
          '👑 传说级流光六翼/御剑/星盘/虹翼华服展台 · 点击或按 [E] 试穿',
          '👑 5★ SSR Legendary Outfit Stage · Click or [E] to Preview',
          '👑 5★ 伝説衣装ステージ・クリック / [E] で試着',
          curLang
        ),
      });
    }

    // Clickable Autonomous Garden AI Pet ONLY in `neighbor` (never follows player into indoor/hall maps!)
    if (mapId === 'neighbor' && !list.some(e => e.id === 'custom_ai_pet')) {
      const gardenPet = resolveCustomPetState(ds, st);
      const curDeptMeta = getActiveNeighborDeptMeta(ds, st);
      const petAI = global.OasisModules && global.OasisModules.PetGardenAI;
      if (gardenPet && petAI && petAI.shouldShowOnMap('neighbor', curDeptMeta?.id, gardenPet)) {
        const petSt = petAI.getStatus();
        const pEmoji = gardenPet.emoji || '🐾';
        const pName = gardenPet.name || 'AI灵宠';
        const cpx = Number.isFinite(petSt?.x) ? petSt.x : 0.482;
        const cpy = Number.isFinite(petSt?.y) ? petSt.y : 0.355;
        list.push({
          id: 'custom_ai_pet',
          kind: 'custom_ai_pet',
          mapId: 'neighbor',
          name: `${pEmoji} ${pName}`,
          labelZh: `${pEmoji} ${pName}`,
          sprite: resolveCustomPetSpriteKey(gardenPet),
          customPet: gardenPet,
          x: cpx,
          y: cpy,
          r: 0.055,
          standX: cpx,
          standY: cpy,
          interactionRadius: 0,
          noKeyboardPrompt: true,
          priority: 0,
          promptLabel: triScene(
            `🐾 点我派灵宠去偷Skill (${pEmoji}${pName})`,
            `🐾 ${pEmoji} ${pName} · Click to Manage Pet Steal`,
            `🐾 ${pEmoji} ${pName}・クリックでペットSkill採取管理`,
            curLang
          ),
        });
      }
    }

    if (mapId === 'neighbor') {
      const curDeptForPets = getActiveNeighborDeptMeta(ds, st);
      const peerPetsNb = global.OasisModules?.LiveCoop?.getLivePeerPetsForMap?.('neighbor', curDeptForPets?.id) || [];
      if (Array.isArray(peerPetsNb)) {
        peerPetsNb.forEach(pp => {
          if (!pp || !pp.pet || !pp.peerId) return;
          const ppx = Number.isFinite(Number(pp.x)) ? Number(pp.x) : 0.48;
          const ppy = Number.isFinite(Number(pp.y)) ? Number(pp.y) : 0.42;
          const pEmoji = pp.pet.emoji || '🐾';
          const pName = pp.pet.name || '灵宠';
          const ownerShort = pp.ownerShortName || pp.ownerName || '队友';
          list.push({
            id: `live_peer_pet_${pp.peerId}`,
            kind: 'live_peer_pet',
            mapId: 'neighbor',
            peerId: pp.peerId,
            peerPetData: pp,
            name: `${pEmoji} ${pName} (${ownerShort})`,
            x: ppx,
            y: ppy,
            r: 0.050,
            standX: ppx,
            standY: ppy,
            interactionRadius: 0,
            noKeyboardPrompt: true,
            priority: 0,
            promptLabel: `🐾【${ownerShort}】的灵宠 ${pEmoji}${pName}`,
          });
        });
      }
    }

    // Recalled Following Pet Hover/Click Entity across ALL maps (no default label, opens Pet Dashboard on click!)
    const recalledFollowPet = resolveCustomPetState(ds, st);
    if (recalledFollowPet && global.OasisModules?.PetGardenAI?.isFollowingPlayer?.()) {
      const followSide = player.facing >= 0 ? -1 : 1;
      const fx = Math.max(0.05, Math.min(0.95, player.x + followSide * 0.042));
      const fy = Math.max(0.14, Math.min(0.94, player.y + 0.012));
      const pEmoji = recalledFollowPet.emoji || '🐾';
      const pName = recalledFollowPet.name || 'AI灵宠';
      list.push({
        id: 'recalled_custom_ai_pet',
        kind: 'custom_ai_pet',
        mapId,
        name: `${pEmoji} ${pName}`,
        customPet: recalledFollowPet,
        x: fx,
        y: fy,
        r: 0.048,
        standX: fx,
        standY: fy,
        interactionRadius: 0,
        noKeyboardPrompt: true,
        priority: 0,
        promptLabel: triScene(
          `🐾 ${pEmoji} ${pName} · 点我打开灵宠看板`,
          `🐾 ${pEmoji} ${pName} · Following · Click Dashboard`,
          `🐾 ${pEmoji} ${pName}・ペットボードを開く`,
          curLang
        ),
      });
    }

    // Interactive Live Co-op Teammate Entities across ALL public maps (hidden in private BP Healing Temple; filtered by countryWing in MVP studio!)
    const rawLivePeers = (mapId === 'sanctuary' && sanctuaryMode === 'bp_healing')
      ? []
      : (global.OasisModules?.LiveCoop?.getLivePeersForMap?.(mapId) || []);
    const livePeers = (mapId === 'studio' && mvp && Array.isArray(rawLivePeers))
      ? rawLivePeers.filter(lp => lp && normalizeCountryWing(lp.countryWing || 'cn') === curCountryWing)
      : rawLivePeers;
    if (Array.isArray(livePeers)) {
      for (let i = 0; i < livePeers.length; i++) {
        const lp = livePeers[i];
        if (!lp || !lp.peerId) continue;
        const px = Number.isFinite(lp.displayX) ? lp.displayX : Number(lp.x);
        const py = Number.isFinite(lp.displayY) ? lp.displayY : Number(lp.y);
        if (!Number.isFinite(px) || !Number.isFinite(py)) continue;
        const pName = lp.displayName || lp.anonName || '绿洲队友';
        const isFr = Boolean(lp.isFriend || global.OasisModules?.LiveCoop?.isLiveFriend?.(lp.peerId));
        list.push({
          id: `live_peer_${lp.peerId}`,
          kind: 'live_peer',
          mapId,
          peerId: lp.peerId,
          peerData: lp,
          name: isFr ? `💛 ${pName}` : `✨ ${pName}`,
          x: px,
          y: py,
          r: 0.058,
          standX: px > 0.5 ? Math.max(0.08, px - 0.048) : Math.min(0.92, px + 0.048),
          standY: Math.min(0.90, py + 0.014),
          interactionRadius: 0.092,
          priority: 5,
          promptLabel: isFr
            ? triScene(
              `💛 好友【${pName}】· 点击或按 [E] 聊天 / 送拉茶`,
              `💛 Friend [${pName}] · Click or [E] to Chat / Gift`,
              `💛 フレンド【${pName}】・クリック / [E] でチャット`,
              curLang
            )
            : triScene(
              `✨ 队友【${pName}】· 点击或按 [E] 聊天加好友`,
              `✨ Teammate [${pName}] · Click or [E] to Chat`,
              `✨ 仲間【${pName}】・クリック / [E] で挨拶`,
              curLang
            ),
        });
      }
    }

    if (frameTickId > 0) {
      cachedEntitiesFrameId = frameTickId;
      cachedEntitiesMapKey = cacheKey;
      cachedEntitiesList = list;
    }
    return list;
  }

  function findNearestProximityEntity(mapId) {
    const entities = getEntitiesForMap(mapId);
    const xScale = getMapWorldWidth(mapId) / MAP_W;
    const yScale = getMapWorldHeight(mapId) / MAP_H;
    let best = null;
    let bestScore = Infinity;

    for (const ent of entities) {
      if (ent.noKeyboardPrompt || ent.kind === 'custom_ai_pet' || ent.kind === 'live_peer_pet' || !(ent.interactionRadius > 0)) continue;
      if (ent.kind === 'gallery_top_showcase') {
        // Reveal full work title in proximity prompt strictly within normalized dist < 0.14 around pedestal or stand spot!
        const dTop = Math.min(
          Math.hypot((player.x - ent.x) * xScale, (player.y - ent.y) * yScale),
          Math.hypot((player.x - (ent.standX ?? ent.x)) * xScale, (player.y - (ent.standY ?? ent.y)) * yScale)
        );
        if (dTop <= ent.interactionRadius) {
          const score = dTop - (ent.priority || 1) * 0.013;
          if (score < bestScore) {
            bestScore = score;
            best = ent;
          }
        }
        continue;
      }
      const refX = ent.kind === 'gallery_museum_artwork' ? (ent.standX ?? ent.x) : ent.x;
      const refY = ent.kind === 'gallery_museum_artwork' ? (ent.standY ?? ent.y) : ent.y;
      let d = Math.hypot((player.x - refX) * xScale, (player.y - refY) * yScale);
      if (Number.isFinite(ent.standX) && Number.isFinite(ent.standY) && ent.kind !== 'gallery_museum_artwork') {
        d = Math.min(d, Math.hypot((player.x - ent.standX) * xScale, (player.y - ent.standY) * yScale));
      }
      if (d <= ent.interactionRadius) {
        const score = d - (ent.priority || 1) * 0.013;
        if (score < bestScore) {
          bestScore = score;
          best = ent;
        }
      }
    }
    return best;
  }

  const GACHA_DEMO_VARIANTS = Object.freeze(['capybara', 'corgi_crit', 'tehtaric']);
  let gachaDemoVariantIdx = 0;
  const SSR_LEGENDARY_PREVIEW_OUTFITS = [
    { id: 'outfit_091', nameZh: '苍穹星神·六翼圣辉礼装', nameEn: 'Seraphic 6-Wing Regalia' },
    { id: 'outfit_096', nameZh: '暗夜君王·黑闪咒力披风', nameEn: 'Abyssal Black-Flash Monarch Cloak' },
    { id: 'outfit_101', nameZh: '九天剑仙·御剑流光霓裳', nameEn: 'Immortal Spirit-Sword Robes' },
    { id: 'outfit_107', nameZh: '赛博神明·霓虹浮游炮战甲', nameEn: 'Cyber Deity Neon Funnel Armor' },
  ];
  let previewLegendaryOutfitIdx = -1;
  let previewLegendaryOutfitId = '';

  function triggerEntityInteraction(entity) {
    if (!entity) return false;
    const st = getState();
    if (!isGoldenGuideActionPermitted({ type: 'entity', mapId: st?.currentMap || 'studio', entity, entityId: entity.id, entityKind: entity.kind })) {
      return false;
    }
    pendingInteractEntity = null;
    player.waypoints = [];
    player.onArrive = null;
    if (Math.abs(entity.x - player.x) > 0.005) {
      player.facing = entity.x >= player.x ? 1 : -1;
    }

    if (entity.kind === 'gacha_summon_altar') {
      try { global.OasisGoldenGuide?.notifyAction?.('gacha_summon_altar', { mapId: 'gacha_hall' }); } catch (_) {}
      try { global.OasisGoldenGuide?.onStepAction?.('step_summon_or_explore'); } catch (_) {}
      const gc = global.OasisModules?.GachaCinema || global.OasisGachaCinema;
      if (gc && typeof gc.openModal === 'function') {
        gc.openModal();
        return true;
      }
      if (gc && typeof gc.openHallModal === 'function') {
        gc.openHallModal();
        return true;
      }
      if (global.DioramaEconomy && typeof global.DioramaEconomy.openGachaHall === 'function') {
        global.DioramaEconomy.openGachaHall();
        return true;
      }
      spawnFloatText(entity.x, Math.max(0.12, entity.y - 0.10), '🎰 星盘祈愿池正在汇聚星光…', '#fde047');
      return true;
    }

    if (entity.kind === 'gacha_outfit_stage') {
      previewLegendaryOutfitIdx = (previewLegendaryOutfitIdx + 1) % SSR_LEGENDARY_PREVIEW_OUTFITS.length;
      const picked = SSR_LEGENDARY_PREVIEW_OUTFITS[previewLegendaryOutfitIdx];
      previewLegendaryOutfitId = picked.id;
      spawnGachaConfettiBurst(player.x, player.y);
      spawnFloatText(
        player.x,
        Math.max(0.12, player.y - 0.12),
        triScene(`👑 试穿 5★ 神装：${picked.nameZh}`, `👑 Previewing 5★: ${picked.nameEn}`, `👑 5★ 試着：${picked.nameZh}`),
        '#fde047'
      );
      if (previewLegendaryOutfitIdx === SSR_LEGENDARY_PREVIEW_OUTFITS.length - 1) {
        openSelfWardrobe({ highlightOutfitId: picked.id });
      }
      return true;
    }

    if (entity.kind === 'gacha_return_studio') {
      switchScene('studio', { x: 0.875, y: 0.515 }, { viaPortal: true });
      return true;
    }

    if (entity.kind === 'my_desk' && st && !st.seatedAtDesk && !st.astral) {
      return goSitAtMyDesk();
    }

    if (entity.kind === 'studio_country_wing_kiosk') {
      openCountryWingPickerSafe();
      return true;
    }

    if (entity.kind === 'sanctuary_bp_guardian') {
      if (sanctuaryMode !== 'bp_healing') {
        setOasisSanctuaryMode('bp_healing', { closePicker: true });
      }
      if (global.OasisDialogue && typeof global.OasisDialogue.openWorldTreeDialogue === 'function') {
        global.OasisDialogue.openWorldTreeDialogue({ initialTab: 'compose', privateMode: true, bpHealingMode: true });
        return true;
      }
      if (global.OasisDialogue && typeof global.OasisDialogue.openForEntity === 'function') {
        global.OasisDialogue.openForEntity(entity);
        return true;
      }
      return true;
    }

    if (entity.kind === 'courtyard_board') {
      const wId = getCountryWingMeta(null, st).id;
      if (global.OasisCourtyardMoments && typeof global.OasisCourtyardMoments.open === 'function') {
        global.OasisCourtyardMoments.open({ wing: wId });
        return true;
      }
      spawnFloatText(entity.x, Math.max(0.10, entity.y - 0.08), triScene('📸 匿名朋友圈看板加载中…', '📸 Loading Moments Board…', '📸 掲示板を読み込み中…'), '#fde047');
      return true;
    }

    if (entity.kind === 'courtyard_gramophone') {
      const wId = entity.wingId || getCountryWingMeta(null, st).id;
      if (global.OasisBgmEngine) {
        if (typeof global.OasisBgmEngine.openVinylJukeboxModal === 'function') {
          global.OasisBgmEngine.openVinylJukeboxModal(wId);
          return true;
        }
        if (typeof global.OasisBgmEngine.openJukeboxModal === 'function') {
          global.OasisBgmEngine.openJukeboxModal(wId);
          return true;
        }
      }
      spawnFloatText(entity.x, Math.max(0.10, entity.y - 0.08), triScene('🎵 庭院唱片机准备就绪…', '🎵 Vinyl Gramophone Ready…', '🎵 蓄音機を準備中…'), '#fde68a');
      return true;
    }

    if (entity.kind === 'courtyard_cameo') {
      const wId = entity.wingId || getCountryWingMeta(null, st).id;
      if (global.OasisCourtyardCameos && typeof global.OasisCourtyardCameos.openDialogue === 'function') {
        global.OasisCourtyardCameos.openDialogue(wId);
        return true;
      }
      return true;
    }

    if (entity.kind === 'sunlight_board') {
      if (sanctuaryMode !== 'tree') {
        setOasisSanctuaryMode('tree', { closePicker: true, silent: true });
      }
      if (global.OasisDialogue && typeof global.OasisDialogue.openWorldTreeDialogue === 'function') {
        global.OasisDialogue.openWorldTreeDialogue({ initialTab: 'announce' });
        return true;
      }
      if (global.OasisDialogue && typeof global.OasisDialogue.openSanctuaryLeaderBoard === 'function') {
        global.OasisDialogue.openSanctuaryLeaderBoard(entity);
        return true;
      }
      if (global.OasisDialogue && typeof global.OasisDialogue.openForEntity === 'function') {
        global.OasisDialogue.openForEntity(entity);
        return true;
      }
      return true;
    }

    if (entity.kind === 'gallery_ambient_pedestal') {
      const targetWingMap = entity.targetMap || 'gallery_architect';
      switchScene(targetWingMap, { x: 0.175, y: 0.740 }, { viaPortal: true });
      return true;
    }

    if (entity.kind === 'studio_pizza_door') {
      switchScene('pizza_kitchen', { x: 0.500, y: 0.740 }, { viaPortal: true });
      return true;
    }

    if (entity.kind === 'studio_fashion_board') {
      if (global.OasisModules?.CreativeForgeSocial && typeof global.OasisModules.CreativeForgeSocial.openFashionLeaderboardModal === 'function') {
        global.OasisModules.CreativeForgeSocial.openFashionLeaderboardModal();
        return true;
      }
      spawnFloatText(entity.x, Math.max(0.10, entity.y - 0.08), '🏆 工区穿搭颜值榜加载中…', '#fde047');
      return true;
    }

    if (entity.kind === 'pizza_brick_oven') {
      if (global.OasisModules?.PizzaKitchen && typeof global.OasisModules.PizzaKitchen.openOvenModal === 'function') {
        global.OasisModules.PizzaKitchen.openOvenModal();
        return true;
      }
      spawnFloatText(entity.x, Math.max(0.10, entity.y - 0.08), '🔥 砖窑披萨烤箱正在预热中…', '#fb923c');
      return true;
    }

    if (entity.kind === 'pizza_dough_station') {
      if (global.OasisModules?.PizzaKitchen && typeof global.OasisModules.PizzaKitchen.openOvenModal === 'function') {
        global.OasisModules.PizzaKitchen.openOvenModal({ roleHint: 'Architect' });
        return true;
      }
      spawnFloatText(entity.x, Math.max(0.10, entity.y - 0.08), '🥖 研发揉面台准备就绪…', '#fde68a');
      return true;
    }

    if (entity.kind === 'pizza_topping_bar') {
      if (global.OasisModules?.PizzaKitchen && typeof global.OasisModules.PizzaKitchen.openOvenModal === 'function') {
        global.OasisModules.PizzaKitchen.openOvenModal({ roleHint: 'ProdBuilder' });
        return true;
      }
      spawnFloatText(entity.x, Math.max(0.10, entity.y - 0.08), '🍅 产品&业务配料吧准备就绪…', '#fb7185');
      return true;
    }

    if (entity.kind === 'pizza_exit_south') {
      switchScene('studio', { x: 0.790, y: 0.300 }, { viaPortal: true });
      return true;
    }

    if (entity.kind === 'workshop_egg_hatchery') {
      if (global.OasisModules?.CreativeForgeSocial && typeof global.OasisModules.CreativeForgeSocial.openPetFusionModal === 'function') {
        global.OasisModules.CreativeForgeSocial.openPetFusionModal();
        return true;
      }
      spawnFloatText(entity.x, Math.max(0.10, entity.y - 0.08), '🥚 灵宠融合孵蛋巢正在暖窝…', '#fde047');
      return true;
    }

    if (entity.kind === 'neighbor_pet_duel' || entity.kind === 'neighbor_guardian_pet') {
      const ds = getDS();
      const targetDeptId = entity.deptId || st?.activeNeighborDeptId || 'dept_search';
      const deptMeta = getActiveNeighborDeptMeta(ds, st);
      const econDept = global.DioramaEconomy?.getNeighborDeptById?.(targetDeptId) || null;
      const isDeptStolen = Boolean(econDept?.stolen);
      const petAI = global.OasisModules && global.OasisModules.PetGardenAI;
      if (petAI && typeof petAI.launchCrossDeptPetClash === 'function') {
        petAI.launchCrossDeptPetClash({
          targetDeptId,
          deptId: targetDeptId,
          deptName: entity.deptName || deptMeta?.deptName || '友军部门',
          deptFlag: entity.deptFlag || deptMeta?.flag || '🏡',
          defenderOverride: entity.guardian || null,
          isFriendlyRematch: isDeptStolen,
          onResolved: (res) => {
            if (!isDeptStolen && res && (res.won === true || res.outcome === 'win')) {
              if (global.DioramaEconomy && typeof global.DioramaEconomy.stealNeighborCrop === 'function') {
                try { global.DioramaEconomy.stealNeighborCrop(targetDeptId); } catch (_) {}
              }
            }
          },
        });
        return true;
      }
    }

    if (entity.kind === 'gallery_top_showcase' || entity.kind === 'gallery_museum_artwork') {
      openGalleryArtworkDetailSafe(entity.artworkItem || entity.item);
      return true;
    }

    if (entity.kind === 'gallery_wing_door') {
      const targetWingMap = entity.targetMap || 'gallery_architect';
      switchScene(targetWingMap, { x: 0.175, y: 0.740 }, { viaPortal: true });
      return true;
    }

    if (entity.kind === 'gallery_sub_exit_left') {
      const wing = entity.wingDef || getGalleryWingDefForMap(st?.currentMap);
      switchScene('gallery', { x: wing.standX || 0.500, y: wing.standY || 0.500 }, { viaPortal: true });
      return true;
    }

    if (entity.kind === 'jukebox_station') {
      if (global.OasisModules?.OfficeJukebox && typeof global.OasisModules.OfficeJukebox.openModal === 'function') {
        global.OasisModules.OfficeJukebox.openModal('queue');
        return true;
      }
      spawnFloatText(entity.x, Math.max(0.10, entity.y - 0.08), '🎵 点歌台正在热身中…', '#fde047');
      return true;
    }

    if (entity.kind === 'studio_gacha_portal') {
      switchScene('gacha', { x: 0.50, y: 0.72 }, { viaPortal: true });
      return true;
    }

    if (entity.kind === 'gacha_altar') {
      if (global.DioramaEconomy && typeof global.DioramaEconomy.openGachaHall === 'function') {
        global.DioramaEconomy.openGachaHall();
        return true;
      }
      if (global.OasisModules?.GachaCinema && typeof global.OasisModules.GachaCinema.openHallModal === 'function') {
        global.OasisModules.GachaCinema.openHallModal();
        return true;
      }
      spawnFloatText(entity.x, Math.max(0.10, entity.y - 0.08), '🌠 星穹祈愿殿正在汇聚星光…', '#fde047');
      return true;
    }

    if (entity.kind === 'gacha_exit_south') {
      switchScene('studio', { x: 0.600, y: 0.800 }, { viaPortal: true });
      return true;
    }

    if (entity.kind === 'gacha_preview_left') {
      const variant = GACHA_DEMO_VARIANTS[gachaDemoVariantIdx % GACHA_DEMO_VARIANTS.length];
      gachaDemoVariantIdx = (gachaDemoVariantIdx + 1) % GACHA_DEMO_VARIANTS.length;
      if (global.OasisModules?.GachaCinema && typeof global.OasisModules.GachaCinema.playDemoVariant === 'function') {
        global.OasisModules.GachaCinema.playDemoVariant(variant);
        return true;
      }
      if (global.OasisModules?.GachaCinema && typeof global.OasisModules.GachaCinema.openHallModal === 'function') {
        global.OasisModules.GachaCinema.openHallModal();
        return true;
      }
      spawnFloatText(entity.x, Math.max(0.12, entity.y - 0.08), `🎬 试看 5★ 大片 (${variant})`, '#c084fc');
      return true;
    }

    if (entity.kind === 'teleport_waypoint') {
      openTeleportWaypointGuideMap();
      return true;
    }

    if (entity.kind === 'farm_walk_prev' || entity.kind === 'neighbor_bridge_prev') {
      const zCur = getActiveSkillGardenZone(getDS(), st);
      const adj = getAdjacentSkillGardenMaps(zCur.gardenMap);
      enterSkillGarden(zCur.roleZone, entity.gardenMap || adj.prevMap.id, { viaPortal: false });
      return true;
    }
    if (entity.kind === 'farm_walk_next' || entity.kind === 'neighbor_bridge_next') {
      const zCur = getActiveSkillGardenZone(getDS(), st);
      const adj = getAdjacentSkillGardenMaps(zCur.gardenMap);
      enterSkillGarden(zCur.roleZone, entity.gardenMap || adj.nextMap.id, { viaPortal: false });
      return true;
    }

    if (entity.kind === 'neighbor_storefront') {
      const targetDeptId = entity.deptId || st?.activeNeighborDeptId || 'dept_search';
      if (global.OasisDialogue && typeof global.OasisDialogue.openForEntity === 'function') {
        global.OasisDialogue.openForEntity({
          id: `neighbor_plot_${targetDeptId}_0`,
          kind: 'neighbor_plot',
          mapId: 'neighbor',
          deptId: targetDeptId,
        });
        return true;
      }
      if (global.DioramaEconomy && typeof global.DioramaEconomy.openNeighborDialogue === 'function') {
        global.DioramaEconomy.openNeighborDialogue(targetDeptId);
        return true;
      }
      return true;
    }

    if (entity.kind === 'neighbor_plot' && st && Number.isInteger(entity.plotIdx)) {
      st.lastFocusedNeighborPlotIdx = entity.plotIdx;
      const targetDeptId = entity.deptId || st.activeNeighborDeptId || 'dept_search';
      const econDept = global.DioramaEconomy?.getNeighborDeptById?.(targetDeptId) || null;
      const isDeptStolen = Boolean(econDept?.stolen);
      const petAI = global.OasisModules && global.OasisModules.PetGardenAI;
      if (entity.cropWork && !isDeptStolen && petAI) {
        const deptMeta = getActiveNeighborDeptMeta(getDS(), st);
        if (typeof petAI.attemptNeighborSkillRaid === 'function') {
          petAI.attemptNeighborSkillRaid({
            deptId: targetDeptId,
            targetDeptId,
            plotIdx: entity.plotIdx,
            skillWork: entity.cropWork,
            deptName: deptMeta?.deptName || '友军部门',
            deptFlag: deptMeta?.flag || '🏡',
            onComplete: (res) => {
              if (res && (res.won === true || res.stealth === true || res.outcome === 'win' || res.outcome === 'stealth')) {
                if (global.DioramaEconomy && typeof global.DioramaEconomy.stealNeighborCrop === 'function') {
                  try { global.DioramaEconomy.stealNeighborCrop(targetDeptId); } catch (_) {}
                }
              }
            },
          });
          return true;
        }
        if (typeof petAI.launchCrossDeptPetClash === 'function') {
          petAI.launchCrossDeptPetClash({
            targetDeptId,
            deptId: targetDeptId,
            deptName: deptMeta?.deptName || '友军部门',
            deptFlag: deptMeta?.flag || '🏡',
            onResolved: (res) => {
              if (res && (res.won === true || res.outcome === 'win')) {
                if (global.DioramaEconomy && typeof global.DioramaEconomy.stealNeighborCrop === 'function') {
                  try { global.DioramaEconomy.stealNeighborCrop(targetDeptId); } catch (_) {}
                }
              }
              if (global.OasisDialogue && typeof global.OasisDialogue.openForEntity === 'function') {
                global.OasisDialogue.openForEntity(entity);
              }
            },
          });
          return true;
        }
      }
    }

    if (entity.kind === 'live_peer') {
      global.OasisModules?.LiveCoop?.openLivePeerInteractModal?.(entity.peerData || entity.peerId);
      return true;
    }

    if (entity.kind === 'live_peer_pet') {
      const pp = entity.peerPetData || {};
      const ownerName = pp.ownerName || pp.ownerShortName || '绿洲队友';
      const petEmoji = (pp.pet && pp.pet.emoji) || '🐾';
      const petName = (pp.pet && pp.pet.name) || '灵宠';
      spawnFloatText(
        entity.x,
        Math.max(0.12, entity.y - 0.08),
        `🐾 这是队友【${ownerName}】的灵宠【${petEmoji}${petName}】！`,
        (pp.pet && pp.pet.auraHex) || '#fde047'
      );
      global.OasisModules?.LiveCoop?.openLivePeerInteractModal?.(entity.peerId || pp.peerId);
      return true;
    }

    if (entity.kind === 'zone_corridor') {
      if (global.OasisModules && global.OasisModules.OfficeZones && typeof global.OasisModules.OfficeZones.toggleZone === 'function') {
        lastDeptBridgeStamp = performance.now();
        player.x = 0.348;
        player.y = 0.268;
        player.waypoints = [];
        if (st && st.playerPos) { st.playerPos.x = 0.348; st.playerPos.y = 0.268; }
        global.OasisModules.OfficeZones.toggleZone({ viaCorridor: true });
        return true;
      }
    }

    if (entity.kind === 'leader_board') {
      if (global.OasisDialogue && typeof global.OasisDialogue.openSanctuaryLeaderBoard === 'function') {
        global.OasisDialogue.openSanctuaryLeaderBoard(entity);
        return true;
      }
      openFallbackSanctuaryLeaderBoardModal();
      return true;
    }

    if (entity.kind === 'extra_showcase') {
      if (global.DioramaEconomy && typeof global.DioramaEconomy.openWanderingMerchantDialogue === 'function') {
        global.DioramaEconomy.openWanderingMerchantDialogue('ai_works');
        return true;
      }
      if (global.OasisDialogue && typeof global.OasisDialogue.openForEntity === 'function') {
        global.OasisDialogue.openForEntity({ id: 'wandering_merchant', kind: 'wandering_merchant', tab: 'ai_works' });
        return true;
      }
      return true;
    }

    if (entity.kind === 'custom_ai_pet') {
      const petAI = global.OasisModules && global.OasisModules.PetGardenAI;
      if (petAI && typeof petAI.openPetDashboard === 'function') {
        petAI.openPetDashboard();
        return true;
      }
    }

    if (entity.kind === 'pet_guide') {
      pet.mode = 'greet_sit';
      pet.waypoints = [];
      pet.facing = player.x >= pet.x ? 1 : -1;
      const ds = getDS();
      if (ds && typeof ds.markPetGreeted === 'function') {
        try { ds.markPetGreeted(); } catch (_) {}
      }
    }

    // Direct 1-Click Open World Tree Compose Modal (Coin-toss VFX fires upon actual submission in rpg_dialogue.js!)
    if (entity.kind === 'world_tree') {
      setSanctuaryPrivacyMode(false);
      if (global.OasisDialogue && typeof global.OasisDialogue.openWorldTreeDialogue === 'function') {
        global.OasisDialogue.openWorldTreeDialogue({ initialTab: 'compose', privateMode: false });
        return true;
      }
      if (global.OasisDialogue && typeof global.OasisDialogue.openForEntity === 'function') {
        global.OasisDialogue.openForEntity(entity);
        return true;
      }
      return true;
    }

    // In-Place Quick Interaction (Harvest Mature Plot / Pet Clash)
    if (global.OasisModules && global.OasisModules.QuickInteract && typeof global.OasisModules.QuickInteract.tryQuickInteract === 'function') {
      const handledInPlace = global.OasisModules.QuickInteract.tryQuickInteract(entity, {
        spawnFloatText,
        spawnGachaConfettiBurst,
        dioramaState: getDS(),
        dioramaEconomy: global.DioramaEconomy,
        state: getState(),
      });
      if (handledInPlace) return true;
    }

    if (entity && (entity.kind === 'palace_mall' || String(entity.id || '').startsWith('palace_'))) {
      if (global.DioramaEconomy && typeof global.DioramaEconomy.openGachaStoreModal === 'function') {
        global.DioramaEconomy.openGachaStoreModal({
          category: entity.storeCategory || entity.storeTab || 'all',
          tab: entity.storeTab || entity.storeCategory || 'all',
          landmarkId: entity.id,
        });
        return true;
      }
    }

    if (global.OasisDialogue && typeof global.OasisDialogue.openForEntity === 'function') {
      global.OasisDialogue.openForEntity(entity);
      return true;
    }
    return false;
  }

  function resolveStudioOwnDeskSpawn(ds, st) {
    const myDesk = getMyAssignedDesk(ds, st);
    const seat = getDeskVisualSeat(myDesk);
    return { x: seat.x, y: seat.y, seatAtDesk: true };
  }

  function findNearestProximityPortal(mapId) {
    const ds = getDS();
    const mapMeta = ds && ds.MAPS ? ds.MAPS[mapId] : null;
    if (!mapMeta || !Array.isArray(mapMeta.portals) || mapMeta.portals.length === 0) return null;
    const xScale = getMapWorldWidth(mapId) / MAP_W;
    const yScale = getMapWorldHeight(mapId) / MAP_H;
    let best = null;
    let bestDist = Infinity;
    for (const portal of mapMeta.portals) {
      const refX = Number.isFinite(portal.standX) ? portal.standX : portal.x;
      const refY = Number.isFinite(portal.standY) ? portal.standY : portal.y;
      const dPortal = Math.min(
        Math.hypot((player.x - portal.x) * xScale, (player.y - portal.y) * yScale),
        Math.hypot((player.x - refX) * xScale, (player.y - refY) * yScale)
      );
      const maxR = Math.max(0.145, (portal.r || 0.068) * 1.9);
      if (dPortal <= maxR && dPortal < bestDist) {
        bestDist = dPortal;
        best = portal;
      }
    }
    return best;
  }

  function enterSkillGarden(roleZone, gardenMap, opts = {}) {
    patchV4WorldLayout();
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return false;
    const prevZone = getActiveSkillGardenZone(ds, st);
    const nextRole = (roleZone !== undefined && roleZone !== null && String(roleZone).trim() !== '')
      ? roleZone
      : prevZone.roleZone;
    const nextMap = (gardenMap !== undefined && gardenMap !== null && String(gardenMap).trim() !== '')
      ? gardenMap
      : prevZone.gardenMap;
    if (typeof ds.setSkillGardenZone === 'function') {
      ds.setSkillGardenZone(nextRole, nextMap, { silent: Boolean(opts.silent) });
    } else {
      st.skillRoleZone = nextRole;
      st.skillGardenMap = nextMap;
    }
    const zone = syncSkillGardenMapMeta(ds, st) || getActiveSkillGardenZone(ds, st);
    invalidateEntitiesCache();

    const curMap = st.currentMap || 'studio';
    const wantMap = opts.targetMap === 'neighbor' ? 'neighbor' : 'workshop';
    if ((curMap === 'workshop' || curMap === 'neighbor') && !opts.forceSwitch && (!opts.targetMap || opts.targetMap === curMap)) {
      if (opts.spawn && Number.isFinite(opts.spawn.x) && Number.isFinite(opts.spawn.y)) {
        const cl = clampToMapWalkable(curMap, opts.spawn.x, opts.spawn.y, Boolean(st.astral));
        player.x = cl.x;
        player.y = cl.y;
        player.waypoints = [];
        player.onArrive = null;
        if (st.playerPos) {
          st.playerPos.x = cl.x;
          st.playerPos.y = cl.y;
        }
      }
      lastSkillGardenCtrlSig = '';
      try { syncSkillGardenOverlayUI(); } catch (_) {}
      if (!opts.silent) {
        const curLang = getSceneLang(ds);
        const toast = triScene(
          `🌾 已切换至【${zone.fullLabelZh}】`,
          `🌾 Switched to [${zone.labelEn}]`,
          `🌾 【${zone.labelJa}】へ切替ました`,
          curLang
        );
        spawnFloatText(0.50, 0.19, toast, zone.roleMeta?.accent || '#fde047');
      }
      return true;
    }

    const spawnPt = (opts.spawn && Number.isFinite(opts.spawn.x) && Number.isFinite(opts.spawn.y))
      ? { x: Number(opts.spawn.x), y: Number(opts.spawn.y) }
      : (wantMap === 'neighbor' ? { x: 0.220, y: 0.560 } : { x: 0.500, y: 0.770 });
    return switchScene(wantMap, spawnPt, {
      viaPortal: Boolean(opts.viaPortal),
      force: true,
    });
  }

  function enterPortalCleanly(portal) {
    if (!portal || !portal.to) return false;
    const ds = getDS();
    const st = getState();
    if (!isGoldenGuideActionPermitted({ type: 'portal', mapId: st?.currentMap || 'studio', portal, portalId: portal.id, toMap: portal.to })) {
      return false;
    }
    if (portal.roleZone) {
      return enterSkillGarden(portal.roleZone, portal.gardenMap || null, {
        viaPortal: true,
        spawn: portal.targetSpawn || { x: 0.500, y: 0.770 },
        targetMap: portal.to || 'workshop',
      });
    }
    let tSpawn = portal.targetSpawn || null;
    const extraOpts = { viaPortal: true };
    if (portal.returnToOwnDesk || (portal.to === 'studio' && !tSpawn)) {
      const own = resolveStudioOwnDeskSpawn(ds, st);
      tSpawn = { x: own.x, y: own.y };
      extraOpts.sitAtOwnDesk = true;
    }
    return switchScene(portal.to, tSpawn, extraOpts);
  }

  // --------------------------------------------------------------------------
  // 5. SCENE TRANSITION, PATHING & CORGI PET ESCORT (`leadPlayerWithPet`)
  // --------------------------------------------------------------------------
  function switchScene(toMap, spawnOrOpts, maybeOpts) {
    patchV4WorldLayout();
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return false;

    let spawnPt = null;
    let opts = {};
    if (spawnOrOpts && typeof spawnOrOpts === 'object') {
      if (Number.isFinite(spawnOrOpts.x) && Number.isFinite(spawnOrOpts.y)) {
        spawnPt = { x: Number(spawnOrOpts.x), y: Number(spawnOrOpts.y) };
        if (maybeOpts && typeof maybeOpts === 'object') {
          opts = { ...maybeOpts };
        }
      } else {
        opts = { ...spawnOrOpts, ...(maybeOpts && typeof maybeOpts === 'object' ? maybeOpts : {}) };
        if (opts.spawn && Number.isFinite(opts.spawn.x) && Number.isFinite(opts.spawn.y)) {
          spawnPt = { x: Number(opts.spawn.x), y: Number(opts.spawn.y) };
        }
      }
    } else if (maybeOpts && typeof maybeOpts === 'object') {
      opts = { ...maybeOpts };
      if (opts.spawn && Number.isFinite(opts.spawn.x) && Number.isFinite(opts.spawn.y)) {
        spawnPt = { x: Number(opts.spawn.x), y: Number(opts.spawn.y) };
      }
    }

    // Close any open peer/dialogue overlays cleanly before changing map so modals never leak into the destination scene
    pendingInteractEntity = null;
    try { global.OasisModules?.LiveCoop?.closeLivePeerInteractModal?.(); } catch (_) {}
    try { global.OasisDialogue?.close?.(); } catch (_) {}
    try { global.DioramaUI?.closeCloudvers?.(); } catch (_) {}

    // Seamless legacy redirects (`wardrobe` -> Self Overlay, `bazaar` -> Merchant in `workshop`); `neighbor` is a genuine 6-map archipelago!
    if (toMap === 'wardrobe') {
      openSelfWardrobe();
      return true;
    }

    if (toMap === 'bazaar') {
      return switchScene('workshop', { x: 0.500, y: 0.355 }, opts);
    }

    if (toMap === 'neighbor' && opts?.deptId) {
      const mappedId = LEGACY_NEIGHBOR_ID_MAP[opts.deptId] || opts.deptId;
      const homeFarm = getMyHomeFarmDef(ds, st);
      if (mappedId === homeFarm.deptId || mappedId === 'home') {
        return switchScene('workshop', spawnPt || { x: 0.612, y: 0.312 }, opts);
      }
      const foundFarm = DEPT_FARMS_11.find(f => f.deptId === mappedId);
      if (foundFarm) {
        const nbIdx = Math.max(0, foundFarm.idx === 0 ? 0 : foundFarm.idx - 1);
        st.activeNeighborIdx = nbIdx;
        st.activeNeighborDeptId = foundFarm.deptId;
        if (typeof ds.switchNeighborDept === 'function') {
          try { ds.switchNeighborDept(foundFarm.deptId); } catch (_) {}
        }
        st.activeNeighborIdx = nbIdx;
        st.activeNeighborDeptId = foundFarm.deptId;
      }
    }

    if (!ds.MAPS[toMap]) return false;

    st.activeWorkshopDeptId = 'home';

    if (transition.active && !opts.force) return false;

    const fromMap = st.currentMap;
    if (!opts.force && fromMap === toMap && !spawnPt) return false;

    if (global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function' && global.OasisDialogue.isOpen()) {
      global.OasisDialogue.close('scene_switch');
    }
    if (isCourtyardMomentsOpen() && global.OasisCourtyardMoments && typeof global.OasisCourtyardMoments.close === 'function') {
      global.OasisCourtyardMoments.close('scene_switch');
    }
    if (global.OasisBgmEngine) {
      try {
        if (typeof global.OasisBgmEngine.closeVinylJukeboxModal === 'function') global.OasisBgmEngine.closeVinylJukeboxModal();
        else if (typeof global.OasisBgmEngine.closeJukeboxModal === 'function') global.OasisBgmEngine.closeJukeboxModal();
      } catch (_) {}
    }
    if (global.OasisCourtyardCameos && typeof global.OasisCourtyardCameos.isOpen === 'function' && global.OasisCourtyardCameos.isOpen()) {
      global.OasisCourtyardCameos.closeDialogue();
    }
    try {
      if (global.OasisBgmEngine && typeof global.OasisBgmEngine.setScene === 'function') {
        global.OasisBgmEngine.setScene(toMap, st.countryWing || 'cn');
      }
    } catch (_) {}

    playSceneSfx('portal');

    const destMeta = ds.MAPS[toMap];
    const langNow = typeof ds.getLang === 'function' ? ds.getLang() : 'zh';
    const isEn = langNow === 'en';
    const isJa = langNow === 'ja';
    const i18nMapTitle = (global.OasisI18n && typeof global.OasisI18n.mapTitle === 'function')
      ? global.OasisI18n.mapTitle(toMap)
      : '';
    const rawDestTitle = String(
      (isJa && i18nMapTitle) ? i18nMapTitle : (isEn ? (i18nMapTitle || destMeta.titleEn) : destMeta.titleZh) || ''
    ).trim();
    const destIcon = String(destMeta.icon || '').trim();
    let titleText = destIcon && !rawDestTitle.startsWith(destIcon) ? `${destIcon} ${rawDestTitle}` : rawDestTitle;
    if (toMap === 'workshop' || toMap === 'neighbor') {
      const sgZoneSw = getActiveSkillGardenZone(ds, st);
      titleText = isJa
        ? sgZoneSw.labelJa
        : (isEn ? sgZoneSw.labelEn : sgZoneSw.fullLabelZh);
    } else if (toMap === 'skill_plaza') {
      titleText = triScene('🌾 Skill 菜园广场 · 7 大业务线分区', '🌾 Skill Garden Plaza · 7 Business Lines', '🌾 スキル菜園広場・7事業ライン', langNow);
    } else if (toMap === 'courtyard') {
      const ct = getCourtyardThemeMeta(null, st);
      titleText = isJa
        ? `${ct.flag} ${ct.icon} ${ct.titleJa}`
        : (isEn ? `${ct.flag} ${ct.icon} ${ct.titleEn}` : `${ct.flag} ${ct.icon} ${ct.titleZh}`);
    }

    portalCooldownUntil = performance.now() + 1800;
    player.waypoints = [];
    player.onArrive = null;
    pendingInteractEntity = null;

    let didSwitchState = false;
    const performMidpointSwitch = () => {
      if (didSwitchState) return;
      didSwitchState = true;
      if (toMap !== 'sanctuary') {
        sanctuaryMode = 'tree';
        sanctuaryPrivacyMode = false;
        sanctuaryPrivacyVisual = 0;
        try { closeSanctuaryModePicker(); } catch (_) {}
      } else if (opts.sanctuaryMode === 'bp_healing' || opts.privateMode === true) {
        sanctuaryMode = 'bp_healing';
        sanctuaryPrivacyMode = true;
      } else {
        sanctuaryMode = 'tree';
        sanctuaryPrivacyMode = false;
      }
      if (toMap !== 'studio' && st.seatedAtDesk) {
        st.seatedAtDesk = false;
      }
      if (toMap === 'courtyard') {
        syncCourtyardMapMeta(ds, st);
      } else if (toMap === 'workshop' || toMap === 'neighbor') {
        syncSkillGardenMapMeta(ds, st);
      }
      const portalMatch = fromMap && ds.MAPS[fromMap]
        ? (ds.MAPS[fromMap].portals || []).find(p => p.to === toMap)
        : null;
      const returningFromCourtyard = Boolean(fromMap === 'courtyard' && toMap === 'studio' && opts.viaPortal && !spawnPt);
      const returningFromGachaHall = Boolean(fromMap === 'gacha_hall' && toMap === 'studio' && opts.viaPortal && !spawnPt);
      const wantsOwnDesk = Boolean(
        toMap === 'studio' &&
        !spawnPt &&
        !returningFromCourtyard &&
        !returningFromGachaHall &&
        (opts.sitAtOwnDesk || portalMatch?.returnToOwnDesk || isMvpMode())
      );
      const ctSpawn = toMap === 'courtyard' ? getCourtyardThemeMeta(null, st).defaultSpawn : null;
      const effSpawn = spawnPt
        || (returningFromCourtyard ? { x: 0.145, y: 0.530 } : null)
        || (returningFromGachaHall ? { x: 0.875, y: 0.515 } : null)
        || (wantsOwnDesk ? resolveStudioOwnDeskSpawn(ds, st) : null)
        || ctSpawn
        || (portalMatch && !portalMatch.returnToOwnDesk ? portalMatch.targetSpawn : null)
        || destMeta.defaultSpawn
        || { x: 0.5, y: 0.5 };
      ds.switchMap(toMap, {
        spawn: effSpawn,
        viaPortal: Boolean(opts.viaPortal),
        force: Boolean(opts.force || spawnPt),
      });
      // Guarantee `neighbor` and `gacha_hall` stay on their map even if a legacy switchMap tried redirecting
      if (toMap === 'neighbor' && st.currentMap !== 'neighbor') {
        st.currentMap = 'neighbor';
      }
      if (toMap === 'gacha_hall' && st.currentMap !== 'gacha_hall') {
        st.currentMap = 'gacha_hall';
      }
      if (toMap !== 'gacha_hall' && previewLegendaryOutfitId) {
        previewLegendaryOutfitId = '';
      }
      try { global.OasisGoldenGuide?.onMapChanged?.(toMap, { fromMap }); } catch (_) {}
      st.activeWorkshopDeptId = 'home';
      if (toMap === 'studio' && (wantsOwnDesk || opts.sitAtOwnDesk) && !st.astral) {
        const myDesk = getMyAssignedDesk(ds, st);
        const seat = getDeskVisualSeat(myDesk);
        if (st.playerPos) {
          st.playerPos.x = seat.x;
          st.playerPos.y = seat.y;
        }
        st.seatedAtDesk = true;
      } else if (toMap === 'sanctuary' && sanctuaryMode === 'bp_healing') {
        if (st.playerPos) {
          st.playerPos.x = 0.500;
          st.playerPos.y = 0.600;
        }
      } else if (effSpawn && st.playerPos) {
        const cl = clampToMapWalkable(toMap, effSpawn.x, effSpawn.y, Boolean(st.astral));
        st.playerPos.x = cl.x;
        st.playerPos.y = cl.y;
        if (toMap === 'neighbor') st.playerPos.facing = 1;
      }
      if (toMap === 'neighbor') {
        goose.x = GOOSE_PATROL_LOOP[0].x;
        goose.y = GOOSE_PATROL_LOOP[0].y;
        goose.wpIdx = 1;
        goose.honkCooldown = 1.2;
        const nbArrMeta = getActiveNeighborDeptMeta(ds, st);
        for (let i = floatingTexts.length - 1; i >= 0; i--) {
          const ft = String(floatingTexts[i].text || '');
          if (ft.startsWith('🚩 已抵达【') || ft.startsWith('✨ 已抵达【')) {
            floatingTexts.splice(i, 1);
          }
        }
        const sgArr = getActiveSkillGardenZone(ds, st);
        if (sgArr) {
          spawnFloatText(0.50, 0.20, `✨ 已抵达【${sgArr.fullLabelZh}】`, '#fde047');
        }
        stampNeighborPassportVisit(st.activeNeighborDeptId || 'dept_search');
      }
      invalidateEntitiesCache();
      mapEnteredAtMs = performance.now();
      camera.lastMapId = '';
      if (toMap === 'lighthouse') {
        lighthouseFogClearVisual = 0;
      }
      syncPlayerFromState(true);
      updateCamera(0.016, toMap, true);
      portalCooldownUntil = performance.now() + 1800;
      notifyGalleryMuseumMapChanged(toMap);
      notifyHudUnlockForMap(toMap);
      try { syncSanctuaryOverlayUI(); } catch (_) {}
      try { syncCourtyardOverlayUI(); } catch (_) {}
      try { syncSkillGardenOverlayUI(); } catch (_) {}
      if (
        toMap === 'sanctuary' &&
        !opts.skipPicker &&
        !opts.sanctuaryMode &&
        !global.__oasisSkipSanctuaryPicker &&
        !grandTour.active
      ) {
        setTimeout(() => {
          const curSt = getState();
          const dlgNow = Boolean(global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function' && global.OasisDialogue.isOpen());
          if (curSt && curSt.currentMap === 'sanctuary' && !dlgNow) {
            try { openSanctuaryModePicker(); } catch (_) {}
          }
        }, 280);
      }
    };

    const vfx = global.DioramaVFX;
    const hasVfxTransition = Boolean(vfx && typeof vfx.triggerTransition === 'function');

    lastTransitionStartMs = performance.now();
    mapEnteredAtMs = lastTransitionStartMs;
    transition.active = true;
    transition.elapsed = 0;
    transition.duration = 0.52;
    transition.switched = false;
    transition.title = titleText;
    transition.subtitle = '';
    transition.onMidpoint = performMidpointSwitch;
    transition.delegatedToVfx = false;

    if (hasVfxTransition) {
      try {
        vfx.triggerTransition(fromMap, toMap, titleText, {
          onMidpoint: performMidpointSwitch,
          durationMs: 520,
          subtitle: '',
        });
        transition.delegatedToVfx = Boolean(
          typeof vfx.isTransitioning === 'function' ||
          typeof vfx.renderTransition === 'function' ||
          typeof vfx.render === 'function'
        );
      } catch (_) {
        transition.delegatedToVfx = false;
      }
    }

    return true;
  }

  function walkTo(nx, ny, onArrive, walkOpts = {}) {
    const st = getState();
    const mapId = st ? st.currentMap : 'studio';
    const isAstral = Boolean(st && st.astral);
    if (st && mapId === 'studio' && st.seatedAtDesk && !isAstral && !walkOpts.keepSeatedTarget) {
      performStandFromMyDesk({ stepOut: false });
    }
    const wps = computeMapWaypoints(mapId, player.x, player.y, nx, ny, isAstral);
    player.waypoints = wps;
    player.onArrive = typeof onArrive === 'function' ? onArrive : null;
    if (wps.length > 0) {
      const fin = wps[wps.length - 1];
      player.targetX = fin.x;
      player.targetY = fin.y;
      clickRipples.push({ x: fin.x * getMapWorldWidth(mapId), y: fin.y * getMapWorldHeight(mapId), r: 4, alpha: 0.90 });
    } else {
      player.targetX = null;
      player.targetY = null;
    }
  }

  // Corgi Guide Pet "小绿" True Lead-The-Way Escort (v20.0 5-Map Cardinal Architecture!)
  function leadPlayerWithPet(rawTarget) {
    patchV4WorldLayout();
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return false;

    const rawStr = typeof rawTarget === 'object' && rawTarget
      ? String(rawTarget.cwId || rawTarget.id || rawTarget.deskCode || 'sanctuary')
      : String(rawTarget || 'sanctuary');
    const target = rawStr.trim().toLowerCase();

    if (typeof ds.markPetGreeted === 'function') {
      try { ds.markPetGreeted(); } catch (_) {}
    }

    if (target === 'wardrobe' || target === 'boutique' || target === 'outfit' || target === 'clothes' || target === 'self_avatar') {
      pet.barkBubble = '👗 汪汪！现在随时点击你自己的角色就能随身换 108 套新衣与切换角色啦！';
      pet.barkTimer = 4.2;
      openSelfWardrobe();
      return true;
    }

    if (st.currentMap === 'workshop' && (target === 'friend_kiosk' || target === 'kiosk')) {
      if (getActiveWorkshopDeptId(ds, st) !== 'home') {
        switchWorkshopDepartment('home', { silent: true });
      }
      const kioskIdx = (st.pads || []).findIndex(p => p && p.buildingId === 'friend_kiosk');
      const emptyIdx = (st.pads || []).findIndex(p => !p);
      const padIdx = kioskIdx >= 0 ? kioskIdx : (emptyIdx >= 0 ? emptyIdx : 0);
      const pad = (ds.WORKSHOP_PADS || V4_WORKSHOP_PADS)[padIdx];
      if (pad) {
        walkTo(pad.x, Math.min(0.84, pad.y + 0.052), () => {
          const padEnt = getEntitiesForMap('workshop').find(e => e.id === `pad_${padIdx}`);
          if (padEnt) triggerEntityInteraction(padEnt);
        });
        return true;
      }
    }

    const findMatchingCoworker = () => {
      if (!coworkers.length) return null;
      const direct = coworkers.find(c =>
        c.id.toLowerCase() === target ||
        (c.legacyId && c.legacyId.toLowerCase() === target) ||
        c.deskCode.toLowerCase() === target
      );
      if (direct) return direct;
      if (/^cw_|^d-\d{2}$|#\d{3}/i.test(rawStr) && typeof ds.normalizeCoworkerId === 'function') {
        const normId = ds.normalizeCoworkerId(rawStr);
        return coworkers.find(c => c.id === normId) || null;
      }
      return null;
    };

    const startStudioLead = () => {
      const myDesk = ds.STUDIO_DESKS[st.deskIndex] || ds.STUDIO_DESKS[0];
      const seat = getDeskVisualSeat(myDesk);
      const daily = getDailyBoxStatus();
      const cwMatch = findMatchingCoworker();

      let petGoal = { x: 0.462, y: 0.235 };
      let playerGoal = { x: 0.498, y: 0.178 };
      let bark = '🐾 汪汪！跟紧小绿摇尾巴的小屁股～';
      let onPlayerReach = null;
      let keepSeatedTarget = false;

      if (cwMatch) {
        const snap = getCoworkerSocialSnapshot(cwMatch, ds, st);
        petGoal = {
          x: Math.max(0.08, Math.min(0.91, cwMatch.x + (cwMatch.x < 0.5 ? 0.058 : -0.058))),
          y: Math.min(0.90, cwMatch.y + 0.024),
        };
        playerGoal = {
          x: cwMatch.x + (cwMatch.x < 0.5 ? 0.036 : -0.036),
          y: Math.min(0.905, cwMatch.y + 0.018),
        };
        bark = snap.isFriend
          ? `💛 汪！带你去找好友【${snap.alias}】打字叙旧咯！`
          : `🐾 汪！带你去认识【${cwMatch.deskCode}】的小伙伴咯！`;
        onPlayerReach = () => {
          const cwEnt = getEntitiesForMap('studio').find(e => e.id === cwMatch.id);
          if (cwEnt) triggerEntityInteraction(cwEnt);
        };
      } else if (target === 'my_desk' || target === 'daily_box' || target === 'blindbox') {
        petGoal = {
          x: Math.max(0.08, Math.min(0.91, seat.x + (seat.x < 0.5 ? 0.058 : -0.058))),
          y: Math.min(0.90, seat.y + 0.020),
        };
        playerGoal = { x: seat.x, y: seat.y };
        keepSeatedTarget = true;
        bark = `🪑 到你专属固定工位 ${myDesk.code} 啦！`;
        onPlayerReach = () => {
          completeSitDownAtMyDesk();
        };
      } else if (target === 'plaza' || (isMvpMode() && ['sanctuary', 'tree', 'world_tree', 'gallery', 'curator', 'gallery_curator', 'workshop', 'build', 'dept_home_garden', 'palace', 'mall', 'starlight_mall', 'bazaar', 'merchant', 'neighbor'].includes(target))) {
        petGoal = { x: 0.460, y: 0.215 };
        playerGoal = { x: 0.500, y: 0.225 };
        bark = '🏛️ 汪汪！走北侧中央大门就到【绿洲中央广场】，直通世界树、部门 Skill 基地、Top Skill 和星光兑换啦！';
        onPlayerReach = () => switchScene('plaza', { x: 0.240, y: 0.500 }, { viaPortal: true });
      } else if (target === 'sanctuary' || target === 'tree' || target === 'world_tree') {
        petGoal = { x: 0.455, y: 0.235 };
        playerGoal = { x: 0.498, y: 0.178 };
        bark = '🌳 汪！前面北门进去就是世界树与月光 BP 治愈神殿啦！';
        onPlayerReach = () => switchScene('sanctuary', { x: 0.500, y: 0.755 }, { viaPortal: true });
      } else if (target === 'gallery' || target === 'curator' || target === 'gallery_curator') {
        petGoal = { x: 0.625, y: 0.235 };
        playerGoal = { x: 0.662, y: 0.178 };
        bark = '🏆 汪汪！东北门进去就是【部门 Top Skill】展馆啦！';
        onPlayerReach = () => switchScene('gallery', { x: 0.500, y: 0.735 }, { viaPortal: true });
      } else if (target === 'pizza' || target === 'pizza_kitchen' || target === 'studio_pizza_door' || target === 'kopitiam_bar' || target === 'kopitiam') {
        petGoal = { x: 0.750, y: 0.315 };
        playerGoal = { x: 0.790, y: 0.300 };
        bark = '🍕 汪汪！闻到现烤意式披萨香味啦！右上角大门就是披萨共创厨房！';
        onPlayerReach = () => switchScene('pizza_kitchen', { x: 0.500, y: 0.740 }, { viaPortal: true });
      } else if (target === 'gacha' || target === 'studio_gacha_portal') {
        petGoal = { x: 0.560, y: 0.815 };
        playerGoal = { x: 0.600, y: 0.810 };
        bark = '🌌 汪汪！前面这座星辰金果大门就是抽卡祈愿殿啦！';
        onPlayerReach = () => switchScene('gacha', { x: 0.500, y: 0.720 }, { viaPortal: true });
      } else if (target === 'workshop' || target === 'build' || target === 'friend_kiosk' || target === 'kiosk' || target === 'dept_home_garden' || target === 'alchemy_anvil' || target === 'custom_ai_pet') {
        petGoal = { x: 0.875, y: 0.495 };
        playerGoal = { x: 0.935, y: 0.525 };
        bark = (target === 'friend_kiosk' || target === 'kiosk')
          ? '💌 汪汪！东门进去盖【同心信物小铺】换信物交好友咯！'
          : '🌱 汪汪！东门进去就是部门 Skill 基地，上传 Skill 和派灵宠偷菜咯！';
        onPlayerReach = () => switchScene('workshop', { x: 0.500, y: 0.770 }, { viaPortal: true });
      } else if (target === 'palace' || target === 'mall' || target === 'royal_mall' || target === 'starlight_mall') {
        petGoal = { x: 0.455, y: 0.825 };
        playerGoal = { x: 0.500, y: 0.905 };
        bark = '👑 汪汪！南门进去就是【皇室星辉兑奖圣殿】换实物大奖、传说宠物券与5★神装啦！';
        onPlayerReach = () => switchScene('palace', { x: 0.500, y: 0.545 }, { viaPortal: true });
      } else if (target === 'bazaar' || target === 'market' || target === 'wandering_merchant' || target === 'merchant') {
        petGoal = { x: 0.875, y: 0.495 };
        playerGoal = { x: 0.935, y: 0.525 };
        bark = '🏪 汪！部门 Skill 基地北广场就能找掌柜老墨传作品逛货架啦！';
        onPlayerReach = () => switchScene('bazaar', { viaPortal: true });
      } else if (target === 'lighthouse') {
        if (isMvpMode()) {
          petGoal = { x: 0.460, y: 0.215 };
          playerGoal = { x: 0.500, y: 0.225 };
          bark = '🌙 汪！经由中央广场进入世界树即可一键切换月光 BP 治愈神殿私密倾诉啦！';
          onPlayerReach = () => switchScene('sanctuary', { x: 0.500, y: 0.600 }, { viaPortal: true, sanctuaryMode: 'bp_healing', skipPicker: true });
        } else {
          petGoal = { x: 0.125, y: 0.495 };
          playerGoal = { x: 0.060, y: 0.530 };
          bark = '🗼 西门风雨雾桥通往彼岸的守塔老者灯塔哟！';
          onPlayerReach = () => switchScene('lighthouse', { x: 0.180, y: 0.655 }, { viaPortal: true });
        }
      } else if (target === 'neighbor' || target.startsWith('dept_')) {
        petGoal = { x: 0.875, y: 0.495 };
        playerGoal = { x: 0.935, y: 0.525 };
        bark = '🌴 汪！进部门 Skill 基地，顺左右石板路走路或点传送锚点就能逛遍全部 11 个部门 Skill 基地啦！';
        onPlayerReach = () => {
          if (target.startsWith('dept_') && target !== 'dept_agent') {
            teleportToDeptFarm(target);
          } else {
            switchScene('workshop', { x: 0.840, y: 0.560 }, { viaPortal: true });
          }
        };
      }

      pet.mode = 'leading';
      pet.leadTargetKey = target;
      pet.waypoints = computeMapWaypoints('studio', pet.x, pet.y, petGoal.x, petGoal.y, false);
      pet.barkBubble = bark;
      pet.barkTimer = 4.4;
      spawnFloatText(pet.x, pet.y - 0.06, '🐾 汪汪！小绿带你去！', '#fde047');

      walkTo(playerGoal.x, playerGoal.y, onPlayerReach, { keepSeatedTarget });
    };

    if (st.currentMap !== 'studio') {
      switchScene('studio', null, { force: true });
      setTimeout(() => {
        if (getState()?.currentMap === 'studio') startStudioLead();
      }, 460);
      return true;
    }

    startStudioLead();
    return true;
  }

  // --------------------------------------------------------------------------
  // 5B. v21.0 XIAODU 6-STAR-WORLD GRAND PANORAMIC TOUR (`startGrandWorldTour`)
  // --------------------------------------------------------------------------
  const GRAND_TOUR_STOPS = [
    {
      mapId: 'studio',
      spawn: null,
      targetX: 0.392,
      targetY: 0.462,
      petOffsetX: 0.048,
      petOffsetY: 0.018,
      tryRandomOutfit: true,
      titleZh: '💻 第 1/6 站 · 阳光AI原生大厅 · Pizza小队与随身换装',
      titleEn: '💻 Stop 1/6 · AI-Native Office Hall · Pizza Squad & Wardrobe',
      narrationZh: '🐶 小绿：D-08 是你的专属转椅！4大特色工区自由切换，右上角大门直通【🍕 披萨共创厨房】～',
      narrationEn: '🐶 Xiaodu: D-08 is your fixed desk! Switch 4 Studio Wings & enter the Pizza Co-Creation Kitchen!',
      barkZh: '🐾 第1站：专属工位 D-08！随时组队去披萨厨房拼出满配大作哟～',
      durationSec: 7.2,
    },
    {
      mapId: 'sanctuary',
      spawn: { x: 0.500, y: 0.755 },
      targetX: 0.500,
      targetY: 0.735,
      petOffsetX: -0.058,
      petOffsetY: -0.012,
      titleZh: '🌳 第 2/6 站 · 北门世界树 · 公开心声与BP私聊',
      titleEn: '🌳 Stop 2/6 · Sacred World Tree & BP Private Guardian',
      narrationZh: '🐶 小绿：点击中央世界树留公开心声，点击树下BP守护者私聊，右侧木牌看部门公告！',
      narrationEn: '🐶 Xiaodu: Click the World Tree for public voices, BP Guardian for private chat, and the right board for announcements!',
      barkZh: '🌳 北门世界树超温馨！公开心声和BP私聊都在这儿～',
      durationSec: 7.2,
    },
    {
      mapId: 'gallery',
      spawn: { x: 0.500, y: 0.735 },
      targetX: 0.500,
      targetY: 0.565,
      petOffsetX: 0.056,
      petOffsetY: 0.015,
      titleZh: '🏆 第 3/6 站 · 东北门部门 Top Skill 展馆',
      titleEn: '🏆 Stop 3/6 · Dept Top Skill Museum',
      narrationZh: '🐶 小绿：主大厅精选技术架构、产品创造、业务增长 3 座 TOP 1 展台，点击进馆细赏同事大作！',
      narrationEn: '🏆 Xiaodu: Main Hall showcases 3 role TOP-1 pedestals plus 3 futuristic museum corridors!',
      barkZh: '🏆 部门 Top Skill 展馆！点击任意展台或大门直接逛展～',
      durationSec: 7.6,
    },
    {
      mapId: 'workshop',
      spawn: { x: 0.500, y: 0.770 },
      targetX: 0.500,
      targetY: 0.360,
      petOffsetX: 0.058,
      petOffsetY: -0.022,
      titleZh: '🌱 第 4/6 站 · 部门 Skill 基地 · 上传 Skill 与灵宠偷菜',
      titleEn: '🌱 Stop 4/6 · Dept Skill Base · Skills & Pet Stealing',
      narrationZh: '🐶 小绿：点击掌柜上传 Skill 种田，点击炼金炉领养守田灵宠，去隔壁 Skill 基地切磋偷 Skill！',
      narrationEn: '🐶 Xiaodu: Click Boss to upload Skills, adopt a Pet, and clash across all 11 dept Skill bases!',
      barkZh: '🌱 部门 Skill 基地！上传 Skill、养灵宠、去隔壁偷菜全在这儿～',
      durationSec: 8.0,
    },
    {
      mapId: 'palace',
      spawn: { x: 0.500, y: 0.760 },
      targetX: 0.500,
      targetY: 0.395,
      petOffsetX: -0.056,
      petOffsetY: 0.015,
      titleZh: '🎁 第 5/6 站 · 南门星光兑换（换实物好礼）',
      titleEn: '🎁 Stop 5/6 · South Gate Starlight Exchange',
      narrationZh: '🐶 小绿：南门直通星光兑换！用日常攒的星光免费换咖啡券、绿洲萌熊周边与旗舰好礼！',
      narrationEn: '🐶 Xiaodu: South Gate leads to Starlight Exchange — redeem coffee vouchers, merch & flagship rewards!',
      barkZh: '🎁 南门星光兑换！攒够星光直接免费换真礼物～',
      durationSec: 7.4,
    },
    {
      mapId: 'lighthouse',
      spawn: { x: 0.180, y: 0.655 },
      targetX: 0.805,
      targetY: 0.452,
      petOffsetX: -0.042,
      petOffsetY: -0.015,
      titleZh: '🗼 第 6/6 站 · 海边守塔老者与私密倾诉',
      titleEn: '🗼 Stop 6/6 · Seaside Lighthouse & Keeper',
      narrationZh: '🐶 小绿：随时点击地面就能自由接管探索全岛，逛完马上回大厅咯！',
      narrationEn: '🐶 Xiaodu: Click anywhere on the floor anytime to take over freely!',
      barkZh: '🌊 海风好舒服！随时点击地面就能自由逛啦～',
      durationSec: 7.4,
    },
  ];

  const grandTour = {
    active: false,
    stepIdx: 0,
    stepElapsed: 0,
    totalElapsed: 0,
    stepScale: 1.0,
    walkIssued: false,
    midActionDone: false,
    autoTryOutfit: true,
    companionX: 0.498,
    companionY: 0.465,
    companionFacing: 1,
    stardustAcc: 0,
  };

  function isTourActive() {
    return Boolean(grandTour.active);
  }

  function getTourStatus() {
    const stop = GRAND_TOUR_STOPS[grandTour.stepIdx] || GRAND_TOUR_STOPS[0];
    const totalDur = GRAND_TOUR_STOPS.reduce((s, item) => s + item.durationSec * grandTour.stepScale, 0);
    return {
      active: Boolean(grandTour.active),
      stepIndex: grandTour.stepIdx,
      totalSteps: GRAND_TOUR_STOPS.length,
      mapId: stop ? stop.mapId : 'studio',
      titleZh: stop ? stop.titleZh : '',
      narrationZh: stop ? stop.narrationZh : '',
      progress: totalDur > 0 ? Math.min(1, grandTour.totalElapsed / totalDur) : 0,
    };
  }

  function enterGrandTourStop(idx) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return;

    if (idx >= GRAND_TOUR_STOPS.length) {
      grandTour.active = false;
      pet.mode = 'patrol';
      switchWorkshopDepartment('home', { silent: true });
      switchScene('studio', null, { force: true });
      spawnAchievementHaloBurst(player.x, player.y - 0.02);
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.14), '🎉 小绿六图星枢全景导览圆满完成！', '#fde047');
      if (typeof ds.emit === 'function') {
        ds.emit('tour:completed', { totalSteps: GRAND_TOUR_STOPS.length });
      }
      return;
    }

    const stop = GRAND_TOUR_STOPS[idx];
    grandTour.stepIdx = idx;
    grandTour.stepElapsed = 0;
    grandTour.walkIssued = false;
    grandTour.midActionDone = false;

    if (global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function' && global.OasisDialogue.isOpen()) {
      global.OasisDialogue.close('grand_tour');
    }

    if (st.currentMap !== stop.mapId) {
      switchScene(stop.mapId, stop.spawn || null, {
        force: true,
        deptId: stop.deptId || undefined,
      });
    } else {
      if (stop.mapId === 'studio' && st.seatedAtDesk && !st.astral) {
        performStandFromMyDesk({ stepOut: true });
      }
      if (stop.deptId && stop.mapId === 'workshop') {
        switchWorkshopDepartment(stop.deptId, { silent: true });
      }
    }

    if (typeof ds.emit === 'function') {
      ds.emit('tour:step', {
        stepIndex: idx,
        totalSteps: GRAND_TOUR_STOPS.length,
        mapId: stop.mapId,
        title: stop.titleZh,
        narration: stop.narrationZh,
        targetX: stop.targetX,
        targetY: stop.targetY,
      });
    }
  }

  function startGrandWorldTour(opts = {}) {
    patchV4WorldLayout();
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return false;

    if (st.astral && typeof ds.endAstral === 'function') {
      try { ds.endAstral({ returnToDecoy: false }); } catch (_) {}
    }
    if (typeof ds.markPetGreeted === 'function') {
      try { ds.markPetGreeted(); } catch (_) {}
    }

    let stepScale = 1.0;
    if (Number.isFinite(opts.stepDurationMs) && opts.stepDurationMs > 50) {
      stepScale = Math.max(0.05, Math.min(2.5, (opts.stepDurationMs / 1000) / 7.5));
    } else if (Number.isFinite(opts.speedMultiplier) && opts.speedMultiplier > 0) {
      stepScale = Math.max(0.05, Math.min(2.5, 1 / opts.speedMultiplier));
    }

    grandTour.active = true;
    grandTour.stepIdx = 0;
    grandTour.stepElapsed = 0;
    grandTour.totalElapsed = 0;
    grandTour.stepScale = stepScale;
    grandTour.autoTryOutfit = opts.tryOutfit !== false;
    grandTour.companionX = player.x + 0.035;
    grandTour.companionY = player.y + 0.015;
    grandTour.companionFacing = 1;
    grandTour.stardustAcc = 0;

    setCameraZoom(1.04);
    spawnPolaroidSparkleBurst(player.x, player.y - 0.03);
    spawnFloatText(player.x, Math.max(0.08, player.y - 0.14), '🎬 小绿全景导览开启！（点击地面随时自由接管）', '#fde047');

    if (typeof ds.emit === 'function') {
      ds.emit('tour:started', { totalSteps: GRAND_TOUR_STOPS.length });
    }
    enterGrandTourStop(0);
    return true;
  }

  function stopGrandWorldTour(reason = 'manual_takeover') {
    if (!grandTour.active) return false;
    const prevIdx = grandTour.stepIdx;
    grandTour.active = false;
    pet.mode = 'patrol';
    pet.waypoints = [];
    player.waypoints = [];
    player.onArrive = null;

    const ds = getDS();
    if (ds && typeof ds.emit === 'function') {
      ds.emit('tour:stopped', { reason, stepIndex: prevIdx });
    }
    if (reason !== 'silent') {
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.13), '🐾 已自由接管！随时找小绿继续逛～', '#6ee7b7');
    }
    return true;
  }

  function advanceGrandTour(dt) {
    if (!grandTour.active) return;
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return;

    const stop = GRAND_TOUR_STOPS[grandTour.stepIdx];
    if (!stop) {
      stopGrandWorldTour('silent');
      return;
    }

    grandTour.stepElapsed += dt;
    grandTour.totalElapsed += dt;

    // Issue walk waypoint once current map arrives at `stop.mapId`
    if (!grandTour.walkIssued && !transition.active && st.currentMap === stop.mapId) {
      grandTour.walkIssued = true;
      grandTour.companionX = Math.max(0.08, Math.min(0.92, player.x + (stop.petOffsetX || 0.04)));
      grandTour.companionY = Math.max(0.16, Math.min(0.90, player.y + (stop.petOffsetY || 0.01)));

      if (stop.mapId === 'studio') {
        pet.mode = 'leading';
        pet.barkBubble = stop.barkZh;
        pet.barkTimer = 5.5;
        pet.waypoints = computeMapWaypoints(
          'studio',
          pet.x,
          pet.y,
          Math.max(0.08, Math.min(0.92, stop.targetX + (stop.petOffsetX || -0.03))),
          Math.max(0.18, Math.min(0.90, stop.targetY + (stop.petOffsetY || -0.03))),
          false
        );
      }

      walkTo(stop.targetX, stop.targetY);
      if (global.DioramaVFX && typeof global.DioramaVFX.spawnTourStardustTrail === 'function') {
        try { global.DioramaVFX.spawnTourStardustTrail(player.x, player.y, stop.targetX, stop.targetY); } catch (_) {}
      }
    }

    // Move accompanying Corgi Xiaodu smoothly alongside player on non-studio maps
    if (st.currentMap !== 'studio') {
      const goalX = Math.max(0.10, Math.min(0.90, player.x + (stop.petOffsetX || 0.05)));
      const goalY = Math.max(0.20, Math.min(0.89, player.y + (stop.petOffsetY || 0.01)));
      const clampedPet = clampToMapWalkable(st.currentMap, goalX, goalY, false);
      const dx = clampedPet.x - grandTour.companionX;
      const dy = clampedPet.y - grandTour.companionY;
      if (Math.abs(dx) > 0.001) grandTour.companionFacing = dx >= 0 ? 1 : -1;
      grandTour.companionX += dx * Math.min(1, dt * 4.5);
      grandTour.companionY += dy * Math.min(1, dt * 4.5);
      pet.animClock += dt;
    }

    // Gentle stardust sparkles along the tour path
    grandTour.stardustAcc += dt;
    if (grandTour.stardustAcc >= 0.24 && !transition.active) {
      grandTour.stardustAcc = 0;
      sceneMicroParticles.push({
        kind: 'star',
        x: player.x * MAP_W + (Math.random() - 0.5) * 18,
        y: player.y * MAP_H - 12 + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 14,
        vy: -18 - Math.random() * 14,
        size: 3.6 + Math.random() * 2.2,
        rot: Math.random() * Math.PI,
        vRot: 2.2,
        color: Math.random() < 0.5 ? '#fde047' : '#6ee7b7',
        life: 0.75,
        maxLife: 0.95,
      });
    }

    const effDur = Math.max(0.38, stop.durationSec * grandTour.stepScale);
    if (!grandTour.midActionDone && grandTour.stepElapsed >= effDur * 0.42 && !transition.active) {
      grandTour.midActionDone = true;
      if (stop.tryRandomOutfit && grandTour.autoTryOutfit && global.DioramaWardrobe && typeof global.DioramaWardrobe.equipRandomOutfit === 'function') {
        try { global.DioramaWardrobe.equipRandomOutfit({ silent: true }); } catch (_) {}
      }
      if (stop.midSwitchDeptId && st.currentMap === 'workshop') {
        switchWorkshopDepartment(stop.midSwitchDeptId);
      } else if (stop.midSwitchDeptId && st.currentMap === 'neighbor') {
        switchNeighborDepartment(stop.midSwitchDeptId);
      }
    }

    if (grandTour.stepElapsed >= effDur) {
      enterGrandTourStop(grandTour.stepIdx + 1);
    }
  }

  // v11.0 Summon Office Friend to Jog Over & Clink Nanyang Teh-Tarik Cups (`summonFriendToast`)!
  const FRIEND_TOAST_GREETINGS = [
    '🧋 干杯！喝口热乎乎的南洋拉茶松口气～',
    '🧋 碰个杯！代码写累了歇五分钟再战！',
    '🧋 来啦老铁！少糖热拉茶配咖椰吐司最顶！',
    '🧋 叮！祝咱今天需求一遍过、六点半准点溜！',
  ];

  function summonFriendToast(friendId, opts = {}) {
    ensureV4LayoutsAndState();
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, reason: 'not_ready' };

    const rawStr = typeof friendId === 'object' && friendId
      ? String(friendId.cwId || friendId.id || friendId.deskCode || '')
      : String(friendId || '').trim();

    let targetCw = null;
    if (rawStr) {
      const lower = rawStr.toLowerCase();
      targetCw = coworkers.find(c =>
        c.id.toLowerCase() === lower ||
        (c.legacyId && c.legacyId.toLowerCase() === lower) ||
        c.deskCode.toLowerCase() === lower
      ) || null;
      if (!targetCw && typeof ds.normalizeCoworkerId === 'function') {
        const norm = ds.normalizeCoworkerId(rawStr);
        targetCw = coworkers.find(c => c.id === norm) || null;
      }
    } else if (typeof ds.getFriendsList === 'function') {
      const fl = ds.getFriendsList();
      if (Array.isArray(fl) && fl.length > 0) {
        const firstId = String(fl[0].cwId || fl[0].id || '');
        targetCw = coworkers.find(c => c.id === firstId) || null;
      }
    }

    if (!targetCw) {
      return {
        ok: false,
        reason: 'no_friend',
        message: '先在办公大厅递同心信物结交一位好友，就能随时喊 Ta 小跑过来碰杯喝拉茶啦！',
      };
    }

    const snap = getCoworkerSocialSnapshot(targetCw, ds, st);
    if (!snap.isFriend && opts.strictFriend === true) {
      return {
        ok: false,
        reason: 'not_friend',
        message: '还不是专属好友哦，先递一枚同心信物结交好友吧！',
      };
    }

    const startHallToast = () => {
      if (global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function' && global.OasisDialogue.isOpen() && opts.keepDialogue !== true) {
        global.OasisDialogue.close('friend_toast');
      }
      if (st.seatedAtDesk && !st.astral) {
        performStandFromMyDesk({ stepOut: true });
      }

      const side = player.x > 0.78 ? -1 : (player.x < 0.22 ? 1 : (targetCw.homeX >= player.x ? 1 : -1));
      const dest = clampToMapWalkable('studio', player.x + side * 0.048, player.y + 0.006, false);
      player.facing = side;
      writePlayerToState();

      // Start from current spot (or nearby aisle if far across hall so jog finishes briskly in ~0.45s!)
      const distHome = Math.hypot(targetCw.x - dest.x, targetCw.y - dest.y);
      if (distHome > 0.26) {
        targetCw.x = dest.x + side * 0.16;
        targetCw.y = clampToMapWalkable('studio', dest.x + side * 0.16, dest.y + 0.02, false).y;
      }
      targetCw.toastPhase = 'jog_in';
      targetCw.toastTargetX = dest.x;
      targetCw.toastTargetY = dest.y;
      targetCw.toastTimer = 4.2;
      targetCw.toastBubble = FRIEND_TOAST_GREETINGS[targetCw.idx % FRIEND_TOAST_GREETINGS.length];
      targetCw.flip = dest.x >= player.x ? -1 : 1;
      targetCw.teaJoyUntil = performance.now() + 4800;

      const midX = (player.x + dest.x) * 0.5;
      const midY = (player.y + dest.y) * 0.5;
      spawnToastClinkBurst(midX, midY - 0.02);
      if (global.DioramaVFX && typeof global.DioramaVFX.spawnBurst === 'function') {
        try { global.DioramaVFX.spawnBurst(midX, midY - 0.02, '#fde047', 'toast'); } catch (_) {}
      }
      playSceneSfx('tea');
      const alias = snap.alias || targetCw.species || '好友';
      spawnFloatText(midX, Math.max(0.08, midY - 0.15), `🧋 叮！与好友【${alias}】碰杯南洋热拉茶！`, '#fde68a');

      if (typeof ds.emit === 'function') {
        ds.emit('friend:toastClink', {
          cwId: targetCw.id,
          friendId: targetCw.id,
          alias,
          x: midX,
          y: midY,
        });
      }
    };

    if (st.currentMap !== 'studio') {
      switchScene('studio', null, { force: true });
      setTimeout(() => {
        if (getState()?.currentMap === 'studio') startHallToast();
      }, 440);
    } else {
      startHallToast();
    }

    return {
      ok: true,
      cwId: targetCw.id,
      alias: snap.alias || targetCw.species,
      deskCode: targetCw.deskCode,
    };
  }

  // v12.0 Sanctuary World Tree Tea Party & Corgi Xiaodu Circle Dance (`celebrateTreeTeaParty`)!
  const treeTeaParty = {
    active: false,
    elapsed: 0,
    duration: 7.2,
    orbitAngle: Math.PI * 0.55,
    petX: 0.500,
    petY: 0.610,
    petFlip: 1,
    petalAcc: 0,
    switchTimer: null,
  };

  function celebrateTreeTeaParty(opts = {}) {
    ensureV4LayoutsAndState();
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, reason: 'not_ready' };

    if (treeTeaParty.switchTimer) {
      clearTimeout(treeTeaParty.switchTimer);
      treeTeaParty.switchTimer = null;
    }

    if (global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function' && global.OasisDialogue.isOpen() && opts.keepDialogue !== true) {
      global.OasisDialogue.close('tree_tea_party');
    }

    treeTeaParty.active = true;
    treeTeaParty.elapsed = 0;
    treeTeaParty.duration = Number(opts.durationSec) > 0.5 ? Number(opts.durationSec) : 7.2;
    treeTeaParty.orbitAngle = Math.PI * 0.55;
    treeTeaParty.petX = 0.500 + Math.cos(treeTeaParty.orbitAngle) * 0.146;
    treeTeaParty.petY = 0.525 + Math.sin(treeTeaParty.orbitAngle) * 0.086;
    treeTeaParty.petFlip = 1;
    treeTeaParty.petalAcc = 0;

    const triggerSanctuaryVisuals = (emitEvent) => {
      if (getState()?.currentMap === 'sanctuary') {
        walkTo(0.442, 0.632, () => {
          player.facing = 1;
          writePlayerToState();
        });
      }

      spawnGachaConfettiBurst(0.500, 0.480);
      spawnToastClinkBurst(0.500, 0.612);
      if (global.DioramaVFX && typeof global.DioramaVFX.spawnTeaPartyBlossomShower === 'function') {
        try { global.DioramaVFX.spawnTeaPartyBlossomShower(0.500, 0.420); } catch (_) {}
      }
      playSceneSfx('tea');

      spawnFloatText(0.500, 0.255, '🍵 水镜大树全组茶话会开启！小绿欢快绕树伴舞～', '#fde68a');

      if (emitEvent && typeof ds.emit === 'function') {
        ds.emit('sanctuary:teaParty', {
          ok: true,
          mapId: 'sanctuary',
          petName: '小绿',
          durationSec: treeTeaParty.duration,
          x: 0.500,
          y: 0.520,
        });
      }
    };

    if (st.currentMap !== 'sanctuary') {
      switchScene('sanctuary', { x: 0.405, y: 0.685 }, { force: true });
      if (typeof ds.emit === 'function') {
        ds.emit('sanctuary:teaParty', {
          ok: true,
          mapId: 'sanctuary',
          petName: '小绿',
          durationSec: treeTeaParty.duration,
          x: 0.500,
          y: 0.520,
        });
      }
      treeTeaParty.switchTimer = setTimeout(() => {
        treeTeaParty.switchTimer = null;
        if (getState()?.currentMap === 'sanctuary') {
          treeTeaParty.elapsed = 0;
          triggerSanctuaryVisuals(false);
        }
      }, 480);
    } else {
      triggerSanctuaryVisuals(true);
    }

    return {
      ok: true,
      mapId: 'sanctuary',
      petName: '小绿',
      message: '🍵 水镜大树茶话会花雨已开启！小绿正围着大树欢快转圈伴舞呢～',
    };
  }

  function advanceTreeTeaParty(dt) {
    if (!treeTeaParty.active) return;
    treeTeaParty.elapsed += dt;
    if (treeTeaParty.elapsed >= treeTeaParty.duration) {
      treeTeaParty.active = false;
      return;
    }
    treeTeaParty.orbitAngle += dt * 2.45;
    const prevX = treeTeaParty.petX;
    treeTeaParty.petX = 0.500 + Math.cos(treeTeaParty.orbitAngle) * 0.148;
    treeTeaParty.petY = 0.525 + Math.sin(treeTeaParty.orbitAngle) * 0.086;
    const dx = treeTeaParty.petX - prevX;
    if (Math.abs(dx) > 0.0002) {
      treeTeaParty.petFlip = dx >= 0 ? 1 : -1;
    }
    pet.animClock += dt * 1.35;

    // Gentle golden ginkgo & sakura blossom ribbons drifting down across Sanctuary
    treeTeaParty.petalAcc += dt;
    if (treeTeaParty.petalAcc >= 0.16 && getState()?.currentMap === 'sanctuary') {
      treeTeaParty.petalAcc = 0;
      const blossomCols = ['#fde047', '#fbbf24', '#f9a8d4', '#fbcfe8', '#fda4af'];
      sceneMicroParticles.push({
        kind: 'ribbon',
        x: (0.24 + Math.random() * 0.52) * MAP_W,
        y: (0.14 + Math.random() * 0.22) * MAP_H,
        vx: -14 + Math.random() * 28,
        vy: 26 + Math.random() * 24,
        size: 4.8 + Math.random() * 2.6,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 4.2,
        color: blossomCols[Math.floor(Math.random() * blossomCols.length)],
        life: 1.45,
        maxLife: 1.65,
      });
      if (sceneMicroParticles.length > 72) {
        sceneMicroParticles.splice(0, sceneMicroParticles.length - 72);
      }
    }
  }

  // --------------------------------------------------------------------------
  // 6. CAMERA-AWARE COORDINATE MAPPING, WHEEL ZOOM & INPUT LISTENERS
  // --------------------------------------------------------------------------
  function getCachedCanvasRectSafe() {
    if (cachedCanvasRect && cachedCanvasRect.width > 0 && cachedCanvasRect.height > 0) {
      return cachedCanvasRect;
    }
    if (canvas && typeof canvas.getBoundingClientRect === 'function') {
      cachedCanvasRect = canvas.getBoundingClientRect();
      return cachedCanvasRect;
    }
    return null;
  }

  function clientToMapNorm(clientX, clientY) {
    if (!canvas) return { x: -1, y: -1, vx: -1, vy: -1 };
    const rect = getCachedCanvasRectSafe();
    if (!rect || !rect.width || !rect.height) return { x: -1, y: -1, vx: -1, vy: -1 };
    const vxNorm = (clientX - rect.left) / rect.width;
    const vyNorm = (clientY - rect.top) / rect.height;
    if (vxNorm < -0.02 || vxNorm > 1.02 || vyNorm < -0.02 || vyNorm > 1.02) {
      return { x: -1, y: -1, vx: -1, vy: -1 };
    }
    const vx = vxNorm * viewW;
    const vy = vyNorm * viewH;
    const curMapId = getState()?.currentMap || 'studio';
    const curMapW = getMapWorldWidth(curMapId);
    const curMapH = getMapWorldHeight(curMapId);
    const wx = (vx - viewW / 2) / camera.effectiveZoom + camera.cx * curMapW;
    const wy = (vy - viewH / 2) / camera.effectiveZoom + camera.cy * curMapH;
    return {
      x: wx / curMapW,
      y: wy / curMapH,
      vx: vxNorm,
      vy: vyNorm,
    };
  }

  function pointInScreenHitbox(pt, box) {
    if (!box || pt.vx < 0) return false;
    return pt.vx >= box.x1 && pt.vx <= box.x2 && pt.vy >= box.y1 && pt.vy <= box.y2;
  }

  function getSelfPlayerScreenMetrics(pt) {
    if (!pt || pt.vx < 0 || pt.vy < 0 || pt.vx > 1 || pt.vy > 1) {
      return {
        distPx: Infinity,
        footDistPx: Infinity,
        bodyDistPx: Infinity,
        headDistPx: Infinity,
        isHover: false,
        isClick: false,
        isUpperHead: false,
      };
    }
    const rect = getCachedCanvasRectSafe();
    const cssW = (rect && rect.width > 0) ? rect.width : viewW;
    const cssH = (rect && rect.height > 0) ? rect.height : viewH;
    const ptrCssX = pt.vx * cssW;
    const ptrCssY = pt.vy * cssH;

    const footScr = worldNormToScreenPx(player.x, player.y);
    const footCssX = (footScr.x / viewW) * cssW;
    const footCssY = (footScr.y / viewH) * cssH;
    const scaleCssY = cssH / Math.max(1, viewH);
    const bodyCenterY = footCssY - 25 * camera.effectiveZoom * scaleCssY;
    const headCenterY = footCssY - 40 * camera.effectiveZoom * scaleCssY;

    const footDistPx = Math.hypot(ptrCssX - footCssX, ptrCssY - footCssY);
    const bodyDistPx = Math.hypot(ptrCssX - footCssX, ptrCssY - bodyCenterY);
    const headDistPx = Math.hypot(ptrCssX - footCssX, ptrCssY - headCenterY);
    const distPx = Math.min(footDistPx, bodyDistPx, headDistPx);
    const isUpperHead = headDistPx <= 26 && ptrCssY <= footCssY - 18 * scaleCssY;

    return {
      distPx,
      footDistPx,
      bodyDistPx,
      headDistPx,
      isHover: distPx <= 34,
      isClick: distPx <= 36,
      isUpperHead,
    };
  }

  function computeNearestOtherInteractiveScreenDistPx(pt, mapId, mapMeta) {
    if (!pt || pt.vx < 0 || pt.vy < 0) return Infinity;
    const rect = getCachedCanvasRectSafe();
    const cssW = (rect && rect.width > 0) ? rect.width : viewW;
    const cssH = (rect && rect.height > 0) ? rect.height : viewH;
    const ptrCssX = pt.vx * cssW;
    const ptrCssY = pt.vy * cssH;

    let minDist = Infinity;
    const checkNormPt = (nx, ny) => {
      const scr = worldNormToScreenPx(nx, ny);
      const d = Math.hypot(ptrCssX - (scr.x / viewW) * cssW, ptrCssY - (scr.y / viewH) * cssH);
      if (d < minDist) minDist = d;
    };

    if (mapMeta && Array.isArray(mapMeta.portals)) {
      for (const p of mapMeta.portals) {
        checkNormPt(p.x, p.y);
      }
    }
    const ents = getEntitiesForMap(mapId);
    for (const ent of ents) {
      if (ent.kind === 'my_desk') continue;
      checkNormPt(ent.x, ent.y);
      checkNormPt(ent.x, ent.y - 0.022);
    }
    return minDist;
  }

  function findEntityAtNormPt(mapId, pt, opts = {}) {
    if (!pt || pt.vx < 0 || pt.vy < 0 || pt.vx > 1 || pt.vy > 1) return null;
    const entities = getEntitiesForMap(mapId);
    const xScale = getMapWorldWidth(mapId) / MAP_W;
    const yScale = getMapWorldHeight(mapId) / MAP_H;
    let bestEntity = null;
    let bestScore = Infinity;
    for (const ent of entities) {
      if (opts.skipMyDesk && ent.kind === 'my_desk') continue;
      if (ent.kind === 'gallery_museum_artwork') {
        const dxScaled = Math.abs(pt.x - ent.x) * xScale;
        const dyCenter = Math.abs(pt.y - 0.34);
        if (dxScaled <= 0.095 && pt.y >= 0.16 && pt.y <= 0.54) {
          const score = Math.hypot(dxScaled, dyCenter) - (ent.priority || 1) * 0.008;
          if (score < bestScore) {
            bestScore = score;
            bestEntity = ent;
          }
        }
        continue;
      }
      const hitR =
        ent.kind === 'pizza_brick_oven' ? 0.145 :
        ent.kind === 'gacha_altar' ? 0.125 :
        ent.kind === 'world_tree' ? 0.120 :
        ent.kind === 'courtyard_board' ? 0.135 :
        ent.kind === 'courtyard_cameo' ? 0.112 :
        ent.kind === 'courtyard_gramophone' ? 0.108 :
        ent.kind === 'studio_pizza_door' || ent.kind === 'studio_gacha_portal' || ent.kind === 'gallery_wing_door' ? 0.115 :
        ent.kind === 'pizza_dough_station' || ent.kind === 'pizza_topping_bar' || ent.kind === 'pizza_exit_south' ? 0.098 :
        ent.kind === 'jukebox_station' || ent.kind === 'studio_fashion_board' || ent.kind === 'workshop_egg_hatchery' ? 0.095 :
        ent.kind === 'sanctuary_bp_guardian' || ent.kind === 'sunlight_board' ? 0.118 :
        ent.kind === 'gallery_top_showcase' || ent.kind === 'gallery_sub_exit_left' ? 0.095 :
        ent.kind === 'gallery_ambient_pedestal' ? 0.072 :
        ent.kind === 'studio_country_wing_kiosk' ? 0.088 :
        ent.kind === 'neighbor_pet_duel' ? 0.090 :
        ent.kind === 'gacha_summon_altar' ? 0.105 :
        ent.kind === 'gacha_outfit_stage' || ent.kind === 'gacha_return_studio' ? 0.092 :
        ent.kind === 'gacha_exit_south' || ent.kind === 'gacha_preview_left' ? 0.085 :
        ent.kind === 'wandering_merchant' || ent.kind === 'neighbor_storefront' ? 0.078 :
        ent.kind === 'neighbor_guardian_pet' ? 0.074 :
        ent.kind === 'teleport_waypoint' ? 0.072 :
        ent.kind === 'farm_walk_prev' || ent.kind === 'farm_walk_next' ? 0.068 :
        ent.kind === 'gallery_curator' ? 0.072 :
        ent.kind === 'gallery_frame' ? 0.064 :
        ent.kind === 'live_peer' ? 0.058 :
        ent.kind === 'custom_ai_pet' ? 0.052 :
        ent.kind === 'live_peer_pet' ? 0.050 :
        ent.kind === 'pet_guide' ? 0.048 :
        ent.kind === 'coworker' ? 0.042 : 0.058;
      const bodyY = ent.kind === 'world_tree' ? ent.y - 0.10 : ent.y - 0.022;
      const dxScaled = (pt.x - ent.x) * xScale;
      const d = Math.min(
        Math.hypot(dxScaled, (pt.y - ent.y) * yScale),
        Math.hypot(dxScaled, (pt.y - bodyY) * yScale)
      );
      if (d <= hitR) {
        const score = d - (ent.priority || 1) * 0.008;
        if (score < bestScore) {
          bestScore = score;
          bestEntity = ent;
        }
      }
    }
    return bestEntity;
  }

  function handleCanvasClick(clientX, clientY, shiftKey = false) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return;

    const pt = clientToMapNorm(clientX, clientY);
    if (pt.vx < 0 || pt.vx > 1 || pt.vy < 0 || pt.vy > 1) return;

    // 0. Zero-Latency Grand Tour Takeover on Stop Pill OR Any Canvas Floor Click!
    if (grandTour.active) {
      if (pointInScreenHitbox(pt, tourStopHitbox)) {
        stopGrandWorldTour('stop_button');
        return;
      }
      stopGrandWorldTour('click_takeover');
    }

    if (transition.active) return;
    if (isCourtyardMomentsOpen()) return;

    // 0A. Click on Bottom-Right Explicit Zoom Pill (`−` / `1.xx` / `+` buttons!)
    if (pointInScreenHitbox(pt, zoomMinusHitbox)) {
      const curM = st.currentMap || 'studio';
      if (curM === 'lighthouse') { setCameraZoom(1.85); return; }
      const nextZ = Math.max(getMinUserZoomForMap(curM), Number((camera.targetUserZoom - 0.15).toFixed(2)));
      setCameraZoom(nextZ);
      spawnFloatText(player.x, Math.max(0.10, player.y - 0.12), `🔍 ${nextZ.toFixed(2)}x`, '#fde68a');
      return;
    }
    if (pointInScreenHitbox(pt, zoomPlusHitbox)) {
      const curM = st.currentMap || 'studio';
      if (curM === 'lighthouse') { setCameraZoom(1.85); return; }
      const nextZ = Math.min(CAMERA_MAX_ZOOM, Number((camera.targetUserZoom + 0.15).toFixed(2)));
      setCameraZoom(nextZ);
      spawnFloatText(player.x, Math.max(0.10, player.y - 0.12), `🔍 ${nextZ.toFixed(2)}x`, '#fde68a');
      return;
    }
    if (pointInScreenHitbox(pt, zoomResetHitbox) || pointInScreenHitbox(pt, compassHitbox)) {
      const curM = st.currentMap || 'studio';
      if (curM === 'lighthouse') {
        setCameraZoom(1.85);
        return;
      }
      const defZ = getDefaultUserZoomForMap(curM);
      camera.targetPanOffsetX = 0;
      camera.targetPanOffsetY = 0;
      setCameraZoom(defZ);
      spawnFloatText(player.x, Math.max(0.10, player.y - 0.12), `🧭 ${defZ.toFixed(2)}x`, '#fde68a');
      return;
    }

    // 0B. 1-Click 14-Department Banner Switcher Hitboxes in `neighbor`
    if (pointInScreenHitbox(pt, deptPrevHitbox)) {
      switchNeighborDepartment(-1, { withIris: false, spawnX: 0.465, spawnY: 0.560 });
      return;
    }
    if (pointInScreenHitbox(pt, deptNextHitbox)) {
      switchNeighborDepartment(1, { withIris: false, spawnX: 0.465, spawnY: 0.560 });
      return;
    }
    if (pointInScreenHitbox(pt, deptCenterHitbox)) {
      toggleNeighbor14DeptDrawer(true);
      return;
    }

    // 0C. Direct click on Self Hover Pill opens Wardrobe; clicking Self Nameplate opens Identity Card (NEVER random-morphs character!)
    if (pointInScreenHitbox(pt, selfWardrobePillHitbox)) {
      openSelfWardrobe();
      return;
    }
    if (pointInScreenHitbox(pt, selfNameplateHitbox)) {
      if (shiftKey) {
        openSelfWardrobe();
      } else if (global.DioramaUI && typeof global.DioramaUI.toggleNicknameCloudver === 'function') {
        global.DioramaUI.toggleNicknameCloudver();
      }
      return;
    }

    // 1. Direct click on floating Screen-Space interaction capsule
    if (pointInScreenHitbox(pt, activeBubbleHitbox) && activeBubbleHitbox.entity) {
      triggerEntityInteraction(activeBubbleHitbox.entity);
      return;
    }

    if (pt.x < 0.01 || pt.x > 0.99 || pt.y < 0.01 || pt.y > 0.99) return;

    const mapId = st.currentMap;
    const mapMeta = ds.MAPS[mapId];

    // 1B. Self-click random character switching removed per user feedback (only Shift+Click on self opens Wardrobe)
    if (shiftKey) {
      const selfClick = getSelfPlayerScreenMetrics(pt);
      if (selfClick.isClick) {
        const nearestOtherPx = computeNearestOtherInteractiveScreenDistPx(pt, mapId, mapMeta);
        if (nearestOtherPx >= 24) {
          pendingInteractEntity = null;
          openSelfWardrobe();
          return;
        }
      }
    }

    // 2. Direct Click on a Portal gate / portal label capsule (explicit click always switches cleanly on arrival!)
    if (mapMeta && Array.isArray(mapMeta.portals)) {
      for (const portal of mapMeta.portals) {
        const badgePos = getPortalBadgePos(portal);
        const hitGate = Math.hypot(pt.x - portal.x, pt.y - portal.y) <= (portal.r || 0.068) * 1.35;
        const hitBadge = Math.abs(pt.x - badgePos.x) <= 0.155 && Math.abs(pt.y - badgePos.y) <= 0.040;
        if (hitGate || hitBadge) {
          if (!isGoldenGuideActionPermitted({ type: 'portal', mapId, portal, portalId: portal.id, toMap: portal.to })) {
            return;
          }
          pendingInteractEntity = null;
          const walkGoalX = Number.isFinite(portal.standX) ? portal.standX : portal.x;
          const walkGoalY = Number.isFinite(portal.standY) ? portal.standY : portal.y;
          const distNow = Math.min(
            Math.hypot(player.x - portal.x, player.y - portal.y),
            Math.hypot(player.x - walkGoalX, player.y - walkGoalY)
          );
          if (distNow <= Math.max(0.095, (portal.r || 0.068) * 1.35)) {
            enterPortalCleanly(portal);
          } else {
            walkTo(walkGoalX, walkGoalY, () => {
              enterPortalCleanly(portal);
            });
          }
          return;
        }
      }
    }

    // 3. Direct Click on ANY Interactable Entity -> Immediate Open OR Smooth Walk & Auto-Open on Arrival!
    const clickedEntity = findEntityAtNormPt(mapId, pt);

    if (clickedEntity) {
      if (clickedEntity.kind === 'my_desk' && !st.seatedAtDesk && !st.astral) {
        pendingInteractEntity = null;
        goSitAtMyDesk();
        return;
      }

      if (
        clickedEntity.kind === 'live_peer_pet' ||
        clickedEntity.kind === 'custom_ai_pet' ||
        clickedEntity.kind === 'neighbor_guardian_pet' ||
        clickedEntity.noKeyboardPrompt
      ) {
        pendingInteractEntity = null;
        triggerEntityInteraction(clickedEntity);
        return;
      }

      const xScale = getMapWorldWidth(mapId) / MAP_W;
      const yScale = getMapWorldHeight(mapId) / MAP_H;
      const refX = clickedEntity.kind === 'gallery_museum_artwork' ? (clickedEntity.standX ?? clickedEntity.x) : clickedEntity.x;
      const refY = clickedEntity.kind === 'gallery_museum_artwork' ? (clickedEntity.standY ?? clickedEntity.y) : clickedEntity.y;
      let distNow = Math.hypot((player.x - refX) * xScale, (player.y - refY) * yScale);
      if (Number.isFinite(clickedEntity.standX) && Number.isFinite(clickedEntity.standY) && clickedEntity.kind !== 'gallery_museum_artwork') {
        distNow = Math.min(distNow, Math.hypot((player.x - clickedEntity.standX) * xScale, (player.y - clickedEntity.standY) * yScale));
      }
      const clickImmediateR = clickedEntity.kind === 'gallery_museum_artwork'
        ? 0.24
        : Math.max(0.11, clickedEntity.interactionRadius || 0.095);
      if (distNow <= clickImmediateR) {
        triggerEntityInteraction(clickedEntity);
      } else {
        pendingInteractEntity = clickedEntity;
        walkTo(
          Number.isFinite(clickedEntity.standX) ? clickedEntity.standX : clickedEntity.x,
          Number.isFinite(clickedEntity.standY) ? clickedEntity.standY : clickedEntity.y,
          () => {
            if (pendingInteractEntity && pendingInteractEntity.id === clickedEntity.id) {
              triggerEntityInteraction(clickedEntity);
            }
          }
        );
      }
      return;
    }

    // 4. Pure ground walk
    pendingInteractEntity = null;
    walkTo(pt.x, pt.y);
  }

  let inputEventsBound = false;
  function bindInputEvents() {
    if (!canvas || inputEventsBound) return;
    inputEventsBound = true;

    global.addEventListener('resize', () => {
      cachedCanvasRect = null;
      syncViewportCanvas(true);
    });
    global.addEventListener('scroll', () => {
      cachedCanvasRect = null;
    }, { passive: true });

    canvas.addEventListener('mousemove', e => {
      hoverPt = clientToMapNorm(e.clientX, e.clientY);
      updateCursorStyle();
    });

    canvas.addEventListener('mouseleave', () => {
      hoverPt = { x: -1, y: -1, vx: -1, vy: -1 };
      isHoveringSelfPlayer = false;
      hoveredEntity = null;
      if (canvas) canvas.style.cursor = 'default';
    });

    canvas.addEventListener('click', e => {
      handleCanvasClick(e.clientX, e.clientY, Boolean(e.shiftKey));
    });

    // Mac Trackpad Friendly Wheel Behavior:
    // - Pinch-to-zoom or Ctrl/Cmd + Wheel (`e.ctrlKey || e.metaKey`): smoothly zoom camera!
    // - Standard Mac two-finger scroll or normal mouse wheel (`!e.ctrlKey && !e.metaKey`): smoothly PAN camera (NEVER zoom!)
    canvas.addEventListener('wheel', e => {
      const dlgOpen = Boolean((global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function' && global.OasisDialogue.isOpen()) || isCourtyardMomentsOpen());
      if (dlgOpen) return;
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        const delta = e.deltaY > 0 ? -0.08 : 0.08;
        setCameraZoom(camera.targetUserZoom + delta);
      } else {
        panCameraByWheel(e.deltaX, e.deltaY);
      }
    }, { passive: false });

    const onSceneLangChanged = () => {
      invalidateEntitiesCache();
      try { syncCourtyardOverlayUI(); } catch (_) {}
      try { syncSanctuaryOverlayUI(); } catch (_) {}
      try { syncSkillGardenOverlayUI(); } catch (_) {}
    };
    global.addEventListener('oasis:lang-changed', onSceneLangChanged);
    global.addEventListener('oasis:langChanged', onSceneLangChanged);

    canvas.addEventListener('touchstart', e => {
      if (e.touches && e.touches.length === 1) {
        const t = e.touches[0];
        hoverPt = clientToMapNorm(t.clientX, t.clientY);
      }
    }, { passive: true });

    global.addEventListener('keydown', e => {
      if (e.isComposing || imeComposingNow || e.keyCode === 229 || isEditableElement(e.target) || isEditableElement(document?.activeElement)) return;
      if (isTypingInInput(e)) return;

      const k = (e.key || '').toLowerCase();

      // v10.0 `[H]` / `[?]` Shortcut Cheat-Sheet Toggle (`'ui:toggleShortcuts'`, non-input only!)
      if ((k === 'h' || e.key === '?' || e.key === '？') && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (e.__agyShortcutHandled) return;
        const isModalVisible = () => {
          if (typeof document === 'undefined') return false;
          const el = document.getElementById('shortcut-modal');
          if (!el) return false;
          return el.classList.contains('show') || el.classList.contains('open') || el.classList.contains('active');
        };
        const beforeVis = isModalVisible();
        const ds = getDS();
        if (ds && typeof ds.emit === 'function') {
          ds.emit('ui:toggleShortcuts', { source: 'scene_engine', key: e.key });
        }
        const afterVis = isModalVisible();
        if (afterVis !== beforeVis) {
          e.__agyShortcutHandled = true;
          e.preventDefault();
          e.stopImmediatePropagation();
        }
        return;
      }

      if (grandTour.active && ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'escape'].includes(k)) {
        stopGrandWorldTour('keyboard_takeover');
        if (k === 'escape') {
          e.preventDefault();
          return;
        }
      }

      const dlgOpen = Boolean(global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function' && global.OasisDialogue.isOpen());
      if (k === 'm' && !dlgOpen && !transition.active && !e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (!global.OasisModules?.CozyOnboarding?.openHandbookModal) {
          e.preventDefault();
          openTeleportWaypointGuideMap();
          return;
        }
      }
      if (k === 'c' && !dlgOpen && !transition.active && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        openSelfWardrobe();
        return;
      }
      if ((k === 'e' || (!dlgOpen && k === ' ')) && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (!transition.active) {
          if (activeProximityEntity) {
            e.preventDefault();
            triggerEntityInteraction(activeProximityEntity);
            return;
          }
          const nearPortal = findNearestProximityPortal(getState()?.currentMap || 'studio');
          if (nearPortal) {
            e.preventDefault();
            enterPortalCleanly(nearPortal);
            return;
          }
        }
      }

      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        keys[k] = true;
      }
    });

    global.addEventListener('keyup', e => {
      if (e.isComposing || imeComposingNow || e.keyCode === 229 || isEditableElement(e.target) || isEditableElement(document?.activeElement)) return;
      const k = (e.key || '').toLowerCase();
      keys[k] = false;
    });

    global.addEventListener('blur', () => {
      Object.keys(keys).forEach(k => { keys[k] = false; });
    });

    global.addEventListener('resize', () => {
      cachedCanvasRect = null;
    }, { passive: true });
    global.addEventListener('scroll', () => {
      cachedCanvasRect = null;
    }, { passive: true });
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
          lastNow = global.performance ? global.performance.now() : Date.now();
          cachedCanvasRect = null;
        }
      });
    }
  }

  function updateCursorStyle() {
    if (!canvas) return;
    if (hoverPt.vx < 0 || hoverPt.vx > 1 || hoverPt.vy < 0 || hoverPt.vy > 1) {
      isHoveringSelfPlayer = false;
      canvas.style.cursor = 'default';
      return;
    }
    const dlgOpen = Boolean(global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function' && global.OasisDialogue.isOpen());
    const selfHover = getSelfPlayerScreenMetrics(hoverPt).isHover;
    isHoveringSelfPlayer = Boolean(selfHover && !dlgOpen && !transition.active && !grandTour.active);

    if (
      isHoveringSelfPlayer ||
      pointInScreenHitbox(hoverPt, selfWardrobePillHitbox) ||
      pointInScreenHitbox(hoverPt, selfNameplateHitbox) ||
      pointInScreenHitbox(hoverPt, activeBubbleHitbox) ||
      pointInScreenHitbox(hoverPt, zoomMinusHitbox) ||
      pointInScreenHitbox(hoverPt, zoomPlusHitbox) ||
      pointInScreenHitbox(hoverPt, zoomResetHitbox) ||
      pointInScreenHitbox(hoverPt, compassHitbox) ||
      pointInScreenHitbox(hoverPt, tourStopHitbox) ||
      pointInScreenHitbox(hoverPt, deptPrevHitbox) ||
      pointInScreenHitbox(hoverPt, deptNextHitbox) ||
      pointInScreenHitbox(hoverPt, deptCenterHitbox)
    ) {
      canvas.style.cursor = 'pointer';
      return;
    }
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return;
    const mapMeta = ds.MAPS[st.currentMap];
    if (mapMeta && (mapMeta.portals || []).some(p => {
      const bPos = getPortalBadgePos(p);
      return Math.hypot(hoverPt.x - p.x, hoverPt.y - p.y) <= (p.r || 0.068) * 1.25 ||
        (Math.abs(hoverPt.x - bPos.x) <= 0.135 && Math.abs(hoverPt.y - bPos.y) <= 0.036);
    })) {
      canvas.style.cursor = 'pointer';
      return;
    }
    const overEnt = Boolean(findEntityAtNormPt(st.currentMap, hoverPt));
    canvas.style.cursor = overEnt ? 'pointer' : 'crosshair';
  }

  // --------------------------------------------------------------------------
  // 7. SMOOTH COZY 2.5D HAND-PAINTED CAPSULES, OUTFITS & SPRITE HELPERS
  // --------------------------------------------------------------------------
  function roundedPath(c, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    c.beginPath();
    if (typeof c.roundRect === 'function') {
      c.roundRect(x, y, w, h, rad);
    } else {
      c.moveTo(x + rad, y);
      c.arcTo(x + w, y, x + w, y + h, rad);
      c.arcTo(x + w, y + h, x, y + h, rad);
      c.arcTo(x, y + h, x, y, rad);
      c.arcTo(x, y, x + w, y, rad);
      c.closePath();
    }
  }

  function measureBadgeTextCached(font, text) {
    const key = `${font}|${text}`;
    const hit = badgeTextWidthCache.get(key);
    if (hit !== undefined) return hit;
    ctx.font = font;
    const w = ctx.measureText(text).width;
    if (badgeTextWidthCache.size >= 640) {
      const oldestKey = badgeTextWidthCache.keys().next().value;
      if (oldestKey !== undefined) badgeTextWidthCache.delete(oldestKey);
    }
    badgeTextWidthCache.set(key, w);
    return w;
  }

  function getCachedVerticalCardGradient(c, h, stop0, stop1) {
    const key = `${h}|${stop0}|${stop1}`;
    let g = cachedCardGradMap.get(key);
    if (!g) {
      if (cachedCardGradMap.size >= 32) cachedCardGradMap.clear();
      g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, stop0);
      g.addColorStop(1, stop1);
      cachedCardGradMap.set(key, g);
    }
    return g;
  }

  function drawOutlinedCanvasText(text, x, y, fillCol, strokeW = 3.6) {
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.96)';
    ctx.lineWidth = strokeW;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fillCol;
    ctx.fillText(text, x, y);
  }

  function resolveSpriteSpecies(spriteKey) {
    const s = String(spriteKey || '').toLowerCase();
    if (s.includes('shiba')) return 'shiba';
    if (s.includes('cat')) return 'cat';
    if (s.includes('redpanda') || s.includes('panda')) return 'redpanda';
    if (s.includes('capybara') || s.includes('capy')) return 'capybara';
    if (s.includes('stylist') || s.includes('bunny') || s.includes('rabbit')) return 'bunny';
    return 'otter';
  }

  function drawWorldAvatarOrFallback(px, py, size, opts = {}, fallbackFn = null) {
    const dw = global.DioramaWardrobe;
    if (dw && typeof dw.renderWorldAvatar === 'function') {
      try {
        const dir = (opts.facing != null ? opts.facing : opts.flip) >= 0 ? 1 : -1;
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        const res = dw.renderWorldAvatar(ctx, px, py, size, {
          ...opts,
          facing: dir,
          flip: dir,
        });
        ctx.restore();
        if (res !== false) return true;
      } catch (_) {
        ctx.restore();
      }
    }
    if (typeof fallbackFn === 'function') fallbackFn();
    return false;
  }

  function drawSprite(key, px, py, h, opts = {}) {
    const im = sprites[key];
    if (!im || !im.complete || !im.naturalWidth) return;
    const w = h * (im.naturalWidth / im.naturalHeight);
    const rawFlip = opts.flip || 1;
    const isNativeLeft = NATIVE_LEFT_SPRITES.has(key) || String(key || '').startsWith('char_');
    const drawFlip = isNativeLeft ? -rawFlip : rawFlip;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.translate(px, py);
    if (!opts.noShadow) {
      ctx.fillStyle = opts.shadow || 'rgba(10, 14, 24, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, -2, w * (opts.shadowWidthRatio || 0.30), Math.max(4, w * 0.11), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
    ctx.translate(0, -(opts.bob || 0));
    if (opts.shearX) {
      ctx.transform(1, 0, opts.shearX, 1, 0, 0);
    }
    ctx.scale(drawFlip, 1);
    ctx.drawImage(im, -w / 2, -h, w, h);
    ctx.restore();
  }

  // v33.0 Ergonomic Swivel Chair (`part === 'back' | 'seat'`) + Bent Seated Knees & Typing Paws
  function drawErgonomicSwivelChair(px, py, size, facing, part, t) {
    const sc = Math.max(0.75, (Number(size) || 54) / 56);
    const dir = (facing || 1) >= 0 ? 1 : -1;
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(sc, sc);

    if (part === 'seat') {
      // Ground shadow + 5-star ergonomic swivel caster base beneath lowered seat
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 7, 20, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Caster legs + tiny wheels
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.4;
      [-13, -5, 5, 13].forEach(lx => {
        ctx.beginPath();
        ctx.moveTo(0, 1);
        ctx.lineTo(lx, 6);
        ctx.stroke();
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(lx, 7, 2.0, 0, Math.PI * 2);
        ctx.fill();
      });

      // Pneumatic center stem
      ctx.fillStyle = '#475569';
      ctx.fillRect(-2.4, -7, 4.8, 9);

      // Cushioned ergonomic swivel seat pad
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1.6;
      roundedPath(ctx, -16, -11, 32, 8.5, 4.2);
      ctx.fill();
      ctx.stroke();

      // Warm amber ergonomic cushion piping
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-12, -6.5);
      ctx.lineTo(12, -6.5);
      ctx.stroke();
    } else if (part === 'back') {
      // Curved lumbar swivel backrest & armrest behind the seated character (`-dir`)
      const bx = -dir * 12.5;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(-dir * 8, -8);
      ctx.quadraticCurveTo(bx - dir * 3, -18, bx, -31);
      ctx.stroke();

      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1.7;
      roundedPath(ctx, bx - 6.5, -40, 13, 22, 5.5);
      ctx.fill();
      ctx.stroke();

      // Cushioned headrest highlight
      ctx.fillStyle = '#334155';
      roundedPath(ctx, bx - 4.5, -37, 9, 7, 3);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSeatedBentLegsAndTypingPaws(px, py, size, facing, t, pawHex = '#FDE68A', bob = 0) {
    const sc = Math.max(0.75, (Number(size) || 54) / 56);
    const dir = (facing || 1) >= 0 ? 1 : -1;
    const typeL = Math.sin(t * 11.5) * 2.1;
    const typeR = Math.cos(t * 11.5 + 1.4) * 2.1;

    ctx.save();
    ctx.translate(px, py - bob * 0.45);
    ctx.scale(sc, sc);

    // Bent seated thighs & tucked forward feet resting on front edge of swivel seat
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.4;
    // Near & far bent knees
    roundedPath(ctx, dir > 0 ? -4 : -11, -11.5, 15, 6.2, 3.1);
    ctx.fill();
    ctx.stroke();

    // Tucked cute shoes/paws dangling forward off seat front
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(dir * 9.5, -4.5, 4.2, 2.8, dir * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(dir * 5.2, -3.8, 3.9, 2.6, dir * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Gently alternating typing paws/hands reaching toward desk keyboard!
    ctx.fillStyle = pawHex;
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(dir * 12.5, -21 + typeL, 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(dir * 15.8, -19.5 + typeR, 2.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle glowing keystroke ripple under typing paws
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.58)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(dir * 14.5, -16.5, 6.5, 2.2, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  function drawSeatedWorkerSprite(seatKey, px, py, opts = {}) {
    const t = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
    const rawFlip = opts.flip || 1;
    const facing = -rawFlip;
    const h = opts.height || 58;
    const bob = Number(opts.bob) || 0;
    const seatAnchorY = py + 6;

    drawErgonomicSwivelChair(px, seatAnchorY, h, facing, 'back', t);
    drawErgonomicSwivelChair(px, seatAnchorY, h, facing, 'seat', t);

    const im = sprites[seatKey];
    if (!im || !im.complete || !im.naturalWidth) {
      // Crop lower standing legs so fallback standing sprite sits naturally on swivel cushion!
      const fbIm = sprites[opts.fallbackKey || 'char_otter'];
      if (fbIm && fbIm.complete && fbIm.naturalWidth) {
        const fw = (h - 6) * (fbIm.naturalWidth / fbIm.naturalHeight);
        const fh = h - 6;
        const isNativeLeft = NATIVE_LEFT_SPRITES.has(opts.fallbackKey) || String(opts.fallbackKey || '').startsWith('char_');
        const drawFlip = isNativeLeft ? -facing : facing;
        ctx.save();
        ctx.translate(px, seatAnchorY - 5 - bob);
        ctx.scale(drawFlip, 1);
        ctx.drawImage(
          fbIm,
          0, 0, fbIm.naturalWidth, Math.round(fbIm.naturalHeight * 0.80),
          -fw / 2, -fh * 0.84, fw, fh * 0.80
        );
        ctx.restore();
      } else {
        drawSprite(opts.fallbackKey || 'char_otter', px, seatAnchorY - 4, 46, { ...opts, noShadow: true });
      }
      drawSeatedBentLegsAndTypingPaws(px, seatAnchorY, h, facing, t, '#FDE68A', bob);
      return;
    }

    const w = h * (im.naturalWidth / im.naturalHeight);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.translate(px, seatAnchorY + 2);
    if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
    ctx.translate(0, -bob);
    ctx.scale(rawFlip, 1);
    ctx.drawImage(im, -w / 2, -h, w, h);
    ctx.restore();

    drawSeatedBentLegsAndTypingPaws(px, seatAnchorY, h, facing, t, '#FDE68A', bob);
  }

  // Real-Time 108-Outfit Paper-Doll Overlay (`DioramaWardrobe.renderEquippedOverlay`)
  function drawEquippedOutfitIfAvailable(px, py, size, opts = {}) {
    const dw = global.DioramaWardrobe;
    if (!dw || typeof dw.renderEquippedOverlay !== 'function') return;
    const normOpts = {
      ...opts,
      facing: opts.facing || opts.flip || 1,
      flip: opts.flip || opts.facing || 1,
    };
    try {
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      dw.renderEquippedOverlay(ctx, px, py, size, normOpts);
      ctx.restore();
    } catch (_) {
      ctx.restore();
    }
  }

  function resolveWardrobeAppForScene(dw, opts) {
    if (!dw || typeof dw.resolveAppearance !== 'function') return null;
    try {
      return dw.resolveAppearance(opts.outfit || null, opts);
    } catch (_) {
      return null;
    }
  }

  function drawSpeciesFittedHeadwearAndAcc(px, anchorY, size, species, app, t, isSeated, facing, extra = {}) {
    if (!app) return;
    const dw = global.DioramaWardrobe;
    const s = Math.max(18, Number(size) || 52);
    const c1 = app.colors?.primary || '#2563eb';
    const c2 = app.colors?.secondary || '#93c5fd';
    const c3 = app.colors?.accent || '#fde047';
    const isWalk = Boolean(extra.isWalking);
    const headList = dw && Array.isArray(dw.HEADWEAR_CATALOG) ? dw.HEADWEAR_CATALOG : [];
    const accList = dw && Array.isArray(dw.ACCESSORY_CATALOG) ? dw.ACCESSORY_CATALOG : [];
    const headMeta = headList.find(h => h.id === app.headId);
    const accMeta = accList.find(a => a.id === app.accId);
    const headShape = headMeta ? headMeta.shape : (app.headId && app.headId !== 'head_none' ? 'beret' : 'none');

    ctx.save();
    ctx.translate(Math.round(px), Math.round(anchorY));
    ctx.scale(facing >= 0 ? 1 : -1, 1);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 1. Quadruped / Avian / CloudSpirit Fitted Vest / Saddle (preserves iconic faces, neck bell & bow!)
    if (species === 'corgi') {
      const vx = isWalk ? -0.24 * s : -0.18 * s;
      const vy = isWalk ? -0.44 * s : -0.34 * s;
      const vw = 0.28 * s;
      const vh = 0.16 * s;
      ctx.fillStyle = c1;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.58)';
      ctx.lineWidth = Math.max(1.0, s * 0.022);
      roundedPath(ctx, vx, vy, vw, vh, vh * 0.44);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c3;
      roundedPath(ctx, vx + vw * 0.16, vy + vh * 0.30, vw * 0.68, vh * 0.22, vh * 0.10);
      ctx.fill();
    } else if (species === 'goose') {
      const vx = -0.21 * s;
      const vy = -0.45 * s;
      const vw = 0.34 * s;
      const vh = 0.21 * s;
      ctx.fillStyle = c1;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.58)';
      ctx.lineWidth = Math.max(1.0, s * 0.022);
      roundedPath(ctx, vx, vy, vw, vh, vh * 0.44);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c3;
      roundedPath(ctx, vx + vw * 0.16, vy + vh * 0.28, vw * 0.68, vh * 0.22, vh * 0.10);
      ctx.fill();
    } else if (species === 'cloudspirit') {
      const vx = -0.18 * s;
      const vy = -0.35 * s;
      const vw = 0.36 * s;
      const vh = 0.14 * s;
      ctx.fillStyle = c1;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.52)';
      ctx.lineWidth = Math.max(1.0, s * 0.020);
      roundedPath(ctx, vx, vy, vw, vh, vh * 0.44);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c3;
      roundedPath(ctx, vx + vw * 0.16, vy + vh * 0.30, vw * 0.68, vh * 0.24, vh * 0.10);
      ctx.fill();
    }

    // 2. Species-Calibrated Headwear Anchor
    if (headShape && headShape !== 'none') {
      const hCfg = species === 'corgi'
        ? { hx: isWalk ? 0.19 * s : 0.06 * s, hy: -0.90 * s, sc: 0.78 }
        : species === 'goose'
          ? { hx: 0.11 * s, hy: -0.96 * s, sc: 0.72 }
          : species === 'nailong'
            ? { hx: 0.02 * s, hy: isSeated ? -1.02 * s : -0.98 * s, sc: 0.96 }
            : { hx: 0.01 * s, hy: isSeated ? -0.98 * s : -0.94 * s, sc: 0.94 };

      ctx.save();
      ctx.translate(hCfg.hx, hCfg.hy);
      ctx.scale(hCfg.sc, hCfg.sc);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.lineWidth = Math.max(1.2, s * 0.025);

      if (headShape === 'royal_crown' || headShape === 'lotus_crown' || headShape === 'elf_wreath') {
        if (headShape === 'elf_wreath') {
          ctx.strokeStyle = '#10b981';
          ctx.lineWidth = Math.max(2.0, s * 0.048);
          ctx.beginPath();
          ctx.ellipse(0, 0.03 * s, 0.22 * s, 0.052 * s, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = c3;
          for (let k = -2; k <= 2; k++) {
            ctx.beginPath();
            ctx.arc(k * 0.075 * s, 0.03 * s, 0.024 * s, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.moveTo(-0.15 * s, 0.02 * s);
          ctx.lineTo(-0.17 * s, -0.11 * s);
          ctx.lineTo(-0.07 * s, -0.04 * s);
          ctx.lineTo(0, -0.15 * s);
          ctx.lineTo(0.07 * s, -0.04 * s);
          ctx.lineTo(0.17 * s, -0.11 * s);
          ctx.lineTo(0.15 * s, 0.02 * s);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = c1;
          ctx.beginPath();
          ctx.arc(0, -0.055 * s, 0.03 * s, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (headShape === 'cap' || headShape === 'captain_cap') {
        ctx.fillStyle = headShape === 'captain_cap' ? '#ffffff' : c1;
        ctx.beginPath();
        ctx.arc(0, 0.02 * s, 0.20 * s, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = headShape === 'captain_cap' ? '#0f172a' : c2;
        roundedPath(ctx, 0.04 * s, -0.01 * s, 0.22 * s, 0.05 * s, 0.025 * s);
        ctx.fill();
        ctx.stroke();
      } else if (headShape === 'wizard_hat') {
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.ellipse(0, 0.02 * s, 0.28 * s, 0.055 * s, -0.05, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-0.15 * s, 0.01 * s);
        ctx.quadraticCurveTo(-0.04 * s, -0.29 * s, -0.16 * s, -0.25 * s);
        ctx.quadraticCurveTo(0.05 * s, -0.20 * s, 0.15 * s, 0.01 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = c3;
        roundedPath(ctx, -0.14 * s, -0.03 * s, 0.28 * s, 0.038 * s, 0.018 * s);
        ctx.fill();
      } else if (headShape === 'sunhat' || headShape === 'bamboo_hat') {
        ctx.fillStyle = headShape === 'bamboo_hat' ? '#d6b37c' : '#fde68a';
        ctx.beginPath();
        ctx.ellipse(0, 0.02 * s, 0.30 * s, 0.064 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        if (headShape === 'bamboo_hat') {
          ctx.moveTo(-0.25 * s, 0.02 * s);
          ctx.quadraticCurveTo(0, -0.20 * s, 0.25 * s, 0.02 * s);
        } else {
          ctx.arc(0, 0.02 * s, 0.17 * s, Math.PI, 0);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (headShape === 'headphones') {
        ctx.strokeStyle = c2;
        ctx.lineWidth = Math.max(2.0, s * 0.048);
        ctx.beginPath();
        ctx.arc(0, 0.13 * s, 0.22 * s, Math.PI * 1.08, Math.PI * 1.92);
        ctx.stroke();
        ctx.fillStyle = c1;
        ctx.strokeStyle = c3;
        ctx.lineWidth = Math.max(1.0, s * 0.022);
        [-0.19 * s, 0.19 * s].forEach(ex => {
          ctx.beginPath();
          ctx.ellipse(ex, 0.15 * s, 0.052 * s, 0.078 * s, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
      } else {
        // Cozy beret / hood / beanie
        ctx.rotate(-0.10);
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.ellipse(0, -0.01 * s, 0.22 * s, 0.09 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = c3;
        ctx.beginPath();
        ctx.arc(0, -0.095 * s, 0.024 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. Species-Calibrated Front Accessories (`face`, `neck`, `hand`, `shoulder`)
    if (accMeta && accMeta.slot && accMeta.slot !== 'none' && accMeta.slot !== 'wings' && accMeta.slot !== 'back' && accMeta.slot !== 'aura') {
      if (accMeta.slot === 'face') {
        const dark = accMeta.id === 'acc_sunglasses';
        ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(224, 242, 254, 0.44)';
        ctx.strokeStyle = dark ? c3 : '#fbbf24';
        ctx.lineWidth = Math.max(1.1, s * 0.024);
        if (species === 'goose') {
          ctx.beginPath();
          ctx.arc(0.09 * s, -0.83 * s, 0.044 * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (species === 'corgi') {
          const ex = isWalk ? 0.21 * s : 0.13 * s;
          const ey = isWalk ? -0.56 * s : -0.58 * s;
          roundedPath(ctx, ex - 0.08 * s, ey - 0.03 * s, 0.085 * s, 0.058 * s, 0.025 * s);
          ctx.fill();
          ctx.stroke();
          roundedPath(ctx, ex + 0.02 * s, ey - 0.03 * s, 0.085 * s, 0.058 * s, 0.025 * s);
          ctx.fill();
          ctx.stroke();
        } else {
          const gy = species === 'cloudspirit' ? -0.515 * s : -0.745 * s;
          roundedPath(ctx, -0.10 * s, gy - 0.032 * s, 0.095 * s, 0.064 * s, 0.028 * s);
          ctx.fill();
          ctx.stroke();
          roundedPath(ctx, 0.07 * s, gy - 0.032 * s, 0.095 * s, 0.064 * s, 0.028 * s);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-0.005 * s, gy);
          ctx.lineTo(0.07 * s, gy);
          ctx.stroke();
        }
      } else if (accMeta.slot === 'neck') {
        const nx = species === 'goose' ? 0.07 * s : (species === 'corgi' ? (isWalk ? 0.08 * s : 0.04 * s) : 0);
        const ny = species === 'goose' ? -0.63 * s : (species === 'corgi' ? -0.42 * s : -0.54 * s);
        ctx.fillStyle = c3;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)';
        ctx.lineWidth = Math.max(1, s * 0.02);
        roundedPath(ctx, nx - 0.13 * s, ny - 0.025 * s, 0.26 * s, 0.06 * s, 0.028 * s);
        ctx.fill();
        ctx.stroke();
      } else if (accMeta.slot === 'hand' && !isSeated) {
        const hx = species === 'corgi' ? 0.30 * s : (species === 'goose' ? 0.25 * s : 0.285 * s);
        const hy = species === 'corgi' ? -0.26 * s : (species === 'goose' ? -0.35 * s : -0.37 * s);
        ctx.save();
        ctx.translate(hx, hy + Math.sin(t * 3.5) * 0.014 * s);
        if (accMeta.id === 'acc_iced_kopi' || accMeta.id === 'acc_boba_jumbo') {
          ctx.fillStyle = accMeta.id === 'acc_boba_jumbo' ? '#fde68a' : '#d97706';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(1.1, s * 0.024);
          roundedPath(ctx, -0.055 * s, -0.065 * s, 0.11 * s, 0.14 * s, 0.03 * s);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.strokeStyle = accMeta.id === 'acc_bamboo_scroll' ? '#22c55e' : '#fbbf24';
          ctx.lineWidth = Math.max(1.8, s * 0.034);
          ctx.beginPath();
          ctx.moveTo(-0.015 * s, 0.09 * s);
          ctx.lineTo(0.05 * s, -0.19 * s);
          ctx.stroke();
          ctx.fillStyle = c3;
          ctx.beginPath();
          ctx.arc(0.055 * s, -0.20 * s, 0.042 * s, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // Original Vector Cute Avatar Renderers for `nailong` (软萌小奶龙) & `cloudspirit` (棉花糖云团) + 10-Species Dispatcher!
  function drawCuteNailongAvatar(px, py, size, opts = {}) {
    const s = Math.max(24, Number(size) || 54);
    const isSeated = opts.pose === 'seated';
    const dirX = (opts.facing != null ? Number(opts.facing) : (opts.flip != null ? Number(opts.flip) : 1)) < 0 ? -1 : 1;
    const wp = Number(opts.walkPhase) || 0;
    const swing = !isSeated && opts.pose === 'walk' ? Math.sin(wp) : 0;
    const bob = Number(opts.bob) || 0;
    const t = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;

    ctx.save();
    ctx.translate(Math.round(px), Math.round(py));
    if (!opts.noShadow) {
      ctx.fillStyle = 'rgba(28, 18, 8, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, isSeated ? -2 : 0, s * 0.30, s * 0.10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.translate(0, (isSeated ? 6 : 0) - bob);
    ctx.scale(dirX, 1);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Chubby wagging yellow dino tail + orange dorsal spikes
    const wag = Math.sin(t * 5.2) * 0.04 * s;
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-0.14 * s, -0.22 * s);
    ctx.quadraticCurveTo(-0.36 * s, -0.18 * s + wag, -0.34 * s, -0.30 * s + wag);
    ctx.quadraticCurveTo(-0.24 * s, -0.34 * s, -0.12 * s, -0.34 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cute orange-amber dorsal spikes along back
    const spikes = [[-0.20, -0.46, 0.06], [-0.18, -0.60, 0.065], [-0.13, -0.76, 0.055]];
    ctx.fillStyle = '#fb923c';
    spikes.forEach(([sx, sy, sr]) => {
      ctx.beginPath();
      ctx.arc(sx * s, sy * s, sr * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Stubby chubby dino feet
    ctx.fillStyle = '#eab308';
    if (!isSeated) {
      roundedPath(ctx, -0.16 * s - swing * 0.04 * s, -0.13 * s, 0.12 * s, 0.12 * s, 0.05 * s);
      ctx.fill();
      ctx.stroke();
      roundedPath(ctx, 0.04 * s + swing * 0.04 * s, -0.13 * s, 0.12 * s, 0.12 * s, 0.05 * s);
      ctx.fill();
      ctx.stroke();
    }

    // Plump sunny-buttercup dino torso + creamy vanilla belly patch
    ctx.fillStyle = '#fde047';
    roundedPath(ctx, -0.21 * s, -0.56 * s, 0.42 * s, 0.44 * s, 0.19 * s);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.ellipse(0.05 * s, -0.33 * s, 0.13 * s, 0.16 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(180, 83, 9, 0.35)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-0.02 * s, -0.36 * s);
    ctx.lineTo(0.12 * s, -0.36 * s);
    ctx.moveTo(-0.01 * s, -0.29 * s);
    ctx.lineTo(0.11 * s, -0.29 * s);
    ctx.stroke();

    // Plump round baby-dragon head + two stubby top horns
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.6;
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(-0.07 * s, -0.92 * s, 0.052 * s, 0, Math.PI * 2);
    ctx.arc(0.08 * s, -0.92 * s, 0.052 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.ellipse(0.02 * s, -0.73 * s, 0.24 * s, 0.20 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rosy cheeks, starry eyes & joyful smile
    ctx.fillStyle = 'rgba(244, 114, 182, 0.58)';
    ctx.beginPath();
    ctx.arc(-0.09 * s, -0.68 * s, 0.044 * s, 0, Math.PI * 2);
    ctx.arc(0.17 * s, -0.68 * s, 0.044 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1e1b18';
    ctx.beginPath();
    ctx.arc(-0.04 * s, -0.74 * s, 0.036 * s, 0, Math.PI * 2);
    ctx.arc(0.12 * s, -0.74 * s, 0.036 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-0.05 * s, -0.752 * s, 0.013 * s, 0, Math.PI * 2);
    ctx.arc(0.11 * s, -0.752 * s, 0.013 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0.045 * s, -0.68 * s, 0.052 * s, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // Cute waving / typing little yellow arms
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#451a03';
    const armTap = isSeated ? Math.sin(t * 10) * 0.02 * s : swing * 0.03 * s;
    ctx.beginPath();
    ctx.arc(0.20 * s, -0.42 * s + armTap, 0.048 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function drawCuteCloudSpiritAvatar(px, py, size, opts = {}) {
    const s = Math.max(24, Number(size) || 54);
    const isSeated = opts.pose === 'seated';
    const dirX = (opts.facing != null ? Number(opts.facing) : (opts.flip != null ? Number(opts.flip) : 1)) < 0 ? -1 : 1;
    const t = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
    const hoverFloat = Math.sin(t * 3.4) * 2.6 + (Number(opts.bob) || 0);

    ctx.save();
    ctx.translate(Math.round(px), Math.round(py));
    if (!opts.noShadow) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
      ctx.beginPath();
      ctx.ellipse(0, isSeated ? -2 : 0, s * 0.30, s * 0.10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.translate(0, (isSeated ? 4 : -3) - hoverFloat);
    ctx.scale(dirX, 1);

    // Pastel aura behind marshmallow cloud
    ctx.fillStyle = 'rgba(186, 230, 253, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, -0.48 * s, 0.33 * s, 0.28 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Scalloped marshmallow cloud silhouette (crisp soft-slate outline + pure white puff fill)
    const puffs = [
      [0, -0.48, 0.24],
      [-0.18, -0.42, 0.155],
      [0.18, -0.42, 0.155],
      [-0.12, -0.60, 0.16],
      [0.11, -0.60, 0.16],
      [0, -0.66, 0.165],
      [-0.09, -0.30, 0.13],
      [0.09, -0.30, 0.13],
    ];
    ctx.fillStyle = '#475569';
    puffs.forEach(([cxp, cyp, cr]) => {
      ctx.beginPath();
      ctx.arc(cxp * s, cyp * s, (cr + 0.026) * s, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#e0f2fe';
    puffs.forEach(([cxp, cyp, cr]) => {
      ctx.beginPath();
      ctx.arc(cxp * s, (cyp + 0.015) * s, cr * s, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#ffffff';
    puffs.forEach(([cxp, cyp, cr]) => {
      ctx.beginPath();
      ctx.arc(cxp * s, cyp * s, cr * 0.96 * s, 0, Math.PI * 2);
      ctx.fill();
    });

    // Floating golden starlight charm above head
    const starY = -0.89 * s + Math.sin(t * 4.5) * 1.8;
    const sr = 0.075 * s;
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, starY - sr);
    ctx.quadraticCurveTo(0, starY, sr, starY);
    ctx.quadraticCurveTo(0, starY, 0, starY + sr);
    ctx.quadraticCurveTo(0, starY, -sr, starY);
    ctx.quadraticCurveTo(0, starY, 0, starY - sr);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Kawaii pastel pink blush, starry eyes & ':3' smile
    ctx.fillStyle = 'rgba(244, 114, 182, 0.60)';
    ctx.beginPath();
    ctx.arc(-0.11 * s, -0.46 * s, 0.048 * s, 0, Math.PI * 2);
    ctx.arc(0.17 * s, -0.46 * s, 0.048 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(-0.05 * s, -0.52 * s, 0.035 * s, 0, Math.PI * 2);
    ctx.arc(0.11 * s, -0.52 * s, 0.035 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-0.06 * s, -0.532 * s, 0.013 * s, 0, Math.PI * 2);
    ctx.arc(0.10 * s, -0.532 * s, 0.013 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0.00 * s, -0.455 * s);
    ctx.quadraticCurveTo(0.016 * s, -0.43 * s, 0.032 * s, -0.46 * s);
    ctx.quadraticCurveTo(0.048 * s, -0.43 * s, 0.064 * s, -0.455 * s);
    ctx.stroke();

    ctx.restore();
  }

  const ZODIAC_CHIBI_SPECIES_CFG = Object.freeze({
    fox:     { fur: '#F97316', belly: '#FFFBEB', earIn: '#FEF3C7', accent: '#FACC15', paw: '#7C2D12' },
    rat:     { fur: '#94A3B8', belly: '#F8FAFC', earIn: '#FDA4AF', accent: '#F472B6', paw: '#FBCFE8' },
    ox:      { fur: '#FFFBEB', belly: '#FEF3C7', earIn: '#FDA4AF', accent: '#F59E0B', paw: '#451A03' },
    tiger:   { fur: '#FB923C', belly: '#FFF7ED', earIn: '#FED7AA', accent: '#1E1B18', paw: '#FFF7ED' },
    dragon:  { fur: '#38BDF8', belly: '#E0F2FE', earIn: '#BAE6FD', accent: '#F59E0B', paw: '#7DD3FC' },
    snake:   { fur: '#A7F3D0', belly: '#ECFDF5', earIn: '#D1FAE5', accent: '#FACC15', paw: '#6EE7B7' },
    horse:   { fur: '#B45309', belly: '#FEF3C7', earIn: '#FDE68A', accent: '#451A03', paw: '#292524' },
    goat:    { fur: '#FFFBEB', belly: '#FFFFFF', earIn: '#FBCFE8', accent: '#D97706', paw: '#78350F' },
    monkey:  { fur: '#92400E', belly: '#FDE68A', earIn: '#FDBA74', accent: '#FACC15', paw: '#FDE68A' },
    rooster: { fur: '#FDE047', belly: '#FEF9C3', earIn: '#EF4444', accent: '#DC2626', paw: '#F97316' },
    pig:     { fur: '#FBCFE8', belly: '#FDF2F8', earIn: '#F472B6', accent: '#EC4899', paw: '#F472B6' },
  });

  function drawCuteZodiacChibiAvatarOnCtx(targetCtx, px, py, size, speciesId, opts = {}) {
    const c = targetCtx || ctx;
    if (!c) return false;
    const sp = String(speciesId || 'fox').trim().toLowerCase();
    const pal = ZODIAC_CHIBI_SPECIES_CFG[sp];
    if (!pal) return false;
    const s = Math.max(24, Number(size) || 54);
    const isSeated = opts.pose === 'seated';
    const dirX = (opts.facing != null ? Number(opts.facing) : (opts.flip != null ? Number(opts.flip) : 1)) < 0 ? -1 : 1;
    const t = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
    const bobVal = Number(opts.bob) || 0;
    const wp = Number(opts.walkPhase) || 0;
    const isWalk = !isSeated && opts.pose === 'walk' && wp > 0;
    const swing = isWalk ? Math.sin(wp * 2.4) : Math.sin(t * 2.5) * 0.18;

    c.save();
    c.translate(Math.round(px), Math.round(py));
    if (!opts.noShadow && !isSeated) {
      c.fillStyle = 'rgba(15, 23, 42, 0.24)';
      c.beginPath();
      c.ellipse(0, 0, s * 0.28, s * 0.10, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.translate(0, (isSeated ? 4 : 0) - bobVal);
    c.scale(dirX, 1);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const strokeDark = '#2A1E17';
    const lw = Math.max(1.5, s * 0.036);

    // 1. Animated Species Tail behind torso
    c.save();
    const wag = Math.sin(t * 4.2) * 0.14;
    c.translate(-0.14 * s, -0.24 * s);
    c.rotate(wag);
    c.lineWidth = lw;
    c.strokeStyle = strokeDark;
    if (sp === 'fox') {
      c.fillStyle = pal.fur;
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(-0.28 * s, -0.18 * s, -0.22 * s, 0.06 * s);
      c.quadraticCurveTo(-0.12 * s, 0.14 * s, 0, 0.05 * s);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#FFFBEB';
      c.beginPath();
      c.arc(-0.20 * s, -0.04 * s, 0.065 * s, 0, Math.PI * 2);
      c.fill();
    } else if (sp === 'tiger' || sp === 'monkey' || sp === 'rat' || sp === 'dragon' || sp === 'snake') {
      c.strokeStyle = strokeDark;
      c.lineWidth = lw + 2.4;
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(-0.22 * s, -0.06 * s, -0.20 * s, -0.22 * s);
      c.stroke();
      c.strokeStyle = sp === 'rat' ? '#FDA4AF' : pal.fur;
      c.lineWidth = lw + 0.8;
      c.stroke();
    } else if (sp === 'horse' || sp === 'rooster') {
      c.fillStyle = sp === 'horse' ? '#451A03' : '#F59E0B';
      c.beginPath();
      c.ellipse(-0.14 * s, -0.05 * s, 0.11 * s, 0.06 * s, -0.4, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    } else {
      c.fillStyle = pal.belly;
      c.beginPath();
      c.arc(-0.10 * s, -0.02 * s, 0.065 * s, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    c.restore();

    // 2. Cute Stepping Feet (when standing/walking)
    if (!isSeated) {
      const lFootY = Math.max(-4, swing * 3.2);
      const rFootY = Math.max(-4, -swing * 3.2);
      c.fillStyle = pal.paw;
      c.strokeStyle = strokeDark;
      c.lineWidth = lw;
      c.beginPath();
      c.ellipse(-0.09 * s, -0.06 * s - lFootY * 0.4, 0.072 * s, 0.055 * s, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.beginPath();
      c.ellipse(0.10 * s, -0.06 * s - rFootY * 0.4, 0.072 * s, 0.055 * s, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }

    // 3. Plump Chibi Torso & Belly Patch
    c.fillStyle = pal.fur;
    c.strokeStyle = strokeDark;
    c.lineWidth = lw;
    c.beginPath();
    c.ellipse(0, -0.31 * s, 0.20 * s, 0.21 * s, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.fillStyle = pal.belly;
    c.beginPath();
    c.ellipse(0.02 * s, -0.29 * s, 0.12 * s, 0.13 * s, 0, 0, Math.PI * 2);
    c.fill();

    if (sp === 'ox') {
      c.fillStyle = '#292524';
      c.beginPath();
      c.ellipse(-0.11 * s, -0.33 * s, 0.055 * s, 0.042 * s, 0.3, 0, Math.PI * 2);
      c.fill();
    }

    // 4. Ears / Horns / Antlers / Comb behind & atop Head
    const headY = -0.68 * s;
    c.lineWidth = lw;
    c.strokeStyle = strokeDark;
    if (sp === 'fox') {
      for (const sgn of [-1, 1]) {
        c.fillStyle = pal.fur;
        c.beginPath();
        c.moveTo(sgn * 0.08 * s, headY - 0.12 * s);
        c.lineTo(sgn * 0.24 * s, headY - 0.34 * s);
        c.lineTo(sgn * 0.23 * s, headY - 0.04 * s);
        c.closePath();
        c.fill();
        c.stroke();
        c.fillStyle = pal.earIn;
        c.beginPath();
        c.moveTo(sgn * 0.11 * s, headY - 0.12 * s);
        c.lineTo(sgn * 0.21 * s, headY - 0.27 * s);
        c.lineTo(sgn * 0.20 * s, headY - 0.08 * s);
        c.closePath();
        c.fill();
      }
    } else if (sp === 'rat') {
      for (const sgn of [-1, 1]) {
        c.fillStyle = pal.fur;
        c.beginPath();
        c.arc(sgn * 0.20 * s, headY - 0.16 * s, 0.115 * s, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = pal.earIn;
        c.beginPath();
        c.arc(sgn * 0.20 * s, headY - 0.16 * s, 0.068 * s, 0, Math.PI * 2);
        c.fill();
      }
    } else if (sp === 'ox' || sp === 'goat') {
      for (const sgn of [-1, 1]) {
        c.fillStyle = pal.accent;
        c.beginPath();
        c.moveTo(sgn * 0.10 * s, headY - 0.15 * s);
        c.quadraticCurveTo(sgn * 0.23 * s, headY - 0.30 * s, sgn * 0.16 * s, headY - 0.32 * s);
        c.quadraticCurveTo(sgn * 0.13 * s, headY - 0.21 * s, sgn * 0.06 * s, headY - 0.16 * s);
        c.closePath();
        c.fill();
        c.stroke();
      }
    } else if (sp === 'dragon') {
      for (const sgn of [-1, 1]) {
        c.strokeStyle = strokeDark;
        c.lineWidth = lw + 2.2;
        c.beginPath();
        c.moveTo(sgn * 0.10 * s, headY - 0.15 * s);
        c.lineTo(sgn * 0.19 * s, headY - 0.33 * s);
        c.moveTo(sgn * 0.15 * s, headY - 0.25 * s);
        c.lineTo(sgn * 0.23 * s, headY - 0.26 * s);
        c.stroke();
        c.strokeStyle = '#F59E0B';
        c.lineWidth = lw + 0.4;
        c.stroke();
      }
    } else if (sp === 'rooster') {
      c.fillStyle = '#EF4444';
      c.strokeStyle = strokeDark;
      c.lineWidth = lw;
      for (let k = -1; k <= 1; k++) {
        c.beginPath();
        c.ellipse(k * 0.055 * s, headY - (0.21 + (k === 0 ? 0.03 : 0)) * s, 0.042 * s, 0.065 * s, k * 0.22, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
    } else if (sp === 'monkey') {
      for (const sgn of [-1, 1]) {
        c.fillStyle = pal.fur;
        c.beginPath();
        c.arc(sgn * 0.24 * s, headY + 0.01 * s, 0.075 * s, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = pal.earIn;
        c.beginPath();
        c.arc(sgn * 0.24 * s, headY + 0.01 * s, 0.042 * s, 0, Math.PI * 2);
        c.fill();
      }
    } else if (sp !== 'snake') {
      for (const sgn of [-1, 1]) {
        c.fillStyle = pal.fur;
        c.beginPath();
        c.ellipse(sgn * 0.16 * s, headY - 0.16 * s, 0.068 * s, 0.088 * s, sgn * 0.28, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = pal.earIn;
        c.beginPath();
        c.ellipse(sgn * 0.16 * s, headY - 0.16 * s, 0.036 * s, 0.050 * s, sgn * 0.28, 0, Math.PI * 2);
        c.fill();
      }
    }

    // 5. Kawaii Round Chibi Head
    c.fillStyle = pal.fur;
    c.strokeStyle = strokeDark;
    c.lineWidth = lw;
    c.beginPath();
    c.ellipse(0.01 * s, headY, 0.24 * s, 0.20 * s, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Species Face Masks / Forehead Crests
    if (sp === 'monkey') {
      c.fillStyle = pal.belly;
      c.beginPath();
      c.ellipse(0.02 * s, headY + 0.03 * s, 0.17 * s, 0.13 * s, 0, 0, Math.PI * 2);
      c.fill();
      // Golden Sun Wukong circlet
      c.strokeStyle = '#FACC15';
      c.lineWidth = 2.2;
      c.beginPath();
      c.arc(0.01 * s, headY - 0.06 * s, 0.21 * s, Math.PI * 1.12, Math.PI * 1.88);
      c.stroke();
    } else if (sp === 'goat') {
      c.fillStyle = '#FFFFFF';
      for (const dx of [-0.07, 0, 0.07]) {
        c.beginPath();
        c.arc((0.01 + dx) * s, headY - 0.17 * s, 0.06 * s, 0, Math.PI * 2);
        c.fill();
      }
    } else if (sp === 'tiger') {
      c.strokeStyle = '#1E1B18';
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(-0.05 * s, headY - 0.13 * s); c.lineTo(0.07 * s, headY - 0.13 * s);
      c.moveTo(-0.04 * s, headY - 0.09 * s); c.lineTo(0.06 * s, headY - 0.09 * s);
      c.moveTo(0.01 * s, headY - 0.15 * s);  c.lineTo(0.01 * s, headY - 0.06 * s);
      c.stroke();
    } else if (sp === 'fox') {
      c.fillStyle = '#FDE047';
      c.beginPath();
      c.arc(0.02 * s, headY - 0.11 * s, 0.032 * s, 0, Math.PI * 2);
      c.fill();
    } else if (sp === 'horse') {
      c.fillStyle = '#451A03';
      c.beginPath();
      c.ellipse(0.01 * s, headY - 0.18 * s, 0.08 * s, 0.045 * s, -0.15, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#FFFBEB';
      c.beginPath();
      c.moveTo(0.02 * s, headY - 0.12 * s);
      c.lineTo(0.048 * s, headY - 0.06 * s);
      c.lineTo(0.02 * s, headY - 0.01 * s);
      c.lineTo(-0.008 * s, headY - 0.06 * s);
      c.closePath();
      c.fill();
    } else if (sp === 'snake') {
      c.fillStyle = '#FACC15';
      c.strokeStyle = strokeDark;
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(-0.06 * s, headY - 0.18 * s);
      c.lineTo(-0.04 * s, headY - 0.25 * s);
      c.lineTo(0.01 * s, headY - 0.20 * s);
      c.lineTo(0.06 * s, headY - 0.25 * s);
      c.lineTo(0.08 * s, headY - 0.18 * s);
      c.closePath();
      c.fill();
      c.stroke();
    }

    // 6. Rosy Cheeks, Eyes & Cute Snout/Beak
    c.fillStyle = 'rgba(244, 114, 182, 0.56)';
    c.beginPath();
    c.arc(-0.11 * s, headY + 0.04 * s, 0.044 * s, 0, Math.PI * 2);
    c.arc(0.15 * s, headY + 0.04 * s, 0.044 * s, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#1E1B18';
    c.beginPath();
    c.arc(-0.05 * s, headY - 0.01 * s, 0.036 * s, 0, Math.PI * 2);
    c.arc(0.10 * s, headY - 0.01 * s, 0.036 * s, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.arc(-0.06 * s, headY - 0.022 * s, 0.013 * s, 0, Math.PI * 2);
    c.arc(0.09 * s, headY - 0.022 * s, 0.013 * s, 0, Math.PI * 2);
    c.fill();

    if (sp === 'pig' || sp === 'ox') {
      c.fillStyle = '#FDA4AF';
      c.strokeStyle = strokeDark;
      c.lineWidth = 1.3;
      c.beginPath();
      c.ellipse(0.03 * s, headY + 0.055 * s, 0.068 * s, 0.044 * s, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#881337';
      c.beginPath();
      c.arc(0.01 * s, headY + 0.055 * s, 0.013 * s, 0, Math.PI * 2);
      c.arc(0.05 * s, headY + 0.055 * s, 0.013 * s, 0, Math.PI * 2);
      c.fill();
    } else if (sp === 'rooster') {
      c.fillStyle = '#F97316';
      c.strokeStyle = strokeDark;
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(0.00 * s, headY + 0.03 * s);
      c.lineTo(0.08 * s, headY + 0.055 * s);
      c.lineTo(0.01 * s, headY + 0.085 * s);
      c.closePath();
      c.fill();
      c.stroke();
    } else {
      c.strokeStyle = strokeDark;
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(0.00 * s, headY + 0.055 * s);
      c.quadraticCurveTo(0.018 * s, headY + 0.08 * s, 0.035 * s, headY + 0.05 * s);
      c.quadraticCurveTo(0.052 * s, headY + 0.08 * s, 0.070 * s, headY + 0.055 * s);
      c.stroke();
      if (sp === 'rat') {
        c.lineWidth = 1.1;
        c.beginPath();
        c.moveTo(-0.14 * s, headY + 0.03 * s); c.lineTo(-0.23 * s, headY + 0.01 * s);
        c.moveTo(0.16 * s, headY + 0.03 * s);  c.lineTo(0.25 * s, headY + 0.01 * s);
        c.stroke();
      }
    }

    // 7. Cute Waving / Typing Little Paws
    const armTap = isSeated ? Math.sin(t * 10) * 0.02 * s : swing * 0.03 * s;
    c.fillStyle = pal.fur;
    c.strokeStyle = strokeDark;
    c.lineWidth = lw;
    c.beginPath();
    c.arc(-0.18 * s, -0.34 * s - armTap, 0.046 * s, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.beginPath();
    c.arc(0.19 * s, -0.34 * s + armTap, 0.046 * s, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.restore();
    return true;
  }

  const LEGENDARY_FLYING_OUTFIT_SET = new Set([
    'outfit_091', 'outfit_092', 'outfit_096', 'outfit_100',
    'outfit_101', 'outfit_102', 'outfit_107', 'outfit_108',
  ]);

  // v33.2 Universal Outfit Trim + Flying Walk (`飞着走路`) + Enlarged Glamorous 5★ SSR Outfits
  function drawLegendaryAndEnhancedOutfitVfx(px, py, size, outfitId, app, facing, t, layer, bob = 0) {
    const oid = String(outfitId || (app && (app.outfitId || app.id)) || '');
    if (!oid && !app) return;
    const sc = Math.max(0.76, (Number(size) || 54) / 54);
    const dir = (facing || 1) >= 0 ? 1 : -1;

    ctx.save();
    ctx.translate(px, py);
    ctx.scale(sc, sc);

    // 1. 5★ SSR #1: `outfit_091` / `outfit_092` — 晨曦天鹅绒·流光羽翼礼服 (Giant 96px 6-Wing Swan/Seraph Wings + Celestial Magic Circle)
    if (oid === 'outfit_091' || oid === 'outfit_092') {
      if (layer === 'under') {
        // Large rotating golden starlight magic circle anchored on floor
        ctx.save();
        ctx.translate(0, 2);
        ctx.scale(1, 0.44);
        ctx.rotate(t * 0.9);
        const rg = ctx.createRadialGradient(0, 0, 6, 0, 0, 44);
        rg.addColorStop(0, 'rgba(254, 240, 138, 0.38)');
        rg.addColorStop(0.7, 'rgba(250, 204, 21, 0.16)');
        rg.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(0, 0, 44, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.92)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, 42, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 251, 235, 0.78)';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const a2 = ((i + 2) * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 40, Math.sin(a) * 40);
          ctx.lineTo(Math.cos(a2) * 40, Math.sin(a2) * 40);
          ctx.stroke();
        }
        ctx.restore();

        // 6 Giant Articulated Feathered Ivory-Gold Wings (`spanX = 48px` -> 96px total wingspan!)
        ctx.save();
        ctx.translate(0, -28 - bob);
        for (let pair = 0; pair < 3; pair++) {
          const flap = Math.sin(t * 3.8 - pair * 0.52) * 0.22;
          const spanX = 48 - pair * 8;
          const baseY = -10 + pair * 10;
          const liftY = -28 + pair * 11;
          for (const sgn of [-1, 1]) {
            ctx.save();
            ctx.rotate(sgn * (0.14 + flap - pair * 0.15));
            const wg = ctx.createLinearGradient(0, baseY, sgn * spanX, liftY);
            wg.addColorStop(0, '#FFFFFF');
            wg.addColorStop(0.55, '#FEF9C3');
            wg.addColorStop(0.85, '#FDE047');
            wg.addColorStop(1, '#F59E0B');
            ctx.fillStyle = wg;
            ctx.strokeStyle = '#92400E';
            ctx.lineWidth = 1.65;
            ctx.beginPath();
            ctx.moveTo(sgn * 4, baseY);
            ctx.quadraticCurveTo(sgn * (spanX * 0.65), liftY - 14, sgn * spanX, liftY);
            ctx.quadraticCurveTo(sgn * (spanX * 0.82), baseY + 4, sgn * (spanX * 0.52), baseY + 12);
            ctx.quadraticCurveTo(sgn * (spanX * 0.28), baseY + 10, sgn * 5, baseY + 7);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Crisp inner feather quills
            ctx.strokeStyle = 'rgba(217, 119, 6, 0.55)';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(sgn * 10, baseY + 1);
            ctx.quadraticCurveTo(sgn * (spanX * 0.55), liftY - 5, sgn * (spanX * 0.84), liftY + 2);
            ctx.stroke();
            ctx.restore();
          }
        }
        ctx.restore();
      } else if (layer === 'over') {
        const hy = -59 - bob + Math.sin(t * 3.0) * 2.2;
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.ellipse(0, hy, 16, 5.2, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(0, hy, 11.5, 3.4, 0, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 6; i++) {
          const p = (t * 0.62 + i * 0.17) % 1;
          const fx = Math.sin(t * 2.3 + i * 1.4) * 34;
          const fy = -8 - bob * 0.7 - p * 48;
          ctx.globalAlpha = Math.sin(p * Math.PI) * 0.92;
          ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : '#FDE047';
          ctx.beginPath();
          ctx.ellipse(fx, fy, 4.2, 1.8, t + i, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      return;
    }

    // 2. 5★ SSR #2: `outfit_096` — 极夜星河·织金披风礼装 (Midnight Galaxy Cloak + Giant Golden Astrolabe Back-Ring + Crescent Crown; ZERO face-covering red zigzags!)
    if (oid === 'outfit_096') {
      if (layer === 'under') {
        // Deep-space starlight nebula vortex on floor
        const pulse = 0.92 + Math.sin(t * 3.6) * 0.08;
        const g = ctx.createRadialGradient(0, 2, 4, 0, 2, 44 * pulse);
        g.addColorStop(0, 'rgba(99, 102, 241, 0.52)');
        g.addColorStop(0.55, 'rgba(30, 27, 75, 0.45)');
        g.addColorStop(1, 'rgba(15, 23, 42, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(0, 2, 44 * pulse, 18 * pulse, 0, 0, Math.PI * 2);
        ctx.fill();

        // Rotating 38px Golden Celestial Astrolabe Wheel behind shoulders!
        ctx.save();
        ctx.translate(0, -32 - bob);
        ctx.rotate(t * 0.75);
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.92)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 36, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(165, 180, 252, 0.78)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, 29, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4;
          ctx.fillStyle = k % 2 === 0 ? '#FEF08A' : '#C7D2FE';
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 36, Math.sin(a) * 36, k % 2 === 0 ? 3.2 : 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Grand billowing midnight-indigo & woven-gold cloak behind avatar
        const wave = Math.sin(t * 3.8) * 6.5;
        const cg = ctx.createLinearGradient(0, -38 - bob, -dir * 32, 4 - bob);
        cg.addColorStop(0, '#1E1B4B');
        cg.addColorStop(0.6, '#312E81');
        cg.addColorStop(1, '#4338CA');
        ctx.fillStyle = cg;
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-14, -35 - bob);
        ctx.lineTo(14, -35 - bob);
        ctx.quadraticCurveTo(dir * 26 + wave * 0.4, -14 - bob, dir * 22, 2 - bob);
        ctx.quadraticCurveTo(0, 7 - bob, -dir * 30 + wave, 1 - bob);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (layer === 'over') {
        // Orbiting outer starlight diamonds (strictly at radius 34px so face stays 100% clean!) + Golden Crescent Crown
        for (let i = 0; i < 4; i++) {
          const a = t * 2.1 + i * (Math.PI / 2);
          const sx = Math.cos(a) * 35;
          const sy = -30 - bob + Math.sin(a) * 11;
          if (Math.abs(sx) < 18 && sy > -48 - bob) continue;
          ctx.fillStyle = i % 2 === 0 ? '#FEF08A' : '#E0E7FF';
          ctx.beginPath();
          ctx.moveTo(sx, sy - 4.5);
          ctx.lineTo(sx + 3.2, sy);
          ctx.lineTo(sx, sy + 4.5);
          ctx.lineTo(sx - 3.2, sy);
          ctx.closePath();
          ctx.fill();
        }
        const cy = -59 - bob + Math.sin(t * 3.2) * 1.8;
        ctx.fillStyle = '#FDE047';
        ctx.strokeStyle = '#92400E';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-10, cy + 4);
        ctx.lineTo(-11, cy - 4);
        ctx.lineTo(-4, cy + 1);
        ctx.lineTo(0, cy - 7);
        ctx.lineTo(4, cy + 1);
        ctx.lineTo(11, cy - 4);
        ctx.lineTo(10, cy + 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // 3. 5★ SSR #3: `outfit_101` / `outfit_102` — 云海青莲·御剑雅韵礼装 (True Sword-Flight `御剑飞行` Under Feet + 5 Lotus Spirit Swords + Flowing Silk Ribbons!)
    if (oid === 'outfit_101' || oid === 'outfit_102') {
      if (layer === 'under') {
        // Cyan-gold lotus cloud aura on ground
        ctx.save();
        ctx.translate(0, 2);
        ctx.scale(1, 0.44);
        ctx.rotate(-t * 0.9);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 40, 0, Math.PI * 2);
        ctx.stroke();
        for (let p = 0; p < 8; p++) {
          ctx.save();
          ctx.rotate((p * Math.PI) / 4);
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.78)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(24, 0, 13, 5.2, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();

        // 5 Radiant Spirit Swords fanned in a grand lotus arc behind back!
        ctx.save();
        ctx.translate(0, -32 - bob);
        for (let k = -2; k <= 2; k++) {
          ctx.save();
          ctx.rotate(k * 0.34 + Math.sin(t * 2.6 + k) * 0.05);
          ctx.translate(0, -26);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
          ctx.lineWidth = 5.5;
          ctx.beginPath();
          ctx.moveTo(0, -16);
          ctx.lineTo(0, 8);
          ctx.stroke();
          ctx.fillStyle = '#E0F2FE';
          ctx.strokeStyle = '#0284C7';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(0, -18);
          ctx.lineTo(3.2, 4);
          ctx.lineTo(-3.2, 4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(-5, 4); ctx.lineTo(5, 4);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();

        // Large Flowing Celestial Silk Ribbon (`混天流光仙绶`)
        ctx.strokeStyle = 'rgba(103, 232, 249, 0.92)';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(-26, -16 - bob);
        ctx.bezierCurveTo(-44, -54 - bob + Math.sin(t * 3.2) * 6, 44, -54 - bob - Math.sin(t * 3.2) * 6, 26, -16 - bob);
        ctx.stroke();

        // Giant Flying Immortal Sword (`御剑踏空`, length 64px!) directly beneath the levitating character's feet!
        ctx.save();
        ctx.translate(0, 3 - bob);
        ctx.scale(dir, 1);
        const sq = ctx.createLinearGradient(-34, 0, 34, 0);
        sq.addColorStop(0, 'rgba(56, 189, 248, 0.25)');
        sq.addColorStop(0.35, '#BAE6FD');
        sq.addColorStop(0.85, '#FFFFFF');
        sq.addColorStop(1, '#FEF08A');
        ctx.shadowColor = '#38BDF8';
        ctx.shadowBlur = 10;
        ctx.fillStyle = sq;
        ctx.strokeStyle = '#0369A1';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-24, -3.5);
        ctx.lineTo(22, -4.2);
        ctx.lineTo(34, 0);
        ctx.lineTo(22, 4.2);
        ctx.lineTo(-24, 3.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
        // Golden sword guard & pommel tassel
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#92400E';
        ctx.lineWidth = 1.3;
        roundedPath(ctx, -28, -6.5, 5.5, 13, 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-28, 0);
        ctx.quadraticCurveTo(-38, 4 + Math.sin(t * 6) * 3, -44, 2);
        ctx.stroke();
        ctx.restore();
      } else if (layer === 'over') {
        // Shimmering jade-lotus crown pin & sword-qi sparkles
        for (let i = 0; i < 4; i++) {
          const p = (t * 0.8 + i * 0.25) % 1;
          const sx = -dir * (10 + p * 32);
          const sy = 3 - bob + Math.sin(t * 5 + i) * 3;
          ctx.globalAlpha = (1 - p) * 0.85;
          ctx.fillStyle = '#BAE6FD';
          ctx.beginPath();
          ctx.arc(sx, sy, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      return;
    }

    // 4. 5★ SSR #4: `outfit_107` — 极光流影·轻机能套装 (6 Giant Prismatic Aurora Energy Wings + Holo Hex Floor Ring!)
    if (oid === 'outfit_107') {
      if (layer === 'under') {
        ctx.save();
        ctx.translate(0, 2);
        ctx.scale(1, 0.44);
        ctx.rotate(t * 1.35);
        ctx.strokeStyle = '#22D3EE';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          const hx = Math.cos(a) * 41;
          const hy = Math.sin(a) * 41;
          if (k === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();

        // 6 Giant Prismatic Aurora Energy Wing-Blades (`92px` wingspan!) behind torso
        ctx.save();
        ctx.translate(0, -29 - bob);
        for (let pair = 0; pair < 3; pair++) {
          const pulseRot = Math.sin(t * 4.2 - pair * 0.4) * 0.14;
          const spanX = 46 - pair * 7;
          const tipY = -26 + pair * 13;
          for (const sgn of [-1, 1]) {
            ctx.save();
            ctx.rotate(sgn * (0.10 + pulseRot));
            const ag = ctx.createLinearGradient(sgn * 6, -4, sgn * spanX, tipY);
            ag.addColorStop(0, 'rgba(34, 211, 238, 0.95)');
            ag.addColorStop(0.55, 'rgba(168, 85, 247, 0.88)');
            ag.addColorStop(1, 'rgba(244, 114, 182, 0.92)');
            ctx.fillStyle = ag;
            ctx.strokeStyle = '#E0F2FE';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(sgn * 7, -4 + pair * 5);
            ctx.lineTo(sgn * spanX, tipY);
            ctx.lineTo(sgn * (spanX * 0.72), tipY + 9);
            ctx.lineTo(sgn * 8, 2 + pair * 5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        }
        ctx.restore();
      } else if (layer === 'over') {
        // Sleek translucent aurora halo visor (positioned cleanly at forehead/brow without covering cute mouth!)
        ctx.fillStyle = 'rgba(34, 211, 238, 0.42)';
        ctx.strokeStyle = '#F472B6';
        ctx.lineWidth = 1.3;
        roundedPath(ctx, dir > 0 ? -5 : -10, -43 - bob, 15, 4.5, 2.2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // 5. 5★ SSR #5: `outfit_100` / `outfit_108` — 世界树·万象星冕精灵华服 (Emerald-Gold Monarch Fairy Wings + Orbiting Golden Leaves!)
    if (oid === 'outfit_100' || oid === 'outfit_108') {
      if (layer === 'under') {
        ctx.save();
        ctx.translate(0, 2);
        ctx.scale(1, 0.44);
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.88)';
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.arc(0, 0, 40, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.translate(0, -28 - bob);
        const flap = Math.sin(t * 4.0) * 0.20;
        for (const sgn of [-1, 1]) {
          ctx.save();
          ctx.rotate(sgn * flap);
          const fg = ctx.createLinearGradient(0, -8, sgn * 44, -24);
          fg.addColorStop(0, 'rgba(236, 253, 245, 0.92)');
          fg.addColorStop(0.6, 'rgba(110, 231, 183, 0.85)');
          fg.addColorStop(1, 'rgba(250, 204, 21, 0.90)');
          ctx.fillStyle = fg;
          ctx.strokeStyle = '#065F46';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(sgn * 4, -6);
          ctx.bezierCurveTo(sgn * 28, -36, sgn * 48, -20, sgn * 38, -2);
          ctx.bezierCurveTo(sgn * 42, 12, sgn * 20, 18, sgn * 4, 4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      } else if (layer === 'over') {
        const hy = -58 - bob + Math.sin(t * 2.8) * 2.0;
        ctx.strokeStyle = '#6EE7B7';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(0, hy, 15, 4.8, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // 5. Universal Crisp Outfit Trim Upgrade for all non-default outfits (`collar lapel + belt jewel`)
    if (layer === 'over' && app && oid && oid !== 'outfit_001') {
      const accent = app.colors?.accent || '#FDE047';
      const primary = app.colors?.primary || '#38BDF8';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-5.5, -26 - bob);
      ctx.lineTo(0, -20.5 - bob);
      ctx.lineTo(5.5, -26 - bob);
      ctx.stroke();
      ctx.fillStyle = primary;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(0, -14.5 - bob, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  const customAiAvatarImgCache = new Map();

  function getCachedCustomAiAvatarImage(src) {
    if (!src || typeof src !== 'string' || typeof Image === 'undefined') return null;
    let im = customAiAvatarImgCache.get(src);
    if (!im) {
      im = new Image();
      im.src = src;
      customAiAvatarImgCache.set(src, im);
      if (customAiAvatarImgCache.size > 24) {
        const firstKey = customAiAvatarImgCache.keys().next().value;
        if (firstKey) customAiAvatarImgCache.delete(firstKey);
      }
    }
    return (im && im.complete && im.naturalWidth > 0) ? im : null;
  }

  function drawCustomAiPixelCharacterWorld(px, py, size, customAvatar, opts = {}) {
    const isSeated = opts.pose === 'seated';
    const facing = (opts.facing != null ? opts.facing : opts.flip) >= 0 ? 1 : -1;
    const bob = Number(opts.bob) || 0;
    const t = Number(opts.timeSec) || 0;
    const wp = Number(opts.walkPhase) || 0;
    const isWalk = !isSeated && opts.pose === 'walk' && wp > 0;
    const frameIdx = isWalk ? (Math.floor(wp * 0.7) % 2) : (Math.floor(t * 2.1) % 2);
    const urls = Array.isArray(customAvatar.spriteDataUrls) ? customAvatar.spriteDataUrls : [];
    const chosenUrl = urls[frameIdx] || urls[0] || '';
    const im = chosenUrl ? getCachedCustomAiAvatarImage(chosenUrl) : null;
    const drawH = Math.round(size * 1.12);
    const anchorY = isSeated ? py + 5 : py;

    // Radiant golden starlight halo underfoot
    const pulse = 0.78 + Math.sin(t * 3.4) * 0.16;
    ctx.save();
    ctx.translate(px, anchorY + 2);
    const haloGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, 28 * pulse);
    haloGrad.addColorStop(0, 'rgba(250, 204, 21, 0.52)');
    haloGrad.addColorStop(0.55, 'rgba(245, 158, 11, 0.24)');
    haloGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 28 * pulse, 12.5 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.lineDashOffset = -t * 16;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22 * pulse, 9.5 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    if (im) {
      const drawW = Math.round(drawH * (im.naturalWidth / Math.max(1, im.naturalHeight)));
      ctx.save();
      const prevSmooth = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      ctx.translate(px, anchorY - bob);
      ctx.scale(facing, 1);
      ctx.drawImage(im, -drawW / 2, -drawH, drawW, drawH);
      ctx.imageSmoothingEnabled = prevSmooth;
      ctx.restore();
      return true;
    }

    // Immediate pixel-frame matrix fallback while dataURL decodes
    const frames = Array.isArray(customAvatar.pixelFrames) ? customAvatar.pixelFrames : null;
    const pal = customAvatar.palette && typeof customAvatar.palette === 'object' ? customAvatar.palette : null;
    const grid = frames && frames.length > 0 ? (frames[frameIdx % frames.length] || frames[0]) : null;
    if (Array.isArray(grid) && grid.length > 0) {
      const rows = grid.length;
      const cols = Array.isArray(grid[0]) ? grid[0].length : String(grid[0] || '').length;
      if (cols > 0) {
        const cell = drawH / rows;
        const totalW = cell * cols;
        ctx.save();
        const prevSmooth = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = false;
        ctx.translate(px, anchorY - bob);
        ctx.scale(facing, 1);
        for (let r = 0; r < rows; r++) {
          const row = grid[r];
          for (let c = 0; c < cols; c++) {
            let hex = '';
            if (Array.isArray(row)) {
              hex = String(row[c] || '');
            } else {
              const ch = row[c];
              if (ch && ch !== '.' && ch !== ' ' && pal && pal[ch]) hex = pal[ch];
            }
            if (!hex) continue;
            ctx.fillStyle = hex;
            ctx.fillRect(-totalW / 2 + c * cell, -drawH + r * cell, Math.ceil(cell), Math.ceil(cell));
          }
        }
        ctx.imageSmoothingEnabled = prevSmooth;
        ctx.restore();
        return true;
      }
    }
    return false;
  }

  function drawPlayerSpeciesWorldAvatar(px, py, size, opts = {}) {
    const species = opts.species || getPlayerAvatarSpecies();
    const isSeated = opts.pose === 'seated';
    const facing = (opts.facing != null ? opts.facing : opts.flip) >= 0 ? 1 : -1;
    const bob = Number(opts.bob) || 0;
    const t = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
    const curSt = getState();
    const effOutfitOverride = (opts.isLocalPlayer && previewLegendaryOutfitId && curSt?.currentMap === 'gacha_hall')
      ? previewLegendaryOutfitId
      : opts.outfit;
    const effOpts = effOutfitOverride !== opts.outfit ? { ...opts, outfit: effOutfitOverride } : opts;
    const dw = global.DioramaWardrobe;
    const resolvedApp = resolveWardrobeAppForScene(dw, effOpts);
    const activeOutfitId = effOutfitOverride || (resolvedApp && (resolvedApp.outfitId || resolvedApp.id)) || '';
    const coatOnlyOutfit = resolvedApp ? { ...resolvedApp, headId: 'head_none', accId: 'acc_none' } : effOpts.outfit;
    const seatBaseY = isSeated ? py + 6 : py;
    const isFlyingOutfit = !isSeated && !opts.disableFlyLift && LEGENDARY_FLYING_OUTFIT_SET.has(activeOutfitId);
    const flyLift = isFlyingOutfit ? (16 + Math.sin(t * 3.8) * 4.5) : 0;
    const effBob = bob + flyLift;

    // Check if local player has equipped a custom AI-crafted pixel character (`window.OasisAiCharStudio.getEquippedPlayerAvatar()`)
    if (opts.isLocalPlayer && global.OasisAiCharStudio && typeof global.OasisAiCharStudio.getEquippedPlayerAvatar === 'function') {
      let customAvatar = null;
      try { customAvatar = global.OasisAiCharStudio.getEquippedPlayerAvatar(); } catch (_) {}
      if (customAvatar && (Array.isArray(customAvatar.spriteDataUrls) || Array.isArray(customAvatar.pixelFrames))) {
        if (isSeated) {
          drawErgonomicSwivelChair(px, seatBaseY, size, facing, 'back', t);
          drawErgonomicSwivelChair(px, seatBaseY, size, facing, 'seat', t);
        }
        drawLegendaryAndEnhancedOutfitVfx(px, seatBaseY, size, activeOutfitId, resolvedApp, facing, t, 'under', effBob);
        const drewCustom = drawCustomAiPixelCharacterWorld(px, py, size, customAvatar, {
          ...effOpts,
          facing,
          bob: effBob,
          timeSec: t,
        });
        if (drewCustom) {
          drawLegendaryAndEnhancedOutfitVfx(px, seatBaseY, size, activeOutfitId, resolvedApp, facing, t, 'over', effBob);
          return;
        }
      }
    }

    if (isSeated) {
      drawErgonomicSwivelChair(px, seatBaseY, size, facing, 'back', t);
      drawErgonomicSwivelChair(px, seatBaseY, size, facing, 'seat', t);
    }
    drawLegendaryAndEnhancedOutfitVfx(px, seatBaseY, size, activeOutfitId, resolvedApp, facing, t, 'under', effBob);

    if (ZODIAC_CHIBI_SPECIES_CFG[species]) {
      const overlayY = isSeated ? py + 5 : py;
      drawEquippedOutfitIfAvailable(px, overlayY, size, { ...effOpts, pose: effOpts.pose || 'stand', facing, bob: effBob, layer: 'back' });
      drawCuteZodiacChibiAvatarOnCtx(ctx, px, overlayY, size, species, { ...effOpts, facing, bob: effBob, noShadow: isSeated || isFlyingOutfit });
      if (resolvedApp) {
        drawEquippedOutfitIfAvailable(px, overlayY, Math.round(size * 1.02), {
          ...effOpts,
          outfit: coatOnlyOutfit,
          pose: effOpts.pose || 'stand',
          facing,
          bob: effBob,
          layer: 'front',
        });
        drawSpeciesFittedHeadwearAndAcc(px, overlayY - effBob, size, 'otter', resolvedApp, t, isSeated, facing);
      } else {
        drawEquippedOutfitIfAvailable(px, overlayY, size, { ...effOpts, pose: effOpts.pose || 'stand', facing, bob: effBob, layer: 'front' });
      }
      if (isSeated) {
        drawSeatedBentLegsAndTypingPaws(px, seatBaseY, size, facing, t, ZODIAC_CHIBI_SPECIES_CFG[species].paw, effBob);
      }
      drawLegendaryAndEnhancedOutfitVfx(px, seatBaseY, size, activeOutfitId, resolvedApp, facing, t, 'over', effBob);
      return;
    }

    if (species === 'nailong' || species === 'cloudspirit') {
      const sbArt = global.OasisModules && global.OasisModules.StorybookArt;
      const csHover = species === 'cloudspirit'
        ? (sbArt && typeof sbArt.getCloudSpiritHoverFloat === 'function' ? sbArt.getCloudSpiritHoverFloat(t, effBob) : Math.sin(t * 3.1) * 2.8 + effBob)
        : effBob;
      const overlayY = isSeated ? py + (species === 'cloudspirit' ? 5 : 6) : (species === 'cloudspirit' ? py - 3 : py);
      drawEquippedOutfitIfAvailable(px, overlayY, size, { ...effOpts, pose: effOpts.pose || 'stand', facing, bob: csHover, layer: 'back' });
      let drewStory = false;
      if (sbArt && typeof sbArt.drawStorybookAvatar === 'function') {
        drewStory = Boolean(sbArt.drawStorybookAvatar(ctx, species, px, isSeated ? py + 5 : py, size, { ...effOpts, facing, bob: effBob }));
      }
      if (!drewStory) {
        if (species === 'nailong') drawCuteNailongAvatar(px, isSeated ? py + 5 : py, size, { ...effOpts, facing, bob: effBob });
        else drawCuteCloudSpiritAvatar(px, isSeated ? py + 5 : py, size, { ...effOpts, facing, bob: effBob });
      }
      if (resolvedApp) {
        if (species === 'nailong') {
          drawEquippedOutfitIfAvailable(px, overlayY, Math.round(size * 1.04), {
            ...effOpts,
            outfit: coatOnlyOutfit,
            pose: effOpts.pose || 'stand',
            facing,
            bob: csHover,
            layer: 'front',
          });
        }
        drawSpeciesFittedHeadwearAndAcc(px, overlayY - csHover, size, species, resolvedApp, t, isSeated, facing);
      } else {
        drawEquippedOutfitIfAvailable(px, overlayY, size, { ...effOpts, pose: effOpts.pose || 'stand', facing, bob: csHover, layer: 'front' });
      }
      if (isSeated) {
        drawSeatedBentLegsAndTypingPaws(px, seatBaseY, size, facing, t, species === 'nailong' ? '#FDE047' : '#E0F2FE', effBob);
      }
      drawLegendaryAndEnhancedOutfitVfx(px, seatBaseY, size, activeOutfitId, resolvedApp, facing, t, 'over', csHover);
      return;
    }
    if (species === 'corgi') {
      const overlayY = isSeated ? py + 6 : py;
      const corgiH = isSeated ? 48 : 46;
      drawEquippedOutfitIfAvailable(px, overlayY, corgiH, { ...effOpts, pose: effOpts.pose || 'stand', facing, bob: effBob, layer: 'back' });
      const wp = Number(effOpts.walkPhase) || 0;
      const isWalk = !isSeated && effOpts.pose === 'walk' && wp > 0;
      const corgiKey = isSeated
        ? 'pet_corgi_sit'
        : (isWalk ? (Math.floor(wp * 0.7) % 2 === 0 ? 'pet_corgi_walk1' : 'pet_corgi_walk2') : 'pet_corgi_sit');
      drawSprite(corgiKey, px, overlayY, corgiH, {
        bob: effBob,
        flip: facing,
        noShadow: isSeated || isFlyingOutfit,
        shadowWidthRatio: 0.34,
      });
      if (resolvedApp) {
        drawSpeciesFittedHeadwearAndAcc(px, overlayY - effBob, corgiH, 'corgi', resolvedApp, t, isSeated, facing, { isWalking: isWalk });
      } else {
        drawEquippedOutfitIfAvailable(px, overlayY, corgiH, { ...effOpts, pose: effOpts.pose || 'stand', facing, bob: effBob, layer: 'front' });
      }
      if (isSeated) {
        drawSeatedBentLegsAndTypingPaws(px, seatBaseY, corgiH, facing, t, '#FDBA74', effBob);
      }
      drawLegendaryAndEnhancedOutfitVfx(px, seatBaseY, corgiH, activeOutfitId, resolvedApp, facing, t, 'over', effBob);
      return;
    }
    if (species === 'goose') {
      const overlayY = isSeated ? py + 6 : py;
      const gooseH = 54;
      drawEquippedOutfitIfAvailable(px, overlayY, gooseH, { ...effOpts, pose: effOpts.pose || 'stand', facing, bob: effBob, layer: 'back' });
      drawSprite('prop_goose', px, overlayY, gooseH, {
        bob: effBob,
        flip: facing,
        noShadow: isSeated || isFlyingOutfit,
        shadowWidthRatio: 0.30,
      });
      if (resolvedApp) {
        drawSpeciesFittedHeadwearAndAcc(px, overlayY - effBob, gooseH, 'goose', resolvedApp, t, isSeated, facing);
      } else {
        drawEquippedOutfitIfAvailable(px, overlayY, gooseH, { ...effOpts, pose: effOpts.pose || 'stand', facing, bob: effBob, layer: 'front' });
      }
      if (isSeated) {
        drawSeatedBentLegsAndTypingPaws(px, seatBaseY, gooseH, facing, t, '#FDBA74', effBob);
      }
      drawLegendaryAndEnhancedOutfitVfx(px, seatBaseY, gooseH, activeOutfitId, resolvedApp, facing, t, 'over', effBob);
      return;
    }

    const meta = getAvatarSpeciesMeta(species);
    drawWorldAvatarOrFallback(
      px,
      seatBaseY - flyLift,
      size,
      {
        ...effOpts,
        bob,
        facing,
        species: meta.wardrobeSpecies || 'otter',
      },
      () => {
        if (isSeated) {
          const im = sprites[meta.seatSprite || 'seat_otter'];
          if (im && im.complete && im.naturalWidth) {
            const w = size * (im.naturalWidth / im.naturalHeight);
            ctx.save();
            ctx.translate(px, seatBaseY + 2 - effBob);
            ctx.scale(-facing, 1);
            ctx.drawImage(im, -w / 2, -size, w, size);
            ctx.restore();
          } else {
            drawSprite(meta.sprite || 'char_otter', px, seatBaseY - 4, size - 6, {
              bob: effBob,
              flip: facing,
              noShadow: true,
            });
          }
        } else {
          drawSprite(meta.sprite || 'char_otter', px, py, size - 2, {
            bob: effBob,
            flip: facing,
            noShadow: isFlyingOutfit,
            shadow: 'rgba(12, 18, 30, 0.28)',
          });
        }
        drawEquippedOutfitIfAvailable(px, seatBaseY, size, { ...effOpts, pose: effOpts.pose || 'stand', facing, bob: effBob });
      }
    );
    if (isSeated) {
      drawSeatedBentLegsAndTypingPaws(px, seatBaseY, size, facing, t, '#FDE68A', effBob);
    }
    drawLegendaryAndEnhancedOutfitVfx(px, seatBaseY, size, activeOutfitId, resolvedApp, facing, t, 'over', effBob);
  }

  function drawPlantedSkillPlotWorld(px, py, planted, hasReady, t, seedIdx = 0) {
    const pulse = 0.92 + Math.sin(t * 3.0 + seedIdx) * 0.08;
    const pScale = getQualityParticleScale();
    const lowSh = isLowShadowQuality();
    ctx.save();
    ctx.translate(px, py - 4);
    ctx.fillStyle = hasReady ? 'rgba(34, 197, 94, 0.24)' : 'rgba(56, 189, 248, 0.18)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 32 * pulse, 15 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!lowSh) {
      ctx.strokeStyle = hasReady ? '#22c55e' : 'rgba(251, 191, 36, 0.72)';
      ctx.lineWidth = hasReady ? 2.2 : 1.6;
      ctx.setLineDash([5, 4]);
      ctx.lineDashOffset = -t * 14;
      ctx.beginPath();
      ctx.ellipse(0, 0, 29 * pulse, 13.5 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();

    drawSprite('prop_aicollector', px, py, 78, {
      bob: Math.sin(t * 2.6 + seedIdx) * 1.8,
      shadow: lowSh ? null : (hasReady ? 'rgba(21, 128, 61, 0.30)' : 'rgba(15, 23, 42, 0.28)'),
    });

    const moteCnt = pScale <= 0.55 ? 1 : (pScale < 0.9 ? 2 : 3);
    ctx.save();
    for (let m = 0; m < moteCnt; m++) {
      const mp = (t * 0.68 + m * 0.33 + seedIdx * 0.19) % 1;
      const mx = px - 16 + m * 16 + Math.sin(t * 2.4 + m + seedIdx) * 4;
      const my = py - 28 - mp * 26;
      ctx.globalAlpha = Math.sin(mp * Math.PI) * 0.86;
      ctx.fillStyle = hasReady ? (m % 2 === 0 ? '#4ade80' : '#fde047') : (m % 2 === 0 ? '#7dd3fc' : '#fde047');
      ctx.beginPath();
      ctx.arc(mx, my, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  drawPlayerSpeciesWorldAvatar.drawsOwnBadge = true;

  // v22.0 Clean & Airy Glass-Pill Badge (Supports `alwaysOnScreen` for Full-Map Friend Nameplates!)
  function drawPillBadge(scrPx, scrPy, rawText, opts = {}) {
    if (!opts.alwaysOnScreen && (scrPx < -180 || scrPx > viewW + 180 || scrPy < -90 || scrPy > viewH + 90)) {
      return null;
    }
    let text = safeUnwrapLabel(rawText, '');
    if (!text) return null;
    if (global.OasisI18n && typeof global.OasisI18n.translateRuntimeText === 'function' && global.OasisI18n.getLang() !== 'zh') {
      text = global.OasisI18n.translateRuntimeText(text);
    }

    const isPrompt = opts.plaqueStyle === 'prompt';
    const isSelfGold = opts.plaqueStyle === 'self_gold';
    const isMinimal = Boolean(opts.minimal && !isPrompt && !isSelfGold);
    const isCompactIcon = Boolean(opts.compactIcon);
    const badgeAlpha = Number.isFinite(opts.alpha) ? Math.max(0, Math.min(1, Number(opts.alpha))) : 1;
    if (badgeAlpha <= 0.02) return null;
    const fontPx = isPrompt
      ? Math.round(14 * uiScale)
      : isSelfGold
        ? Math.round((opts.fontPx || 12) * uiScale * 2) / 2
      : isMinimal
        ? Math.round((opts.fontPx || 11.5) * uiScale * 2) / 2
        : Math.round((isCompactIcon ? 14 : 13) * uiScale * 2) / 2;
    const font = getCachedUiFont(isMinimal ? 700 : 800, fontPx);
    const padX = isPrompt
      ? Math.round(16 * uiScale)
      : isSelfGold
        ? Math.round((opts.padX || 10) * uiScale)
      : isMinimal
        ? Math.round((opts.padX || 9) * uiScale)
        : (isCompactIcon ? Math.round(8 * uiScale) : Math.round(13 * uiScale));
    const h = isPrompt
      ? Math.round(31 * uiScale)
      : isSelfGold
        ? Math.round((opts.height || 24) * uiScale)
      : isMinimal
        ? Math.round((opts.height || 22) * uiScale)
        : Math.round((opts.height || 26) * uiScale);
    const dotSpace = opts.leadingDotColor ? Math.round((isMinimal ? 11 : 14) * uiScale) : 0;

    ctx.save();
    if (badgeAlpha < 0.999) ctx.globalAlpha = badgeAlpha;
    const textW = measureBadgeTextCached(font, text);
    ctx.font = font;
    const w = Math.max(opts.minWidth ? Math.round(opts.minWidth * uiScale) : h, Math.round(textW + dotSpace + padX * 2));
    const snapPx = (v) => renderScaleX > 0 ? (Math.round(v * renderScaleX) / renderScaleX) : Math.round(v);
    const rawBx = opts.noClamp ? (scrPx - w / 2) : Math.max(10, Math.min(viewW - w - 10, scrPx - w / 2));
    const rawBy = opts.noClamp ? (scrPy - h / 2) : Math.max(46, Math.min(viewH - h - 10, scrPy - h / 2));
    const bx = snapPx(rawBx);
    const by = snapPx(rawBy);
    const r = opts.radius != null ? opts.radius : h / 2;

    const lowSh = isLowShadowQuality();
    if (!lowSh) {
      // Subtle soft shadow (skipped in smooth mode to keep GPU light)
      ctx.fillStyle = isMinimal ? 'rgba(2, 6, 23, 0.36)' : 'rgba(2, 6, 23, 0.68)';
      roundedPath(ctx, bx, by + (isMinimal ? 2 : 3), w, h, r);
      ctx.fill();
    }

    const isGoldCrest = opts.plaqueStyle === 'gold_crest';
    if (!lowSh && !isMinimal && (opts.glow || isPrompt || isGoldCrest || isSelfGold)) {
      ctx.strokeStyle = opts.glow || (isSelfGold ? 'rgba(250, 204, 21, 0.50)' : (isGoldCrest ? 'rgba(251, 191, 36, 0.46)' : 'rgba(251, 191, 36, 0.38)'));
      ctx.lineWidth = 3.6;
      roundedPath(ctx, bx - 1, by - 1, w + 2, h + 2, r + 1);
      ctx.stroke();
    }

    // Translucent dark-glass for resting minimal tags; high-contrast obsidian-navy for single-focus `[E]` prompt; warm gold-obsidian for local player!
    ctx.fillStyle = isSelfGold
      ? 'rgba(46, 26, 6, 0.96)'
      : isGoldCrest
      ? (isMinimal ? 'rgba(72, 38, 8, 0.86)' : 'rgba(68, 34, 6, 0.96)')
      : (opts.plaqueStyle === 'spirit'
          ? (isMinimal ? 'rgba(9, 24, 41, 0.78)' : 'rgba(9, 24, 41, 0.96)')
          : (isMinimal ? 'rgba(11, 18, 34, 0.78)' : 'rgba(13, 20, 35, 0.96)'));
    ctx.strokeStyle = isSelfGold ? '#facc15' : (isGoldCrest ? '#fde047' : (isPrompt ? '#fbbf24' : (opts.border || 'rgba(248, 250, 252, 0.36)')));
    ctx.lineWidth = isMinimal ? 1.2 : ((isPrompt || isGoldCrest || isSelfGold) ? 2.1 : 1.7);
    roundedPath(ctx, bx, by, w, h, r);
    ctx.fill();
    ctx.stroke();

    // Inner double-line border ONLY for full prompt / non-minimal plaques
    if (!isMinimal && !isSelfGold) {
      ctx.strokeStyle = isGoldCrest
        ? 'rgba(254, 249, 195, 0.44)'
        : (isPrompt ? 'rgba(253, 224, 71, 0.32)' : 'rgba(248, 250, 252, 0.18)');
      ctx.lineWidth = 1.0;
      roundedPath(ctx, bx + 2.2, by + 2.2, Math.max(2, w - 4.4), Math.max(2, h - 4.4), Math.max(2, r - 2.2));
      ctx.stroke();
    }

    if (!isMinimal && !isSelfGold && (opts.pearls || isGoldCrest) && w > 72) {
      ctx.fillStyle = opts.pearlColor || '#fde047';
      ctx.beginPath();
      ctx.arc(bx + 9, by + h / 2, 2.0, 0, Math.PI * 2);
      ctx.arc(bx + w - 9, by + h / 2, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }

    const txtCol = isSelfGold ? '#fef9c3' : (isGoldCrest ? '#fef08a' : (isPrompt ? '#ffffff' : (opts.color || (opts.isFriendTag ? '#fef08a' : '#f8fafc'))));
    const outlineW = isMinimal ? 2.6 : 3.4;
    if (opts.leadingDotColor) {
      const contentW = dotSpace + textW;
      const startX = bx + (w - contentW) / 2;
      const dotCx = startX + Math.round((isMinimal ? 3.5 : 4.5) * uiScale);
      const dotCy = by + h / 2;
      const dotR = Math.max(2.8, (isMinimal ? 3.1 : 3.6) * uiScale);

      ctx.fillStyle = opts.leadingDotGlow || 'rgba(16, 185, 129, 0.35)';
      ctx.beginPath();
      ctx.arc(dotCx, dotCy, dotR + 2.0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = opts.leadingDotColor;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(dotCx, dotCy, dotR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawOutlinedCanvasText(text, startX + dotSpace + textW / 2, by + h / 2 + 0.5, txtCol, outlineW);
    } else {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawOutlinedCanvasText(text, bx + w / 2, by + h / 2 + 0.5, txtCol, outlineW);
    }
    ctx.restore();

    return {
      x1: bx / viewW,
      y1: by / viewH,
      x2: (bx + w) / viewW,
      y2: (by + h) / viewH,
    };
  }

  function escHtmlScene(val) {
    const ds = getDS();
    if (ds && typeof ds.esc === 'function') return ds.esc(String(val ?? ''));
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function openFallbackSanctuaryLeaderBoardModal() {
    if (typeof document === 'undefined' || !document.body) return;
    const existing = document.getElementById('oasis-sanctuary-leader-modal');
    if (existing) existing.remove();

    const ds = getDS();
    const st = getState();
    const rawItems = Array.isArray(st?.sunlightItems)
      ? st.sunlightItems
      : (Array.isArray(st?.sunlightBoard) ? st.sunlightBoard : []);
    const sampleReplies = rawItems.length > 0
      ? rawItems.slice(0, 4).map(it => ({
          topic: String(it.title || it.content || it.topic || '团队流程提效建议').slice(0, 64),
          reply: String(it.managerReply || it.reply || '已纳入双周冲刺排期，14天内公开同步落实进展').slice(0, 120),
          status: it.resolved || it.replied ? '✅ 已落实回复' : '⏳ 14天承诺跟进中',
        }))
      : [
          { topic: '跨时区异步拍板替代晚间临时语音会', reply: '管理者回应：已全面推行一页纸异步拍板卡，非紧急事项直接在卡片里拍板搞定！', status: '✅ 已落实回复' },
          { topic: '11部门 Skill 基地扩容与 Agent 星级标准对齐', reply: '管理者回应：已上线 11 张部门 Skill 基地（共 176 块大田）与无限货架栏，并接入文奈团队 Agent 1~5星评测标准！', status: '✅ 已落实回复' },
          { topic: '高频联调测试环境稳定性加固', reply: '管理者回应：基础架构负责人已接单，本周五前完成自动巡检兜底。', status: '⏳ 14天承诺跟进中' },
        ];

    const wrap = document.createElement('div');
    wrap.id = 'oasis-sanctuary-leader-modal';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:9600;background:rgba(10,15,28,0.78);display:flex;align-items:center;justify-content:center;padding:16px;';
    wrap.innerHTML = [
      '<div style="width:min(620px,96vw);background:#1b1510;border:2px solid #fbbf24;border-radius:18px;padding:18px 20px;color:#fef3c7;box-shadow:0 18px 42px rgba(0,0,0,0.65);font-family:-apple-system,BlinkMacSystemFont,\'PingFang SC\',sans-serif;">',
      '  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px;">',
      '    <div style="font-size:16px;font-weight:800;color:#fde047;">📋 世界树 · 领导回应与快捷管理看板</div>',
      '    <button type="button" data-leader-close="1" style="background:#332417;border:1px solid #fbbf24;color:#fef3c7;border-radius:999px;width:28px;height:28px;cursor:pointer;font-weight:800;">✕</button>',
      '  </div>',
      '  <div style="font-size:12px;color:#fde68a;margin-bottom:12px;padding:7px 10px;border-radius:10px;background:#291d12;border:1px solid rgba(251,191,36,0.35);">',
      '    🌳 匿名树洞聚合心声 · 14天管理者公开回应承诺（小于7人小团队自动向上聚合保护隐私）',
      '  </div>',
      '  <div style="display:flex;flex-direction:column;gap:8px;max-height:260px;overflow-y:auto;margin-bottom:14px;">',
      sampleReplies.map(r => [
        '    <div style="padding:9px 12px;border-radius:11px;background:#241a12;border:1px solid rgba(251,191,36,0.28);">',
        `      <div style="display:flex;justify-content:space-between;gap:8px;font-size:12.5px;font-weight:800;color:#fffbeb;"><span>💬 ${escHtmlScene(r.topic)}</span><span style="color:#6ee7b7;font-size:11px;white-space:nowrap;">${escHtmlScene(r.status)}</span></div>`,
        `      <div style="font-size:11.5px;color:#cbd5e1;margin-top:4px;line-height:1.45;">${escHtmlScene(r.reply)}</div>`,
        '    </div>',
      ].join('')).join(''),
      '  </div>',
      '  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">',
      '    <button type="button" data-leader-sunlight="1" style="padding:7px 13px;border-radius:10px;border:1px solid #38bdf8;background:#132a3e;color:#e0f2fe;font-size:12px;font-weight:800;cursor:pointer;">☀️ 打开阳光木牌详情 / 投票</button>',
      '    <a href="admin.html" target="_blank" rel="noopener" style="padding:7px 14px;border-radius:10px;border:1.5px solid #fde68a;background:#f59e0b;color:#1f140a;font-size:12.5px;font-weight:900;text-decoration:none;cursor:pointer;">📊 打开完整管理者/HRBP后台 (admin.html) →</a>',
      '  </div>',
      '</div>',
    ].join('');

    wrap.addEventListener('click', ev => {
      if (ev.target === wrap || (ev.target.closest && ev.target.closest('[data-leader-close]'))) {
        wrap.remove();
        return;
      }
      if (ev.target.closest && ev.target.closest('[data-leader-sunlight]')) {
        wrap.remove();
        if (global.OasisDialogue && typeof global.OasisDialogue.openForEntity === 'function') {
          global.OasisDialogue.openForEntity({ id: 'sunlight_board', kind: 'sunlight_board', mapId: 'sanctuary' });
        }
      }
    });
    document.body.appendChild(wrap);
  }

  let neighbor14DrawerExpanded = false;
  let lastNeighborPillSig = '';

  function toggleNeighbor14DeptDrawer(forceOpen) {
    neighbor14DrawerExpanded = typeof forceOpen === 'boolean' ? forceOpen : !neighbor14DrawerExpanded;
    lastNeighborPillSig = '';
    syncNeighbor14DeptFloatingPill(true);
  }

  let lastPetHudPillSig = '';
  function syncPetDashboardHudPill() {
    if (typeof document === 'undefined' || !document.body) return;
    let pill = document.getElementById('oasis-pet-hud-pill');
    // Top-right compact Fox-Head button (#oasis-pet-hub-fab) replaces the legacy bottom-right pill cleanly!
    if (global.OasisBackpackUI) {
      if (pill) pill.style.display = 'none';
      return;
    }
    const ds = getDS();
    const st = getState();
    const dlgOpen = Boolean(global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function' && global.OasisDialogue.isOpen());
    const petObj = resolveCustomPetState(ds, st);
    const shouldShow = Boolean(petObj && st && !transition.active && !dlgOpen && st.currentMap !== 'neighbor');
    if (!shouldShow) {
      if (pill) pill.style.display = 'none';
      return;
    }
    const quota = global.OasisModules?.PetGardenAI?.getGuardQuotaSummary?.({ petObj }) || { level: petObj.level || 1 };
    const following = Boolean(global.OasisModules?.PetGardenAI?.isFollowingPlayer?.());
    const sig = `${petObj.name}|${petObj.emoji}|${quota.level}|${following ? 1 : 0}|${st.currentMap}`;
    if (pill && lastPetHudPillSig === sig) {
      if (pill.style.display !== 'inline-flex') pill.style.display = 'inline-flex';
      return;
    }
    lastPetHudPillSig = sig;
    if (!pill) {
      pill = document.createElement('button');
      pill.type = 'button';
      pill.id = 'oasis-pet-hud-pill';
      pill.style.cssText = 'position:fixed;bottom:86px;right:14px;top:auto;left:auto;z-index:8350;display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:999px;background:#131c2e;border:1.5px solid #facc15;box-shadow:0 6px 18px rgba(0,0,0,0.45);color:#fef08a;font-size:12px;font-weight:800;cursor:pointer;pointer-events:auto;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;';
      pill.addEventListener('click', ev => {
        ev.stopPropagation();
        global.OasisModules?.PetGardenAI?.openPetDashboard?.();
      });
      document.body.appendChild(pill);
    }
    pill.style.display = 'inline-flex';
    pill.textContent = `🐾 灵宠看板 · ${petObj.emoji || '👑'}${petObj.name} Lv.${quota.level || 1} (${following ? '跟随中' : '看田中'})`;
  }

  function syncNeighbor14DeptFloatingPill(forceSync = false) {
    if (typeof document === 'undefined' || !document.body) return;
    const nowSyncMs = (global.performance && typeof global.performance.now === 'function') ? global.performance.now() : Date.now();
    if (!forceSync && nowSyncMs - lastHudPillSyncMs < 240) return;
    lastHudPillSyncMs = nowSyncMs;
    syncPetDashboardHudPill();
    // Legacy `11部门 Skill 基地直传` floating pill is completely replaced by `#oasis-skill-garden-ctrl`
    const legacyRoot = document.getElementById('oasis-neighbor-14dept-pill');
    if (legacyRoot && legacyRoot.parentNode) {
      legacyRoot.parentNode.removeChild(legacyRoot);
    }
    lastNeighborPillSig = '';
  }

  function isNeighborGardenNightMode() {
    return false;
  }

  // Legacy 11-Department Farm Status Header replaced cleanly by `#oasis-skill-garden-ctrl`!
  function drawNeighborDeptHeaderBanner() {
    deptPrevHitbox = null;
    deptNextHitbox = null;
    deptCenterHitbox = null;
    syncNeighbor14DeptFloatingPill();
    syncSkillGardenOverlayUI();
  }

  // Bottom-Right Explicit Zoom Pill (`−` / `1.xx` / `+` clickable buttons — Zero-Guessing for Non-Gamers!)
  function drawCozyMiniCompass(mapMeta, isEn) {
    const dlgOpen = Boolean((global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function' && global.OasisDialogue.isOpen()) || isCourtyardMomentsOpen());
    if (dlgOpen) {
      compassHitbox = null;
      zoomMinusHitbox = null;
      zoomResetHitbox = null;
      zoomPlusHitbox = null;
      return;
    }

    const isLhLocked = (getState()?.currentMap || mapMeta?.id) === 'lighthouse';
    const w = Math.round(146 * uiScale);
    const h = Math.round(36 * uiScale);
    const bx = viewW - w - 16;
    const by = viewH - h - 14;
    const cy = by + h / 2;
    // Dynamically keep `#oasis-backpack-fab` 12px left of scaled Zoom Pill across ALL viewport widths/HiDPI ratios
    const desiredBpSpacePx = w + 28;
    if (desiredBpSpacePx !== drawCozyMiniCompass._lastBpSpacePx && typeof document !== 'undefined' && document.documentElement) {
      drawCozyMiniCompass._lastBpSpacePx = desiredBpSpacePx;
      try { document.documentElement.style.setProperty('--oasis-zoom-pill-space', `${desiredBpSpacePx}px`); } catch (_) {}
    }

    const btnW = Math.round(32 * uiScale);
    const btnH = Math.round(26 * uiScale);
    const btnY = by + Math.round((h - btnH) / 2);
    const minusX = bx + Math.round(6 * uiScale);
    const plusX = bx + w - btnW - Math.round(6 * uiScale);
    const midX1 = minusX + btnW + 2;
    const midX2 = plusX - 2;
    const midCx = (midX1 + midX2) / 2;

    zoomMinusHitbox = isLhLocked ? null : { x1: minusX / viewW, y1: btnY / viewH, x2: (minusX + btnW) / viewW, y2: (btnY + btnH) / viewH };
    zoomPlusHitbox = isLhLocked ? null : { x1: plusX / viewW, y1: btnY / viewH, x2: (plusX + btnW) / viewW, y2: (btnY + btnH) / viewH };
    zoomResetHitbox = { x1: midX1 / viewW, y1: by / viewH, x2: midX2 / viewW, y2: (by + h) / viewH };
    compassHitbox = { x1: bx / viewW, y1: by / viewH, x2: (bx + w) / viewW, y2: (by + h) / viewH };

    const hovMinus = Boolean(zoomMinusHitbox && pointInScreenHitbox(hoverPt, zoomMinusHitbox));
    const hovPlus = Boolean(zoomPlusHitbox && pointInScreenHitbox(hoverPt, zoomPlusHitbox));
    const hovMid = Boolean(zoomResetHitbox && pointInScreenHitbox(hoverPt, zoomResetHitbox));

    ctx.save();
    // Subtle storybook drop shadow + warm parchment pill
    ctx.fillStyle = '#1E1B18';
    roundedPath(ctx, bx, by + 3, w, h, h / 2);
    ctx.fill();

    ctx.fillStyle = '#FFF8EA';
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2.4;
    roundedPath(ctx, bx, by, w, h, h / 2);
    ctx.fill();
    ctx.stroke();

    if (!isLhLocked) {
      // `−` button
      ctx.fillStyle = hovMinus ? '#FDE68A' : '#FAF0DC';
      ctx.strokeStyle = '#1E1B18';
      ctx.lineWidth = 1.8;
      roundedPath(ctx, minusX, btnY, btnW, btnH, btnH / 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#1E1B18';
      ctx.font = `900 ${Math.round(16 * uiScale)}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('−', minusX + btnW / 2, cy + 0.5);

      // `+` button
      ctx.fillStyle = hovPlus ? '#FDE68A' : '#FAF0DC';
      ctx.strokeStyle = '#1E1B18';
      ctx.lineWidth = 1.8;
      roundedPath(ctx, plusX, btnY, btnW, btnH, btnH / 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#1E1B18';
      ctx.fillText('+', plusX + btnW / 2, cy + 0.5);
    }

    // Center `1.xx` zoom readout (click to reset to map default zoom!)
    const zTxt = `${(isLhLocked ? 1.85 : camera.userZoom).toFixed(2)}x`;
    if (hovMid && !isLhLocked) {
      ctx.fillStyle = '#FEF3C7';
      roundedPath(ctx, midX1 + 2, btnY + 1, Math.max(20, midX2 - midX1 - 4), btnH - 2, 8);
      ctx.fill();
    }
    ctx.font = `900 ${Math.round(12.5 * uiScale)}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isLhLocked ? '#0369A1' : '#1E1B18';
    ctx.fillText(isLhLocked ? `🔒 ${zTxt}` : zTxt, isLhLocked ? (bx + w / 2) : midCx, cy + 0.5);
    ctx.restore();
  }

  // v16.0 Smooth Anti-Aliased Cubic-Bezier Creamy Coffee & Teh-Tarik Steam Ribbons (Zero Per-Frame Allocations!)
  function drawBezierSteamWisps(cx, cy, t, opts = {}) {
    const rawCount = opts.count || 3;
    const count = Math.max(1, Math.round(rawCount * getQualityParticleScale()));
    const height = opts.height || 22;
    const spread = opts.spread || 4.2;
    const baseAlpha = opts.alpha != null ? opts.alpha : 0.54;
    const strokeCol = opts.color || '#fffbeb';

    ctx.save();
    ctx.translate(cx, cy);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = strokeCol;
    ctx.fillStyle = strokeCol;

    for (let i = 0; i < count; i++) {
      const p = (t * (opts.speed || 0.48) + i / count) % 1;
      const env = Math.sin(p * Math.PI);
      if (env <= 0.03) continue;
      const xOff = (i - (count - 1) * 0.5) * (spread * 0.72);
      const swayA = Math.sin(t * 2.1 + i * 1.9) * spread;
      const swayB = Math.cos(t * 1.7 + i * 2.3) * (spread * 1.15);
      const y0 = -p * (height * 0.32);
      const y1 = y0 - height * (0.45 + p * 0.42);

      ctx.globalAlpha = env * baseAlpha;
      ctx.lineWidth = Math.max(1.0, (opts.width || 2.1) * (1.15 - p * 0.45));
      ctx.beginPath();
      ctx.moveTo(xOff, y0);
      ctx.bezierCurveTo(
        xOff + swayA,
        y0 - (y0 - y1) * 0.36,
        xOff - swayB,
        y0 - (y0 - y1) * 0.72,
        xOff + swayA * 0.55,
        y1
      );
      ctx.stroke();

      // Tiny rising creamy aroma pearl at the tip of each Bezier wisp
      ctx.globalAlpha = env * baseAlpha * 0.78;
      ctx.beginPath();
      ctx.arc(xOff + swayA * 0.55, y1 - 2.2, 1.2 + p * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // v5.0 + v16.0 Cozy Personal Fixed Desk (`D-08`) Props: Bezier Steaming Coffee Mug + Breathing Todo Pad!
  function drawMyDeskCozyProps(seat, st, blindboxOpened, t) {
    const sx = seat.x * MAP_W;
    const sy = seat.y * MAP_H;

    // 1. Left-side Warm Ceramic Coffee Mug + Smooth Bezier Creamy Steam Ribbons
    const mugX = sx - 25;
    const mugY = sy - 18;
    ctx.save();
    ctx.translate(mugX, mugY);

    // Coaster shadow
    ctx.fillStyle = 'rgba(42, 24, 12, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 1.5, 6.8, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Smooth mug handle
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(4.8, -4.2, 2.5, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();

    // Rounded cream-terracotta mug body
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 1.2;
    roundedPath(ctx, -4.8, -9.2, 9.6, 9.4, 3.2);
    ctx.fill();
    ctx.stroke();

    // Rich hot coffee/teh-tarik top surface
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.ellipse(0, -8.2, 3.6, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawBezierSteamWisps(mugX, mugY - 10, t, {
      count: 3,
      height: 20,
      spread: 3.6,
      width: 1.9,
      alpha: 0.60,
      color: '#fffbeb',
    });

    // 2. Warm Breathing Sticky-Note Todo Pad (shifts slightly if blindbox is still on desk!)
    const rawTodos = Array.isArray(st?.deskTodos)
      ? st.deskTodos
      : (Array.isArray(st?.deskTodos?.items) ? st.deskTodos.items : []);
    const pendingCount = rawTodos.filter(td => td && !td.done).length;
    const allTodosDone = rawTodos.length > 0 && pendingCount === 0;

    const noteX = blindboxOpened ? (sx + 24) : (sx - 38);
    const noteY = blindboxOpened ? (sy - 19) : (sy - 23);
    const breathe = 0.55 + Math.sin(t * 3.1) * 0.35;

    ctx.save();
    ctx.translate(noteX, noteY);

    // Soft breathing warm-amber (or emerald when all done) aura
    ctx.fillStyle = allTodosDone
      ? `rgba(52, 211, 153, ${(0.22 + breathe * 0.16).toFixed(3)})`
      : `rgba(251, 191, 36, ${(0.20 + breathe * 0.20).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, -4, 11 + breathe * 2.2, 6.5 + breathe * 1.2, -0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(-0.11);
    ctx.fillStyle = allTodosDone ? '#d1fae5' : '#fef08a';
    ctx.strokeStyle = allTodosDone ? '#059669' : '#d97706';
    ctx.lineWidth = 1.2;
    roundedPath(ctx, -6, -9.5, 12, 10, 2.6);
    ctx.fill();
    ctx.stroke();

    // Two tiny soft handwriting lines on the note
    ctx.strokeStyle = allTodosDone ? '#047857' : '#b45309';
    ctx.lineWidth = 1.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3.4, -6.0);
    ctx.lineTo(3.2, -6.0);
    ctx.moveTo(-3.4, -3.2);
    ctx.lineTo(1.8, -3.2);
    ctx.stroke();
    ctx.restore();
  }

  function drawSceneMicroParticles(dt, t) {
    const effCap = Math.max(20, Math.round(SCENE_MICRO_POOL_CAP * getQualityParticleScale()));
    if (sceneMicroParticles.length > effCap) {
      sceneMicroParticles.splice(0, sceneMicroParticles.length - effCap);
    }
    if (clickRipples.length > 12) {
      clickRipples.splice(0, clickRipples.length - 12);
    }
    const curMapId = getState()?.currentMap || 'studio';
    const curMapW = getMapWorldWidth(curMapId);
    const curMapH = getMapWorldHeight(curMapId);
    const camMinX = (camera.cx - camera.halfVisX) * curMapW - 48;
    const camMaxX = (camera.cx + camera.halfVisX) * curMapW + 48;
    const camMinY = (camera.cy - camera.halfVisY) * curMapH - 48;
    const camMaxY = (camera.cy + camera.halfVisY) * curMapH + 48;

    for (let i = sceneMicroParticles.length - 1; i >= 0; i--) {
      const pt = sceneMicroParticles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        sceneMicroParticles.splice(i, 1);
        continue;
      }
      pt.x += (pt.vx || 0) * dt;
      pt.y += (pt.vy || 0) * dt;
      if (pt.kind === 'star' || pt.kind === 'ribbon') {
        pt.vx *= Math.pow(0.28, dt);
        pt.vy += 32 * dt;
        pt.rot = (pt.rot || 0) + (pt.vRot || 0) * dt;
      } else if (pt.kind === 'leaf_mote') {
        pt.vx *= Math.pow(0.45, dt);
        pt.vy += 18 * dt;
        pt.rot = (pt.rot || 0) + (pt.vRot || 0) * dt;
        pt.x += Math.sin(t * 5.0 + (pt.swayPhase || 0)) * 8 * dt;
      } else if (pt.kind === 'water_ripple') {
        pt.size += (pt.growRate || 28) * dt;
      } else if (pt.kind === 'dust_puff') {
        pt.vx *= Math.pow(0.35, dt);
        pt.size += 3.2 * dt;
      } else if (pt.kind === 'medal_ring') {
        pt.size += 46 * dt;
      } else {
        pt.x += Math.sin(t * 4.2 + (pt.swayPhase || 0)) * 12 * dt;
      }

      if (pt.x < camMinX || pt.x > camMaxX || pt.y < camMinY || pt.y > camMaxY) {
        continue;
      }

      const alpha = Math.min(1, pt.life / Math.max(0.22, pt.maxLife * 0.50));
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.globalAlpha = alpha;

      if (pt.kind === 'water_ripple') {
        ctx.strokeStyle = pt.color || 'rgba(103, 232, 249, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.size, pt.size * 0.50, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.size * 0.58, pt.size * 0.29, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (pt.kind === 'dust_puff') {
        ctx.fillStyle = pt.color || 'rgba(254, 243, 199, 0.50)';
        ctx.beginPath();
        ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
        ctx.arc(-pt.size * 0.55, 0.8, pt.size * 0.68, 0, Math.PI * 2);
        ctx.arc(pt.size * 0.55, 0.8, pt.size * 0.68, 0, Math.PI * 2);
        ctx.fill();
      } else if (pt.kind === 'leaf_mote') {
        ctx.rotate(pt.rot || 0);
        const s = pt.size;
        ctx.fillStyle = pt.color || '#86efac';
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.15);
        ctx.quadraticCurveTo(s * 0.95, 0, 0, s * 1.15);
        ctx.quadraticCurveTo(-s * 0.95, 0, 0, -s * 1.15);
        ctx.closePath();
        ctx.fill();
      } else if (pt.kind === 'medal_ring') {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.size, pt.size * 0.50, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 251, 235, 0.85)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.size * 0.72, pt.size * 0.36, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (pt.kind === 'star') {
        ctx.rotate(pt.rot || 0);
        const r = pt.size;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.quadraticCurveTo(0, 0, r, 0);
        ctx.quadraticCurveTo(0, 0, 0, r);
        ctx.quadraticCurveTo(0, 0, -r, 0);
        ctx.quadraticCurveTo(0, 0, 0, -r);
        ctx.closePath();
        ctx.fill();
      } else if (pt.kind === 'ribbon') {
        ctx.rotate(pt.rot || 0);
        const rw = pt.size * 1.45;
        const rh = pt.size * 0.58;
        ctx.fillStyle = pt.color;
        roundedPath(ctx, -rw / 2, -rh / 2, rw, rh, rh / 2);
        ctx.fill();
      } else if (pt.kind === 'heart') {
        const s = pt.size;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.45);
        ctx.bezierCurveTo(-s, -s * 0.25, -s * 0.55, -s * 0.95, 0, -s * 0.35);
        ctx.bezierCurveTo(s * 0.55, -s * 0.95, s, -s * 0.25, 0, s * 0.45);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawProximityHalo(px, py, rx, ry, color, t) {
    const pulse = 0.92 + Math.sin(t * 4.2) * 0.08;
    ctx.save();
    ctx.translate(px, py);
    ctx.strokeStyle = color || 'rgba(251, 191, 36, 0.88)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * pulse, ry * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(251, 191, 36, 0.14)';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.86 * pulse, ry * 0.86 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function getPortalBadgePos(portal) {
    if (portal.id === 'portal_lighthouse_to_studio') {
      return { x: portal.x - 0.032, y: Math.max(0.74, portal.y - 0.048) };
    }
    if (portal.id === 'portal_studio_to_plaza') {
      return { x: 0.500, y: 0.108 };
    }
    if (portal.id === 'portal_studio_to_courtyard') {
      return { x: 0.132, y: 0.456 };
    }
    if (portal.id === 'portal_studio_to_gacha_hall') {
      return { x: 0.876, y: 0.442 };
    }
    if (portal.id === 'portal_gacha_hall_to_studio') {
      return { x: 0.168, y: 0.658 };
    }
    if (portal.id === 'portal_courtyard_to_studio') {
      return { x: Math.min(0.880, portal.x - 0.015), y: Math.max(0.240, portal.y - 0.064) };
    }
    if (portal.id === 'portal_gallery_to_plaza') {
      return { x: 0.500, y: 0.858 };
    }
    if (portal.id === 'portal_plaza_to_sanctuary') {
      return { x: 0.500, y: 0.155 };
    }
    if (portal.id === 'portal_plaza_to_gallery') {
      return { x: 0.770, y: 0.185 };
    }
    if (portal.id === 'portal_plaza_to_workshop') {
      return { x: 0.845, y: 0.395 };
    }
    if (portal.id === 'portal_plaza_to_palace') {
      return { x: 0.500, y: 0.855 };
    }
    if (portal.id === 'portal_plaza_to_studio') {
      return { x: 0.145, y: 0.420 };
    }
    if (portal.id === 'portal_skill_plaza_to_synclub') return { x: 0.165, y: 0.255 };
    if (portal.id === 'portal_skill_plaza_to_gravity') return { x: 0.388, y: 0.215 };
    if (portal.id === 'portal_skill_plaza_to_mediago') return { x: 0.612, y: 0.215 };
    if (portal.id === 'portal_skill_plaza_to_inapp') return { x: 0.835, y: 0.255 };
    if (portal.id === 'portal_skill_plaza_to_facemoji') return { x: 0.240, y: 0.470 };
    if (portal.id === 'portal_skill_plaza_to_simeji') return { x: 0.500, y: 0.440 };
    if (portal.id === 'portal_skill_plaza_to_voiskey') return { x: 0.760, y: 0.470 };
    if (portal.id === 'portal_skill_plaza_to_plaza') {
      return { x: 0.500, y: 0.860 };
    }
    if (portal.id === 'portal_skill_plaza_to_studio') {
      return { x: 0.165, y: 0.835 };
    }
    let bx = portal.x;
    let by = portal.y;
    if (portal.dir === 'NE') { bx = portal.x + 0.012; by = portal.y + 0.032; }
    else if (portal.dir === 'NW') { bx = portal.x - 0.012; by = portal.y + 0.032; }
    else if (portal.dir === 'N') by = portal.y + 0.034;
    else if (portal.dir === 'S' || portal.dir === 'SW') by = portal.y - 0.040;
    else if (portal.dir === 'W') { bx = portal.x + 0.036; by = portal.y - 0.038; }
    else if (portal.dir === 'E') { bx = portal.x - 0.038; by = portal.y - 0.038; }
    return { x: bx, y: by };
  }

  function drawPortalWorldRing(portal, t) {
    const curMapId = getState()?.currentMap || 'studio';
    const curMapW = getMapWorldWidth(curMapId);
    const curMapH = getMapWorldHeight(curMapId);
    const xScale = curMapW / MAP_W;
    const yScale = curMapH / MAP_H;
    const px = portal.x * curMapW;
    const py = portal.y * curMapH;
    const col = portal.color || '#eab308';
    const dist = Math.hypot((player.x - portal.x) * xScale, (player.y - portal.y) * yScale);
    const hovered = Math.hypot((hoverPt.x - portal.x) * xScale, (hoverPt.y - portal.y) * yScale) <= (portal.r || 0.068) * 1.35;
    const near = dist <= 0.20 || hovered;

    ctx.save();
    ctx.translate(px, py);
    const pulse = 0.92 + Math.sin(t * 3.0 + portal.x * 9) * 0.08;
    ctx.strokeStyle = col;
    ctx.globalAlpha = near ? 0.90 : 0.48;
    ctx.lineWidth = near ? 2.8 : 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, 34 * pulse, 18 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    if (portal.vfx === 'plaza_grand_arch' || portal.id === 'portal_studio_to_plaza') {
      const archPulse = 0.90 + Math.sin(t * 2.6) * 0.10;
      ctx.save();
      ctx.translate(px, py);
      const glow = ctx.createRadialGradient(0, -10, 8, 0, -10, 68 * archPulse);
      glow.addColorStop(0, `rgba(253, 224, 71, ${(near ? 0.36 : 0.22).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(0, -10, 68 * archPulse, 36 * archPulse, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = near ? 3.2 : 2.4;
      ctx.beginPath();
      ctx.moveTo(-36, 4);
      ctx.quadraticCurveTo(0, -56 * archPulse, 36, 4);
      ctx.stroke();

      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.0;
      ctx.setLineDash([6, 4]);
      ctx.lineDashOffset = -t * 18;
      ctx.beginPath();
      ctx.ellipse(0, 2, 42 * archPulse, 18 * archPulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Upward beckoning golden chevrons
      const cy = -18 - ((t * 14) % 14);
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.4;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(-10, cy + 6);
      ctx.lineTo(0, cy - 3);
      ctx.lineTo(10, cy + 6);
      ctx.stroke();
      ctx.restore();
    } else if (portal.vfx === 'skill_role_arch') {
      const archPulse = 0.92 + Math.sin(t * 2.6 + portal.x * 7) * 0.08;
      const gCol = portal.color || '#D97706';
      ctx.save();
      ctx.translate(px, py + 42);
      const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 62 * archPulse);
      glow.addColorStop(0, near ? 'rgba(254, 240, 138, 0.42)' : 'rgba(254, 240, 138, 0.20)');
      glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(0, 0, 62 * archPulse, 26 * archPulse, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = gCol;
      ctx.lineWidth = near ? 3.0 : 2.1;
      ctx.setLineDash([6, 4]);
      ctx.lineDashOffset = -t * 16;
      ctx.beginPath();
      ctx.ellipse(0, 0, 44 * archPulse, 18 * archPulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Subtle beckoning chevron pointing into the illustrated wooden gate
      const cy = -10 - ((t * 12) % 12);
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.4;
      ctx.globalAlpha = near ? 0.95 : 0.72;
      ctx.beginPath();
      ctx.moveTo(-9, cy + 5);
      ctx.lineTo(0, cy - 3);
      ctx.lineTo(9, cy + 5);
      ctx.stroke();
      ctx.restore();
    } else if (portal.vfx === 'courtyard_garden_arch' || portal.id === 'portal_studio_to_courtyard') {
      const archPulse = 0.90 + Math.sin(t * 2.5) * 0.10;
      const gCol = portal.color || '#F472B6';
      ctx.save();
      ctx.translate(px, py);
      const glow = ctx.createRadialGradient(0, -4, 6, 0, -4, 64 * archPulse);
      glow.addColorStop(0, near ? 'rgba(253, 224, 71, 0.36)' : 'rgba(244, 114, 182, 0.24)');
      glow.addColorStop(1, 'rgba(244, 114, 182, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(0, -4, 64 * archPulse, 40 * archPulse, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = gCol;
      ctx.lineWidth = near ? 3.2 : 2.3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 28 * archPulse, 42 * archPulse, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 4]);
      ctx.lineDashOffset = -t * 16;
      ctx.beginPath();
      ctx.ellipse(0, 0, 20 * archPulse, 32 * archPulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Leftward beckoning chevrons showing walk-left entry into backyard courtyard
      const cx = -6 - ((t * 16) % 14);
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.4;
      ctx.globalAlpha = 0.88;
      ctx.beginPath();
      ctx.moveTo(cx + 6, -9);
      ctx.lineTo(cx - 3, 0);
      ctx.lineTo(cx + 6, 9);
      ctx.stroke();

      for (let i = 0; i < 6; i++) {
        const phase = (t * 0.6 + i * 0.17) % 1;
        const fx = 16 - phase * 38;
        const fy = Math.sin(t * 2.2 + i * 1.9) * 26;
        ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.82;
        ctx.fillStyle = i % 2 === 0 ? gCol : '#FEF08A';
        ctx.beginPath();
        ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (portal.vfx === 'gacha_astral_arch' || portal.id === 'portal_studio_to_gacha_hall') {
      const archPulse = 0.90 + Math.sin(t * 2.8) * 0.10;
      ctx.save();
      ctx.translate(px, py);
      // Warm golden-violet astral threshold pool
      const glow = ctx.createRadialGradient(0, -6, 6, 0, -6, 68 * archPulse);
      glow.addColorStop(0, near ? 'rgba(253, 224, 71, 0.46)' : 'rgba(250, 204, 21, 0.28)');
      glow.addColorStop(0.55, 'rgba(168, 85, 247, 0.24)');
      glow.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(0, -4, 68 * archPulse, 42 * archPulse, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ornate golden-violet vertical astral archway frame
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = near ? 3.4 : 2.5;
      ctx.beginPath();
      ctx.ellipse(0, -4, 28 * archPulse, 44 * archPulse, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#C084FC';
      ctx.lineWidth = 2.0;
      ctx.setLineDash([6, 4]);
      ctx.lineDashOffset = -t * 20;
      ctx.beginPath();
      ctx.ellipse(0, -4, 20 * archPulse, 34 * archPulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Top 4-point starlight keystone
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      const sy = -48 * archPulse;
      ctx.moveTo(0, sy - 8);
      ctx.lineTo(2.6, sy - 2.6);
      ctx.lineTo(8, sy);
      ctx.lineTo(2.6, sy + 2.6);
      ctx.lineTo(0, sy + 8);
      ctx.lineTo(-2.6, sy + 2.6);
      ctx.lineTo(-8, sy);
      ctx.lineTo(-2.6, sy - 2.6);
      ctx.closePath();
      ctx.fill();

      // Rightward beckoning chevrons showing walk-right entry into Gacha Hall!
      const cx = 6 + ((t * 16) % 14);
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = 0.90;
      ctx.beginPath();
      ctx.moveTo(cx - 6, -9);
      ctx.lineTo(cx + 3, 0);
      ctx.lineTo(cx - 6, 9);
      ctx.stroke();

      for (let i = 0; i < 6; i++) {
        const phase = (t * 0.64 + i * 0.17) % 1;
        const fx = -16 + phase * 38;
        const fy = Math.sin(t * 2.4 + i * 1.8) * 26;
        ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.86;
        ctx.fillStyle = i % 2 === 0 ? '#FEF08A' : '#E9D5FF';
        ctx.beginPath();
        ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (portal.id === 'portal_studio_to_sanctuary' || portal.id === 'portal_plaza_to_sanctuary') {
      ctx.save();
      for (let i = 0; i < 7; i++) {
        const phase = (t * 0.55 + i * 0.17) % 1;
        const mx = px + Math.sin(t * 1.7 + i * 2.1) * 24;
        const my = py + 14 - phase * 46;
        ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.78;
        ctx.fillStyle = i % 2 === 0 ? '#6ee7b7' : '#fde68a';
        ctx.beginPath();
        ctx.arc(mx, my, 2.4 + (i % 2), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (portal.vfx === 'holo_arch' || portal.id === 'portal_studio_to_gallery') {
      // Sleek Cyan-Gold Holographic Archway Shimmer (`holo_arch`) for Studio NE -> Knowledge Gallery!
      const archPulse = 0.88 + Math.sin(t * 2.8) * 0.12;
      ctx.save();
      ctx.translate(px, py);

      ctx.fillStyle = `rgba(56, 189, 248, ${(near ? 0.22 : 0.14).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(-24, 2);
      ctx.quadraticCurveTo(0, -52 * archPulse, 24, 2);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = near ? 2.8 : 2.1;
      ctx.beginPath();
      ctx.moveTo(-24, 2);
      ctx.quadraticCurveTo(0, -52 * archPulse, 24, 2);
      ctx.stroke();

      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.lineDashOffset = -t * 16;
      ctx.beginPath();
      ctx.moveTo(-19, 2);
      ctx.quadraticCurveTo(0, -43 * archPulse, 19, 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Apex golden starlight keystone
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, -26 * archPulse, 3.8, 0, Math.PI * 2);
      ctx.fill();

      // Rising cyan-gold holographic motes
      for (let i = 0; i < 5; i++) {
        const phase = (t * 0.62 + i * 0.2) % 1;
        const mx = Math.sin(t * 2.1 + i * 1.8) * 18;
        const my = 4 - phase * 42;
        ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.82;
        ctx.fillStyle = i % 2 === 0 ? '#7dd3fc' : '#fde047';
        ctx.beginPath();
        ctx.arc(mx, my, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // v21.0 Subtle Warm-Holographic AI-Native Studio Projection & Monitor Rim Sheen (ZERO Red/Overtime Colors!)
  function drawStudioHoloConsoleProjection(px, py, t) {
    const pulse = 0.92 + Math.sin(t * 2.6) * 0.08;
    ctx.save();
    ctx.translate(px, py - 24);

    // Gentle upward cyan-gold holographic projection cone
    ctx.fillStyle = 'rgba(56, 189, 248, 0.09)';
    ctx.beginPath();
    ctx.moveTo(-18, 12);
    ctx.lineTo(-34 * pulse, -22);
    ctx.lineTo(34 * pulse, -22);
    ctx.lineTo(18, 12);
    ctx.closePath();
    ctx.fill();

    // Outer cyan holographic data-ring
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.48)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 4]);
    ctx.lineDashOffset = -t * 18;
    ctx.beginPath();
    ctx.ellipse(0, -14, 34 * pulse, 13.5 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Inner warm-gold counter-rotating astrolabe ring
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.54)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 5]);
    ctx.lineDashOffset = t * 14;
    ctx.beginPath();
    ctx.ellipse(0, -21, 23 * pulse, 9.2 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Orbiting cyan & champagne-gold holographic data nodes
    for (let i = 0; i < 4; i++) {
      const ang = t * 1.35 + (i * Math.PI) / 2;
      const nx = Math.cos(ang) * 29 * pulse;
      const ny = -14 + Math.sin(ang) * 11.5 * pulse;
      ctx.fillStyle = i % 2 === 0 ? '#7dd3fc' : '#fde047';
      ctx.beginPath();
      ctx.arc(nx, ny, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawStudioActiveMonitorHoloSheen(desks, t) {
    if (!Array.isArray(desks)) return;
    ctx.save();
    for (let i = 0; i < FRONT_SWIVEL_CHAIR_INDICES.length; i++) {
      const dIdx = FRONT_SWIVEL_CHAIR_INDICES[i];
      const desk = desks[dIdx];
      if (!desk) continue;
      const sx = desk.x * MAP_W;
      const sy = desk.y * MAP_H - 36;
      const wave = 0.68 + Math.sin(t * 2.4 + i * 1.1) * 0.32;

      // Faint soft cyan holographic rim glow on dual monitors
      ctx.strokeStyle = `rgba(56, 189, 248, ${(0.18 * wave).toFixed(3)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(sx - 14, sy, 13, 5.5, -0.08, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();

      ctx.strokeStyle = `rgba(253, 224, 71, ${(0.15 * wave).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(sx + 14, sy, 13, 5.5, 0.08, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }
    ctx.restore();
  }

  // v21.0 Knowledge Gallery (`gallery`) Astrolabe Floor Shimmer, Sunlit Dust Motes, Curator Dais & Exhibit Sparkles!
  function drawGalleryAstrolabeAndSunMotes(t, frames) {
    if (!isMvpMode()) {
      const cx = 0.500 * MAP_W;
      const cy = 0.565 * MAP_H;
      const pulse = 0.96 + Math.sin(t * 2.0) * 0.04;

      ctx.save();
      ctx.translate(cx, cy);

      // Subtle cyan-gold astrolabe floor shimmer on central marble nave
      ctx.fillStyle = 'rgba(56, 189, 248, 0.06)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 148 * pulse, 72 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(251, 191, 36, 0.32)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 142 * pulse, 68 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.34)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -t * 12;
      ctx.beginPath();
      ctx.ellipse(0, 0, 108 * pulse, 51 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(253, 224, 71, 0.28)';
      ctx.lineDashOffset = t * 10;
      ctx.beginPath();
      ctx.ellipse(0, 0, 68 * pulse, 32 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Viewing floor medallions in front of the 6 symmetrical wing frames
      const useFrames = Array.isArray(frames) && frames.length >= 6 ? frames : GALLERY_EXHIBIT_FRAMES;
      for (let i = 0; i < 6; i++) {
        const f = useFrames[i] || GALLERY_EXHIBIT_FRAMES[i];
        const fx = (f.x < 0.5 ? f.x + 0.040 : f.x - 0.040) * MAP_W;
        const fy = (f.y + 0.025) * MAP_H;
        ctx.save();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.28)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(fx, fy, 24, 11, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Sunlit golden dust motes drifting across the hall (deterministic, zero allocation!)
    ctx.save();
    for (let i = 0; i < 18; i++) {
      const p = (t * 0.13 + i * 0.19) % 1;
      const mx = ((0.14 + ((i * 0.137) % 0.72)) + Math.sin(t * 0.8 + i) * 0.018) * MAP_W;
      const my = ((0.20 + ((i * 0.173) % 0.58)) - p * 0.06) * MAP_H;
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.55;
      ctx.fillStyle = i % 3 === 0 ? '#fde68a' : '#fef08a';
      ctx.beginPath();
      ctx.arc(mx, my, 1.7 + (i % 2) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawGalleryCuratorDais(px, py, t) {
    const pulse = 0.94 + Math.sin(t * 2.8) * 0.06;
    ctx.save();
    ctx.translate(px, py + 2);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 38 * pulse, 17 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 36 * pulse, 16 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 4]);
    ctx.lineDashOffset = -t * 14;
    ctx.beginPath();
    ctx.ellipse(0, 0, 27 * pulse, 12 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawGallerySoldFrameSparkles(px, py, t, seed = 0) {
    ctx.save();
    ctx.translate(px, py - 26);
    const glowA = 0.16 + Math.sin(t * 3.0 + seed) * 0.06;
    ctx.fillStyle = `rgba(251, 191, 36, ${glowA.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 34, 0, 0, Math.PI * 2);
    ctx.fill();

    for (let s = 0; s < 3; s++) {
      const ph = (t * 0.72 + s * 0.33 + seed * 0.17) % 1;
      const sx = (s - 1) * 14 + Math.sin(t * 2.6 + s + seed) * 4;
      const sy = -10 - ph * 22;
      const r = 3.2 + (s % 2) * 1.1;
      ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.90;
      ctx.fillStyle = s % 2 === 0 ? '#fde047' : '#fef9c3';
      ctx.beginPath();
      ctx.moveTo(sx, sy - r);
      ctx.quadraticCurveTo(sx, sy, sx + r, sy);
      ctx.quadraticCurveTo(sx, sy, sx, sy + r);
      ctx.quadraticCurveTo(sx, sy, sx - r, sy);
      ctx.quadraticCurveTo(sx, sy, sx, sy - r);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // v33.0 Custom DIY AI Pet (`st.customAiPet`) World Renderer — Supports `visualSpec.pixelGrid16x16` (3x 48x48 crisp pixel matrix), `visualSpec` procedural synthesis & Rarity Aura (`C`->`SSR`)!
  const customPetBitmapCache = new Map();
  const PET_RARITY_AURA_META = {
    C:   { ringHex: '#94A3B8', subHex: '#CBD5E1', lineWidth: 1.6, glowAlpha: 0.16, sparks: 0 },
    B:   { ringHex: '#38BDF8', subHex: '#BAE6FD', lineWidth: 1.9, glowAlpha: 0.22, sparks: 1 },
    A:   { ringHex: '#A855F7', subHex: '#E9D5FF', lineWidth: 2.2, glowAlpha: 0.28, sparks: 2 },
    S:   { ringHex: '#FACC15', subHex: '#FEF08A', lineWidth: 2.5, glowAlpha: 0.34, sparks: 3 },
    SR:  { ringHex: '#F43F5E', subHex: '#C084FC', lineWidth: 2.8, glowAlpha: 0.40, sparks: 4 },
    SSR: { ringHex: '#FDE047', subHex: '#22D3EE', lineWidth: 3.2, glowAlpha: 0.48, sparks: 6, rainbow: true },
  };

  function build16x16GridFromVisualSpec(vs) {
    if (!vs || typeof vs !== 'object') return null;
    if (Array.isArray(vs.pixelGrid16x16) && vs.pixelGrid16x16.length >= 8) {
      return vs.pixelGrid16x16;
    }
    const c1 = String(vs.primaryHex || '#38BDF8');
    const c2 = String(vs.secondaryHex || '#FEF08A');
    const eye = '#0F172A';
    const hi = '#FFFFFF';
    const grid = Array.from({ length: 16 }, () => Array(16).fill(null));
    const shape = String(vs.bodyShape || 'round').toLowerCase();
    // Ears / Horns
    const ear = String(vs.earOrHorn || 'ears').toLowerCase();
    if (ear.includes('horn') || ear.includes('dragon')) {
      grid[1][4] = c2; grid[2][4] = c2; grid[2][5] = c1;
      grid[1][11] = c2; grid[2][11] = c2; grid[2][10] = c1;
    } else {
      grid[2][4] = c1; grid[3][3] = c1; grid[3][4] = c2; grid[3][5] = c1;
      grid[2][11] = c1; grid[3][10] = c1; grid[3][11] = c2; grid[3][12] = c1;
    }
    // Cute rounded 16x16 pixel creature body
    for (let y = 4; y <= 13; y++) {
      const half = (y === 4 || y === 13) ? 4 : (y === 5 || y === 12 ? 5 : 6);
      for (let x = 8 - half; x <= 7 + half; x++) {
        if (x >= 1 && x <= 14) {
          grid[y][x] = (y >= 9 && x >= 5 && x <= 10) ? c2 : c1;
        }
      }
    }
    if (shape.includes('wing') || String(vs.tailOrWing || '').includes('wing')) {
      grid[7][1] = c2; grid[8][1] = c2; grid[8][2] = c1;
      grid[7][14] = c2; grid[8][14] = c2; grid[8][13] = c1;
    } else {
      grid[10][13] = c2; grid[9][14] = c2;
    }
    // Eyes & feet
    grid[7][5] = eye; grid[7][10] = eye;
    grid[6][5] = hi; grid[6][10] = hi;
    grid[14][5] = c2; grid[14][6] = c2;
    grid[14][9] = c2; grid[14][10] = c2;
    return grid;
  }

  function renderPixelGrid16x16ToCanvas(grid16) {
    if (!Array.isArray(grid16) || grid16.length < 8 || typeof document === 'undefined') return null;
    const gh = Math.min(24, grid16.length);
    const gw = Math.min(24, Math.max(...grid16.map(r => (Array.isArray(r) ? r.length : 0)), 16));
    const scale = 3; // 16x16 -> 48x48 crisp pixel sprite!
    const pad = 3;
    const c = document.createElement('canvas');
    c.width = gw * scale + pad * 2;
    c.height = gh * scale + pad * 2;
    const pctx = c.getContext('2d');
    if (!pctx) return null;
    pctx.imageSmoothingEnabled = false;

    const getCol = (ry, rx) => {
      const row = grid16[ry];
      if (!Array.isArray(row)) return '';
      const v = row[rx];
      if (!v || typeof v !== 'string') return '';
      const s = v.trim();
      if (!s || s === '.' || s === 'transparent' || s === 'none') return '';
      return s;
    };

    // 1px dark silhouette outline
    pctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
    for (let ry = 0; ry < gh; ry++) {
      for (let rx = 0; rx < gw; rx++) {
        if (!getCol(ry, rx)) continue;
        const px0 = pad + rx * scale;
        const py0 = pad + ry * scale;
        pctx.fillRect(px0 - 1, py0, scale + 2, scale);
        pctx.fillRect(px0, py0 - 1, scale, scale + 2);
      }
    }
    // Crisp 3x pixel fill
    for (let ry = 0; ry < gh; ry++) {
      for (let rx = 0; rx < gw; rx++) {
        const col = getCol(ry, rx);
        if (!col) continue;
        pctx.fillStyle = col;
        pctx.fillRect(pad + rx * scale, pad + ry * scale, scale, scale);
      }
    }
    return c;
  }

  function getCustomPetVisualCacheEntry(customPet) {
    if (!customPet || typeof customPet !== 'object') return null;
    const vs = customPet.visualSpec && typeof customPet.visualSpec === 'object' ? customPet.visualSpec : null;
    const hasGrid16 = Boolean(vs && Array.isArray(vs.pixelGrid16x16) && vs.pixelGrid16x16.length >= 8);
    const iconicVis = (!hasGrid16 && global.OasisModules?.PetGardenAI?.resolveRecognizablePetVisuals?.(customPet)) || null;
    const effFrames = iconicVis ? iconicVis.frames : customPet.pixelFrames;
    const effPalette = iconicVis ? iconicVis.palette : customPet.palette;
    const gridSig = hasGrid16
      ? `g16_${(vs.pixelGrid16x16[7] || []).slice(4, 12).join('')}_${vs.primaryHex || ''}`
      : (vs ? `vs_${vs.bodyShape || ''}_${vs.primaryHex || ''}_${vs.secondaryHex || ''}` : '');
    const cacheKey = gridSig
      ? `${customPet.id || customPet.name || 'pet'}_${gridSig}`
      : (iconicVis
          ? `iconic_${iconicVis.archetypeKey}_${effPalette?.B || ''}`
          : `${customPet.id || customPet.name || 'pet'}_${(effFrames && effFrames.length) || 0}_${(customPet.spriteDataUrls && customPet.spriteDataUrls.length) || 0}`);
    if (customPetBitmapCache.has(cacheKey)) {
      return customPetBitmapCache.get(cacheKey);
    }
    if (customPetBitmapCache.size > 24) {
      const oldest = customPetBitmapCache.keys().next().value;
      if (oldest) customPetBitmapCache.delete(oldest);
    }
    const entry = { images: [], pixelCanvases: [], hasCustomGrid16: false };

    if (vs) {
      const grid16 = build16x16GridFromVisualSpec(vs);
      const gridCanvas = renderPixelGrid16x16ToCanvas(grid16);
      if (gridCanvas) {
        entry.pixelCanvases.push(gridCanvas);
        entry.hasCustomGrid16 = true;
      }
    }

    if (!entry.hasCustomGrid16 && !iconicVis && Array.isArray(customPet.spriteDataUrls) && customPet.spriteDataUrls.length > 0 && typeof Image !== 'undefined') {
      customPet.spriteDataUrls.slice(0, 4).forEach(url => {
        if (typeof url === 'string' && url.startsWith('data:image/')) {
          const img = new Image();
          img.src = url;
          entry.images.push(img);
        }
      });
    }

    if (
      !entry.hasCustomGrid16 &&
      Array.isArray(effFrames) &&
      effFrames.length > 0 &&
      effPalette &&
      typeof effPalette === 'object' &&
      typeof document !== 'undefined'
    ) {
      effFrames.slice(0, 4).forEach(rows => {
        if (!Array.isArray(rows) || rows.length < 4) return;
        const gh = rows.length;
        const gw = Math.max(...rows.map(r => (typeof r === 'string' ? r.length : 0)), 1);
        const scale = 4;
        const pad = 4;
        const c = document.createElement('canvas');
        c.width = gw * scale + pad * 2;
        c.height = gh * scale + pad * 2;
        const pctx = c.getContext('2d');
        if (!pctx) return;
        pctx.imageSmoothingEnabled = false;

        // Crisp dark pixel silhouette outline for AAA legibility on bright/dark ground
        pctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
        for (let ry = 0; ry < gh; ry++) {
          const line = rows[ry] || '';
          for (let rx = 0; rx < line.length; rx++) {
            const ch = line[rx];
            if (!ch || ch === '.' || ch === ' ') continue;
            if (!effPalette[ch]) continue;
            const px0 = pad + rx * scale;
            const py0 = pad + ry * scale;
            pctx.fillRect(px0 - 1, py0, scale + 2, scale);
            pctx.fillRect(px0, py0 - 1, scale, scale + 2);
          }
        }

        // Fill true pixel colors
        for (let ry = 0; ry < gh; ry++) {
          const line = rows[ry] || '';
          for (let rx = 0; rx < line.length; rx++) {
            const ch = line[rx];
            if (!ch || ch === '.' || ch === ' ') continue;
            const col = effPalette[ch];
            if (!col) continue;
            pctx.fillStyle = col;
            pctx.fillRect(pad + rx * scale, pad + ry * scale, scale, scale);
          }
        }
        entry.pixelCanvases.push(c);
      });
    }

    customPetBitmapCache.set(cacheKey, entry);
    return entry;
  }

  function drawCustomAiPetWorld(px, py, customPet, facing, t) {
    const rarityRaw = String(customPet?.rarity || customPet?.visualSpec?.rarity || '').trim().toUpperCase();
    const rarityKey = PET_RARITY_AURA_META[rarityRaw] ? rarityRaw : '';
    const rarityMeta = rarityKey ? PET_RARITY_AURA_META[rarityKey] : null;
    const iconicVis = global.OasisModules?.PetGardenAI?.resolveRecognizablePetVisuals?.(customPet) || null;
    const auraHex = String((rarityMeta && rarityMeta.ringHex) || (iconicVis && iconicVis.auraHex) || customPet?.auraHex || customPet?.color || '#38bdf8');
    const moveStyle = String((iconicVis && iconicVis.movementStyle) || customPet?.movementStyle || 'orbit_float');
    const vfxStyle = String((iconicVis && iconicVis.vfxStyle) || customPet?.vfxStyle || (rarityKey === 'SSR' ? 'lightning' : 'starlight'));
    const petStNow = global.OasisModules?.PetGardenAI?.getStatus();
    const isRaiding = Boolean(petStNow && (petStNow.mode === 'departing_raid' || petStNow.mode === 'returning_raid' || petStNow.raidAnim));
    const pulse = 0.92 + Math.sin(t * (isRaiding ? 8.5 : 4.0)) * 0.09;
    const pScale = getQualityParticleScale();

    let bob = Math.abs(Math.sin(t * 6.8)) * 3.0;
    let stretchX = 1.0;
    let stretchY = 1.0;
    if (moveStyle === 'bouncy_waddle' || moveStyle === 'bounce') {
      const bounceWave = Math.sin(t * (isRaiding ? 13.0 : 7.6));
      bob = Math.abs(bounceWave) * (isRaiding ? 6.2 : 4.4);
      stretchX = 1.0 + (1 - Math.abs(bounceWave)) * 0.08;
      stretchY = 1.0 - (1 - Math.abs(bounceWave)) * 0.06;
    } else if (moveStyle === 'waddle') {
      const waddleWave = Math.sin(t * (isRaiding ? 10.5 : 6.2));
      bob = Math.abs(waddleWave) * 3.2;
      stretchX = 1.0 + (1 - Math.abs(waddleWave)) * 0.06;
      stretchY = 1.0 - (1 - Math.abs(waddleWave)) * 0.04;
    } else if (moveStyle === 'hero_hover' || moveStyle === 'float') {
      bob = 5.4 + Math.sin(t * 3.6) * 2.8;
    } else if (moveStyle === 'swift_dash' || moveStyle === 'dash' || isRaiding) {
      bob = Math.abs(Math.sin(t * 11.2)) * 4.6;
    }

    ctx.save();
    ctx.translate(px, py);

    // Ground shadow + Rarity-Tiered (`C`->`SSR`) glowing AI aura ring!
    ctx.globalAlpha = rarityMeta ? rarityMeta.glowAlpha : 0.26;
    ctx.fillStyle = auraHex;
    ctx.beginPath();
    ctx.ellipse(0, 1, (rarityKey === 'SSR' ? 27 : 22) * pulse, (rarityKey === 'SSR' ? 12.5 : 10.5) * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 0.92;
    if (rarityMeta && rarityMeta.rainbow) {
      const rg = ctx.createLinearGradient(-26, 0, 26, 0);
      const shift = (t * 0.8) % 1;
      rg.addColorStop(0, shift < 0.5 ? '#FDE047' : '#F472B6');
      rg.addColorStop(0.5, '#22D3EE');
      rg.addColorStop(1, shift < 0.5 ? '#C084FC' : '#FDE047');
      ctx.strokeStyle = rg;
    } else {
      ctx.strokeStyle = auraHex;
    }
    ctx.lineWidth = isRaiding ? 2.8 : (rarityMeta ? rarityMeta.lineWidth : 2.0);
    ctx.beginPath();
    ctx.ellipse(0, 1, (rarityKey === 'SSR' ? 25 : 21) * pulse, (rarityKey === 'SSR' ? 11.5 : 10) * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = (rarityMeta && rarityMeta.subHex) || '#fde047';
    ctx.lineWidth = rarityKey === 'SSR' || rarityKey === 'SR' ? 1.6 : 1.1;
    ctx.setLineDash([4, 3]);
    ctx.lineDashOffset = -t * (isRaiding || rarityKey === 'SSR' ? 28 : 14);
    ctx.beginPath();
    ctx.ellipse(0, 1, (rarityKey === 'SSR' ? 18 : 15) * pulse, (rarityKey === 'SSR' ? 8.2 : 7) * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // SSR Rainbow-Gold Lightning Sparks!
    if (rarityKey === 'SSR') {
      for (let s = 0; s < 3; s++) {
        const sa = t * 5.8 + (s * Math.PI * 2) / 3;
        const sx = Math.cos(sa) * 24;
        const sy = -18 - bob * 0.5 + Math.sin(sa) * 9;
        ctx.strokeStyle = s % 2 === 0 ? '#FEF08A' : '#22D3EE';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(sx - 2.5, sy - 4);
        ctx.lineTo(sx + 1.5, sy);
        ctx.lineTo(sx - 1.5, sy + 1);
        ctx.lineTo(sx + 2.5, sy + 5);
        ctx.stroke();
      }
    }

    // Custom VFX particles by style (`flame`/`flame_puff`, `lightning`, `orbit_stars`, `leaf`, `hearts`, `sparkles`/`starlight`)
    const petVfxCnt = pScale <= 0.55 ? 1 : (pScale < 0.9 ? 2 : 3);
    for (let i = 0; i < petVfxCnt; i++) {
      if (vfxStyle === 'flame_puff' || vfxStyle === 'flame') {
        const life = (t * 1.6 + i * 0.33) % 1;
        const fx = (facing || 1) * (10 + life * 10) + Math.sin(t * 6 + i) * 2.5;
        const fy = -18 - bob - life * 12;
        ctx.globalAlpha = Math.sin(life * Math.PI) * 0.9;
        ctx.fillStyle = i === 0 ? '#f97316' : (i === 1 ? '#facc15' : '#ef4444');
        ctx.beginPath();
        ctx.arc(fx, fy, 3.2 - life * 1.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (vfxStyle === 'lightning') {
        const ang = t * 5.2 + (i * Math.PI * 2) / 3;
        const lx = Math.cos(ang) * 20;
        const ly = -18 - bob * 0.6 + Math.sin(ang) * 6;
        ctx.globalAlpha = 0.92;
        ctx.strokeStyle = i === 0 ? '#fde047' : auraHex;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(lx - 2, ly - 3.5);
        ctx.lineTo(lx + 1.5, ly);
        ctx.lineTo(lx - 1.2, ly + 0.5);
        ctx.lineTo(lx + 2, ly + 4);
        ctx.stroke();
      } else if (vfxStyle === 'leaf') {
        const life = (t * 1.1 + i * 0.33) % 1;
        const lx = Math.cos(t * 2.4 + i * 2.1) * 18;
        const ly = -12 - bob * 0.5 - life * 14;
        ctx.globalAlpha = Math.sin(life * Math.PI) * 0.88;
        ctx.fillStyle = i % 2 === 0 ? '#4ade80' : '#86efac';
        ctx.beginPath();
        ctx.ellipse(lx, ly, 3.4, 1.8, t * 2 + i, 0, Math.PI * 2);
        ctx.fill();
      } else if (vfxStyle === 'hearts') {
        const life = (t * 1.25 + i * 0.33) % 1;
        const hx = Math.sin(t * 2.6 + i * 2.1) * 16;
        const hy = -16 - bob * 0.5 - life * 14;
        ctx.globalAlpha = Math.sin(life * Math.PI) * 0.9;
        ctx.fillStyle = i % 2 === 0 ? '#f472b6' : '#fda4af';
        ctx.beginPath();
        ctx.arc(hx - 1.4, hy, 1.8, 0, Math.PI * 2);
        ctx.arc(hx + 1.4, hy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (vfxStyle === 'laser_cape' || vfxStyle === 'orbit_stars') {
        const ang = t * 3.8 + (i * Math.PI * 2) / 3;
        const mx = Math.cos(ang) * 21;
        const my = -16 - bob * 0.5 + Math.sin(ang) * 6.5;
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = i === 0 ? '#fde047' : (i === 1 ? '#38bdf8' : auraHex);
        ctx.beginPath();
        ctx.arc(mx, my, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const ang = t * 2.8 + (i * Math.PI * 2) / 3;
        const mx = Math.cos(ang) * 19;
        const my = -14 - bob * 0.4 + Math.sin(ang) * 6;
        ctx.globalAlpha = 0.88;
        ctx.fillStyle = i === 1 ? '#fde047' : auraHex;
        ctx.beginPath();
        ctx.arc(mx, my, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    const visualEntry = getCustomPetVisualCacheEntry(customPet);
    // Priority 1: Player-forged 16x16 pixelGrid16x16 / visualSpec crisp 48x48 pixel canvas!
    if (visualEntry && visualEntry.hasCustomGrid16 && visualEntry.pixelCanvases.length > 0) {
      const gridDrawable = visualEntry.pixelCanvases[0];
      const targetH = 48;
      const targetW = 48;
      ctx.save();
      ctx.translate(px, py - bob);
      ctx.scale((facing || 1) * stretchX, stretchY);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(gridDrawable, -targetW / 2, -targetH + 3, targetW, targetH);
      ctx.restore();
      return;
    }

    const sbArt = global.OasisModules && global.OasisModules.StorybookArt;
    if (sbArt && typeof sbArt.drawStorybookPixelPet === 'function') {
      const readyImgs = visualEntry ? visualEntry.images.filter(im => im && im.complete && im.naturalWidth > 0) : [];
      const bmp = readyImgs.length > 0 ? readyImgs[Math.floor(t * (isRaiding ? 7.5 : 3.6)) % readyImgs.length] : null;
      if (sbArt.drawStorybookPixelPet(ctx, px, py, customPet, facing, t, bmp)) {
        return;
      }
    }

    const readyImgs = visualEntry ? visualEntry.images.filter(im => im && im.complete && im.naturalWidth > 0) : [];
    const readyPix = visualEntry ? visualEntry.pixelCanvases : [];

    if (readyImgs.length > 0 || readyPix.length > 0) {
      const frames = readyImgs.length > 0 ? readyImgs : readyPix;
      const frameIdx = Math.floor(t * (isRaiding ? 7.5 : 3.6)) % frames.length;
      const frameDrawable = frames[frameIdx];
      const targetH = 46;
      const aspect = (frameDrawable.width || frameDrawable.naturalWidth || 46) / Math.max(1, frameDrawable.height || frameDrawable.naturalHeight || 46);
      const targetW = targetH * aspect;

      ctx.save();
      ctx.translate(px, py - bob);
      ctx.scale((facing || 1) * stretchX, stretchY);
      ctx.imageSmoothingEnabled = readyImgs.length > 0;
      ctx.drawImage(frameDrawable, -targetW / 2, -targetH + 3, targetW, targetH);
      ctx.restore();
      return;
    }

    const spriteKey = resolveCustomPetSpriteKey(customPet);
    drawSprite(spriteKey, px, py, 42, {
      bob,
      flip: facing || 1,
      shadowWidthRatio: 0.28,
    });
  }

  function drawRoyalMedallionCarpet(rpx, rpy, t) {
    const shimmer = 0.78 + Math.sin(t * 2.6) * 0.22;
    ctx.save();
    ctx.translate(rpx, rpy);

    // Warm golden floor glow
    ctx.fillStyle = `rgba(251, 191, 36, ${(0.18 * shimmer).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 2, 52, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle golden fringe tassels on East/West ends
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.4;
    for (let i = -2; i <= 2; i++) {
      const fy = i * 4.2;
      ctx.beginPath();
      ctx.moveTo(-43, fy);
      ctx.lineTo(-48, fy + 1.2);
      ctx.moveTo(43, fy);
      ctx.lineTo(48, fy + 1.2);
      ctx.stroke();
    }

    // Noble Royal Crimson velvet base
    ctx.fillStyle = 'rgba(136, 19, 55, 0.90)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 44, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner crimson-ruby medallion & gold filigree border
    ctx.fillStyle = 'rgba(159, 18, 57, 0.88)';
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.88)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 33, 14.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Central 4-point golden starlight crest
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(0, -7.5);
    ctx.quadraticCurveTo(0, 0, 11, 0);
    ctx.quadraticCurveTo(0, 0, 0, 7.5);
    ctx.quadraticCurveTo(0, 0, -11, 0);
    ctx.quadraticCurveTo(0, 0, 0, -7.5);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawSanctuaryLeaderBoardWorld(px, py, t) {
    const pulse = 0.94 + Math.sin(t * 2.8) * 0.06;
    ctx.save();
    ctx.translate(px, py);

    // 1) Warm Sunlit Stone Terrace Platform (`x: 0.68, y: 0.44`)
    ctx.fillStyle = 'rgba(251, 191, 36, 0.18)';
    ctx.beginPath();
    ctx.ellipse(-10, 6, 48 * pulse, 22 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(-6, 5, 38, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.ellipse(-6, 3, 33, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2) Twin Carved Walnut Pillars
    ctx.fillStyle = '#5c3a21';
    ctx.strokeStyle = '#29180c';
    ctx.lineWidth = 1.8;
    roundedPath(ctx, -22, -42, 6, 45, 2);
    ctx.fill();
    ctx.stroke();
    roundedPath(ctx, 16, -42, 6, 45, 2);
    ctx.fill();
    ctx.stroke();

    // 3) Warm Walnut-Gold Bulletin Frame & Parchment Notices
    ctx.fillStyle = '#3b2414';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.2;
    roundedPath(ctx, -26, -46, 52, 32, 6);
    ctx.fill();
    ctx.stroke();

    // Pinned parchment cards inside the board
    ctx.fillStyle = '#fef3c7';
    roundedPath(ctx, -20, -40, 18, 20, 3);
    ctx.fill();
    ctx.fillStyle = '#dcfce7';
    roundedPath(ctx, 2, -40, 18, 20, 3);
    ctx.fill();

    // Crisp status lines on parchment
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-17, -34); ctx.lineTo(-5, -34);
    ctx.moveTo(-17, -29); ctx.lineTo(-7, -29);
    ctx.moveTo(5, -34); ctx.lineTo(17, -34);
    ctx.moveTo(5, -29); ctx.lineTo(15, -29);
    ctx.stroke();

    // 4) Gilded Pavilion Roof Eave & Lantern Gem
    ctx.fillStyle = '#b45309';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-31, -45);
    ctx.lineTo(0, -56);
    ctx.lineTo(31, -45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.arc(0, -49, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Sunlit Serenitea-Pot Manor Courtyard Fallback Backdrop (while `maps/dept_farm_01..11.webp` stream in)
  const FARM_LAWN_THEMES = [
    { topGrass: '#5c9e47', midGrass: '#4e8c3b', trim: '#fde047', skyTint: 'rgba(56, 189, 248, 0.14)' },
    { topGrass: '#65a346', midGrass: '#538e38', trim: '#fbbf24', skyTint: 'rgba(245, 158, 11, 0.14)' },
    { topGrass: '#559657', midGrass: '#468248', trim: '#c084fc', skyTint: 'rgba(192, 132, 252, 0.14)' },
    { topGrass: '#66a14c', midGrass: '#558c3e', trim: '#fb7185', skyTint: 'rgba(251, 113, 133, 0.14)' },
    { topGrass: '#4c8f58', midGrass: '#3e7949', trim: '#2dd4bf', skyTint: 'rgba(45, 212, 191, 0.14)' },
    { topGrass: '#539964', midGrass: '#448354', trim: '#60a5fa', skyTint: 'rgba(96, 165, 250, 0.14)' },
    { topGrass: '#52944c', midGrass: '#437e3e', trim: '#fbbf24', skyTint: 'rgba(250, 204, 21, 0.12)' },
    { topGrass: '#6aa344', midGrass: '#588c36', trim: '#fb923c', skyTint: 'rgba(251, 146, 60, 0.14)' },
    { topGrass: '#589662', midGrass: '#488052', trim: '#a78bfa', skyTint: 'rgba(167, 139, 250, 0.14)' },
    { topGrass: '#5a9449', midGrass: '#4b7e3c', trim: '#34d399', skyTint: 'rgba(52, 211, 153, 0.14)' },
    { topGrass: '#649e52', midGrass: '#538742', trim: '#f472b6', skyTint: 'rgba(244, 114, 182, 0.14)' },
  ];

  const cachedManorBgGradMap = new Map();
  let cachedManorBgGradCtx = null;

  function drawManorFarmFallbackBg(farmIdx) {
    const themeIdx = ((farmIdx || 0) % FARM_LAWN_THEMES.length + FARM_LAWN_THEMES.length) % FARM_LAWN_THEMES.length;
    const theme = FARM_LAWN_THEMES[themeIdx];
    ctx.save();
    if (cachedManorBgGradCtx !== ctx) {
      cachedManorBgGradMap.clear();
      cachedManorBgGradCtx = ctx;
    }
    let g = cachedManorBgGradMap.get(themeIdx);
    if (!g) {
      g = ctx.createLinearGradient(0, 0, 0, MAP_H);
      g.addColorStop(0, '#7cc6e8');
      g.addColorStop(0.16, '#8fd1a8');
      g.addColorStop(0.24, theme.topGrass);
      g.addColorStop(1, theme.midGrass);
      cachedManorBgGradMap.set(themeIdx, g);
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, MAP_W, MAP_H);

    // Warm sunlit manor stone north terrace (`y = 0.13..0.28`)
    ctx.fillStyle = '#e7dcc8';
    ctx.strokeStyle = '#c2b295';
    ctx.lineWidth = 2;
    roundedPath(ctx, MAP_W * 0.24, MAP_H * 0.13, MAP_W * 0.52, MAP_H * 0.15, 22);
    ctx.fill();
    ctx.stroke();

    // Central vertical stone boulevard (`x = 0.45..0.55`)
    ctx.fillStyle = '#dfd2bc';
    ctx.fillRect(MAP_W * 0.452, MAP_H * 0.25, MAP_W * 0.096, MAP_H * 0.72);
    ctx.strokeStyle = '#bda989';
    ctx.strokeRect(MAP_W * 0.452, MAP_H * 0.25, MAP_W * 0.096, MAP_H * 0.72);

    // East & West stone roads (`y = 0.52..0.60`) connecting all 11 department farms
    ctx.fillStyle = '#dfd2bc';
    ctx.fillRect(0, MAP_H * 0.522, MAP_W * 0.135, MAP_H * 0.076);
    ctx.fillRect(MAP_W * 0.865, MAP_H * 0.522, MAP_W * 0.135, MAP_H * 0.076);

    ctx.fillStyle = theme.skyTint;
    ctx.fillRect(0, 0, MAP_W, MAP_H * 0.22);
    ctx.restore();
  }

  // Warm 3D-Isometric Raised Timber Soil Bed (`P-01..P-16` / `T-01..T-16`)
  // v34.0: bed frame material follows the active business-line garden theme.
  const DEFAULT_BED_PALETTE = Object.freeze({ front: '#6b3f1d', frontStroke: '#3e220d', rim: '#9c602b', rimHov: '#b97738', rimStroke: '#4a2a12', post: '#ba7a3b', postStroke: '#43240d' });
  const ROLE_BED_PALETTES = Object.freeze({
    synclub:  Object.freeze({ front: '#115e59', frontStroke: '#042f2e', rim: '#5eead4', rimHov: '#99f6e4', rimStroke: '#0f766e', post: '#fef3c7', postStroke: '#0f766e' }),
    gravity:  Object.freeze({ front: '#3b4a7a', frontStroke: '#1e1b4b', rim: '#94a3d8', rimHov: '#c7d2fe', rimStroke: '#312e81', post: '#fde68a', postStroke: '#312e81' }),
    mediago:  Object.freeze({ front: '#9a3412', frontStroke: '#431407', rim: '#e08a4f', rimHov: '#f4a96c', rimStroke: '#7c2d12', post: '#2dd4bf', postStroke: '#134e4a' }),
    inapp:    Object.freeze({ front: '#1e5fa8', frontStroke: '#0c2d55', rim: '#f8fafc', rimHov: '#e0f2fe', rimStroke: '#1e3a8a', post: '#38bdf8', postStroke: '#0c4a6e' }),
    facemoji: Object.freeze({ front: '#be5a86', frontStroke: '#6b1d42', rim: '#fbcfe8', rimHov: '#fde3f1', rimStroke: '#9d174d', post: '#fef9c3', postStroke: '#9d174d' }),
    simeji:   Object.freeze({ front: '#7c2d12', frontStroke: '#3b0f05', rim: '#c2410c', rimHov: '#ea580c', rimStroke: '#431407', post: '#fbbf24', postStroke: '#78350f' }),
    voiskey:  Object.freeze({ front: '#5b3f8c', frontStroke: '#2e1065', rim: '#c4b5fd', rimHov: '#ddd6fe', rimStroke: '#4c1d95', post: '#fde68a', postStroke: '#4c1d95' }),
  });
  let activeBedPalette = null;
  function drawRaisedTimberFarmBed(px, py, t, opts = {}) {
    const halfW = opts.halfW || 62;
    const halfH = opts.halfH || 30;
    const depth = 9;
    const isHov = Boolean(opts.isHovered);
    const isNear = Boolean(opts.isNear);
    const mode = opts.mode || 'empty_workshop'; // 'empty_workshop' | 'planted' | 'building' | 'seedling'
    const code = opts.code || '';
    const accent = opts.accent || '#fbbf24';
    const starBadge = opts.starBadge ? String(opts.starBadge) : '';
    const readyDot = Boolean(opts.readyDot);

    ctx.save();
    ctx.translate(Math.round(px), Math.round(py));

    // Soft lawn ambient shadow underneath the raised timber frame
    ctx.fillStyle = 'rgba(18, 34, 14, 0.28)';
    roundedPath(ctx, -halfW - 3, -halfH + 4, (halfW + 3) * 2, (halfH + 3) * 2 + depth, 13);
    ctx.fill();

    if (isHov) {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.6;
      roundedPath(ctx, -halfW - 5, -halfH - 4, (halfW + 5) * 2, (halfH + 4) * 2 + depth, 15);
      ctx.stroke();
    }

    // 3D front oak timber wall (vertical bevel face)
    const BP = activeBedPalette || DEFAULT_BED_PALETTE;
    ctx.fillStyle = BP.front;
    ctx.strokeStyle = BP.frontStroke;
    ctx.lineWidth = 1.6;
    roundedPath(ctx, -halfW, -halfH + depth, halfW * 2, halfH * 2, 11);
    ctx.fill();
    ctx.stroke();

    // Sunlit top oak timber rim
    ctx.fillStyle = isHov ? BP.rimHov : BP.rim;
    ctx.strokeStyle = isHov ? '#fde047' : BP.rimStroke;
    ctx.lineWidth = 1.6;
    roundedPath(ctx, -halfW, -halfH, halfW * 2, halfH * 2, 11);
    ctx.fill();
    ctx.stroke();

    // Inner bevel highlight along oak planks
    ctx.strokeStyle = 'rgba(254, 243, 199, 0.35)';
    ctx.lineWidth = 1.1;
    roundedPath(ctx, -halfW + 2.5, -halfH + 2.5, (halfW - 2.5) * 2, (halfH - 2.5) * 2, 9);
    ctx.stroke();

    // Rich fertile dark-chocolate tilled soil bed inside timber frame
    const soilPadX = 8;
    const soilPadY = 6;
    const sW = (halfW - soilPadX) * 2;
    const sH = (halfH - soilPadY) * 2;
    ctx.fillStyle = mode === 'planted' ? '#432814' : '#52321b';
    ctx.strokeStyle = '#2d190b';
    ctx.lineWidth = 1.2;
    roundedPath(ctx, -halfW + soilPadX, -halfH + soilPadY, sW, sH, 7);
    ctx.fill();
    ctx.stroke();

    // Cozy horizontal tilled soil furrows
    ctx.strokeStyle = 'rgba(32, 17, 7, 0.46)';
    ctx.lineWidth = 2.2;
    for (let r = -1; r <= 1; r++) {
      const fy = r * 11;
      ctx.beginPath();
      ctx.moveTo(-halfW + soilPadX + 9, fy);
      ctx.lineTo(halfW - soilPadX - 9, fy);
      ctx.stroke();
    }

    // 4 sturdy corner oak posts with brass nail caps
    const postOffsets = [
      [-halfW + 4, -halfH + 4],
      [halfW - 4, -halfH + 4],
      [-halfW + 4, halfH - 4],
      [halfW - 4, halfH - 4],
    ];
    postOffsets.forEach(([cxp, cyp]) => {
      ctx.fillStyle = BP.post;
      ctx.strokeStyle = BP.postStroke;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(cxp, cyp, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Subtle engraved brass plot number tag on the front timber beam (`P-01` / `T-01`)
    if (code) {
      ctx.fillStyle = '#2c180b';
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
      ctx.lineWidth = 1.0;
      roundedPath(ctx, -18, halfH - 3, 36, 11, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde68a';
      ctx.font = getCachedUiFont(800, 8.5);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(code, 0, halfH + 2.8);
    }

    // Compact corner star / ready jewel badge for planted beds (visible cleanly even when far without clutter!)
    if (starBadge || readyDot) {
      const tagTxt = starBadge || '✨';
      const tagW = starBadge ? 28 : 16;
      const tx0 = halfW - tagW - 3;
      const ty0 = -halfH - 5;
      ctx.fillStyle = readyDot ? '#064e3b' : '#2a1a08';
      ctx.strokeStyle = readyDot ? '#34d399' : '#facc15';
      ctx.lineWidth = 1.1;
      roundedPath(ctx, tx0, ty0, tagW, 13, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = readyDot ? '#a7f3d0' : '#fef08a';
      ctx.font = getCachedUiFont(800, 8.5);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tagTxt, tx0 + tagW / 2, ty0 + 6.8);
    }

    if (mode === 'empty_workshop') {
      if (isHov || isNear) {
        // Cozy wooden stake sign `+ 种作品/盖小屋` shown when close or hovered
        ctx.fillStyle = '#5c3618';
        ctx.fillRect(-1.8, -10, 3.6, 13);
        ctx.fillStyle = isHov ? '#fef08a' : '#f5ebd6';
        ctx.strokeStyle = isHov ? '#d97706' : '#78350f';
        ctx.lineWidth = 1.3;
        roundedPath(ctx, -40, -24, 80, 16, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#5b2b0c';
        ctx.font = getCachedUiFont(800, 9.5);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('+ 种作品/盖小屋', 0, -15.5);
      } else {
        // Minimal tidy `+` wooden peg when far (zero text clutter across empty beds!)
        ctx.fillStyle = '#5c3618';
        ctx.fillRect(-1.5, -8, 3.0, 10);
        ctx.fillStyle = '#f5ebd6';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.1;
        roundedPath(ctx, -9, -18, 18, 12, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#78350f';
        ctx.font = getCachedUiFont(800, 9.5);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('+', 0, -11.5);
      }
    } else if (mode === 'seedling') {
      // 4 vibrant swaying emerald-green young seedlings (`🌱`) on open neighbor beds
      const sway = Math.sin(t * 2.8 + px * 0.03) * 2.0;
      const spots = [[-26, -6], [0, -7], [26, -6], [-13, 8], [13, 8]];
      spots.forEach(([sx, sy], si) => {
        const sw = sway * (si % 2 === 0 ? 1 : -0.8);
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(sx, sy + 5);
        ctx.quadraticCurveTo(sx + sw * 0.5, sy - 2, sx + sw, sy - 7);
        ctx.stroke();

        ctx.fillStyle = si % 2 === 0 ? '#4ade80' : '#86efac';
        ctx.strokeStyle = '#166534';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.ellipse(sx + sw - 4.2, sy - 7.5, 5.2, 2.8, -0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(sx + sw + 4.2, sy - 7.5, 5.2, 2.8, 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      if (isHov) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, 44, 18, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  // Iconic Genshin-Style Floating Blue-Gold Teleport Waypoint Spire (`💠 传送锚点`)
  let cachedWaypointCoreGrad = null;
  let cachedWaypointCoreGradCtx = null;
  function drawGenshinWaypointSpire(px, py, t, opts = {}) {
    const scale = opts.scale || 1.0;
    const hoverFloat = Math.sin(t * 2.7) * 4.5;
    const pulse = 0.90 + Math.sin(t * 3.4) * 0.10;

    ctx.save();
    ctx.translate(Math.round(px), Math.round(py));
    ctx.scale(scale, scale);

    // 1. Radiant cyan-gold constellation rune circle on ground
    ctx.fillStyle = `rgba(56, 189, 248, ${(0.22 * pulse).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 4, 42 * pulse, 19 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(0, 4, 34, 15.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.3;
    ctx.setLineDash([5, 4]);
    ctx.lineDashOffset = -t * 18;
    ctx.beginPath();
    ctx.ellipse(0, 4, 26, 11.8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 2. White-marble & brushed-gold pedestal base
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(0, 3, 21, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-14, 2);
    ctx.lineTo(-9, -11);
    ctx.lineTo(9, -11);
    ctx.lineTo(14, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3. Levitating spire assembly (`hoverFloat`)
    ctx.save();
    ctx.translate(0, -34 + hoverFloat);

    // Orbiting cyan-gold diamond ring behind spire
    ctx.save();
    ctx.rotate(Math.sin(t * 1.6) * 0.14);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.88)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 2, 22, 8.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Twin outer white-and-gold floating wing prongs (classic Genshin Waypoint silhouette!)
    [-1, 1].forEach(dir => {
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(dir * 11, -18);
      ctx.lineTo(dir * 19, -4);
      ctx.lineTo(dir * 13, 14);
      ctx.lineTo(dir * 9, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    // Glowing azure-cyan diamond crystal core (`💠`)
    ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
    ctx.beginPath();
    ctx.arc(0, -2, 16 * pulse, 0, Math.PI * 2);
    ctx.fill();

    let coreGrad = cachedWaypointCoreGradCtx === ctx ? cachedWaypointCoreGrad : null;
    if (!coreGrad) {
      coreGrad = ctx.createLinearGradient(0, -24, 0, 18);
      coreGrad.addColorStop(0, '#e0f2fe');
      coreGrad.addColorStop(0.45, '#38bdf8');
      coreGrad.addColorStop(1, '#0284c7');
      cachedWaypointCoreGrad = coreGrad;
      cachedWaypointCoreGradCtx = ctx;
    }
    ctx.fillStyle = coreGrad;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.lineTo(10, -3);
    ctx.lineTo(0, 18);
    ctx.lineTo(-10, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner specular facet line
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(0, 14);
    ctx.moveTo(-8, -3);
    ctx.lineTo(8, -3);
    ctx.stroke();

    // Top golden crown finial diamond
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, -35);
    ctx.lineTo(4.5, -29.5);
    ctx.lineTo(0, -24);
    ctx.lineTo(-4.5, -29.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    // 4. Rising cyan-gold starlight motes around the spire
    const wpMoteCnt = getQualityParticleScale() <= 0.55 ? 2 : 4;
    for (let i = 0; i < wpMoteCnt; i++) {
      const mp = (t * 0.72 + i * 0.25) % 1;
      const ang = t * 1.9 + i * 1.57;
      const mx = Math.cos(ang) * (16 + mp * 8);
      const my = -8 - mp * 52;
      ctx.globalAlpha = Math.sin(mp * Math.PI) * 0.92;
      ctx.fillStyle = i % 2 === 0 ? '#7dd3fc' : '#fde047';
      ctx.beginPath();
      ctx.arc(mx, my, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // Cozy Stone-and-Brass Alchemy Pet Forge at Top-Left Plaza (`0.340, 0.270`) on `workshop`
  function drawWorkshopAlchemyForgeWorld(px, py, t) {
    const glow = 0.82 + Math.sin(t * 5.2) * 0.18;
    ctx.save();
    ctx.translate(Math.round(px), Math.round(py));

    ctx.fillStyle = `rgba(249, 115, 22, ${(0.22 * glow).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 5, 42, 19, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stone hearth base
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(0, 4, 32, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Warm brick furnace body
    ctx.fillStyle = '#7c2d12';
    ctx.strokeStyle = '#431407';
    ctx.lineWidth = 1.8;
    roundedPath(ctx, -20, -30, 40, 32, 8);
    ctx.fill();
    ctx.stroke();

    // Brass chimney & glowing amber firebox arch
    ctx.fillStyle = '#b45309';
    roundedPath(ctx, -8, -42, 16, 14, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(0, -10, 10 * glow, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, -10, 6 * glow, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  // Cozy Department Storefront Steward at Front-Porch Plaza (`0.500, 0.305`) on `neighbor` farms
  const STEWARD_SPRITE_CYCLE = ['char_shiba', 'char_cat', 'char_otter', 'char_stylist', 'char_capybara', 'char_redpanda'];
  function drawNeighborStorefrontStewardWorld(px, py, dept, facing, t) {
    const pulse = 0.94 + Math.sin(t * 3.0) * 0.06;
    const bob = Math.abs(Math.sin(t * 3.4)) * 2.2;
    const accent = dept?.accent || '#fbbf24';

    ctx.save();
    ctx.translate(Math.round(px), Math.round(py));
    ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 48 * pulse, 22 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(30, 41, 59, 0.88)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 3, 39, 17.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    const spKey = STEWARD_SPRITE_CYCLE[(dept?.idx || 1) % STEWARD_SPRITE_CYCLE.length];
    drawSprite(spKey, px, py, 68, {
      bob,
      flip: facing,
      shadow: 'rgba(15, 23, 42, 0.34)',
    });

    [-28, 28].forEach((dx, idx) => {
      const lanX = px + dx;
      const lanY = py - 44 - bob + Math.sin(t * 3.1 + idx * 1.6) * 1.8;
      ctx.save();
      ctx.translate(lanX, lanY);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.32)';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5;
      roundedPath(ctx, -4.5, -6, 9, 12, 3.5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
  }

  // East & West Stone Road Walking Portals (`(0.06, 0.56)` & `(0.94, 0.56)`) Connecting All 11 Farms!
  function drawFarmStoneRoadPortal(px, py, side, isHovered, t) {
    const dir = side === 'west' ? -1 : 1;
    const pulse = 0.72 + Math.sin(t * 3.6) * 0.24;

    ctx.save();
    ctx.translate(Math.round(px), Math.round(py));

    // Warm sunlit cobblestone pavers extending to map edge
    const stones = [-44, -22, 0, 22, 44];
    stones.forEach((sx, i) => {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(231, 220, 200, 0.90)' : 'rgba(214, 199, 174, 0.90)';
      ctx.strokeStyle = 'rgba(120, 96, 68, 0.75)';
      ctx.lineWidth = 1.3;
      roundedPath(ctx, sx - 10, -18 + (i % 2) * 3, 20, 32, 7);
      ctx.fill();
      ctx.stroke();
    });

    // Glowing golden-emerald stepping ring + animated chevrons
    ctx.fillStyle = isHovered ? 'rgba(250, 204, 21, 0.30)' : 'rgba(56, 189, 248, 0.18)';
    ctx.strokeStyle = isHovered ? '#fde047' : `rgba(251, 191, 36, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Animated directional arrows (`◀` or `▶`) on stone path
    for (let a = 0; a < 2; a++) {
      const shift = ((t * 18 + a * 9) % 18) * dir;
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-4 * dir + shift, -6);
      ctx.lineTo(4 * dir + shift, 0);
      ctx.lineTo(-4 * dir + shift, 6);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawWanderingMerchantWorld(px, py, facing, t) {
    const pulse = 0.94 + Math.sin(t * 3.1) * 0.06;
    const bob = Math.abs(Math.sin(t * 3.4)) * 2.4;

    // 1. Cozy Warm Golden Storefront Rug & Double Halo underneath Boss Lao Mo (`1.6x` Enlarged!)
    ctx.save();
    ctx.translate(px, py);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.26)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 52 * pulse, 24 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ornate crimson-and-gold storefront carpet
    ctx.fillStyle = 'rgba(153, 27, 27, 0.86)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 3, 42, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.ellipse(0, 3, 35, 15, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 2. Render Enlarged 1.6x Storefront Boss Sprite (`prop_merchant` / `char_capybara` -> 84px height!)
    const hasPropMerchant = Boolean(
      sprites.prop_merchant &&
      sprites.prop_merchant.complete &&
      sprites.prop_merchant.naturalWidth > 0
    );
    const hasCapybara = Boolean(
      sprites.char_capybara &&
      sprites.char_capybara.complete &&
      sprites.char_capybara.naturalWidth > 0
    );
    const spriteKey = hasPropMerchant ? 'prop_merchant' : (hasCapybara ? 'char_capybara' : 'prop_alchemist');

    drawSprite(spriteKey, px, py, 84, {
      bob,
      flip: facing,
      shadow: 'rgba(120, 53, 15, 0.38)',
    });

    // 3. Twin Swaying Golden Storefront Lanterns flanking Boss Lao Mo
    [-30, 30].forEach((dx, idx) => {
      const lanX = px + dx;
      const lanY = py - 50 - bob + Math.sin(t * 3.2 + idx * 1.5) * 2.0;
      ctx.save();
      ctx.translate(lanX, lanY);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.34)';
      ctx.beginPath();
      ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.5;
      roundedPath(ctx, -5, -6.5, 10, 13, 4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
  }

  // Prominent, warm golden pulsing foot ring beneath LOCAL PLAYER so they ALWAYS spot themselves instantly!
  function drawLocalPlayerGoldenFootRing(px, py, t, isSeated = false) {
    const pulse = 0.92 + Math.sin(t * 4.0) * 0.08;
    const glowAlpha = 0.24 + Math.sin(t * 4.0) * 0.07;
    const rx = (isSeated ? 26 : 28) * pulse;
    const ry = (isSeated ? 11.5 : 12.5) * pulse;

    ctx.save();
    ctx.translate(px, py + (isSeated ? 5 : 2));

    // Warm golden ambient ground disc
    ctx.fillStyle = `rgba(250, 204, 21, ${glowAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx + 4, ry + 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp outer sunlit gold locator ring
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Inner bright rotating cream-gold dashed ring
    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([6, 4]);
    ctx.lineDashOffset = -t * 18;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.78, ry * 0.76, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Tiny sunlit diamond beacon at front of ring
    const dY = ry + 3.5;
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, dY - 3.6);
    ctx.lineTo(3.8, dY);
    ctx.lineTo(0, dY + 3.6);
    ctx.lineTo(-3.8, dY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  // v30.0 Subtle Floating Musical Notes (`♪ ♫`) for Upper-Right Jukebox & Vinyl Lounge in `studio`
  function drawStudioJukeboxLoungeVfx(px, py, t) {
    const pScale = getQualityParticleScale();
    const noteCount = pScale <= 0.55 ? 3 : 5;
    const pulse = 0.90 + Math.sin(t * 3.1) * 0.10;

    ctx.save();
    ctx.translate(px, py);

    // Subtle warm neon listening halo on floor
    ctx.fillStyle = `rgba(251, 191, 36, ${(0.11 * pulse).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 12, 34 * pulse, 15 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.58)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 5]);
    ctx.lineDashOffset = -t * 14;
    ctx.beginPath();
    ctx.ellipse(0, 12, 30, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Gentle rising musical notes (`♪`, `♫`)
    const notes = ['♪', '♫', '♪', '♫', '♪'];
    const colors = ['#fde047', '#67e8f9', '#f9a8d4', '#a7f3d0', '#fde68a'];
    ctx.font = '800 13px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < noteCount; i++) {
      const phase = (t * 0.42 + i / noteCount) % 1;
      const alpha = Math.sin(phase * Math.PI) * 0.88;
      if (alpha <= 0.04) continue;
      const nx = (i - (noteCount - 1) * 0.5) * 14 + Math.sin(t * 2.4 + i * 1.7) * 6.5;
      const ny = -12 - phase * 44;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = 'rgba(11, 17, 32, 0.82)';
      ctx.lineWidth = 3.0;
      ctx.strokeText(notes[i], nx, ny);
      ctx.fillStyle = colors[i];
      ctx.fillText(notes[i], nx, ny);
    }
    ctx.restore();
  }

  // v31.0 Illustrated Arched Brick-and-Wood Italian-Nanyang Pizza Kitchen Doorway in `studio` (`0.79, 0.21`)
  function drawStudioPizzaDoorWorld(px, py, t) {
    const flicker = 0.88 + Math.sin(t * 5.2) * 0.07 + Math.sin(t * 8.9) * 0.05;
    ctx.save();
    ctx.translate(px, py);

    // 1. Warm golden hearth light spilling out onto the studio floor
    const floorGrad = ctx.createLinearGradient(0, 6, 0, 74);
    floorGrad.addColorStop(0, `rgba(251, 146, 60, ${(0.34 * flicker).toFixed(3)})`);
    floorGrad.addColorStop(0.55, `rgba(253, 224, 71, ${(0.14 * flicker).toFixed(3)})`);
    floorGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = floorGrad;
    ctx.beginPath();
    ctx.moveTo(-26, 8);
    ctx.lineTo(26, 8);
    ctx.lineTo(48, 74);
    ctx.lineTo(-48, 74);
    ctx.closePath();
    ctx.fill();

    // 2. Ground threshold stone step
    ctx.fillStyle = '#D6C7B2';
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2.2;
    roundedPath(ctx, -38, 2, 76, 12, 5);
    ctx.fill();
    ctx.stroke();

    // 3. Outer terracotta-brick archway structure
    ctx.fillStyle = '#C2410C';
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-36, 4);
    ctx.lineTo(-36, -34);
    ctx.arc(0, -34, 36, Math.PI, 0, false);
    ctx.lineTo(36, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle brick courses on pillars
    ctx.strokeStyle = 'rgba(30, 27, 24, 0.34)';
    ctx.lineWidth = 1.2;
    for (let y = -4; y >= -32; y -= 9) {
      ctx.beginPath();
      ctx.moveTo(-35, y);
      ctx.lineTo(-24, y);
      ctx.moveTo(24, y);
      ctx.lineTo(35, y);
      ctx.stroke();
    }

    // 4. Warm wood arch frame + glowing hearth interior opening
    const innerGrad = ctx.createRadialGradient(0, -14, 4, 0, -18, 34);
    innerGrad.addColorStop(0, `rgba(254, 240, 138, ${(0.98 * flicker).toFixed(3)})`);
    innerGrad.addColorStop(0.45, '#F97316');
    innerGrad.addColorStop(1, '#7C2D12');
    ctx.fillStyle = innerGrad;
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-23, 4);
    ctx.lineTo(-23, -30);
    ctx.arc(0, -30, 23, Math.PI, 0, false);
    ctx.lineTo(23, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Distant silhouette of glowing brick oven inside doorway
    ctx.fillStyle = 'rgba(124, 45, 18, 0.55)';
    ctx.beginPath();
    ctx.arc(0, -8, 12, Math.PI, 0, false);
    ctx.lineTo(12, 3);
    ctx.lineTo(-12, 3);
    ctx.closePath();
    ctx.fill();

    // 5. Classic Italian-Nanyang red-and-cream striped awning
    const stripes = 6;
    const awnW = 78;
    const sw = awnW / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#DC2626' : '#FFF8EA';
      ctx.strokeStyle = '#1E1B18';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-awnW / 2 + i * sw, -54);
      ctx.lineTo(-awnW / 2 + (i + 1) * sw, -54);
      ctx.lineTo(-awnW / 2 + (i + 1) * sw + 2, -40);
      ctx.arc(-awnW / 2 + (i + 0.5) * sw + 1, -40, sw * 0.52, 0, Math.PI, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 6. Warm parchment hanging signboard (`🍕 PIZZA`)
    ctx.fillStyle = '#FFF8EA';
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2.2;
    roundedPath(ctx, -28, -76, 56, 20, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1E1B18';
    ctx.font = '900 10.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🍕 披萨厨房', 0, -65.5);

    ctx.restore();

    // 7. Rising warm pizza aroma steam wisps
    drawBezierSteamWisps(px, py - 24, t, {
      count: 3, height: 28, spread: 9, width: 2.2, alpha: 0.48, color: '#FEF3C7',
    });
  }

  // v31.0 Real Ornate Celestial Archway Doorway in `studio` (`0.60, 0.88`) -> Dedicated `🌌 命运金果祈愿殿` (`gacha`)
  function drawStudioGachaDoorWorld(px, py, t) {
    const pulse = 0.92 + Math.sin(t * 3.1) * 0.08;
    const pScale = getQualityParticleScale();
    const moteCount = pScale <= 0.55 ? 5 : 9;

    ctx.save();
    ctx.translate(px, py);

    // 1. Floor celestial welcome halo & threshold steps
    ctx.fillStyle = `rgba(124, 58, 237, ${(0.22 * pulse).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 6, 46 * pulse, 17 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#EDE9FE';
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2.2;
    roundedPath(ctx, -38, 1, 76, 11, 5);
    ctx.fill();
    ctx.stroke();

    // 2. Deep luminous starlight portal doorway opening inside the archway
    const portalGrad = ctx.createRadialGradient(0, -24, 4, 0, -24, 34);
    portalGrad.addColorStop(0, `rgba(254, 240, 138, ${(0.92 * pulse).toFixed(3)})`);
    portalGrad.addColorStop(0.32, '#7C3AED');
    portalGrad.addColorStop(0.75, '#312E81');
    portalGrad.addColorStop(1, '#1E1B4B');
    ctx.fillStyle = portalGrad;
    ctx.beginPath();
    ctx.moveTo(-22, 3);
    ctx.lineTo(-22, -32);
    ctx.arc(0, -32, 22, Math.PI, 0, false);
    ctx.lineTo(22, 3);
    ctx.closePath();
    ctx.fill();

    // Inner swirling golden star ring inside portal
    ctx.save();
    ctx.strokeStyle = `rgba(253, 224, 71, ${(0.78 * pulse).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 4]);
    ctx.lineDashOffset = -t * 18;
    ctx.beginPath();
    ctx.arc(0, -24, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 3. Carved Golden-Stone Ornate Arch Frame & Pillars
    ctx.fillStyle = '#FDE68A';
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2.5;
    // Left Pillar
    roundedPath(ctx, -35, -36, 13, 40, 3);
    ctx.fill();
    ctx.stroke();
    // Right Pillar
    roundedPath(ctx, 22, -36, 13, 40, 3);
    ctx.fill();
    ctx.stroke();
    // Curved Stone Arch Ring
    ctx.beginPath();
    ctx.arc(0, -32, 34, Math.PI, 0, false);
    ctx.lineTo(22, -32);
    ctx.arc(0, -32, 22, 0, Math.PI, true);
    ctx.closePath();
    ctx.fillStyle = '#F59E0B';
    ctx.fill();
    ctx.stroke();

    // Pillar golden capitals & bases
    ctx.fillStyle = '#FFF8EA';
    roundedPath(ctx, -38, -40, 19, 7, 2.5);
    ctx.fill();
    ctx.stroke();
    roundedPath(ctx, 19, -40, 19, 7, 2.5);
    ctx.fill();
    ctx.stroke();
    roundedPath(ctx, -38, -2, 19, 7, 2.5);
    ctx.fill();
    ctx.stroke();
    roundedPath(ctx, 19, -2, 19, 7, 2.5);
    ctx.fill();
    ctx.stroke();

    // 4. Radiant 4-point star keystone emblem at top of arch
    ctx.save();
    ctx.translate(0, -64);
    ctx.fillStyle = '#FEF08A';
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 1.8;
    const sr = 10.5 * pulse;
    ctx.beginPath();
    ctx.moveTo(0, -sr);
    ctx.lineTo(3.2, -3.2);
    ctx.lineTo(sr, 0);
    ctx.lineTo(3.2, 3.2);
    ctx.lineTo(0, sr);
    ctx.lineTo(-3.2, 3.2);
    ctx.lineTo(-sr, 0);
    ctx.lineTo(-3.2, -3.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 5. Floating starlight & golden-fruit sparkles emerging from doorway
    for (let i = 0; i < moteCount; i++) {
      const p = (t * 0.48 + i / moteCount) % 1;
      const a = t * 1.3 + i * (Math.PI * 2 / moteCount);
      const mx = Math.cos(a) * (12 + p * 12);
      const my = -8 - p * 44;
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.92;
      ctx.fillStyle = i % 2 === 0 ? '#FEF08A' : '#E9D5FF';
      ctx.beginPath();
      ctx.arc(mx, my, 2.1 + (1 - p) * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // v31.0 Warm-Parchment + Black-Border Studio Wing Fashion Leaderboard Podium Signboard (`0.14, 0.22`)
  function drawStudioFashionBoardWorld(px, py, t) {
    const shimmer = 0.85 + Math.sin(t * 3.0) * 0.15;
    ctx.save();
    ctx.translate(px, py);

    // Shadow
    ctx.fillStyle = 'rgba(30, 27, 24, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 28, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Espresso wood legs
    ctx.fillStyle = '#57534E';
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2;
    roundedPath(ctx, -18, -8, 6, 16, 2);
    ctx.fill();
    ctx.stroke();
    roundedPath(ctx, 12, -8, 6, 16, 2);
    ctx.fill();
    ctx.stroke();

    // Warm parchment framed board with bold black border
    ctx.fillStyle = '#FFF8EA';
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2.6;
    roundedPath(ctx, -28, -50, 56, 44, 8);
    ctx.fill();
    ctx.stroke();

    // Inner amber header bar
    ctx.fillStyle = '#FDE68A';
    roundedPath(ctx, -24, -46, 48, 12, 4);
    ctx.fill();
    ctx.fillStyle = '#1E1B18';
    ctx.font = '900 8.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🏆 穿搭TOP3', 0, -40);

    // Mini 1-2-3 Podium bars inside board
    const bars = [
      { x: -18, y: -22, w: 10, h: 12, fill: '#CBD5E1', num: '2' },
      { x: -5, y: -29, w: 10, h: 19, fill: '#FBBF24', num: '1' },
      { x: 8, y: -19, w: 10, h: 9, fill: '#FDBA74', num: '3' },
    ];
    bars.forEach(b => {
      ctx.fillStyle = b.fill;
      ctx.strokeStyle = '#1E1B18';
      ctx.lineWidth = 1.4;
      roundedPath(ctx, b.x, b.y, b.w, b.h, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1E1B18';
      ctx.font = '900 7.5px -apple-system, sans-serif';
      ctx.fillText(b.num, b.x + b.w / 2, b.y + b.h / 2 + 0.5);
    });

    // Gold crown finial sparkle on top
    ctx.fillStyle = `rgba(250, 204, 21, ${shimmer.toFixed(2)})`;
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-8, -50);
    ctx.lineTo(-10, -59);
    ctx.lineTo(-4, -55);
    ctx.lineTo(0, -61);
    ctx.lineTo(4, -55);
    ctx.lineTo(10, -59);
    ctx.lineTo(8, -50);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  // v31.0 Brand-New `pizza_kitchen` Warm Brick-Oven Embers, Hearth Glow & Station Rings
  function drawPizzaKitchenAtmosphere(t) {
    const pulse = 0.90 + Math.sin(t * 3.6) * 0.10;
    const ox = 0.500 * MAP_W;
    const oy = 0.280 * MAP_H;

    // 1. Pulsing terracotta-gold hearth halo around Brick Pizza Oven (`0.50, 0.28`)
    ctx.save();
    const hearthGrad = ctx.createRadialGradient(ox, oy + 12, 12, ox, oy + 16, 130 * pulse);
    hearthGrad.addColorStop(0, `rgba(251, 146, 60, ${(0.34 * pulse).toFixed(3)})`);
    hearthGrad.addColorStop(0.5, `rgba(253, 224, 71, ${(0.16 * pulse).toFixed(3)})`);
    hearthGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = hearthGrad;
    ctx.beginPath();
    ctx.ellipse(ox, oy + 20, 125 * pulse, 58 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(251, 146, 60, ${(0.82 * pulse).toFixed(3)})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(ox, oy + 52, 84 * pulse, 30 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([7, 5]);
    ctx.lineDashOffset = -t * 18;
    ctx.beginPath();
    ctx.ellipse(ox, oy + 52, 66, 23, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 2. Rising warm glowing brick-oven ember motes & aroma puffs
    const emberCnt = getQualityParticleScale() <= 0.55 ? 8 : 16;
    for (let i = 0; i < emberCnt; i++) {
      const p = (t * (0.28 + (i % 4) * 0.06) + i / emberCnt) % 1;
      const ex = ox + Math.sin(t * 2.1 + i * 1.9) * (36 + p * 34) + ((i % 5) - 2) * 14;
      const ey = oy + 36 - p * 128;
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.88;
      ctx.fillStyle = i % 3 === 0 ? '#FEF08A' : (i % 3 === 1 ? '#FB923C' : '#F97316');
      ctx.beginPath();
      ctx.arc(ex, ey, 2.0 + (1 - p) * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 3. Dough Station (`0.18, 0.48`) & Topping Bar (`0.82, 0.48`) subtle warm station rings
    [
      { x: 0.180, y: 0.480, col: '#FBBF24' },
      { x: 0.820, y: 0.480, col: '#FB7185' },
      { x: 0.500, y: 0.900, col: '#F59E0B' },
    ].forEach((stSpot, idx) => {
      ctx.save();
      ctx.translate(stSpot.x * MAP_W, stSpot.y * MAP_H + 14);
      ctx.strokeStyle = stSpot.col;
      ctx.globalAlpha = 0.58 + Math.sin(t * 2.8 + idx) * 0.18;
      ctx.lineWidth = 2.0;
      ctx.setLineDash([6, 5]);
      ctx.lineDashOffset = -t * 14;
      ctx.beginPath();
      ctx.ellipse(0, 0, 38, 16, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    });
  }

  // v31.0 Workshop Egg Hatchery Nest (`0.85, 0.24`) — Iridescent Pulsing Fusion Egg
  function drawWorkshopEggHatcheryWorld(px, py, t) {
    const pulse = 0.92 + Math.sin(t * 3.4) * 0.08;
    const bob = Math.sin(t * 2.8) * 2.4;
    ctx.save();
    ctx.translate(px, py);

    // Warm golden-rainbow ground halo
    const aura = ctx.createRadialGradient(0, -8, 6, 0, -8, 42 * pulse);
    aura.addColorStop(0, `rgba(253, 224, 71, ${(0.34 * pulse).toFixed(3)})`);
    aura.addColorStop(0.55, `rgba(192, 132, 252, ${(0.20 * pulse).toFixed(3)})`);
    aura.addColorStop(1, 'rgba(192, 132, 252, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.ellipse(0, 4, 42 * pulse, 18 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    // Woven straw & twig nest bowl
    ctx.fillStyle = '#B45309';
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 2, 28, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.ellipse(0, -1, 22, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Iridescent rainbow-gold pulsing mystery egg
    const eggGrad = ctx.createLinearGradient(-12, -34 + bob, 12, 2 + bob);
    eggGrad.addColorStop(0, '#FEF08A');
    eggGrad.addColorStop(0.45, '#F9A8D4');
    eggGrad.addColorStop(0.8, '#93C5FD');
    eggGrad.addColorStop(1, '#FDE68A');
    ctx.fillStyle = eggGrad;
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, -16 + bob, 14, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing fusion rune band on egg
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-10, -16 + bob);
    ctx.lineTo(-4, -20 + bob);
    ctx.lineTo(2, -13 + bob);
    ctx.lineTo(10, -18 + bob);
    ctx.stroke();

    // Orbiting sparkles
    for (let i = 0; i < 4; i++) {
      const a = t * 2.1 + (i * Math.PI) / 2;
      const sx = Math.cos(a) * 26;
      const sy = -18 + Math.sin(a) * 11;
      ctx.fillStyle = i % 2 === 0 ? '#FEF08A' : '#C084FC';
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // v31.0 Neighbor Central Plaza Easy Pet Clash Duel Ring (`0.50, 0.46`)
  function drawNeighborPetDuelRingWorld(px, py, t, accentHex = '#F59E0B') {
    const pulse = 0.92 + Math.sin(t * 3.8) * 0.08;
    ctx.save();
    ctx.translate(px, py);

    // Outer challenge battle ring
    ctx.fillStyle = 'rgba(254, 243, 199, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 44 * pulse, 20 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(0, 4, 40 * pulse, 18 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2.0;
    ctx.setLineDash([7, 5]);
    ctx.lineDashOffset = -t * 22;
    ctx.beginPath();
    ctx.ellipse(0, 4, 34, 15, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Warm parchment mini battle-challenge standee flag in ring center
    ctx.fillStyle = '#FFF8EA';
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2.2;
    roundedPath(ctx, -20, -34, 40, 26, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#DC2626';
    ctx.font = '900 13px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⚔️', 0, -24);
    ctx.fillStyle = '#1E1B18';
    ctx.font = '900 8.5px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('踢馆对战', 0, -13);

    // Pole
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(0, 4);
    ctx.stroke();
    ctx.restore();
  }

  // v33.0 Wise Kindly Hooded Elder BP Counselor (`sprites/npcs/npc_bp_hooded_elder.png` + Warm Rosy Face & Snowy Beard Fallback — ZERO dark silhouette face!)
  function drawCloakedLighthouseElder(px, py, t, bpOnline) {
    const sway = Math.sin(t * 2.1) * 1.4;
    const bob = Math.abs(Math.sin(t * 2.4)) * 1.6;
    const lanternFlicker = 0.88 + Math.sin(t * 6.4) * 0.12;
    ctx.save();
    ctx.translate(px, py);

    // Warm emerald/amber lantern floor aura pool
    const lanternColor = bpOnline ? '52, 211, 153' : '251, 191, 36';
    const aura = ctx.createRadialGradient(-8, -22, 4, -6, -14, 62 * lanternFlicker);
    aura.addColorStop(0, `rgba(254, 240, 138, ${(0.54 * lanternFlicker).toFixed(3)})`);
    aura.addColorStop(0.45, `rgba(${lanternColor}, ${(0.28 * lanternFlicker).toFixed(3)})`);
    aura.addColorStop(1, `rgba(${lanternColor}, 0)`);
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(-6, -18, 62 * lanternFlicker, 0, Math.PI * 2);
    ctx.fill();

    // Ground shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.30)';
    ctx.beginPath();
    ctx.ellipse(0, 3, 20, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Primary: Illustrated Wise Hooded Elder BP Sprite (`sprites/npcs/npc_bp_hooded_elder.png?v=33.0`)
    if (bpHoodedElderImgReady && bpHoodedElderImg && (bpHoodedElderImg.naturalWidth || bpHoodedElderImg.width) > 0) {
      const iw = bpHoodedElderImg.naturalWidth || bpHoodedElderImg.width || 128;
      const ih = bpHoodedElderImg.naturalHeight || bpHoodedElderImg.height || 128;
      const drawH = 76;
      const drawW = drawH * (iw / Math.max(1, ih));
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(bpHoodedElderImg, -drawW / 2, -drawH + 6 - bob, drawW, drawH);
      ctx.restore();
      return;
    }

    // Fallback while sprite loads: Warm Kindly Sage Elder with Leaf-Embroidered Hood, Rosy Face, Gold Glasses & Snowy White Beard!
    ctx.translate(0, -bob);

    // Leaf-topped wooden sage staff on right hand
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(15, 2);
    ctx.lineTo(18, -48);
    ctx.stroke();
    ctx.fillStyle = '#34D399';
    ctx.beginPath();
    ctx.arc(18, -51, 4.5 * lanternFlicker, 0, Math.PI * 2);
    ctx.fill();

    // Flowing forest-sage & warm-ivory leaf-trimmed robe
    ctx.fillStyle = '#1E4D3B';
    ctx.strokeStyle = '#143327';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-16, 2);
    ctx.quadraticCurveTo(-15, -24, -11, -38);
    ctx.lineTo(11, -38);
    ctx.quadraticCurveTo(15, -24, 16, 2);
    ctx.quadraticCurveTo(0, 6, -16, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Warm ivory & gold leaf embroidery hem and mantle
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-14, -2);
    ctx.quadraticCurveTo(0, 2, 14, -2);
    ctx.stroke();

    ctx.fillStyle = '#FEF3C7';
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-13, -27);
    ctx.quadraticCurveTo(0, -21, 13, -27);
    ctx.lineTo(10, -39);
    ctx.lineTo(-10, -39);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cozy forest-green sage hood framing face warmly
    ctx.fillStyle = '#1E4D3B';
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -45, 12.2, Math.PI * 0.88, Math.PI * 2.12, false);
    ctx.lineTo(11, -36);
    ctx.quadraticCurveTo(0, -33, -11, -36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Warm rosy peach face (NEVER black/dark silhouette!)
    ctx.fillStyle = '#FBD3B6';
    ctx.beginPath();
    ctx.ellipse(0, -43.5, 7.6, 7.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rosy cheeks
    ctx.fillStyle = 'rgba(251, 113, 133, 0.45)';
    ctx.beginPath();
    ctx.arc(-4.6, -42.2, 1.8, 0, Math.PI * 2);
    ctx.arc(4.6, -42.2, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Friendly smiling eyes + round gold-rimmed spectacles
    ctx.fillStyle = '#451A03';
    ctx.beginPath();
    ctx.arc(-2.8, -44.2, 1.15, 0, Math.PI * 2);
    ctx.arc(2.8, -44.2, 1.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(-2.8, -44.2, 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(2.8, -44.2, 2.5, 0, Math.PI * 2);
    ctx.stroke();

    // Fluffy snowy-white sage beard & mustache
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-6.8, -40.5);
    ctx.quadraticCurveTo(-7.5, -31.5, 0, -29.5);
    ctx.quadraticCurveTo(7.5, -31.5, 6.8, -40.5);
    ctx.quadraticCurveTo(0, -38.0, -6.8, -40.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Warm brass healing lantern held on left hand
    const lx = -17 + sway * 0.6;
    const ly = -24 + Math.abs(sway) * 0.3;
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-10, -31);
    ctx.lineTo(lx, ly - 8);
    ctx.stroke();

    ctx.fillStyle = bpOnline ? '#6EE7B7' : '#FEF08A';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.8;
    roundedPath(ctx, lx - 4.5, ly - 7, 9, 12, 3);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  // v31.0 Stormy Misty Lighthouse Dynamic Atmosphere (Dense Cool Rain-Fog Left -> Warm Golden Beacon Clearing Right!)
  let lighthouseFogClearVisual = 0;
  function drawStormyLighthouseAtmosphere(dt, t) {
    const bridgeProgress = Math.max(0, Math.min(1, (player.x - 0.32) / 0.32));
    const lerpK = Math.min(1, Math.max(0.05, dt * 2.6));
    lighthouseFogClearVisual += (bridgeProgress - lighthouseFogClearVisual) * lerpK;
    const clear = lighthouseFogClearVisual;
    const fogStrength = 1 - clear * 0.86;

    // 1. Warm Amber-Gold Lighthouse Sanctuary Beacon & Right Terrace Glow (brightens dramatically as fog parts!)
    const bx = 0.812 * MAP_W;
    const by = 0.102 * MAP_H;
    const sweepAngle = Math.PI * 0.72 + Math.sin(t * 0.78) * 0.28;
    const beamLen = 580 + clear * 280;
    const beamAlpha = 0.14 + clear * 0.30;

    ctx.save();
    const beamGrad = ctx.createRadialGradient(bx, by, 10, bx, by, beamLen);
    beamGrad.addColorStop(0, `rgba(254, 240, 138, ${(beamAlpha * 1.45).toFixed(3)})`);
    beamGrad.addColorStop(0.45, `rgba(251, 191, 36, ${(beamAlpha * 0.62).toFixed(3)})`);
    beamGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.arc(bx, by, beamLen, sweepAngle - 0.18, sweepAngle + 0.18);
    ctx.closePath();
    ctx.fill();

    // Warm sanctuary terrace glow around the right lighthouse & cottage
    const terraceGrad = ctx.createRadialGradient(0.83 * MAP_W, 0.43 * MAP_H, 16, 0.83 * MAP_W, 0.43 * MAP_H, 230 + clear * 90);
    terraceGrad.addColorStop(0, `rgba(253, 224, 71, ${(0.18 + clear * 0.24).toFixed(3)})`);
    terraceGrad.addColorStop(0.55, `rgba(251, 146, 60, ${(0.08 + clear * 0.12).toFixed(3)})`);
    terraceGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = terraceGrad;
    ctx.beginPath();
    ctx.arc(0.83 * MAP_W, 0.43 * MAP_H, 230 + clear * 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Cool Deep-Blue Stormy Fog & Rolling Mist Banks (Dense on left cliff & bridge, parting smoothly as player crosses!)
    ctx.save();
    const leftMistAlpha = 0.56 * fogStrength + 0.12;
    const mistGrad = ctx.createLinearGradient(0, 0, MAP_W * 0.88, 0);
    mistGrad.addColorStop(0, `rgba(15, 29, 54, ${Math.min(0.76, leftMistAlpha + 0.12).toFixed(3)})`);
    mistGrad.addColorStop(0.42, `rgba(30, 58, 95, ${Math.min(0.68, leftMistAlpha).toFixed(3)})`);
    mistGrad.addColorStop(0.68, `rgba(51, 79, 114, ${(0.52 * (1 - clear)).toFixed(3)})`);
    mistGrad.addColorStop(1, `rgba(30, 41, 59, ${(0.34 * (1 - clear)).toFixed(3)})`);
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, 0, MAP_W, MAP_H);

    // Drifting billowing fog puffs across the bridge & chasm
    const puffCnt = getQualityParticleScale() <= 0.55 ? 8 : 14;
    for (let i = 0; i < puffCnt; i++) {
      const bandX = ((i * 197 + t * (22 + (i % 4) * 7)) % (MAP_W * 0.92));
      const normX = bandX / MAP_W;
      const rightFade = normX > 0.56 ? Math.max(0, 1 - clear * 1.15) : Math.max(0.25, fogStrength);
      if (rightFade <= 0.03) continue;
      const bandY = (0.14 + ((i * 0.19) % 0.72)) * MAP_H + Math.sin(t * 0.7 + i) * 14;
      const rx = 140 + (i % 3) * 55;
      const ry = 54 + (i % 4) * 18;
      const puffGrad = ctx.createRadialGradient(bandX, bandY, 8, bandX, bandY, rx);
      puffGrad.addColorStop(0, `rgba(186, 214, 240, ${(0.24 * rightFade).toFixed(3)})`);
      puffGrad.addColorStop(0.6, `rgba(100, 138, 178, ${(0.12 * rightFade).toFixed(3)})`);
      puffGrad.addColorStop(1, 'rgba(100, 138, 178, 0)');
      ctx.fillStyle = puffGrad;
      ctx.beginPath();
      ctx.ellipse(bandX, bandY, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Dynamic Diagonal Storm Rain Streaks (concentrated heavily over left shore & bridge, easing near sanctuary)
    const rainCount = getQualityParticleScale() <= 0.55 ? 42 : 85;
    ctx.lineCap = 'round';
    for (let i = 0; i < rainCount; i++) {
      const seed = (i + 1) * 97.31;
      const spd = 420 + (i % 5) * 65;
      const rx = (((seed * 23.7 - t * 155) % MAP_W) + MAP_W) % MAP_W;
      const ry = (((seed * 11.3 + t * spd) % MAP_H) + MAP_H) % MAP_H;
      const normRx = rx / MAP_W;
      const localRainAlpha = normRx > 0.64
        ? (0.12 + 0.24 * (1 - clear))
        : (0.28 + 0.22 * fogStrength);
      ctx.strokeStyle = `rgba(186, 230, 253, ${localRainAlpha.toFixed(3)})`;
      ctx.lineWidth = (i % 3 === 0) ? 1.5 : 1.05;
      const len = 14 + (i % 4) * 4;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - len * 0.32, ry + len);
      ctx.stroke();
    }
    ctx.restore();
  }

  // v31.0 Sacred World Tree Coin-Toss Wishing Pool Animation & Live Peer Ripple Broadcasts
  const worldTreeCoinTosses = [];
  function triggerWorldTreeCoinToss(opts = {}) {
    const isRemote = Boolean(opts && opts.isRemote);
    const nickname = safeUnwrapLabel(opts && (opts.nickname || opts.peerName || opts.name), '');
    const poolX = 0.500 + (Math.random() - 0.5) * 0.048;
    const poolY = 0.578 + (Math.random() - 0.5) * 0.028;
    let startX = Number.isFinite(Number(opts.fromX)) ? Number(opts.fromX) : (isRemote ? (0.34 + Math.random() * 0.32) : player.x);
    let startY = Number.isFinite(Number(opts.fromY)) ? Number(opts.fromY) : (isRemote ? (0.72 + Math.random() * 0.08) : Math.max(0.18, player.y - 0.03));
    if (Math.hypot(startX - poolX, startY - poolY) < 0.05) {
      startY = Math.min(0.84, poolY + 0.14);
    }
    while (worldTreeCoinTosses.length >= 16) worldTreeCoinTosses.shift();
    worldTreeCoinTosses.push({
      startX,
      startY,
      targetX: poolX,
      targetY: poolY,
      elapsed: 0,
      flightDur: 0.72,
      totalDur: 2.45,
      splashed: false,
      isRemote,
      nickname,
    });
    if (!isRemote) {
      playSceneSfx('coin');
    }
    return true;
  }

  function drawWorldTreeCoinTosses(dt, t) {
    for (let i = worldTreeCoinTosses.length - 1; i >= 0; i--) {
      const ct = worldTreeCoinTosses[i];
      ct.elapsed += dt;
      if (ct.elapsed >= ct.totalDur) {
        worldTreeCoinTosses.splice(i, 1);
        continue;
      }
      if (ct.elapsed < ct.flightDur) {
        const u = ct.elapsed / ct.flightDur;
        const cx = (ct.startX + (ct.targetX - ct.startX) * u) * MAP_W;
        const arcLift = Math.sin(u * Math.PI) * 118;
        const cy = (ct.startY + (ct.targetY - ct.startY) * u) * MAP_H - arcLift;
        const spinScaleX = Math.max(0.20, Math.abs(Math.cos(ct.elapsed * 22)));

        // Shimmering gold arc trail
        ctx.save();
        for (let k = 1; k <= 4; k++) {
          const tu = Math.max(0, u - k * 0.045);
          const tx = (ct.startX + (ct.targetX - ct.startX) * tu) * MAP_W;
          const ty = (ct.startY + (ct.targetY - ct.startY) * tu) * MAP_H - Math.sin(tu * Math.PI) * 118;
          ctx.globalAlpha = (1 - k * 0.22) * 0.65;
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.arc(tx, ty, 3.2 - k * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        // Spinning golden wishing coin
        ctx.globalAlpha = 1;
        ctx.translate(cx, cy);
        ctx.scale(spinScaleX, 1);
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#92400E';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(0, 0, 8.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FEF9C3';
        ctx.beginPath();
        ctx.arc(-1.8, -1.8, 3.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        if (!ct.splashed) {
          ct.splashed = true;
          const tx = ct.targetX * MAP_W;
          const ty = ct.targetY * MAP_H;
          const sparkCols = ['#FEF08A', '#67E8F9', '#FACC15', '#FFFFFF', '#A5F3FC'];
          for (let s = 0; s < 14; s++) {
            const ang = (s / 14) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
            const spd = 22 + Math.random() * 44;
            pushMicroParticle({
              kind: s % 2 === 0 ? 'star' : 'dust_puff',
              x: tx + (Math.random() - 0.5) * 10,
              y: ty - 4,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd * 0.5 - 32 - Math.random() * 24,
              size: 3.4 + Math.random() * 2.6,
              rot: ang,
              vRot: (Math.random() - 0.5) * 4.5,
              color: sparkCols[s % sparkCols.length],
              life: 0.85 + Math.random() * 0.4,
              maxLife: 1.25,
            });
          }
          const toastLabel = ct.isRemote && ct.nickname
            ? `🪙 ${ct.nickname} 向许愿池投币许愿啦！`
            : '🪙 投币许愿成功！';
          spawnFloatText(ct.targetX, Math.max(0.18, ct.targetY - 0.12), toastLabel, '#FEF08A');
        }
        // Multi-ring turquoise-gold water splash ripples expanding smoothly!
        const splashElapsed = ct.elapsed - ct.flightDur;
        const splashDur = ct.totalDur - ct.flightDur;
        const tx = ct.targetX * MAP_W;
        const ty = ct.targetY * MAP_H;
        ctx.save();
        for (let rIdx = 0; rIdx < 3; rIdx++) {
          const localT = splashElapsed - rIdx * 0.22;
          if (localT <= 0) continue;
          const p = Math.min(1, localT / (splashDur * 0.78));
          if (p >= 1) continue;
          const rx = 12 + p * 84;
          const ry = 5.5 + p * 36;
          ctx.globalAlpha = (1 - p) * 0.90;
          ctx.strokeStyle = rIdx === 1 ? '#FDE047' : '#67E8F9';
          ctx.lineWidth = 2.6 - p * 1.4;
          ctx.beginPath();
          ctx.ellipse(tx, ty, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  // v32.6 GPD Top Skill Central Hall — Subtle Real-Archway Threshold Glow (ZERO tacky colored boxes!)
  function drawGalleryWingDoorWorld(px, py, wing, isFocused, t) {
    const pulse = 0.90 + Math.sin(t * 2.8 + (wing.doorX || 0) * 6) * 0.10;
    const accent = wing.accentHex || '#F59E0B';
    const tx = Number.isFinite(wing.thresholdX) ? wing.thresholdX * MAP_W : px;
    const ty = Number.isFinite(wing.thresholdY) ? wing.thresholdY * MAP_H : py + 28;

    ctx.save();
    ctx.translate(tx, ty);

    // Subtle warm-gold doorway floor threshold glow ONLY (real stone & wood arches are painted in map_gallery.webp!)
    const glowR = isFocused ? 58 * pulse : 42 * pulse;
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, glowR);
    glow.addColorStop(0, isFocused ? 'rgba(254, 240, 138, 0.46)' : 'rgba(253, 224, 71, 0.14)');
    glow.addColorStop(0.55, isFocused ? 'rgba(245, 158, 11, 0.22)' : 'rgba(245, 158, 11, 0.05)');
    glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(0, 0, glowR, glowR * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isFocused) {
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.72 * pulse;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(0, 0, 38 * pulse, 15 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  // v32.6 GPD Top Skill TOP-1 Marble Pedestal Shimmer (ZERO oversized cards over domes; compact pill queued separately!)
  function drawGalleryTop1PedestalCrown(px, py, sc, isFocused, t) {
    const pulse = 0.90 + Math.sin(t * 2.6 + px * 0.02) * 0.10;
    const accent = sc.accentHex || '#F59E0B';

    if (sc.drawCenterPlinth) {
      ctx.save();
      ctx.translate(px, py + 12);
      ctx.fillStyle = 'rgba(30, 27, 24, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 22, 44, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E7DEC8';
      ctx.strokeStyle = '#1E1B18';
      ctx.lineWidth = 2.0;
      roundedPath(ctx, -32, -8, 64, 26, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(px, py - 14);

    // Subtle warm museum spotlight shimmer inside the painted glass dome
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, isFocused ? 48 : 34);
    glow.addColorStop(0, isFocused ? 'rgba(254, 240, 138, 0.44)' : 'rgba(254, 240, 138, 0.20)');
    glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, isFocused ? 48 : 34, 0, Math.PI * 2);
    ctx.fill();

    if (isFocused) {
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.78 * pulse;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(0, 26, 34 * pulse, 13 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Gentle floating starlight mote inside glass dome
    ctx.globalAlpha = 0.65 * pulse;
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(Math.sin(t * 1.8 + px) * 6, -6 + Math.cos(t * 2.3 + px) * 4, 2.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // v32.6 Courtyard Vintage Vinyl Gramophone (`sprites/cameos/prop_gramophone.png` + Procedural Pixel Fallback + Floating Notes!)
  function drawCourtyardGramophoneWorld(gx, gy, isFocused, t) {
    const pulse = 0.90 + Math.sin(t * 3.2) * 0.10;
    ctx.save();

    // 1. Grounded warm shadow + golden musical floor aura
    ctx.fillStyle = 'rgba(28, 22, 16, 0.34)';
    ctx.beginPath();
    ctx.ellipse(gx, gy + 4, 34, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    const aura = ctx.createRadialGradient(gx, gy + 2, 6, gx, gy + 2, 54 * pulse);
    aura.addColorStop(0, isFocused ? 'rgba(253, 224, 71, 0.44)' : 'rgba(251, 191, 36, 0.22)');
    aura.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.ellipse(gx, gy + 2, 54 * pulse, 22 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isFocused) {
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(gx, gy + 3, 40 * pulse, 16 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 2. Crisp Pixel-Art Gramophone Sprite (or Procedural Pixel-Art Fallback while loading)
    if (gramophoneImgReady && gramophonePropImg && (gramophonePropImg.naturalWidth || gramophonePropImg.width) > 0) {
      const prevSmooth = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      const drawSz = 94;
      const sway = Math.sin(t * 3.6) * 0.8;
      ctx.drawImage(gramophonePropImg, Math.round(gx - drawSz / 2), Math.round(gy - drawSz + 12 + sway), drawSz, drawSz);
      ctx.imageSmoothingEnabled = prevSmooth;
    } else {
      // Crisp procedural pixel-art vintage mahogany gramophone + spinning vinyl + brass morning-glory horn
      ctx.save();
      ctx.translate(Math.round(gx), Math.round(gy));
      // Wooden side table legs & top
      ctx.fillStyle = '#451A03';
      ctx.fillRect(-18, -14, 5, 16);
      ctx.fillRect(13, -14, 5, 16);
      ctx.fillStyle = '#78350F';
      ctx.strokeStyle = '#1E1B18';
      ctx.lineWidth = 2;
      roundedPath(ctx, -24, -22, 48, 10, 3);
      ctx.fill();
      ctx.stroke();
      // Mahogany gramophone cabinet box
      ctx.fillStyle = '#92400E';
      roundedPath(ctx, -19, -36, 38, 15, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(-8, -31, 16, 5);
      // Spinning black vinyl record disc + golden center label
      ctx.fillStyle = '#18181B';
      ctx.beginPath();
      ctx.ellipse(0, -38, 16, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.ellipse(Math.cos(t * 4.5) * 1.2, -38, 5, 2, 0, 0, Math.PI * 2);
      ctx.fill();
      // Brass tonearm & flared morning-glory horn
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(12, -38);
      ctx.quadraticCurveTo(18, -54, 6, -64);
      ctx.stroke();
      ctx.fillStyle = '#FBBF24';
      ctx.strokeStyle = '#1E1B18';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(6, -62);
      ctx.lineTo(-16, -78);
      ctx.quadraticCurveTo(-22, -64, -10, -50);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#B45309';
      ctx.beginPath();
      ctx.ellipse(-14, -64, 5, 12, -0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Gentle Floating Musical Note Particles (`♪`, `♫`) rising from the brass horn
    const notes = ['♪', '♫', '♪', '♬'];
    ctx.font = '900 14px -apple-system, BlinkMacSystemFont, "Hiragino Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 4; i++) {
      const phase = (t * 0.42 + i * 0.25) % 1;
      const nx = gx + 8 + Math.sin(t * 2.4 + i * 1.7) * 14 + phase * 12;
      const ny = gy - 64 - phase * 44;
      const alpha = Math.sin(phase * Math.PI) * 0.92;
      if (alpha <= 0.06) continue;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 3.0;
      ctx.strokeStyle = '#1E1B18';
      ctx.strokeText(notes[i], nx, ny);
      ctx.fillStyle = i % 2 === 0 ? '#FEF08A' : '#FDBA74';
      ctx.fillText(notes[i], nx, ny);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawGalleryAmbientPedestalPlaque(px, py, ped, isFocused, t) {
    const pulse = 0.90 + Math.sin(t * 2.2 + px * 0.015) * 0.10;
    const accent = ped.accentHex || '#F59E0B';
    ctx.save();
    ctx.translate(px, py + 22);

    ctx.fillStyle = isFocused ? '#FEF3C7' : '#FFF8EA';
    ctx.strokeStyle = isFocused ? accent : '#1E1B18';
    ctx.lineWidth = isFocused ? 2.4 : 1.8;
    const label = ped.shortZh || '✨ 更多高分作品请进展馆';
    ctx.font = '900 9.2px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    const tw = Math.min(138, Math.max(88, ctx.measureText(label).width + 16));
    roundedPath(ctx, -tw / 2, -10, tw, 20, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1E1B18';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 0.5);

    // Soft glass-dome sparkle above
    ctx.globalAlpha = 0.52 * pulse;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, -34, 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // v31.0 Oversized Recessed Museum Wall Artwork + AI Tech Tag Capsules (aligned to exact `0.135, 0.378, 0.622, 0.865` alcoves!)
  function drawMuseumRecessedArtwork(px, py, frameW, frameH, item, wing, isFocused, t) {
    const it = item || {};
    const accent = wing?.accentHex || '#38BDF8';
    const pal = Array.isArray(it.palette) && it.palette.length >= 2 ? it.palette : ['#1E293B', accent];
    const rating = Number(it.rating || 4.8).toFixed(1);
    const title = String(it.title || '绿洲 AI 精选作品');
    const author = String(it.author || '绿洲同事');
    const dept = String(it.dept || wing?.shortZh || '研发');
    const tags = Array.isArray(it.aiTags) && it.aiTags.length ? it.aiTags.slice(0, 3) : ['AI First', '精选'];
    const pulse = 0.90 + Math.sin(t * 2.8 + px * 0.01) * 0.10;

    ctx.save();
    ctx.translate(px, py);

    // 1. Overhead museum ceiling spotlight cone
    const spotGrad = ctx.createLinearGradient(0, -frameH * 0.72, 0, frameH * 0.56);
    spotGrad.addColorStop(0, isFocused ? 'rgba(254, 240, 138, 0.34)' : 'rgba(255, 251, 235, 0.18)');
    spotGrad.addColorStop(1, 'rgba(255, 251, 235, 0)');
    ctx.fillStyle = spotGrad;
    ctx.beginPath();
    ctx.moveTo(-frameW * 0.24, -frameH * 0.72);
    ctx.lineTo(frameW * 0.24, -frameH * 0.72);
    ctx.lineTo(frameW * 0.62, frameH * 0.56);
    ctx.lineTo(-frameW * 0.62, frameH * 0.56);
    ctx.closePath();
    ctx.fill();

    // 2. Outer museum frame bezel
    const hw = frameW / 2;
    const hh = frameH / 2;
    ctx.fillStyle = '#1E1B18';
    ctx.strokeStyle = isFocused ? '#FEF08A' : accent;
    ctx.lineWidth = isFocused ? 4.0 : 2.6;
    roundedPath(ctx, -hw, -hh, frameW, frameH, 10);
    ctx.fill();
    ctx.stroke();

    // 3. Upper Visual Artwork Canvas (52% height)
    const artH = Math.round(frameH * 0.52);
    const innerPad = 7;
    const artW = frameW - innerPad * 2;
    const artGrad = ctx.createLinearGradient(-hw + innerPad, -hh + innerPad, hw - innerPad, -hh + innerPad + artH);
    artGrad.addColorStop(0, pal[0]);
    artGrad.addColorStop(1, pal[1]);
    ctx.fillStyle = artGrad;
    roundedPath(ctx, -hw + innerPad, -hh + innerPad, artW, artH, 6);
    ctx.fill();

    // Geometric futuristic art accents inside canvas
    ctx.save();
    ctx.beginPath();
    roundedPath(ctx, -hw + innerPad, -hh + innerPad, artW, artH, 6);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(hw * 0.35, -hh + artH * 0.45, artH * 0.52 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-hw * 0.42, -hh + artH * 0.78, artH * 0.38, 0, Math.PI * 2);
    ctx.stroke();

    // Center artwork emblem
    ctx.font = '38px -apple-system, BlinkMacSystemFont, "Apple Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(it.emoji || wing?.icon || '✨', 0, -hh + innerPad + artH * 0.50);

    // Top-right golden star rating badge inside canvas
    ctx.fillStyle = '#1E1B18';
    roundedPath(ctx, hw - innerPad - 52, -hh + innerPad + 6, 46, 20, 999);
    ctx.fill();
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.font = '900 11px -apple-system, sans-serif';
    ctx.fillText(`★${rating}`, hw - innerPad - 29, -hh + innerPad + 16.5);
    ctx.restore();

    // 4. Lower Warm Cream Museum Plaque Card (Title + Author + AI Tech Tags!)
    const plaqueY = -hh + innerPad + artH + 4;
    const plaqueH = frameH - innerPad * 2 - artH - 4;
    ctx.fillStyle = '#FFF8EA';
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 1.8;
    roundedPath(ctx, -hw + innerPad, plaqueY, artW, plaqueH, 6);
    ctx.fill();
    ctx.stroke();

    // Big Artwork Title
    const shortTitle = Array.from(title).length > 13 ? Array.from(title).slice(0, 12).join('') + '…' : title;
    ctx.fillStyle = '#1E1B18';
    ctx.font = '900 13px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(shortTitle, 0, plaqueY + 18);

    // Author & Dept line
    ctx.fillStyle = '#57534E';
    ctx.font = '700 10.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(`👤 ${author} · ${dept}`, 0, plaqueY + 36);

    // Vivid AI Tech Tag Capsules (`AI First` / `Agent 5★` / `Prompt 精选` / `披萨满配`)
    const tagY = plaqueY + plaqueH - 17;
    const pillGap = 5;
    ctx.font = '900 9.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    const pillSpecs = tags.map(tg => {
      const lbl = String(tg);
      const w = Math.min(82, Math.max(42, ctx.measureText(lbl).width + 12));
      return { lbl, w };
    });
    let totalW = pillSpecs.reduce((s, p) => s + p.w, 0) + pillGap * Math.max(0, pillSpecs.length - 1);
    while (totalW > artW - 8 && pillSpecs.length > 1) {
      pillSpecs.pop();
      totalW = pillSpecs.reduce((s, p) => s + p.w, 0) + pillGap * Math.max(0, pillSpecs.length - 1);
    }
    let curX = -totalW / 2;
    pillSpecs.forEach((ps, pi) => {
      ctx.fillStyle = pi === 0 ? '#FDE68A' : (pi === 1 ? '#BAE6FD' : '#E9D5FF');
      ctx.strokeStyle = '#1E1B18';
      ctx.lineWidth = 1.4;
      roundedPath(ctx, curX, tagY - 9, ps.w, 18, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1E1B18';
      ctx.fillText(ps.lbl, curX + ps.w / 2, tagY + 0.5);
      curX += ps.w + pillGap;
    });

    // 5. Subtle floor reflection beneath the museum wall frame
    ctx.fillStyle = isFocused ? 'rgba(254, 240, 138, 0.20)' : (wing?.tintRgba || 'rgba(56, 189, 248, 0.12)');
    ctx.beginPath();
    ctx.ellipse(0, hh + 96, hw * 0.72, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawGallerySubExitDoorWorld(px, py, wing, t) {
    const pulse = 0.90 + Math.sin(t * 3.0) * 0.10;
    const curLang = getSceneLang();
    ctx.save();
    ctx.translate(px, py);
    ctx.fillStyle = 'rgba(253, 224, 71, 0.20)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 34 * pulse, 14 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF8EA';
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2.6;
    roundedPath(ctx, -28, -56, 56, 62, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FEF3C7';
    roundedPath(ctx, -20, -48, 40, 46, 8);
    ctx.fill();
    ctx.fillStyle = '#1E1B18';
    ctx.font = '900 18px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🚪', 0, -30);
    ctx.font = '900 9.5px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(triScene('回大厅', 'Hall', 'ホール', curLang), 0, -11);
    ctx.restore();
  }

  // v30.0 Dedicated `gacha` Sanctuary (`🌌 星穹祈愿殿`) Golden Stardust, Floating Motes & Altar Aura
  function drawGachaSanctuaryAtmosphere(t) {
    const pScale = getQualityParticleScale();
    const starCount = Math.max(12, Math.round(28 * pScale));

    // 1. Glowing pulsing golden star-ring aura around the astrolabe crystal altar (`0.50, 0.34`)
    const ax = 0.500 * MAP_W;
    const ay = 0.340 * MAP_H;
    const pulse = 0.90 + Math.sin(t * 2.8) * 0.10;
    ctx.save();
    ctx.translate(ax, ay);

    ctx.fillStyle = `rgba(250, 204, 21, ${(0.18 * pulse).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 18, 92 * pulse, 36 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(253, 224, 71, ${(0.82 * pulse).toFixed(3)})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 18, 76 * pulse, 28 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(192, 132, 252, 0.78)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -t * 22;
    ctx.beginPath();
    ctx.ellipse(0, 18, 60, 22, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Orbiting celestial diamond motes around the astrolabe crystal
    const orbCount = pScale <= 0.55 ? 4 : 8;
    for (let i = 0; i < orbCount; i++) {
      const ang = t * 0.95 + (i * Math.PI * 2) / orbCount;
      const ox = Math.cos(ang) * 72;
      const oy = Math.sin(ang) * 26 - 18 + Math.sin(t * 2.4 + i) * 6;
      const alpha = 0.55 + 0.45 * Math.sin(t * 3.5 + i * 1.4);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#7dd3fc';
      ctx.beginPath();
      ctx.arc(ox, oy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 2. Left 5★ Cinema Preview Balcony Ring (`0.12, 0.54`)
    ctx.save();
    ctx.translate(0.120 * MAP_W, 0.540 * MAP_H);
    ctx.fillStyle = `rgba(168, 85, 247, ${(0.18 * pulse).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 2, 34 * pulse, 16 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 2.0;
    ctx.setLineDash([5, 4]);
    ctx.lineDashOffset = -t * 16;
    ctx.beginPath();
    ctx.ellipse(0, 2, 28, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 3. Gentle Golden Stardust & Floating Celestial Motes Across Sanctuary
    ctx.save();
    for (let i = 0; i < starCount; i++) {
      const seed = (i + 1) * 137.508;
      const sx = ((seed * 19.3) % 0.90 + 0.05) * MAP_W + Math.sin(t * 0.65 + i) * 14;
      const basePhase = (t * (0.045 + (i % 5) * 0.012) + (seed % 1)) % 1;
      const sy = (0.90 - basePhase * 0.80) * MAP_H;
      const twinkle = Math.sin(basePhase * Math.PI) * (0.45 + 0.55 * Math.sin(t * 3.2 + i * 2.1));
      if (twinkle <= 0.06) continue;
      ctx.globalAlpha = twinkle * 0.85;
      ctx.fillStyle = i % 3 === 0 ? '#fef08a' : (i % 3 === 1 ? '#e9d5ff' : '#bae6fd');
      const r = i % 4 === 0 ? 2.8 : 1.9;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Serene Dusk/Twilight Privacy Atmosphere inside `sanctuary` when `setSanctuaryPrivacyMode(true)` is active!
  function drawSanctuaryPrivacyTwilightOverlay(dt, t, st) {
    const target = sanctuaryPrivacyMode ? 1.0 : 0.0;
    const step = Math.min(1, Math.max(0.06, (Number(dt) || 0.016) * 3.8));
    sanctuaryPrivacyVisual += (target - sanctuaryPrivacyVisual) * step;
    if (Math.abs(target - sanctuaryPrivacyVisual) < 0.004) {
      sanctuaryPrivacyVisual = target;
    }
    if (sanctuaryPrivacyVisual <= 0.008) return;

    const a = sanctuaryPrivacyVisual;
    const flicker = 0.90 + Math.sin(t * 4.8) * 0.10;
    const bpX = 0.260 * MAP_W;
    const bpY = 0.560 * MAP_H - 22;
    const treeX = 0.500 * MAP_W;
    const treeY = 0.540 * MAP_H;

    ctx.save();
    // 1. Soft Deep-Indigo Twilight Privacy Veil across the Sanctuary
    const veilGrad = ctx.createLinearGradient(0, 0, 0, MAP_H);
    veilGrad.addColorStop(0, `rgba(15, 23, 62, ${(0.56 * a).toFixed(3)})`);
    veilGrad.addColorStop(0.55, `rgba(24, 24, 72, ${(0.44 * a).toFixed(3)})`);
    veilGrad.addColorStop(1, `rgba(15, 23, 52, ${(0.52 * a).toFixed(3)})`);
    ctx.fillStyle = veilGrad;
    ctx.fillRect(0, 0, MAP_W, MAP_H);

    // 2. Warm Glowing Lantern Halo around BP Cloaked Guardian `(0.26, 0.56)`
    ctx.globalCompositeOperation = 'screen';
    const bpHalo = ctx.createRadialGradient(bpX, bpY, 8, bpX, bpY, 175 * flicker);
    bpHalo.addColorStop(0, `rgba(254, 240, 138, ${(0.58 * a * flicker).toFixed(3)})`);
    bpHalo.addColorStop(0.45, `rgba(251, 191, 36, ${(0.28 * a * flicker).toFixed(3)})`);
    bpHalo.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = bpHalo;
    ctx.beginPath();
    ctx.arc(bpX, bpY, 175 * flicker, 0, Math.PI * 2);
    ctx.fill();

    // 3. Soft Serene Golden-Aqua Halo around the World Tree & Wishing Pool
    const treeHalo = ctx.createRadialGradient(treeX, treeY, 16, treeX, treeY, 240);
    treeHalo.addColorStop(0, `rgba(253, 224, 71, ${(0.34 * a).toFixed(3)})`);
    treeHalo.addColorStop(0.5, `rgba(103, 232, 249, ${(0.18 * a).toFixed(3)})`);
    treeHalo.addColorStop(1, 'rgba(103, 232, 249, 0)');
    ctx.fillStyle = treeHalo;
    ctx.beginPath();
    ctx.arc(treeX, treeY, 240, 0, Math.PI * 2);
    ctx.fill();

    // 4. Gentle Warm Twilight Fireflies drifting around BP & World Tree roots
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 12; i++) {
      const fx = (0.16 + ((i * 0.067) % 0.68)) * MAP_W + Math.sin(t * 1.1 + i * 1.7) * 18;
      const fy = (0.28 + ((i * 0.091) % 0.54)) * MAP_H + Math.cos(t * 0.9 + i * 2.1) * 14;
      const glow = (0.45 + 0.55 * Math.sin(t * 3.1 + i * 1.9)) * a;
      ctx.fillStyle = i % 2 === 0 ? `rgba(254, 240, 138, ${glow.toFixed(3)})` : `rgba(167, 243, 208, ${(glow * 0.85).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Subtle Non-Cluttered Directional Edge Hints when `studio` Camera is Zoomed In (> 1.32x)
  function drawStudioOffscreenEdgeHints(t, isEn) {
    if (camera.effectiveZoom <= 1.32) return;
    const curLang = getSceneLang();
    const mvp = isMvpMode();
    const hints = [];
    if (camera.cy - camera.halfVisY > 0.14) {
      hints.push({
        edge: 'top',
        text: mvp
          ? triScene('↑ 🏛️ 北侧大门 · 前往绿洲中央广场', '↑ 🏛️ Oasis Central Plaza', '↑ 🏛️ 北門・オアシス中央広場へ', curLang)
          : triScene('↑ 世界树 / 4工区 / 🍕 披萨厨房', '↑ World Tree / 4 Wings / 🍕 Pizza', '↑ 世界樹 / 4拠点 / 🍕 ピザ工房', curLang),
        border: '#1E1B18',
        color: '#1E1B18',
        bg: '#FFF8EA',
      });
    }
    if (mvp && camera.cx + camera.halfVisX < 0.88) {
      hints.push({
        edge: 'right',
        text: triScene('→ 🎰 右侧大门 · 星光抽卡大厅', '→ 🎰 East Gate · Starlight Gacha Hall', '→ 🎰 東ゲート・星光ガチャホール', curLang),
        border: '#1E1B18',
        color: '#1E1B18',
        bg: '#FEF3C7',
      });
    } else if (!mvp && camera.cx + camera.halfVisX < 0.90) {
      hints.push({
        edge: 'right',
        text: triScene('→ 部门 Skill 基地 / 🍕 披萨 / 🎵 点歌台', '→ Dept Skill Base / 🍕 Pizza / 🎵 Jukebox', '→ 部門 Skill 基地 / 🍕 ピザ / 🎵 選曲', curLang),
        border: '#1E1B18',
        color: '#1E1B18',
        bg: '#FEF3C7',
      });
    }
    if (!mvp && camera.cx - camera.halfVisX > 0.08) {
      hints.push({
        edge: 'left',
        text: triScene('← 迷雾灯塔 / 🏆 穿搭榜', '← Stormy Lighthouse / 🏆 Fashion', '← 霧の灯台 / 🏆 コーデ番付', curLang),
        border: '#1E1B18',
        color: '#1E1B18',
        bg: '#E0F2FE',
      });
    }
    if (!mvp && camera.cy + camera.halfVisY < 0.88) {
      hints.push({
        edge: 'bottom',
        text: triScene('↓ 礼遇殿 / 🌌 抽卡大门', '↓ Palace / 🌌 Gacha Door', '↓ 礼遇殿 / 🌌 祈願ゲート', curLang),
        border: '#1E1B18',
        color: '#1E1B18',
        bg: '#FEF3C7',
      });
    }
    if (hints.length === 0) return;

    const breathe = 0.88 + Math.sin(t * 2.6) * 0.10;
    const fontPx = Math.round(11.5 * uiScale);
    const pillH = Math.round(25 * uiScale);
    const padX = Math.round(11 * uiScale);

    ctx.save();
    ctx.font = `900 ${fontPx}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < hints.length; i++) {
      const h = hints[i];
      const tw = ctx.measureText(h.text).width;
      const pw = Math.round(tw + padX * 2);
      let cx = viewW * 0.5;
      let cy = 66 * uiScale;
      if (h.edge === 'top') {
        cx = viewW * 0.5;
        cy = Math.round(68 * uiScale);
      } else if (h.edge === 'bottom') {
        cx = viewW * 0.5;
        cy = Math.round(viewH - 96 * uiScale);
      } else if (h.edge === 'left') {
        cx = Math.round(14 + pw / 2);
        cy = Math.round(viewH * 0.48);
      } else if (h.edge === 'right') {
        cx = Math.round(viewW - 14 - pw / 2);
        cy = Math.round(viewH * 0.48);
      }

      ctx.globalAlpha = breathe;
      ctx.fillStyle = h.bg || '#FFF8EA';
      ctx.strokeStyle = h.border || '#1E1B18';
      ctx.lineWidth = 2.0;
      roundedPath(ctx, cx - pw / 2, cy - pillH / 2, pw, pillH, pillH / 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = h.color || '#1E1B18';
      ctx.fillText(h.text, cx, cy + 0.5);
    }
    ctx.restore();
  }

  function drawSelfPlayerHoverHalo(px, py, t) {
    const pulse = 0.94 + Math.sin(t * 4.5) * 0.06;
    ctx.save();
    ctx.translate(px, py + 2);
    ctx.fillStyle = 'rgba(244, 114, 182, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 27 * pulse, 12.5 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 27 * pulse, 12.5 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 21.5 * pulse, 9.8 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // v32.6 Ultra-Clean Trilingual Portal Signpost with Dual Click + [E] Proximity Cue!
  function drawPortalScreenBadge(portal, st, ds) {
    const col = portal.color || '#eab308';
    const curMapId = st?.currentMap || 'studio';
    const xScale = getMapWorldWidth(curMapId) / MAP_W;
    const yScale = getMapWorldHeight(curMapId) / MAP_H;
    const refX = Number.isFinite(portal.standX) ? portal.standX : portal.x;
    const refY = Number.isFinite(portal.standY) ? portal.standY : portal.y;
    const dist = Math.min(
      Math.hypot((player.x - portal.x) * xScale, (player.y - portal.y) * yScale),
      Math.hypot((player.x - refX) * xScale, (player.y - refY) * yScale)
    );
    const bPos = getPortalBadgePos(portal);
    const hovered =
      Math.hypot(hoverPt.x - portal.x, hoverPt.y - portal.y) <= (portal.r || 0.068) * 1.40 ||
      Math.hypot(hoverPt.x - bPos.x, hoverPt.y - bPos.y) <= 0.065;
    const isNear = dist <= 0.165 || hovered;
    const isAlwaysProminent = Boolean(
      portal.id === 'portal_studio_to_plaza' ||
      portal.id === 'portal_studio_to_courtyard' ||
      portal.id === 'portal_studio_to_gacha_hall' ||
      portal.id === 'portal_gacha_hall_to_studio' ||
      portal.id === 'portal_courtyard_to_studio' ||
      portal.id === 'portal_gallery_to_plaza' ||
      String(portal.id || '').startsWith('portal_plaza_to_') ||
      String(portal.id || '').startsWith('portal_skill_plaza_to_') ||
      portal.id === 'portal_workshop_to_skill_plaza' ||
      portal.id === 'portal_neighbor_to_skill_plaza' ||
      portal.id === 'portal_sanctuary_to_plaza'
    );

    const curLang = getSceneLang(ds);
    const isEn = curLang === 'en';
    const isJa = curLang === 'ja';
    let shortLabel;
    if (isJa && portal.labelJa) {
      shortLabel = portal.labelJa;
    } else if (isEn) {
      shortLabel = portal.labelEn || (portal.to === 'plaza' ? '🚪 Back to Plaza' : '🚪 Office');
    } else if (isJa) {
      const rawZh = portal.labelZh || (portal.to === 'plaza' ? '🚪 広場へ戻る' : '🚪 オフィスへ戻る');
      shortLabel = (global.OasisI18n && typeof global.OasisI18n.translateRuntimeText === 'function')
        ? global.OasisI18n.translateRuntimeText(rawZh, 'ja')
        : rawZh;
    } else {
      shortLabel = portal.labelZh || (portal.to === 'plaza' ? '🚪 回广场' : '🚪 回工区');
    }
    if (portal.id === 'portal_studio_to_sanctuary' && !st.sanctuaryRevealed) {
      shortLabel = isJa
        ? (portal.lockedLabelJa || '🌳 世界樹')
        : (isEn ? (portal.lockedLabelEn || '🌳 World Tree') : (portal.lockedLabelZh || '🌳 世界树'));
    }
    if (isNear && !shortLabel.includes('[E]')) {
      shortLabel = isEn
        ? `${shortLabel} · Click or [E]`
        : (isJa ? `${shortLabel} · クリック / [E] で入る` : `${shortLabel} · 点击或按 [E] 进入`);
    }

    const scr = worldNormToScreenPx(bPos.x, bPos.y);
    drawPillBadge(scr.x, scr.y, shortLabel, {
      minimal: !isNear && !isAlwaysProminent,
      border: col,
      height: isNear ? 26 : (isAlwaysProminent ? 24 : 21),
      fontPx: isNear ? 12 : (isAlwaysProminent ? 11.5 : 11),
      padX: isNear ? 11 : (isAlwaysProminent ? 10 : 8),
      glow: isNear || isAlwaysProminent ? col : null,
    });
  }

  // --------------------------------------------------------------------------
  // 7C. v32.1 PLAZA & EXTREME WORLD TREE (`withered` Ash-Fire / `petrified` Blizzard-Ice) + MOONLIT BP TEMPLE
  // --------------------------------------------------------------------------
  function drawPlazaFallbackBg() {
    ctx.save();
    const sky = ctx.createLinearGradient(0, 0, 0, MAP_H);
    sky.addColorStop(0, '#DFF6E4');
    sky.addColorStop(0.5, '#F5E7C6');
    sky.addColorStop(1, '#E6D2A7');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, MAP_W, MAP_H);

    // Sunlit stone courtyard
    ctx.fillStyle = '#EFE3C6';
    ctx.strokeStyle = '#B89F74';
    ctx.lineWidth = 4;
    roundedPath(ctx, MAP_W * 0.10, MAP_H * 0.22, MAP_W * 0.80, MAP_H * 0.64, 52);
    ctx.fill();
    ctx.stroke();

    // Central golden compass star medallion `(0.50, 0.52)`
    const cx = 0.500 * MAP_W;
    const cy = 0.520 * MAP_H;
    ctx.strokeStyle = '#C8A252';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 118, 68, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 90, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSanctuaryBpTempleFallbackBg(t) {
    ctx.save();
    const bgGrad = ctx.createLinearGradient(0, 0, 0, MAP_H);
    bgGrad.addColorStop(0, '#070B18');
    bgGrad.addColorStop(0.45, '#10182B');
    bgGrad.addColorStop(1, '#080D1B');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, MAP_W, MAP_H);

    // Giant luminous silver full moon at `(0.50, 0.12)`
    const mx = 0.500 * MAP_W;
    const my = 0.120 * MAP_H;
    const mGlow = ctx.createRadialGradient(mx, my, 24, mx, my, 210);
    mGlow.addColorStop(0, 'rgba(236, 244, 255, 0.92)');
    mGlow.addColorStop(0.35, 'rgba(186, 214, 255, 0.34)');
    mGlow.addColorStop(1, 'rgba(147, 197, 253, 0)');
    ctx.fillStyle = mGlow;
    ctx.beginPath();
    ctx.arc(mx, my, 210, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#F1F5FF';
    ctx.beginPath();
    ctx.arc(mx, my, 76, 0, Math.PI * 2);
    ctx.fill();

    // Raised marble temple dais at `(0.50, 0.36)` + obsidian courtyard `(0.50, 0.56)`
    ctx.fillStyle = '#182238';
    ctx.strokeStyle = '#93A8C8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0.500 * MAP_W, 0.560 * MAP_H, 320, 112, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#DCE4F0';
    ctx.beginPath();
    ctx.ellipse(0.500 * MAP_W, 0.360 * MAP_H, 185, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // South moonlit bridge
    ctx.fillStyle = '#C8D4E6';
    ctx.fillRect(0.455 * MAP_W, 0.660 * MAP_H, 0.090 * MAP_W, 0.280 * MAP_H);
    ctx.restore();
  }

  // EXTREME STATE 1: `withered` (🔥 灰烬燃烧世界 — Burning Embers, Drifting Ash, Molten Dried Pool!)
  function drawSanctuaryWitheredAshWorld(t, hasCustomBg) {
    const pScale = getQualityParticleScale();
    const ashCount = Math.max(28, Math.round(56 * pScale));
    const emberCount = Math.max(24, Math.round(52 * pScale));
    const pulse = 0.86 + Math.sin(t * 3.1) * 0.14;
    const poolX = 0.500 * MAP_W;
    const poolY = 0.592 * MAP_H;
    const rootX = 0.500 * MAP_W;
    const rootY = 0.305 * MAP_H;

    ctx.save();
    // 1. If fallback artwork is still loading, apply strong charred ash-crimson tint
    if (!hasCustomBg) {
      ctx.fillStyle = 'rgba(42, 16, 12, 0.52)';
      ctx.fillRect(0, 0, MAP_W, MAP_H);
    }

    // 2. Smoky crimson-charcoal outer heat vignette across the entire world
    const vig = ctx.createRadialGradient(MAP_W * 0.5, MAP_H * 0.5, MAP_H * 0.22, MAP_W * 0.5, MAP_H * 0.5, MAP_W * 0.62);
    vig.addColorStop(0, 'rgba(234, 88, 12, 0.05)');
    vig.addColorStop(0.62, 'rgba(67, 20, 7, 0.22)');
    vig.addColorStop(1, 'rgba(24, 10, 8, 0.56)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, MAP_W, MAP_H);

    // 3. Pulsing molten crimson-orange crack glow over the dried Wishing Pool basin `(0.50, 0.592)`
    ctx.globalCompositeOperation = 'screen';
    const lavaGlow = ctx.createRadialGradient(poolX, poolY, 12, poolX, poolY, 210 * pulse);
    lavaGlow.addColorStop(0, `rgba(255, 130, 30, ${(0.52 * pulse).toFixed(3)})`);
    lavaGlow.addColorStop(0.45, `rgba(234, 62, 12, ${(0.28 * pulse).toFixed(3)})`);
    lavaGlow.addColorStop(1, 'rgba(180, 30, 10, 0)');
    ctx.fillStyle = lavaGlow;
    ctx.beginPath();
    ctx.ellipse(poolX, poolY, 218 * pulse, 92 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glowing magma fissure lines pulsing inside the dried pool
    ctx.strokeStyle = `rgba(255, 175, 65, ${(0.62 * pulse).toFixed(3)})`;
    ctx.lineWidth = 2.2;
    const crackAngles = [0.18, 0.92, 1.75, 2.55, 3.45, 4.30, 5.15, 5.85];
    for (let c = 0; c < crackAngles.length; c++) {
      const a = crackAngles[c];
      const lenR = 0.68 + (c % 3) * 0.14;
      ctx.beginPath();
      ctx.moveTo(poolX, poolY);
      ctx.quadraticCurveTo(
        poolX + Math.cos(a + 0.16) * 95 * lenR,
        poolY + Math.sin(a + 0.16) * 40 * lenR,
        poolX + Math.cos(a) * 185 * lenR,
        poolY + Math.sin(a) * 76 * lenR
      );
      ctx.stroke();
    }

    // Scorched smoldering tree-root ember glow `(0.50, 0.305)`
    const rootGlow = ctx.createRadialGradient(rootX, rootY, 10, rootX, rootY, 185 * pulse);
    rootGlow.addColorStop(0, `rgba(249, 115, 22, ${(0.36 * pulse).toFixed(3)})`);
    rootGlow.addColorStop(0.55, `rgba(185, 28, 28, ${(0.16 * pulse).toFixed(3)})`);
    rootGlow.addColorStop(1, 'rgba(185, 28, 28, 0)');
    ctx.fillStyle = rootGlow;
    ctx.beginPath();
    ctx.ellipse(rootX, rootY, 190, 95, 0, 0, Math.PI * 2);
    ctx.fill();

    // 4. Rising bright orange-red burning sparks/embers floating upward from roots & dry pool
    for (let i = 0; i < emberCount; i++) {
      const seed = (i + 1) * 73.137;
      const p = (t * (0.22 + (i % 6) * 0.045) + (seed % 1)) % 1;
      const fromPool = i % 2 === 0;
      const baseX = fromPool ? poolX + (((seed * 17.3) % 1) - 0.5) * 420 : (0.12 + ((seed * 13.7) % 0.76)) * MAP_W;
      const baseY = fromPool ? poolY + (((seed * 7.1) % 1) - 0.5) * 110 : (0.45 + ((seed * 5.9) % 0.45)) * MAP_H;
      const ex = baseX + Math.sin(t * 2.4 + i * 1.9) * 26 + p * 38;
      const ey = baseY - p * (220 + (i % 4) * 65);
      const env = Math.sin(p * Math.PI);
      if (env <= 0.05) continue;
      ctx.globalAlpha = env * (0.72 + 0.28 * Math.sin(t * 7.5 + i));
      ctx.fillStyle = i % 3 === 0 ? '#FEF08A' : (i % 3 === 1 ? '#FB923C' : '#EF4444');
      const r = i % 5 === 0 ? 3.2 : 2.1;
      ctx.beginPath();
      ctx.arc(ex, ey, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Drifting diagonal gray volcanic ash flakes falling across the entire world
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < ashCount; i++) {
      const seed = (i + 1) * 137.508;
      const p = (t * (0.095 + (i % 5) * 0.022) + (seed % 1)) % 1;
      const ax = (((seed * 19.7) % 1.2) - 0.1 + p * 0.22) * MAP_W + Math.sin(t * 1.5 + i) * 16;
      const ay = (p * 1.1 - 0.05) * MAP_H;
      const alpha = Math.sin(p * Math.PI) * (0.48 + (i % 3) * 0.14);
      if (alpha <= 0.04) continue;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(t * (0.8 + (i % 4) * 0.3) + i);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = i % 3 === 0 ? '#D6D3D1' : (i % 3 === 1 ? '#A8A29E' : '#78716C');
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.6 + (i % 3) * 1.2, 1.8 + (i % 2) * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // EXTREME STATE 2: `petrified` (❄️ 冰天雪地 · 许愿池结冰 — Blizzard Snow, Arctic Frost Vignette & Frozen Ice Cracks!)
  function drawSanctuaryFrozenBlizzardWorld(t, hasCustomBg) {
    const pScale = getQualityParticleScale();
    const snowCount = Math.max(40, Math.round(78 * pScale));
    const poolX = 0.500 * MAP_W;
    const poolY = 0.592 * MAP_H;
    const glintShift = Math.sin(t * 1.1) * 42;

    ctx.save();
    // 1. If fallback artwork is still loading, apply arctic frozen tint
    if (!hasCustomBg) {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.36)';
      ctx.fillRect(0, 0, MAP_W, MAP_H);
    }

    // 2. Explicit Frozen Wishing Pool Ice Layer Overlay (`(0.50, 0.592)`) with crystalline frost cracks & glacial glint!
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(poolX, poolY, 218, 92, 0, 0, Math.PI * 2);
    ctx.clip();

    const iceGrad = ctx.createRadialGradient(poolX - 24, poolY - 12, 10, poolX, poolY, 224);
    iceGrad.addColorStop(0, 'rgba(240, 249, 255, 0.52)');
    iceGrad.addColorStop(0.55, 'rgba(186, 230, 253, 0.36)');
    iceGrad.addColorStop(1, 'rgba(125, 211, 252, 0.28)');
    ctx.fillStyle = iceGrad;
    ctx.fillRect(poolX - 230, poolY - 104, 460, 208);

    // Diagonal glacial specular sheen sweeping subtly across the frozen ice surface
    const sheen = ctx.createLinearGradient(poolX - 180 + glintShift, poolY - 90, poolX + 120 + glintShift, poolY + 90);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0)');
    sheen.addColorStop(0.46, 'rgba(255, 255, 255, 0.34)');
    sheen.addColorStop(0.54, 'rgba(224, 242, 254, 0.26)');
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(poolX - 230, poolY - 104, 460, 208);

    // Crisp translucent frost-white crystalline ice fracture lines radiating across the frozen pool
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 1.8;
    const iceAngles = [0.22, 0.78, 1.48, 2.18, 2.86, 3.55, 4.25, 4.95, 5.65];
    for (let i = 0; i < iceAngles.length; i++) {
      const a = iceAngles[i];
      const midX = poolX + Math.cos(a + 0.08) * 105;
      const midY = poolY + Math.sin(a + 0.08) * 44;
      const endX = poolX + Math.cos(a) * 212;
      const endY = poolY + Math.sin(a) * 89;
      ctx.beginPath();
      ctx.moveTo(poolX, poolY);
      ctx.lineTo(midX, midY);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      // Secondary fracture fork
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(midX, midY);
      ctx.lineTo(midX + Math.cos(a + 0.55) * 48, midY + Math.sin(a + 0.55) * 20);
      ctx.stroke();
      ctx.lineWidth = 1.8;
    }

    // Slow drifting icy frost mist skimming over the frozen ice basin
    for (let m = 0; m < 5; m++) {
      const mp = (t * 0.08 + m * 0.2) % 1;
      const mx = poolX - 160 + mp * 320;
      const my = poolY + Math.sin(t * 0.7 + m * 1.6) * 28;
      ctx.globalAlpha = Math.sin(mp * Math.PI) * 0.28;
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.ellipse(mx, my, 68, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 3. Arctic icy-blue crystalline frost outer vignette
    const frostVig = ctx.createRadialGradient(MAP_W * 0.5, MAP_H * 0.5, MAP_H * 0.26, MAP_W * 0.5, MAP_H * 0.5, MAP_W * 0.62);
    frostVig.addColorStop(0, 'rgba(224, 242, 254, 0)');
    frostVig.addColorStop(0.70, 'rgba(186, 230, 253, 0.14)');
    frostVig.addColorStop(1, 'rgba(56, 189, 248, 0.34)');
    ctx.fillStyle = frostVig;
    ctx.fillRect(0, 0, MAP_W, MAP_H);

    // 4. Whirling blizzard snowflakes & ice crystals across the entire sanctuary map
    for (let i = 0; i < snowCount; i++) {
      const seed = (i + 1) * 97.313;
      const speed = 0.16 + (i % 5) * 0.045;
      const p = (t * speed + (seed % 1)) % 1;
      const sx = (((seed * 23.1) % 1.3) - 0.15 + p * 0.28) * MAP_W + Math.sin(t * 2.2 + i * 1.4) * 20;
      const sy = (p * 1.12 - 0.06) * MAP_H;
      const alpha = Math.sin(p * Math.PI) * (0.65 + (i % 3) * 0.12);
      if (alpha <= 0.05) continue;
      ctx.globalAlpha = alpha;
      const r = i % 6 === 0 ? 3.8 : (i % 3 === 0 ? 2.6 : 1.7);
      ctx.fillStyle = i % 4 === 0 ? '#BAE6FD' : '#FFFFFF';
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
      if (i % 6 === 0) {
        // Subtle 6-point crystal star glint on larger snowflakes
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(sx - 5, sy);
        ctx.lineTo(sx + 5, sy);
        ctx.moveTo(sx, sy - 5);
        ctx.lineTo(sx, sy + 5);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // SACRED MOONLIT BP HEALING TEMPLE ATMOSPHERE (`sanctuaryMode === 'bp_healing'`)
  function drawSanctuaryBpTempleAtmosphere(t) {
    const pScale = getQualityParticleScale();
    const moteCount = Math.max(22, Math.round(42 * pScale));
    const moonX = 0.500 * MAP_W;
    const moonY = 0.120 * MAP_H;
    const daisX = 0.500 * MAP_W;
    const daisY = 0.340 * MAP_H;
    const pulse = 0.90 + Math.sin(t * 1.9) * 0.10;

    ctx.save();
    // 1. Deep midnight-indigo solemn outer vignette
    const vig = ctx.createRadialGradient(MAP_W * 0.5, MAP_H * 0.44, MAP_H * 0.24, MAP_W * 0.5, MAP_H * 0.48, MAP_W * 0.62);
    vig.addColorStop(0, 'rgba(15, 23, 42, 0)');
    vig.addColorStop(0.68, 'rgba(7, 11, 24, 0.28)');
    vig.addColorStop(1, 'rgba(4, 7, 18, 0.68)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, MAP_W, MAP_H);

    // 2. Soft silver moonlight halo around giant moon `(0.50, 0.12)` & luminous shafts onto temple dais `(0.50, 0.34)`
    ctx.globalCompositeOperation = 'screen';
    const moonHalo = ctx.createRadialGradient(moonX, moonY, 18, moonX, moonY, 220 * pulse);
    moonHalo.addColorStop(0, `rgba(226, 238, 255, ${(0.34 * pulse).toFixed(3)})`);
    moonHalo.addColorStop(0.5, `rgba(147, 197, 253, ${(0.14 * pulse).toFixed(3)})`);
    moonHalo.addColorStop(1, 'rgba(147, 197, 253, 0)');
    ctx.fillStyle = moonHalo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 220 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Angled translucent silver moonlight shafts cascading from the giant moon onto the marble dais
    const shaftGrad = ctx.createLinearGradient(moonX, moonY + 45, daisX, daisY + 190);
    shaftGrad.addColorStop(0, `rgba(224, 242, 254, ${(0.18 * pulse).toFixed(3)})`);
    shaftGrad.addColorStop(0.55, `rgba(186, 214, 255, ${(0.09 * pulse).toFixed(3)})`);
    shaftGrad.addColorStop(1, 'rgba(147, 197, 253, 0)');
    ctx.fillStyle = shaftGrad;
    ctx.beginPath();
    ctx.moveTo(moonX - 78, moonY + 35);
    ctx.lineTo(moonX + 78, moonY + 35);
    ctx.lineTo(daisX + 245, daisY + 215);
    ctx.lineTo(daisX - 245, daisY + 215);
    ctx.closePath();
    ctx.fill();

    // Warm silver-amber sanctuary aura ring around the BP Counselor dais `(0.50, 0.34)`
    const daisAura = ctx.createRadialGradient(daisX, daisY, 8, daisX, daisY, 128 * pulse);
    daisAura.addColorStop(0, `rgba(254, 240, 138, ${(0.36 * pulse).toFixed(3)})`);
    daisAura.addColorStop(0.5, `rgba(191, 219, 254, ${(0.18 * pulse).toFixed(3)})`);
    daisAura.addColorStop(1, 'rgba(147, 197, 253, 0)');
    ctx.fillStyle = daisAura;
    ctx.beginPath();
    ctx.ellipse(daisX, daisY + 6, 132 * pulse, 52 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(200, 215, 244, ${(0.55 * pulse).toFixed(3)})`;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([7, 5]);
    ctx.lineDashOffset = -t * 10;
    ctx.beginPath();
    ctx.ellipse(daisX, daisY + 6, 76 * pulse, 28 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 3. Slowly drifting pale silver-blue & warm-amber sacred spirit motes
    for (let i = 0; i < moteCount; i++) {
      const seed = (i + 1) * 113.71;
      const p = (t * (0.065 + (i % 5) * 0.015) + (seed % 1)) % 1;
      const sx = (0.14 + ((seed * 17.9) % 0.72)) * MAP_W + Math.sin(t * 0.75 + i * 1.7) * 20;
      const sy = (0.86 - p * 0.68) * MAP_H;
      const alpha = Math.sin(p * Math.PI) * (0.45 + 0.45 * Math.sin(t * 2.1 + i * 2.3));
      if (alpha <= 0.05) continue;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = i % 3 === 0 ? '#FEF08A' : (i % 3 === 1 ? '#DBEAFE' : '#C7D2FE');
      ctx.beginPath();
      ctx.arc(sx, sy, i % 4 === 0 ? 2.8 : 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // --------------------------------------------------------------------------
  // 7D. SANCTUARY 2-CHOICE ENTRY MODE PICKER + COLLAPSIBLE CORNER SWITCHERS (`top: 62px; right: 62px;`)
  // --------------------------------------------------------------------------
  const SANCTUARY_PICKER_ID = 'oasis-sanctuary-mode-picker';
  const SANCTUARY_CTRL_ID = 'oasis-sanctuary-ctrl';
  let sanctuaryPickerEscListener = null;
  let courtyardCtrlCollapsedMem = false;
  let sanctuaryCtrlCollapsedMem = false;
  let skillGardenCtrlCollapsedMem = false;
  let lastSkillGardenCtrlSig = '';

  function isSkillGardenCtrlCollapsed() {
    try {
      if (typeof localStorage !== 'undefined') {
        const v = localStorage.getItem(SKILL_GARDEN_CTRL_COLLAPSED_KEY);
        if (v === '1' || v === 'true') return true;
        if (v === '0' || v === 'false') return false;
      }
    } catch (_) {}
    return skillGardenCtrlCollapsedMem;
  }

  function setSkillGardenCtrlCollapsed(flag) {
    const next = Boolean(flag);
    skillGardenCtrlCollapsedMem = next;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(SKILL_GARDEN_CTRL_COLLAPSED_KEY, next ? '1' : '0');
      }
    } catch (_) {}
    lastSkillGardenCtrlSig = '';
    syncSkillGardenOverlayUI();
    return next;
  }

  function isCourtyardCtrlCollapsed() {
    try {
      if (typeof localStorage !== 'undefined') {
        const v = localStorage.getItem(COURTYARD_CTRL_COLLAPSED_KEY);
        if (v === '1' || v === 'true') return true;
        if (v === '0' || v === 'false') return false;
      }
    } catch (_) {}
    return courtyardCtrlCollapsedMem;
  }

  function setCourtyardCtrlCollapsed(flag) {
    const next = Boolean(flag);
    courtyardCtrlCollapsedMem = next;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(COURTYARD_CTRL_COLLAPSED_KEY, next ? '1' : '0');
      }
    } catch (_) {}
    lastCourtyardCtrlSig = '';
    syncCourtyardOverlayUI();
    return next;
  }

  function isSanctuaryCtrlCollapsed() {
    try {
      if (typeof localStorage !== 'undefined') {
        const v = localStorage.getItem(SANCTUARY_CTRL_COLLAPSED_KEY);
        if (v === '1' || v === 'true') return true;
        if (v === '0' || v === 'false') return false;
      }
    } catch (_) {}
    return sanctuaryCtrlCollapsedMem;
  }

  function setSanctuaryCtrlCollapsed(flag) {
    const next = Boolean(flag);
    sanctuaryCtrlCollapsedMem = next;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(SANCTUARY_CTRL_COLLAPSED_KEY, next ? '1' : '0');
      }
    } catch (_) {}
    lastSanctuaryCtrlSig = '';
    syncSanctuaryOverlayUI();
    return next;
  }

  function closeSanctuaryModePicker() {
    if (sanctuaryPickerEscListener && typeof window !== 'undefined') {
      window.removeEventListener('keydown', sanctuaryPickerEscListener, true);
      sanctuaryPickerEscListener = null;
    }
    if (typeof document !== 'undefined') {
      const el = document.getElementById(SANCTUARY_PICKER_ID);
      if (el && el.parentNode) el.parentNode.removeChild(el);
    }
    try { syncSanctuaryOverlayUI(); } catch (_) {}
  }

  function isSanctuaryModePickerOpen() {
    return Boolean(typeof document !== 'undefined' && document.getElementById(SANCTUARY_PICKER_ID));
  }

  function openSanctuaryModePicker() {
    if (typeof document === 'undefined' || !document.body) return false;
    closeSanctuaryModePicker();
    const curLang = getSceneLang();
    const treeVis = resolveSanctuaryTreeVisualState();
    const stateTag =
      treeVis === 'withered'
        ? triScene('🔥 当前形态：灰烬燃烧世界', '🔥 Current: Burning Ash State', '🔥 現在：灰燼燃焼モード', curLang)
        : treeVis === 'petrified'
          ? triScene('❄️ 当前形态：冰天雪地（许愿池结冰）', '❄️ Current: Frozen Blizzard State', '❄️ 現在：氷雪モード（泉が凍結）', curLang)
          : triScene('🌿 当前形态：繁茂绿意世界树', '🌿 Current: Thriving World Tree', '🌿 現在：緑豊かな世界樹', curLang);

    const wrap = document.createElement('div');
    wrap.id = SANCTUARY_PICKER_ID;
    wrap.style.cssText = 'position:fixed;inset:0;z-index:10955;background:rgba(15,18,30,0.68);display:flex;align-items:center;justify-content:center;padding:18px;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",system-ui,sans-serif;';
    wrap.innerHTML = [
      `<div role="dialog" aria-label="${triScene('选择世界树或BP治愈神殿模式', 'Choose World Tree or Anonymous BP Mode', '世界樹または匿名BPモードを選択', curLang)}" style="width:min(680px,95vw);background:#FFF8EA;border:3px solid #1E1B18;border-radius:22px;box-shadow:0 10px 0 #1E1B18,0 24px 52px rgba(15,18,30,0.48);padding:20px 22px;color:#1E1B18;">`,
      '  <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;border-bottom:2.5px solid #1E1B18;padding-bottom:12px;margin-bottom:15px;">',
      '    <div>',
      `      <div style="font-size:18px;font-weight:900;">${triScene('🌳 选择你的世界树空间模式', '🌳 Choose Your Sanctuary Space', '🌳 世界樹スペースのモードを選択', curLang)}</div>`,
      `      <div style="font-size:12px;font-weight:700;color:#57534E;margin-top:2px;">${triScene('同一个入口 · 两种沉浸场景，进入后随时可一键切换', 'One gateway · Two spaces, switchable anytime in the top-right corner', '同じ入口から2つの空間へ・右上からいつでも切替可能', curLang)}</div>`,
      '    </div>',
      '    <button type="button" data-sp-close="1" style="background:#FAF0DC;border:2px solid #1E1B18;box-shadow:0 2px 0 #1E1B18;border-radius:10px;padding:5px 11px;font-size:13px;font-weight:900;color:#1E1B18;cursor:pointer;">✕</button>',
      '  </div>',
      '  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;">',
      '    <button type="button" data-sp-choice="tree" style="text-align:left;padding:16px;border-radius:16px;border:2.5px solid #1E1B18;box-shadow:0 5px 0 #1E1B18;background:#FEFCE8;color:#1E1B18;cursor:pointer;display:flex;flex-direction:column;gap:8px;">',
      '      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">',
      `        <span style="font-size:16px;font-weight:900;">${triScene('🌳 世界树 · 心声与公告', '🌳 World Tree · Voices & News', '🌳 世界樹・みんなの声とお知らせ', curLang)}</span>`,
      `        <span style="font-size:11px;font-weight:900;padding:2px 8px;border-radius:999px;background:#DCFCE7;border:1.5px solid #1E1B18;">${triScene('公开匿名心声', 'Public Anon', '公開・匿名', curLang)}</span>`,
      '      </div>',
      `      <div style="font-size:11.5px;font-weight:800;color:#92400E;">${stateTag}</div>`,
      `      <div style="font-size:12.5px;font-weight:700;color:#44403C;line-height:1.5;">${triScene('查看部门世界树实时生态形态、阅读右侧【📢 部门公告】，向许愿池投币匿名发表公开心声。', 'View real-time team ecology, read Dept Announcements, and toss a coin to share anonymous voices.', '世界樹の生態モードや部門のお知らせを確認し、泉にコインを投げて匿名で声を届けられます。', curLang)}</div>`,
      `      <div style="margin-top:4px;font-size:12.5px;font-weight:900;color:#15803D;">${triScene('👉 进入世界树与部门公告 →', '👉 Enter World Tree & Announcements →', '👉 世界樹とお知らせへ入る →', curLang)}</div>`,
      '    </button>',
      '    <button type="button" data-sp-choice="bp_healing" style="text-align:left;padding:16px;border-radius:16px;border:2.5px solid #C8D7F4;box-shadow:0 5px 0 #0B1020;background:#161D2F;color:#F3F6FF;cursor:pointer;display:flex;flex-direction:column;gap:8px;">',
      '      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">',
      `        <span style="font-size:15.5px;font-weight:900;">${triScene('🔒 匿名与 BP 对话', '🔒 Anonymous BP Chat', '🔒 匿名で BP に相談', curLang)}</span>`,
      `        <span style="font-size:11px;font-weight:900;padding:2px 8px;border-radius:999px;background:#263455;border:1.5px solid #93C5FD;color:#DBEAFE;">${triScene('BP 不知道你是谁', 'Zero Identity', '完全匿名・身元不明', curLang)}</span>`,
      '      </div>',
      `      <div style="font-size:11.5px;font-weight:800;color:#FDE68A;">${triScene('🌕 匿名与 BP 对话（BP 不知道你是谁）', '🌕 Moonlit Temple · BP never knows who you are', '🌕 月光の神殿・BPにはあなたが誰か一切分かりません', curLang)}</div>`,
      `      <div style="font-size:12.5px;font-weight:700;color:#CBD5E1;line-height:1.5;">${triScene('切换为仅自己可见的月光古殿，全程零实名记录，安心向暖心 BP 匿名倾诉（BP 不知道你是谁）。', 'Enter a private moonlit sanctuary with zero identity tracking to chat anonymously with BP.', '自分だけが見える静かな月光神殿で、身元記録ゼロで安心してBPに匿名相談できます。', curLang)}</div>`,
      `      <div style="margin-top:4px;font-size:12.5px;font-weight:900;color:#93C5FD;">${triScene('🌙 进入匿名与 BP 对话 →', '🌙 Enter Anonymous BP Chat →', '🌙 匿名 BP 相談へ入る →', curLang)}</div>`,
      '    </button>',
      '  </div>',
      '</div>',
    ].join('');

    wrap.addEventListener('pointerdown', e => e.stopPropagation());
    wrap.addEventListener('click', e => {
      e.stopPropagation();
      if (e.target === wrap || (e.target.closest && e.target.closest('[data-sp-close]'))) {
        closeSanctuaryModePicker();
        return;
      }
      const btn = e.target.closest && e.target.closest('[data-sp-choice]');
      if (!btn) return;
      const choice = btn.getAttribute('data-sp-choice');
      if (choice === 'bp_healing') {
        setOasisSanctuaryMode('bp_healing', { closePicker: true });
      } else {
        setOasisSanctuaryMode('tree', { closePicker: true });
      }
    });

    if (typeof window !== 'undefined') {
      sanctuaryPickerEscListener = ev => {
        if (ev.isComposing || imeComposingNow || ev.keyCode === 229 || isEditableElement(ev.target)) return;
        if (ev.key === 'Escape') {
          ev.preventDefault();
          ev.stopPropagation();
          closeSanctuaryModePicker();
        }
      };
      window.addEventListener('keydown', sanctuaryPickerEscListener, true);
    }

    document.body.appendChild(wrap);
    return true;
  }

  let lastSanctuaryCtrlSig = '';
  function syncSanctuaryOverlayUI() {
    if (typeof document === 'undefined' || !document.body) return;
    const st = getState();
    const curMap = st?.currentMap || 'studio';
    const dlgOpen = Boolean(global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function' && global.OasisDialogue.isOpen());
    const shouldShow = Boolean(curMap === 'sanctuary' && !dlgOpen && !transition.active && !isSanctuaryModePickerOpen());
    let bar = document.getElementById(SANCTUARY_CTRL_ID);

    if (!shouldShow) {
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
      lastSanctuaryCtrlSig = '';
      return;
    }

    const curLang = getSceneLang();
    const collapsed = isSanctuaryCtrlCollapsed();
    const treeVis = resolveSanctuaryTreeVisualState(st);
    const hasOverride = Boolean(typeof global.__oasisTreeVisualOverride === 'string' && global.__oasisTreeVisualOverride);
    const sig = `${sanctuaryMode}|${treeVis}|${hasOverride ? 1 : 0}|${curLang}|${collapsed ? 1 : 0}`;
    if (bar && lastSanctuaryCtrlSig === sig) return;
    lastSanctuaryCtrlSig = sig;

    if (!bar) {
      bar = document.createElement('div');
      bar.id = SANCTUARY_CTRL_ID;
      bar.addEventListener('pointerdown', e => e.stopPropagation());
      bar.addEventListener('click', e => {
        e.stopPropagation();
        const btn = e.target && e.target.closest ? e.target.closest('[data-sanc-act]') : null;
        if (!btn) return;
        const act = btn.getAttribute('data-sanc-act');
        if (act === 'collapse') {
          setSanctuaryCtrlCollapsed(true);
        } else if (act === 'expand') {
          setSanctuaryCtrlCollapsed(false);
        } else if (act === 'tree-state') {
          const val = btn.getAttribute('data-val');
          setOasisTreeVisualState(val === 'auto' ? null : val);
        } else if (act === 'to-bp') {
          setOasisSanctuaryMode('bp_healing', { closePicker: true });
        } else if (act === 'to-tree') {
          setOasisSanctuaryMode('tree', { closePicker: true });
        } else if (act === 'bp-chat') {
          if (global.OasisDialogue && typeof global.OasisDialogue.openWorldTreeDialogue === 'function') {
            global.OasisDialogue.openWorldTreeDialogue({ initialTab: 'compose', privateMode: true, bpHealingMode: true });
          }
        } else if (act === 'open-picker') {
          openSanctuaryModePicker();
        }
      });
      document.body.appendChild(bar);
    }

    const collapseTxt = triScene('收起 ▲', 'Collapse ▲', '折りたたむ ▲', curLang);
    if (collapsed) {
      const pillLabel = sanctuaryMode === 'bp_healing'
        ? triScene('🔒 匿名与 BP 对话 · 展开 ▾', '🔒 Anon BP Sanctuary ▾', '🔒 匿名 BP 神殿 ▾', curLang)
        : triScene('🌳 世界树与匿名 BP · 展开 ▾', '🌳 World Tree & BP ▾', '🌳 世界樹 & 匿名BP ▾', curLang);
      const isBp = sanctuaryMode === 'bp_healing';
      bar.style.cssText = `position:fixed;top:62px;right:104px;z-index:46;height:30px;max-height:32px;display:inline-flex;align-items:center;background:${isBp ? '#161D2F' : '#FFF8EA'};border:2px solid ${isBp ? '#C8D7F4' : '#1E1B18'};border-radius:999px;box-shadow:0 3px 0 ${isBp ? '#090D1A' : '#1E1B18'},0 8px 18px rgba(15,18,30,0.22);padding:0 12px;color:${isBp ? '#F3F6FF' : '#1E1B18'};font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",system-ui,sans-serif;user-select:none;`;
      bar.innerHTML = `<button type="button" data-sanc-act="expand" style="appearance:none;background:transparent;border:none;padding:0;margin:0;height:28px;line-height:28px;font-size:11.5px;font-weight:900;color:inherit;cursor:pointer;white-space:nowrap;">${pillLabel}</button>`;
      return;
    }

    if (sanctuaryMode === 'bp_healing') {
      bar.style.cssText = 'position:fixed;top:62px;right:104px;z-index:46;background:#161D2F;border:2.5px solid #C8D7F4;border-radius:16px;box-shadow:0 5px 0 #090D1A,0 12px 26px rgba(4,7,18,0.45);padding:9px 11px;color:#F3F6FF;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",system-ui,sans-serif;display:flex;flex-direction:column;gap:7px;max-width:320px;user-select:none;';
      bar.innerHTML = [
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11.5px;font-weight:900;color:#DBEAFE;">',
        `  <span>${triScene('🔒 匿名与 BP 对话（BP 不知道你是谁）', '🔒 Anonymous BP (BP never knows who you are)', '🔒 匿名で BP に相談（誰かは分かりません）', curLang)}</span>`,
        `  <button type="button" data-sanc-act="collapse" style="appearance:none;background:#263455;border:1.5px solid #93C5FD;border-radius:7px;padding:2px 7px;font-size:10px;font-weight:900;color:#DBEAFE;cursor:pointer;white-space:nowrap;">${collapseTxt}</button>`,
        '</div>',
        '<div style="display:flex;flex-wrap:wrap;gap:6px;">',
        `  <button type="button" data-sanc-act="bp-chat" style="appearance:none;background:#FEF08A;border:2px solid #1E1B18;box-shadow:0 2px 0 #090D1A;border-radius:10px;padding:5px 10px;font-size:11.5px;font-weight:900;color:#1E1B18;cursor:pointer;">${triScene('💬 匿名与 BP 聊一聊', '💬 Chat Anonymously', '💬 匿名で相談する', curLang)}</button>`,
        `  <button type="button" data-sanc-act="to-tree" style="appearance:none;background:#263455;border:1.5px solid #93C5FD;border-radius:10px;padding:5px 10px;font-size:11.5px;font-weight:900;color:#F3F6FF;cursor:pointer;">${triScene('🌳 切回世界树 & 公告', '🌳 Back to World Tree', '🌳 世界樹 & お知らせへ', curLang)}</button>`,
        '</div>',
      ].join('');
    } else {
      const stateBanner =
        treeVis === 'withered'
          ? { text: triScene('🔥 焦烬燃烧状态（亟需倾听）', '🔥 Burning Ash State', '🔥 灰燼燃焼モード', curLang), bg: '#FEE2E2', col: '#991B1B' }
          : treeVis === 'petrified'
            ? { text: triScene('❄️ 冰封雪地状态（许愿池已结冰）', '❄️ Frozen Blizzard State', '❄️ 氷雪凍結モード', curLang), bg: '#E0F2FE', col: '#075985' }
            : { text: triScene('🌿 繁茂绿意状态（星光充沛）', '🌿 Thriving World Tree', '🌿 緑豊かな世界樹', curLang), bg: '#DCFCE7', col: '#166534' };
      const mkBtn = (val, lbl, activeBg) => {
        const isAct = treeVis === val;
        return `<button type="button" data-sanc-act="tree-state" data-val="${val}" style="appearance:none;background:${isAct ? activeBg : '#FFFDF7'};border:${isAct ? '2px solid #1E1B18' : '1.5px solid #78716C'};box-shadow:${isAct ? '0 2px 0 #1E1B18' : 'none'};border-radius:9px;padding:4px 8px;font-size:11px;font-weight:900;color:#1E1B18;cursor:pointer;">${lbl}</button>`;
      };
      bar.style.cssText = 'position:fixed;top:62px;right:104px;z-index:46;background:#FFF8EA;border:2.5px solid #1E1B18;border-radius:16px;box-shadow:0 5px 0 #1E1B18,0 12px 24px rgba(30,27,24,0.22);padding:9px 11px;color:#1E1B18;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",system-ui,sans-serif;display:flex;flex-direction:column;gap:7px;max-width:325px;user-select:none;';
      bar.innerHTML = [
        `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;font-weight:900;padding:4px 8px;border-radius:8px;border:1.5px solid #1E1B18;background:${stateBanner.bg};color:${stateBanner.col};"><span>${stateBanner.text}</span><button type="button" data-sanc-act="collapse" style="appearance:none;background:#FFFDF7;border:1.5px solid #1E1B18;border-radius:7px;padding:2px 7px;font-size:10px;font-weight:900;color:#1E1B18;cursor:pointer;white-space:nowrap;">${collapseTxt}</button></div>`,
        '<div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;">',
        `  ${mkBtn('thriving', triScene('🌿 繁茂', '🌿 Thriving', '🌿 繁茂', curLang), '#BBF7D0')}`,
        `  ${mkBtn('withered', triScene('🔥 灰烬燃烧', '🔥 Burning Ash', '🔥 灰燼', curLang), '#FECACA')}`,
        `  ${mkBtn('petrified', triScene('❄️ 冰天雪地', '❄️ Frozen', '❄️ 氷雪', curLang), '#BAE6FD')}`,
        hasOverride ? `  <button type="button" data-sanc-act="tree-state" data-val="auto" style="appearance:none;background:#FAF0DC;border:1.5px solid #1E1B18;border-radius:9px;padding:4px 7px;font-size:10.5px;font-weight:900;color:#1E1B18;cursor:pointer;">${triScene('🔄 真实', '🔄 Live', '🔄 自動', curLang)}</button>` : '',
        '</div>',
        `<button type="button" data-sanc-act="to-bp" style="appearance:none;background:#161D2F;border:2px solid #1E1B18;box-shadow:0 2px 0 #1E1B18;border-radius:10px;padding:6px 10px;font-size:11.5px;font-weight:900;color:#F3F6FF;cursor:pointer;text-align:center;">${triScene('🔒 匿名与 BP 对话（BP 不知道你是谁）', '🔒 Anonymous BP Chat (BP never knows who you are)', '🔒 匿名で BP に相談（誰かは分かりません）', curLang)}</button>`,
      ].join('');
    }
  }

  let lastCourtyardCtrlSig = '';
  function syncCourtyardOverlayUI() {
    if (typeof document === 'undefined' || !document.body) return;
    const st = getState();
    const curMap = st?.currentMap || 'studio';
    const dlgOpen = Boolean(
      (global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function' && global.OasisDialogue.isOpen()) ||
      isCourtyardMomentsOpen() ||
      (global.OasisCourtyardCameos && typeof global.OasisCourtyardCameos.isOpen === 'function' && global.OasisCourtyardCameos.isOpen()) ||
      (global.OasisBgmEngine && typeof global.OasisBgmEngine.isJukeboxModalOpen === 'function' && global.OasisBgmEngine.isJukeboxModalOpen())
    );
    const shouldShow = Boolean(curMap === 'courtyard' && !dlgOpen && !transition.active);
    let bar = document.getElementById(COURTYARD_CTRL_ID);

    if (!shouldShow) {
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
      lastCourtyardCtrlSig = '';
      return;
    }

    const ct = getCourtyardThemeMeta(null, st);
    const curLang = getSceneLang();
    const collapsed = isCourtyardCtrlCollapsed();
    const stats = global.OasisCourtyardMoments?.getFeedStats?.() || { total: 6 };
    const activeCameo = global.OasisCourtyardCameos?.getActiveCameoForWing?.(ct.id) || null;
    const sig = `${ct.id}|${curLang}|${stats.total}|${activeCameo ? activeCameo.id : ''}|${collapsed ? 1 : 0}`;
    if (bar && lastCourtyardCtrlSig === sig) {
      const wantDisp = collapsed ? 'inline-flex' : 'flex';
      if (bar.style.display !== wantDisp) bar.style.display = wantDisp;
      return;
    }
    lastCourtyardCtrlSig = sig;

    if (!bar) {
      bar = document.createElement('div');
      bar.id = COURTYARD_CTRL_ID;
      bar.addEventListener('pointerdown', e => e.stopPropagation());
      bar.addEventListener('click', e => {
        e.stopPropagation();
        const btn = e.target && e.target.closest ? e.target.closest('[data-ct-act]') : null;
        if (!btn) return;
        const act = btn.getAttribute('data-ct-act');
        if (act === 'collapse') {
          setCourtyardCtrlCollapsed(true);
        } else if (act === 'expand') {
          setCourtyardCtrlCollapsed(false);
        } else if (act === 'switch-wing') {
          const w = btn.getAttribute('data-wing');
          if (w) setCountryWing(w);
        } else if (act === 'open-board') {
          if (global.OasisCourtyardMoments && typeof global.OasisCourtyardMoments.open === 'function') {
            global.OasisCourtyardMoments.open({ wing: getCountryWingMeta(null, getState()).id });
          }
        } else if (act === 'open-jukebox') {
          const wId = getCountryWingMeta(null, getState()).id;
          if (global.OasisBgmEngine && typeof global.OasisBgmEngine.openVinylJukeboxModal === 'function') {
            global.OasisBgmEngine.openVinylJukeboxModal(wId);
          } else if (global.OasisBgmEngine && typeof global.OasisBgmEngine.openJukeboxModal === 'function') {
            global.OasisBgmEngine.openJukeboxModal(wId);
          }
        } else if (act === 'open-cameo') {
          if (global.OasisCourtyardCameos && typeof global.OasisCourtyardCameos.openDialogue === 'function') {
            global.OasisCourtyardCameos.openDialogue(getCountryWingMeta(null, getState()).id);
          }
        } else if (act === 'back-studio') {
          switchScene('studio', { x: 0.145, y: 0.520 }, { viaPortal: true, force: true });
        }
      });
      document.body.appendChild(bar);
    }

    if (collapsed) {
      const collapsedPillTxt = curLang === 'en'
        ? `${ct.pillShortEn || '🌸 Sakura Courtyard'} ▾`
        : (curLang === 'ja'
          ? `${ct.pillShortJa || '🌸 桜の庭園'} ▾`
          : `${ct.pillShortZh || '🌸 樱花庭院'} · 展开 ▾`);
      bar.style.cssText = 'position:fixed;top:62px;right:104px;z-index:46;height:30px;max-height:32px;display:inline-flex;align-items:center;background:#FFF8EA;border:2px solid #1E1B18;border-radius:999px;box-shadow:0 3px 0 #1E1B18,0 8px 18px rgba(30,27,24,0.20);padding:0 12px;color:#1E1B18;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",system-ui,sans-serif;user-select:none;';
      bar.innerHTML = `<button type="button" data-ct-act="expand" style="appearance:none;background:transparent;border:none;padding:0;margin:0;height:28px;line-height:28px;font-size:11.5px;font-weight:900;color:#1E1B18;cursor:pointer;white-space:nowrap;">${collapsedPillTxt}</button>`;
      return;
    }

    const titleTxt = triScene(ct.shortZh, ct.shortEn, ct.shortJa, curLang);
    const collapseLbl = triScene('收起 ▲', 'Collapse ▲', '折りたたむ ▲', curLang);
    const openLbl = triScene(
      `📸 逛朋友圈 (${stats.total})`,
      `📸 Moments (${stats.total})`,
      `📸 匿名掲示板 (${stats.total})`,
      curLang
    );
    const jukeboxLbl = triScene('🎵 点歌', '🎵 Jukebox', '🎵 選曲', curLang);
    const cameoDispName = activeCameo
      ? ((global.OasisCourtyardCameos && typeof global.OasisCourtyardCameos.getCameoDisplayName === 'function')
        ? global.OasisCourtyardCameos.getCameoDisplayName(activeCameo, curLang)
        : triScene(activeCameo.nameZh, activeCameo.nameEn, activeCameo.nameJa || activeCameo.nameEn, curLang))
      : '';
    const cameoLbl = activeCameo
      ? triScene(
        `✨ 今日彩蛋：${cameoDispName} · 对话/放大招`,
        `✨ Talk to ${cameoDispName} / Ultimate`,
        `✨ 今日の目玉：${cameoDispName}・会話/必殺技`,
        curLang
      )
      : '';
    const backLbl = triScene('🏢 回工区', '🏢 Office', '🏢 オフィスへ', curLang);
    const mkWingBtn = (id, lbl, activeBg) => {
      const isAct = ct.id === id;
      return `<button type="button" data-ct-act="switch-wing" data-wing="${id}" style="appearance:none;background:${isAct ? activeBg : '#FFFDF7'};border:${isAct ? '2px solid #1E1B18' : '1.5px solid #78716C'};box-shadow:${isAct ? '0 2px 0 #1E1B18' : 'none'};border-radius:9px;padding:4px 8px;font-size:11px;font-weight:900;color:#1E1B18;cursor:pointer;">${lbl}</button>`;
    };

    bar.style.cssText = 'position:fixed;top:62px;right:104px;z-index:46;background:#FFF8EA;border:2.5px solid #1E1B18;border-radius:16px;box-shadow:0 5px 0 #1E1B18,0 12px 24px rgba(30,27,24,0.22);padding:9px 11px;color:#1E1B18;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",system-ui,sans-serif;display:flex;flex-direction:column;gap:7px;max-width:336px;user-select:none;';
    bar.innerHTML = [
      `<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:11.5px;font-weight:900;padding:4px 8px;border-radius:8px;border:1.5px solid #1E1B18;background:#FEF3C7;color:#78350F;"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${titleTxt}</span><span style="display:inline-flex;align-items:center;gap:4px;flex-shrink:0;"><button type="button" data-ct-act="back-studio" style="appearance:none;background:#FFFDF7;border:1.5px solid #1E1B18;border-radius:7px;padding:2px 6px;font-size:10px;font-weight:900;color:#1E1B18;cursor:pointer;">${backLbl}</button><button type="button" data-ct-act="collapse" style="appearance:none;background:#FFFDF7;border:1.5px solid #1E1B18;border-radius:7px;padding:2px 6px;font-size:10px;font-weight:900;color:#1E1B18;cursor:pointer;">${collapseLbl}</button></span></div>`,
      '<div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;">',
      `  ${mkWingBtn('jp', triScene('🇯🇵 樱花', '🇯🇵 Sakura', '🇯🇵 桜庭園', curLang), '#FBCFE8')}`,
      `  ${mkWingBtn('cn', triScene('🇨🇳 水墨', '🇨🇳 Ink-Wash', '🇨🇳 水墨庭園', curLang), '#99F6E4')}`,
      `  ${mkWingBtn('sg', triScene('🇸🇬 狮城', '🇸🇬 Merlion', '🇸🇬 獅城庭園', curLang), '#A7F3D0')}`,
      `  ${mkWingBtn('us', triScene('🇺🇸 落日', '🇺🇸 Sunset', '🇺🇸 夕日庭園', curLang), '#FED7AA')}`,
      '</div>',
      '<div style="display:grid;grid-template-columns:1fr auto;gap:6px;align-items:stretch;">',
      `  <button type="button" data-ct-act="open-board" style="appearance:none;background:#FDE047;border:2px solid #1E1B18;box-shadow:0 2px 0 #1E1B18;border-radius:10px;padding:6px 9px;font-size:11.5px;font-weight:900;color:#1E1B18;cursor:pointer;text-align:center;">${openLbl}</button>`,
      `  <button type="button" data-ct-act="open-jukebox" style="appearance:none;background:#FED7AA;border:2px solid #1E1B18;box-shadow:0 2px 0 #1E1B18;border-radius:10px;padding:6px 10px;font-size:11.5px;font-weight:900;color:#7C2D12;cursor:pointer;white-space:nowrap;">${jukeboxLbl}</button>`,
      '</div>',
      cameoLbl ? `<button type="button" data-ct-act="open-cameo" style="appearance:none;background:#E0F2FE;border:2px solid #1E1B18;box-shadow:0 2px 0 #1E1B18;border-radius:10px;padding:6px 10px;font-size:11.5px;font-weight:900;color:#0C4A6E;cursor:pointer;text-align:center;">${cameoLbl}</button>` : '',
    ].join('');
  }

  // v33.5 Compact Top-Right Anonymous Skill Garden Control Card (`#oasis-skill-garden-ctrl`, right:104px; top:58px — ZERO overlap with `[🦊 宠物]`!)
  function syncSkillGardenOverlayUI() {
    if (typeof document === 'undefined' || !document.body) return;
    const ds = getDS();
    const st = getState();
    const curMap = st?.currentMap || 'studio';
    const dlgOpen = Boolean(
      (global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function' && global.OasisDialogue.isOpen()) ||
      isCourtyardMomentsOpen()
    );
    const shouldShow = Boolean((curMap === 'workshop' || curMap === 'neighbor') && !dlgOpen && !transition.active);
    let bar = document.getElementById(SKILL_GARDEN_CTRL_ID);

    if (!shouldShow) {
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
      lastSkillGardenCtrlSig = '';
      return;
    }

    const zone = getActiveSkillGardenZone(ds, st);
    const curLang = getSceneLang(ds);
    const collapsed = isSkillGardenCtrlCollapsed();
    const sig = `${curMap}|${zone.zoneKey}|${curLang}|${collapsed ? 1 : 0}`;
    if (bar && lastSkillGardenCtrlSig === sig) {
      const wantDisp = collapsed ? 'inline-flex' : 'flex';
      if (bar.style.display !== wantDisp) bar.style.display = wantDisp;
      return;
    }
    lastSkillGardenCtrlSig = sig;

    if (!bar) {
      bar = document.createElement('div');
      bar.id = SKILL_GARDEN_CTRL_ID;
      bar.addEventListener('pointerdown', e => e.stopPropagation());
      bar.addEventListener('click', e => {
        e.stopPropagation();
        const btn = e.target && e.target.closest ? e.target.closest('[data-sg-act]') : null;
        if (!btn) return;
        const act = btn.getAttribute('data-sg-act');
        const zNow = getActiveSkillGardenZone(getDS(), getState());
        if (act === 'collapse') {
          setSkillGardenCtrlCollapsed(true);
        } else if (act === 'expand') {
          setSkillGardenCtrlCollapsed(false);
        } else if (act === 'back-studio') {
          switchScene('studio', null, { viaPortal: false, sitAtOwnDesk: true, force: true });
        } else if (act === 'back-skill-plaza') {
          switchScene('skill_plaza', { x: 0.330, y: 0.780 }, { viaPortal: true, force: true });
        } else if (act === 'switch-role') {
          const rId = btn.getAttribute('data-role-zone');
          if (rId) enterSkillGarden(rId, zNow.gardenMap, { viaPortal: false });
        } else if (act === 'switch-map') {
          const mId = btn.getAttribute('data-garden-map');
          if (mId) enterSkillGarden(zNow.roleZone, mId, { viaPortal: false });
        }
      });
      document.body.appendChild(bar);
    }

    const headerZoneTxt = curLang === 'en'
      ? `${zone.roleMeta.icon} ${zone.roleMeta.shortZh || zone.roleMeta.labelEn} · ${zone.mapMeta.shortEn}`
      : (curLang === 'ja'
        ? `${zone.roleMeta.icon} ${zone.roleMeta.shortZh || zone.roleMeta.labelJa} · ${zone.mapMeta.shortJa}`
        : `${zone.roleMeta.icon} ${zone.roleMeta.shortZh} · ${zone.mapMeta.shortZh}`);
    const backStudioLbl = triScene('🏢 回我的工区', '🏢 My Office', '🏢 オフィスへ', curLang);

    if (collapsed) {
      const expandTxt = curLang === 'en'
        ? `${headerZoneTxt} ▾`
        : (curLang === 'ja' ? `${headerZoneTxt} ▾` : `${headerZoneTxt} · 展开 ▾`);
      bar.style.cssText = 'position:fixed;top:58px;right:104px;z-index:46;height:30px;max-height:32px;display:inline-flex;align-items:center;gap:6px;background:#FFF8EA;border:2px solid #1E1B18;border-radius:999px;box-shadow:0 3px 0 #1E1B18,0 8px 18px rgba(30,27,24,0.20);padding:0 6px 0 12px;color:#1E1B18;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",system-ui,sans-serif;user-select:none;';
      bar.innerHTML = `<button type="button" data-sg-act="expand" style="appearance:none;background:transparent;border:none;padding:0;margin:0;height:28px;line-height:28px;font-size:11.5px;font-weight:900;color:#1E1B18;cursor:pointer;white-space:nowrap;">${escHtmlScene(expandTxt)}</button><button type="button" data-sg-act="back-studio" style="appearance:none;background:#FEF08A;border:1.5px solid #1E1B18;border-radius:999px;padding:2px 8px;font-size:10.5px;font-weight:900;color:#1E1B18;cursor:pointer;white-space:nowrap;">${backStudioLbl}</button>`;
      return;
    }

    const backPlazaLbl = triScene('🌾 回菜园广场', '🌾 Skill Plaza', '🌾 菜園広場へ', curLang);
    const collapseLbl = triScene('收起 ▲', 'Hide ▲', '閉じる ▲', curLang);
    const mkRoleBtn = (id, lbl, activeBg) => {
      const isAct = zone.roleZone === id;
      return `<button type="button" data-sg-act="switch-role" data-role-zone="${id}" style="appearance:none;background:${isAct ? activeBg : '#FFFDF7'};border:${isAct ? '2px solid #1E1B18' : '1.5px solid #78716C'};box-shadow:${isAct ? '0 2px 0 #1E1B18' : 'none'};border-radius:9px;padding:4px 8px;font-size:11px;font-weight:900;color:#1E1B18;cursor:pointer;white-space:nowrap;">${lbl}</button>`;
    };
    const mkMapBtn = (id, lbl, activeBg) => {
      const isAct = zone.gardenMap === id;
      return `<button type="button" data-sg-act="switch-map" data-garden-map="${id}" style="appearance:none;background:${isAct ? activeBg : '#FFFDF7'};border:${isAct ? '2px solid #1E1B18' : '1.5px solid #78716C'};box-shadow:${isAct ? '0 2px 0 #1E1B18' : 'none'};border-radius:9px;padding:4px 7px;font-size:11px;font-weight:900;color:#1E1B18;cursor:pointer;white-space:nowrap;">${lbl}</button>`;
    };

    bar.style.cssText = 'position:fixed;top:58px;right:104px;z-index:46;background:#FFF8EA;border:2.5px solid #1E1B18;border-radius:16px;box-shadow:0 5px 0 #1E1B18,0 12px 24px rgba(30,27,24,0.22);padding:8px 10px;color:#1E1B18;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",system-ui,sans-serif;display:flex;flex-direction:column;gap:6px;max-width:440px;user-select:none;';
    bar.innerHTML = [
      `<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:11.5px;font-weight:900;padding:4px 8px;border-radius:8px;border:1.5px solid #1E1B18;background:#FEF3C7;color:#78350F;"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escHtmlScene(headerZoneTxt)}</span><span style="display:inline-flex;align-items:center;gap:4px;flex-shrink:0;"><button type="button" data-sg-act="back-studio" style="appearance:none;background:#FEF08A;border:1.5px solid #1E1B18;border-radius:7px;padding:2px 7px;font-size:10.5px;font-weight:900;color:#1E1B18;cursor:pointer;white-space:nowrap;box-shadow:0 1px 0 #1E1B18;">${backStudioLbl}</button><button type="button" data-sg-act="back-skill-plaza" style="appearance:none;background:#FFFDF7;border:1.5px solid #1E1B18;border-radius:7px;padding:2px 6px;font-size:10px;font-weight:900;color:#1E1B18;cursor:pointer;white-space:nowrap;">${backPlazaLbl}</button><button type="button" data-sg-act="collapse" style="appearance:none;background:#FFFDF7;border:1.5px solid #1E1B18;border-radius:7px;padding:2px 6px;font-size:10px;font-weight:900;color:#1E1B18;cursor:pointer;white-space:nowrap;">${collapseLbl}</button></span></div>`,
      '<div style="display:flex;flex-wrap:wrap;gap:4px;align-items:center;">',
      `  ${mkRoleBtn('synclub',  '🤖 SynClub',  '#99F6E4')}`,
      `  ${mkRoleBtn('gravity',  '🌌 Gravity',  '#C7D2FE')}`,
      `  ${mkRoleBtn('mediago',  '📣 MediaGo',  '#FDE68A')}`,
      `  ${mkRoleBtn('inapp',    '📱 InApp',    '#BAE6FD')}`,
      `  ${mkRoleBtn('facemoji', '🎭 Facemoji', '#FBCFE8')}`,
      `  ${mkRoleBtn('simeji',   '🍄 Simeji',   '#FED7AA')}`,
      `  ${mkRoleBtn('voiskey',  '🎙️ Voiskey',  '#DDD6FE')}`,
      '</div>',
      '<div style="display:flex;flex-wrap:wrap;gap:4px;align-items:center;">',
      `  ${mkMapBtn('cn', triScene('🇨🇳 青绿梯田', '🇨🇳 Emerald', '🇨🇳 青緑梯田', curLang), '#A7F3D0')}`,
      `  ${mkMapBtn('us', triScene('🇺🇸 阳光果庄', '🇺🇸 Orchard', '🇺🇸 陽光果樹', curLang), '#FED7AA')}`,
      `  ${mkMapBtn('sg', triScene('🇸🇬 热带花田', '🇸🇬 Tropical', '🇸🇬 熱帯花畑', curLang), '#BBF7D0')}`,
      `  ${mkMapBtn('jp', triScene('🇯🇵 樱木森田', '🇯🇵 Sakura', '🇯🇵 桜木森田', curLang), '#FBCFE8')}`,
      '</div>',
    ].join('');
  }

  // Bespoke 60/120fps atmospheric particle overlays spanning the full 2200x1240 Country Courtyards
  function drawCourtyardAtmosphere(dt, t, st) {
    const ct = getCourtyardThemeMeta(null, st);
    const curW = getMapWorldWidth('courtyard');
    const curH = getMapWorldHeight('courtyard');
    ctx.save();
    if (ct.vfxType === 'sakura_petals') {
      // Drifting Japanese cherry blossom petals + gentle sunlit shimmer across full 2200x1240 estate
      for (let i = 0; i < 48; i++) {
        const seed = i * 37.3;
        const px = ((seed * 53 + t * (32 + (i % 5) * 8) + Math.sin(t * 1.4 + i) * 42) % (curW + 100)) - 50;
        const py = ((seed * 37 + t * (26 + (i % 4) * 9)) % (curH + 80)) - 40;
        const rot = t * (1.2 + (i % 3) * 0.5) + seed;
        const rx = 4.5 + (i % 3) * 1.4;
        const ry = 2.6 + (i % 2) * 0.9;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(rot);
        ctx.globalAlpha = 0.58 + Math.sin(t * 2.2 + i) * 0.25;
        ctx.fillStyle = i % 3 === 0 ? '#F9A8D4' : (i % 3 === 1 ? '#FBCFE8' : '#FFE4E6');
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (ct.vfxType === 'ink_mist') {
      // Drifting Chinese ink-wash mountain mist wisps + warm amber lantern fireflies across 2200x1240 garden
      for (let i = 0; i < 6; i++) {
        const mx = ((i * 420 + t * (16 + i * 3)) % (curW + 520)) - 260;
        const my = curH * (0.12 + (i % 3) * 0.08);
        const grad = ctx.createRadialGradient(mx, my, 14, mx, my, 240);
        grad.addColorStop(0, 'rgba(240, 253, 250, 0.22)');
        grad.addColorStop(1, 'rgba(240, 253, 250, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(mx, my, 260, 68, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 24; i++) {
        const fx = curW * (0.10 + ((i * 0.137 + Math.sin(t * 0.4 + i) * 0.03) % 0.80));
        const fy = curH * (0.18 + ((i * 0.193 + Math.cos(t * 0.5 + i) * 0.03) % 0.68));
        ctx.globalAlpha = 0.35 + Math.sin(t * 2.4 + i * 1.7) * 0.30;
        ctx.fillStyle = i % 2 === 0 ? '#FDE68A' : '#99F6E4';
        ctx.beginPath();
        ctx.arc(fx, fy, 2.6 + (i % 2), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (ct.vfxType === 'merlion_spray') {
      // Sparkling Merlion lagoon water droplets (spouting around `0.375, 0.44..0.52`) + tropical fireflies
      for (let i = 0; i < 24; i++) {
        const phase = (t * 0.95 + i * 0.042) % 1;
        const sx = curW * (0.372 + phase * 0.105) + Math.sin(i * 3.1) * 6;
        const sy = curH * (0.415 + phase * phase * 0.165) - Math.sin(phase * Math.PI) * 24;
        ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.78;
        ctx.fillStyle = i % 3 === 0 ? '#FFFFFF' : '#BAE6FD';
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2 + (i % 2) * 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 22; i++) {
        const fx = curW * (0.08 + ((i * 0.173 + Math.sin(t * 0.6 + i) * 0.04) % 0.84));
        const fy = curH * (0.16 + ((i * 0.141 + Math.cos(t * 0.5 + i) * 0.04) % 0.72));
        ctx.globalAlpha = 0.38 + Math.sin(t * 3.1 + i) * 0.34;
        ctx.fillStyle = i % 2 === 0 ? '#FEF08A' : '#6EE7B7';
        ctx.beginPath();
        ctx.arc(fx, fy, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // California Golden-Hour Sunset sun-motes + gentle glowing firepit embers (`0.180, 0.775`)
      for (let i = 0; i < 18; i++) {
        const phase = (t * 0.7 + i * 0.056) % 1;
        const ex = curW * 0.180 + Math.sin(t * 3.2 + i * 1.9) * 32;
        const ey = curH * 0.775 - phase * 155;
        ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.85;
        ctx.fillStyle = i % 2 === 0 ? '#FDBA74' : '#FEF08A';
        ctx.beginPath();
        ctx.arc(ex, ey, 2.4 + (1 - phase) * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 26; i++) {
        const gx = ((i * 197 + t * 18) % curW);
        const gy = curH * (0.10 + ((i * 0.13) % 0.58)) + Math.sin(t * 1.1 + i) * 12;
        ctx.globalAlpha = 0.28 + Math.sin(t * 2.0 + i * 1.3) * 0.22;
        ctx.fillStyle = i % 2 === 0 ? '#FED7AA' : '#FDE047';
        ctx.beginPath();
        ctx.arc(gx, gy, 3.2 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // v32.1 Sacred World Tree Wishing Pool Shimmer + Extreme Ash / Blizzard Support
  function drawSanctuaryWorldTree(dt, t, st, ds) {
    if (sanctuaryMode === 'bp_healing') return;
    const treeVis = resolveSanctuaryTreeVisualState(st);
    if (treeVis === 'withered' || treeVis === 'petrified') {
      // Extreme world effects (burning lava basin / frozen ice pool) are rendered in full-world overlay layer!
      drawWorldTreeCoinTosses(dt, t);
      return;
    }

    const px = 0.500 * MAP_W;
    const py = 0.588 * MAP_H;
    const pulse = 0.90 + Math.sin(t * 2.4) * 0.10;

    // 1. Lush turquoise-gold wishing pool water shimmer rings (`thriving` state)
    ctx.save();
    const poolGlow = ctx.createRadialGradient(px, py, 10, px, py, 138 * pulse);
    const glowTint = '103, 232, 249';
    poolGlow.addColorStop(0, `rgba(${glowTint}, ${(0.24 * pulse).toFixed(3)})`);
    poolGlow.addColorStop(0.55, `rgba(253, 224, 71, ${(0.10 * pulse).toFixed(3)})`);
    poolGlow.addColorStop(1, `rgba(${glowTint}, 0)`);
    ctx.fillStyle = poolGlow;
    ctx.beginPath();
    ctx.ellipse(px, py, 136 * pulse, 64 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    // Gentle ambient concentric wishing-pool surface ripples
    for (let r = 0; r < 2; r++) {
      const rp = (t * 0.28 + r * 0.5) % 1;
      ctx.globalAlpha = Math.sin(rp * Math.PI) * 0.52;
      ctx.strokeStyle = r === 0 ? '#A5F3FC' : '#FEF08A';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(px, py, 24 + rp * 82, 11 + rp * 36, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 2. Soft rising golden starlight / pollen motes drifting up into the painted Sacred World Tree canopy
    const moteCnt = getQualityParticleScale() <= 0.55 ? 8 : 16;
    for (let i = 0; i < moteCnt; i++) {
      const p = (t * (0.14 + (i % 4) * 0.03) + i / moteCnt) % 1;
      const mx = px + Math.sin(t * 1.1 + i * 2.1) * (110 + (i % 3) * 40);
      const my = (0.64 - p * 0.52) * MAP_H;
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.85;
      ctx.fillStyle = i % 3 === 0 ? '#FEF08A' : (i % 3 === 1 ? '#67E8F9' : '#86EFAC');
      ctx.beginPath();
      ctx.arc(mx, my, 2.0 + (i % 3) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 3. Active Spinning Gold Coin-Toss Arcs & Wishing Pool Splash Ripples!
    drawWorldTreeCoinTosses(dt, t);

    const shield = ds.getSgShieldStatus();
    if (!global.DioramaVFX && (st.treeMode === 'night' || shield.isProtectedHour)) {
      ctx.save();
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.52)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -t * 12;
      ctx.beginPath();
      ctx.arc(px, py - 110, 225, Math.PI * 1.04, Math.PI * 1.96, false);
      ctx.stroke();
      ctx.restore();
    }
  }

  // --------------------------------------------------------------------------
  // 8. SIMULATION UPDATE & 60FPS CAMERA-FOLLOW DIORAMA RENDER LOOP
  // --------------------------------------------------------------------------
  function advanceAlongWaypoints(entityObj, moveDist, mapId, isAstral) {
    let rem = moveDist;
    let moved = false;
    const xScale = getMapWorldWidth(mapId) / MAP_W;
    const yScale = getMapWorldHeight(mapId) / MAP_H;
    while (rem > 1e-5 && entityObj.waypoints && entityObj.waypoints.length > 0) {
      const wp = entityObj.waypoints[0];
      const dx = wp.x - entityObj.x;
      const dy = wp.y - entityObj.y;
      const dist = Math.hypot(dx * xScale, dy * yScale);
      if (dist <= 1e-6) {
        entityObj.x = wp.x;
        entityObj.y = wp.y;
        entityObj.waypoints.shift();
        entityObj._stuckFrames = 0;
        continue;
      }
      if (Math.abs(dx) > 0.0015 / xScale) {
        entityObj.facing = dx >= 0 ? 1 : -1;
      }
      if (dist <= rem) {
        const clamped = clampToMapWalkable(mapId, wp.x, wp.y, isAstral, entityObj.x, entityObj.y);
        entityObj.x = clamped.x;
        entityObj.y = clamped.y;
        rem -= dist;
        entityObj.waypoints.shift();
        entityObj._stuckFrames = 0;
        moved = true;
      } else {
        const prevX = entityObj.x;
        const prevY = entityObj.y;
        const nx = prevX + (dx / dist) * rem;
        const ny = prevY + (dy / dist) * rem;
        const clamped = clampToMapWalkable(mapId, nx, ny, isAstral, prevX, prevY);
        const actualMoved = Math.hypot((clamped.x - prevX) * xScale, (clamped.y - prevY) * yScale);
        entityObj.x = clamped.x;
        entityObj.y = clamped.y;
        rem = 0;
        if (actualMoved < moveDist * 0.05) {
          entityObj._stuckFrames = (entityObj._stuckFrames || 0) + 1;
          if (entityObj._stuckFrames >= 12) {
            entityObj.waypoints.length = 0;
            entityObj._stuckFrames = 0;
          }
        } else {
          entityObj._stuckFrames = 0;
          moved = true;
        }
      }
    }
    return moved;
  }

  let lastScreenBadgeDiagnostics = {
    promptRect: null,
    petBadgeRect: null,
    overlapPx: 0,
    minGapPx: 48,
    zeroDeskPromptOverlap: true,
  };

  function computeXiaoduWelcomeSpot(st) {
    const ds = getDS();
    const myDesk = ds && ds.STUDIO_DESKS ? (ds.STUDIO_DESKS[st?.deskIndex] || ds.STUDIO_DESKS[0]) : null;
    const seat = myDesk ? getDeskVisualSeat(myDesk) : { x: player.x, y: player.y };
    const anchorX = Number.isFinite(seat?.x) ? seat.x : player.x;
    const anchorY = Number.isFinite(seat?.y) ? seat.y : player.y;

    // Place Xiaodu on the warm central carpet aisle, staggered SE of D-08 (`>=0.122` distance, zero [E] prompt clash!)
    let targetX = anchorX < 0.50
      ? Math.max(0.526, anchorX + 0.112)
      : Math.min(0.472, anchorX - 0.112);
    targetX = Math.max(0.18, Math.min(0.82, targetX));
    let targetY = Math.min(0.84, Math.max(0.32, anchorY + 0.066));
    if (Math.hypot(targetX - 0.500, targetY - 0.530) < 0.048) {
      targetX = anchorX < 0.50 ? 0.538 : 0.462;
      targetY = 0.486;
    }
    return { x: Number(targetX.toFixed(4)), y: Number(targetY.toFixed(4)) };
  }

  function updatePetXiaodu(dt, t, st) {
    pet.animClock += dt;
    if (pet.barkTimer > 0) {
      pet.barkTimer = Math.max(0, pet.barkTimer - dt);
    }

    const greeted = Boolean(st.petGuide && st.petGuide.greetedOnce);

    if (pet.mode === 'welcome_wait') {
      if (greeted) {
        pet.mode = 'patrol';
      } else if (bootElapsedSec >= 0.85) {
        const welcomeSpot = computeXiaoduWelcomeSpot(st);
        pet.waypoints = computeMapWaypoints('studio', pet.x, pet.y, welcomeSpot.x, welcomeSpot.y, false);
        pet.mode = 'welcome_trot';
        pet.barkBubble = '🐶 小绿：点我带你逛！';
        pet.barkTimer = 3.2;
      }
      return;
    }

    if (pet.mode === 'welcome_trot') {
      if (greeted) {
        pet.mode = 'patrol';
        return;
      }
      const moved = advanceAlongWaypoints(pet, 0.235 * dt, 'studio', false);
      if (!moved && pet.waypoints.length === 0) {
        pet.mode = 'greet_sit';
        pet.facing = player.x >= pet.x ? 1 : -1;
        pet.pauseTimer = 8.0;
      }
      return;
    }

    if (pet.mode === 'greet_sit') {
      pet.facing = player.x >= pet.x ? 1 : -1;
      if (greeted && Math.hypot(player.x - pet.x, player.y - pet.y) > 0.17) {
        pet.mode = 'patrol';
      }
      return;
    }

    if (pet.mode === 'leading') {
      const moved = advanceAlongWaypoints(pet, 0.305 * dt, 'studio', false);
      if (!moved && pet.waypoints.length === 0) {
        pet.facing = player.x >= pet.x ? 1 : -1;
        if (player.waypoints.length === 0) {
          pet.mode = 'greet_sit';
        }
      }
      return;
    }

    if (Math.hypot(player.x - pet.x, player.y - pet.y) < 0.078) {
      pet.facing = player.x >= pet.x ? 1 : -1;
      return;
    }

    if (pet.pauseTimer > 0) {
      pet.pauseTimer -= dt;
      return;
    }

    if (!pet.waypoints || pet.waypoints.length === 0) {
      pet.patrolIdx = (pet.patrolIdx + 1) % XIAODU_PATROL_SPOTS.length;
      const spot = XIAODU_PATROL_SPOTS[pet.patrolIdx];
      pet.waypoints = [{ x: spot.x, y: spot.y }];
    } else {
      const moved = advanceAlongWaypoints(pet, 0.115 * dt, 'studio', false);
      if (!moved && pet.waypoints.length === 0) {
        pet.pauseTimer = XIAODU_PATROL_SPOTS[pet.patrolIdx]?.pause || 2.2;
      }
    }
  }

  function updateSimulation(dt, t) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return;

    bootElapsedSec += dt;
    advanceGrandTour(dt);
    advanceTreeTeaParty(dt);

    if (transition.active) {
      transition.elapsed += dt;
      if (!transition.switched && transition.elapsed >= transition.duration * 0.48) {
        transition.switched = true;
        if (typeof transition.onMidpoint === 'function') {
          transition.onMidpoint();
        }
      }
      if (transition.elapsed >= transition.duration) {
        transition.active = false;
      }
    }

    const mapId = st.currentMap;
    const isAstral = Boolean(st.astral);
    const frameStartX = player.x;
    const frameStartY = player.y;

    let movedThisFrame = false;
    let kx = 0, ky = 0;
    if (!isTypingInInput() && !transition.active) {
      if (keys['w'] || keys['arrowup']) ky -= 1;
      if (keys['s'] || keys['arrowdown']) ky += 1;
      if (keys['a'] || keys['arrowleft']) kx -= 1;
      if (keys['d'] || keys['arrowright']) kx += 1;
    }

    const mapSpeedMul = mapId === 'courtyard' ? 1.25 : 1.0;
    const moveSpeed = player.speed * (isAstral ? 1.26 : 1.0) * mapSpeedMul;

    if (kx !== 0 || ky !== 0) {
      player.waypoints = [];
      player.targetX = null;
      player.targetY = null;
      player.onArrive = null;
      pendingInteractEntity = null;
      const len = Math.hypot(kx, ky);
      const dirX = kx / len;
      const dirY = ky / len;

      if (mapId === 'studio' && st.seatedAtDesk && !isAstral) {
        const myDesk = ds.STUDIO_DESKS[st.deskIndex] || ds.STUDIO_DESKS[0];
        const seat = getDeskVisualSeat(myDesk);
        const stepX = seat.x + dirX * 0.018;
        // Step out South into the open aisle (`>= 0.422`), never North into Desk Island A!
        const stepY = Math.min(0.90, seat.y + (dirY > 0 ? 0.036 : 0.022));
        performStandFromMyDesk({ x: stepX, y: stepY, stepOut: true });
        movedThisFrame = true;
      }

      const prevX = player.x;
      const prevY = player.y;
      const xScale = getMapWorldWidth(mapId) / MAP_W;
      const yScale = getMapWorldHeight(mapId) / MAP_H;
      const nextPt = stepWasdWithTangentSlide(mapId, player.x, player.y, dirX / xScale, dirY / yScale, moveSpeed * dt, isAstral);
      const actualDx = nextPt.x - prevX;
      if (Math.abs(actualDx) > 0.0002 / xScale) {
        player.facing = actualDx > 0 ? 1 : -1;
      } else if (kx !== 0) {
        player.facing = kx > 0 ? 1 : -1;
      }
      if (Math.hypot((nextPt.x - prevX) * xScale, (nextPt.y - prevY) * yScale) > 0.00008) {
        player.x = nextPt.x;
        player.y = nextPt.y;
        movedThisFrame = true;
      }
      player.walkPhase += dt * 13.5;
    } else if (player.waypoints.length > 0 && !transition.active) {
      const moved = advanceAlongWaypoints(player, moveSpeed * dt, mapId, isAstral);
      if (moved) {
        player.walkPhase += dt * 13.5;
        movedThisFrame = true;
      }
      if (player.waypoints.length === 0) {
        player.walkPhase = 0;
        player.targetX = null;
        player.targetY = null;
        if (typeof player.onArrive === 'function') {
          const cb = player.onArrive;
          player.onArrive = null;
          cb();
        }
      }
    } else {
      player.walkPhase = 0;
      if (mapId === 'studio' && st.seatedAtDesk && !isAstral) {
        const myDesk = getMyAssignedDesk(ds, st);
        const seat = getDeskVisualSeat(myDesk);
        player.x = seat.x;
        player.y = seat.y;
      }
    }

    const frameMoveDx = player.x - frameStartX;
    const frameMoveDy = player.y - frameStartY;

    if (movedThisFrame) {
      // Gently ease wheel-pan offset back toward character while actively walking
      const panDecay = Math.exp(-3.8 * Math.min(dt, 0.05));
      camera.targetPanOffsetX *= panDecay;
      camera.targetPanOffsetY *= panDecay;

      playerFootstepAcc += dt;
      if (playerFootstepAcc >= 0.135) {
        playerFootstepAcc = 0;
        spawnFootstepEcology(player.x, player.y, mapId, 'player');
      }
      writePlayerToState();
      if (global.OasisDialogue && typeof global.OasisDialogue.onPlayerMoved === 'function') {
        global.OasisDialogue.onPlayerMoved(player.x, player.y);
      }
    } else {
      playerFootstepAcc = 0.08;
    }

    // v16.0 Corgi Xiaodu Footstep Puffs / Dewy Water Ripples when Trotting, Leading or Dancing!
    if (treeTeaParty.active && mapId === 'sanctuary') {
      petFootstepAcc += dt;
      if (petFootstepAcc >= 0.165) {
        petFootstepAcc = 0;
        spawnFootstepEcology(treeTeaParty.petX, treeTeaParty.petY, 'sanctuary', 'pet');
      }
    } else if (mapId === 'studio' && pet.waypoints && pet.waypoints.length > 0 && pet.pauseTimer <= 0) {
      petFootstepAcc += dt;
      if (petFootstepAcc >= 0.185) {
        petFootstepAcc = 0;
        spawnFootstepEcology(pet.x, pet.y, 'studio', 'pet');
      }
    }

    // Smooth Damped Camera Follow Step
    updateCamera(dt, mapId, false);

    if (pendingInteractEntity && pendingInteractEntity.mapId === mapId) {
      const xScale = getMapWorldWidth(mapId) / MAP_W;
      const yScale = getMapWorldHeight(mapId) / MAP_H;
      const refX = pendingInteractEntity.kind === 'gallery_museum_artwork' ? (pendingInteractEntity.standX ?? pendingInteractEntity.x) : pendingInteractEntity.x;
      const refY = pendingInteractEntity.kind === 'gallery_museum_artwork' ? (pendingInteractEntity.standY ?? pendingInteractEntity.y) : pendingInteractEntity.y;
      const dPend = Math.hypot((player.x - refX) * xScale, (player.y - refY) * yScale);
      const dStand = (Number.isFinite(pendingInteractEntity.standX) && Number.isFinite(pendingInteractEntity.standY))
        ? Math.hypot((player.x - pendingInteractEntity.standX) * xScale, (player.y - pendingInteractEntity.standY) * yScale)
        : Infinity;
      const dEff = Math.min(dPend, dStand);
      if (
        dEff <= (pendingInteractEntity.interactionRadius || 0.088) * 0.94 ||
        (pendingInteractEntity.kind === 'live_peer' && dStand <= 0.036) ||
        (pendingInteractEntity.kind === 'gallery_museum_artwork' && dStand <= 0.055)
      ) {
        triggerEntityInteraction(pendingInteractEntity);
      }
    }

    // Portal Proximity Detection + Walk-In Doorways:
    // Strictly enforces 1800ms post-entry cooldown AND requires moving TOWARD portal (dot product > 0.25),
    // making accidental immediate bounce-back mathematically impossible!
    const isMovingTowardPortal = (tx, ty, xScaleVal = 1, yScaleVal = 1) => {
      const mvx = frameMoveDx * xScaleVal;
      const mvy = frameMoveDy * yScaleVal;
      const mvLen = Math.hypot(mvx, mvy);
      if (mvLen < 1e-6) return false;
      const toX = (tx - frameStartX) * xScaleVal;
      const toY = (ty - frameStartY) * yScaleVal;
      const toLen = Math.hypot(toX, toY);
      if (toLen < 1e-6) return false;
      const dot = (mvx / mvLen) * (toX / toLen) + (mvy / mvLen) * (toY / toLen);
      return dot > 0.25;
    };

    if (!grandTour.active && !transition.active && performance.now() > portalCooldownUntil && Date.now() - (st.lastPortalAt || 0) > 1800) {
      const mvp = isMvpMode();
      const mapMeta = ds.MAPS[mapId];
      const xScalePortal = getMapWorldWidth(mapId) / MAP_W;
      const yScalePortal = getMapWorldHeight(mapId) / MAP_H;
      let portalTriggered = false;
      if (mapMeta && Array.isArray(mapMeta.portals)) {
        for (const portal of mapMeta.portals) {
          const dPortal = Math.hypot((player.x - portal.x) * xScalePortal, (player.y - portal.y) * yScalePortal);
          if (dPortal <= (portal.r || 0.068) * 0.85 && movedThisFrame && isMovingTowardPortal(portal.x, portal.y, xScalePortal, yScalePortal)) {
            enterPortalCleanly(portal);
            portalTriggered = true;
            break;
          }
        }
      }

      // Studio walk-in doorways (non-MVP only): Pizza Kitchen & Celestial Gacha Archway
      if (!mvp && !portalTriggered && mapId === 'studio' && movedThisFrame) {
        if (Math.hypot(player.x - 0.790, player.y - 0.225) <= 0.048 && isMovingTowardPortal(0.790, 0.210, 1)) {
          switchScene('pizza_kitchen', { x: 0.500, y: 0.740 }, { viaPortal: true });
          portalTriggered = true;
        } else if (Math.hypot(player.x - 0.600, player.y - 0.878) <= 0.045 && isMovingTowardPortal(0.600, 0.880, 1)) {
          switchScene('gacha', { x: 0.500, y: 0.720 }, { viaPortal: true });
          portalTriggered = true;
        }
      }

      // Central Gallery walk-in Architectural North Archways (3 in MVP, 4 in Full)
      if (!portalTriggered && mapId === 'gallery' && movedThisFrame) {
        for (const w of getActiveGallerySubWingList()) {
          const thX = Number.isFinite(w.thresholdX) ? w.thresholdX : w.doorX;
          const thY = Number.isFinite(w.thresholdY) ? w.thresholdY : w.doorY;
          const nearArch =
            Math.hypot(player.x - w.doorX, player.y - w.doorY) <= 0.068 ||
            Math.hypot(player.x - thX, player.y - thY) <= 0.056;
          if (nearArch && isMovingTowardPortal(w.doorX, w.doorY, 1, 1)) {
            switchScene(w.id, { x: 0.175, y: 0.740 }, { viaPortal: true });
            portalTriggered = true;
            break;
          }
        }
      }

      // Sub-Gallery left return doorway walk-in (only when moving West toward exit!)
      if (!portalTriggered && isGallerySubMap(mapId) && movedThisFrame) {
        if (player.x <= 0.044 && Math.abs(player.y - 0.720) <= 0.14 && frameMoveDx < -1e-5 && isMovingTowardPortal(0.036, 0.720, xScalePortal)) {
          const curWing = getGalleryWingDefForMap(mapId);
          switchScene('gallery', { x: curWing.standX, y: curWing.standY }, { viaPortal: true });
          portalTriggered = true;
        }
      }

      if (!mvp && !portalTriggered && mapId === 'studio' && movedThisFrame && performance.now() - lastDeptBridgeStamp > 1300) {
        if (Math.hypot(player.x - 0.348, player.y - 0.212) <= 0.044 && isMovingTowardPortal(0.348, 0.205, 1)) {
          lastDeptBridgeStamp = performance.now();
          player.x = 0.348;
          player.y = 0.268;
          player.waypoints = [];
          if (st && st.playerPos) {
            st.playerPos.x = 0.348;
            st.playerPos.y = 0.268;
          }
          if (global.OasisModules && global.OasisModules.OfficeZones && typeof global.OasisModules.OfficeZones.toggleZone === 'function') {
            global.OasisModules.OfficeZones.toggleZone({ viaCorridor: true });
          }
        }
      }

      // Seamless East/West Stone Road Auto-Walk Detection Across the 4 Country Gardens (CN / US / SG / JP)!
      if (!portalTriggered && (mapId === 'workshop' || mapId === 'neighbor') && movedThisFrame && performance.now() - lastDeptBridgeStamp > 1400) {
        if (player.x < 0.058 && Math.abs(player.y - 0.54) < 0.12 && frameMoveDx < -1e-5) {
          lastDeptBridgeStamp = performance.now();
          const zCur = getActiveSkillGardenZone(ds, st);
          const adj = getAdjacentSkillGardenMaps(zCur.gardenMap);
          enterSkillGarden(zCur.roleZone, adj.prevMap.id, { spawn: { x: 0.85, y: 0.56 } });
        } else if (player.x > 0.942 && Math.abs(player.y - 0.54) < 0.12 && frameMoveDx > 1e-5) {
          lastDeptBridgeStamp = performance.now();
          const zCur = getActiveSkillGardenZone(ds, st);
          const adj = getAdjacentSkillGardenMaps(zCur.gardenMap);
          enterSkillGarden(zCur.roleZone, adj.nextMap.id, { spawn: { x: 0.15, y: 0.56 } });
        }
      }
    }

    // Front-Porch Storefront Boss NPC · 掌柜老墨 (`(0.500, 0.305)` right on the red carpet in front of the doorway!)
    merchant.x = 0.500;
    merchant.y = 0.305;
    if (mapId === 'workshop') {
      merchant.facing = player.x >= merchant.x ? 1 : -1;
    } else {
      merchant.facing = 1;
    }

    if (mapId === 'studio') {
      updatePetXiaodu(dt, t, st);

      const decoySeat = (st.astral && st.decoy?.active && st.decoy.mapId === 'studio')
        ? getDecoyDeskSeat(ds, st)
        : null;
      const perceivedX = decoySeat ? decoySeat.x : (st.astral ? -9 : player.x);
      const perceivedY = decoySeat ? decoySeat.y : (st.astral ? -9 : player.y);

      coworkers.forEach(cw => {
        if (cw.toastPhase) {
          if (cw.toastPhase === 'jog_in') {
            const dx = cw.toastTargetX - cw.x;
            const dy = cw.toastTargetY - cw.y;
            const d = Math.hypot(dx, dy);
            if (d > 0.008) {
              const step = Math.min(d, 0.42 * dt);
              cw.x += (dx / d) * step;
              cw.y += (dy / d) * step;
              cw.flip = dx >= 0 ? 1 : -1;
            } else {
              cw.x = cw.toastTargetX;
              cw.y = cw.toastTargetY;
              cw.flip = player.x >= cw.x ? 1 : -1;
              cw.toastPhase = 'clink';
              spawnToastClinkBurst((player.x + cw.x) * 0.5, (player.y + cw.y) * 0.5 - 0.03);
            }
          } else if (cw.toastPhase === 'clink') {
            cw.flip = player.x >= cw.x ? 1 : -1;
            cw.toastTimer = (cw.toastTimer || 0) - dt;
            if (cw.toastTimer <= 0) {
              cw.toastPhase = 'jog_back';
            }
          } else if (cw.toastPhase === 'jog_back') {
            const dx = cw.homeX - cw.x;
            const dy = cw.homeY - cw.y;
            const d = Math.hypot(dx, dy);
            if (d > 0.008) {
              const step = Math.min(d, 0.36 * dt);
              cw.x += (dx / d) * step;
              cw.y += (dy / d) * step;
              cw.flip = dx >= 0 ? 1 : -1;
            } else {
              cw.x = cw.homeX;
              cw.y = cw.homeY;
              cw.toastPhase = null;
              cw.toastBubble = '';
            }
          }
          return;
        }
        if (!cw.isSeated && Math.hypot(perceivedX - cw.x, perceivedY - cw.y) < 0.095) {
          cw.flip = perceivedX >= cw.x ? 1 : -1;
        }
      });
    }

    // Delegated Autonomous Garden AI Pet Module (`modules/pet_garden_ai.js` — strictly garden-only!)
    if (global.OasisModules && global.OasisModules.PetGardenAI) {
      global.OasisModules.PetGardenAI.tick(dt, t, {
        mapId,
        ds,
        state: st,
        goose,
        isHomeWorkshop: getWorkshopDeptMeta(ds, st).isHome,
        activeNeighborDept: mapId === 'neighbor' ? getActiveNeighborDeptMeta(ds, st) : null,
        spawnFloatText,
        spawnConfettiBurst: spawnGachaConfettiBurst,
      });
    }

    if (mapId === 'neighbor') {
      const dept = getActiveNeighborDeptMeta(ds, st);
      const target = GOOSE_PATROL_LOOP[goose.wpIdx];
      const dx = target.x - goose.x;
      const dy = target.y - goose.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.006) {
        const gSpeed = 0.068;
        goose.x += (dx / d) * gSpeed * dt;
        goose.y += (dy / d) * gSpeed * dt;
        if (Math.abs(dx) > 0.001) goose.flip = dx > 0 ? 1 : -1;
      } else {
        goose.wpIdx = (goose.wpIdx + 1) % GOOSE_PATROL_LOOP.length;
      }

      if (goose.honkCooldown > 0) goose.honkCooldown -= dt;
      if (!st.astral && goose.honkCooldown <= 0 && Math.hypot(player.x - goose.x, player.y - goose.y) < 0.068) {
        goose.honkCooldown = 6.5;
        spawnFloatText(goose.x, goose.y - 0.08, dept.gooseHonk, '#fda4af');
      }
    }

    activeProximityEntity = findNearestProximityEntity(mapId);

    const vfx = global.DioramaVFX;
    if (vfx && typeof vfx.update === 'function') {
      try { vfx.update(dt, mapId, st); } catch (_) {}
    }
  }

  // v33.0 Courtyard Wooden Board Perspective-Matched Top-Liked Polaroid + Gacha Hall Atmosphere + Golden-Light Guide Beams
  const courtyardBoardImageCache = new Map();
  let courtyardPolaroidPopStamp = 0;
  if (typeof global.addEventListener === 'function') {
    global.addEventListener('oasis:momentsChanged', () => {
      courtyardPolaroidPopStamp = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    });
  }

  function getCachedCourtyardBoardImage(src) {
    const clean = typeof src === 'string' ? src.trim() : '';
    if (!clean || typeof Image === 'undefined') return null;
    if (courtyardBoardImageCache.has(clean)) {
      return courtyardBoardImageCache.get(clean);
    }
    if (courtyardBoardImageCache.size > 32) {
      const oldest = courtyardBoardImageCache.keys().next().value;
      if (oldest) courtyardBoardImageCache.delete(oldest);
    }
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.src = clean;
    courtyardBoardImageCache.set(clean, im);
    return im;
  }

  function drawCourtyardBoardPerspectivePolaroid(ct, curMapW, curMapH, t) {
    if (!ct || !ct.polaroidCalib) return;
    const cm = global.OasisCourtyardMoments;
    if (!cm || typeof cm.getTopLikedPhotoMoment !== 'function') return;
    let topPhoto = null;
    try {
      topPhoto = cm.getTopLikedPhotoMoment(ct.id);
    } catch (_) {
      topPhoto = null;
    }
    if (!topPhoto || !topPhoto.imageSrc) return;

    const calib = ct.polaroidCalib;
    const cx = calib.x * curMapW;
    const cy = calib.y * curMapH;
    const fw = Number(calib.w) || 114;
    const fh = Number(calib.h) || 82;
    const hw = fw / 2;
    const hh = fh / 2;
    const nowPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const popAge = (nowPerf - courtyardPolaroidPopStamp) * 0.001;
    const popScale = (popAge >= 0 && popAge < 0.45)
      ? (1.0 + Math.sin((popAge / 0.45) * Math.PI) * 0.12)
      : 1.0;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.transform(1, Number(calib.skewY) || 0, Number(calib.skewX) || 0, 1, 0, 0);
    ctx.scale(popScale, popScale);

    // 1. Soft realistic Polaroid shadow cast directly onto wooden noticeboard planks
    ctx.fillStyle = 'rgba(24, 15, 8, 0.42)';
    roundedPath(ctx, -hw + 4, -hh + 5, fw, fh, 5);
    ctx.fill();

    // 2. Warm cream-white Polaroid instant-photo paper frame (classic thicker bottom margin!)
    ctx.fillStyle = '#FFFDF7';
    ctx.strokeStyle = '#D6C7B2';
    ctx.lineWidth = 1.6;
    roundedPath(ctx, -hw, -hh, fw, fh, 4.5);
    ctx.fill();
    ctx.stroke();

    // 3. Clipped Top-Liked Photo inside Polaroid window
    const padSide = 6;
    const padTop = 6;
    const padBottom = 20;
    const imgW = fw - padSide * 2;
    const imgH = fh - padTop - padBottom;
    const imgX = -hw + padSide;
    const imgY = -hh + padTop;

    const photoImg = getCachedCourtyardBoardImage(topPhoto.imageSrc);
    ctx.save();
    roundedPath(ctx, imgX, imgY, imgW, imgH, 2.5);
    ctx.clip();
    if (photoImg && photoImg.complete && (photoImg.naturalWidth || photoImg.width) > 0) {
      const iw = photoImg.naturalWidth || photoImg.width;
      const ih = photoImg.naturalHeight || photoImg.height;
      const scaleCover = Math.max(imgW / Math.max(1, iw), imgH / Math.max(1, ih));
      const dw = iw * scaleCover;
      const dh = ih * scaleCover;
      ctx.drawImage(photoImg, imgX + (imgW - dw) / 2, imgY + (imgH - dh) / 2, dw, dh);
    } else {
      const phGrad = ctx.createLinearGradient(imgX, imgY, imgX + imgW, imgY + imgH);
      phGrad.addColorStop(0, '#FDE68A');
      phGrad.addColorStop(1, ct.accent || '#F472B6');
      ctx.fillStyle = phGrad;
      ctx.fillRect(imgX, imgY, imgW, imgH);
    }
    // Subtle glossy instant-film sheen
    const sheen = ctx.createLinearGradient(imgX, imgY, imgX + imgW * 0.6, imgY + imgH);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
    sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(imgX, imgY, imgW, imgH);
    ctx.restore();

    // 4. Polaroid Bottom Strip: Crisp pure-vector Crown + Clipped Author + Vector Red Heart Pill (100% Safari/Chrome aligned!)
    const likes = Math.max(0, Number(topPhoto.likesCount) || 0);
    const numTxt = String(likes);
    const pillH = 13.5;
    const ly = hh - 16.5;
    const midY = ly + pillH * 0.5;
    ctx.font = '900 8.8px -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif';
    const numW = Math.ceil(ctx.measureText(numTxt).width);
    const heartW = 8.5;
    const gapHeartNum = 3.2;
    const padPillX = 5.5;
    const lw = Math.min(imgW * 0.52, Math.max(30, Math.ceil(padPillX * 2 + heartW + gapHeartNum + numW)));
    const lx = hw - padSide - lw;

    // Pink rounded pill strictly inside Polaroid right bottom margin
    ctx.fillStyle = '#FFE4E6';
    ctx.strokeStyle = '#FB7185';
    ctx.lineWidth = 1.2;
    roundedPath(ctx, lx, ly, lw, pillH, 6.5);
    ctx.fill();
    ctx.stroke();

    // Pure-vector red heart centered inside left half of pill (immune to Safari Apple Color Emoji skew/measureText bug!)
    const contentW = heartW + gapHeartNum + numW;
    const contentStartX = lx + Math.max(padPillX * 0.65, (lw - contentW) * 0.5);
    const hx = contentStartX + heartW * 0.5;
    const hy = midY - 0.3;
    ctx.save();
    ctx.fillStyle = '#E11D48';
    ctx.beginPath();
    ctx.moveTo(hx, hy + 3.4);
    ctx.bezierCurveTo(hx - 4.6, hy + 0.4, hx - 4.8, hy - 3.6, hx - 2.1, hy - 3.6);
    ctx.bezierCurveTo(hx - 0.8, hy - 3.6, hx - 0.1, hy - 2.6, hx, hy - 1.8);
    ctx.bezierCurveTo(hx + 0.1, hy - 2.6, hx + 0.8, hy - 3.6, hx + 2.1, hy - 3.6);
    ctx.bezierCurveTo(hx + 4.8, hy - 3.6, hx + 4.6, hy + 0.4, hx, hy + 3.4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Pure ASCII digit count aligned cleanly right beside the vector heart
    ctx.fillStyle = '#BE123C';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(numTxt, contentStartX + heartW + gapHeartNum, midY + 0.4);

    // Left Author Strip: Tiny pure-vector gold crown + safely clipped alias (never touches pink pill!)
    const authorAreaMaxW = Math.max(16, lx - imgX - 5);
    const shortAuthor = Array.from(String(topPhoto.authorAlias || 'TOP1').trim()).slice(0, 5).join('');
    ctx.save();
    roundedPath(ctx, imgX, ly - 1, authorAreaMaxW, pillH + 2, 2);
    ctx.clip();
    // Vector mini crown at (imgX + 1, midY)
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.moveTo(imgX + 1, midY + 2.6);
    ctx.lineTo(imgX + 1, midY - 2.2);
    ctx.lineTo(imgX + 3.2, midY - 0.2);
    ctx.lineTo(imgX + 5.2, midY - 3.0);
    ctx.lineTo(imgX + 7.2, midY - 0.2);
    ctx.lineTo(imgX + 9.4, midY - 2.2);
    ctx.lineTo(imgX + 9.4, midY + 2.6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#44403C';
    ctx.font = '800 8.2px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(shortAuthor, imgX + 11.5, midY + 0.3, Math.max(10, authorAreaMaxW - 12));
    ctx.restore();

    // 5. 3D Glossy Crimson-Gold Pushpin / Thumbtack (`📌`) pinning the Polaroid onto the wood!
    ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
    ctx.beginPath();
    ctx.ellipse(2, -hh + 4.5, 5.2, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();

    const pinGrad = ctx.createRadialGradient(-1.5, -hh + 1.5, 1, 0, -hh + 3, 5.8);
    pinGrad.addColorStop(0, '#FCA5A5');
    pinGrad.addColorStop(0.45, '#EF4444');
    pinGrad.addColorStop(1, '#991B1B');
    ctx.fillStyle = pinGrad;
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, -hh + 3, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle golden sparkle on Top-1 Polaroid corner
    const tw = 0.55 + 0.45 * Math.sin(t * 3.4);
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(hw - 3, -hh + 3, 2.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawGachaHallAtmosphere(t, curMapW, curMapH) {
    const pulse = 0.90 + Math.sin(t * 2.8) * 0.10;
    const pScale = getQualityParticleScale();

    // 1. Center Golden Armillary Summon Pool (`0.500, 0.500`) rotating star-rings
    ctx.save();
    ctx.translate(0.500 * curMapW, 0.500 * curMapH + 16);
    ctx.fillStyle = `rgba(250, 204, 21, ${(0.16 * pulse).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 126 * pulse, 58 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(253, 224, 71, ${(0.78 * pulse).toFixed(3)})`;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([10, 6]);
    ctx.lineDashOffset = -t * 22;
    ctx.beginPath();
    ctx.ellipse(0, 0, 114 * pulse, 52 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 2. Left 5★ Outfit Showcase Stage (`0.225, 0.355`) warm spotlight halo
    ctx.save();
    ctx.translate(0.225 * curMapW, 0.355 * curMapH + 18);
    const sg = ctx.createRadialGradient(0, -18, 8, 0, 0, 88 * pulse);
    sg.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
    sg.addColorStop(0.6, 'rgba(244, 114, 182, 0.16)');
    sg.addColorStop(1, 'rgba(244, 114, 182, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(0, 0, 88 * pulse, 38 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. Right Legendary Pet Source-Code Anvil (`0.805, 0.760`) arcane code runes
    ctx.save();
    ctx.translate(0.805 * curMapW, 0.760 * curMapH);
    ctx.strokeStyle = `rgba(192, 132, 252, ${(0.82 * pulse).toFixed(3)})`;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([6, 5]);
    ctx.lineDashOffset = t * 18;
    ctx.beginPath();
    ctx.ellipse(0, 6, 54 * pulse, 24 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    const glyphs = ['</>', '{✦}', 'SSR', '01'];
    ctx.font = '900 10px monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i < 4; i++) {
      const ph = (t * 0.45 + i * 0.25) % 1;
      const gx = (i - 1.5) * 18 + Math.sin(t * 2.4 + i) * 5;
      const gy = -12 - ph * 38;
      ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.88;
      ctx.fillStyle = i % 2 === 0 ? '#67E8F9' : '#FEF08A';
      ctx.fillText(glyphs[i], gx, gy);
    }
    ctx.restore();

    // 4. Drifting golden-violet astral stardust across `gacha_hall`
    const starCnt = Math.max(12, Math.round(24 * pScale));
    ctx.save();
    for (let i = 0; i < starCnt; i++) {
      const seed = (i + 1) * 131.7;
      const sx = ((seed * 17.3) % 0.90 + 0.05) * curMapW + Math.sin(t * 0.7 + i) * 12;
      const ph = (t * (0.045 + (i % 4) * 0.012) + (seed % 1)) % 1;
      const sy = (0.90 - ph * 0.80) * curMapH;
      ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.78;
      ctx.fillStyle = i % 3 === 0 ? '#FEF08A' : (i % 3 === 1 ? '#E9D5FF' : '#BAE6FD');
      ctx.beginPath();
      ctx.arc(sx, sy, i % 4 === 0 ? 2.7 : 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawGoldenGuideFloorTrail(ggTarget, t, curMapW, curMapH) {
    if (!ggTarget || !Number.isFinite(Number(ggTarget.x)) || !Number.isFinite(Number(ggTarget.y))) return;
    const targetR = Number.isFinite(Number(ggTarget.r))
      ? Number(ggTarget.r)
      : (Number.isFinite(Number(ggTarget.radius)) ? Number(ggTarget.radius) : 0.085);
    const sx = player.x * curMapW;
    const sy = player.y * curMapH;
    const tx = Number(ggTarget.x) * curMapW;
    const ty = Number(ggTarget.y) * curMapH;
    const dx = tx - sx;
    const dy = ty - sy;
    const distPx = Math.hypot(dx, dy);
    const pulse = 0.90 + Math.sin(t * 4.2) * 0.10;

    ctx.save();
    // 1. Target floor golden multi-ring spotlight disc
    const spotR = Math.max(48, targetR * curMapW * 0.85) * pulse;
    const floorGlow = ctx.createRadialGradient(tx, ty, 6, tx, ty, spotR * 1.35);
    floorGlow.addColorStop(0, 'rgba(254, 240, 138, 0.56)');
    floorGlow.addColorStop(0.55, 'rgba(250, 204, 21, 0.28)');
    floorGlow.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = floorGlow;
    ctx.beginPath();
    ctx.ellipse(tx, ty, spotR * 1.35, spotR * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(tx, ty, spotR * 0.82, spotR * 0.38, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#FFFBEB';
    ctx.lineWidth = 2.0;
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -t * 28;
    ctx.beginPath();
    ctx.ellipse(tx, ty, spotR * 0.58, spotR * 0.27, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 2. Animated flowing golden floor chevrons from player to target!
    if (distPx > 36) {
      const ang = Math.atan2(dy, dx);
      const stepPx = 38;
      const count = Math.min(28, Math.max(2, Math.floor(distPx / stepPx)));
      const flowShift = (t * 1.8) % 1;
      for (let i = 0; i < count; i++) {
        const u = (i + flowShift) / count;
        if (u < 0.08 || u > 0.92) continue;
        const cx = sx + dx * u;
        const cy = sy + dy * u;
        const fade = Math.sin(u * Math.PI);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ang);
        ctx.globalAlpha = 0.35 + fade * 0.62;
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 3.0;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-6, -6.5);
        ctx.lineTo(4.5, 0);
        ctx.lineTo(-6, 6.5);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawGoldenGuideHeavenlyBeam(ggTarget, t, curMapW, curMapH) {
    if (!ggTarget || !Number.isFinite(Number(ggTarget.x)) || !Number.isFinite(Number(ggTarget.y))) return;
    const targetR = Number.isFinite(Number(ggTarget.r))
      ? Number(ggTarget.r)
      : (Number.isFinite(Number(ggTarget.radius)) ? Number(ggTarget.radius) : 0.085);
    const tx = Number(ggTarget.x) * curMapW;
    const ty = Number(ggTarget.y) * curMapH;
    const pulse = 0.90 + Math.sin(t * 3.8) * 0.10;
    const beamHalfW = Math.max(28, targetR * curMapW * 0.42) * pulse;
    const beamTopY = Math.max(-120, ty - 420);

    ctx.save();
    // Tall luminous heavenly golden light pillar cascading onto the target!
    const prevComp = ctx.globalCompositeOperation;
    ctx.globalCompositeOperation = 'screen';
    const beamGrad = ctx.createLinearGradient(tx, beamTopY, tx, ty + 14);
    beamGrad.addColorStop(0, 'rgba(254, 240, 138, 0)');
    beamGrad.addColorStop(0.35, 'rgba(253, 224, 71, 0.24)');
    beamGrad.addColorStop(0.85, 'rgba(254, 240, 138, 0.52)');
    beamGrad.addColorStop(1, 'rgba(255, 251, 235, 0.68)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(tx - beamHalfW * 0.52, beamTopY);
    ctx.lineTo(tx + beamHalfW * 0.52, beamTopY);
    ctx.lineTo(tx + beamHalfW, ty + 8);
    ctx.lineTo(tx - beamHalfW, ty + 8);
    ctx.closePath();
    ctx.fill();
    ctx.globalCompositeOperation = prevComp;

    // Bouncing golden target diamond arrow above target
    const arrowY = ty - 68 + Math.sin(t * 4.8) * 6;
    ctx.fillStyle = '#FEF08A';
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(tx, arrowY + 12);
    ctx.lineTo(tx + 9, arrowY - 2);
    ctx.lineTo(tx + 3.5, arrowY - 2);
    ctx.lineTo(tx + 3.5, arrowY - 12);
    ctx.lineTo(tx - 3.5, arrowY - 12);
    ctx.lineTo(tx - 3.5, arrowY - 2);
    ctx.lineTo(tx - 9, arrowY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rising golden starlight motes inside the pillar
    for (let i = 0; i < 6; i++) {
      const ph = (t * 0.65 + i / 6) % 1;
      const mx = tx + Math.sin(t * 2.6 + i * 1.7) * (beamHalfW * 0.68);
      const my = ty - ph * 190;
      ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.92;
      ctx.fillStyle = i % 2 === 0 ? '#FFFBEB' : '#FACC15';
      ctx.beginPath();
      ctx.arc(mx, my, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function renderDiorama(dt, t) {
    if (!ctx) return;
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return;

    const mapId = st.currentMap;
    const mapMeta = ds.MAPS[mapId] || ds.MAPS.studio;
    const curLang = getSceneLang(ds);
    const isEn = curLang === 'en';
    const isJa = curLang === 'ja';
    const activeDept = mapId === 'neighbor' ? getActiveNeighborDeptMeta(ds, st) : null;
    const wsDept = ds?.state?.activeWorkshopDeptId || 'home';
    const wsMeta = mapId === 'workshop' ? getWorkshopDeptMeta(ds, st) : null;
    const isCourtyardUltActiveNow = Boolean(
      mapId === 'courtyard' &&
      global.OasisCourtyardCameos &&
      typeof global.OasisCourtyardCameos.isUltimateActiveForWing === 'function' &&
      global.OasisCourtyardCameos.isUltimateActiveForWing(getCourtyardThemeMeta(null, st).id)
    );

    activeBubbleHitbox = null;
    selfNameplateHitbox = null;
    selfWardrobePillHitbox = null;
    deptPrevHitbox = null;
    deptNextHitbox = null;
    deptCenterHitbox = null;
    tourStopHitbox = null;

    const dlgOpenForHover = Boolean((global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function' && global.OasisDialogue.isOpen()) || isCourtyardMomentsOpen());
    isHoveringSelfPlayer = Boolean(
      getSelfPlayerScreenMetrics(hoverPt).isHover &&
      !dlgOpenForHover &&
      !transition.active &&
      !grandTour.active
    );
    hoveredEntity = (!dlgOpenForHover && !transition.active && !grandTour.active && hoverPt.vx >= 0)
      ? findEntityAtNormPt(mapId, hoverPt, { skipMyDesk: isHoveringSelfPlayer })
      : null;
    const rawHoveredId = hoveredEntity ? hoveredEntity.id : '';
    if (hoveredEntity && activeProximityEntity && hoveredEntity.id === activeProximityEntity.id) {
      hoveredEntity = null;
    }
    const isEntityFocused = (id) => Boolean(
      (activeProximityEntity && activeProximityEntity.id === id) ||
      (hoveredEntity && hoveredEntity.id === id)
    );

    ctx.setTransform(renderScaleX, 0, 0, renderScaleY, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = isLowShadowQuality() ? 'medium' : 'high';
    ctx.fillStyle = '#0c1220';
    ctx.fillRect(0, 0, viewW, viewH);

    // Progressive-Disclosure Proximity & Hover Helpers (v32.6 2D World-Size Aspect-Aware!)
    const curMapW = getMapWorldWidth(mapId);
    const curMapH = getMapWorldHeight(mapId);
    const curXScale = curMapW / MAP_W;
    const curYScale = curMapH / MAP_H;
    const NPC_LABEL_DIST = 0.16;
    const PLOT_LABEL_DIST = 0.15;
    const isWorldPtHovered = (wx, wy, hitR = 0.056) => Boolean(
      hoverPt.vx >= 0 &&
      (Math.hypot((hoverPt.x - wx) * curXScale, (hoverPt.y - wy) * curYScale) <= hitR ||
       Math.hypot((hoverPt.x - wx) * curXScale, (hoverPt.y - (wy - 0.025)) * curYScale) <= hitR)
    );
    const getProximityRevealAlpha = (wx, wy, maxDist = NPC_LABEL_DIST, hitR = 0.056) => {
      if (isWorldPtHovered(wx, wy, hitR)) return 1.0;
      const d = Math.hypot((player.x - wx) * curXScale, (player.y - wy) * curYScale);
      if (d >= maxDist) return 0;
      return Math.min(1, Math.max(0.18, (maxDist - d) / 0.045));
    };
    const resolvePlotStarBadge = (workObj) => {
      if (!workObj || typeof workObj !== 'object') return '';
      const rawStars = Number(workObj.stars ?? workObj.starLevel ?? workObj.rating ?? 0);
      if (rawStars >= 1 && rawStars <= 5) return `★${Math.round(rawStars)}`;
      const score = Number(workObj.qualityScore ?? workObj.score ?? 0);
      if (score >= 92) return '★5';
      if (score >= 82) return '★4';
      if (score >= 70) return '★3';
      return '★';
    };

    // Deferred Screen-Space Badge Queue (Razor-Sharp Retina 1:1 Text Clamped to Viewport!)
    const screenBadges = [];
    const queueWorldBadge = (nx, ny, dyScreenPx, text, opts) => {
      screenBadges.push({ nx, ny, dyScreenPx, text, opts });
    };

    // ================= WORLD-SPACE CAMERA LAYER BEGIN =================
    ctx.save();
    applyWorldCameraTransform(ctx);

    // 1. Crisp 16:9 Sunlit Background Layer (4 Mega Country Wings CN/US/SG/JP, Plaza, Extreme World Tree Ash/Frozen, Moonlit BP Temple, Museum Sub-Galleries, 11 Dept Skill Bases!)
    let bgKey = mapId;
    let activeFarmIdx = 0;
    let sgZoneForFx = null;
    activeBedPalette = null;
    const activeSanctuaryTreeVis = mapId === 'sanctuary' ? resolveSanctuaryTreeVisualState(st) : 'thriving';
    if (mapId === 'studio') {
      if (isMvpMode()) {
        const wingBgKey = getCountryWingMeta(null, st).bgKey;
        bgKey = (wingBgKey && (bgReady[wingBgKey] || !isBgLoaded('studio'))) ? wingBgKey : 'studio';
      } else if (global.OasisModules && global.OasisModules.OfficeZones && typeof global.OasisModules.OfficeZones.getStudioBgKey === 'function') {
        const zBgKey = global.OasisModules.OfficeZones.getStudioBgKey();
        if (zBgKey && bgReady[zBgKey]) bgKey = zBgKey;
      }
    } else if (mapId === 'courtyard') {
      const ctBgKey = getCourtyardThemeMeta(null, st).bgKey;
      bgKey = (ctBgKey && (bgReady[ctBgKey] || !isBgLoaded('courtyard'))) ? ctBgKey : 'courtyard';
    } else if (mapId === 'sanctuary') {
      if (sanctuaryMode === 'bp_healing') {
        bgKey = 'sanctuary_bp_temple';
      } else if (activeSanctuaryTreeVis === 'withered') {
        bgKey = (bgReady.sanctuary_withered || !isBgLoaded('sanctuary')) ? 'sanctuary_withered' : 'sanctuary';
      } else if (activeSanctuaryTreeVis === 'petrified') {
        bgKey = (bgReady.sanctuary_frozen || !isBgLoaded('sanctuary')) ? 'sanctuary_frozen' : 'sanctuary';
      } else {
        bgKey = 'sanctuary';
      }
    } else if (isGallerySubMap(mapId)) {
      const wing = GALLERY_SUB_WINGS[mapId] || GALLERY_SUB_WINGS.gallery_architect;
      bgKey = (wing.bgKey && (bgReady[wing.bgKey] || !isBgLoaded('gallery'))) ? wing.bgKey : 'gallery';
    } else if (mapId === 'skill_plaza') {
      bgKey = (bgImages.skill_plaza && bgReady.skill_plaza && bgImages.skill_plaza.naturalWidth)
        ? 'skill_plaza'
        : (isBgLoaded('plaza') ? 'plaza' : 'skill_plaza');
    } else if (mapId === 'workshop' || mapId === 'neighbor') {
      const sgZoneBg = getActiveSkillGardenZone(ds, st);
      sgZoneForFx = sgZoneBg;
      activeBedPalette = ROLE_BED_PALETTES[sgZoneBg.roleZone] || null;
      const roleTheme = getRoleGardenTheme(sgZoneBg.roleZone);
      const primaryBgKey = (roleTheme && roleTheme.bgKey) || sgZoneBg.mapMeta.bgKey || 'skill_garden_cn';
      const fallbackBgKey = sgZoneBg.mapMeta.bgKey || sgZoneBg.mapMeta.fallbackBgKey || 'dept_farm_01';
      activeFarmIdx = sgZoneBg.gardenMap === 'us' ? 7 : (sgZoneBg.gardenMap === 'sg' ? 0 : (sgZoneBg.gardenMap === 'jp' ? 10 : 6));
      bgKey = (bgImages[primaryBgKey] && bgReady[primaryBgKey] && bgImages[primaryBgKey].naturalWidth)
        ? primaryBgKey
        : (isBgLoaded(fallbackBgKey) ? fallbackBgKey : primaryBgKey);
      syncSkillGardenMapMeta(ds, st);
    }
    const bg = sprites[bgKey] || mapImages[bgKey] || bgImages[bgKey] || (mapId !== 'workshop' && mapId !== 'neighbor' && mapId !== 'sanctuary' ? bgImages[mapId] : null);
    if (isGallerySubMap(mapId)) {
      const tiles = getGalleryWingTiles(mapId);
      const wing = GALLERY_SUB_WINGS[mapId] || GALLERY_SUB_WINGS.gallery_architect;
      const tileImg = (bg && bgReady[bgKey] && bg.naturalWidth)
        ? bg
        : (bgImages.gallery && bgReady.gallery && bgImages.gallery.naturalWidth ? bgImages.gallery : null);
      for (let ti = 0; ti < tiles; ti++) {
        if (tileImg) {
          ctx.drawImage(tileImg, ti * MAP_W, 0, MAP_W, MAP_H);
        } else {
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(ti * MAP_W, 0, MAP_W, MAP_H);
        }
      }
      // Subtle role-specific futuristic museum color-temperature ambient wash
      if (wing && wing.tintRgba) {
        ctx.fillStyle = wing.tintRgba;
        ctx.fillRect(0, 0, curMapW, MAP_H);
      }
    } else if (mapId === 'sanctuary' && sanctuaryMode === 'bp_healing') {
      if (bgImages.sanctuary_bp_temple && bgReady.sanctuary_bp_temple && bgImages.sanctuary_bp_temple.naturalWidth) {
        ctx.drawImage(bgImages.sanctuary_bp_temple, 0, 0, MAP_W, MAP_H);
      } else {
        drawSanctuaryBpTempleFallbackBg(t);
      }
    } else if (bg && bgReady[bgKey] && bg.naturalWidth) {
      ctx.drawImage(bg, 0, 0, curMapW, curMapH);
    } else if (mapId === 'courtyard') {
      const ctGrad = ctx.createLinearGradient(0, 0, 0, curMapH);
      ctGrad.addColorStop(0, '#FDF2F8');
      ctGrad.addColorStop(0.5, '#F5EBD4');
      ctGrad.addColorStop(1, '#E6D5B8');
      ctx.fillStyle = ctGrad;
      ctx.fillRect(0, 0, curMapW, curMapH);
    } else if (mapId === 'plaza' || mapId === 'skill_plaza') {
      drawPlazaFallbackBg();
    } else if (mapId === 'workshop' || mapId === 'neighbor') {
      drawManorFarmFallbackBg(activeFarmIdx);
    } else if (bgImages[mapId] && bgReady[mapId] && bgImages[mapId].naturalWidth) {
      ctx.drawImage(bgImages[mapId], 0, 0, curMapW, curMapH);
    } else {
      // Warm storybook parchment placeholder while the HD scene streams in (lazy-loaded on demand)
      ctx.fillStyle = '#F5EBD6';
      ctx.fillRect(0, 0, curMapW, curMapH);
      ctx.save();
      ctx.fillStyle = '#FFF8EA';
      ctx.strokeStyle = '#1E1B18';
      ctx.lineWidth = 3;
      const bw = 340, bh = 56, bx = Math.round((curMapW - bw) / 2), by = Math.round((curMapH - bh) / 2);
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 14); else ctx.rect(bx, by, bw, bh);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1E1B18';
      ctx.font = '800 18px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✨ 正在加载高清场景，马上就好…', curMapW / 2, curMapH / 2);
      ctx.restore();
    }

    if (sgZoneForFx) {
      try { drawSkillGardenAtmosphere(ctx, sgZoneForFx, curMapW, curMapH, t); } catch (_) {}
    }

    if (mapId === 'neighbor' && activeDept && isNeighborGardenNightMode(ds, st)) {
      ctx.fillStyle = 'rgba(8, 14, 36, 0.22)';
      ctx.fillRect(0, 0, MAP_W, MAP_H);
    } else if (mapId === 'sanctuary' && sanctuaryMode === 'tree' && activeSanctuaryTreeVis === 'thriving' && st.treeMode === 'night') {
      ctx.fillStyle = 'rgba(8, 16, 36, 0.22)';
      ctx.fillRect(0, 0, MAP_W, MAP_H);
    }

    // 1B. Courtyard Canon Domain Expansion / Ultimate Arena Underlay (2200x1240 Full-Bleed!)
    // Drawn ABOVE courtyard floor/sky, BELOW player + online coworkers + cameo so multiplayer colleagues still see each other clearly inside the Domain!
    if (
      mapId === 'courtyard' &&
      global.OasisCourtyardCameos &&
      typeof global.OasisCourtyardCameos.drawWorldDomainUnderlay === 'function'
    ) {
      try {
        const ctNow = getCourtyardThemeMeta(null, st);
        const npcCourtyardPeers = Array.isArray(coworkers) ? coworkers.filter(cw => cw && cw.mapId === 'courtyard') : [];
        const rawLiveCtPeers = (global.OasisModules && global.OasisModules.LiveCoop && typeof global.OasisModules.LiveCoop.getLivePeersForMap === 'function')
          ? (global.OasisModules.LiveCoop.getLivePeersForMap('courtyard') || [])
          : [];
        const liveCtPeers = rawLiveCtPeers
          .filter(lp => lp && (!isMvpMode() || normalizeCountryWing(lp.countryWing || 'cn') === ctNow.id))
          .map(lp => ({
            x: Number.isFinite(lp.displayX) ? lp.displayX : Number(lp.x),
            y: Number.isFinite(lp.displayY) ? lp.displayY : Number(lp.y),
          }));
        global.OasisCourtyardCameos.drawWorldDomainUnderlay(ctx, curMapW, curMapH, ctNow, player, npcCourtyardPeers.concat(liveCtPeers));
      } catch (_) {}
    }

    // 2. Underlay Ground VFX Hook (skip legacy left-side lighthouse VFX in v31.0 Stormy Lighthouse!)
    const vfx = global.DioramaVFX;
    if (vfx && mapId !== 'lighthouse') {
      if (typeof vfx.renderUnderlay === 'function') {
        try { vfx.renderUnderlay(ctx, curMapW, curMapH, mapId, t, dt); } catch (_) {}
      } else if (typeof vfx.renderBack === 'function') {
        try { vfx.renderBack(ctx, curMapW, curMapH, mapId, t, dt); } catch (_) {}
      }
    }

    // 3. Smooth Ground Click Ripples
    for (let i = clickRipples.length - 1; i >= 0; i--) {
      const rp = clickRipples[i];
      rp.r += 36 * dt;
      rp.alpha -= 1.35 * dt;
      if (rp.alpha <= 0) {
        clickRipples.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, rp.alpha));
      ctx.strokeStyle = rp.color || '#fde047';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.52, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Scene-Specific Ground Overlays
    if (mapId === 'studio') {
      const myDesk = getMyAssignedDesk(ds, st);
      if (myDesk) {
        const seat = getDeskVisualSeat(myDesk);
        const mx = seat.x * MAP_W, my = seat.y * MAP_H;
        ctx.save();
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.68)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.ellipse(mx, my + 2, 24, 11.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // v21.0 Subtle Warm-Holographic AI-Native Studio Sheen (legacy 36-seat studio only)
      if (!isMvpMode()) {
        drawStudioActiveMonitorHoloSheen(ds.STUDIO_DESKS, t);
        const holoPos = mapMeta?.holoConsole || { x: 0.500, y: 0.530 };
        drawStudioHoloConsoleProjection(holoPos.x * MAP_W, holoPos.y * MAP_H, t);
        drawRoyalMedallionCarpet(0.500 * MAP_W, 0.885 * MAP_H, t);
      }
    } else if (mapId === 'plaza') {
      // Gentle sunlit golden shimmer on the Central Compass Medallion `(0.50, 0.52)`
      const cx = 0.500 * MAP_W;
      const cy = 0.520 * MAP_H;
      const pulse = 0.94 + Math.sin(t * 2.0) * 0.06;
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.34)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 114 * pulse, 64 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (mapId === 'skill_plaza') {
      // Warm drifting sunlit botanical motes across the Skill Garden Plaza
      ctx.save();
      for (let i = 0; i < 18; i++) {
        const seed = i * 41.7;
        const mx = ((seed * 47 + t * (18 + (i % 4) * 5) + Math.sin(t * 1.1 + i) * 28) % (curMapW + 80)) - 40;
        const my = ((seed * 29 + t * (12 + (i % 3) * 4)) % (curMapH + 60)) - 30;
        ctx.globalAlpha = 0.36 + Math.sin(t * 2.1 + i) * 0.24;
        ctx.fillStyle = i % 3 === 0 ? '#FEF08A' : (i % 3 === 1 ? '#86EFAC' : '#FBCFE8');
        ctx.beginPath();
        ctx.arc(mx, my, 2.4 + (i % 2) * 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (mapId === 'pizza_kitchen') {
      drawPizzaKitchenAtmosphere(t);
    } else if (mapId === 'gacha_hall') {
      drawGachaHallAtmosphere(t, curMapW, curMapH);
    } else if (mapId === 'gacha') {
      drawGachaSanctuaryAtmosphere(t);
    } else if (mapId === 'gallery') {
      drawGalleryAstrolabeAndSunMotes(t, mapMeta?.frames);
    } else if (isGallerySubMap(mapId)) {
      // v31.0 Oversized Recessed Wall Artworks aligned precisely to `0.135, 0.378, 0.622, 0.865` per tile (`y: 0.19..0.47`)!
      const wing = GALLERY_SUB_WINGS[mapId] || GALLERY_SUB_WINGS.gallery_architect;
      const tiles = getGalleryWingTiles(mapId);
      const artworks = getGalleryWingArtworks(mapId);
      const maxSlots = Math.min(artworks.length, tiles * 4);
      const frameW = Math.round(0.152 * MAP_W);
      const frameH = Math.round(0.282 * MAP_H);
      for (let idx = 0; idx < maxSlots; idx++) {
        const it = artworks[idx];
        const tileIdx = Math.floor(idx / 4);
        const slotIdx = idx % 4;
        const ax = (tileIdx + GALLERY_TILE_SLOTS[slotIdx]) / tiles;
        const artEntId = `gallery_art_${mapId}_${it.id || idx}`;
        const focused = isEntityFocused(artEntId);
        drawMuseumRecessedArtwork(ax * curMapW, 0.330 * MAP_H, frameW, frameH, it, wing, focused, t);
      }
    } else if (mapId === 'palace') {
      // v33.1 2.0x Grand Royal Starlight Palace Floor Carpets, Gilded Showcases & Chandelier Sparkles
      const royalSpots = [
        { x: 0.500, y: 0.310, rx: 58, ry: 24, col: '250, 204, 21', ring: '#FACC15' },
        { x: 0.200, y: 0.490, rx: 52, ry: 22, col: '192, 132, 252', ring: '#E879F9' },
        { x: 0.800, y: 0.490, rx: 52, ry: 22, col: '56, 189, 248', ring: '#38BDF8' },
      ];
      // Subtle royal golden aisle runner glow from South Gate (0.50, 0.90) to Concierge (0.50, 0.32)
      ctx.save();
      const aisleGrad = ctx.createLinearGradient(0.500 * curMapW, 0.900 * curMapH, 0.500 * curMapW, 0.310 * curMapH);
      aisleGrad.addColorStop(0, 'rgba(245, 158, 11, 0.14)');
      aisleGrad.addColorStop(0.5, 'rgba(250, 204, 21, 0.10)');
      aisleGrad.addColorStop(1, 'rgba(253, 224, 71, 0.22)');
      ctx.fillStyle = aisleGrad;
      ctx.beginPath();
      ctx.moveTo(0.455 * curMapW, 0.900 * curMapH);
      ctx.lineTo(0.545 * curMapW, 0.900 * curMapH);
      ctx.lineTo(0.532 * curMapW, 0.330 * curMapH);
      ctx.lineTo(0.468 * curMapW, 0.330 * curMapH);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      royalSpots.forEach((sp, vi) => {
        const pulse = 0.86 + Math.sin(t * 2.4 + vi * 1.4) * 0.14;
        const cx = sp.x * curMapW;
        const cy = sp.y * curMapH;
        ctx.save();
        const rad = ctx.createRadialGradient(cx, cy, 6, cx, cy, sp.rx * 1.35 * pulse);
        rad.addColorStop(0, `rgba(${sp.col}, 0.34)`);
        rad.addColorStop(0.65, `rgba(${sp.col}, 0.12)`);
        rad.addColorStop(1, `rgba(${sp.col}, 0)`);
        ctx.fillStyle = rad;
        ctx.beginPath();
        ctx.ellipse(cx, cy, sp.rx * 1.35 * pulse, sp.ry * 1.35 * pulse, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = sp.ring;
        ctx.globalAlpha = 0.62;
        ctx.lineWidth = 2.0;
        ctx.setLineDash([7, 5]);
        ctx.lineDashOffset = -t * 18;
        ctx.beginPath();
        ctx.ellipse(cx, cy, sp.rx * pulse, sp.ry * pulse, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      });

      // Ambient royal golden starlight motes & crystal chandelier sparkles across 2.0x hall
      const moteTotal = getQualityParticleScale() <= 0.55 ? 14 : 28;
      ctx.save();
      for (let m = 0; m < moteTotal; m++) {
        const seed = m * 1.6180339;
        const baseNx = 0.10 + ((seed * 0.73) % 0.80);
        const phase = (t * (0.06 + (m % 5) * 0.014) + (seed % 1)) % 1;
        const baseNy = 0.88 - phase * 0.72;
        const mx = (baseNx + Math.sin(t * 1.3 + m) * 0.012) * curMapW;
        const my = baseNy * curMapH;
        const twinkle = Math.max(0, Math.sin(phase * Math.PI) * (0.55 + 0.45 * Math.sin(t * 3.8 + m * 2.1)));
        if (twinkle <= 0.05) continue;
        ctx.globalAlpha = twinkle * 0.85;
        ctx.fillStyle = m % 3 === 0 ? '#FEF08A' : (m % 3 === 1 ? '#FBBF24' : '#FFFBEB');
        const r = m % 4 === 0 ? 3.2 : 2.1;
        ctx.beginPath();
        ctx.arc(mx, my, r, 0, Math.PI * 2);
        ctx.fill();
        if (m % 4 === 0) {
          ctx.strokeStyle = '#FEF9C3';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(mx - 6, my);
          ctx.lineTo(mx + 6, my);
          ctx.moveTo(mx, my - 6);
          ctx.lineTo(mx, my + 6);
          ctx.stroke();
        }
      }
      ctx.restore();
    } else if (mapId === 'workshop') {
      const wsFarmCtx = getFarm11Context('workshop', ds, st);
      const hovWest = Math.hypot(hoverPt.x - 0.06, hoverPt.y - 0.56) < 0.072;
      const hovEast = Math.hypot(hoverPt.x - 0.94, hoverPt.y - 0.56) < 0.072;
      drawFarmStoneRoadPortal(0.06 * MAP_W, 0.56 * MAP_H, 'west', hovWest, t);
      drawFarmStoneRoadPortal(0.94 * MAP_W, 0.56 * MAP_H, 'east', hovEast, t);

      const wsWestAlpha = getProximityRevealAlpha(0.06, 0.56, NPC_LABEL_DIST, 0.072);
      if (!isEntityFocused('farm_walk_prev') && wsWestAlpha > 0) {
        queueWorldBadge(0.06, 0.56, -34, `◀ 走路去【${wsFarmCtx.prevFarm.deptName}】`, {
          border: '#fbbf24',
          color: '#fef3c7',
          height: 23,
          fontPx: 11,
          padX: 10,
          alpha: wsWestAlpha,
        });
      }
      const wsEastAlpha = getProximityRevealAlpha(0.94, 0.56, NPC_LABEL_DIST, 0.072);
      if (!isEntityFocused('farm_walk_next') && wsEastAlpha > 0) {
        queueWorldBadge(0.94, 0.56, -34, `走路去【${wsFarmCtx.nextFarm.deptName}】▶`, {
          border: '#fbbf24',
          color: '#fef3c7',
          height: 23,
          fontPx: 11,
          padX: 10,
          alpha: wsEastAlpha,
        });
      }

      const pads = FARM_16_PLOTS;
      const synObj = (ds && typeof ds.getActiveSynergyLinks === 'function') ? ds.getActiveSynergyLinks() : { links: [] };
      const links = Array.isArray(synObj?.links) ? synObj.links : [];

      links.forEach(([i, j]) => {
        const p1 = pads[i], p2 = pads[j];
        if (!p1 || !p2) return;
        ctx.save();
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.82)';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([7, 5]);
        ctx.lineDashOffset = -t * 24;
        ctx.beginPath();
        ctx.moveTo(p1.x * MAP_W, p1.y * MAP_H);
        ctx.lineTo(p2.x * MAP_W, p2.y * MAP_H);
        ctx.stroke();
        ctx.restore();
      });

      if (!Array.isArray(st.pads)) st.pads = new Array(16).fill(null);
      while (st.pads.length < 16) st.pads.push(null);
      pads.forEach(pad => {
        const rawSlot = st.pads[pad.idx];
        const slot = (rawSlot && (rawSlot.buildingId || rawSlot.plantedSkill || (rawSlot.type && rawSlot.type !== 'empty'))) ? rawSlot : null;
        const planted = (slot && (slot.buildingId === 'skill_plot' || slot.type === 'skill_plot' || slot.plantedSkill)) ? (slot.plantedSkill || {}) : null;
        const hasPlanted = Boolean(planted);
        const hasReady = Boolean(planted && !slot.isSharedFromPeer && Number(planted.readyBatches || 0) > 0);
        const px = pad.x * MAP_W;
        const py = pad.y * MAP_H;
        const isHov = Math.hypot(hoverPt.x - pad.x, hoverPt.y - pad.y) < 0.056;
        const isNear = Math.hypot(player.x - pad.x, player.y - pad.y) < PLOT_LABEL_DIST;
        drawRaisedTimberFarmBed(px, py, t, {
          code: pad.code,
          isHovered: isHov,
          isNear,
          mode: !slot ? 'empty_workshop' : (hasPlanted ? 'planted' : 'building'),
          starBadge: hasPlanted ? resolvePlotStarBadge(planted) : '',
          readyDot: hasReady,
        });
      });
    } else if (mapId === 'neighbor' && activeDept) {
      const nbFarmCtx = getFarm11Context('neighbor', ds, st);
      const hovWest = Math.hypot(hoverPt.x - 0.06, hoverPt.y - 0.56) < 0.072;
      const hovEast = Math.hypot(hoverPt.x - 0.94, hoverPt.y - 0.56) < 0.072;
      drawFarmStoneRoadPortal(0.06 * MAP_W, 0.56 * MAP_H, 'west', hovWest, t);
      drawFarmStoneRoadPortal(0.94 * MAP_W, 0.56 * MAP_H, 'east', hovEast, t);

      const nbWestAlpha = getProximityRevealAlpha(0.06, 0.56, NPC_LABEL_DIST, 0.072);
      if (!isEntityFocused('farm_walk_prev') && nbWestAlpha > 0) {
        queueWorldBadge(0.06, 0.56, -34, `◀ 走路去【${nbFarmCtx.prevFarm.deptName}】`, {
          border: activeDept.prev?.accent || '#fbbf24',
          color: '#fef3c7',
          height: 23,
          fontPx: 11,
          padX: 10,
          alpha: nbWestAlpha,
        });
      }
      const nbEastAlpha = getProximityRevealAlpha(0.94, 0.56, NPC_LABEL_DIST, 0.072);
      if (!isEntityFocused('farm_walk_next') && nbEastAlpha > 0) {
        queueWorldBadge(0.94, 0.56, -34, `走路去【${nbFarmCtx.nextFarm.deptName}】▶`, {
          border: activeDept.next?.accent || '#fbbf24',
          color: '#fef3c7',
          height: 23,
          fontPx: 11,
          padX: 10,
          alpha: nbEastAlpha,
        });
      }

      const nbPlots16 = (global.DioramaEconomy && typeof global.DioramaEconomy.getNeighborFarm16Plots === 'function')
        ? global.DioramaEconomy.getNeighborFarm16Plots(activeDept.id)
        : FARM_16_PLOTS.map((fp, idx) => ({
            ...fp,
            plotCode: `T-${String(idx + 1).padStart(2, '0')}`,
            cropWork: null,
          }));
      const econDeptBed = global.DioramaEconomy?.getNeighborDeptById?.(activeDept.id);
      const nbHasFreshStar = !Boolean(econDeptBed?.stolen);
      nbPlots16.forEach((p, idx) => {
        const sx = p.x * MAP_W;
        const sy = p.y * MAP_H;
        const isHov = Math.hypot(hoverPt.x - p.x, hoverPt.y - p.y) < 0.056;
        const isNear = Math.hypot(player.x - p.x, player.y - p.y) < PLOT_LABEL_DIST;
        drawRaisedTimberFarmBed(sx, sy, t, {
          code: p.plotCode || `T-${String(idx + 1).padStart(2, '0')}`,
          isHovered: isHov,
          isNear,
          mode: p.cropWork ? 'planted' : 'seedling',
          accent: activeDept.accent,
          starBadge: p.cropWork ? resolvePlotStarBadge(p.cropWork) : '',
          readyDot: Boolean(p.cropWork && nbHasFreshStar),
        });
      });
    }

    // 4B. Genshin-Style Flowing Golden Ground Guidance Stream + v33.0 `OasisGoldenGuide` Floor Trail!
    const activeGoldenTarget = resolveGoldenGuideCanvasTarget(mapId, ds, st);
    if (activeGoldenTarget) {
      drawGoldenGuideFloorTrail(activeGoldenTarget, t, curMapW, curMapH);
    }
    const onboardingGround = global.OasisModules && global.OasisModules.CozyOnboarding;
    if (onboardingGround && typeof onboardingGround.drawGoldenGuidanceOnCanvas === 'function') {
      try { onboardingGround.drawGoldenGuidanceOnCanvas(ctx, curMapW, curMapH, mapId, player, t); } catch (_) {}
    } else if (onboardingGround && typeof onboardingGround.drawBreadcrumbTrail === 'function') {
      try { onboardingGround.drawBreadcrumbTrail(ctx, curMapW, curMapH, mapId, player, t); } catch (_) {}
    }

    if (activeProximityEntity && !(isCourtyardUltActiveNow && activeProximityEntity.kind !== 'coworker' && activeProximityEntity.kind !== 'live_peer')) {
      const hRefX = activeProximityEntity.kind === 'gallery_museum_artwork'
        ? (activeProximityEntity.standX ?? activeProximityEntity.x)
        : activeProximityEntity.x;
      const hRefY = activeProximityEntity.kind === 'gallery_museum_artwork'
        ? (activeProximityEntity.standY ?? activeProximityEntity.y)
        : activeProximityEntity.y;
      const hx = hRefX * curMapW;
      const hy = hRefY * curMapH;
      const isLarge = activeProximityEntity.kind === 'world_tree' || activeProximityEntity.kind === 'pizza_brick_oven';
      drawProximityHalo(hx, hy, isLarge ? 62 : 30, isLarge ? 28 : 14, 'rgba(251, 191, 36, 0.88)', t);
    }

    // 5. Depth-Sorted Y-Order World Entities Queue
    const drawQueue = [];

    if (mapId === 'studio') {
      // v22.0 Personal Assigned Desk Clean Cozy Props (Steaming Coffee Mug & Subtle Sticky Note — ZERO Blindbox Clutter!)
      const myDeskForProps = getMyAssignedDesk(ds, st);
      const curZoneForProps = global.OasisModules?.OfficeZones?.getCurrentZone?.() || st.officeZone || 'zone_1';
      if (myDeskForProps && (!myDeskForProps.zoneId || myDeskForProps.zoneId === curZoneForProps) && !isStandingLoungeDesk(myDeskForProps)) {
        const propSeat = getDeskVisualSeat(myDeskForProps);
        drawQueue.push({
          y: propSeat.y - 0.014,
          draw: () => drawMyDeskCozyProps(propSeat, st, true, t),
        });
      }

      const mvpStudio = isMvpMode();
      if (mvpStudio) {
        // Sleek Clickable Country Wing Switcher Globe Kiosk cleanly left of the North Archway `(0.345, 0.205)`!
        const curWingMeta = getCountryWingMeta(null, st);
        drawQueue.push({
          y: 0.205,
          draw: () => {
            const kx = 0.345 * MAP_W;
            const ky = 0.205 * MAP_H;
            const pulse = 0.92 + Math.sin(t * 2.5) * 0.08;
            const focused = isEntityFocused('studio_country_wing_kiosk');
            ctx.save();
            ctx.translate(kx, ky);
            // Soft sunlit ground ring
            ctx.fillStyle = focused ? 'rgba(253, 224, 71, 0.30)' : 'rgba(251, 191, 36, 0.18)';
            ctx.beginPath();
            ctx.ellipse(0, 6, 30 * pulse, 12 * pulse, 0, 0, Math.PI * 2);
            ctx.fill();
            // Wooden pedestal stand + warm parchment globe signpost
            ctx.fillStyle = '#78350F';
            ctx.strokeStyle = '#1E1B18';
            ctx.lineWidth = 2.0;
            roundedPath(ctx, -6, -14, 12, 20, 3);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = focused ? '#FEF3C7' : '#FFF8EA';
            ctx.strokeStyle = focused ? '#F59E0B' : '#1E1B18';
            ctx.lineWidth = focused ? 2.8 : 2.2;
            roundedPath(ctx, -22, -46, 44, 34, 10);
            ctx.fill();
            ctx.stroke();

            ctx.font = '20px -apple-system, BlinkMacSystemFont, "Apple Color Emoji", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('🌍', 0, -30);

            // Crisp Safari-safe vector mini-flag + centered code pill (zero Regional-Indicator emoji drift!)
            ctx.fillStyle = '#FEF3C7';
            ctx.strokeStyle = '#1E1B18';
            ctx.lineWidth = 1.5;
            roundedPath(ctx, -23, -18, 46, 15, 7.5);
            ctx.fill();
            ctx.stroke();

            // Draw crisp 12x8.5 country mini-flag at (-16.5, -14.75)
            const fx = -16.5;
            const fy = -14.75;
            const fw = 12;
            const fh = 8.5;
            ctx.save();
            ctx.beginPath();
            ctx.rect(fx, fy, fw, fh);
            ctx.clip();
            if (curWingMeta.id === 'jp') {
              ctx.fillStyle = '#FFFFFF';
              ctx.fillRect(fx, fy, fw, fh);
              ctx.fillStyle = '#DC2626';
              ctx.beginPath();
              ctx.arc(fx + fw / 2, fy + fh / 2, 2.5, 0, Math.PI * 2);
              ctx.fill();
            } else if (curWingMeta.id === 'cn') {
              ctx.fillStyle = '#DC2626';
              ctx.fillRect(fx, fy, fw, fh);
              ctx.fillStyle = '#FACC15';
              ctx.beginPath();
              ctx.arc(fx + 3.4, fy + 3.0, 1.6, 0, Math.PI * 2);
              ctx.fill();
            } else if (curWingMeta.id === 'us') {
              ctx.fillStyle = '#FFFFFF';
              ctx.fillRect(fx, fy, fw, fh);
              ctx.fillStyle = '#DC2626';
              ctx.fillRect(fx, fy, fw, 1.8);
              ctx.fillRect(fx, fy + 3.4, fw, 1.8);
              ctx.fillRect(fx, fy + 6.8, fw, 1.8);
              ctx.fillStyle = '#1D4ED8';
              ctx.fillRect(fx, fy, 5.5, 4.6);
            } else {
              ctx.fillStyle = '#DC2626';
              ctx.fillRect(fx, fy, fw, fh / 2);
              ctx.fillStyle = '#FFFFFF';
              ctx.fillRect(fx, fy + fh / 2, fw, fh / 2);
            }
            ctx.restore();
            ctx.strokeStyle = 'rgba(30,27,24,0.65)';
            ctx.lineWidth = 0.9;
            ctx.strokeRect(fx, fy, fw, fh);

            ctx.fillStyle = '#1E1B18';
            ctx.font = '900 9.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(curWingMeta.codePrefix || 'CN'), 7.5, -10.2);
            ctx.restore();

            if (!focused) {
              queueWorldBadge(
                0.345,
                0.205,
                -58,
                tScene('studio.countryKiosk.badge', '🌍 切换国家工区', '🌍 Country Hub', '🌍 国別オフィス切替'),
                {
                  minimal: false,
                  border: curWingMeta.accent || '#fbbf24',
                  color: '#fef3c7',
                  height: 22,
                  fontPx: 11,
                  padX: 9,
                  glow: 'rgba(251, 191, 36, 0.34)',
                }
              );
            }
          },
        });
      }
      if (!mvpStudio) {
        drawQueue.push({
          y: 0.212,
          draw: () => {
            drawStudioPizzaDoorWorld(0.790 * MAP_W, 0.210 * MAP_H, t);
            const pzAlpha = Math.max(0.85, getProximityRevealAlpha(0.790, 0.210, 0.22, 0.095));
            if (!isEntityFocused('studio_pizza_door') && pzAlpha > 0) {
              queueWorldBadge(
                0.790,
                0.210,
                -86,
                isEn ? '🍕 Pizza Kitchen · Click to Enter' : '🍕 披萨共创厨房 · 点我进入',
                {
                  minimal: false,
                  border: '#FB923C',
                  color: '#FEF3C7',
                  height: 23,
                  fontPx: 11.5,
                  padX: 10,
                  glow: 'rgba(251, 146, 60, 0.36)',
                  alpha: pzAlpha,
                }
              );
            }
          },
        });

        drawQueue.push({
          y: 0.222,
          draw: () => {
            drawStudioFashionBoardWorld(0.140 * MAP_W, 0.220 * MAP_H, t);
            const fbAlpha = Math.max(0.78, getProximityRevealAlpha(0.140, 0.220, 0.20, 0.088));
            if (!isEntityFocused('studio_fashion_board') && fbAlpha > 0) {
              queueWorldBadge(
                0.140,
                0.220,
                -68,
                isEn ? '🏆 Wing Fashion Top 3 · Click' : '🏆 工区穿搭颜值榜 Top 3 · 点我查看',
                {
                  minimal: true,
                  border: '#FBBF24',
                  color: '#FEF08A',
                  height: 22,
                  fontPx: 11,
                  padX: 9,
                  alpha: fbAlpha,
                }
              );
            }
          },
        });

        drawQueue.push({
          y: 0.292,
          draw: () => {
            drawStudioJukeboxLoungeVfx(0.900 * MAP_W, 0.290 * MAP_H, t);
            const jbAlpha = getProximityRevealAlpha(0.900, 0.290, NPC_LABEL_DIST, 0.095);
            if (!isEntityFocused('jukebox_station') && jbAlpha > 0) {
              queueWorldBadge(
                0.900,
                0.290,
                -52,
                isEn
                  ? '🎵 Office Jukebox · Click to Queue'
                  : '🎵 大厅点歌台 · 点我点歌',
                {
                  minimal: true,
                  border: '#fbbf24',
                  color: '#fef08a',
                  height: 22,
                  fontPx: 11,
                  padX: 10,
                  alpha: jbAlpha,
                }
              );
            }
          },
        });

        drawQueue.push({
          y: 0.880,
          draw: () => {
            drawStudioGachaDoorWorld(0.600 * MAP_W, 0.880 * MAP_H, t);
            const gpAlpha = Math.max(0.85, getProximityRevealAlpha(0.600, 0.880, 0.22, 0.092));
            if (!isEntityFocused('studio_gacha_portal') && gpAlpha > 0) {
              queueWorldBadge(
                0.600,
                0.880,
                -78,
                isEn ? '🌌 Golden Fruit Wish Hall · Click' : '🌌 命运金果祈愿殿 · 点我进入',
                {
                  minimal: false,
                  border: '#c084fc',
                  color: '#f3e8ff',
                  height: 23,
                  fontPx: 11.5,
                  padX: 10,
                  glow: 'rgba(192, 132, 252, 0.36)',
                  alpha: gpAlpha,
                }
              );
            }
          },
        });
      }

      // Central Painted Crystal Halo & Sparkles in `studio` (non-MVP only; MVP keeps office wing 100% calm & focused!)
      if (!mvpStudio) {
        const studioHolo = (mapMeta && mapMeta.holoConsole) || { x: 0.500, y: 0.525 };
        drawQueue.push({
          y: studioHolo.y,
          draw: () => {
            const sx = studioHolo.x * MAP_W;
            const sy = studioHolo.y * MAP_H;
            const pulse = 0.88 + Math.sin(t * 2.8) * 0.12;
            ctx.save();
            ctx.strokeStyle = `rgba(56, 189, 248, ${(0.42 * pulse).toFixed(2)})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(sx, sy + 18, 30 * pulse, 12 * pulse, 0, 0, Math.PI * 2);
            ctx.stroke();
            for (let i = 0; i < 4; i++) {
              const ang = t * 1.4 + i * (Math.PI / 2);
              const mx = sx + Math.cos(ang) * 24;
              const my = sy - 8 + Math.sin(ang * 1.6) * 14;
              ctx.fillStyle = i % 2 === 0 ? 'rgba(125, 211, 252, 0.82)' : 'rgba(253, 224, 71, 0.78)';
              ctx.beginPath();
              ctx.arc(mx, my, 2.2, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
            const wpAlpha = getProximityRevealAlpha(studioHolo.x, studioHolo.y, NPC_LABEL_DIST, 0.072);
            if (!isEntityFocused('studio_teleport_waypoint') && wpAlpha > 0) {
              queueWorldBadge(
                studioHolo.x,
                studioHolo.y,
                -62,
                isEn ? '💠 Teleport Waypoint · Click or [E]' : '💠 传送锚点 · 点击或按 [E] 打开 11 部门导览',
                {
                  minimal: true,
                  border: '#38bdf8',
                  color: '#e0f2fe',
                  height: 21,
                  fontPx: 11,
                  padX: 9,
                  alpha: wpAlpha,
                }
              );
            }
          },
        });
      }

      // Wandering Guide Corgi Pet "🐶 小绿" (Supports `CozyOnboarding.getXiaoduLeadState` golden trail escort!)
      const studioLeadState = global.OasisModules?.CozyOnboarding?.getXiaoduLeadState?.('studio', player, t);
      const hasStudioLeadOverride = Boolean(
        studioLeadState &&
        studioLeadState.active !== false &&
        Number.isFinite(Number(studioLeadState.x)) &&
        Number.isFinite(Number(studioLeadState.y))
      );
      const effPetX = hasStudioLeadOverride ? Number(studioLeadState.x) : pet.x;
      const effPetY = hasStudioLeadOverride ? Number(studioLeadState.y) : pet.y;
      drawQueue.push({
        y: effPetY,
        draw: () => {
          const px = effPetX * MAP_W;
          const py = effPetY * MAP_H;
          const isMoving = hasStudioLeadOverride
            ? Boolean(studioLeadState.moving !== false)
            : (pet.waypoints && pet.waypoints.length > 0 && pet.pauseTimer <= 0 &&
                (pet.mode === 'welcome_trot' || pet.mode === 'leading' || pet.mode === 'patrol') &&
                !(pet.mode === 'patrol' && Math.hypot(player.x - pet.x, player.y - pet.y) < 0.078));

          let petKey = 'pet_corgi_sit';
          let bob = Math.abs(Math.sin(t * 3.2)) * 1.4;
          if ((hasStudioLeadOverride || pet.mode === 'leading') && isMoving) {
            const cycle = Math.floor(t * 9) % 3;
            petKey = cycle === 0 ? 'pet_corgi_walk1' : cycle === 1 ? 'pet_corgi_walk2' : 'pet_corgi_hop';
            bob = Math.abs(Math.sin(t * 14)) * 3.4;
          } else if (isMoving) {
            petKey = Math.floor(pet.animClock * 7.5) % 2 === 0 ? 'pet_corgi_walk1' : 'pet_corgi_walk2';
            bob = Math.abs(Math.sin(pet.animClock * 12)) * 2.5;
          } else if (pet.barkTimer > 0 && Math.floor(t * 4) % 4 === 0) {
            petKey = 'pet_corgi_hop';
            bob = 3.2;
          }

          const effFacing = hasStudioLeadOverride && studioLeadState.facing
            ? (studioLeadState.facing < 0 ? -1 : 1)
            : pet.facing;
          drawSprite(petKey, px, py, 44, {
            bob,
            flip: effFacing,
            shadowWidthRatio: 0.34,
          });

          const leadBubble = hasStudioLeadOverride
            ? String(studioLeadState.bubble || studioLeadState.speech || studioLeadState.text || '').trim()
            : '';
          const isPetFocused = isEntityFocused('pet_guide_xiaodu');
          const isOnboardingLeading = Boolean(leadBubble && global.OasisModules?.CozyOnboarding?.isActive?.());
          // Hide pet overhead labels by default in lobby; reveal ONLY when hovered/clicked or during active onboarding!
          if (isOnboardingLeading) {
            queueWorldBadge(effPetX, effPetY, -52, leadBubble, {
              border: '#fbbf24',
              color: '#fef3c7',
              height: 22,
              fontPx: 11,
              padX: 10,
              glow: 'rgba(251, 191, 36, 0.35)',
            });
          } else if (!isPetFocused && isWorldPtHovered(effPetX, effPetY, 0.052)) {
            const msg = pet.barkTimer > 0 && pet.barkBubble ? pet.barkBubble : '🐶 小绿 · 点我带你逛';
            queueWorldBadge(effPetX, effPetY, -50, msg, {
              minimal: true,
              border: '#f59e0b',
              height: 20,
              fontPx: 11,
              padX: 8,
            });
          }
        },
      });

      const decoySeat = (st.astral && st.decoy?.active && st.decoy.mapId === 'studio')
        ? getDecoyDeskSeat(ds, st)
        : null;
      const perceivedX = decoySeat ? decoySeat.x : (st.astral ? -9 : player.x);
      const perceivedY = decoySeat ? decoySeat.y : (st.astral ? -9 : player.y);

      const occupiedLiveDesksDraw = (global.OasisModules && global.OasisModules.LiveCoop && typeof global.OasisModules.LiveCoop.getOccupiedDeskIndicesInStudio === 'function')
        ? global.OasisModules.LiveCoop.getOccupiedDeskIndicesInStudio()
        : null;

      const zoneCorridorMeta = (global.OasisModules && global.OasisModules.OfficeZones && typeof global.OasisModules.OfficeZones.getCorridorPortalForStudio === 'function')
        ? global.OasisModules.OfficeZones.getCorridorPortalForStudio()
        : null;
      if (!mvpStudio && zoneCorridorMeta && !global.OasisModules?.CozyOnboarding?.isActive?.()) {
        drawQueue.push({
          y: zoneCorridorMeta.y,
          draw: () => {
            drawProximityHalo(zoneCorridorMeta.x * MAP_W, (zoneCorridorMeta.y + 0.025) * MAP_H, 26, 12, 'rgba(56, 189, 248, 0.72)', t);
            const corrAlpha = getProximityRevealAlpha(zoneCorridorMeta.x, zoneCorridorMeta.y, NPC_LABEL_DIST, 0.062);
            if (!isEntityFocused('zone_corridor_arch') && corrAlpha > 0) {
              queueWorldBadge(zoneCorridorMeta.x, zoneCorridorMeta.y, -20, zoneCorridorMeta.labelZh, {
                minimal: true,
                border: zoneCorridorMeta.targetZone === 'zone_2' ? '#38bdf8' : '#34d399',
                color: '#f0f9ff',
                height: 21,
                fontPx: 11,
                padX: 9,
                alpha: corrAlpha,
              });
            }
          },
        });
      }

      const zoomCulling = camera.halfVisX < 0.48;
      coworkers.forEach(cw => {
        const snapPre = getCoworkerSocialSnapshot(cw, ds, st);
        if (occupiedLiveDesksDraw && occupiedLiveDesksDraw.has(cw.deskIdx)) {
          if (!snapPre.isFriend) return;
        }
        if (
          zoomCulling &&
          !snapPre.isFriend &&
          (Math.abs(cw.x - camera.cx) > camera.halfVisX + 0.12 || Math.abs(cw.y - camera.cy) > camera.halfVisY + 0.14)
        ) {
          return;
        }
        drawQueue.push({
          y: cw.y,
          draw: () => {
            const cx = cw.x * MAP_W;
            const cy = cw.y * MAP_H;
            const snap = getCoworkerSocialSnapshot(cw, ds, st);
            const nearPerceived = Math.hypot(perceivedX - cw.x, perceivedY - cw.y) < 0.072;
            const typingBob =
              (cw.state === 'online' || cw.state === 'ai_pair') ? Math.abs(Math.sin(t * 8.2 + cw.phase)) * 0.9 :
              Math.abs(Math.sin(t * 4.0 + cw.phase)) * 1.4;
            const teaJoyActive = cw.teaJoyUntil && performance.now() < cw.teaJoyUntil;
            const greetHop = teaJoyActive
              ? Math.abs(Math.sin(t * 11.5)) * 3.6
              : (nearPerceived ? Math.abs(Math.sin(t * 6.5)) * 1.8 : 0);

            if (snap.isFriend) {
              const fPulse = 0.94 + Math.sin(t * 3.4 + cw.phase) * 0.06;
              ctx.save();
              ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
              ctx.beginPath();
              ctx.ellipse(cx, cy + 4, 24 * fPulse, 10.5 * fPulse, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = 'rgba(251, 191, 36, 0.62)';
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.ellipse(cx, cy + 4, 24 * fPulse, 10.5 * fPulse, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
             } else if (cw.state === 'ai_pair' || cw.state === 'collab') {
              ctx.save();
              ctx.strokeStyle = cw.state === 'ai_pair'
                ? 'rgba(192, 132, 252, 0.38)'
                : 'rgba(250, 204, 21, 0.36)';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.ellipse(cx, cy + 3, 20, 8.5, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }

            const isToastingNow = Boolean(cw.toastPhase);
            const clinkHop = isToastingNow ? Math.abs(Math.sin(t * 10.5)) * 3.2 : 0;

            if (cw.isSeated && !isToastingNow) {
              if (snap.isFriend) {
                drawWorldAvatarOrFallback(
                  cx,
                  cy + 5,
                  58,
                  {
                    pose: 'seated',
                    facing: -(cw.seatFlip || 1),
                    walkPhase: t * 5.6 + cw.phase,
                    bob: typingBob + greetHop,
                    species: resolveSpriteSpecies(cw.sprite),
                    coworkerId: cw.id,
                  },
                  () => {
                    drawSeatedWorkerSprite(cw.seatSprite, cx, cy, { height: 58, bob: typingBob + greetHop, flip: cw.seatFlip, fallbackKey: cw.sprite });
                    drawEquippedOutfitIfAvailable(cx, cy, 58, { pose: 'seated', facing: -(cw.seatFlip || 1), bob: typingBob + greetHop, coworkerId: cw.id });
                  }
                );
              } else {
                drawSeatedWorkerSprite(cw.seatSprite, cx, cy, {
                  height: 58,
                  bob: typingBob + greetHop,
                  flip: cw.seatFlip,
                  fallbackKey: cw.sprite,
                });
              }
            } else {
              if (snap.isFriend) {
                const isCwMoving = Boolean(cw.toastPhase === 'jog_in' || cw.toastPhase === 'jog_back' || cw.pacesAtBar);
                drawWorldAvatarOrFallback(
                  cx,
                  cy,
                  50,
                  {
                    pose: isCwMoving ? 'walk' : 'stand',
                    facing: cw.flip || 1,
                    walkPhase: isCwMoving ? (t * 9.5 + cw.phase) : 0,
                    bob: typingBob + greetHop + clinkHop,
                    species: resolveSpriteSpecies(cw.sprite),
                    coworkerId: cw.id,
                  },
                  () => {
                    drawSprite(cw.sprite, cx, cy, 48, { bob: typingBob + greetHop + clinkHop, flip: cw.flip || 1 });
                    drawEquippedOutfitIfAvailable(cx, cy, 48, { pose: 'walk', facing: cw.flip || 1, bob: typingBob + greetHop + clinkHop, coworkerId: cw.id });
                  }
                );
              } else {
                drawSprite(cw.sprite, cx, cy, 48, {
                  bob: typingBob + greetHop + clinkHop,
                  flip: cw.flip || 1,
                });
              }
            }

            // v11.0 Clinking Two Warm Nanyang Teh-Tarik Cups Between Player & Friend!
            if (cw.toastPhase === 'clink' || cw.toastPhase === 'jog_in') {
              const midPx = ((player.x + cw.x) * 0.5) * MAP_W;
              const midPy = ((player.y + cw.y) * 0.5) * MAP_H - 26 - Math.abs(Math.sin(t * 8.0)) * 3.5;
              const tilt = Math.sin(t * 8.0) * 0.16;
              ctx.save();
              ctx.translate(midPx, midPy);
              for (const sideSign of [-1, 1]) {
                ctx.save();
                ctx.translate(sideSign * 6.5, 0);
                ctx.rotate(-sideSign * (0.18 + Math.abs(tilt)));
                ctx.fillStyle = '#fef3c7';
                ctx.strokeStyle = '#92400e';
                ctx.lineWidth = 1.2;
                roundedPath(ctx, -4.2, -6.5, 8.4, 11, 3);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#d97706';
                roundedPath(ctx, -3.2, -3.5, 6.4, 7, 2);
                ctx.fill();
                ctx.restore();
              }
              ctx.restore();

              if (cw.toastBubble) {
                queueWorldBadge(cw.x, cw.y, -74, cw.toastBubble, {
                  bgTop: 'rgba(72, 42, 16, 0.95)',
                  bg: 'rgba(42, 24, 10, 0.97)',
                  border: '#fbbf24',
                  color: '#fef3c7',
                  font: '700 10.5px -apple-system, "PingFang SC", sans-serif',
                  height: 22,
                  padX: 11,
                  glow: 'rgba(251, 191, 36, 0.36)',
                });
              }
            }

            const isCwFocused = isEntityFocused(cw.id);
            if (!isCwFocused) {
              // Tiny clean 4-Color Online Status Dot (`#22c55e` / `#facc15` / `#c084fc` / `#38bdf8`)
              const rPulse = 3.0 + Math.sin(t * 2.8 + cw.phase) * 0.35;
              ctx.save();
              ctx.fillStyle = snap.isFriend ? 'rgba(251, 191, 36, 0.32)' : snap.infoflowGlow;
              ctx.beginPath();
              ctx.arc(cx, cy - 50, rPulse + 2.0, 0, Math.PI * 2);
              ctx.fill();

              ctx.fillStyle = snap.infoflowColor;
              ctx.strokeStyle = snap.isFriend ? '#fbbf24' : 'rgba(11, 17, 32, 0.88)';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.arc(cx, cy - 50, rPulse, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.restore();

              // v33.0 Clean Office Desk View: Hide seated coworkers' overhead name/status pill by default unless mouse-hovered; restore immediately when standing/walking!
              const isSeatedQuietAtDesk = Boolean(cw.isSeated && !isToastingNow);
              const cwAlpha = isSeatedQuietAtDesk
                ? (rawHoveredId === cw.id ? 1.0 : 0)
                : getProximityRevealAlpha(cw.x, cw.y, NPC_LABEL_DIST, 0.048);
              if (cwAlpha > 0) {
                const displayName = snap.isFriend ? snap.alias : (cw.species || snap.alias || snap.anonName);
                const cwTag = snap.isFriend
                  ? `💛 ${displayName} · ${snap.roleShort} · ${snap.statusTiny}`
                  : `${displayName} · ${snap.roleShort}`;
                queueWorldBadge(
                  cw.x,
                  cw.y,
                  -60,
                  cwTag,
                  {
                    plaqueStyle: snap.isFriend ? 'gold_crest' : undefined,
                    minimal: true,
                    border: snap.isFriend ? '#fbbf24' : snap.infoflowColor,
                    color: snap.isFriend ? '#fef08a' : '#f8fafc',
                    height: 21,
                    fontPx: 11,
                    padX: 9,
                    isFriendTag: snap.isFriend,
                    alpha: cwAlpha,
                  }
                );
              }
            }
          },
        });
      });

      if (st.astral && st.decoy && st.decoy.active && st.decoy.mapId === 'studio') {
        const decoyVis = getDecoyDeskSeat(ds, st);
        const curStudioZone = global.OasisModules?.OfficeZones?.getCurrentZone?.() || st.officeZone || '';
        const showDecoyInZone = !curStudioZone || !decoyVis.zoneId || decoyVis.zoneId === curStudioZone;
        if (showDecoyInZone) {
          const decoySpecies = getPlayerAvatarSpecies(ds, st);
          ctx.save();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.36)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([5, 5]);
          ctx.lineDashOffset = -t * 16;
          ctx.beginPath();
          ctx.moveTo(decoyVis.x * MAP_W, decoyVis.y * MAP_H - 22);
          ctx.lineTo(player.x * MAP_W, player.y * MAP_H - 26);
          ctx.stroke();
          ctx.restore();

          drawQueue.push({
            y: decoyVis.y,
            draw: () => {
              const dx = decoyVis.x * MAP_W;
              const dy = decoyVis.y * MAP_H;
              const dBob = Math.abs(Math.sin(t * 9.0)) * 1.1;
              if (decoyVis.seated) {
                drawPlayerSpeciesWorldAvatar(dx, dy, 58, {
                  pose: 'seated',
                  facing: -(decoyVis.seatFlip || 1),
                  walkPhase: t * 6.0,
                  bob: dBob,
                  species: decoySpecies,
                });
              } else {
                const decFace = dx < MAP_W * 0.5 ? 1 : -1;
                drawPlayerSpeciesWorldAvatar(dx, dy, 52, {
                  pose: 'stand',
                  facing: decFace,
                  walkPhase: 0,
                  bob: dBob,
                  species: decoySpecies,
                });
              }
              queueWorldBadge(decoyVis.x, decoyVis.y, -56, isEn ? '🥸 Decoy' : '🥸 摸鱼替身', {
                minimal: true,
                border: '#c084fc',
                height: 20,
              });
            },
          });
        }
      }
    } else if (mapId === 'palace') {
      // v33.9 Full-Bleed Rectangular Royal Starlight Palace — 3 Royal Showcase Landmarks + Concierge!
      // 1. Central Royal Physical Gifts Concierge (`0.50, 0.245` cleanly behind the curved mahogany desk!)
      drawQueue.push({
        y: 0.245,
        draw: () => {
          const bx = 0.500 * curMapW;
          const by = 0.245 * curMapH;
          // Royal gilded marble podium base
          ctx.save();
          ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(bx, by + 10, 44, 16, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          drawWorldAvatarOrFallback(bx, by, 64, {
            pose: 'stand',
            facing: player.x < 0.5 ? -1 : 1,
            species: 'shiba',
            outfit: 'outfit_108',
            bob: Math.abs(Math.sin(t * 2.4)) * 1.6,
          }, () => {
            drawSprite('char_shiba', bx, by, 60, {
              bob: Math.abs(Math.sin(t * 2.4)) * 1.6,
              flip: player.x < 0.5 ? -1 : 1,
            });
          });
          if (!isEntityFocused('palace_concierge')) {
            queueWorldBadge(
              0.500,
              0.245,
              -74,
              triScene(
                '🎁 皇室实物豪礼总台 · 换现实大奖',
                '🎁 Royal Physical Gifts · Redeem Merch',
                '🎁 皇室実物ギフト総台・景品交換',
                curLang
              ),
              {
                minimal: false,
                border: '#FACC15',
                color: '#FEF08A',
                height: 26,
                fontPx: 12.5,
                padX: 13,
                pearls: true,
                glow: 'rgba(250, 204, 21, 0.45)',
                alpha: 0.96,
              }
            );
          }
        },
      });

      // 2. West Grand Showcase: 5★ Legendary Outfits Stage (`0.20, 0.515`)
      drawQueue.push({
        y: 0.515,
        draw: () => {
          const ox = 0.200 * curMapW;
          const oy = 0.515 * curMapH;
          const floatBob = Math.sin(t * 2.3) * 3.0;
          ctx.save();
          ctx.fillStyle = '#1E1B4B';
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.ellipse(ox, oy + 8, 42, 16, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          const rotOutfits = ['outfit_091', 'outfit_096', 'outfit_101', 'outfit_107'];
          const showcaseOutfitId = rotOutfits[Math.floor(t * 0.28) % rotOutfits.length];
          drawPlayerSpeciesWorldAvatar(ox, oy - 4, 62, {
            pose: 'stand',
            facing: 1,
            species: 'cat',
            outfit: showcaseOutfitId,
            bob: floatBob,
          });

          if (!isEntityFocused('palace_legendary_outfits')) {
            queueWorldBadge(
              0.200,
              0.515,
              -82,
              triScene(
                '👑 传说神装圣衣展台 · 5★流光羽翼/飞剑',
                '👑 Legendary 5★ Outfits Stage',
                '👑 伝説5★衣装ステージ',
                curLang
              ),
              {
                minimal: false,
                border: '#E879F9',
                color: '#FAE8FF',
                height: 25,
                fontPx: 12,
                padX: 12,
                glow: 'rgba(217, 70, 239, 0.40)',
                alpha: 0.95,
              }
            );
          }
        },
      });

      // 3. East Grand Vault: Legendary SR/SSR Pet Scroll Vault (`0.80, 0.515`)
      drawQueue.push({
        y: 0.515,
        draw: () => {
          const sx = 0.800 * curMapW;
          const sy = 0.515 * curMapH;
          const scrollFloat = Math.sin(t * 2.7 + 0.8) * 5.0;

          ctx.save();
          // Royal navy & brushed gold pedestal
          ctx.fillStyle = '#0F172A';
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.ellipse(sx, sy + 8, 42, 16, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Levitating golden contract scroll + orbiting crystal runes
          ctx.translate(sx, sy - 34 + scrollFloat);
          const auraG = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
          auraG.addColorStop(0, 'rgba(253, 224, 71, 0.65)');
          auraG.addColorStop(0.6, 'rgba(56, 189, 248, 0.25)');
          auraG.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = auraG;
          ctx.beginPath();
          ctx.arc(0, 0, 34, 0, Math.PI * 2);
          ctx.fill();

          // Golden scroll parchment
          ctx.fillStyle = '#FEF3C7';
          ctx.strokeStyle = '#92400E';
          ctx.lineWidth = 2.2;
          roundedPath(ctx, -18, -22, 36, 44, 5);
          ctx.fill();
          ctx.stroke();
          // Top & bottom gold rollers
          ctx.fillStyle = '#F59E0B';
          ctx.strokeStyle = '#1E1B18';
          ctx.lineWidth = 2;
          roundedPath(ctx, -23, -25, 46, 7, 3.5);
          ctx.fill();
          ctx.stroke();
          roundedPath(ctx, -23, 18, 46, 7, 3.5);
          ctx.fill();
          ctx.stroke();
          // Crimson SSR wax seal + star
          ctx.fillStyle = '#DC2626';
          ctx.beginPath();
          ctx.arc(0, 0, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FEF08A';
          ctx.font = '900 9px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('SSR', 0, 0.5);
          ctx.restore();

          if (!isEntityFocused('palace_pet_scroll_vault')) {
            queueWorldBadge(
              0.800,
              0.515,
              -82,
              triScene(
                '📜 传说灵宠契约宝柜 · SR/SSR宠物自制券',
                '📜 Legendary SR/SSR Pet Scroll Vault',
                '📜 伝説SR/SSRペット自作券宝庫',
                curLang
              ),
              {
                minimal: false,
                border: '#38BDF8',
                color: '#E0F2FE',
                height: 25,
                fontPx: 12,
                padX: 12,
                glow: 'rgba(56, 189, 248, 0.40)',
                alpha: 0.95,
              }
            );
          }
        },
      });
    } else if (mapId === 'gacha_hall') {
      // v33.5 Walkable Starlight Gacha Hall (`gacha_hall`) — Clean Direct Multi-Category Pull & 5★ Outfit Try-On!
      drawQueue.push({
        y: 0.500,
        draw: () => {
          if (!isEntityFocused('gacha_summon_altar')) {
            queueWorldBadge(
              0.500,
              0.500,
              -74,
              triScene(
                '🎰 星盘抽卡池 · 点击或按 [E] 抽卡（直抽多品类5★SSR萌宠/华服）',
                '🎰 Starlight Gacha Pool · Click or [E] to Pull (5★ Pets & Outfits)',
                '🎰 星盤ガチャプール・クリック / [E] でガチャ（5★ペット・衣装）',
                curLang
              ),
              {
                minimal: false,
                border: '#FACC15',
                color: '#FEF08A',
                height: 27,
                fontPx: 12.5,
                padX: 13,
                pearls: true,
                glow: 'rgba(250, 204, 21, 0.48)',
                alpha: 1.0,
              }
            );
          }
          const stageAlpha = Math.max(0.88, getProximityRevealAlpha(0.225, 0.355, 0.24, 0.105));
          if (!isEntityFocused('gacha_outfit_stage') && stageAlpha > 0) {
            queueWorldBadge(
              0.225,
              0.355,
              -58,
              triScene(
                '👑 5★ 传说华服展台 · 点击试穿六翼/御剑/星盘/虹翼',
                '👑 5★ Legendary Outfit Stage · Click to Try On',
                '👑 5★ 伝説衣装ステージ・クリックで試着',
                curLang
              ),
              {
                minimal: false,
                border: '#F472B6',
                color: '#FDF2F8',
                height: 24,
                fontPx: 11.5,
                padX: 11,
                glow: 'rgba(244, 114, 182, 0.40)',
                alpha: stageAlpha,
              }
            );
          }
        },
      });
    } else if (mapId === 'gacha') {
      // Dedicated `🌌 星穹祈愿殿` Progressive-Disclosure Interactive Landmarks
      drawQueue.push({
        y: 0.340,
        draw: () => {
          const altAlpha = Math.max(0.95, getProximityRevealAlpha(0.500, 0.340, 0.24, 0.140));
          if (!isEntityFocused('gacha_altar') && altAlpha > 0) {
            queueWorldBadge(
              0.500,
              0.340,
              -72,
              isEn
                ? '🌠 Starlight Wish Altar · Click to Pull'
                : '🌠 星穹祈愿祭坛 · 点我抽卡（80保底）',
              {
                minimal: false,
                border: '#facc15',
                color: '#fef08a',
                height: 26,
                fontPx: 12,
                padX: 12,
                pearls: true,
                glow: 'rgba(250, 204, 21, 0.44)',
                alpha: altAlpha,
              }
            );
          }
          const prevAlpha = Math.max(0.88, getProximityRevealAlpha(0.120, 0.540, 0.20, 0.095));
          if (!isEntityFocused('gacha_preview_left') && prevAlpha > 0) {
            queueWorldBadge(
              0.120,
              0.540,
              -48,
              isEn ? '🎬 Preview 5★ Cinema · Click' : '🎬 试看 5★ 抽卡大片 · 点我',
              {
                minimal: true,
                border: '#c084fc',
                color: '#f3e8ff',
                height: 22,
                fontPx: 11,
                padX: 10,
                alpha: prevAlpha,
              }
            );
          }
          const exitAlpha = getProximityRevealAlpha(0.500, 0.900, 0.18, 0.090);
          if (!isEntityFocused('gacha_exit_south') && exitAlpha > 0) {
            queueWorldBadge(
              0.500,
              0.900,
              -42,
              isEn ? '🚪 Return to Office Hall · Click' : '🚪 返回办公大厅 · 点我',
              {
                minimal: true,
                border: '#a78bfa',
                color: '#ede9fe',
                height: 22,
                fontPx: 11,
                padX: 10,
                alpha: exitAlpha,
              }
            );
          }
        },
      });
    } else if (mapId === 'pizza_kitchen') {
      // Dedicated `🍕 披萨共创厨房` Permanent Oven Badge & Warm Station Badges
      drawQueue.push({
        y: 0.280,
        draw: () => {
          if (!isEntityFocused('pizza_brick_oven')) {
            queueWorldBadge(
              0.500,
              0.280,
              -66,
              isEn
                ? '🔥 Brick Pizza Oven · Click to Open Pan'
                : '🔥 砖窑披萨烤箱 · 点我打开烤盘拼作品',
              {
                minimal: false,
                border: '#FB923C',
                color: '#FEF08A',
                height: 27,
                fontPx: 12.5,
                padX: 13,
                pearls: true,
                glow: 'rgba(251, 146, 60, 0.46)',
                alpha: 1.0,
              }
            );
          }
          const doughAlpha = Math.max(0.86, getProximityRevealAlpha(0.180, 0.480, 0.22, 0.100));
          if (!isEntityFocused('pizza_dough_station') && doughAlpha > 0) {
            queueWorldBadge(
              0.180,
              0.480,
              -48,
              isEn ? '🥖 R&D Dough Station · Click' : '🥖 研发揉面台 · 点我上传胚子',
              {
                minimal: true,
                border: '#FBBF24',
                color: '#FEF3C7',
                height: 22,
                fontPx: 11,
                padX: 10,
                alpha: doughAlpha,
              }
            );
          }
          const topAlpha = Math.max(0.86, getProximityRevealAlpha(0.820, 0.480, 0.22, 0.100));
          if (!isEntityFocused('pizza_topping_bar') && topAlpha > 0) {
            queueWorldBadge(
              0.820,
              0.480,
              -48,
              isEn ? '🍅 Topping Bar · Click' : '🍅 产品&业务配料吧 · 点我加秘料',
              {
                minimal: true,
                border: '#FB7185',
                color: '#FFE4E6',
                height: 22,
                fontPx: 11,
                padX: 10,
                alpha: topAlpha,
              }
            );
          }
          const exitAlpha = Math.max(0.75, getProximityRevealAlpha(0.500, 0.900, 0.22, 0.095));
          if (!isEntityFocused('pizza_exit_south') && exitAlpha > 0) {
            queueWorldBadge(
              0.500,
              0.900,
              -38,
              isEn ? '🚪 Return to Office Hall · Click' : '🚪 返回办公大厅 · 点我',
              {
                minimal: true,
                border: '#F59E0B',
                color: '#FEF3C7',
                height: 22,
                fontPx: 11,
                padX: 10,
                alpha: exitAlpha,
              }
            );
          }
        },
      });
    } else if (mapId === 'sanctuary') {
      if (sanctuaryMode === 'bp_healing') {
        // Moonlit BP Healing Temple: Warm BP Counselor atop the circular raised marble altar (`0.50, 0.34`)!
        drawQueue.push({
          y: 0.340,
          draw: () => {
            const bpx = 0.500 * MAP_W;
            const bpy = 0.340 * MAP_H;
            const pulse = 0.90 + Math.sin(t * 2.2) * 0.10;
            // Glowing silver-amber sacred sanctuary aura beneath the BP Counselor on the marble dais
            ctx.save();
            const halo = ctx.createRadialGradient(bpx, bpy - 12, 8, bpx, bpy - 12, 66 * pulse);
            halo.addColorStop(0, 'rgba(254, 240, 138, 0.44)');
            halo.addColorStop(0.55, 'rgba(191, 219, 254, 0.22)');
            halo.addColorStop(1, 'rgba(147, 197, 253, 0)');
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(bpx, bpy - 12, 66 * pulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            drawCloakedLighthouseElder(bpx, bpy, t, true);
            if (!isEntityFocused('bp_temple_guardian')) {
              queueWorldBadge(
                0.500,
                0.340,
                -68,
                triScene(
                  '🩺 BP 疗愈师 · 🔒 匿名与 BP 对话（BP 不知道你是谁）',
                  '🩺 BP Counselor · 🔒 Anonymous Chat (BP never knows who you are)',
                  '🩺 BP カウンセラー・🔒 匿名で BP に相談（誰かは分かりません）',
                  curLang
                ),
                {
                  minimal: false,
                  border: '#C8D7F4',
                  color: '#FEF08A',
                  height: 25,
                  fontPx: 12,
                  padX: 12,
                  glow: 'rgba(147, 197, 253, 0.48)',
                }
              );
            }
          },
        });
      } else {
        const altarY = (ds.MAPS.sanctuary.altarCenter?.y || 0.560);
        const sbPos = (mapMeta && mapMeta.sunlightBoardPos) || { x: 0.865, y: 0.455 };
        drawQueue.push({
          y: altarY,
          draw: () => {
            drawSanctuaryWorldTree(dt, t, st, ds);
            const treeAlpha = Math.max(0.86, getProximityRevealAlpha(0.500, altarY, 0.26, 0.120));
            const treeLabel =
              activeSanctuaryTreeVis === 'withered'
                ? triScene('🔥 焦烬世界树 · 点击或按 [E] 匿名倾诉', '🔥 Ash World Tree · Click or [E]', '🔥 灰燼の世界樹・クリック / [E]', curLang)
                : activeSanctuaryTreeVis === 'petrified'
                  ? triScene('❄️ 冰封世界树（许愿池结冰）· 点击或按 [E] 唤醒', '❄️ Frozen World Tree · Click or [E]', '❄️ 氷雪の世界樹・クリック / [E]', curLang)
                  : triScene('🌳 世界树 · 点击或按 [E] 匿名留言', '🌳 World Tree · Click or [E] to Post', '🌳 世界樹・クリック / [E] で匿名投稿', curLang);
            const treeBorder =
              activeSanctuaryTreeVis === 'withered' ? '#FB923C' :
              activeSanctuaryTreeVis === 'petrified' ? '#7DD3FC' : '#67E8F9';
            if (!isEntityFocused('world_tree_altar') && !treeTeaParty.active && treeAlpha > 0) {
              queueWorldBadge(0.500, altarY, -54, treeLabel, {
                minimal: false,
                border: treeBorder,
                color: '#FEF08A',
                height: 24,
                fontPx: 11.5,
                padX: 11,
                glow: activeSanctuaryTreeVis === 'withered' ? 'rgba(249, 115, 22, 0.44)' : 'rgba(103, 232, 249, 0.38)',
                alpha: treeAlpha,
              });
            }
            const sbAlpha = Math.max(0.84, getProximityRevealAlpha(sbPos.x, sbPos.y, 0.24, 0.095));
            if (!isEntityFocused('sunlight_board') && sbAlpha > 0) {
              queueWorldBadge(
                sbPos.x,
                sbPos.y,
                -50,
                triScene('📢 部门公告 · 点击或按 [E] 查看', '📢 Dept Announcements · Click or [E]', '📢 部門のお知らせ・クリック / [E]', curLang),
                {
                  minimal: false,
                  border: '#fbbf24',
                  color: '#fef08a',
                  height: 23,
                  fontPx: 11.5,
                  padX: 10,
                  glow: 'rgba(251, 191, 36, 0.34)',
                  alpha: sbAlpha,
                }
              );
            }
          },
        });

        // Quick-entry Moonlit BP Healing Guardian beside World Tree roots (`0.260, 0.560`)
        drawQueue.push({
          y: 0.560,
          draw: () => {
            const bpx = 0.260 * MAP_W;
            const bpy = 0.560 * MAP_H;
            drawCloakedLighthouseElder(bpx, bpy, t, Boolean(st.bpLiveOnline));
            const bpAlpha = Math.max(0.88, getProximityRevealAlpha(0.260, 0.560, 0.28, 0.095));
            if (!isEntityFocused('sanctuary_bp_guardian') && bpAlpha > 0) {
              queueWorldBadge(
                0.260,
                0.560,
                -62,
                triScene(
                  '🔒 匿名与 BP 对话（BP 不知道你是谁）',
                  '🔒 Anonymous BP Chat (BP never knows who you are)',
                  '🔒 匿名で BP に相談（誰かは分かりません）',
                  curLang
                ),
                {
                  minimal: false,
                  border: '#C8D7F4',
                  color: '#DBEAFE',
                  height: 23,
                  fontPx: 11.5,
                  padX: 11,
                  glow: 'rgba(147, 197, 253, 0.40)',
                  alpha: bpAlpha,
                }
              );
            }
          },
        });

        // v12.0 Sanctuary Tree Tea Party: Steaming Tea Tray + Orbiting Corgi Xiaodu Circle Dance!
        if (treeTeaParty.active) {
          drawQueue.push({
            y: 0.608,
            draw: () => {
              const tx = 0.500 * MAP_W;
              const ty = 0.608 * MAP_H;
              ctx.save();
              ctx.translate(tx, ty);
              ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
              ctx.beginPath();
              ctx.ellipse(0, 2, 26, 11, 0, 0, Math.PI * 2);
              ctx.fill();

              ctx.fillStyle = '#78350f';
              ctx.strokeStyle = '#fbbf24';
              ctx.lineWidth = 1.4;
              roundedPath(ctx, -18, -5, 36, 10, 5);
              ctx.fill();
              ctx.stroke();

              ctx.fillStyle = '#fef3c7';
              ctx.strokeStyle = '#92400e';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.arc(0, -6.5, 5.2, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              roundedPath(ctx, -12.5, -7.5, 6, 6.5, 2.2);
              ctx.fill();
              ctx.stroke();
              roundedPath(ctx, 6.5, -7.5, 6, 6.5, 2.2);
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            },
          });

          drawQueue.push({
            y: treeTeaParty.petY,
            draw: () => {
              const dpx = treeTeaParty.petX * MAP_W;
              const dpy = treeTeaParty.petY * MAP_H;
              const cyc = Math.floor(pet.animClock * 10) % 3;
              const pKey = cyc === 0 ? 'pet_corgi_hop' : (cyc === 1 ? 'pet_corgi_walk1' : 'pet_corgi_walk2');
              drawSprite(pKey, dpx, dpy, 46, {
                bob: Math.abs(Math.sin(t * 13.5)) * 4.8,
                flip: treeTeaParty.petFlip,
                shadowWidthRatio: 0.34,
              });
              queueWorldBadge(
                treeTeaParty.petX,
                treeTeaParty.petY,
                -56,
                triScene('🐶 小绿：大树茶话会转圈圈咯～🌸', '🐶 Xiaodu Tea Dance!', '🐶 シャオドゥ：お茶会ダンスだよ～🌸', curLang),
                {
                  border: '#fbbf24',
                  color: '#fef3c7',
                  font: '700 10.5px -apple-system, "PingFang SC", sans-serif',
                  height: 21,
                  padX: 10,
                  glow: 'rgba(251, 191, 36, 0.38)',
                }
              );
            },
          });
        }
      }
    } else if (mapId === 'courtyard') {
      const ct = getCourtyardThemeMeta(null, st);
      const bp = (mapMeta && mapMeta.boardPos) || ct.boardPos;
      const stats = global.OasisCourtyardMoments?.getFeedStats?.() || { total: 6 };
      const ticker = (global.OasisCourtyardMoments && typeof global.OasisCourtyardMoments.getTickerHeadline === 'function')
        ? global.OasisCourtyardMoments.getTickerHeadline(curLang)
        : triScene('🎬 《复仇者联盟5》即将上映…', '🎬 Avengers 5 premiere buzz…', '🎬 アベンジャーズ新作が話題に…', curLang);
      drawQueue.push({
        y: bp.y,
        draw: () => {
          const bx = bp.x * curMapW;
          const by = bp.y * curMapH;
          const pulse = 0.90 + Math.sin(t * 2.8) * 0.10;
          ctx.save();
          ctx.translate(bx, by);
          const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 74 * pulse);
          glow.addColorStop(0, 'rgba(253, 224, 71, 0.34)');
          glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.ellipse(0, 0, 74 * pulse, 46 * pulse, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // v33.0 Real-Time Perspective-Matched Top-Liked Polaroid Photo Pinned Directly onto Wooden Noticeboard!
          drawCourtyardBoardPerspectivePolaroid(ct, curMapW, curMapH, t);

          if (!isEntityFocused('courtyard_moments_board') && !isCourtyardUltActiveNow) {
            queueWorldBadge(
              bp.x,
              bp.y,
              86,
              triScene(
                `📸 匿名朋友圈看板 (${stats.total}) · 点击或按 [E] 逛动态`,
                `📸 Anon Moments Board (${stats.total}) · Click or [E]`,
                `📸 匿名モーメンツ掲示板 (${stats.total}件)・クリック / [E]`,
                curLang
              ),
              {
                minimal: false,
                border: '#FDE047',
                color: '#FEF9C3',
                height: 25,
                fontPx: 12,
                padX: 11,
                glow: 'rgba(251, 191, 36, 0.45)',
              }
            );
            const shortTicker = ticker.length > 26 ? `${ticker.slice(0, 26)}…` : ticker;
            queueWorldBadge(
              bp.x,
              bp.y,
              113,
              shortTicker,
              {
                minimal: false,
                border: ct.accent,
                color: '#FFFDF7',
                height: 21,
                fontPx: 10.5,
                padX: 9,
                glow: 'rgba(24, 20, 16, 0.35)',
              }
            );
          }
        },
      });

      // Courtyard Vintage Vinyl Gramophone (`🎵 庭院唱片机` — crisp pixel sprite + floating `♪ / ♫` notes!)
      const gp = ct.gramophonePos || { x: 0.245, y: 0.475 };
      drawQueue.push({
        y: gp.y,
        draw: () => {
          const gx = Math.round(gp.x * curMapW);
          const gy = Math.round(gp.y * curMapH);
          const focused = isEntityFocused('courtyard_gramophone');
          drawCourtyardGramophoneWorld(gx, gy, focused, t);
          if (!focused && !isCourtyardUltActiveNow) {
            queueWorldBadge(
              gp.x,
              gp.y,
              -86,
              triScene(
                '🎵 庭院唱片机 · 点击自由点歌',
                '🎵 Courtyard Gramophone · Click to Pick Music',
                '🎵 庭園蓄音機・クリックで選曲',
                curLang
              ),
              {
                minimal: false,
                border: '#F59E0B',
                color: '#FEF3C7',
                height: 23,
                fontPx: 11.5,
                padX: 10,
                glow: 'rgba(245, 158, 11, 0.42)',
              }
            );
          }
        },
      });

      // Daily Random Country Pixel Cameo Visitor (`imageSmoothingEnabled = false` crisp 1:1 pixel rendering!)
      const activeCameo = global.OasisCourtyardCameos && typeof global.OasisCourtyardCameos.getActiveCameoForWing === 'function'
        ? global.OasisCourtyardCameos.getActiveCameoForWing(ct.id)
        : null;
      const cp = ct.cameoPos || { x: 0.435, y: 0.565 };
      if (activeCameo) {
        const isAwakened = Boolean(
          global.OasisCourtyardCameos.isUltimateActiveForWing &&
          global.OasisCourtyardCameos.isUltimateActiveForWing(ct.id)
        );
        const awkImg = isAwakened && typeof global.OasisCourtyardCameos.getAwakenedSpriteImage === 'function'
          ? global.OasisCourtyardCameos.getAwakenedSpriteImage(activeCameo.id)
          : null;
        const cameoImg = (awkImg && awkImg.complete && awkImg.naturalWidth > 0)
          ? awkImg
          : global.OasisCourtyardCameos.getSpriteImage(activeCameo.id);
        drawQueue.push({
          y: cp.y,
          draw: () => {
            const cx = Math.round(cp.x * curMapW);
            const cy = Math.round(cp.y * curMapH);
            const pulse = 0.92 + Math.sin(t * (isAwakened ? 7.5 : 3.1)) * (isAwakened ? 0.16 : 0.08);
            const bobY = Math.round(Math.sin(t * (isAwakened ? 5.6 : 2.8)) * (isAwakened ? 4.5 : 2.2));

            ctx.save();
            // Subtle golden/accent easter-egg aura ring + grounded shadow
            const auraR = (isAwakened ? 78 : 48) * pulse;
            const aura = ctx.createRadialGradient(cx, cy + 4, 8, cx, cy + 4, auraR);
            aura.addColorStop(0, isAwakened ? 'rgba(255, 255, 255, 0.65)' : 'rgba(253, 224, 71, 0.36)');
            aura.addColorStop(0.55, isAwakened ? 'rgba(56, 189, 248, 0.34)' : 'rgba(253, 224, 71, 0.12)');
            aura.addColorStop(1, 'rgba(253, 224, 71, 0)');
            ctx.fillStyle = aura;
            ctx.beginPath();
            ctx.ellipse(cx, cy + 4, auraR, (isAwakened ? 32 : 20) * pulse, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = 'rgba(20, 16, 12, 0.38)';
            ctx.beginPath();
            ctx.ellipse(cx, cy + 3, isAwakened ? 34 : 26, isAwakened ? 12 : 9.5, 0, 0, Math.PI * 2);
            ctx.fill();

            // Crisp razor-sharp pixel-art sprite (Awakened Ultimate Form during Ult, Normal Form otherwise!)
            if (cameoImg && cameoImg.complete && cameoImg.naturalWidth > 0) {
              const sprSz = isAwakened ? 148 : 104;
              ctx.imageSmoothingEnabled = false;
              ctx.drawImage(
                cameoImg,
                Math.round(cx - sprSz / 2),
                Math.round(cy - sprSz + (isAwakened ? 14 : 10) + bobY),
                sprSz,
                sprSz
              );
              ctx.imageSmoothingEnabled = true;
            }
            ctx.restore();

            if (!isEntityFocused('courtyard_daily_cameo') && !isAwakened && !isCourtyardUltActiveNow) {
              const cameoDispName = (global.OasisCourtyardCameos && typeof global.OasisCourtyardCameos.getCameoDisplayName === 'function')
                ? global.OasisCourtyardCameos.getCameoDisplayName(activeCameo, curLang)
                : triScene(activeCameo.nameZh, activeCameo.nameEn, activeCameo.nameJa || activeCameo.nameEn, curLang);
              const idleTxt = (global.OasisCourtyardCameos && typeof global.OasisCourtyardCameos.getCameoIdleBubble === 'function')
                ? global.OasisCourtyardCameos.getCameoIdleBubble(activeCameo, curLang)
                : triScene(
                  activeCameo.idleBubble || '',
                  activeCameo.idleBubbleEn || activeCameo.idleBubble || '',
                  activeCameo.idleBubbleJa || activeCameo.idleBubbleEn || activeCameo.idleBubble || '',
                  curLang
                );
              queueWorldBadge(
                cp.x,
                cp.y,
                -102,
                triScene(
                  `✨ 今日彩蛋 · ${cameoDispName} · 点击对话/放大招`,
                  `✨ Daily Cameo: ${cameoDispName} · Chat / Ult`,
                  `✨ 今日の目玉・${cameoDispName}・会話 / 必殺技`,
                  curLang
                ),
                {
                  minimal: false,
                  border: activeCameo.accent || '#FDE047',
                  color: '#FEF9C3',
                  height: 23,
                  fontPx: 11.5,
                  padX: 10,
                  glow: 'rgba(24, 20, 16, 0.45)',
                }
              );
              if (idleTxt) {
                queueWorldBadge(
                  cp.x,
                  cp.y,
                  -128,
                  idleTxt,
                  {
                    minimal: false,
                    border: '#1E1B18',
                    color: '#FFFDF7',
                    height: 20,
                    fontPx: 10.5,
                    padX: 8,
                    glow: 'rgba(24, 20, 16, 0.25)',
                  }
                );
              }
            }
          },
        });
      }
    } else if (mapId === 'workshop') {
      const sgZoneDraw = getActiveSkillGardenZone(ds, st);
      // 1. Front-Porch Storefront Boss (`x: 0.500, y: 0.305` — standing cleanly on red carpet right in front of doorway!)
      drawQueue.push({
        y: 0.305,
        draw: () => {
          drawWanderingMerchantWorld(0.500 * MAP_W, 0.305 * MAP_H, merchant.facing, t);
          const laoMoAlpha = Math.max(0.84, getProximityRevealAlpha(0.500, 0.305, NPC_LABEL_DIST, 0.080));
          if (!isEntityFocused('wandering_merchant') && laoMoAlpha > 0) {
            queueWorldBadge(
              0.500,
              0.305,
              -94,
              triScene(
                `${sgZoneDraw.roleMeta.icon} ${sgZoneDraw.roleMeta.shortZh} · ${sgZoneDraw.mapMeta.shortZh} · 上传/看Skill`,
                `${sgZoneDraw.roleMeta.icon} ${sgZoneDraw.roleMeta.labelEn} · ${sgZoneDraw.mapMeta.shortEn} · Upload/Shelf`,
                `${sgZoneDraw.roleMeta.icon} ${sgZoneDraw.roleMeta.labelJa} · ${sgZoneDraw.mapMeta.shortJa}・投稿`,
                curLang
              ),
              {
                minimal: false,
                border: '#fbbf24',
                color: '#fef08a',
                height: 25,
                fontPx: 12,
                padX: 11,
                pearls: true,
                glow: 'rgba(251, 191, 36, 0.44)',
                alpha: laoMoAlpha,
              }
            );
          }
        },
      });

      // 2. Top-Left Alchemy Forge (`x: 0.340, y: 0.270`)
      const customPetInWs = resolveCustomPetState(ds, st);
      const fg = (mapMeta && mapMeta.forgePos) || { x: 0.340, y: 0.270 };
      drawQueue.push({
        y: fg.y + 0.012,
        draw: () => {
          drawWorkshopAlchemyForgeWorld(fg.x * MAP_W, fg.y * MAP_H, t);
          drawSprite('char_redpanda', (fg.x - 0.036) * MAP_W, (fg.y + 0.016) * MAP_H, 48, {
            bob: Math.abs(Math.sin(t * 5.2)) * 2.0,
            flip: 1,
          });
          const fgAlpha = Math.max(0.82, getProximityRevealAlpha(fg.x, fg.y, NPC_LABEL_DIST, 0.072));
          if (!isEntityFocused('alchemy_anvil') && fgAlpha > 0) {
            queueWorldBadge(
              fg.x - 0.025,
              fg.y,
              -48,
              isEn ? '🐾 Pet Station · Dispatch' : '🐾 灵宠小站 · 派宠采风',
              {
                minimal: true,
                border: '#f59e0b',
                color: '#fef3c7',
                height: 20,
                fontPx: 10.8,
                padX: 8,
                alpha: fgAlpha,
              }
            );
          }
        },
      });

      // 3. Top-Right Genshin-Style Teleport Waypoint Spire (`x: 0.660, y: 0.270`)
      const wpPos = (mapMeta && mapMeta.waypointPos) || { x: 0.660, y: 0.270 };
      drawQueue.push({
        y: wpPos.y + 0.010,
        draw: () => {
          drawGenshinWaypointSpire(wpPos.x * MAP_W, wpPos.y * MAP_H, t, { scale: 1.02 });
          const wpAlpha = Math.max(0.82, getProximityRevealAlpha(wpPos.x, wpPos.y, NPC_LABEL_DIST, 0.072));
          if (!isEntityFocused('workshop_teleport_waypoint') && wpAlpha > 0) {
            queueWorldBadge(
              wpPos.x + 0.028,
              wpPos.y,
              -48,
              triScene(
                '💠 传送锚点 · 切角色/4国田园',
                '💠 Waypoint · Switch Role/Garden',
                '💠 転送ポイント・菜園切替',
                curLang
              ),
              {
                minimal: true,
                border: '#38bdf8',
                color: '#e0f2fe',
                height: 20,
                fontPx: 10.8,
                padX: 8,
                alpha: wpAlpha,
              }
            );
          }
        },
      });

      // 3B. Workshop Pet Fusion & Egg Hatchery Nest (`0.850, 0.240`) — hidden in MVP (Phase 2/3)
      if (!isMvpMode()) {
        drawQueue.push({
          y: 0.242,
          draw: () => {
            drawWorkshopEggHatcheryWorld(0.850 * MAP_W, 0.240 * MAP_H, t);
            const eggAlpha = Math.max(0.84, getProximityRevealAlpha(0.850, 0.240, 0.22, 0.092));
            if (!isEntityFocused('workshop_egg_hatchery') && eggAlpha > 0) {
              queueWorldBadge(
                0.850,
                0.240,
                -58,
                isEn ? '🥚 Pet Fusion Egg Hatchery · Click' : '🥚 灵宠融合孵蛋巢 · 点我打开',
                {
                  minimal: false,
                  border: '#FACC15',
                  color: '#FEF08A',
                  height: 23,
                  fontPx: 11.5,
                  padX: 10,
                  glow: 'rgba(250, 204, 21, 0.38)',
                  alpha: eggAlpha,
                }
              );
            }
          },
        });
      }

      // 4. All 16 Symmetrical Raised Timber Farm Beds (`P-01..P-16`) — Progressive Disclosure Crop Titles (`dist < 0.15` or hover!)
      const pads = FARM_16_PLOTS;
      const myWsPeerId = global.OasisModules?.LiveCoop?.getMyPeerId?.() || '';
      pads.forEach(pad => {
        const rawSlot = st.pads[pad.idx];
        const slot = (rawSlot && (rawSlot.buildingId || rawSlot.plantedSkill || (rawSlot.type && rawSlot.type !== 'empty'))) ? rawSlot : null;
        if (!slot) return;
        const planted = (slot.buildingId === 'skill_plot' || slot.type === 'skill_plot' || slot.plantedSkill) ? (slot.plantedSkill || {}) : null;
        const b = ds.BUILDINGS?.[slot.buildingId] || null;
        if (!planted && !b) return;
        const isSharedPeer = Boolean(
          slot.isSharedFromPeer === true ||
          (slot.isSharedFromPeer === undefined && slot.ownerName && (!slot.ownerPeerId || slot.ownerPeerId !== myWsPeerId))
        );
        const footY = pad.y + 0.022;
        drawQueue.push({
          y: footY,
          draw: () => {
            const px = pad.x * MAP_W;
            const py = footY * MAP_H;
            const plotAlpha = getProximityRevealAlpha(pad.x, pad.y, PLOT_LABEL_DIST, 0.058);
            if (planted) {
              const hasReady = !isSharedPeer && Number(planted.readyBatches || 0) > 0;
              const rawTitle = String(planted.title || planted.fileName || '共创作品').trim();
              const shortTitle = Array.from(rawTitle).slice(0, 8).join('');
              const rawOwner = String(slot.ownerName || planted.authorName || '').trim();
              const shortOwner = rawOwner ? Array.from(rawOwner).slice(0, 6).join('') : '匿名';
              drawPlantedSkillPlotWorld(px, py, planted, hasReady || isSharedPeer, t, pad.idx);
              if (global.OasisModules && global.OasisModules.GardenLootTrophies && typeof global.OasisModules.GardenLootTrophies.drawPopularPlotSparkle === 'function') {
                global.OasisModules.GardenLootTrophies.drawPopularPlotSparkle(ctx, px, py, pad.idx, slot, t);
              }
              if (!isEntityFocused(`pad_${pad.idx}`) && plotAlpha > 0) {
                const plaqueLabel = `📦《${shortTitle}》· ${shortOwner}`;
                queueWorldBadge(
                  pad.x,
                  pad.y,
                  -48,
                  plaqueLabel,
                  {
                    minimal: true,
                    border: isSharedPeer ? '#38bdf8' : (hasReady ? '#22c55e' : 'rgba(251, 191, 36, 0.72)'),
                    color: isSharedPeer ? '#e0f2fe' : (hasReady ? '#dcfce7' : '#fef9c3'),
                    leadingDotColor: isSharedPeer ? '#38bdf8' : (hasReady ? '#22c55e' : undefined),
                    leadingDotGlow: isSharedPeer ? 'rgba(56, 189, 248, 0.42)' : (hasReady ? 'rgba(34, 197, 94, 0.38)' : undefined),
                    height: 20,
                    fontPx: 10.5,
                    padX: 8,
                    alpha: plotAlpha,
                  }
                );
              }
            } else if (b) {
              drawSprite(b.sprite, px, py, b.spriteH || 78, {
                bob: b.id === 'goose_sentry' ? Math.abs(Math.sin(t * 4.8)) * 2.2 : 0,
              });
              if (!isEntityFocused(`pad_${pad.idx}`) && plotAlpha > 0) {
                const shortOwner = isSharedPeer && slot.ownerName
                  ? ` · ${Array.from(String(slot.ownerName).trim()).slice(0, 6).join('')}`
                  : '';
                queueWorldBadge(pad.x, pad.y, -52, `${b.icon || '🏡'} ${b.name}${shortOwner}`, {
                  minimal: true,
                  border: isSharedPeer ? '#38bdf8' : 'rgba(251, 191, 36, 0.72)',
                  color: isSharedPeer ? '#e0f2fe' : '#fef9c3',
                  height: 20,
                  fontPx: 10.5,
                  padX: 8,
                  alpha: plotAlpha,
                });
              }
            }
          },
        });
      });

      // DIY Custom AI Pet Freely Patrolling Our 16 Plots (Hide overhead text label by default; show ONLY on hover/click!)
      if (customPetInWs && global.OasisModules && global.OasisModules.PetGardenAI) {
        const wsPetHovered = Boolean(hoveredEntity && hoveredEntity.id === 'custom_ai_pet');
        global.OasisModules.PetGardenAI.renderInWorkshop(ctx, MAP_W, MAP_H, customPetInWs, t, {
          drawQueue,
          drawPetWorld: drawCustomAiPetWorld,
          queueWorldBadge,
          showBadge: wsPetHovered,
        });
      }

      // Render ALL Online Teammates' AI Pets Patrolling Shared `workshop` (Zero default overhead banner; hover pill handled by hoveredEntity!)
      const peerPetsWsDraw = global.OasisModules?.LiveCoop?.getLivePeerPetsForMap?.('workshop', null) || [];
      if (Array.isArray(peerPetsWsDraw)) {
        peerPetsWsDraw.forEach(pp => {
          if (!pp || !pp.pet) return;
          const ppx = Number.isFinite(Number(pp.x)) ? Number(pp.x) : 0.48;
          const ppy = Number.isFinite(Number(pp.y)) ? Number(pp.y) : 0.52;
          drawQueue.push({
            y: ppy,
            draw: () => {
              const cx = ppx * MAP_W;
              const cy = ppy * MAP_H;
              drawCustomAiPetWorld(cx, cy, pp.pet, pp.facing || 1, t);
              if (global.OasisModules?.GardenLootTrophies?.drawPetTrophiesOnCanvas && pp.pet.trophies) {
                try {
                  global.OasisModules.GardenLootTrophies.drawPetTrophiesOnCanvas(ctx, cx, cy, pp.pet, pp.facing || 1, t);
                } catch (_) {}
              }
            },
          });
        });
      }
    } else if (mapId === 'lighthouse') {
      // v31.0 Stormy Misty Lighthouse: Cloaked Lantern Elder at warm right terrace (`0.850, 0.418`) — ZERO `char_otter`!
      const td = (mapMeta && mapMeta.towerDoorPos) || { x: 0.850, y: 0.418 };
      drawQueue.push({
        y: td.y + 0.010,
        draw: () => {
          const kx = td.x * MAP_W;
          const ky = td.y * MAP_H;
          drawCloakedLighthouseElder(kx, ky, t, Boolean(st.bpLiveOnline));
          const keepAlpha = getProximityRevealAlpha(td.x, td.y, 0.22, 0.085);
          if (!isEntityFocused('lighthouse_keeper') && keepAlpha > 0 && lighthouseFogClearVisual > 0.30) {
            queueWorldBadge(td.x, td.y, -60, isEn ? '🕯️ Cloaked Elder · Click' : '🕯️ 守塔老者 · 点我私聊', {
              minimal: false,
              border: st.bpLiveOnline ? '#34d399' : '#fbbf24',
              color: '#fef3c7',
              height: 23,
              fontPx: 11.5,
              padX: 10,
              alpha: keepAlpha * Math.min(1, lighthouseFogClearVisual * 1.4),
            });
          }
        },
      });
    } else if (mapId === 'neighbor' && activeDept) {
      // 1. Front-Porch Department Storefront Steward (`x: 0.500, y: 0.305` — standing cleanly in front of doorway!)
      drawQueue.push({
        y: 0.305,
        draw: () => {
          const stFace = player.x >= 0.50 ? 1 : -1;
          drawNeighborStorefrontStewardWorld(0.500 * MAP_W, 0.305 * MAP_H, activeDept, stFace, t);
          const stewAlpha = Math.max(0.84, getProximityRevealAlpha(0.500, 0.305, NPC_LABEL_DIST, 0.080));
          if (!isEntityFocused('neighbor_storefront') && stewAlpha > 0) {
            queueWorldBadge(
              0.500,
              0.305,
              -78,
              isEn
                ? `🏪 Works Shelf · Click`
                : `🏪 本组 Skill 货架 · 点我偷/逛`,
              {
                minimal: false,
                border: activeDept.accent || '#fbbf24',
                color: '#fef08a',
                height: 26,
                fontPx: 12,
                padX: 12,
                pearls: true,
                glow: 'rgba(251, 191, 36, 0.40)',
                alpha: stewAlpha,
              }
            );
          }
        },
      });

      // 2. Top-Left Garden Guestbook / Note Board (`x: 0.340, y: 0.270`)
      drawQueue.push({
        y: 0.272,
        draw: () => {
          drawSanctuaryLeaderBoardWorld(0.340 * MAP_W, 0.270 * MAP_H, t);
          const nbNoteAlpha = getProximityRevealAlpha(0.340, 0.270, NPC_LABEL_DIST, 0.068);
          if (!isEntityFocused('neighbor_note_board') && nbNoteAlpha > 0) {
            queueWorldBadge(0.340, 0.270, -56, isEn ? '📋 Garden Notes · Click' : '📋 护园留言板 · 点我查看', {
              minimal: true,
              border: activeDept.accent || '#fbbf24',
              color: '#fef3c7',
              height: 20,
              fontPx: 10.5,
              padX: 8,
              alpha: nbNoteAlpha,
            });
          }
        },
      });

      // 3. Top-Right Genshin-Style Teleport Waypoint Spire (`x: 0.660, y: 0.270`)
      drawQueue.push({
        y: 0.272,
        draw: () => {
          drawGenshinWaypointSpire(0.660 * MAP_W, 0.270 * MAP_H, t, { scale: 1.02 });
          const nbWpAlpha = getProximityRevealAlpha(0.660, 0.270, NPC_LABEL_DIST, 0.072);
          if (!isEntityFocused('neighbor_teleport_waypoint') && nbWpAlpha > 0) {
            queueWorldBadge(0.660, 0.270, -68, triScene('💠 菜园传送锚点 · 切换 7 大业务线 × 4 国田园', '💠 Teleport · Switch Skill Garden', '💠 転送ポイント・スキル菜園切替', curLang), {
              minimal: true,
              border: '#38bdf8',
              color: '#e0f2fe',
              height: 21,
              fontPx: 11,
              padX: 9,
              alpha: nbWpAlpha,
            });
          }
        },
      });

      // 3B. Visible Central Plaza Pet Clash Duel Ring (`0.500, 0.460`)
      drawQueue.push({
        y: 0.462,
        draw: () => {
          drawNeighborPetDuelRingWorld(0.500 * MAP_W, 0.460 * MAP_H, t, activeDept.accent);
          const duelEntId = `neighbor_pet_duel_${activeDept.id}`;
          const duelAlpha = Math.max(0.88, getProximityRevealAlpha(0.500, 0.460, 0.24, 0.095));
          if (!isEntityFocused(duelEntId) && duelAlpha > 0) {
            queueWorldBadge(0.500, 0.460, -56, isEn ? '⚔️ Pet Clash · Click to Challenge' : '⚔️ 守田灵宠切磋 · 点我挑战', {
              minimal: false,
              border: '#F59E0B',
              color: '#FEF08A',
              height: 24,
              fontPx: 11.5,
              padX: 11,
              glow: 'rgba(245, 158, 11, 0.40)',
              alpha: duelAlpha,
            });
          }
        },
      });

      // 4. All 16 Neighbor Farm Beds (`T-01..T-16`) — Progressive Disclosure Crop Titles (`dist < 0.15` or hover!)
      const nbPlots16Render = (global.DioramaEconomy && typeof global.DioramaEconomy.getNeighborFarm16Plots === 'function')
        ? global.DioramaEconomy.getNeighborFarm16Plots(activeDept.id)
        : [];
      const econDeptNow = global.DioramaEconomy?.getNeighborDeptById?.(activeDept.id);
      const isDeptStolen = Boolean(econDeptNow?.stolen);

      nbPlots16Render.forEach((p, idx) => {
        if (!p.cropWork) return;
        const footY = p.y + 0.022;
        const entId = `neighbor_plot_${activeDept.id}_${idx}`;
        drawQueue.push({
          y: footY,
          draw: () => {
            const px = p.x * MAP_W;
            const py = footY * MAP_H;
            drawPlantedSkillPlotWorld(px, py, p.cropWork, !isDeptStolen, t, idx + (activeDept.idx || 1) * 3);
            const plotAlpha = getProximityRevealAlpha(p.x, p.y, PLOT_LABEL_DIST, 0.058);
            if (!isEntityFocused(entId) && plotAlpha > 0) {
              const shortCrop = Array.from(String(p.cropWork.title || '共创工具').trim()).slice(0, 7).join('');
              const authorShort = p.cropWork.authorName
                ? Array.from(String(p.cropWork.authorName).trim()).slice(0, 5).join('')
                : activeDept.lead;
              queueWorldBadge(p.x, p.y, -48, `${p.cropWork.icon || '📦'}《${shortCrop}》· ${authorShort}`, {
                minimal: true,
                border: activeDept.accent || '#38bdf8',
                color: '#fef9c3',
                leadingDotColor: !isDeptStolen ? '#22c55e' : '#38bdf8',
                height: 20,
                fontPx: 10.5,
                padX: 8,
                alpha: plotAlpha,
              });
            }
          },
        });
      });

      // 5. Patrol Goose & Department Guardian Pets (Hide ALL pet overhead text labels by default; reveal ONLY on hover!)
      drawQueue.push({
        y: goose.y,
        draw: () => {
          drawSprite('prop_goose', goose.x * MAP_W, goose.y * MAP_H, 54, {
            bob: Math.abs(Math.sin(t * 8.5)) * 3.0,
            flip: goose.flip,
          });
          if (isWorldPtHovered(goose.x, goose.y, 0.052)) {
            queueWorldBadge(goose.x, goose.y, -54, `🦢 ${activeDept.gooseName || '护园鹅'}`, {
              minimal: true,
              border: activeDept.accent,
            });
          }
        },
      });

      const guardianPets = global.OasisModules?.PetGardenAI?.getNeighborGuardianPets?.(activeDept.id, t) || [];
      const rawGuardState = global.OasisModules?.PetGardenAI?.getNeighborGuardState?.(activeDept.id, Date.now());
      const guardMode = typeof rawGuardState === 'string'
        ? rawGuardState
        : String(rawGuardState?.state || rawGuardState?.mode || 'alert');
      guardianPets.forEach((gp, gIdx) => {
        const gEntId = `neighbor_guardian_pet_${activeDept.id}_${gp.id || gIdx}`;
        const effGpX = guardMode === 'roaming_away' ? Math.min(0.92, gp.x + 0.085 * (gIdx % 2 === 0 ? 1 : -1)) : gp.x;
        const effGpY = guardMode === 'roaming_away' ? Math.max(0.24, gp.y - 0.055) : gp.y;
        drawQueue.push({
          y: effGpY,
          draw: () => {
            const gx = effGpX * MAP_W;
            const gy = effGpY * MAP_H;
            const ringCol =
              guardMode === 'sleeping' ? 'rgba(125, 211, 252, 0.62)' :
              guardMode === 'roaming_away' ? 'rgba(134, 239, 172, 0.65)' :
              'rgba(248, 113, 113, 0.78)';
            ctx.save();
            ctx.strokeStyle = isEntityFocused(gEntId) ? '#FEF08A' : ringCol;
            ctx.lineWidth = isEntityFocused(gEntId) ? 2.4 : (guardMode === 'alert' ? 2.1 : 1.6);
            ctx.setLineDash([4, 3]);
            ctx.lineDashOffset = guardMode === 'sleeping' ? 0 : -t * 14;
            ctx.beginPath();
            ctx.ellipse(gx, gy + 4, guardMode === 'alert' ? 26 : 22, guardMode === 'alert' ? 11 : 9.5, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();

            drawCustomAiPetWorld(gx, gy, gp.petObj, gp.facing || 1, guardMode === 'sleeping' ? t * 0.35 : t);

            // v33.0 Animated Sleeping `💤 Zzz...` Bubbles / Guard State Indicator!
            if (guardMode === 'sleeping') {
              ctx.save();
              ctx.font = '900 11px -apple-system, sans-serif';
              ctx.textAlign = 'center';
              for (let z = 0; z < 3; z++) {
                const ph = (t * 0.48 + z * 0.33) % 1;
                const zx = gx + 10 + ph * 14 + Math.sin(t * 2.2 + z) * 3;
                const zy = gy - 32 - ph * 26;
                ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.92;
                ctx.fillStyle = '#BAE6FD';
                ctx.fillText(z === 0 ? '💤' : 'z', zx, zy);
              }
              ctx.restore();
            }

            const gAlpha = Math.max(guardMode === 'sleeping' ? 0.88 : 0.45, getProximityRevealAlpha(effGpX, effGpY, 0.24, 0.068));
            if (!isEntityFocused(gEntId) && gAlpha > 0) {
              const stateBadgeTxt =
                guardMode === 'sleeping'
                  ? `💤 ${gp.name} 打盹中 · 潜行偷学好时机！`
                  : guardMode === 'roaming_away'
                    ? `🍙 ${gp.name} 溜达觅食中 · 防守空虚`
                    : `🛡️ ${gp.name} 警戒巡逻中 · 点我切磋`;
              queueWorldBadge(effGpX, effGpY, -48, stateBadgeTxt, {
                minimal: true,
                border: guardMode === 'sleeping' ? '#7dd3fc' : (guardMode === 'roaming_away' ? '#86efac' : '#f87171'),
                color: '#fef08a',
                height: 21,
                fontPx: 10.5,
                padX: 9,
                alpha: gAlpha,
              });
            }
          },
        });
      });
    } else if (mapId === 'gallery') {
      // Central GPD Top Skill Hall: Curator + 3 Compact Role TOP 1 Marble Pedestals + 3 Real North Architectural Archways
      const mvpGallery = isMvpMode();
      const curPos = (mapMeta && mapMeta.curatorPos) || (mvpGallery ? { x: 0.145, y: 0.650 } : { x: 0.500, y: 0.255 });
      drawQueue.push({
        y: curPos.y,
        draw: () => {
          const cx = curPos.x * MAP_W;
          const cy = curPos.y * MAP_H;
          drawGalleryCuratorDais(cx, cy, t);
          const curatorCutout = (sprites.char_cat && sprites.char_cat.complete && sprites.char_cat.naturalWidth > 0)
            ? 'char_cat'
            : 'char_stylist';
          drawSprite(curatorCutout, cx, cy, 54, {
            bob: Math.abs(Math.sin(t * 2.6)) * 1.6,
            flip: player.x < curPos.x ? -1 : 1,
            shadow: 'rgba(15, 23, 42, 0.28)',
          });
          const curAlpha = getProximityRevealAlpha(curPos.x, curPos.y, 0.20, 0.072);
          if (!isEntityFocused('gallery_curator') && curAlpha > 0) {
            queueWorldBadge(
              curPos.x,
              curPos.y,
              -54,
              triScene('🦊 导览·维克多', '🦊 Curator Victor', '🦊 案内員ヴィクター', curLang),
              {
                minimal: true,
                border: '#F59E0B',
                color: '#FEF3C7',
                alpha: curAlpha,
              }
            );
          }
        },
      });

      // 2. 3 Central Role TOP 1 Marble Pedestals: ONLY clean compact short pill (`<= 18` chars) when far; full title ONLY when hovered or dist < 0.14!
      const topShowcases = getGalleryTop4Showcases();
      topShowcases.forEach(sc => {
        const scEntId = `gallery_top_${sc.wingKey}`;
        drawQueue.push({
          y: sc.y,
          draw: () => {
            const focused = isEntityFocused(scEntId);
            drawGalleryTop1PedestalCrown(sc.x * MAP_W, sc.y * MAP_H, sc, focused, t);
            if (!focused) {
              const compactTxt = triScene(
                sc.compactZh || sc.roleLabel,
                sc.compactEn || sc.roleLabelEn || sc.roleLabel,
                sc.compactJa || sc.roleLabelJa || sc.roleLabelEn || sc.roleLabel,
                curLang
              ).slice(0, 18);
              queueWorldBadge(
                sc.x,
                sc.y,
                -52,
                compactTxt,
                {
                  minimal: false,
                  border: sc.accentHex || '#F59E0B',
                  color: '#FEF9C3',
                  height: 22,
                  fontPx: 11,
                  padX: 10,
                  glow: 'rgba(245, 158, 11, 0.34)',
                }
              );
            }
          },
        });
      });

      // 3. 3 Real North Architectural Archways: ONLY subtle floor glow + single compact archway title plaque above each arch!
      getActiveGallerySubWingList().forEach(w => {
        const doorEntId = `gallery_door_${w.id}`;
        drawQueue.push({
          y: w.doorY,
          draw: () => {
            const focused = isEntityFocused(doorEntId);
            drawGalleryWingDoorWorld(w.doorX * MAP_W, w.doorY * MAP_H, w, focused, t);
            if (!focused) {
              const archTitle = `${w.icon} ${triScene(w.shortZh, w.shortEn, w.shortJa || w.shortEn, curLang)}`;
              queueWorldBadge(
                Number.isFinite(w.plaqueX) ? w.plaqueX : w.doorX,
                Number.isFinite(w.plaqueY) ? w.plaqueY : Math.max(0.14, w.doorY - 0.16),
                0,
                archTitle,
                {
                  minimal: false,
                  border: w.accentHex || '#F59E0B',
                  color: '#FFFDF7',
                  height: 23,
                  fontPx: 11.5,
                  padX: 10,
                  glow: 'rgba(30, 27, 24, 0.32)',
                }
              );
            }
          },
        });
      });
    } else if (isGallerySubMap(mapId)) {
      const wing = GALLERY_SUB_WINGS[mapId] || GALLERY_SUB_WINGS.gallery_architect;
      // Left Exit Doorway back to Central GPD Top Skill Hall
      drawQueue.push({
        y: 0.720,
        draw: () => {
          drawGallerySubExitDoorWorld(0.036 * curMapW, 0.720 * MAP_H, wing, t);
          const exAlpha = Math.max(0.86, getProximityRevealAlpha(0.036, 0.720, 0.24, 0.095));
          if (!isEntityFocused('gallery_sub_exit_left') && exAlpha > 0) {
            queueWorldBadge(
              0.036,
              0.720,
              -68,
              triScene(
                isMvpMode() ? '🚪 返回 GPD Top Skill 主厅 · 点我' : '🚪 返回知识画廊大厅 · 点我',
                '🚪 Back to GPD Top Skill Hall · Click',
                '🚪 GPD Top Skill ホールへ戻る・クリック',
                curLang
              ),
              {
                minimal: false,
                border: '#FACC15',
                color: '#FEF08A',
                height: 23,
                fontPx: 11.5,
                padX: 10,
                alpha: exAlpha,
              }
            );
          }
        },
      });
    }

    // Render player's recalled pet following right beside player when `PetGardenAI.isFollowingPlayer()` is active!
    // Hide pet overhead text labels by default (hovering hits `recalled_custom_ai_pet` entity to show crisp pill!)
    const recalledMyPet = resolveCustomPetState(ds, st);
    if (recalledMyPet && global.OasisModules?.PetGardenAI?.isFollowingPlayer?.()) {
      const followSide = player.facing >= 0 ? -1 : 1;
      const fx = Math.max(0.03, Math.min(0.97, player.x + (followSide * 0.042) / curXScale));
      const fy = Math.max(0.14, Math.min(0.94, player.y + 0.012));
      drawQueue.push({
        y: fy,
        draw: () => {
          drawCustomAiPetWorld(fx * curMapW, fy * curMapH, recalledMyPet, player.facing || 1, t);
        },
      });
    }

    // LOCAL PLAYER Avatar + Unmistakable Warm Golden Pulsing Foot Ring + Compact `我 · <nickname>` Badge!
    drawQueue.push({
      y: player.y,
      draw: () => {
        const px = player.x * curMapW;
        const py = player.y * curMapH;
        const isAstral = Boolean(st.astral);
        const myDesk = mapId === 'studio' ? getMyAssignedDesk(ds, st) : null;
        const curPlayerZone = mapId === 'studio' ? (global.OasisModules?.OfficeZones?.getCurrentZone?.() || st.officeZone || 'zone_1') : '';
        const mySeat = myDesk ? getDeskVisualSeat(myDesk) : null;
        const isSeatedTyping = Boolean(
          !isAstral &&
          mapId === 'studio' &&
          st.seatedAtDesk &&
          myDesk &&
          (!myDesk.zoneId || myDesk.zoneId === curPlayerZone) &&
          !isStandingLoungeDesk(myDesk)
        );
        const footDrawX = isSeatedTyping ? mySeat.x * MAP_W : px;
        const footDrawY = isSeatedTyping ? mySeat.y * MAP_H : py;

        // ALWAYS draw warm golden pulsing foot ring beneath LOCAL PLAYER so they never lose themselves!
        drawLocalPlayerGoldenFootRing(footDrawX, footDrawY, t, isSeatedTyping);

        if (isHoveringSelfPlayer) {
          drawSelfPlayerHoverHalo(footDrawX, footDrawY, t);
        }

        if (st.focusRunning && !isAstral) {
          ctx.save();
          ctx.strokeStyle = 'rgba(168, 85, 247, 0.62)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(px, py - 2, 24, 11, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        const playerSpecies = getPlayerAvatarSpecies(ds, st);
        if (isSeatedTyping) {
          const sx = mySeat.x * MAP_W;
          const sy = mySeat.y * MAP_H;
          const glowPulse = 0.75 + Math.sin(t * 3.6) * 0.25;
          const seatBob = Math.abs(Math.sin(t * 8.6)) * 1.15;
          const seatFlip = getSeatedScreenFlip(myDesk, 0);

          ctx.save();
          ctx.fillStyle = `rgba(56, 189, 248, ${(0.14 * glowPulse).toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(sx - 18, sy - 40, 22, 11, -0.08, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(251, 191, 36, ${(0.15 * glowPulse).toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(sx + 18, sy - 40, 22, 11, 0.08, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          drawPlayerSpeciesWorldAvatar(sx, sy, 58, {
            pose: 'seated',
            facing: -(seatFlip || 1),
            walkPhase: t * 6.5,
            bob: seatBob,
            species: playerSpecies,
            isLocalPlayer: true,
          });

          const seatMoteCnt = getQualityParticleScale() <= 0.55 ? 1 : 3;
          ctx.save();
          for (let m = 0; m < seatMoteCnt; m++) {
            const mp = (t * 1.35 + m * 0.33) % 1;
            const mx = sx - 14 + m * 14 + Math.sin(t * 5 + m * 2.1) * 4;
            const my = sy - 34 - mp * 20;
            ctx.globalAlpha = Math.sin(mp * Math.PI) * 0.80;
            ctx.fillStyle = m % 2 === 0 ? '#7dd3fc' : '#fde047';
            ctx.beginPath();
            ctx.arc(mx, my, 1.9, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        } else {
          const walkBob = player.walkPhase > 0 ? Math.abs(Math.sin(player.walkPhase)) * 3.6 : 0;
          const spiritBob = isAstral ? 5 + Math.sin(t * 3.6) * 3.2 : walkBob;
          if (isAstral) {
            drawSprite('char_ghost', px, py, 56, {
              bob: spiritBob,
              flip: player.facing,
              alpha: 0.88,
              shadow: 'rgba(56, 189, 248, 0.34)',
            });
          } else {
            drawPlayerSpeciesWorldAvatar(px, py, 54, {
              pose: player.walkPhase > 0 ? 'walk' : 'stand',
              facing: player.facing,
              walkPhase: player.walkPhase,
              bob: walkBob,
              species: playerSpecies,
              isLocalPlayer: true,
            });
          }
        }

        if (!transition.active) {
          const selfNick = getPlayerSelfNickname(ds, st);
          const mePrefix = triScene('我', 'Me', '自分', curLang);
          const selfTag = isAstral ? `👻 ${mePrefix} · ${selfNick}` : `${mePrefix} · ${selfNick}`;
          const selfTagDy = isAstral ? -68 : (playerSpecies === 'corgi' ? -54 : -62);
          queueWorldBadge(player.x, player.y, selfTagDy, selfTag, {
            plaqueStyle: isAstral ? 'spirit' : 'self_gold',
            border: isAstral ? '#38bdf8' : (isHoveringSelfPlayer ? '#f472b6' : '#facc15'),
            color: isAstral ? '#e0f2fe' : '#fef9c3',
            leadingDotColor: isAstral ? '#38bdf8' : '#facc15',
            leadingDotGlow: isAstral ? 'rgba(56, 189, 248, 0.45)' : 'rgba(250, 204, 21, 0.55)',
            height: 23,
            fontPx: 12,
            padX: 10,
            isSelfNameplate: true,
          });
        }
      },
    });

    // Autonomous DIY AI Pet ONLY in Sibling Dept Gardens (`neighbor`) + Real Live Co-op Colleagues (`modules/live_coop_sync.js`)!
    if (mapId === 'neighbor') {
      const activeNbDeptId = getActiveNeighborDeptMeta(ds, st)?.id;
      if (global.OasisModules && global.OasisModules.PetGardenAI) {
        const nbPetHovered = Boolean(hoveredEntity && hoveredEntity.id === 'custom_ai_pet');
        global.OasisModules.PetGardenAI.renderInNeighbor(ctx, MAP_W, MAP_H, resolveCustomPetState(ds, st), t, {
          activeDeptId: activeNbDeptId,
          transitionActive: transition.active,
          drawQueue,
          drawPetWorld: drawCustomAiPetWorld,
          queueWorldBadge,
          showBadge: nbPetHovered,
        });
      }

      const peerPetsNbDraw = global.OasisModules?.LiveCoop?.getLivePeerPetsForMap?.('neighbor', activeNbDeptId) || [];
      if (Array.isArray(peerPetsNbDraw)) {
        peerPetsNbDraw.forEach(pp => {
          if (!pp || !pp.pet) return;
          const ppx = Number.isFinite(Number(pp.x)) ? Number(pp.x) : 0.48;
          const ppy = Number.isFinite(Number(pp.y)) ? Number(pp.y) : 0.42;
          drawQueue.push({
            y: ppy,
            draw: () => {
              const cx = ppx * MAP_W;
              const cy = ppy * MAP_H;
              drawCustomAiPetWorld(cx, cy, pp.pet, pp.facing || 1, t);
              if (global.OasisModules?.GardenLootTrophies?.drawPetTrophiesOnCanvas && pp.pet.trophies) {
                try {
                  global.OasisModules.GardenLootTrophies.drawPetTrophiesOnCanvas(ctx, cx, cy, pp.pet, pp.facing || 1, t);
                } catch (_) {}
              }
            },
          });
        });
      }
    }

    if (
      !(mapId === 'sanctuary' && sanctuaryMode === 'bp_healing') &&
      global.OasisModules && global.OasisModules.LiveCoop && typeof global.OasisModules.LiveCoop.getLivePeersForMap === 'function'
    ) {
      const rawLivePeersHere = global.OasisModules.LiveCoop.getLivePeersForMap(mapId) || [];
      const isWingScopedMap = (mapId === 'studio' || mapId === 'courtyard') && isMvpMode();
      const activeWingForPeers = isWingScopedMap ? getCountryWing(st) : '';
      const livePeersHere = (isWingScopedMap && Array.isArray(rawLivePeersHere))
        ? rawLivePeersHere.filter(lp => lp && normalizeCountryWing(lp.countryWing || 'cn') === activeWingForPeers)
        : rawLivePeersHere;
      if (Array.isArray(livePeersHere) && livePeersHere.length > 0) {
        drawQueue.push({
          y: Math.max(...livePeersHere.map(p => Number(p.displayY || p.y) || 0.5)),
          draw: () => {
            if (isWingScopedMap) {
              // Country-wing-isolated live peer rendering for 4 mega country halls & 4 country courtyards (CN / US / SG / JP)!
              // Critically damped exponential smoothing (zero velocity overshoot/twitching) + faithful synced outfits & species!
              const frameNowMs = performance.now();
              for (let i = 0; i < livePeersHere.length; i++) {
                const lp = livePeersHere[i];
                if (!lp || !lp.peerId) continue;
                const rawTx = Number(lp.x);
                const rawTy = Number(lp.y);
                if (!Number.isFinite(rawTx) || !Number.isFinite(rawTy)) continue;
                const goalX = Math.max(0.04, Math.min(0.96, rawTx));
                const goalY = Math.max(0.12, Math.min(0.94, rawTy));
                if (!Number.isFinite(lp.displayX)) lp.displayX = goalX;
                if (!Number.isFinite(lp.displayY)) lp.displayY = goalY;
                const prevFrameMs = Number(lp._sceneInterpMs || 0);
                const dtSmooth = prevFrameMs > 0 ? Math.min(0.05, Math.max(0.008, (frameNowMs - prevFrameMs) * 0.001)) : 0.0167;
                lp._sceneInterpMs = frameNowMs;
                const dxp = goalX - lp.displayX;
                const dyp = goalY - lp.displayY;
                const distp = Math.hypot(dxp, dyp);
                if (distp > 0.35) {
                  lp.displayX = goalX;
                  lp.displayY = goalY;
                } else if (distp < 0.0005) {
                  lp.displayX = goalX;
                  lp.displayY = goalY;
                } else {
                  const alpha = 1 - Math.exp(-8.5 * dtSmooth);
                  lp.displayX += dxp * alpha;
                  lp.displayY += dyp * alpha;
                  if (Math.abs(dxp) > 0.0045) {
                    lp.facing = dxp < 0 ? -1 : 1;
                  }
                }
                if (distp > 0.0032) {
                  lp._walkHoldUntil = frameNowMs + 180;
                }
                const visiblyWalking = distp > 0.0032 || (lp._walkHoldUntil && frameNowMs < lp._walkHoldUntil);
                lp.walkPhase = visiblyWalking ? ((Number(lp.walkPhase) || 0) + dtSmooth * 10.5) : 0;
                const isSeatedPose = mapId === 'studio' && Boolean(lp.seatedAtDesk) && !visiblyWalking;
                const peerHasCustomOutfit = Boolean(lp.outfit && typeof lp.outfit === 'object');
                const isFrWing = Boolean(
                  lp.isFriend ||
                  global.OasisModules?.LiveCoop?.isLiveFriend?.(lp.peerId) ||
                  (ds && typeof ds.isFriend === 'function' && ds.isFriend(lp.peerId))
                );
                if (isFrWing) {
                  const fPulse = 0.92 + Math.sin(t * 3.4 + i * 1.1) * 0.08;
                  ctx.save();
                  ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
                  ctx.strokeStyle = '#FACC15';
                  ctx.lineWidth = 1.8;
                  ctx.beginPath();
                  ctx.ellipse(lp.displayX * curMapW, lp.displayY * curMapH + 3, 22 * fPulse, 9.5 * fPulse, 0, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.stroke();
                  ctx.restore();
                }
                drawPlayerSpeciesWorldAvatar(lp.displayX * curMapW, lp.displayY * curMapH, 52, {
                  pose: isSeatedPose ? 'seated' : (visiblyWalking ? 'walk' : 'stand'),
                  facing: lp.facing || 1,
                  walkPhase: lp.walkPhase,
                  bob: visiblyWalking ? Math.abs(Math.sin(lp.walkPhase * 1.05)) * 2.1 : Math.abs(Math.sin(t * 2.6 + i)) * 0.9,
                  species: lp.avatarSpecies || lp.species || 'otter',
                  outfit: peerHasCustomOutfit ? lp.outfit : (lp.outfitId || lp.outfit || 'outfit_001'),
                  outfitId: peerHasCustomOutfit ? undefined : (lp.outfitId || 'outfit_001'),
                  isLivePeer: true,
                });
              }
            } else {
              global.OasisModules.LiveCoop.drawLivePeersOnCanvas(ctx, curMapW, curMapH, mapId, drawPlayerSpeciesWorldAvatar, t);
            }
            const drawFloatingFriendYellowHeart = (hx, hy, phaseIdx) => {
              const bobY = Math.sin(t * 3.6 + phaseIdx * 0.9) * 2.2;
              const sc = 1.0 + Math.sin(t * 4.2 + phaseIdx * 0.7) * 0.06;
              ctx.save();
              ctx.translate(hx, hy + bobY);
              ctx.scale(sc, sc);
              // Soft golden aura halo behind heart
              ctx.fillStyle = 'rgba(250, 204, 21, 0.34)';
              ctx.beginPath();
              ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
              ctx.fill();
              // Crisp hand-drawn storybook yellow heart (`#FDE047` -> `#F59E0B` with `#1E1B18` ink stroke)
              ctx.beginPath();
              ctx.moveTo(0, 7.6);
              ctx.bezierCurveTo(-9.5, 1.8, -10.5, -5.8, -4.8, -7.2);
              ctx.bezierCurveTo(-1.8, -7.9, 0, -5.2, 0, -3.6);
              ctx.bezierCurveTo(0, -5.2, 1.8, -7.9, 4.8, -7.2);
              ctx.bezierCurveTo(10.5, -5.8, 9.5, 1.8, 0, 7.6);
              ctx.closePath();
              ctx.fillStyle = '#FACC15';
              ctx.fill();
              ctx.lineWidth = 2.0;
              ctx.strokeStyle = '#1E1B18';
              ctx.lineJoin = 'round';
              ctx.stroke();
              // Bright specular highlight dot
              ctx.fillStyle = '#FEF9C3';
              ctx.beginPath();
              ctx.ellipse(-3.2, -3.4, 2.0, 1.2, -0.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            };
            const forceFullBadgeInDomain = Boolean(
              mapId === 'courtyard' &&
              global.OasisCourtyardCameos &&
              typeof global.OasisCourtyardCameos.isUltimateActiveForWing === 'function' &&
              global.OasisCourtyardCameos.isUltimateActiveForWing(activeWingForPeers || getCountryWing(st))
            );
            // v33.9 Mutual friends ALWAYS show a crisp floating golden yellow heart (`💛`) above their head on EVERY map!
            for (let i = 0; i < livePeersHere.length; i++) {
              const lp = livePeersHere[i];
              if (!lp || !lp.peerId) continue;
              const lpx = Number.isFinite(lp.displayX) ? lp.displayX : Number(lp.x);
              const lpy = Number.isFinite(lp.displayY) ? lp.displayY : Number(lp.y);
              if (!Number.isFinite(lpx) || !Number.isFinite(lpy)) continue;
              const entId = `live_peer_${lp.peerId}`;
              const isFr = Boolean(
                lp.isFriend ||
                global.OasisModules?.LiveCoop?.isLiveFriend?.(lp.peerId) ||
                (ds && typeof ds.isFriend === 'function' && ds.isFriend(lp.peerId))
              );
              if (isFr) {
                drawFloatingFriendYellowHeart(lpx * curMapW, lpy * curMapH - 62, i);
              }
              if (isEntityFocused(entId)) continue;
              const isLpMovingNow = Boolean(lp.walking || Math.hypot(Number(lp.vx) || 0, Number(lp.vy) || 0) > 0.002 || Number(lp.walkPhase) > 0);
              const isLpSeatedOnStudio = Boolean(mapId === 'studio' && (lp.seatedAtDesk || !isLpMovingNow) && !isLpMovingNow);
              const lpAlpha = isLpSeatedOnStudio
                ? (rawHoveredId === entId ? 1.0 : 0)
                : (forceFullBadgeInDomain ? 1 : getProximityRevealAlpha(lpx, lpy, mapId === 'courtyard' ? 0.34 : NPC_LABEL_DIST, 0.056));
              if (lpAlpha > 0) {
                const pName = lp.displayName || lp.anonName || triScene('绿洲队友', 'Teammate', 'オアシス仲間', curLang);
                queueWorldBadge(lpx, lpy, isFr ? -82 : -60, isFr ? `💛 ${pName}` : `✨ ${pName}`, {
                  plaqueStyle: isFr ? 'gold_crest' : undefined,
                  minimal: true,
                  border: isFr ? '#fbbf24' : '#34d399',
                  color: isFr ? '#fef08a' : '#ecfdf5',
                  leadingDotColor: isFr ? '#fbbf24' : '#22c55e',
                  height: 21,
                  fontPx: 11,
                  padX: 9,
                  alpha: lpAlpha,
                });
              } else if (!isFr) {
                // Far non-friend live peer: ONLY tiny clean status dot above head (zero dark overhead name bar!)
                ctx.save();
                ctx.fillStyle = '#34d399';
                ctx.strokeStyle = 'rgba(11, 17, 32, 0.85)';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.arc(lpx * curMapW, lpy * curMapH - 54, 3.2, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.restore();
              }
            }
          },
        });
      }
    }

    // Genshin Golden Guidance Companion: Render `🐶 小绿` Trotting Ahead on Any Non-Studio Map (`CozyOnboarding.getXiaoduLeadState`)!
    if (mapId !== 'studio') {
      const xiaoduLead = global.OasisModules?.CozyOnboarding?.getXiaoduLeadState?.(mapId, player, t);
      if (xiaoduLead && xiaoduLead.active !== false && Number.isFinite(Number(xiaoduLead.x)) && Number.isFinite(Number(xiaoduLead.y))) {
        const lx = Number(xiaoduLead.x);
        const ly = Number(xiaoduLead.y);
        const lFace = xiaoduLead.facing ? (xiaoduLead.facing < 0 ? -1 : 1) : (lx >= player.x ? 1 : -1);
        const lBubble = String(xiaoduLead.bubble || xiaoduLead.speech || xiaoduLead.text || triScene('🐶 小绿：顺着地上金光跟我走哟～', '🐶 Xiaodu: Follow the golden trail!', '🐶 シャオドゥ：金の光についてきてね～', curLang)).trim();
        drawQueue.push({
          y: ly,
          draw: () => {
            const cyc = Math.floor(t * 9.5) % 3;
            const pKey = xiaoduLead.moving === false
              ? 'pet_corgi_sit'
              : (cyc === 0 ? 'pet_corgi_walk1' : cyc === 1 ? 'pet_corgi_walk2' : 'pet_corgi_hop');
            drawSprite(pKey, lx * curMapW, ly * curMapH, 44, {
              bob: xiaoduLead.moving === false ? Math.abs(Math.sin(t * 3.5)) * 1.6 : Math.abs(Math.sin(t * 12)) * 3.2,
              flip: lFace,
              shadowWidthRatio: 0.34,
            });
            if (lBubble) {
              queueWorldBadge(lx, ly, -52, lBubble, {
                border: '#fbbf24',
                color: '#fef3c7',
                height: 22,
                fontPx: 11,
                padX: 10,
                glow: 'rgba(251, 191, 36, 0.35)',
              });
            }
          },
        });
      }
    }

    // v9.0 Accompanying Corgi Xiaodu Across All Non-Studio Worlds During Grand Tour!
    if (grandTour.active && mapId !== 'studio') {
      const stop = GRAND_TOUR_STOPS[grandTour.stepIdx];
      drawQueue.push({
        y: grandTour.companionY,
        draw: () => {
          const cpx = grandTour.companionX * curMapW;
          const cpy = grandTour.companionY * curMapH;
          const cyc = Math.floor(pet.animClock * 9) % 3;
          const pKey = cyc === 0 ? 'pet_corgi_walk1' : cyc === 1 ? 'pet_corgi_walk2' : 'pet_corgi_hop';
          drawSprite(pKey, cpx, cpy, 44, {
            bob: Math.abs(Math.sin(t * 11)) * 3.2,
            flip: grandTour.companionFacing,
            shadowWidthRatio: 0.34,
          });
          queueWorldBadge(grandTour.companionX, grandTour.companionY, -54, stop ? stop.barkZh : '🐶 小绿全景领航中', {
            border: '#fbbf24',
            font: '700 10.5px -apple-system, "PingFang SC", sans-serif',
            height: 21,
            padX: 10,
            glow: 'rgba(251, 191, 36, 0.35)',
          });
        },
      });
    }

    drawQueue.sort((a, b) => a.y - b.y).forEach(item => item.draw());

    // 6. World-Space Portal Ground Rings (Golden guidance trail already rendered cleanly on ground layer 4B!)
    const icebreaker = global.OasisModules && global.OasisModules.CozyOnboarding;
    if (mapMeta && Array.isArray(mapMeta.portals)) {
      mapMeta.portals.forEach(portal => {
        if (icebreaker && typeof icebreaker.shouldDimPortal === 'function' && icebreaker.shouldDimPortal(mapId, portal)) {
          return;
        }
        drawPortalWorldRing(portal, t);
      });
    }

    // 7. Atmospheric Particle VFX Layer (Moves & Scales Seamlessly with World Camera!)
    // v32.1 Extreme World Tree Ash-Fire / Frozen-Blizzard & Sacred Moonlit BP Healing Temple VFX!
    if (mapId === 'lighthouse') {
      drawStormyLighthouseAtmosphere(dt, t);
    } else if (mapId === 'courtyard') {
      drawCourtyardAtmosphere(dt, t, st);
    } else if (mapId === 'sanctuary' && sanctuaryMode === 'bp_healing') {
      drawSanctuaryBpTempleAtmosphere(t);
    } else if (mapId === 'sanctuary' && activeSanctuaryTreeVis === 'withered') {
      drawSanctuaryWitheredAshWorld(t, Boolean(bgReady.sanctuary_withered));
    } else if (mapId === 'sanctuary' && activeSanctuaryTreeVis === 'petrified') {
      drawSanctuaryFrozenBlizzardWorld(t, Boolean(bgReady.sanctuary_frozen));
    } else if (vfx) {
      try {
        if (typeof vfx.renderOverlay === 'function') {
          vfx.renderOverlay(ctx, curMapW, curMapH, mapId, t, dt);
        } else if (typeof vfx.renderFront === 'function') {
          vfx.renderFront(ctx, curMapW, curMapH, mapId, t, dt);
        } else if (typeof vfx.render === 'function') {
          vfx.render(ctx, dt, mapId, st);
        }
      } catch (_) {}
    }

    // 7A-2. Keep legacy twilight transition only if needed in tree mode
    if (mapId === 'sanctuary' && sanctuaryMode === 'tree' && sanctuaryPrivacyVisual > 0.008) {
      drawSanctuaryPrivacyTwilightOverlay(dt, t, st);
    }

    // 7B. Smooth Built-In v5.0 Micro-Particles + v33.0 Golden-Light Guide Heavenly Beam!
    drawSceneMicroParticles(dt, t);
    if (activeGoldenTarget) {
      drawGoldenGuideHeavenlyBeam(activeGoldenTarget, t, curMapW, curMapH);
    }

    ctx.restore();
    // ================= WORLD-SPACE CAMERA LAYER END =================

    // Crisp Screen-Space Anime Cut-In Nameplate Banner for Courtyard Ultimates (never covers players!)
    if (
      mapId === 'courtyard' &&
      global.OasisCourtyardCameos &&
      typeof global.OasisCourtyardCameos.drawScreenCutInBanner === 'function'
    ) {
      try {
        global.OasisCourtyardCameos.drawScreenCutInBanner(ctx, viewW, viewH, getCourtyardThemeMeta(null, st).id);
      } catch (_) {}
    }

    // Soft Cream-Gold Polaroid Shutter Flash Vignette (if not already rendered by DioramaVFX)
    if (polaroidFlashAlpha > 0.005) {
      polaroidFlashAlpha = Math.max(0, polaroidFlashAlpha - dt * 1.45);
      if (!vfx || typeof vfx.spawnSnapshotFlashBurst !== 'function') {
        ctx.save();
        ctx.fillStyle = `rgba(255, 251, 235, ${polaroidFlashAlpha.toFixed(3)})`;
        ctx.fillRect(0, 0, viewW, viewH);
        ctx.restore();
      }
    }

    // ================= CRISP SCREEN-SPACE UI & PLAQUE LAYER =================
    // 8A. Single-Focus Proximity Mouse-Direct Pill (Suppressed on Cameo/Board/Gramophone during Courtyard Ultimates, and suppressed on unhovered seated Studio coworkers/livePeers!)
    const dlgOpen = Boolean((global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function' && global.OasisDialogue.isOpen()) || isCourtyardMomentsOpen());
    const hideTreePromptForTeaParty = Boolean(treeTeaParty.active && activeProximityEntity && activeProximityEntity.kind === 'world_tree');
    const hideSeatedStudioActorPrompt = Boolean(
      mapId === 'studio' &&
      activeProximityEntity &&
      rawHoveredId !== activeProximityEntity.id &&
      (
        (activeProximityEntity.kind === 'coworker' && activeProximityEntity.coworker && activeProximityEntity.coworker.isSeated && !activeProximityEntity.coworker.toastPhase) ||
        (activeProximityEntity.kind === 'live_peer' && activeProximityEntity.peer && (activeProximityEntity.peer.seatedAtDesk || !activeProximityEntity.peer.walking))
      )
    );
    const hidePromptForCourtyardUlt = Boolean(
      isCourtyardUltActiveNow &&
      activeProximityEntity &&
      activeProximityEntity.kind !== 'coworker' &&
      activeProximityEntity.kind !== 'live_peer'
    );
    const hideHoverForCourtyardUlt = Boolean(
      isCourtyardUltActiveNow &&
      hoveredEntity &&
      hoveredEntity.kind !== 'coworker' &&
      hoveredEntity.kind !== 'live_peer'
    );
    if (activeProximityEntity && !dlgOpen && !transition.active && !grandTour.active && !hideTreePromptForTeaParty && !hideSeatedStudioActorPrompt && !hidePromptForCourtyardUlt) {
      const ent = activeProximityEntity;
      const scr = worldNormToScreenPx(ent.x, ent.y);
      const floatY = Math.sin(t * 4.2) * 2.2;
      const playerScr = worldNormToScreenPx(player.x, player.y);
      const zClamp = Math.min(1.48, Math.max(0.92, camera.effectiveZoom));

      if (ent.kind === 'coworker' && ent.coworker) {
        const cw = ent.coworker;
        const snap = getCoworkerSocialSnapshot(cw, ds, st);
        const displayName = snap.isFriend ? snap.alias : (cw.species || snap.alias || snap.anonName);
        const cleanStatus = String(snap.statusShort || '').replace(/^[•·\s]+/, '');
        const cwPrompt = snap.isFriend
          ? triScene(`💛 ${displayName} · ${snap.roleShort} · 点击或按 [E] 聊天`, `💛 ${displayName} · ${snap.roleShort} · Click or [E]`, `💛 ${displayName}・クリック / [E] でチャット`, curLang)
          : triScene(`${cleanStatus} · ${displayName} · 点击或按 [E] 聊天加好友`, `${cleanStatus} · ${displayName} · Click or [E]`, `${cleanStatus}・${displayName}・クリック / [E]`, curLang);
        let by = scr.y - 76 * zClamp + floatY;
        if (
          !st.seatedAtDesk &&
          Math.abs(playerScr.x - scr.x) < 165 * uiScale &&
          by + 18 * uiScale > playerScr.y - 72 * zClamp &&
          by - 18 * uiScale < playerScr.y + 6
        ) {
          by = Math.min(by, playerScr.y - 84 * zClamp + floatY);
        }
        activeBubbleHitbox = drawPillBadge(scr.x, by, cwPrompt, {
          plaqueStyle: 'prompt',
          border: snap.isFriend ? '#fbbf24' : '#34d399',
          color: snap.isFriend ? '#fef08a' : '#ffffff',
          glow: snap.isFriend ? 'rgba(251, 191, 36, 0.42)' : 'rgba(52, 211, 153, 0.38)',
        });
        if (activeBubbleHitbox) activeBubbleHitbox.entity = ent;
      } else {
        const offsetPx =
          ent.kind === 'gallery_museum_artwork' ? -92 :
          ent.kind === 'courtyard_board' ? -90 :
          ent.kind === 'gacha_summon_altar' ? 92 :
          ent.kind === 'gacha_outfit_stage' ? 84 :
          ent.kind === 'world_tree' ? 88 :
          ent.kind === 'sanctuary_bp_guardian' ? 86 :
          ent.kind === 'courtyard_cameo' ? 98 :
          ent.kind === 'courtyard_gramophone' ? 86 :
          ent.kind === 'pizza_brick_oven' ? 86 :
          ent.kind === 'studio_pizza_door' || ent.kind === 'studio_gacha_portal' || ent.kind === 'gallery_wing_door' ? 92 :
          ent.kind === 'wandering_merchant' || ent.kind === 'neighbor_storefront' ? 102 :
          ent.kind === 'teleport_waypoint' ? 96 :
          ent.kind === 'pad' || ent.kind === 'neighbor_plot' ? 94 :
          ent.kind === 'my_desk' ? 94 : 78;
        let by = scr.y - offsetPx * zClamp + floatY;
        if (
          !st.seatedAtDesk &&
          ent.kind !== 'my_desk' &&
          Math.abs(playerScr.x - scr.x) < 175 * uiScale &&
          by + 18 * uiScale > playerScr.y - 72 * zClamp &&
          by - 18 * uiScale < playerScr.y + 6
        ) {
          by = Math.min(by, playerScr.y - 84 * zClamp + floatY);
        }
        by = Math.max(mapId === 'neighbor' ? 106 : 58, Math.min(viewH - 28, by));

        const baseEntPrompt = ent.promptLabel || triScene(`${ent.name} · 点击或按 [E] 打开`, `${ent.name} · Click or [E]`, `${ent.name}・クリック / [E]`, curLang);
        const quickPromptRaw = (global.OasisModules && global.OasisModules.QuickInteract && typeof global.OasisModules.QuickInteract.enhancePromptLabel === 'function')
          ? global.OasisModules.QuickInteract.enhancePromptLabel(ent, baseEntPrompt)
          : baseEntPrompt;
        const quickPrompt = ensureDualPromptText(quickPromptRaw, curLang, '打开');
        activeBubbleHitbox = drawPillBadge(scr.x, by, quickPrompt, {
          plaqueStyle: 'prompt',
          border: '#fbbf24',
          pearls: true,
          glow: 'rgba(251, 191, 36, 0.40)',
        });
        if (activeBubbleHitbox) activeBubbleHitbox.entity = ent;
      }
    }

    // 8A-2. Single Hovered Entity Pill (Shows 4-Color Online Status Meaning on Coworkers + Dual Click / [E] Hint!)
    if (hoveredEntity && !dlgOpen && !transition.active && !grandTour.active && !hideHoverForCourtyardUlt) {
      const hEnt = hoveredEntity;
      const hScr = worldNormToScreenPx(hEnt.x, hEnt.y);
      const zClamp = Math.min(1.12, camera.effectiveZoom * 0.92);
      if (hEnt.kind === 'coworker' && hEnt.coworker) {
        const cw = hEnt.coworker;
        const snap = getCoworkerSocialSnapshot(cw, ds, st);
        const displayName = snap.isFriend ? snap.alias : (cw.species || snap.alias || snap.anonName);
        const hovLabel = snap.isFriend
          ? triScene(`💛 ${displayName} · ${snap.roleShort} · 点击或按 [E] 聊天`, `💛 ${displayName} · ${snap.roleShort} · Click or [E]`, `💛 ${displayName}・クリック / [E] でチャット`, curLang)
          : triScene(`${snap.statusShort} · ${displayName} · 点击或按 [E] 聊天加好友`, `${snap.statusShort} · ${displayName} · Click or [E]`, `${snap.statusShort}・${displayName}・クリック / [E]`, curLang);
        drawPillBadge(hScr.x, hScr.y - 58 * zClamp, hovLabel, {
          border: snap.isFriend ? '#fbbf24' : snap.infoflowColor,
          color: snap.isFriend ? '#fef08a' : '#ffffff',
          height: 25,
        });
      } else {
        const hOffsetPx =
          hEnt.kind === 'world_tree' ? 124 :
          hEnt.kind === 'sanctuary_bp_guardian' ? 84 :
          hEnt.kind === 'courtyard_cameo' ? 96 :
          hEnt.kind === 'courtyard_gramophone' ? 84 :
          hEnt.kind === 'pad' ? 92 : 68;
        const hPrompt = ensureDualPromptText(
          hEnt.promptLabel || triScene(`${hEnt.name} · 点击或按 [E] 打开`, `${hEnt.name} · Click or [E]`, `${hEnt.name}・クリック / [E]`, curLang),
          curLang,
          '打开'
        );
        drawPillBadge(hScr.x, Math.max(58, Math.min(viewH - 28, hScr.y - hOffsetPx * zClamp)), hPrompt, {
          plaqueStyle: 'prompt',
          border: '#fbbf24',
          glow: 'rgba(251, 191, 36, 0.34)',
        });
      }
    }

    // 8B. Queued Entity, Xiaodu Welcome, Friend & Self Nameplate Badges (Zero-Overlap with Prompt, Player & Self Nameplate!)
    const promptPxRect = activeBubbleHitbox ? {
      x1: activeBubbleHitbox.x1 * viewW,
      y1: activeBubbleHitbox.y1 * viewH,
      x2: activeBubbleHitbox.x2 * viewW,
      y2: activeBubbleHitbox.y2 * viewH,
    } : null;
    const playerScrForAvoid = worldNormToScreenPx(player.x, player.y);
    const playerBodyRect = {
      x1: playerScrForAvoid.x - Math.round(32 * uiScale),
      y1: playerScrForAvoid.y - Math.round(62 * uiScale),
      x2: playerScrForAvoid.x + Math.round(32 * uiScale),
      y2: playerScrForAvoid.y + Math.round(6 * uiScale),
    };
    let selfPxRect = null;
    let framePetBadgeRect = null;

    // Render `isSelfNameplate` first so all friend & world badges cleanly avoid overlapping player & self nameplate!
    screenBadges.sort((a, b) => (b.opts?.isSelfNameplate ? 1 : 0) - (a.opts?.isSelfNameplate ? 1 : 0));

    screenBadges.forEach(b => {
      const scr = worldNormToScreenPx(b.nx, b.ny);
      let drawX = b.opts?.alwaysOnScreen
        ? Math.max(88, Math.min(viewW - 88, scr.x))
        : scr.x;
      const badgeZoomScale = Math.min(1.48, Math.max(0.92, camera.effectiveZoom));
      let drawY = scr.y + b.dyScreenPx * badgeZoomScale;
      drawY = Math.max(b.opts?.alwaysOnScreen ? 58 : 56, Math.min(viewH - 28, drawY));
      const bh = Math.round(((b.opts && b.opts.height) || 28) * uiScale);
      const estHalfW = Math.max(64, String(b.text || '').length * 6.8 + 18);

      if (promptPxRect) {
        const horizNear = (drawX + estHalfW) > (promptPxRect.x1 - 10) && (drawX - estHalfW) < (promptPxRect.x2 + 10);
        const vertNear = (drawY + bh / 2) > (promptPxRect.y1 - 8) && (drawY - bh / 2) < (promptPxRect.y2 + 8);
        if (horizNear && vertNear) {
          if (b.opts && b.opts.isSelfNameplate) {
            drawY = Math.min(viewH - bh - 12, scr.y + Math.round(22 * uiScale));
          } else {
            drawY = (b.ny >= (activeProximityEntity?.y || 0))
              ? (promptPxRect.y2 + bh / 2 + 10)
              : Math.max(52, promptPxRect.y1 - bh / 2 - 10);
          }
        }
      }

      if (!(b.opts && b.opts.isSelfNameplate)) {
        if (selfPxRect) {
          const hitSelfTag =
            (drawX + estHalfW) > (selfPxRect.x1 - 8) &&
            (drawX - estHalfW) < (selfPxRect.x2 + 8) &&
            (drawY + bh / 2) > (selfPxRect.y1 - 6) &&
            (drawY - bh / 2) < (selfPxRect.y2 + 6);
          if (hitSelfTag) {
            drawY = Math.max(50, selfPxRect.y1 - bh / 2 - 8);
          }
        }
        const hitPlayerBody =
          (drawX + estHalfW) > playerBodyRect.x1 &&
          (drawX - estHalfW) < playerBodyRect.x2 &&
          (drawY + bh / 2) > playerBodyRect.y1 &&
          (drawY - bh / 2) < playerBodyRect.y2;
        if (hitPlayerBody) {
          drawY = Math.max(50, (selfPxRect ? selfPxRect.y1 : playerBodyRect.y1) - bh / 2 - 8);
        }
      }

      const drawnNorm = drawPillBadge(drawX, drawY, b.text, b.opts);
      if (drawnNorm && b.opts && b.opts.isSelfNameplate) {
        selfNameplateHitbox = drawnNorm;
        selfPxRect = {
          x1: drawnNorm.x1 * viewW,
          y1: drawnNorm.y1 * viewH,
          x2: drawnNorm.x2 * viewW,
          y2: drawnNorm.y2 * viewH,
        };
      }
      if (drawnNorm && String(b.text || '').includes('小绿')) {
        framePetBadgeRect = {
          x1: drawnNorm.x1 * viewW,
          y1: drawnNorm.y1 * viewH,
          x2: drawnNorm.x2 * viewW,
          y2: drawnNorm.y2 * viewH,
        };
      }
    });

    // 8B-2. Click-Self Hover Micro-Pill
    if (isHoveringSelfPlayer && !activeProximityEntity && !dlgOpen && !transition.active && !grandTour.active) {
      const pScr = worldNormToScreenPx(player.x, player.y);
      const pillY = selfNameplateHitbox
        ? Math.max(50, selfNameplateHitbox.y1 * viewH - Math.round(18 * uiScale))
        : (pScr.y - Math.round(92 * uiScale));
      selfWardrobePillHitbox = drawPillBadge(
        pScr.x,
        pillY + Math.sin(t * 4.2) * 2.0,
        triScene('🎲 点我换萌宠形象', '🎲 Click Me: Switch Pet Avatar', '🎲 クリックでペット姿を変更', curLang),
        {
          border: '#f472b6',
          color: '#fdf2f8',
          glow: 'rgba(244, 114, 182, 0.42)',
          pearls: true,
          pearlColor: '#fbcfe8',
        }
      );
    }

    if (promptPxRect && framePetBadgeRect) {
      const xOverlap = Math.max(0, Math.min(promptPxRect.x2, framePetBadgeRect.x2) - Math.max(promptPxRect.x1, framePetBadgeRect.x1));
      const yOverlap = Math.max(0, Math.min(promptPxRect.y2, framePetBadgeRect.y2) - Math.max(promptPxRect.y1, framePetBadgeRect.y1));
      const overlapArea = Number((xOverlap * yOverlap).toFixed(2));
      const vGap = framePetBadgeRect.y1 >= promptPxRect.y2
        ? (framePetBadgeRect.y1 - promptPxRect.y2)
        : (promptPxRect.y1 - framePetBadgeRect.y2);
      lastScreenBadgeDiagnostics = {
        promptRect: promptPxRect,
        petBadgeRect: framePetBadgeRect,
        overlapPx: overlapArea,
        minGapPx: Number(Math.max(0, vGap).toFixed(2)),
        zeroDeskPromptOverlap: overlapArea === 0,
      };
    } else {
      lastScreenBadgeDiagnostics = {
        promptRect: promptPxRect,
        petBadgeRect: framePetBadgeRect,
        overlapPx: 0,
        minGapPx: 48,
        zeroDeskPromptOverlap: true,
      };
    }

    // 8C. Decluttered Portal Badges (Icon Pearl when Far, Full Rounded Capsule when Near!)
    if (mapMeta && Array.isArray(mapMeta.portals)) {
      mapMeta.portals.forEach(portal => {
        if (grandTour.active && portal.y > 0.78) return;
        drawPortalScreenBadge(portal, st, ds);
      });
    }

    // 8C-2. Subtle Off-Screen Directional Edge Hints in Enlarged `studio` Hall (`zoom > 1.25x`)
    const dialogueOpenNow = Boolean(global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function' && global.OasisDialogue.isOpen());
    if (mapId === 'studio' && !dialogueOpenNow && !transition.active && !grandTour.active) {
      drawStudioOffscreenEdgeHints(t, isEn);
    }

    // 8D. Sync Floating 14-Department Teleport Pill & Sanctuary Mode/State Control Bar
    if (mapId === 'neighbor' && activeDept && !transition.active && !dialogueOpenNow) {
      drawNeighborDeptHeaderBanner(activeDept, isEn);
    } else {
      syncNeighbor14DeptFloatingPill();
    }
    syncSanctuaryOverlayUI();
    syncCourtyardOverlayUI();
    syncSkillGardenOverlayUI();

    // 8E. Bottom-Right Cozy Mini-Compass & Zoom Pill
    if (!dialogueOpenNow) {
      drawCozyMiniCompass(mapMeta, isEn);
    }

    // 8F. v9.0 Cozy Rounded Grand World Tour Cinema Banner (`drawGrandTourBanner`)
    if (grandTour.active && !transition.active) {
      const stop = GRAND_TOUR_STOPS[grandTour.stepIdx] || GRAND_TOUR_STOPS[0];
      const status = getTourStatus();
      const w = Math.min(780, viewW - 40);
      const h = 56;
      const bx = Math.round((viewW - w) / 2);
      const by = viewH - h - 46;

      ctx.save();
      ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
      roundedPath(ctx, bx, by + 3, w, h, 22);
      ctx.fill();

      ctx.save();
      ctx.translate(bx, by);
      ctx.fillStyle = getCachedVerticalCardGradient(ctx, h, 'rgba(11, 17, 32, 0.98)', 'rgba(17, 24, 39, 0.985)');
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.0;
      roundedPath(ctx, 0, 0, w, h, 22);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Top title + instant takeover hint
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = `800 ${Math.round(13 * uiScale)}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
      drawOutlinedCanvasText(isEn ? stop.titleEn : stop.titleZh, bx + 18, by + 17, '#fde047', 3.4);

      ctx.font = `700 ${Math.round(11.5 * uiScale)}px -apple-system, "PingFang SC", sans-serif`;
      ctx.textAlign = 'right';
      drawOutlinedCanvasText(isEn ? 'Click Floor Anytime to Take Over' : '✨ 随时点击地面自由接管', bx + w - 98, by + 17, '#a7f3d0', 3.2);

      // Narration subtitle
      ctx.textAlign = 'left';
      ctx.font = `700 ${Math.round(12.5 * uiScale)}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
      drawOutlinedCanvasText(isEn ? stop.narrationEn : stop.narrationZh, bx + 18, by + 37, '#ffffff', 3.4);

      // Smooth progress bar along bottom inside pill
      const barX = bx + 20;
      const barY = by + h - 6;
      const barW = w - 120;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      roundedPath(ctx, barX, barY, barW, 3.4, 1.7);
      ctx.fill();
      ctx.fillStyle = '#34d399';
      roundedPath(ctx, barX, barY, Math.max(8, barW * status.progress), 3.4, 1.7);
      ctx.fill();

      // Right-hand Stop Capsule Button
      const btnW = 76;
      const btnH = 30;
      const btnX = bx + w - btnW - 12;
      const btnY = by + 13;
      ctx.fillStyle = 'rgba(159, 18, 57, 0.78)';
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.92)';
      ctx.lineWidth = 1.5;
      roundedPath(ctx, btnX, btnY, btnW, btnH, 15);
      ctx.fill();
      ctx.stroke();
      ctx.font = `800 ${Math.round(12 * uiScale)}px -apple-system, "PingFang SC", sans-serif`;
      ctx.textAlign = 'center';
      drawOutlinedCanvasText(isEn ? '⏹ Stop' : '⏹ 结束', btnX + btnW / 2, btnY + btnH / 2 + 0.5, '#ffffff', 3.2);
      ctx.restore();

      tourStopHitbox = { x1: btnX / viewW, y1: btnY / viewH, x2: (btnX + btnW) / viewW, y2: (btnY + btnH) / viewH };
    }

    // 9. Rising Feedback Floating Texts
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.life -= dt;
      ft.y -= 26 * dt;
      if (ft.life <= 0) {
        floatingTexts.splice(i, 1);
        continue;
      }
      const drawFtY = Math.max(88, ft.y);
      const topFade = ft.y < 108 ? Math.max(0, (ft.y - 72) / 36) : 1;
      ctx.save();
      ctx.globalAlpha = Math.min(1, ft.life / 0.45) * topFade;
      if (ctx.globalAlpha > 0.01) {
        ctx.font = `800 ${Math.round(15 * uiScale)}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawOutlinedCanvasText(ft.text, ft.x, drawFtY, ft.color || '#fde047', 4.0);
      }
      ctx.restore();
    }

    // 10. Iris Transition Overlay & Strict 1.5s Auto-Fading Map Chapter Title Banner
    const nowPerfMs = performance.now();
    const sinceEnterSec = mapEnteredAtMs > 0 ? (nowPerfMs - mapEnteredAtMs) / 1000 : 99;
    const sinceTransSec = lastTransitionStartMs > 0 ? (nowPerfMs - lastTransitionStartMs) / 1000 : 99;
    const vfxActiveNow = Boolean(vfx && typeof vfx.isTransitioning === 'function' && vfx.isTransitioning());
    const allowVfxTransitionRender = Boolean(
      vfx &&
      typeof vfx.renderTransition === 'function' &&
      (vfxActiveNow || transition.active || (sinceEnterSec < 1.48 && sinceTransSec < 1.50))
    );
    if (allowVfxTransitionRender) {
      // Smoothly drain lingering chapter banner hold within 1.5s even under throttled/headless RAF
      if (!vfxActiveNow && !transition.active && sinceEnterSec >= 0.85 && typeof vfx.update === 'function') {
        try { vfx.update(Math.min(0.18, dt * 2.4), mapId, st); } catch (_) {}
      }
      try { vfx.renderTransition(ctx, viewW, viewH, dt); } catch (_) {}
    }
    if (transition.active && !transition.delegatedToVfx) {
      drawBuiltInIrisTransition();
    }
  }

  function drawBuiltInIrisTransition() {
    const p = Math.min(1, Math.max(0, transition.elapsed / transition.duration));
    let openness;
    if (p < 0.46) {
      const k = p / 0.46;
      openness = 1 - k * k * (3 - 2 * k);
    } else if (p <= 0.54) {
      openness = 0;
    } else {
      const k = (p - 0.54) / 0.46;
      openness = k * k * (3 - 2 * k);
    }

    const maxR = Math.hypot(viewW, viewH) * 0.62;
    const radius = Math.max(0, openness * maxR);
    const pScr = worldNormToScreenPx(player.x, player.y);
    const cx = Math.max(160, Math.min(viewW - 160, pScr.x));
    const cy = Math.max(viewH * 0.25, Math.min(viewH * 0.78, pScr.y - 24));

    ctx.save();
    ctx.fillStyle = '#090d18';
    ctx.beginPath();
    ctx.rect(0, 0, viewW, viewH);
    if (radius > 1) {
      ctx.arc(cx, cy, radius, 0, Math.PI * 2, true);
    }
    ctx.fill();

    if (radius > 2) {
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    const bannerAlpha = Math.sin(p * Math.PI);
    if (bannerAlpha > 0.12 && transition.title) {
      ctx.globalAlpha = Math.min(1, bannerAlpha * 1.25);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fef3c7';
      ctx.font = '800 24px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.fillText(transition.title, viewW / 2, viewH / 2 - 10);
      if (transition.subtitle) {
        ctx.fillStyle = '#fde68a';
        ctx.font = '600 13px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.fillText(transition.subtitle, viewW / 2, viewH / 2 + 20);
      }
    }
    ctx.restore();
  }

  function frameLoop(now) {
    // Pause GPU canvas rendering while browser tab is hidden to eliminate background multi-tab Chrome lag!
    if (typeof document !== 'undefined' && document.hidden) {
      lastNow = now;
      rafId = global.requestAnimationFrame(frameLoop);
      return;
    }

    frameTickId++;
    const rawDeltaMs = lastNow ? Math.max(0.5, now - lastNow) : 16.67;
    const dt = lastNow ? Math.min(0.05, Math.max(0.0005, rawDeltaMs / 1000)) : 0.00833;
    lastNow = now;
    const t = now / 1000;

    fpsFrameCount++;
    if (!fpsLastStamp) fpsLastStamp = now;
    else if (now - fpsLastStamp >= 400) {
      liveFps = Math.round((fpsFrameCount * 1000) / (now - fpsLastStamp));
      fpsFrameCount = 0;
      fpsLastStamp = now;
    }

    updateAdaptiveDprGovernor(rawDeltaMs, dt);
    syncViewportCanvas(false);
    updateSimulation(dt, t);
    renderDiorama(dt, t);

    rafId = global.requestAnimationFrame(frameLoop);
  }

  // --------------------------------------------------------------------------
  // 9. STATE BUS SUBSCRIPTIONS & ENGINE INITIALIZATION
  // --------------------------------------------------------------------------
  let stateEventsBound = false;
  function bindStateEvents() {
    if (stateEventsBound) return;
    const ds = getDS();
    if (!ds || typeof ds.on !== 'function') return;
    stateEventsBound = true;

    ds.on('desk:changed', () => {
      ensurePlayerOnSwivelChairDesk();
      rebuildCoworkers();
      if (ds.state.currentMap === 'studio' && !ds.state.astral) {
        syncPlayerFromState(true);
      }
    });

    ds.on('map:changed', payload => {
      invalidateEntitiesCache();
      ensureV4LayoutsAndState();
      const nextMapId = (payload && (payload.to || payload.mapId)) || ds.state?.currentMap || 'studio';
      if (nextMapId === 'lighthouse') {
        lighthouseFogClearVisual = 0;
      }
      mapEnteredAtMs = performance.now();
      if (!transition.active) {
        lastTransitionStartMs = mapEnteredAtMs - 260;
        camera.lastMapId = '';
        syncPlayerFromState(true);
        portalCooldownUntil = performance.now() + 850;
      }
      notifyGalleryMuseumMapChanged(nextMapId);
      if ((payload?.toMap || ds.state?.currentMap) === 'neighbor') {
        stampNeighborPassportVisit(ds.state?.activeNeighborDeptId || 'dept_agent');
      }
      if (global.DioramaVFX && typeof global.DioramaVFX.onMapChanged === 'function') {
        try { global.DioramaVFX.onMapChanged(payload.toMap, payload); } catch (_) {}
      }
    });

    const handleHomeDeptSync = () => {
      patchV4WorldLayout();
      invalidateEntitiesCache();
      lastNeighborPillSig = '';
      syncNeighbor14DeptFloatingPill();
    };
    ds.on('myDept:changed', handleHomeDeptSync);
    ds.on('dept:changed', handleHomeDeptSync);
    ds.on('identity:updated', handleHomeDeptSync);
    ds.on('profile:updated', handleHomeDeptSync);
    ds.on('employee:updated', handleHomeDeptSync);

    ds.on('neighbor:deptChanged', payload => {
      invalidateEntitiesCache();
      if (!switchingNeighborGuard && ds.state?.currentMap === 'neighbor') {
        stampNeighborPassportVisit(payload?.deptId || ds.state?.activeNeighborDeptId || 'dept_agent');
      }
    });

    ds.on('avatar:speciesChanged', payload => {
      const now = Date.now();
      if (now - lastSpeciesRandomVfxAt < 350) return;
      lastSpeciesRandomVfxAt = now;
      const spId = payload?.species || payload?.id || ds.state?.avatarSpecies || 'otter';
      const meta = getAvatarSpeciesMeta(spId);
      spawnGachaConfettiBurst(player.x, player.y - 0.03);
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.14), `🎲 已切换萌宠形象【${meta.icon} ${meta.nameZh}】！`, '#fde047');
    });

    ds.on('wardrobe:openOverlay', () => {
      if (global.OasisDialogue && typeof global.OasisDialogue.openSelfAvatarWardrobe === 'function') {
        global.OasisDialogue.openSelfAvatarWardrobe({ id: 'self_avatar', kind: 'self_avatar', x: player.x, y: player.y });
      }
    });

    ds.on('astral:started', () => {
      const st = ds.state;
      if (st) {
        if (st.seatedAtDesk) st.seatedAtDesk = false;
        if (st.decoy && st.decoy.active) {
          const seat = getDecoyDeskSeat(ds, st);
          st.decoy.x = seat.x;
          st.decoy.y = seat.y;
        }
        if (st.currentMap === 'studio' && st.playerPos) {
          player.x = st.playerPos.x;
          player.y = st.playerPos.y;
          player.waypoints = [];
        }
      }
    });

    ds.on('astral:ended', () => {
      const st = ds.state;
      if (st.currentMap === 'studio') {
        player.x = st.playerPos.x;
        player.y = st.playerPos.y;
        player.waypoints = [];
      }
    });

    ds.on('desk:seated', payload => {
      const st = ds.state;
      const myDesk = getMyAssignedDesk(ds, st);
      const seat = getDeskVisualSeat(myDesk);
      if (st.currentMap === 'studio' && !st.astral) {
        player.x = seat.x;
        player.y = seat.y;
        player.waypoints = [];
        player.walkPhase = 0;
      }
      const nowMs = Date.now();
      if (nowMs - lastSitFloatStamp > 350) {
        lastSitFloatStamp = nowMs;
        spawnFloatText(seat.x, Math.max(0.08, seat.y - 0.148), `🪑 已坐回专属工位 ${payload?.deskCode || myDesk.code}`, '#34d399');
      }
    });

    ds.on('desk:stood', payload => {
      const st = ds.state;
      if (st.currentMap === 'studio') {
        if (Number.isFinite(payload?.x) && Number.isFinite(payload?.y)) {
          player.x = payload.x;
          player.y = payload.y;
        } else if (st.playerPos) {
          player.x = st.playerPos.x;
          player.y = st.playerPos.y;
        }
      }
    });

    ds.on('friend:added', payload => {
      invalidateEntitiesCache();
      const prof = payload && payload.profile;
      const fx = Number.isFinite(prof?.x) ? prof.x : player.x;
      const fy = Number.isFinite(prof?.y) ? prof.y : player.y;
      const alias = prof?.alias || '新朋友';
      spawnFloatText(fx, Math.max(0.08, fy - 0.165), `💛 已与【${alias}】结为好友！全屏常驻显示好友专属名牌`, '#fde047');
    });

    ds.on('friend:tokenCrafted', () => {
      if (ds.state.currentMap === 'workshop') {
        spawnFloatText(player.x, Math.max(0.08, player.y - 0.14), '🤝 兑得【同心信物】！快回大厅找同事加好友吧', '#fde047');
      }
    });

    ds.on('wardrobe:changed', payload => {
      const name = safeUnwrapLabel(payload?.outfit?.name ?? payload?.outfit ?? payload?.name, '新潮服');
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.13), `👗 已换上【${name}】！`, '#f9a8d4');
    });

    // v5.0 OOTD Polaroid Lookbook Snapshot Star Flash & Friend Teh-Tarik Heart Aroma!
    let lastSnapshotVfxAt = 0;
    const handleWardrobeSnapshot = payload => {
      const now = Date.now();
      if (now - lastSnapshotVfxAt < 320) return;
      lastSnapshotVfxAt = now;
      spawnPolaroidSparkleBurst(player.x, player.y - 0.04);
      if (ds.state.currentMap === 'wardrobe') {
        spawnPolaroidSparkleBurst(0.500, 0.245);
      }
      const bonusTxt = (payload?.bonusPoints || payload?.rewardPoints) ? ` +${payload.bonusPoints || payload.rewardPoints}✨` : '';
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.15), `📸 咔嚓！今日穿搭拍立得画报已生成${bonusTxt}！`, '#fde68a');
    };
    ds.on('wardrobe:snapshot', handleWardrobeSnapshot);
    ds.on('wardrobe:lookbookExported', handleWardrobeSnapshot);

    ds.on('wardrobe:presetSaved', payload => {
      const slotLabel = payload?.label || payload?.slotName || '常用穿搭槽';
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.13), `❤️ 已存入【${slotLabel}】！`, '#f9a8d4');
    });

    let lastTeaVfxAt = 0;
    const handleFriendTeaGifted = payload => {
      const now = Date.now();
      if (now - lastTeaVfxAt < 320) return;
      lastTeaVfxAt = now;
      const rawId = String(payload?.cwId || payload?.coworkerId || payload?.friendId || payload?.profile?.id || '');
      const normId = rawId && typeof ds.normalizeCoworkerId === 'function' ? ds.normalizeCoworkerId(rawId) : rawId;
      const targetCw = coworkers.find(c => c.id === normId || c.id === rawId || c.legacyId === rawId) || null;
      const tx = targetCw ? targetCw.x : player.x;
      const ty = targetCw ? targetCw.y : player.y;
      if (targetCw) {
        targetCw.teaJoyUntil = performance.now() + 3400;
      }
      spawnTeaGiftHeartBurst(tx, ty - 0.03);
      if (ds.state.currentMap === 'studio' && Math.hypot(tx - player.x, ty - player.y) > 0.04) {
        spawnTeaGiftHeartBurst(player.x, player.y - 0.03);
      }
      const alias = payload?.alias || payload?.friendName || payload?.profile?.alias || (targetCw && getCoworkerSocialSnapshot(targetCw, ds, ds.state).alias) || '好友';
      spawnFloatText(tx, Math.max(0.08, ty - 0.16), `🧋 请【${alias}】喝南洋热拉茶！暖心回礼已到账`, '#fbcfe8');
    };
    ds.on('friend:teaGifted', handleFriendTeaGifted);
    ds.on('friend:giftedTea', handleFriendTeaGifted);

    ds.on('desk:summaryCopied', payload => {
      const bonus = payload?.bonusPoints ? ` +${payload.bonusPoints}✨` : '';
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.14), `📝 今日下班小结已复制${bonus}！`, '#6ee7b7');
    });

    let lastCoopClaimVfxAt = 0;
    const handleCoopClaimed = () => {
      const now = Date.now();
      if (now - lastCoopClaimVfxAt < 650) return;
      lastCoopClaimVfxAt = now;
      spawnPolaroidSparkleBurst(player.x, player.y - 0.04);
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.15), '🌈 六大部门互助果篮凑满！全组下午茶礼已领！', '#fde047');
    };
    ds.on('deptCoop:claimed', handleCoopClaimed);
    ds.on('neighbor:coopClaimed', handleCoopClaimed);

    // v6.0 12-Badge Oasis Achievement Unlocked Golden Star-Halo Ring & Crisp Float Toast!
    const recentAchTimestamps = new Map();
    let lastAnyAchHaloAt = 0;
    ds.on('achievement:unlocked', payload => {
      const now = Date.now();
      const achObj = payload?.badge || payload?.achievement || payload || {};
      const achId = String(achObj.id || payload?.id || 'badge');
      if (now - (recentAchTimestamps.get(achId) || 0) < 800) return;
      recentAchTimestamps.set(achId, now);

      if (now - lastAnyAchHaloAt >= 320) {
        lastAnyAchHaloAt = now;
        spawnAchievementHaloBurst(player.x, player.y - 0.02);
        if (global.DioramaVFX && typeof global.DioramaVFX.spawnAchievementRingBurst === 'function') {
          try { global.DioramaVFX.spawnAchievementRingBurst(player.x, player.y - 0.02); } catch (_) {}
        }
      }
      const icon = achObj.icon ? `${achObj.icon} ` : '';
      const title = achObj.title || achObj.name || '绿洲成长徽章';
      const pts = Number(payload?.rewardPoints ?? achObj.rewardPoints ?? 20);
      const ptsSuffix = pts > 0 ? ` +${pts}✨` : '';
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.155), `🏅 点亮成长徽章【${icon}${title}】${ptsSuffix}`, '#fde047');
    });

    let lastApplaudVfxAt = 0;
    const handleRunwayApplaud = payload => {
      const now = Date.now();
      if (now - lastApplaudVfxAt < 600) return;
      lastApplaudVfxAt = now;
      spawnTeaGiftHeartBurst(player.x, player.y - 0.03);
      const pts = payload?.bonusPoints || payload?.rewardPoints || 5;
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.13), `👏 为同事穿搭鼓掌打Call +${pts}✨！`, '#f9a8d4');
    };
    ds.on('wardrobe:runwayApplauded', handleRunwayApplaud);
    ds.on('wardrobe:applaud', handleRunwayApplaud);

    let lastHarvestAllAt = 0;
    ds.on('workshop:harvestAll', payload => {
      const now = Date.now();
      if (now - lastHarvestAllAt < 600) return;
      lastHarvestAllAt = now;
      const pts = payload?.totalGain || payload?.points || '';
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.14), `🌾 一键巡院收齐小楼产出${pts ? ` +${pts}✨` : ''}！`, '#fde047');
    });

    let lastVoucherUsedAt = 0;
    ds.on('voucher:redeemed', () => {
      const now = Date.now();
      if (now - lastVoucherUsedAt < 600) return;
      lastVoucherUsedAt = now;
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.13), '🎫 福利卡券已标记核销！', '#6ee7b7');
    });

    ds.on('daily:blindboxOpened', payload => {
      const myDesk = ds.STUDIO_DESKS[ds.state.deskIndex] || ds.STUDIO_DESKS[0];
      const seat = getDeskVisualSeat(myDesk);
      const summary = safeUnwrapLabel(payload?.rewardSummary ?? payload?.summary, '开门红!');
      const days = Number(payload?.totalMorningCheckins ?? payload?.totalCheckins ?? 0);
      const dayTag = days > 0 ? `（累计第${days}天）` : '';
      spawnFloatText(seat.x, seat.y - 0.14, `🎁 早安灵感卡${dayTag} · ${summary}`, '#fde047');
    });

    ds.on('daily:bonusClaimed', () => {
      spawnFloatText(player.x, player.y - 0.12, '🎉 今日小目标全达成 +60✨ +1💎 +1🧪!', '#fde047');
    });

    ds.on('economy:tick', payload => {
      const st = ds.state;
      if (st.currentMap === 'workshop' && payload && Array.isArray(payload.builtPadIndices) && payload.builtPadIndices.length > 0) {
        const pickIdx = payload.builtPadIndices[Math.floor(Math.random() * payload.builtPadIndices.length)];
        const pad = (ds.WORKSHOP_PADS || V4_WORKSHOP_PADS)[pickIdx];
        if (pad) {
          spawnFloatText(pad.x, pad.y - 0.08, `+${payload.gain}✨`, '#fde047');
        }
      }
    });

    ds.on('vfx:burst', payload => {
      if (!payload) return;
      if (global.DioramaVFX && typeof global.DioramaVFX.spawnBurst === 'function') {
        try { global.DioramaVFX.spawnBurst(payload.x, payload.y, payload.color, payload.kind); } catch (_) {}
      }
    });

    ds.on('state:reset', () => {
      bootElapsedSec = 0;
      lastWorkshopGateStepAt = 0;
      grandTour.active = false;
      treeTeaParty.active = false;
      if (treeTeaParty.switchTimer) {
        clearTimeout(treeTeaParty.switchTimer);
        treeTeaParty.switchTimer = null;
      }
      pet.x = 0.542;
      pet.y = 0.492;
      pet.mode = 'welcome_wait';
      pet.waypoints = [];
      pet.barkTimer = 0;
      floatingTexts.length = 0;
      sceneMicroParticles.length = 0;
      ensureV4LayoutsAndState();
      ensurePlayerOnSwivelChairDesk();
      rebuildCoworkers();
      syncPlayerFromState(true);
    });

    // v7.0 Gold Master (`#GM-03`): Cross-Device Save Backup Export & Restore Sync!
    let lastSaveSyncAt = 0;
    const handleSaveRestored = () => {
      const now = Date.now();
      if (now - lastSaveSyncAt < 500) return;
      lastSaveSyncAt = now;
      grandTour.active = false;
      treeTeaParty.active = false;
      if (treeTeaParty.switchTimer) {
        clearTimeout(treeTeaParty.switchTimer);
        treeTeaParty.switchTimer = null;
      }
      transition.active = false;
      player.waypoints = [];
      pendingInteractEntity = null;
      ensureV4LayoutsAndState();
      ensurePlayerOnSwivelChairDesk();
      rebuildCoworkers();
      syncPlayerFromState(true);
      spawnAchievementHaloBurst(player.x, player.y - 0.02);
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.14), '📂 随身存档已成功恢复！欢迎回到绿洲工区', '#6ee7b7');
    };
    ds.on('state:imported', handleSaveRestored);
    ds.on('save:imported', handleSaveRestored);
    ds.on('state:restored', handleSaveRestored);

    let lastSaveExportAt = 0;
    const handleSaveExported = () => {
      const now = Date.now();
      if (now - lastSaveExportAt < 500) return;
      lastSaveExportAt = now;
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.13), '💾 随身存档备份已导出！', '#fde047');
    };
    ds.on('state:exported', handleSaveExported);
    ds.on('save:exported', handleSaveExported);
    ds.on('skillGarden:changed', () => {
      try { syncSkillGardenMapMeta(ds, ds.state); } catch (_) {}
      invalidateEntitiesCache();
      lastSkillGardenCtrlSig = '';
      try { syncSkillGardenOverlayUI(); } catch (_) {}
    });

    // v8.0 Lucky Outfit Gacha Confetti Ribbons + Weekly Report & Sunlight Nudge Feedback!
    let lastGachaVfxAt = 0;
    const handleWardrobeGacha = payload => {
      const now = Date.now();
      if (now - lastGachaVfxAt < 450) return;
      lastGachaVfxAt = now;
      spawnGachaConfettiBurst(player.x, player.y - 0.03);
      if (ds.state.currentMap === 'wardrobe') {
        spawnGachaConfettiBurst(0.500, 0.245);
      }
      if (global.DioramaVFX) {
        try {
          if (typeof global.DioramaVFX.spawnGachaRibbonBurst === 'function') global.DioramaVFX.spawnGachaRibbonBurst(player.x, player.y - 0.03);
          else if (typeof global.DioramaVFX.spawnGachaConfettiBurst === 'function') global.DioramaVFX.spawnGachaConfettiBurst(player.x, player.y - 0.03);
        } catch (_) {}
      }
      const outfitObj = payload?.outfit || payload?.item || payload || {};
      const outfitName = outfitObj.name || outfitObj.title || payload?.outfitName || '';
      if (payload?.allCollected || payload?.fullCollection) {
        const pts = payload?.bonusPoints || payload?.rewardPoints || 50;
        spawnFloatText(player.x, Math.max(0.08, player.y - 0.155), `🎰 108套全集满！扭蛋礼金 +${pts}✨！`, '#fde047');
      } else {
        spawnFloatText(player.x, Math.max(0.08, player.y - 0.155), `🎰 扭蛋开出新衣服【${outfitName || '限定潮服'}】！`, '#f9a8d4');
      }
    };
    ds.on('wardrobe:gachaUnlocked', handleWardrobeGacha);
    ds.on('wardrobe:gachaRolled', handleWardrobeGacha);

    let lastWeeklyReportAt = 0;
    const handleWeeklyReport = payload => {
      const now = Date.now();
      if (now - lastWeeklyReportAt < 500) return;
      lastWeeklyReportAt = now;
      spawnPolaroidSparkleBurst(player.x, player.y - 0.03);
      const pts = payload?.bonusPoints || payload?.rewardPoints || '';
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.145), `📅 周五周报已拼装复制${pts ? ` +${pts}✨` : ''}！`, '#6ee7b7');
    };
    ds.on('desk:weeklyReportCopied', handleWeeklyReport);
    ds.on('desk:weeklyReportClaimed', handleWeeklyReport);
    ds.on('desk:weeklyClaimed', handleWeeklyReport);
    ds.on('weekly:reportClaimed', handleWeeklyReport);

    let lastSunlightNudgeAt = 0;
    ds.on('sunlight:nudgeCopied', () => {
      const now = Date.now();
      if (now - lastSunlightNudgeAt < 500) return;
      lastSunlightNudgeAt = now;
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.135), '⏳ 温柔跟进提醒已复制！', '#fde68a');
    });

    // v9.0 Goose Honor Gardener Gift Celebration & Reset Tour Cleanup!
    let lastHonorGiftAt = 0;
    const handleHonorGift = payload => {
      const now = Date.now();
      if (now - lastHonorGiftAt < 650) return;
      lastHonorGiftAt = now;
      spawnAchievementHaloBurst(player.x, player.y - 0.03);
      const deptName = payload?.deptName || payload?.dept?.deptName || '本部门';
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.155), `🎖️ 荣获【${deptName}】看门鹅荣誉园友谢礼 +25✨！`, '#fde047');
    };
    ds.on('neighbor:honorGiftClaimed', handleHonorGift);
    ds.on('dept:honorClaimed', handleHonorGift);
    ds.on('neighbor:honorClaimed', handleHonorGift);

    // v10.0 Lucky Color Outfit Starburst, Bilingual Status Sign & Garden Blessing Plaques!
    let lastLuckyColorAt = 0;
    ds.on('wardrobe:luckyColorEquipped', payload => {
      const now = Date.now();
      if (now - lastLuckyColorAt < 450) return;
      lastLuckyColorAt = now;
      spawnGachaConfettiBurst(player.x, player.y - 0.03);
      if (ds.state.currentMap === 'wardrobe') {
        spawnGachaConfettiBurst(0.500, 0.245);
      }
      const colorName = payload?.colorName || payload?.luckyColor?.name || '今日幸运色';
      const outfitName = payload?.outfit?.name || payload?.name || '';
      spawnFloatText(
        player.x,
        Math.max(0.08, player.y - 0.15),
        `🎨 已换上${colorName}穿搭${outfitName ? `【${outfitName}】` : ''}！`,
        '#fde68a'
      );
    });

    let lastStatusSignAt = 0;
    const handleStatusSign = payload => {
      const now = Date.now();
      if (now - lastStatusSignAt < 500) return;
      lastStatusSignAt = now;
      const pts = payload?.bonusPoints || payload?.rewardPoints || '';
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.14), `🔕 礼貌状态签名已复制${pts ? ` +${pts}✨` : ''}！`, '#6ee7b7');
    };
    ds.on('desk:statusSignCopied', handleStatusSign);
    ds.on('desk:statusSignClaimed', handleStatusSign);
    ds.on('statusSign:claimed', handleStatusSign);

    let lastGardenBlessingAt = 0;
    const handleGardenBlessing = payload => {
      const now = Date.now();
      if (now - lastGardenBlessingAt < 500) return;
      lastGardenBlessingAt = now;
      spawnTeaGiftHeartBurst(player.x, player.y - 0.03);
      const pts = payload?.bonusPoints || payload?.rewardPoints || '';
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.145), `🎁 跨组加油木牌已挂上${pts ? ` +${pts}✨` : ''}！`, '#fde047');
    };
    ds.on('neighbor:blessingPosted', handleGardenBlessing);
    ds.on('neighbor:blessingClaimed', handleGardenBlessing);
    ds.on('garden:blessingPinned', handleGardenBlessing);
    ds.on('garden:blessingClaimed', handleGardenBlessing);

    // v11.0 Coco Daily Commission Ribbon Fanfare, Handoff Card & Echo Conch Shell!
    let lastCommissionAt = 0;
    ds.on('wardrobe:commissionCleared', payload => {
      const now = Date.now();
      if (now - lastCommissionAt < 500) return;
      lastCommissionAt = now;
      spawnGachaConfettiBurst(player.x, player.y - 0.03);
      if (ds.state.currentMap === 'wardrobe') {
        spawnGachaConfettiBurst(0.635, 0.535);
      }
      const pts = payload?.bonusPoints || payload?.rewardPoints || 30;
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.155), `🎀 完成可可今日穿搭委托 +${pts}✨！`, '#f9a8d4');
    });
    ds.on('wardrobe:commissionClaimed', payload => {
      const now = Date.now();
      if (now - lastCommissionAt < 500) return;
      lastCommissionAt = now;
      spawnGachaConfettiBurst(player.x, player.y - 0.03);
      const pts = payload?.bonusPoints || payload?.rewardPoints || 30;
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.155), `🎀 完成可可今日穿搭委托 +${pts}✨！`, '#f9a8d4');
    });

    let lastHandoffAt = 0;
    const handleHandoff = payload => {
      const now = Date.now();
      if (now - lastHandoffAt < 500) return;
      lastHandoffAt = now;
      const pts = payload?.bonusPoints || payload?.rewardPoints || '';
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.14), `🤝 休假清爽交接单已复制${pts ? ` +${pts}✨` : ''}！`, '#6ee7b7');
    };
    ds.on('desk:handoffClaimed', handleHandoff);
    ds.on('desk:handoffCardClaimed', handleHandoff);
    ds.on('desk:handoffCopied', handleHandoff);

    let lastEchoShellAt = 0;
    const handleEchoShell = payload => {
      const now = Date.now();
      if (now - lastEchoShellAt < 500) return;
      lastEchoShellAt = now;
      spawnPolaroidSparkleBurst(player.x, player.y - 0.03);
      const pts = payload?.bonusPoints || payload?.rewardPoints || '';
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.145), `🐚 海螺暖心回音卡已收好${pts ? ` +${pts}✨` : ''}！`, '#bae6fd');
    };
    ds.on('lighthouse:echoShellClaimed', handleEchoShell);
    ds.on('lighthouse:echoShellDrawn', handleEchoShell);
    ds.on('hrbp:echoShellClaimed', handleEchoShell);
    ds.on('hrbp:echoShellDrawn', handleEchoShell);

    // v12.0 Outfit Look-Code Share (`OASIS-LOOK-...`), SG First-Week Checklist & Luban Recommendation!
    let lastLookCodeAt = 0;
    const handleLookCodeApplied = payload => {
      const now = Date.now();
      if (now - lastLookCodeAt < 500) return;
      lastLookCodeAt = now;
      spawnGachaConfettiBurst(player.x, player.y - 0.03);
      if (ds.state.currentMap === 'wardrobe') {
        spawnGachaConfettiBurst(0.500, 0.245);
      }
      if (global.DioramaVFX && typeof global.DioramaVFX.spawnLookCodeAuroraBurst === 'function') {
        try { global.DioramaVFX.spawnLookCodeAuroraBurst(player.x, player.y - 0.03); } catch (_) {}
      }
      const pts = Number(payload?.bonusPoints ?? payload?.rewardPoints ?? payload?.rewardPts ?? 0);
      const ptsTxt = pts > 0 ? ` +${pts}✨` : '';
      const outfitLabel = safeUnwrapLabel(payload?.outfitName ?? payload?.outfit ?? payload?.label, '');
      const suffix = outfitLabel ? `【${outfitLabel}】` : '';
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.155), `🔗 潮搭口令同款已上身${suffix}${ptsTxt}！`, '#f9a8d4');
    };
    ds.on('wardrobe:lookCodeApplied', handleLookCodeApplied);
    ds.on('wardrobe:lookCodeImported', handleLookCodeApplied);
    ds.on('wardrobe:lookCodeClaimed', handleLookCodeApplied);
    ds.on('wardrobe:lookCodeBonusClaimed', handleLookCodeApplied);

    let lastLookCodeCopiedAt = 0;
    const handleLookCodeCopied = payload => {
      const now = Date.now();
      if (now - lastLookCodeCopiedAt < 500) return;
      lastLookCodeCopiedAt = now;
      spawnPolaroidSparkleBurst(player.x, player.y - 0.03);
      const pts = Number(payload?.bonusPoints ?? payload?.rewardPoints ?? payload?.rewardPts ?? 0);
      const ptsTxt = pts > 0 ? ` +${pts}✨` : '';
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.145), `🔗 潮搭分享口令已复制${ptsTxt}！`, '#fde68a');
    };
    ds.on('wardrobe:lookCodeCopied', handleLookCodeCopied);
    ds.on('wardrobe:lookCodeExported', handleLookCodeCopied);

    let lastSgCheckAt = 0;
    const handleSgCheckToggled = payload => {
      const now = Date.now();
      if (now - lastSgCheckAt < 500) return;
      lastSgCheckAt = now;
      const pts = Number(payload?.bonusPoints ?? payload?.rewardPoints ?? payload?.rewardPts ?? 0);
      const ptsTxt = pts > 0 ? ` +${pts}✨` : '';
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.14), `🧳 狮城安家核对项已更新${ptsTxt}！`, '#6ee7b7');
    };
    ds.on('sg:checkToggled', handleSgCheckToggled);
    ds.on('hrbp:sgCheckToggled', handleSgCheckToggled);
    ds.on('lighthouse:sgCheckToggled', handleSgCheckToggled);

    let lastLubanRecAt = 0;
    const handleLubanApplied = payload => {
      const now = Date.now();
      if (now - lastLubanRecAt < 500) return;
      lastLubanRecAt = now;
      spawnAchievementHaloBurst(player.x, player.y - 0.03);
      const bName = safeUnwrapLabel(payload?.buildingName ?? payload?.building ?? payload?.title ?? payload?.name, '');
      const namePart = bName ? `【${bName}】` : '';
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.15), `📐 已采纳鲁班管家推荐施工${namePart}！`, '#fde047');
    };
    ds.on('workshop:recommendationApplied', handleLubanApplied);
    ds.on('economy:lubanApplied', handleLubanApplied);
    ds.on('economy:recommendationApplied', handleLubanApplied);

    // v13.0 Wardrobe Heart Favorites & Desk Todo Sample Trio Feedback!
    let lastFavToggleAt = 0;
    const handleWardrobeFavorite = payload => {
      const now = Date.now();
      if (now - lastFavToggleAt < 450) return;
      lastFavToggleAt = now;
      const isFav = payload?.favorited !== false && payload?.isFavorite !== false && payload?.added !== false;
      const name = safeUnwrapLabel(payload?.outfitName ?? payload?.outfit ?? payload?.name, '');
      const labelPart = name ? `【${name}】` : '';
      if (isFav) {
        spawnTeaGiftHeartBurst(player.x, player.y - 0.03);
        spawnFloatText(player.x, Math.max(0.08, player.y - 0.14), `❤️ 已收藏常穿潮服${labelPart}！`, '#f9a8d4');
      } else {
        spawnFloatText(player.x, Math.max(0.08, player.y - 0.13), `🤍 已取消潮服收藏${labelPart}`, '#e2e8f0');
      }
    };
    ds.on('wardrobe:favoriteToggled', handleWardrobeFavorite);
    ds.on('wardrobe:favoriteAdded', handleWardrobeFavorite);

    let lastTodoTrioAt = 0;
    const handleTodoSampleTrio = () => {
      const now = Date.now();
      if (now - lastTodoTrioAt < 500) return;
      lastTodoTrioAt = now;
      spawnPolaroidSparkleBurst(player.x, player.y - 0.03);
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.14), '✨ 已填入今日待办三件套示例！', '#6ee7b7');
    };
    ds.on('biz:todoSampleFilled', handleTodoSampleTrio);
    ds.on('desk:todoSampleFilled', handleTodoSampleTrio);
    ds.on('desk:todoTemplateApplied', handleTodoSampleTrio);
    ds.on('biz:templateFilled', handleTodoSampleTrio);

    // v14.0 6-Dept Signature Outfit Fanfare, 15-Min Meeting Note Sparkle, Morning Check-In Milestone & Mute Guard!
    let lastDeptOutfitAt = 0;
    const handleDeptOutfitEquipped = payload => {
      const now = Date.now();
      if (now - lastDeptOutfitAt < 450) return;
      lastDeptOutfitAt = now;
      spawnGachaConfettiBurst(player.x, player.y - 0.03);
      if (ds.state.currentMap === 'wardrobe') {
        spawnGachaConfettiBurst(0.500, 0.245);
      }
      const deptLabel = safeUnwrapLabel(payload?.deptName ?? payload?.dept?.deptName ?? payload?.deptLabel, '本部门');
      const outfitLabel = safeUnwrapLabel(payload?.outfitName ?? payload?.outfit?.name ?? payload?.outfit ?? payload?.name, '');
      const outfitPart = outfitLabel ? `【${outfitLabel}】` : '';
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.155), `🚩 已换上${deptLabel}应援潮搭${outfitPart}！`, '#fde68a');
    };
    ds.on('wardrobe:deptOutfitEquipped', handleDeptOutfitEquipped);
    ds.on('wardrobe:deptSignatureEquipped', handleDeptOutfitEquipped);
    ds.on('wardrobe:deptEquipped', handleDeptOutfitEquipped);

    let lastMeetingNoteAt = 0;
    const handleMeetingNoteClaimed = payload => {
      const now = Date.now();
      if (now - lastMeetingNoteAt < 500) return;
      lastMeetingNoteAt = now;
      spawnPolaroidSparkleBurst(player.x, player.y - 0.03);
      const pts = Number(payload?.bonusPoints ?? payload?.rewardPoints ?? payload?.rewardPts ?? 0);
      const ptsTxt = pts > 0 ? ` +${pts}✨` : '';
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.145), `⏱️ 15分钟短会纪要卡已复制${ptsTxt}！`, '#6ee7b7');
    };
    ds.on('desk:meetingNoteClaimed', handleMeetingNoteClaimed);
    ds.on('desk:meetingNoteCopied', handleMeetingNoteClaimed);
    ds.on('biz:meetingNoteClaimed', handleMeetingNoteClaimed);
    ds.on('biz:meetingNoteCopied', handleMeetingNoteClaimed);
    ds.on('meetingNote:claimed', handleMeetingNoteClaimed);

    let lastCheckinMilestoneAt = 0;
    const handleCheckinMilestone = payload => {
      const now = Date.now();
      if (now - lastCheckinMilestoneAt < 500) return;
      lastCheckinMilestoneAt = now;
      spawnAchievementHaloBurst(player.x, player.y - 0.03);
      const days = Number(payload?.milestone ?? payload?.days ?? payload?.totalMorningCheckins ?? 0);
      const dayTxt = days > 0 ? `第${days}天` : '';
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.155), `☀️ 累计早安问候${dayTxt}里程碑好礼到账！`, '#fde047');
    };
    ds.on('daily:milestoneClaimed', handleCheckinMilestone);
    ds.on('checkin:milestoneUnlocked', handleCheckinMilestone);
    ds.on('morning:milestoneClaimed', handleCheckinMilestone);

    let lastMuteToggleAt = 0;
    const handleAudioMuteToggled = payload => {
      const now = Date.now();
      if (now - lastMuteToggleAt < 400) return;
      lastMuteToggleAt = now;
      const muted = typeof payload === 'boolean'
        ? payload
        : Boolean(payload?.muted ?? payload?.audioMuted ?? (typeof ds.isAudioMuted === 'function' ? ds.isAudioMuted() : ds.state?.audioMuted));
      spawnFloatText(
        player.x,
        Math.max(0.08, player.y - 0.135),
        muted ? '🔇 已开启工区安心静音模式' : '🔊 已恢复治愈环境轻音',
        muted ? '#e2e8f0' : '#fde68a'
      );
    };
    ds.on('audio:muteToggled', handleAudioMuteToggled);
    ds.on('audio:mutedChanged', handleAudioMuteToggled);

    // v15.0 6-Dept Garden Passport Reward Halo, Stamp Toast, Friend 12-Intent Chat Joy & Voice Guard!
    let lastPassportClaimedAt = 0;
    const handleGardenPassportClaimed = payload => {
      const now = Date.now();
      if (now - lastPassportClaimedAt < 600) return;
      lastPassportClaimedAt = now;
      spawnAchievementHaloBurst(player.x, player.y - 0.03);
      if (global.DioramaVFX && typeof global.DioramaVFX.spawnAchievementRingBurst === 'function') {
        try { global.DioramaVFX.spawnAchievementRingBurst(player.x, player.y - 0.03); } catch (_) {}
      }
      const pts = Number(payload?.rewardPoints ?? payload?.bonusPoints ?? payload?.rewardPts ?? 40);
      spawnFloatText(
        player.x,
        Math.max(0.08, player.y - 0.155),
        `🛂 集齐六部印章！串门外交官礼盒 +${pts}✨ +1💎 到账！`,
        '#fde047'
      );
    };
    ds.on('neighbor:passportClaimed', handleGardenPassportClaimed);
    ds.on('garden:passportClaimed', handleGardenPassportClaimed);
    ds.on('deptPassport:claimed', handleGardenPassportClaimed);
    ds.on('passport:claimed', handleGardenPassportClaimed);

    const handleGardenDeptVisited = payload => {
      if (payload?.alreadyVisited === true || payload?.newlyStamped === false) return;
      const now = Date.now();
      if (now - lastPassportStampToastAt < 550) return;
      lastPassportStampToastAt = now;
      const deptId = String(payload?.deptId || ds.state?.activeNeighborDeptId || '');
      const found = NEIGHBOR_DEPTS_META.find(d => d.id === deptId);
      const deptLabel = safeUnwrapLabel(payload?.deptName ?? found?.deptName, '本部门');
      const cnt = Number(payload?.visitedCount ?? payload?.stampedCount ?? payload?.count ?? 0);
      const cntTag = cnt > 0 ? ` (${cnt}/6)` : '';
      spawnPolaroidSparkleBurst(player.x, player.y - 0.03);
      spawnFloatText(player.x, Math.max(0.10, player.y - 0.145), `🛂 串门护照已盖章【${deptLabel}】${cntTag}！`, '#6ee7b7');
    };
    ds.on('neighbor:deptVisited', handleGardenDeptVisited);
    ds.on('neighbor:passportStamped', handleGardenDeptVisited);
    ds.on('garden:deptVisited', handleGardenDeptVisited);

    let lastFriendChatJoyAt = 0;
    const handleFriendChatJoy = payload => {
      const now = Date.now();
      if (now - lastFriendChatJoyAt < 450) return;
      lastFriendChatJoyAt = now;
      const rawId = String(payload?.cwId || payload?.friendId || '');
      if (rawId && ds.state?.currentMap === 'studio') {
        const normId = typeof ds.normalizeCoworkerId === 'function' ? ds.normalizeCoworkerId(rawId) : rawId;
        const targetCw = coworkers.find(c => c.id === normId || c.id === rawId || c.legacyId === rawId);
        if (targetCw) {
          targetCw.teaJoyUntil = performance.now() + 2600;
          spawnTeaGiftHeartBurst(targetCw.x, targetCw.y - 0.03);
        }
      }
    };
    ds.on('friend:chatSent', handleFriendChatJoy);
    ds.on('friend:messageReplied', handleFriendChatJoy);
    ds.on('friend:chatReplied', handleFriendChatJoy);

    let lastVoiceGuardAt = 0;
    const handleVoiceSanitized = () => {
      const now = Date.now();
      if (now - lastVoiceGuardAt < 500) return;
      lastVoiceGuardAt = now;
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.14), '🛡️ 真心话已完成护隐温柔改写！', '#6ee7b7');
    };
    ds.on('hrbp:voiceSanitized', handleVoiceSanitized);
    ds.on('sanctuary:voiceRewritten', handleVoiceSanitized);

    // v21.0 Knowledge Gallery Auction, Pizza Squad Boss Taming & DIY Custom AI Pet Forge Feedback!
    let lastGalleryVfxAt = 0;
    const handleGallerySold = payload => {
      const now = Date.now();
      if (now - lastGalleryVfxAt < 450) return;
      lastGalleryVfxAt = now;
      spawnAchievementHaloBurst(player.x, player.y - 0.03);
      const price = Number(payload?.auctionPrice ?? payload?.price ?? payload?.rewardPoints ?? 240);
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.15), `👑 入选知识画廊荣耀殿堂 · 竞拍成交 +${price}✨！`, '#fde047');
    };
    ds.on('gallery:exhibitSold', handleGallerySold);
    ds.on('gallery:auctionSold', handleGallerySold);
    ds.on('gallery:accepted', handleGallerySold);

    // v31.0 Sacred World Tree Coin-Toss Live Peer Ripple Broadcast Listeners (Wild Hallucination AI Boss Removed!)
    let lastRemoteCoinTossAt = 0;
    const handleRemoteTreeCoinToss = payload => {
      const now = Date.now();
      if (now - lastRemoteCoinTossAt < 180) return;
      lastRemoteCoinTossAt = now;
      if ((ds.state?.currentMap || 'studio') !== 'sanctuary') return;
      const detail = (payload && payload.detail) ? payload.detail : (payload || {});
      triggerWorldTreeCoinToss({
        fromX: detail.fromX ?? detail.x,
        fromY: detail.fromY ?? detail.y,
        nickname: detail.nickname || detail.peerName || detail.author || detail.name || '绿洲队友',
        isRemote: detail.isRemote !== false,
      });
    };
    ds.on('tree_coin_toss', handleRemoteTreeCoinToss);
    ds.on('sanctuary:coinToss', handleRemoteTreeCoinToss);
    ds.on('coop:treeCoinToss', handleRemoteTreeCoinToss);
    ds.on('coop:treeUpdated', payload => {
      if (payload && (payload.eventType === 'tree_coin_toss' || payload.type === 'tree_coin_toss' || payload.action === 'coin_toss')) {
        handleRemoteTreeCoinToss(payload);
      }
    });
    if (typeof global.addEventListener === 'function') {
      global.addEventListener('tree_coin_toss', handleRemoteTreeCoinToss);
      global.addEventListener('oasis:tree-coin-toss', handleRemoteTreeCoinToss);
    }

    let lastCustomPetAt = 0;
    const handleCustomPetForged = payload => {
      const now = Date.now();
      if (now - lastCustomPetAt < 450) return;
      lastCustomPetAt = now;
      customPetBitmapCache.clear();
      spawnGachaConfettiBurst(player.x, player.y - 0.03);
      const petObj = payload?.pet || payload?.customPet || payload || {};
      const emoji = petObj.emoji || '🐡';
      const pName = safeUnwrapLabel(petObj.name, '专属AI灵宠');
      spawnFloatText(player.x, Math.max(0.08, player.y - 0.15), `${emoji} 自制AI灵宠【${pName}】炼成复现！`, petObj.auraHex || '#38bdf8');
    };
    ds.on('pet:forged', handleCustomPetForged);
    ds.on('workshop:petForged', handleCustomPetForged);
    ds.on('customPet:forged', handleCustomPetForged);
    ds.on('customPet:updated', handleCustomPetForged);
    ds.on('office:zoneChanged', () => invalidateEntitiesCache());
    ds.on('coop:snapshot', () => invalidateEntitiesCache());

    const handleCountryWingEvent = payload => {
      const detail = (payload && payload.detail) ? payload.detail : (payload || {});
      if (detail && detail.fromEngine) return;
      const targetWing =
        detail.wingId ||
        detail.countryWing ||
        (typeof detail.wing === 'string' ? detail.wing : detail.wing?.id) ||
        detail.id ||
        (typeof payload === 'string' ? payload : '');
      if (targetWing) {
        const prevWing = detail.prevWingId || detail.prevWing || undefined;
        setCountryWing(targetWing, { fromEvent: true, prevWing });
      }
    };
    ds.on('studio:countryWingChanged', handleCountryWingEvent);
    ds.on('studio:wingChanged', handleCountryWingEvent);
    if (typeof global.addEventListener === 'function') {
      global.addEventListener('studio:countryWingChanged', handleCountryWingEvent);
      global.addEventListener('studio:wingChanged', handleCountryWingEvent);
      global.addEventListener('oasis:countryWingChanged', handleCountryWingEvent);
    }

    ds.on('pet:raidDash', payload => {
      if (global.OasisModules && global.OasisModules.PetGardenAI) {
        global.OasisModules.PetGardenAI.triggerRaidDash({
          ...payload,
          spawnConfettiBurst: spawnGachaConfettiBurst,
        });
      } else {
        const tx = Number.isFinite(Number(payload?.targetX)) ? Number(payload.targetX) : 0.50;
        const ty = Number.isFinite(Number(payload?.targetY)) ? Number(payload.targetY) : 0.48;
        spawnGachaConfettiBurst(tx, ty - 0.02);
      }
    });
  }

  function init(canvasOrSelector) {
    if (initialized && canvas) {
      syncViewportCanvas(false);
      return DioramaEngine;
    }

    if (typeof canvasOrSelector === 'string') {
      canvas = document.querySelector(canvasOrSelector);
    } else if (canvasOrSelector && canvasOrSelector.getContext) {
      canvas = canvasOrSelector;
    } else if (typeof document !== 'undefined') {
      canvas =
        document.getElementById('diorama-canvas') ||
        document.getElementById('campus-canvas') ||
        document.querySelector('canvas');
    }

    if (!canvas) return DioramaEngine;

    canvas.width = MAP_W;
    canvas.height = MAP_H;
    try {
      ctx = canvas.getContext('2d', { alpha: false, desynchronized: true }) || canvas.getContext('2d');
    } catch (_) {
      ctx = canvas.getContext('2d');
    }
    if (ctx) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
    }
    initialized = true;

    preloadAssets();
    ensureV4LayoutsAndState();
    ensurePlayerOnSwivelChairDesk();
    rebuildCoworkers();

    if (global.DioramaVFX && typeof global.DioramaVFX.init === 'function') {
      try { global.DioramaVFX.init(canvas, ctx); } catch (_) {}
    }

    syncViewportCanvas(true);
    syncPlayerFromState(true);
    bindInputEvents();
    bindStateEvents();

    if (getState()?.currentMap === 'neighbor') {
      stampNeighborPassportVisit(getState()?.activeNeighborDeptId || 'dept_agent');
    }
    const initMapId = getState()?.currentMap || 'studio';
    notifyGalleryMuseumMapChanged(initMapId);
    notifyHudUnlockForMap(initMapId);
    syncSanctuaryOverlayUI();
    syncCourtyardOverlayUI();
    syncSkillGardenOverlayUI();

    lastNow = global.performance ? global.performance.now() : Date.now();
    if (rafId) global.cancelAnimationFrame(rafId);
    rafId = global.requestAnimationFrame(frameLoop);

    return DioramaEngine;
  }

  // v31.0 Zero-Side-Effect 60fps Left-to-Right Stormy Lighthouse Bridge & Farm Road Smoothness Audit!
  function measureBridgeWalkSmoothness() {
    const dt = 1 / 60;
    const stepLen = player.speed * dt;
    const startPt = { x: 0.145, y: 0.668 };
    const doorGoal = { x: 0.805, y: 0.452 };

    // 1. Click-to-walk curved bridge spline audit (left shore -> right lighthouse terrace)
    const wps = computeMapWaypoints('lighthouse', startPt.x, startPt.y, doorGoal.x, doorGoal.y, false);
    const simActor = {
      x: startPt.x,
      y: startPt.y,
      facing: 1,
      waypoints: wps.map(p => ({ x: p.x, y: p.y })),
    };
    let clickFrames = 0;
    let clickStallFrames = 0;
    let clickMinRatio = Infinity;
    let clickMaxRatio = 0;
    let clickMaxTurnDeg = 0;
    let prevHeading = null;
    while (simActor.waypoints.length > 0 && clickFrames < 420) {
      const ox = simActor.x;
      const oy = simActor.y;
      advanceAlongWaypoints(simActor, stepLen, 'lighthouse', false);
      const movedDist = Math.hypot(simActor.x - ox, simActor.y - oy);
      clickFrames++;
      if (simActor.waypoints.length > 0) {
        const ratio = movedDist / stepLen;
        if (ratio < 0.55) clickStallFrames++;
        if (ratio < clickMinRatio) clickMinRatio = ratio;
        if (ratio > clickMaxRatio) clickMaxRatio = ratio;
        if (movedDist > 1e-5) {
          const hdg = Math.atan2(simActor.y - oy, simActor.x - ox);
          if (prevHeading !== null) {
            let diff = Math.abs(hdg - prevHeading);
            if (diff > Math.PI) diff = Math.PI * 2 - diff;
            const deg = (diff * 180) / Math.PI;
            if (deg > clickMaxTurnDeg) clickMaxTurnDeg = deg;
          }
          prevHeading = hdg;
        }
      }
    }
    const clickArrived = Math.hypot(simActor.x - doorGoal.x, simActor.y - doorGoal.y) <= 0.012;

    // 2. WASD diagonal & cardinal railing-hug tangent-slide audit (`W+D`, `D`, `W`)
    const wasdModes = [
      { key: 'WD_diag', dx: Math.SQRT1_2, dy: -Math.SQRT1_2 },
      { key: 'D_east_hug', dx: 1, dy: 0 },
      { key: 'W_north_hug', dx: 0, dy: -1 },
    ];
    let wasdStallFrames = 0;
    let wasdMinRatio = Infinity;
    const wasdDetails = {};
    for (const wm of wasdModes) {
      let wx = startPt.x;
      let wy = startPt.y;
      let frames = 0;
      let stalls = 0;
      let minR = Infinity;
      const isOnLighthouseTerrace = (x, y) =>
        Math.hypot((x - 0.825) / 0.115, (y - 0.442) / 0.098) <= 1.0 ||
        Math.hypot(x - doorGoal.x, y - doorGoal.y) <= 0.085;
      while (frames < 320 && !isOnLighthouseTerrace(wx, wy)) {
        const nxt = stepWasdWithTangentSlide('lighthouse', wx, wy, wm.dx, wm.dy, stepLen, false);
        const md = Math.hypot(nxt.x - wx, nxt.y - wy);
        const r = md / stepLen;
        if (r < 0.55) stalls++;
        if (r < minR) minR = r;
        wx = nxt.x;
        wy = nxt.y;
        frames++;
      }
      wasdStallFrames += stalls;
      if (minR < wasdMinRatio) wasdMinRatio = minR;
      wasdDetails[wm.key] = {
        frames,
        stalls,
        minSpeedRatio: Number((Number.isFinite(minR) ? minR : 1).toFixed(4)),
        reachedPlaza: isOnLighthouseTerrace(wx, wy),
      };
    }

    // 3. 11-Department Farm Stone Road & Boulevard Walk Audit (`workshop` & `neighbor`)
    const farmStoneRoutes = [
      { mapId: 'workshop', ax: 0.50, ay: 0.56, dx: -1, dy: 0 },
      { mapId: 'workshop', ax: 0.50, ay: 0.56, dx: 1,  dy: 0 },
      { mapId: 'neighbor', ax: 0.50, ay: 0.56, dx: -1, dy: 0 },
      { mapId: 'neighbor', ax: 0.50, ay: 0.56, dx: 1,  dy: 0 },
    ];
    let cloudStallFrames = 0;
    for (const rt of farmStoneRoutes) {
      let bx = rt.ax;
      let by = rt.ay;
      for (let f = 0; f < 45; f++) {
        const nxt = stepWasdWithTangentSlide(rt.mapId, bx, by, rt.dx, rt.dy, stepLen, false);
        if (Math.hypot(nxt.x - bx, nxt.y - by) / stepLen < 0.55) cloudStallFrames++;
        bx = nxt.x;
        by = nxt.y;
      }
    }

    const welcomeDiag = getXiaoduWelcomeDiagnostics();
    const totalStallFrames = clickStallFrames + wasdStallFrames + cloudStallFrames;
    const minSpeedRatio = Number(Math.min(
      Number.isFinite(clickMinRatio) ? clickMinRatio : 1,
      Number.isFinite(wasdMinRatio) ? wasdMinRatio : 1
    ).toFixed(4));
    const maxSpeedRatio = Number((Number.isFinite(clickMaxRatio) && clickMaxRatio > 0 ? clickMaxRatio : 1).toFixed(4));
    const zeroStutter = Boolean(
      clickArrived &&
      totalStallFrames === 0 &&
      minSpeedRatio >= 0.72 &&
      maxSpeedRatio <= 1.08 &&
      wasdDetails.WD_diag.reachedPlaza &&
      wasdDetails.D_east_hug.reachedPlaza &&
      wasdDetails.W_north_hug.reachedPlaza
    );

    return {
      ok: zeroStutter,
      zeroStutter,
      arrived: clickArrived,
      stallFrames: totalStallFrames,
      minSpeedRatio,
      maxSpeedRatio,
      maxTurnDeg: Number(clickMaxTurnDeg.toFixed(2)),
      waypointCount: wps.length,
      clickFrames,
      lighthouseClickArc: {
        arrived: clickArrived,
        frames: clickFrames,
        stallFrames: clickStallFrames,
        minSpeedRatio: Number((Number.isFinite(clickMinRatio) ? clickMinRatio : 1).toFixed(4)),
        maxSpeedRatio,
        maxTurnDeg: Number(clickMaxTurnDeg.toFixed(2)),
      },
      lighthouseWasdSlide: wasdDetails,
      farmStoneRoads: {
        routesTested: farmStoneRoutes.length,
        stallFrames: cloudStallFrames,
        allRoadsSmooth: cloudStallFrames === 0,
      },
      xiaoduWelcome: welcomeDiag,
    };
  }

  function getXiaoduWelcomeDiagnostics() {
    const ds = getDS();
    const st = getState();
    const myDesk = ds && ds.STUDIO_DESKS ? (ds.STUDIO_DESKS[st?.deskIndex] || ds.STUDIO_DESKS[0]) : null;
    const seat = myDesk ? getDeskVisualSeat(myDesk) : { x: 0.422, y: 0.422 };
    const welcomeSpot = computeXiaoduWelcomeSpot(st);
    const normDist = Number(Math.hypot(welcomeSpot.x - seat.x, welcomeSpot.y - seat.y).toFixed(4));
    return {
      deskCode: myDesk?.code || 'D-08',
      deskSeat: { x: Number(seat.x.toFixed(4)), y: Number(seat.y.toFixed(4)) },
      welcomeSpot,
      currentPet: { x: Number(pet.x.toFixed(4)), y: Number(pet.y.toFixed(4)), mode: pet.mode },
      normDistanceFromDesk: normDist,
      staggeredClearOfDeskRadius: normDist >= 0.115,
      badgeOverlapPx: lastScreenBadgeDiagnostics.overlapPx,
      badgeMinGapPx: lastScreenBadgeDiagnostics.minGapPx,
      zeroDeskPromptOverlap: Boolean(lastScreenBadgeDiagnostics.zeroDeskPromptOverlap && normDist >= 0.115),
    };
  }

  // --------------------------------------------------------------------------
  // 10. PUBLIC ENGINE EXPORT (`window.DioramaEngine` v22.0 极简清朗视觉减负版)
  // --------------------------------------------------------------------------
  const DioramaEngine = {
    VERSION: '31.0.0-v31-pizza-museum-lighthouse',
    version: '31.0.0-v31-pizza-museum-lighthouse',
    MAP_W,
    MAP_H,
    SCENE_MICRO_POOL_CAP,
    DEPT_FARMS_11,
    FARM_16_PLOTS,
    NEIGHBOR_DEPTS_META,
    AVATAR_SPECIES_META_LIST,
    GALLERY_EXHIBIT_FRAMES,
    GALLERY_SUB_WINGS,
    GALLERY_SUB_WING_LIST,
    GRAND_TOUR_STOPS,
    init,
    switchScene,
    setCountryWing,
    getCountryWing,
    getCountryWingMeta,
    COUNTRY_WINGS_4,
    COUNTRY_WING_LIST,
    COURTYARD_THEMES_4,
    getCourtyardThemeMeta,
    isCourtyardCtrlCollapsed,
    setCourtyardCtrlCollapsed,
    isSanctuaryCtrlCollapsed,
    setSanctuaryCtrlCollapsed,
    enterSkillGarden,
    getSkillGardenZone: () => getActiveSkillGardenZone(getDS(), getState()),
    syncSkillGardenOverlayUI,
    isSkillGardenCtrlCollapsed,
    setSkillGardenCtrlCollapsed,
    openCountryWingPicker: openCountryWingPickerSafe,
    setSanctuaryPrivacyMode,
    getSanctuaryPrivacyMode,
    setSanctuaryMode: setOasisSanctuaryMode,
    getSanctuaryMode: getOasisSanctuaryMode,
    setOasisTreeVisualState,
    getOasisTreeVisualState,
    openSanctuaryModePicker,
    closeSanctuaryModePicker,
    isSanctuaryModePickerOpen,
    panCameraByWheel,
    triggerWorldTreeCoinToss,
    getMapWorldWidth,
    getMapWorldHeight,
    isGallerySubMap,
    switchNeighborDept: switchNeighborDepartment,
    teleportToDeptFarm,
    stepWalkBetweenDeptFarms,
    openTeleportWaypointGuideMap,
    randomizeAvatarSpecies: triggerRandomizeSelfSpecies,
    stampNeighborPassportVisit,
    spawnFootstepEcology,
    measureBridgeWalkSmoothness,
    getXiaoduWelcomeDiagnostics,
    getRenderDpr: () => renderDpr,
    getUiScale: () => uiScale,
    setQualityMode,
    getQualityMode,
    getQualityDiagnostics,
    getPoolDiagnostics: () => ({
      activeCount: sceneMicroParticles.length,
      capacity: SCENE_MICRO_POOL_CAP,
      rippleCount: clickRipples.length,
      floatCount: floatingTexts.length,
      zeroUnboundedGrowth: sceneMicroParticles.length <= SCENE_MICRO_POOL_CAP && floatingTexts.length <= 8,
    }),
    getMicroParticleStats: () => ({
      activeCount: sceneMicroParticles.length,
      capacity: SCENE_MICRO_POOL_CAP,
      rippleCount: clickRipples.length,
      floatCount: floatingTexts.length,
      zeroUnboundedGrowth: sceneMicroParticles.length <= SCENE_MICRO_POOL_CAP && floatingTexts.length <= 8,
    }),
    isNeighborGardenNight: () => isNeighborGardenNightMode(getDS(), getState()),
    toggleShortcuts: () => {
      const ds = getDS();
      if (ds && typeof ds.emit === 'function') ds.emit('ui:toggleShortcuts', { source: 'scene_engine_api' });
    },
    summonFriendToast,
    toastWithFriend: summonFriendToast,
    celebrateTreeTeaParty,
    startTreeTeaParty: celebrateTreeTeaParty,
    triggerTreeTeaParty: celebrateTreeTeaParty,
    isTreeTeaPartyActive: () => Boolean(treeTeaParty.active),
    getViewportDiagnostics,
    getPerformanceDiagnostics: () => ({
      fps: liveFps,
      dpr: renderDpr,
      qualityMode,
      effectiveDprCap: Number(getEffectiveDprCap().toFixed(3)),
      particleScale: getQualityParticleScale(),
      emaFrameMs: Number(emaFrameMs.toFixed(2)),
      logicalWidth: viewW,
      logicalHeight: viewH,
      physicalWidth: canvas ? canvas.width : viewW,
      physicalHeight: canvas ? canvas.height : viewH,
      renderScaleX: Number(renderScaleX.toFixed(3)),
      renderScaleY: Number(renderScaleY.toFixed(3)),
    }),
    syncViewportCanvas,
    worldToScreen,
    screenToWorld,
    getBgRect: () => getCanvasCssMetrics().bgRect,
    isPositionBlocked,
    pausePetLeadWalking,
    walkTo,
    leadPlayerWithPet,
    startGrandWorldTour,
    startWorldTour: startGrandWorldTour,
    stopGrandWorldTour,
    stopWorldTour: stopGrandWorldTour,
    isTourActive,
    getTourStatus,
    goSitAtMyDesk,
    sitAtMyDesk: (opts) => goSitAtMyDesk(opts),
    sitAtOwnDesk: (opts) => goSitAtMyDesk(opts),
    standFromMyDesk: (opts) => performStandFromMyDesk(opts),
    setCameraZoom,
    getDefaultUserZoomForMap,
    getMinUserZoomForMap,
    getCamera: () => ({ ...camera }),
    getCameraBounds: () => {
      const curMapId = getState()?.currentMap || 'studio';
      const curMapW = getMapWorldWidth(curMapId);
      const curMapH = getMapWorldHeight(curMapId);
      return {
        minX: (camera.cx - camera.halfVisX) * curMapW,
        maxX: (camera.cx + camera.halfVisX) * curMapW,
        minY: (camera.cy - camera.halfVisY) * curMapH,
        maxY: (camera.cy + camera.halfVisY) * curMapH,
      };
    },
    spawnFloatText,
    spawnPolaroidSparkleBurst,
    spawnTeaGiftHeartBurst,
    spawnAchievementHaloBurst,
    spawnGachaConfettiBurst,
    spawnToastClinkBurst,
    getFloatingTexts: () => floatingTexts.map(f => ({ ...f })),
    interactNearest: () => {
      if (activeProximityEntity) return triggerEntityInteraction(activeProximityEntity);
      const nearPortal = findNearestProximityPortal(getState()?.currentMap || 'studio');
      if (nearPortal) return enterPortalCleanly(nearPortal);
      return false;
    },
    relocateMyDesk: () => {
      const ds = getDS();
      return ds ? ds.relocateRandomDesk() : null;
    },
    clampToMapWalkable: (mapId, x, y) => clampToMapWalkable(mapId, x, y, Boolean(getState()?.astral)),
    getCurrentScene: () => getState()?.currentMap || 'studio',
    getPlayer: () => ({ ...player }),
    getPet: () => ({ ...pet }),
    getGuidePet: () => ({ ...pet }),
    dispatchGardenPetExpedition: startGardenPetExpedition,
    getGardenPetStatus: () => (global.OasisModules?.PetGardenAI?.getStatus() || { followsPlayer: false }),
    getActiveProximityEntity: () => activeProximityEntity,
    getDesks: () => (getDS()?.STUDIO_DESKS || V4_STUDIO_DESKS),
    getMyAssignedDesk: () => getMyAssignedDesk(getDS(), getState()),
    getDecoyDeskSeat: () => getDecoyDeskSeat(getDS(), getState()),
    getCoworkers: () => coworkers.slice(),
    getCoworkersRef: () => coworkers,
    getWorkshopPads: () => (getDS()?.WORKSHOP_PADS || V4_WORKSHOP_PADS),
    getEntities: (mapId) => getEntitiesForMap(mapId || getState()?.currentMap || 'studio'),
    worldNormToScreenPx,
    getGoose: () => ({ ...goose }),
    getTreeVisualState: getOasisTreeVisualState,
    setTreeVisualState: setOasisTreeVisualState,
    getAvatarSpeciesCatalog: () => AVATAR_SPECIES_META_LIST.slice(),
    drawSpeciesPreview: (targetCtx, speciesId, cx, cy, sz, opts) =>
      drawCuteZodiacChibiAvatarOnCtx(targetCtx, cx, cy, sz, speciesId, opts || {}),
    isLegendaryFlyingOutfit: (oid) => LEGENDARY_FLYING_OUTFIT_SET.has(String(oid || '')),
  };

  global.DioramaEngine = DioramaEngine;
  global.DioramaScene = DioramaEngine;
  global.setOasisTreeVisualState = setOasisTreeVisualState;
  global.getOasisTreeVisualState = getOasisTreeVisualState;
  global.setOasisSanctuaryMode = setOasisSanctuaryMode;
  global.getOasisSanctuaryMode = getOasisSanctuaryMode;
  global.OasisSanctuaryModePicker = Object.freeze({
    open: openSanctuaryModePicker,
    close: closeSanctuaryModePicker,
    isOpen: isSanctuaryModePickerOpen,
  });
})(typeof window !== 'undefined' ? window : globalThis);
