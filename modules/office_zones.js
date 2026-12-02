/* ============================================================================
 * 《绿洲工区 · 咱组的世界树》 Four-Wing 144-Desk Office Zone System (v31.0)
 * File: modules/office_zones.js
 * Global Export: window.OasisModules.OfficeZones
 * Philosophy: "好玩不复杂" — Effortless 1-click warm parchment capsule & walkable corridor
 *             connecting 4 distinct 36-seat cross-dept studio wings:
 *             ☀️ 1工区·阳光主厅 ⇄ 🌊 2工区·星海露台 ⇄ 🌲 3工区·森屿树屋 ⇄ ☕ 4工区·南洋咖啡
 * ============================================================================ */
(function (global) {
  'use strict';

  const ZONE_STORAGE_KEY = 'OASIS_OFFICE_ZONE_V1';
  const ZONE_MANUAL_KEY = 'OASIS_OFFICE_ZONE_MANUAL_V1';
  const STYLE_ID = 'oasis-office-zones-style';
  const SWITCHER_ID = 'oasis-zone-switcher';
  const WHISPER_DURATION_MS = 2200;

  // Mandatory XSS HTML Sanitizer
  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const ZONE_ORDER = Object.freeze(['zone_1', 'zone_2', 'zone_3', 'zone_4']);

  const ZONES = Object.freeze({
    zone_1: Object.freeze({
      id: 'zone_1',
      icon: '☀️',
      shortZh: '1工区·阳光主厅',
      shortEn: 'Wing 1 · Sun Hall',
      badgeZh: '☀️ 1工区',
      badgeEn: '☀️ Wing 1',
      titleZh: '1工区 · 阳光主厅 (D-01~D-36)',
      titleEn: 'Wing 1 · Sunlit Main Hall (D-01~D-36)',
      whisperZh: '☀️ 已来到【1工区 · 阳光主厅 (D-01~D-36)】！',
      whisperEn: '☀️ Arrived at [Wing 1 · Sunlit Main Hall (D-01~D-36)]!',
      bg: 'maps/map_studio.webp?v=31.0',
      bgKey: 'studio',
      deskOffset: 0,
      accent: '#D97706',
    }),
    zone_2: Object.freeze({
      id: 'zone_2',
      icon: '🌊',
      shortZh: '2工区·星海露台',
      shortEn: 'Wing 2 · Starry Terrace',
      badgeZh: '🌊 2工区',
      badgeEn: '🌊 Wing 2',
      titleZh: '2工区 · 星海露台 (D-37~D-72)',
      titleEn: 'Wing 2 · Starry Terrace (D-37~D-72)',
      whisperZh: '🌊 已漫步来到【2工区 · 星海露台 (D-37~D-72)】！',
      whisperEn: '🌊 Strolled to [Wing 2 · Starry Terrace (D-37~D-72)]!',
      bg: 'maps/map_studio_wing2.webp?v=31.0',
      bgKey: 'studio_wing2',
      deskOffset: 36,
      accent: '#0284C7',
    }),
    zone_3: Object.freeze({
      id: 'zone_3',
      icon: '🌲',
      shortZh: '3工区·森屿树屋',
      shortEn: 'Wing 3 · Forest Treehouse',
      badgeZh: '🌲 3工区',
      badgeEn: '🌲 Wing 3',
      titleZh: '3工区 · 森屿树屋 (D-73~D-108)',
      titleEn: 'Wing 3 · Forest Treehouse (D-73~D-108)',
      whisperZh: '🌲 已漫步来到【3工区 · 森屿树屋 (D-73~D-108)】！',
      whisperEn: '🌲 Strolled to [Wing 3 · Forest Treehouse (D-73~D-108)]!',
      bg: 'maps/map_studio_wing3.webp?v=31.0',
      bgKey: 'studio_wing3',
      deskOffset: 72,
      accent: '#15803D',
    }),
    zone_4: Object.freeze({
      id: 'zone_4',
      icon: '☕',
      shortZh: '4工区·南洋咖啡',
      shortEn: 'Wing 4 · Nanyang Kopi',
      badgeZh: '☕ 4工区',
      badgeEn: '☕ Wing 4',
      titleZh: '4工区 · 南洋咖啡 (D-109~D-144)',
      titleEn: 'Wing 4 · Nanyang Kopi Hall (D-109~D-144)',
      whisperZh: '☕ 已漫步来到【4工区 · 南洋咖啡 (D-109~D-144)】！',
      whisperEn: '☕ Strolled to [Wing 4 · Nanyang Kopi Hall (D-109~D-144)]!',
      bg: 'maps/map_studio_wing4.webp?v=31.0',
      bgKey: 'studio_wing4',
      deskOffset: 108,
      accent: '#B45309',
    }),
  });

  function normalizeZoneId(raw) {
    if (raw === 'zone_2' || raw === 2 || raw === '2' || raw === 'wing_2' || raw === 'wing2' || raw === 'studio_wing2') {
      return 'zone_2';
    }
    if (raw === 'zone_3' || raw === 3 || raw === '3' || raw === 'wing_3' || raw === 'wing3' || raw === 'studio_wing3') {
      return 'zone_3';
    }
    if (raw === 'zone_4' || raw === 4 || raw === '4' || raw === 'wing_4' || raw === 'wing4' || raw === 'studio_wing4') {
      return 'zone_4';
    }
    return 'zone_1';
  }

  function safeSessionGet(key) {
    try {
      if (global.sessionStorage && typeof global.sessionStorage.getItem === 'function') {
        return global.sessionStorage.getItem(key);
      }
    } catch (_) {}
    return null;
  }

  function safeSessionSet(key, val) {
    try {
      if (global.sessionStorage && typeof global.sessionStorage.setItem === 'function') {
        global.sessionStorage.setItem(key, String(val));
      }
    } catch (_) {}
  }

  function parseDeskCodeNumber(codeStr) {
    if (typeof codeStr !== 'string') return null;
    const m = codeStr.trim().match(/^D-(\d{1,3})$/i);
    if (!m) return null;
    const num = parseInt(m[1], 10);
    if (!Number.isFinite(num) || num < 1 || num > 144) return null;
    const zoneIdx = Math.min(3, Math.floor((num - 1) / 36));
    return {
      num,
      zoneId: ZONE_ORDER[zoneIdx] || 'zone_1',
      localIdx: (num - 1) % 36,
      code: `D-${String(num).padStart(2, '0')}`,
    };
  }

  // --------------------------------------------------------------------------
  // 1. Internal State (Per-Tab Session Persistence)
  // --------------------------------------------------------------------------
  const initialStoredZone = safeSessionGet(ZONE_STORAGE_KEY);
  let currentZone = ZONES[initialStoredZone] ? initialStoredZone : 'zone_1';
  let userManuallySwitched = safeSessionGet(ZONE_MANUAL_KEY) === '1';
  let serverSeatAppliedOnce = false;

  let serverAssignedZone = null;
  let serverAssignedDeskCode = '';
  let serverAssignedDeskIdx = null;

  let hasExplicitZoneCounts = false;
  let zoneCounts = { zone_1: 1, zone_2: 0, zone_3: 0, zone_4: 0 };

  let initialized = false;
  let dsBound = false;
  let bodyObserver = null;
  let uiSyncTimer = null;
  let zoneWhisperTimer = null;
  const zoneButtons = {};

  // Persist initial zone in sessionStorage immediately so tab state is inspectable
  safeSessionSet(ZONE_STORAGE_KEY, currentZone);

  function getDS() {
    return global.DioramaState || null;
  }

  function getState() {
    const ds = getDS();
    return ds && ds.state && typeof ds.state === 'object' ? ds.state : null;
  }

  function getEngine() {
    return global.DioramaEngine || null;
  }

  function resolveBaseDeskIndex() {
    if (Number.isInteger(serverAssignedDeskIdx) && serverAssignedDeskIdx >= 0 && serverAssignedDeskIdx < 36) {
      return serverAssignedDeskIdx;
    }
    const st = getState();
    if (st && Number.isInteger(st.deskIndex) && st.deskIndex >= 0 && st.deskIndex < 36) {
      return st.deskIndex;
    }
    if (st && typeof st.deskCode === 'string') {
      const parsed = parseDeskCodeNumber(st.deskCode);
      if (parsed) return parsed.localIdx;
    }
    return 7; // Default D-08 (index 7)
  }

  function formatDeskCodeForZone(deskIndex0Based, zoneIdOpt) {
    let baseIdx = 7;
    if (typeof deskIndex0Based === 'number' && Number.isFinite(deskIndex0Based)) {
      baseIdx = ((Math.floor(deskIndex0Based) % 36) + 36) % 36;
    } else if (typeof deskIndex0Based === 'string' && deskIndex0Based.trim()) {
      const parsed = parseDeskCodeNumber(deskIndex0Based);
      if (parsed) {
        baseIdx = parsed.localIdx;
      } else {
        const asNum = Number(deskIndex0Based);
        baseIdx = Number.isFinite(asNum) ? ((Math.floor(asNum) % 36) + 36) % 36 : resolveBaseDeskIndex();
      }
    } else {
      baseIdx = resolveBaseDeskIndex();
    }

    const zId = normalizeZoneId(zoneIdOpt || currentZone);
    const offset = ZONES[zId].deskOffset;
    const deskNum = baseIdx + 1 + offset;
    return `D-${String(deskNum).padStart(2, '0')}`;
  }

  function getDeskDisplayCode(deskIndex0Based, zoneIdOpt) {
    return formatDeskCodeForZone(deskIndex0Based, zoneIdOpt);
  }

  function getAssignedDeskCode() {
    if (serverAssignedDeskCode) return serverAssignedDeskCode;
    return formatDeskCodeForZone(resolveBaseDeskIndex(), serverAssignedZone || currentZone);
  }

  function syncHudDeskDisplay(targetZoneOpt) {
    const zId = normalizeZoneId(targetZoneOpt || currentZone);
    const baseIdx = resolveBaseDeskIndex();
    const displayCode = formatDeskCodeForZone(baseIdx, zId);

    const st = getState();
    if (st) {
      st.officeZone = zId;
      st.deskCode = displayCode;
      if (st.decoy && !st.astral) {
        st.decoy.deskCode = displayCode;
      }
    }

    if (typeof document !== 'undefined') {
      const hudDesk = document.getElementById('hud-desk');
      if (hudDesk && hudDesk.textContent !== displayCode) {
        hudDesk.textContent = displayCode;
      }
      const idBtn = document.getElementById('hud-identity');
      if (idBtn) {
        const curTitle = idBtn.getAttribute('title') || '';
        if (curTitle && /D-\d{2}/.test(curTitle)) {
          idBtn.setAttribute('title', curTitle.replace(/D-\d{2}/g, displayCode));
        }
      }
    }
    return displayCode;
  }

  // --------------------------------------------------------------------------
  // 2. Floating 4-Wing Switcher Pill Permanently Hidden (MVP Declutter Mandate)
  //    Retains all OfficeZones underlying state/data APIs with ZERO floating pill DOM!
  // --------------------------------------------------------------------------
  function buildCssText() {
    return [
      `#${SWITCHER_ID},`,
      '#oasis-office-zone-bar {',
      '  display: none !important;',
      '  visibility: hidden !important;',
      '  pointer-events: none !important;',
      '}',
    ].join('\n');
  }

  function ensureStylesInjected() {
    if (typeof document === 'undefined' || !document.getElementById) return;
    let style = document.getElementById(STYLE_ID);
    if (!style) {
      style = document.createElement('style');
      style.id = STYLE_ID;
      (document.head || document.documentElement || document.body).appendChild(style);
    }
    const css = buildCssText();
    if (style.textContent !== css) style.textContent = css;
  }

  function computeEffectiveZoneCounts() {
    if (hasExplicitZoneCounts) {
      return {
        zone_1: Math.max(0, Math.floor(Number(zoneCounts.zone_1) || 0)),
        zone_2: Math.max(0, Math.floor(Number(zoneCounts.zone_2) || 0)),
        zone_3: Math.max(0, Math.floor(Number(zoneCounts.zone_3) || 0)),
        zone_4: Math.max(0, Math.floor(Number(zoneCounts.zone_4) || 0)),
      };
    }

    // Fallback live tally from LiveCoop BroadcastChannel / memory peers + local player
    const tally = { zone_1: 0, zone_2: 0, zone_3: 0, zone_4: 0 };
    tally[normalizeZoneId(currentZone)] = 1;
    const coop = global.OasisModules && global.OasisModules.LiveCoop;
    if (coop && typeof coop.getAllLivePeers === 'function') {
      try {
        const peers = coop.getAllLivePeers();
        if (Array.isArray(peers)) {
          for (let i = 0; i < peers.length; i++) {
            const pz = normalizeZoneId(peers[i] && peers[i].officeZone);
            tally[pz] = (tally[pz] || 0) + 1;
          }
        }
      } catch (_) {}
    }
    return tally;
  }

  function shouldShowZoneSwitcher() {
    // Bottom-left 4-wing switcher bar permanently hidden per UX declutter directive
    return false;
  }

  function removeFloatingSwitcherIfPresent() {
    if (typeof document === 'undefined' || !document.getElementById) return;
    const ids = [SWITCHER_ID, 'oasis-office-zone-bar'];
    for (let i = 0; i < ids.length; i++) {
      const el = document.getElementById(ids[i]);
      if (el && el.parentNode) {
        try { el.parentNode.removeChild(el); } catch (_) {}
      }
    }
  }

  function ensureSwitcherDom() {
    if (typeof document === 'undefined' || !document.body) return null;
    ensureStylesInjected();
    removeFloatingSwitcherIfPresent();
    return null;
  }

  function renderSwitcherPill() {
    if (typeof document === 'undefined' || !document.body) return;
    ensureStylesInjected();
    removeFloatingSwitcherIfPresent();
  }

  function showZoneWhisper(message) {
    const clean = String(message || '').trim();
    if (!clean) return;

    const ui = global.DioramaUI;
    if (ui && typeof ui.showWhisper === 'function') {
      try { ui.showWhisper(clean); } catch (_) {}
    } else if (typeof document !== 'undefined') {
      const box = document.getElementById('live-whisper');
      if (box) {
        box.textContent = clean;
        box.classList.add('show');
      }
    }

    if (typeof document !== 'undefined') {
      if (zoneWhisperTimer) clearTimeout(zoneWhisperTimer);
      zoneWhisperTimer = setTimeout(() => {
        zoneWhisperTimer = null;
        const box = document.getElementById('live-whisper');
        if (box && box.textContent === clean) {
          box.classList.remove('show');
        }
      }, WHISPER_DURATION_MS);
      if (zoneWhisperTimer && typeof zoneWhisperTimer.unref === 'function') {
        zoneWhisperTimer.unref();
      }
    }
  }

  // --------------------------------------------------------------------------
  // 3. Zone Switching, Server Seat Assignment & Corridor Portal
  // --------------------------------------------------------------------------
  function switchZone(targetZoneId, opts = {}) {
    const nextZone = normalizeZoneId(targetZoneId);
    const prevZone = currentZone;
    const isFromServer = Boolean(opts && opts.fromServer);
    const isSilent = Boolean(opts && opts.silent);

    if (!isFromServer) {
      userManuallySwitched = true;
      safeSessionSet(ZONE_MANUAL_KEY, '1');
    }

    if (nextZone === prevZone && !opts.force) {
      syncHudDeskDisplay(currentZone);
      renderSwitcherPill();
      return getCurrentZoneMeta();
    }

    const nextMeta = ZONES[nextZone];

    // Smooth visual transition via DioramaVFX if available
    if (!isSilent && opts.withIris !== false) {
      const vfx = global.DioramaVFX;
      if (vfx && typeof vfx.startIrisTransition === 'function') {
        try {
          vfx.startIrisTransition({ zoneId: nextZone, title: nextMeta.titleZh });
        } catch (_) {}
      } else if (vfx && typeof vfx.triggerTransition === 'function') {
        try {
          vfx.triggerTransition('studio', 'studio', nextMeta.titleZh, { durationMs: 420 });
        } catch (_) {}
      }
    }

    currentZone = nextZone;
    safeSessionSet(ZONE_STORAGE_KEY, currentZone);

    // Adjust optimistic local count when user moves between zones before next server snapshot
    if (hasExplicitZoneCounts && prevZone !== nextZone) {
      zoneCounts[prevZone] = Math.max(0, (Number(zoneCounts[prevZone]) || 1) - 1);
      zoneCounts[nextZone] = Math.max(1, (Number(zoneCounts[nextZone]) || 0) + 1);
    }

    const deskCode = syncHudDeskDisplay(currentZone);
    renderSwitcherPill();

    const ds = getDS();
    if (ds && typeof ds.emit === 'function') {
      try {
        ds.emit('office:zoneChanged', {
          zoneId: currentZone,
          prevZoneId: prevZone,
          deskCode,
          deskIndex: resolveBaseDeskIndex(),
          meta: getCurrentZoneMeta(),
          viaClick: Boolean(opts.viaClick),
          viaCorridor: Boolean(opts.viaCorridor),
          source: isFromServer ? 'server' : (opts.viaCorridor ? 'corridor' : 'pill'),
        });
      } catch (_) {}
    }

    if (!isFromServer) {
      const coop = global.OasisModules && global.OasisModules.LiveCoop;
      if (coop && typeof coop.syncNow === 'function') {
        try { coop.syncNow('zone_switch'); } catch (_) {}
      }
    } else if (prevZone !== currentZone) {
      const coop = global.OasisModules && global.OasisModules.LiveCoop;
      if (coop && typeof coop.syncNow === 'function') {
        try { coop.syncNow('server_zone_assign'); } catch (_) {}
      }
    }

    if (!isSilent) {
      const isEn = ds && typeof ds.getLang === 'function' && ds.getLang() === 'en';
      showZoneWhisper(isEn ? nextMeta.whisperEn : nextMeta.whisperZh);
    }

    return getCurrentZoneMeta();
  }

  function toggleZone(opts = {}) {
    const idx = ZONE_ORDER.indexOf(currentZone);
    const nextZone = ZONE_ORDER[(idx + 1) % ZONE_ORDER.length] || 'zone_1';
    return switchZone(nextZone, opts);
  }

  function applyServerSeatAssignment(youObj) {
    if (!youObj || typeof youObj !== 'object') return null;

    const rawDeskCode = String(youObj.assignedDeskCode || youObj.assigned_desk_code || youObj.deskCode || '').trim();
    const parsedDesk = parseDeskCodeNumber(rawDeskCode);

    if (parsedDesk) {
      serverAssignedDeskCode = parsedDesk.code;
      serverAssignedDeskIdx = parsedDesk.localIdx;
    }

    const rawAssignedZone = youObj.assignedZone || youObj.assigned_zone || (parsedDesk ? parsedDesk.zoneId : '');
    if (rawAssignedZone) {
      serverAssignedZone = normalizeZoneId(rawAssignedZone);
    }

    const st = getState();
    const ds = getDS();
    if (st && parsedDesk) {
      const prevIdx = st.deskIndex;
      st.assignedDeskCode = parsedDesk.code;
      st.deskIndex = parsedDesk.localIdx;
      // If player is still seated on initial spawn in studio, gently align playerPos to assigned seat
      if (
        !serverSeatAppliedOnce &&
        prevIdx !== parsedDesk.localIdx &&
        st.currentMap === 'studio' &&
        st.seatedAtDesk &&
        !st.astral &&
        ds &&
        Array.isArray(ds.STUDIO_DESKS) &&
        ds.STUDIO_DESKS[parsedDesk.localIdx]
      ) {
        const targetDesk = ds.STUDIO_DESKS[parsedDesk.localIdx];
        st.playerPos.x = targetDesk.x;
        st.playerPos.y = targetDesk.y;
      }
    }

    // Auto-adopt server's assigned zone on first heartbeat unless user already chose manually
    if (!serverSeatAppliedOnce) {
      serverSeatAppliedOnce = true;
      if (!userManuallySwitched && serverAssignedZone && serverAssignedZone !== currentZone) {
        switchZone(serverAssignedZone, { fromServer: true, silent: true, withIris: false });
        return getCurrentZoneMeta();
      }
    }

    syncHudDeskDisplay(currentZone);
    renderSwitcherPill();
    return getCurrentZoneMeta();
  }

  function updateZoneCounts(zoneCountsObj) {
    if (!zoneCountsObj || typeof zoneCountsObj !== 'object') return getZoneCounts();
    const rawZ1 = zoneCountsObj.zone_1 ?? zoneCountsObj.zone1;
    const rawZ2 = zoneCountsObj.zone_2 ?? zoneCountsObj.zone2;
    const rawZ3 = zoneCountsObj.zone_3 ?? zoneCountsObj.zone3;
    const rawZ4 = zoneCountsObj.zone_4 ?? zoneCountsObj.zone4;
    if (rawZ1 === undefined && rawZ2 === undefined && rawZ3 === undefined && rawZ4 === undefined) {
      return getZoneCounts();
    }

    hasExplicitZoneCounts = true;
    zoneCounts = {
      zone_1: Math.max(0, Math.floor(Number(rawZ1) || 0)),
      zone_2: Math.max(0, Math.floor(Number(rawZ2) || 0)),
      zone_3: Math.max(0, Math.floor(Number(rawZ3) || 0)),
      zone_4: Math.max(0, Math.floor(Number(rawZ4) || 0)),
    };
    renderSwitcherPill();
    return getZoneCounts();
  }

  function getZoneCounts() {
    return computeEffectiveZoneCounts();
  }

  function getCurrentZone() {
    return currentZone;
  }

  function getZoneMeta(zoneId) {
    const zId = normalizeZoneId(zoneId || currentZone);
    return { ...ZONES[zId] };
  }

  function getCurrentZoneMeta() {
    return getZoneMeta(currentZone);
  }

  function getAllZones() {
    return ZONE_ORDER.map(id => ({ ...ZONES[id] }));
  }

  function getStudioBgKey(zoneIdOpt) {
    const zId = normalizeZoneId(zoneIdOpt || currentZone);
    return ZONES[zId].bgKey;
  }

  function getCorridorPortalForStudio(zoneIdOpt) {
    const zId = normalizeZoneId(zoneIdOpt || currentZone);
    const curIdx = ZONE_ORDER.indexOf(zId);
    const nextZoneId = ZONE_ORDER[(curIdx + 1) % ZONE_ORDER.length] || 'zone_1';
    const nextMeta = ZONES[nextZoneId];
    const archX = zId === 'zone_1' ? 0.302 : 0.352;
    return {
      id: 'zone_corridor_arch',
      kind: 'zone_corridor',
      mapId: 'studio',
      targetZone: nextZoneId,
      x: archX,
      y: 0.205,
      r: 0.058,
      standX: archX,
      standY: 0.228,
      interactionRadius: 0.076,
      priority: 4,
      name: `${nextMeta.icon} 去${nextMeta.shortZh}`,
      labelZh: `${nextMeta.icon} 去${nextMeta.shortZh}`,
      labelEn: `${nextMeta.icon} To ${nextMeta.shortEn}`,
      promptLabel: `${nextMeta.icon} 穿过连廊去【${nextMeta.titleZh}】· 点我前往`,
      onInteract: () => switchZone(nextZoneId, { viaCorridor: true }),
      action: () => switchZone(nextZoneId, { viaCorridor: true }),
    };
  }

  // --------------------------------------------------------------------------
  // 4. Lifecycle & Reactive Visibility Hooks
  // --------------------------------------------------------------------------
  function tryBindEvents() {
    if (dsBound) return true;
    const ds = getDS();
    if (!ds || typeof ds.on !== 'function') return false;
    dsBound = true;

    const refreshEvents = [
      'scene:switched',
      'map:changed',
      'coop:snapshot',
      'desk:changed',
      'state:reset',
      'save:restored',
      'lang:changed',
    ];
    for (let i = 0; i < refreshEvents.length; i++) {
      ds.on(refreshEvents[i], () => {
        syncHudDeskDisplay(currentZone);
        renderSwitcherPill();
      });
    }
    return true;
  }

  function init() {
    if (initialized) {
      syncHudDeskDisplay(currentZone);
      renderSwitcherPill();
      return OfficeZones;
    }
    initialized = true;

    tryBindEvents();
    syncHudDeskDisplay(currentZone);
    renderSwitcherPill();

    if (typeof document !== 'undefined' && document.body) {
      if (typeof MutationObserver === 'function' && !bodyObserver) {
        try {
          bodyObserver = new MutationObserver(() => renderSwitcherPill());
          bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['class', 'data-scene'] });
        } catch (_) {}
      }

      if (!uiSyncTimer) {
        uiSyncTimer = setInterval(() => {
          tryBindEvents();
          renderSwitcherPill();
        }, 450);
        if (uiSyncTimer && typeof uiSyncTimer.unref === 'function') {
          uiSyncTimer.unref();
        }
      }
    }

    return OfficeZones;
  }

  const OfficeZones = {
    VERSION: '31.0.0-four-wings',
    ZONES,
    ZONE_ORDER,
    esc,
    init,
    getCurrentZone,
    getCurrentZoneMeta,
    getZoneMeta,
    getAllZones,
    switchZone,
    toggleZone,
    applyServerSeatAssignment,
    updateZoneCounts,
    getZoneCounts,
    getAssignedDeskCode,
    getDeskDisplayCode,
    formatDeskCodeForZone,
    getStudioBgKey,
    getCorridorPortalForStudio,
    syncUi: renderSwitcherPill,
  };

  global.OasisModules = global.OasisModules || {};
  global.OasisModules.OfficeZones = OfficeZones;
  if (typeof global.OasisModules.register === 'function') {
    try { global.OasisModules.register('OfficeZones', OfficeZones); } catch (_) {}
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => init(), { once: true });
    } else {
      init();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
