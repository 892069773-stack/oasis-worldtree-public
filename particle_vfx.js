/* ============================================================================
 * 《绿洲世界树（五大方位箱庭版 · v20.0 皇家星光与高对比典藏版）》 高性能对象池粒子与柔和动态光影引擎
 * File: particle_vfx.js
 * Global Export: window.DioramaVFX (VERSION: 20.0.0-cardinal-5map-vfx)
 * Owner: @particle-vfx
 * ============================================================================ */
(function (global) {
  'use strict';

  const DEFAULT_W = 1376;
  const DEFAULT_H = 768;
  const POOL_CAPACITY = 540;
  const TWO_PI = Math.PI * 2;

  // Calibrated normalized anchors verified pixel-by-pixel against v20.0 5-Map Cardinal Ghibli 2.5D Maps!
  const ANCHORS = {
    studio: {
      kopitiamSteam: [
        { x: 0.762, y: 0.198 }, // Espresso machine
        { x: 0.818, y: 0.205 }, // Pour-over & kettle
        { x: 0.840, y: 0.312 }, // Pastry & tea counter
      ],
      kopitiamLamps: [
        { x: 0.769, y: 0.105 },
        { x: 0.785, y: 0.142 },
        { x: 0.802, y: 0.176 },
      ],
      holoConsole: { x: 0.500, y: 0.530 },
      eastPipeSteam: { x: 0.976, y: 0.452 },
      southLanterns: [
        { x: 0.438, y: 0.918 },
        { x: 0.562, y: 0.918 },
      ],
      godRays: [
        { x0: 0.240, y0: 0.05, w0: 0.075, x1: 0.335, y1: 0.48, w1: 0.155, col: [254, 243, 199], alpha: 0.08 },
        { x0: 0.498, y0: 0.05, w0: 0.075, x1: 0.498, y1: 0.48, w1: 0.155, col: [167, 243, 208], alpha: 0.09 },
        { x0: 0.720, y0: 0.06, w0: 0.090, x1: 0.610, y1: 0.50, w1: 0.185, col: [254, 240, 138], alpha: 0.11 },
        { x0: 0.045, y0: 0.44, w0: 0.055, x1: 0.215, y1: 0.66, w1: 0.135, col: [186, 230, 253], alpha: 0.10 },
      ],
      // 5 Clean Gates: 北·世界树、东北·知识画廊、东·部门基地、南·皇家珍藏商店、西·匿名灯塔
      portals: [
        { id: 'sanctuary',  dir: 'N',  x: 0.498, y: 0.178, rx: 36, ry: 22, c1: '#34d399', c2: '#6ee7b7', kind: 'emerald' },
        { id: 'gallery',    dir: 'NE', x: 0.662, y: 0.178, rx: 34, ry: 20, c1: '#38bdf8', c2: '#fde047', kind: 'holo' },
        { id: 'workshop',   dir: 'E',  x: 0.935, y: 0.525, rx: 30, ry: 22, c1: '#f59e0b', c2: '#fde047', kind: 'amber' },
        { id: 'palace',     dir: 'S',  x: 0.500, y: 0.905, rx: 40, ry: 20, c1: '#fbbf24', c2: '#e11d48', kind: 'royal' },
        { id: 'lighthouse', dir: 'W',  x: 0.060, y: 0.530, rx: 30, ry: 22, c1: '#38bdf8', c2: '#e0f2fe', kind: 'seafoam' },
      ],
    },

    gallery: {
      curatorPodium: { x: 0.500, y: 0.305 },
      domeAstrolabe: { x: 0.500, y: 0.125 },
      southReturnArch: { x: 0.500, y: 0.865, rx: 40, ry: 20 },
      frames: [
        { x: 0.118, y: 0.585 },
        { x: 0.200, y: 0.435 },
        { x: 0.285, y: 0.340 },
        { x: 0.715, y: 0.340 },
        { x: 0.800, y: 0.435 },
        { x: 0.882, y: 0.585 },
      ],
    },

    sanctuary: {
      altarWaterCenter: { x: 0.500, y: 0.480, innerRx: 0.165, innerRy: 0.125, pondRx: 0.295, pondRy: 0.225 },
      treeRoot: { x: 0.500, y: 0.520 },
      treeCrown: { x: 0.500, y: 0.260, rx: 0.155, ry: 0.145 },
      fluoritePillars: [
        { x: 0.338, y: 0.185 },
        { x: 0.665, y: 0.185 },
        { x: 0.198, y: 0.555 },
        { x: 0.812, y: 0.555 },
        { x: 0.208, y: 0.780 },
        { x: 0.792, y: 0.780 },
      ],
      southPortal: { x: 0.500, y: 0.905 },
      skylightRays: [
        { x0: 0.22, y0: 0.0, w0: 0.09, x1: 0.42, y1: 0.54, w1: 0.18 },
        { x0: 0.34, y0: 0.0, w0: 0.08, x1: 0.50, y1: 0.52, w1: 0.16 },
        { x0: 0.68, y0: 0.0, w0: 0.07, x1: 0.56, y1: 0.52, w1: 0.15 },
      ],
    },

    workshop: {
      forgeCoals: { x: 0.352, y: 0.145 },
      anvilTop: { x: 0.412, y: 0.235 },
      chimneyTop: { x: 0.350, y: 0.035 },
      waterwheelTop: { x: 0.955, y: 0.535 },
      waterfallLower: { x: 0.865, y: 0.755 },
      westGate: { x: 0.132, y: 0.375 },
      wanderingMerchant: { x: 0.275, y: 0.365 },
      neCrossDeptGate: { x: 0.855, y: 0.285, rx: 34, ry: 20 },
      sunRays: [
        { x0: 0.76, y0: 0.00, w0: 0.14, x1: 0.48, y1: 0.68, w1: 0.28, col: [254, 243, 199], alpha: 0.10 },
        { x0: 0.56, y0: 0.00, w0: 0.11, x1: 0.32, y1: 0.62, w1: 0.22, col: [253, 230, 138], alpha: 0.08 },
      ],
    },

    palace: {
      conciergeDesk: { x: 0.500, y: 0.355 },
      royalCarpetCenter: { x: 0.500, y: 0.580 },
      southReturnArch: { x: 0.500, y: 0.865, rx: 42, ry: 20 },
      chandeliers: [
        { x: 0.295, y: 0.095 },
        { x: 0.705, y: 0.095 },
        { x: 0.500, y: 0.145 },
      ],
      sunRays: [
        { x0: 0.06, y0: 0.12, w0: 0.06, x1: 0.28, y1: 0.62, w1: 0.12, col: [254, 240, 138], alpha: 0.045 },
        { x0: 0.94, y0: 0.12, w0: 0.06, x1: 0.72, y1: 0.62, w1: 0.12, col: [254, 240, 138], alpha: 0.045 },
      ],
    },

    lighthouse: {
      // Strictly calibrated to v4.0 Ghibli lighthouse glass lantern flame (0.3124, 0.1238)!
      lanternOrigin: { x: 0.3124, y: 0.1238 },
      towerWindow: { x: 0.332, y: 0.312 },
      towerDoor: { x: 0.340, y: 0.465 },
      astralPrism: { x: 0.425, y: 0.485 },
      bridgeLamps: [
        { x: 0.529, y: 0.548 },
        { x: 0.580, y: 0.514 },
        { x: 0.652, y: 0.635 },
        { x: 0.704, y: 0.594 },
      ],
      waveCrashZones: [
        { x: 0.115, y: 0.720, spread: 0.055 },
        { x: 0.295, y: 0.855, spread: 0.075 },
        { x: 0.435, y: 0.815, spread: 0.065 },
        { x: 0.735, y: 0.485, spread: 0.055 },
        { x: 0.815, y: 0.565, spread: 0.055 },
        { x: 0.905, y: 0.685, spread: 0.060 },
      ],
      eastPortal: { x: 0.845, y: 0.865 },
    },

    neighbor: {
      bougainvilleaTrellises: [
        { x: 0.535, y: 0.165 },
        { x: 0.765, y: 0.335 },
        { x: 0.655, y: 0.185 },
      ],
      fruitPlanters: [
        { x: 0.482, y: 0.325 },
        { x: 0.328, y: 0.485 },
        { x: 0.662, y: 0.495 },
        { x: 0.508, y: 0.665 },
      ],
      distiller: { x: 0.635, y: 0.235 },
      swBridgePortal: { x: 0.205, y: 0.765 },
      skySunbeams: [
        { x0: 0.02, y0: 0.00, w0: 0.11, x1: 0.34, y1: 0.52, w1: 0.22, col: [255, 251, 235], alpha: 0.10 },
        { x0: 0.20, y0: 0.00, w0: 0.09, x1: 0.50, y1: 0.46, w1: 0.19, col: [224, 242, 254], alpha: 0.08 },
      ],
    },
  };

  // 6 Distinct Department Garden Atmosphere & Particle Palettes (#118 + #126 6 Hand-Painted Islands!)
  const NEIGHBOR_DEPT_THEMES = {
    dept_search: {
      washRgb: '251, 191, 36',
      washAlpha: 0.06,
      rayCol: [254, 240, 138],
      rayCol2: [253, 186, 116],
      petals: ['#f59e0b', '#fbbf24', '#fdba74', '#fde047', '#fed7aa'],
      stars: ['#fef08a', '#ffffff', '#fbbf24', '#fed7aa'],
      dewShape: 'orb',
      petalShape: 'star',
      haloRgb: [253, 224, 71],
      haloRadius: 78,
      focalHalos: [{ x: 0.668, y: 0.245 }],
    },
    dept_agent: {
      washRgb: '56, 189, 248',
      washAlpha: 0.06,
      rayCol: [186, 230, 253],
      rayCol2: [245, 208, 254],
      petals: ['#e879f9', '#38bdf8', '#f472b6', '#67e8f9', '#c084fc'],
      stars: ['#67e8f9', '#ffffff', '#f5d0fe', '#bae6fd'],
      dewShape: 'bubble',
      petalShape: 'petal',
      haloRgb: [245, 208, 254],
      haloRadius: 46,
      focalHalos: [{ x: 0.542, y: 0.165 }, { x: 0.752, y: 0.315 }],
    },
    dept_growth: {
      washRgb: '251, 113, 133',
      washAlpha: 0.06,
      rayCol: [254, 205, 211],
      rayCol2: [254, 215, 170],
      petals: ['#fb7185', '#fda4af', '#f472b6', '#fbcfe8', '#fde047'],
      stars: ['#ffe4e6', '#fde047', '#ffffff', '#fbcfe8'],
      dewShape: 'bubble',
      petalShape: 'petal',
      haloRgb: [253, 224, 71],
      haloRadius: 44,
      focalHalos: [
        { x: 0.048, y: 0.745 },
        { x: 0.446, y: 0.172 },
        { x: 0.776, y: 0.482 },
        { x: 0.822, y: 0.838 },
      ],
    },
    dept_multimodal: {
      washRgb: '168, 85, 247',
      washAlpha: 0.05,
      rayCol: [196, 181, 253],
      rayCol2: [103, 232, 249],
      petals: ['#c084fc', '#67e8f9', '#a855f7', '#38bdf8', '#f0abfc'],
      stars: ['#e9d5ff', '#67e8f9', '#ffffff', '#fde047'],
      dewShape: 'bubble',
      petalShape: 'orb',
      haloRgb: [165, 243, 252],
      haloRadius: 52,
      focalHalos: [
        { x: 0.678, y: 0.148 },
        { x: 0.472, y: 0.188 },
        { x: 0.392, y: 0.742 },
        { x: 0.782, y: 0.562 },
      ],
    },
    dept_sg_local: {
      washRgb: '52, 211, 153',
      washAlpha: 0.06,
      rayCol: [167, 243, 208],
      rayCol2: [254, 249, 195],
      petals: ['#ec4899', '#f472b6', '#db2777', '#34d399', '#fef08a'],
      stars: ['#d1fae5', '#fef9c3', '#ffffff', '#6ee7b7'],
      dewShape: 'pixel',
      petalShape: 'petal',
      haloRgb: [251, 146, 60],
      haloRadius: 42,
      focalHalos: [
        { x: 0.565, y: 0.205 },
        { x: 0.638, y: 0.260 },
        { x: 0.668, y: 0.292 },
        { x: 0.748, y: 0.305 },
      ],
      waterfalls: [
        { x: 0.232, y: 0.655 },
        { x: 0.445, y: 0.855 },
        { x: 0.652, y: 0.815 },
        { x: 0.752, y: 0.715 },
      ],
    },
    dept_infra: {
      washRgb: '20, 184, 166',
      washAlpha: 0.06,
      rayCol: [224, 242, 254],
      rayCol2: [254, 249, 195],
      petals: ['#ecfdf5', '#99f6e4', '#bae6fd', '#fde68a', '#6ee7b7'],
      stars: ['#fef08a', '#ccfbf1', '#ffffff', '#7dd3fc'],
      dewShape: 'fog',
      petalShape: 'dandelion',
      haloRgb: [253, 224, 71],
      haloRadius: 44,
      focalHalos: [{ x: 0.525, y: 0.545 }, { x: 0.608, y: 0.472 }],
      planterSpots: [
        { x: 0.525, y: 0.545 },
        { x: 0.608, y: 0.472 },
        { x: 0.605, y: 0.625 },
        { x: 0.688, y: 0.545 },
      ],
    },
  };

  const MAP_THEME_COLORS = {
    studio:     { primary: '#fbbf24', secondary: '#34d399', dark: '#0c1220' },
    sanctuary:  { primary: '#34d399', secondary: '#fde047', dark: '#071615' },
    workshop:   { primary: '#f59e0b', secondary: '#fde047', dark: '#171008' },
    palace:     { primary: '#fbbf24', secondary: '#fb7185', dark: '#140910' },
    lighthouse: { primary: '#fbbf24', secondary: '#38bdf8', dark: '#081024' },
    neighbor:   { primary: '#fb7185', secondary: '#38bdf8', dark: '#091724' },
  };

  // =========================================================================
  // 1. ZERO-GC OBJECT POOL (520 Pre-Allocated Particle Structs)
  // =========================================================================
  const pool = new Array(POOL_CAPACITY);
  for (let i = 0; i < POOL_CAPACITY; i++) {
    pool[i] = {
      active: false,
      mapId: 'studio',
      shape: 'glow', // 'glow' | 'pixel' | 'spark' | 'steam' | 'ice' | 'petal' | 'star' | 'rain' | 'fog' | 'orb' | 'dandelion' | 'meteor' | 'lantern'
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      ax: 0,
      ay: 0,
      size: 3,
      endSize: 3,
      alpha: 1,
      maxAlpha: 0.85,
      life: 0,
      maxLife: 1,
      color: '#ffffff',
      color2: '#ffffff',
      blend: 'lighter', // 'lighter' | 'source-over'
      rot: 0,
      vRot: 0,
      phase: 0,
      freq: 2,
      swayAmp: 0,
      floorY: 0,
      bounce: 0,
      orbitCx: 0,
      orbitCy: 0,
      orbitRx: 0,
      orbitRy: 0,
      orbitAng: 0,
      orbitSpd: 0,
      coneSensitive: false,
    };
  }

  let cursor = 0;
  let activeCount = 0;

  // Auxiliary lightweight pools for ground ripples, pond splashes, medal/gacha/aurora rings
  const waterRipples = [];
  const achievementRings = [];
  const gachaCapsules = [];
  const auroraRings = [];
  const fireworkTimers = [];

  let canvasRef = null;
  let ctxRef = null;
  let worldW = DEFAULT_W;
  let worldH = DEFAULT_H;
  let currentScene = 'studio';
  let currentTreeSig = '';
  let currentNeighborDeptSig = '';
  let clockSec = 0;
  let lastUpdateStamp = 0;
  let emitAcc = 0;
  let waveSurgeAcc = 0;
  let arcAcc = 0;
  let meteorAcc = 0;
  let tourTrailHoldSec = 0;
  let tourFootstepAcc = 0;
  let teaPartyBlossomSec = 0;
  let teaPartyShowerAcc = 0;
  let stateBound = false;
  const snapshotFlash = { alpha: 0, x: 0.50, y: 0.48 };
  const walkTracker = { mapId: '', px: -1, py: -1, acc: 0, lastPlayerMs: 0, lastPetMs: 0 };

  function getPlayerDeskAnchor(st, ds) {
    if (ds && Array.isArray(ds.STUDIO_DESKS) && ds.STUDIO_DESKS.length > 0) {
      const idx = Number.isFinite(st && st.deskIndex) ? st.deskIndex : 7;
      const dsk = ds.STUDIO_DESKS[idx] || ds.STUDIO_DESKS.find(d => d && d.code === 'D-08') || ds.STUDIO_DESKS[7];
      if (dsk && Number.isFinite(dsk.x) && Number.isFinite(dsk.y)) return dsk;
    }
    return { x: 0.392, y: 0.422, code: 'D-08' };
  }

  function syncWorldDims(wArg, hArg) {
    if (!Number.isFinite(wArg) || !Number.isFinite(hArg) || wArg < 200 || hArg < 200) return;
    if (Math.abs(wArg - worldW) <= 2 && Math.abs(hArg - worldH) <= 2) return;
    const sx = wArg / (worldW || DEFAULT_W);
    const sy = hArg / (worldH || DEFAULT_H);
    worldW = wArg;
    worldH = hArg;
    for (let i = 0; i < POOL_CAPACITY; i++) {
      const p = pool[i];
      if (!p.active) continue;
      p.x *= sx;
      p.y *= sy;
      if (p.orbitRx > 0) {
        p.orbitCx *= sx;
        p.orbitCy *= sy;
      }
      if (p.floorY > 0) p.floorY *= sy;
    }
    for (let r = 0; r < waterRipples.length; r++) {
      waterRipples[r].x *= sx;
      waterRipples[r].y *= sy;
    }
  }

  function getActiveWorldW() {
    return worldW || DEFAULT_W;
  }

  function getActiveWorldH() {
    return worldH || DEFAULT_H;
  }

  function getStudioPortalAnchors(ds) {
    const base = ANCHORS.studio.portals;
    const livePortals = ds && ds.MAPS && ds.MAPS.studio && Array.isArray(ds.MAPS.studio.portals)
      ? ds.MAPS.studio.portals
      : null;
    if (!livePortals || livePortals.length === 0) return base;
    return base.map(bp => {
      const found = livePortals.find(lp =>
        lp &&
        Number.isFinite(lp.x) &&
        Number.isFinite(lp.y) &&
        ((bp.dir && lp.dir === bp.dir) ||
          (lp.to === bp.id && Math.hypot(lp.x - bp.x, lp.y - bp.y) < 0.12))
      );
      if (found) {
        return { ...bp, x: found.x, y: found.y };
      }
      return bp;
    });
  }

  function getActiveNeighborTheme(st) {
    const deptId = (st && (st.activeNeighborDeptId || st.neighborDeptId)) || 'dept_agent';
    return NEIGHBOR_DEPT_THEMES[deptId] || NEIGHBOR_DEPT_THEMES.dept_agent;
  }

  function isNeighborNightShieldActive() {
    return false;
  }

  function getNeighborSignature(st, ds) {
    const deptId = String((st && (st.activeNeighborDeptId || st.neighborDeptId)) || 'dept_agent');
    return `${deptId}:${isNeighborNightShieldActive(st, ds) ? 'night' : 'day'}`;
  }

  // Current Lighthouse Volumetric Cone state (shared with particle cone-illumination!)
  const beamState = {
    ox: DEFAULT_W * 0.3124,
    oy: DEFAULT_H * 0.1238,
    angle: 0.18,
    halfSpread: 0.165,
    reach: 1120,
    isLiveBp: false,
  };

  // Sea-of-Stars Iris-Wipe & Chapter Title Transition State
  const trans = {
    active: false,
    bannerHoldSec: 0,
    startMs: 0,
    durationMs: 720,
    midpointFired: false,
    completeFired: false,
    fromMap: 'studio',
    toMap: 'sanctuary',
    title: '',
    subtitle: '',
    focusX: 0.50,
    focusY: 0.50,
    primaryCol: '#34d399',
    secondaryCol: '#fde047',
    darkCol: '#060c18',
    onMidpoint: null,
    onComplete: null,
    safetyTimer: null,
  };

  // =========================================================================
  // 2. HELPERS & POOL ALLOCATOR
  // =========================================================================
  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function pick(arr) {
    return arr[(Math.random() * arr.length) | 0];
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function getDS() {
    return global.DioramaState || null;
  }

  function getState() {
    const ds = getDS();
    return ds ? ds.state : null;
  }

  function getTreeSignature(st, ds) {
    if (!st) return 'thriving|0';
    const shield = ds && typeof ds.getSgShieldStatus === 'function' ? ds.getSgShieldStatus() : null;
    const nightFlag = st.treeMode === 'night' || Boolean(shield && shield.isProtectedHour && st.treeMode === 'thriving' && st._forceSgNightVfx);
    const f = st.factors || {};
    const over = st.treeMode === 'overtime' || st.treeMode === 'composite' || (f.restHealth != null && f.restHealth < 58);
    const fog = st.treeMode === 'foggy' || st.treeMode === 'composite' || (f.sunlightClose != null && f.sunlightClose < 60);
    const pet = st.treeMode === 'petrified' || (f.voiceActive != null && f.voiceActive < 40);
    return `${st.treeMode}|${nightFlag ? 1 : 0}|${over ? 1 : 0}|${fog ? 1 : 0}|${pet ? 1 : 0}`;
  }

  function allocParticle() {
    for (let n = 0; n < POOL_CAPACITY; n++) {
      const idx = (cursor + n) % POOL_CAPACITY;
      const p = pool[idx];
      if (!p.active) {
        cursor = (idx + 1) % POOL_CAPACITY;
        p.active = true;
        activeCount++;
        return p;
      }
    }
    // Pool full: recycle oldest slot smoothly
    const fallback = pool[cursor];
    cursor = (cursor + 1) % POOL_CAPACITY;
    fallback.active = true;
    return fallback;
  }

  function spawnParticle(cfg) {
    const p = allocParticle();
    p.mapId = cfg.mapId || currentScene;
    p.shape = cfg.shape || 'glow';
    p.x = cfg.x ?? 0;
    p.y = cfg.y ?? 0;
    p.vx = cfg.vx ?? 0;
    p.vy = cfg.vy ?? 0;
    p.ax = cfg.ax ?? 0;
    p.ay = cfg.ay ?? 0;
    p.size = cfg.size ?? 3;
    p.endSize = cfg.endSize ?? p.size;
    p.maxAlpha = cfg.maxAlpha ?? 0.85;
    p.alpha = 0;
    p.maxLife = Math.max(0.15, cfg.maxLife ?? 3.0);
    p.life = cfg.initialLife != null ? cfg.initialLife : 0;
    p.color = cfg.color || '#fef08a';
    p.color2 = cfg.color2 || p.color;
    p.blend = (!cfg.blend || cfg.blend !== 'source-over') ? 'lighter' : 'source-over';
    p.rot = cfg.rot ?? rand(0, TWO_PI);
    p.vRot = cfg.vRot ?? 0;
    p.phase = cfg.phase ?? rand(0, TWO_PI);
    p.freq = cfg.freq ?? rand(1.4, 3.4);
    p.swayAmp = cfg.swayAmp ?? 0;
    p.floorY = cfg.floorY ?? 0;
    p.bounce = cfg.bounce ?? 0;
    p.orbitCx = cfg.orbitCx ?? 0;
    p.orbitCy = cfg.orbitCy ?? 0;
    p.orbitRx = cfg.orbitRx ?? 0;
    p.orbitRy = cfg.orbitRy ?? 0;
    p.orbitAng = cfg.orbitAng ?? 0;
    p.orbitSpd = cfg.orbitSpd ?? 0;
    p.coneSensitive = Boolean(cfg.coneSensitive);
    return p;
  }

  function clearSceneParticles(keepMapId) {
    activeCount = 0;
    for (let i = 0; i < POOL_CAPACITY; i++) {
      const p = pool[i];
      if (!p.active) continue;
      if (keepMapId && p.mapId === keepMapId) {
        activeCount++;
      } else {
        p.active = false;
      }
    }
    if (!keepMapId) {
      waterRipples.length = 0;
    }
  }

  function addWaterRipple(x, y, maxRx, maxRy, color, speed, width) {
    if (waterRipples.length >= 42) waterRipples.shift();
    waterRipples.push({
      x,
      y,
      r: 0.08,
      maxRx: maxRx || 78,
      maxRy: maxRy || 48,
      color: color || '52, 211, 153',
      speed: speed || 0.42,
      alpha: 0.72,
      width: width || 1.6,
    });
  }

  // =========================================================================
  // 3. SIX DIORAMA MAP PARTICLE SPAWNERS (240 ~ 350 Particles/Screen Target)
  // =========================================================================

  function emitOneForStudio(W, H, prewarm, st, ds) {
    const a = ANCHORS.studio;
    const roll = Math.random();

    if (roll < 0.34) {
      // 1) Floating golden sunlit dust motes across the 36-desk oak hall
      const maxL = rand(4.2, 7.8);
      spawnParticle({
        mapId: 'studio',
        shape: Math.random() < 0.32 ? 'pixel' : 'glow',
        x: rand(0.07, 0.93) * W,
        y: rand(0.08, 0.90) * H,
        vx: rand(-5, 9),
        vy: rand(-8, 4),
        size: rand(1.8, 3.6),
        endSize: rand(1.2, 2.6),
        maxAlpha: rand(0.45, 0.86),
        maxLife: maxL,
        initialLife: prewarm ? rand(0, maxL) : 0,
        color: pick(['#fef08a', '#fde68a', '#fffbeb', '#fcd34d']),
        blend: 'lighter',
        swayAmp: rand(8, 18),
        freq: rand(1.0, 2.4),
      });
    } else if (roll < 0.50) {
      // 2) Feather-light typing micro-particles rising gently above seated coding coworkers & decoy!
      const eng = global.DioramaEngine;
      const cws = (eng && typeof eng.getCoworkers === 'function') ? eng.getCoworkers() : null;
      let tx = null;
      let ty = null;
      if (cws && cws.length > 0) {
        const pickCw = pick(cws);
        if (pickCw && pickCw.state === 'online') {
          tx = pickCw.x;
          ty = pickCw.y - 0.036;
        }
      }
      if (tx == null && st && st.decoy && st.decoy.active && st.decoy.mapId === 'studio') {
        tx = st.decoy.x;
        ty = st.decoy.y - 0.036;
      }
      if (tx == null && ds && Array.isArray(ds.STUDIO_DESKS) && ds.STUDIO_DESKS.length > 0) {
        const dsk = pick(ds.STUDIO_DESKS);
        tx = dsk.x;
        ty = dsk.y - 0.034;
      }
      if (tx != null) {
        const maxL = rand(0.75, 1.35);
        spawnParticle({
          mapId: 'studio',
          shape: 'code_bit',
          x: tx * W + rand(-11, 11),
          y: ty * H + rand(-4, 4),
          vx: rand(-4, 4),
          vy: rand(-18, -9),
          size: rand(1.6, 2.5),
          endSize: 0.9,
          maxAlpha: rand(0.46, 0.72),
          maxLife: maxL,
          initialLife: prewarm ? rand(0, maxL) : 0,
          color: pick(['#67e8f9', '#6ee7b7', '#fde68a', '#a5f3fc']),
          blend: 'lighter',
          swayAmp: 3,
          freq: 3.2,
        });
      }
    } else if (roll < 0.65) {
      // 3) v16.0 Silky Bezier Milk-Coffee & Teh-Tarik Aroma Ribbons at D-08 Desk + Kopitiam Bar (#332!)
      const d08 = getPlayerDeskAnchor(st, ds);
      const useD08Cup = Math.random() < 0.42;
      const usePipe = !useD08Cup && Math.random() < 0.20;
      const useBezierAroma = !usePipe && Math.random() < 0.56;
      const src = useD08Cup
        ? { x: d08.x - 0.015, y: d08.y - 0.030 }
        : (usePipe ? a.eastPipeSteam : pick(a.kopitiamSteam));
      const maxL = useD08Cup ? rand(1.9, 3.1) : (usePipe ? rand(1.3, 2.3) : rand(2.1, 3.6));
      spawnParticle({
        mapId: 'studio',
        shape: useBezierAroma ? 'aroma' : 'steam',
        x: src.x * W + rand(-4.0, 4.0),
        y: src.y * H + rand(-2.5, 2.5),
        vx: usePipe ? rand(10, 24) : rand(-3.0, 4.0),
        vy: useD08Cup ? rand(-18, -10) : (usePipe ? rand(-26, -14) : rand(-22, -11)),
        size: useBezierAroma ? rand(5.2, 8.2) : (useD08Cup ? rand(2.8, 5.0) : (usePipe ? rand(4, 7) : rand(3.5, 6.5))),
        endSize: useBezierAroma ? rand(8.8, 13.8) : (useD08Cup ? rand(8.5, 13.5) : (usePipe ? rand(13, 20) : rand(11, 18))),
        maxAlpha: useBezierAroma ? (useD08Cup ? 0.48 : 0.44) : (useD08Cup ? 0.36 : (usePipe ? 0.44 : 0.38)),
        maxLife: maxL,
        initialLife: prewarm ? rand(0, maxL) : 0,
        color: usePipe ? '#e2e8f0' : (useBezierAroma ? '#fef3c7' : '#fffbeb'),
        blend: 'lighter',
        swayAmp: useD08Cup ? rand(5, 9) : rand(7, 14),
        freq: rand(1.8, 3.0),
      });
    } else if (roll < 0.72) {
      // 4) Central Crossroads Cyan Icosahedron Hologram + Morning Blindbox Desk Twinkles!
      const unopenedBox = Boolean(st && st.daily && !st.daily.blindboxOpened);
      const myDesk = (unopenedBox && ds && Array.isArray(ds.STUDIO_DESKS))
        ? (ds.STUDIO_DESKS[st.deskIndex] || ds.STUDIO_DESKS[0])
        : null;
      if (myDesk && Math.random() < 0.52) {
        const maxL = rand(1.1, 2.1);
        spawnParticle({
          mapId: 'studio',
          shape: 'star',
          x: (myDesk.x + 0.018) * W + rand(-14, 14),
          y: (myDesk.y - 0.032) * H + rand(-12, 8),
          vx: rand(-5, 5),
          vy: rand(-22, -9),
          size: rand(2.8, 4.8),
          endSize: 1.0,
          maxAlpha: rand(0.78, 1.0),
          maxLife: maxL,
          initialLife: prewarm ? rand(0, maxL) : 0,
          color: pick(['#fde047', '#fffbeb', '#fbbf24', '#f472b6']),
          blend: 'lighter',
          vRot: rand(-2.4, 2.4),
        });
      } else {
        const hc = a.holoConsole;
        const maxL = rand(1.6, 3.0);
        spawnParticle({
          mapId: 'studio',
          shape: Math.random() < 0.5 ? 'pixel' : 'star',
          x: hc.x * W + rand(-28, 28),
          y: hc.y * H + rand(-18, 14),
          vx: rand(-6, 6),
          vy: rand(-26, -12),
          size: rand(2.0, 3.6),
          endSize: 1.0,
          maxAlpha: rand(0.65, 0.95),
          maxLife: maxL,
          initialLife: prewarm ? rand(0, maxL) : 0,
          color: pick(['#22d3ee', '#67e8f9', '#a5f3fc', '#38bdf8']),
          blend: 'lighter',
          swayAmp: 6,
        });
      }
    } else {
      // 5) 4 Clean Cardinal Magical Portal Energy Vortex Rings (N: World Tree, E: Dept Base, S: Royal Palace, W: Lighthouse!)
      const portals = getStudioPortalAnchors(ds);
      const pt = pick(portals);
      const maxL = rand(1.8, 3.4);
      const ang = rand(0, TWO_PI);
      const isRoyal = pt.kind === 'royal';
      const royalCols = ['#fbbf24', '#fde047', '#fffbeb', '#e11d48', '#fb7185', '#fda4af'];
      spawnParticle({
        mapId: 'studio',
        shape: isRoyal
          ? (Math.random() < 0.58 ? 'star' : 'orb')
          : (pt.kind === 'amber' ? 'spark' : 'glow'),
        x: pt.x * W + Math.cos(ang) * pt.rx,
        y: pt.y * H + Math.sin(ang) * pt.ry,
        orbitCx: pt.x * W,
        orbitCy: pt.y * H,
        orbitRx: pt.rx * rand(0.58, 1.22),
        orbitRy: pt.ry * rand(0.58, 1.22),
        orbitAng: ang,
        orbitSpd: (pt.kind === 'emerald' ? -1 : 1) * rand(1.5, 2.9),
        vy: isRoyal ? rand(-14, -4) : rand(-8, -2),
        size: isRoyal ? rand(2.8, 5.0) : rand(2.4, 4.6),
        endSize: 1.2,
        maxAlpha: isRoyal ? rand(0.76, 1.0) : rand(0.68, 0.96),
        maxLife: maxL,
        initialLife: prewarm ? rand(0, maxL) : 0,
        color: isRoyal ? pick(royalCols) : (Math.random() < 0.55 ? pt.c1 : pt.c2),
        blend: 'lighter',
        vRot: rand(-3, 3),
      });
    }
  }

  function emitOneForSanctuary(W, H, st, ds, prewarm) {
    const a = ANCHORS.sanctuary;
    const mode = (st && st.treeMode) || 'thriving';
    const f = (st && st.factors) || {};
    const isOvertime = mode === 'overtime' || mode === 'composite' || (mode !== 'thriving' && mode !== 'night' && f.restHealth < 58);
    const isFoggy = mode === 'foggy' || mode === 'composite' || (mode !== 'thriving' && mode !== 'night' && f.sunlightClose < 60);
    const isPetrified = mode === 'petrified';
    const isNight = mode === 'night';

    // 1. PETRIFIED SILENCE STATE: Falling 6-pointed ice crystals + ground frost mist
    if (isPetrified) {
      const roll = Math.random();
      if (roll < 0.64) {
        const maxL = rand(4.5, 8.2);
        spawnParticle({
          mapId: 'sanctuary',
          shape: 'ice',
          x: rand(0.06, 0.94) * W,
          y: prewarm ? rand(0.02, 0.88) * H : rand(-0.04, 0.08) * H,
          vx: rand(-14, 10),
          vy: rand(22, 46),
          size: rand(3.5, 7.2),
          endSize: rand(2.5, 5.5),
          maxAlpha: rand(0.65, 0.96),
          maxLife: maxL,
          initialLife: prewarm ? rand(0, maxL) : 0,
          color: pick(['#e0f2fe', '#bae6fd', '#7dd3fc', '#ffffff']),
          blend: 'lighter',
          vRot: rand(-1.4, 1.4),
          swayAmp: rand(14, 28),
          freq: rand(0.9, 1.9),
        });
      } else {
        // Ground condensing frost shards & cold blue mist over altar
        const isMist = Math.random() < 0.45;
        const ang = rand(0, TWO_PI);
        const rad = rand(0.03, 0.30);
        const maxL = rand(3.2, 5.8);
        spawnParticle({
          mapId: 'sanctuary',
          shape: isMist ? 'fog' : 'star',
          x: (a.altarWaterCenter.x + Math.cos(ang) * rad) * W,
          y: (a.altarWaterCenter.y + 0.04 + Math.sin(ang) * rad * 0.72) * H,
          vx: rand(-10, 10),
          vy: rand(-5, 3),
          size: isMist ? rand(34, 62) : rand(2.8, 5.0),
          endSize: isMist ? rand(52, 82) : 1.5,
          maxAlpha: isMist ? 0.22 : 0.88,
          maxLife: maxL,
          initialLife: prewarm ? rand(0, maxL) : 0,
          color: isMist ? '#60a5fa' : '#e0f2fe',
          blend: 'lighter',
        });
      }
      return;
    }

    // 2. GENTLE REST-RECHARGE / FOGGY BRANCHING (Zero punitive red sparks!)
    if (isOvertime && (!isFoggy || Math.random() < 0.55)) {
      const roll = Math.random();
      if (roll < 0.76) {
        // Warm golden-amber & mint soothing starlight orbs (strictly positive, never crimson sparks)
        const fromCanopy = Math.random() < 0.52;
        const maxL = rand(2.4, 4.6);
        spawnParticle({
          mapId: 'sanctuary',
          shape: Math.random() < 0.65 ? 'orb' : 'star',
          x: (fromCanopy ? a.treeCrown.x + rand(-0.22, 0.22) : rand(0.14, 0.86)) * W,
          y: (fromCanopy ? a.treeCrown.y + rand(-0.12, 0.24) : rand(0.38, 0.88)) * H,
          vx: rand(-16, 16),
          vy: rand(-52, -22),
          ax: rand(-8, 8),
          ay: rand(-10, -2),
          size: rand(3.0, 5.4),
          endSize: 1.2,
          maxAlpha: rand(0.68, 0.92),
          maxLife: maxL,
          initialLife: prewarm ? rand(0, maxL) : 0,
          color: pick(['#fde047', '#fcd34d', '#6ee7b7', '#7dd3fc', '#fef9c3']),
          color2: '#fef9c3',
          blend: 'lighter',
          swayAmp: rand(14, 28),
          freq: rand(1.6, 3.2),
        });
      } else {
        // Smoldering crimson-amber heat haze puffs
        const maxL = rand(2.6, 4.4);
        spawnParticle({
          mapId: 'sanctuary',
          shape: 'fog',
          x: (0.50 + rand(-0.24, 0.24)) * W,
          y: (0.44 + rand(-0.16, 0.22)) * H,
          vx: rand(-12, 12),
          vy: rand(-22, -8),
          size: rand(32, 58),
          endSize: rand(54, 84),
          maxAlpha: 0.18,
          maxLife: maxL,
          initialLife: prewarm ? rand(0, maxL) : 0,
          color: pick(['#f43f5e', '#ea580c', '#fb7185']),
          blend: 'lighter',
        });
      }
      return;
    }

    if (isFoggy) {
      const roll = Math.random();
      if (roll < 0.36) {
        // Multi-layered billowing translucent purple-cyan fog clouds
        const maxL = rand(4.8, 8.5);
        spawnParticle({
          mapId: 'sanctuary',
          shape: 'fog',
          x: prewarm ? rand(0.08, 0.92) * W : (Math.random() < 0.5 ? 0.05 : 0.95) * W,
          y: rand(0.18, 0.82) * H,
          vx: rand(-24, 24) || 16,
          vy: rand(-4, 4),
          size: rand(56, 98),
          endSize: rand(78, 128),
          maxAlpha: rand(0.24, 0.40),
          maxLife: maxL,
          initialLife: prewarm ? rand(0, maxL) : 0,
          color: pick(['#a855f7', '#c084fc', '#2dd4bf', '#38bdf8', '#818cf8']),
          blend: 'lighter',
          swayAmp: 12,
          freq: 0.8,
        });
      } else {
        // Fine diagonal micro-rain streaks splashing into the Water-Mirror Pond
        const maxL = rand(1.1, 1.9);
        const rx = rand(0.08, 0.92) * W;
        const ry = prewarm ? rand(0.02, 0.78) * H : rand(-0.05, 0.12) * H;
        spawnParticle({
          mapId: 'sanctuary',
          shape: 'rain',
          x: rx,
          y: ry,
          vx: -54,
          vy: rand(270, 370),
          size: rand(13, 22),
          endSize: 15,
          maxAlpha: rand(0.48, 0.78),
          maxLife: maxL,
          initialLife: prewarm ? rand(0, maxL) : 0,
          color: pick(['#e9d5ff', '#a5f3fc', '#c4b5fd']),
          blend: 'lighter',
          floorY: rand(0.34, 0.74) * H,
        });
      }
      return;
    }

    // 3. EVENING CELESTIAL STARLIGHT STATE
    if (isNight) {
      const roll = Math.random();
      if (roll < 0.48) {
        // Starlight rune dome orbital stardust
        const ang = rand(0, TWO_PI);
        const maxL = rand(3.2, 6.0);
        spawnParticle({
          mapId: 'sanctuary',
          shape: Math.random() < 0.55 ? 'star' : 'glow',
          x: a.altarWaterCenter.x * W + Math.cos(ang) * 320,
          y: a.altarWaterCenter.y * H + Math.sin(ang) * 210,
          orbitCx: a.altarWaterCenter.x * W,
          orbitCy: (a.altarWaterCenter.y - 0.04) * H,
          orbitRx: rand(180, 390),
          orbitRy: rand(110, 255),
          orbitAng: ang,
          orbitSpd: rand(0.28, 0.65) * (Math.random() < 0.5 ? 1 : -1),
          size: rand(2.2, 4.8),
          endSize: 1.5,
          maxAlpha: rand(0.70, 0.98),
          maxLife: maxL,
          initialLife: prewarm ? rand(0, maxL) : 0,
          color: pick(['#7dd3fc', '#fde047', '#c4b5fd', '#6ee7b7', '#ffffff']),
          blend: 'lighter',
        });
      } else {
        // Sleeping offline colleagues as warm breathing golden fireflies in the tree crown
        const maxL = rand(4.0, 7.5);
        spawnParticle({
          mapId: 'sanctuary',
          shape: 'orb',
          x: (a.treeCrown.x + rand(-0.20, 0.20)) * W,
          y: (a.treeCrown.y + rand(-0.14, 0.24)) * H,
          vx: rand(-7, 7),
          vy: rand(-7, 5),
          size: rand(3.2, 5.8),
          endSize: rand(2.8, 4.8),
          maxAlpha: rand(0.75, 1.0),
          maxLife: maxL,
          initialLife: prewarm ? rand(0, maxL) : 0,
          color: pick(['#fde047', '#fbbf24', '#fef08a', '#6ee7b7']),
          blend: 'lighter',
          swayAmp: rand(10, 22),
          freq: rand(1.6, 3.2),
        });
      }
      return;
    }

    // 4. THRIVING CANOPY STATE (Default Lush Wonder!)
    const roll = Math.random();
    if (roll < 0.45) {
      // Emerald bioluminescent forest spores drifting across the temple
      const maxL = rand(4.5, 8.2);
      spawnParticle({
        mapId: 'sanctuary',
        shape: 'glow',
        x: rand(0.08, 0.92) * W,
        y: rand(0.08, 0.86) * H,
        vx: rand(-10, 10),
        vy: rand(-16, -4),
        size: rand(2.4, 5.2),
        endSize: rand(1.4, 3.2),
        maxAlpha: rand(0.62, 0.95),
        maxLife: maxL,
        initialLife: prewarm ? rand(0, maxL) : 0,
        color: pick(['#34d399', '#6ee7b7', '#10b981', '#a7f3d0']),
        blend: 'lighter',
        swayAmp: rand(14, 28),
        freq: rand(1.2, 2.5),
      });
    } else if (roll < 0.72) {
      // Golden pollen updraft spiraling from the Water-Mirror Altar into the canopy
      const maxL = rand(3.2, 5.8);
      spawnParticle({
        mapId: 'sanctuary',
        shape: Math.random() < 0.4 ? 'star' : 'glow',
        x: (a.altarWaterCenter.x + rand(-0.20, 0.20)) * W,
        y: (a.altarWaterCenter.y + rand(-0.06, 0.16)) * H,
        vx: rand(-8, 8),
        vy: rand(-34, -16),
        size: rand(2.0, 4.0),
        endSize: 1.0,
        maxAlpha: rand(0.68, 0.96),
        maxLife: maxL,
        initialLife: prewarm ? rand(0, maxL) : 0,
        color: pick(['#fde047', '#fef08a', '#fcd34d', '#d9f99d']),
        blend: 'lighter',
        swayAmp: rand(16, 30),
        freq: rand(1.8, 3.2),
      });
    } else if (roll < 0.88) {
      // Canopy sleeping colleague golden fireflies (breathing warmth)
      const maxL = rand(4.0, 7.0);
      spawnParticle({
        mapId: 'sanctuary',
        shape: 'orb',
        x: (a.treeCrown.x + rand(-0.16, 0.16)) * W,
        y: (a.treeCrown.y + rand(-0.12, 0.14)) * H,
        vx: rand(-6, 6),
        vy: rand(-5, 5),
        size: rand(3.4, 5.6),
        endSize: rand(3.0, 5.0),
        maxAlpha: rand(0.78, 1.0),
        maxLife: maxL,
        initialLife: prewarm ? rand(0, maxL) : 0,
        color: pick(['#fbbf24', '#fde047', '#fef9c3']),
        blend: 'lighter',
        swayAmp: rand(8, 16),
        freq: rand(2.0, 3.6),
      });
    } else {
      // 6 Glowing Cyan Fluorite Crystal Pillar sparkles
      const pil = pick(a.fluoritePillars);
      const maxL = rand(1.8, 3.4);
      spawnParticle({
        mapId: 'sanctuary',
        shape: 'star',
        x: pil.x * W + rand(-14, 14),
        y: pil.y * H + rand(-18, 10),
        vx: rand(-5, 5),
        vy: rand(-20, -7),
        size: rand(2.4, 4.4),
        endSize: 1.0,
        maxAlpha: rand(0.72, 0.98),
        maxLife: maxL,
        initialLife: prewarm ? rand(0, maxL) : 0,
        color: pick(['#22d3ee', '#67e8f9', '#a5f3fc', '#ffffff']),
        blend: 'lighter',
      });
    }
  }

  function emitOneForWorkshop(W, H, st, ds, prewarm) {
    const a = ANCHORS.workshop;
    const roll = Math.random();

    if (roll < 0.25) {
      // 1) Blacksmith Forge Hearth & Iron Anvil flying golden sparks with gravity bounce!
      const fromAnvil = Math.random() < 0.32;
      const src = fromAnvil ? a.anvilTop : a.forgeCoals;
      const maxL = rand(1.0, 2.2);
      spawnParticle({
        mapId: 'workshop',
        shape: 'spark',
        x: src.x * W + rand(-14, 14),
        y: src.y * H + rand(-8, 6),
        vx: fromAnvil ? rand(-68, 68) : rand(-42, 52),
        vy: fromAnvil ? rand(-95, -38) : rand(-88, -28),
        ay: 165,
        floorY: (src.y + rand(0.045, 0.085)) * H,
        bounce: 0.42,
        size: rand(2.2, 4.2),
        endSize: 0.9,
        maxAlpha: 1.0,
        maxLife: maxL,
        initialLife: prewarm ? rand(0, maxL) : 0,
        color: pick(['#fef08a', '#fbbf24', '#f97316', '#fb7185', '#ffffff']),
        blend: 'lighter',
      });
    } else if (roll < 0.46) {
      // 2) Sunlit Dandelion Fluff drifting across the warm stone courtyard
      const maxL = rand(5.5, 9.5);
      spawnParticle({
        mapId: 'workshop',
        shape: Math.random() < 0.62 ? 'dandelion' : 'glow',
        x: prewarm ? rand(0.06, 0.90) * W : rand(-0.02, 0.35) * W,
        y: rand(0.10, 0.88) * H,
        vx: rand(14, 30),
        vy: rand(-7, 6),
        size: rand(3.2, 5.6),
        endSize: rand(2.8, 5.0),
        maxAlpha: rand(0.60, 0.92),
        maxLife: maxL,
        initialLife: prewarm ? rand(0, maxL) : 0,
        color: pick(['#fffbeb', '#fef3c7', '#fde68a', '#ecfccb']),
        blend: 'lighter',
        swayAmp: rand(14, 26),
        freq: rand(1.1, 2.2),
        vRot: rand(-0.8, 0.8),
      });
    } else if (roll < 0.64) {
      // 3) Warm Amber Caravan-Lantern Sparkles near 跨部门游走商人 (0.55, 0.50)!
      const wm = a.wanderingMerchant;
      const maxL = rand(1.8, 3.5);
      const isLantern = Math.random() < 0.38;
      spawnParticle({
        mapId: 'workshop',
        shape: isLantern ? 'lantern' : (Math.random() < 0.55 ? 'star' : 'orb'),
        x: wm.x * W + rand(-28, 28),
        y: (wm.y - 0.014) * H + rand(-18, 14),
        vx: rand(-9, 9),
        vy: rand(-26, -10),
        size: isLantern ? rand(2.8, 4.6) : rand(2.6, 4.8),
        endSize: 1.1,
        maxAlpha: rand(0.78, 1.0),
        maxLife: maxL,
        initialLife: prewarm ? rand(0, maxL) : 0,
        color: pick(['#f59e0b', '#fbbf24', '#fde047', '#fdba74', '#fffbeb']),
        color2: '#fff7ed',
        blend: 'lighter',
        swayAmp: rand(8, 16),
        freq: rand(1.8, 3.2),
        vRot: rand(-2.2, 2.2),
      });
    } else if (roll < 0.80) {
      // 4) Soft Sky-Cyan Mist & Breeze Sparkles at NE 跨部门串门门 (0.855, 0.285)!
      const gate = a.neCrossDeptGate;
      const isMist = Math.random() < 0.62;
      if (isMist) {
        const maxL = rand(2.8, 5.2);
        spawnParticle({
          mapId: 'workshop',
          shape: 'fog',
          x: gate.x * W + rand(-30, 30),
          y: gate.y * H + rand(-16, 16),
          vx: rand(-10, 12),
          vy: rand(-14, -4),
          size: rand(16, 28),
          endSize: rand(30, 48),
          maxAlpha: rand(0.24, 0.42),
          maxLife: maxL,
          initialLife: prewarm ? rand(0, maxL) : 0,
          color: pick(['#38bdf8', '#7dd3fc', '#bae6fd', '#67e8f9']),
          blend: 'lighter',
          swayAmp: rand(8, 16),
          freq: rand(1.2, 2.2),
        });
      } else {
        const ang = rand(0, TWO_PI);
        const maxL = rand(1.6, 3.0);
        spawnParticle({
          mapId: 'workshop',
          shape: Math.random() < 0.55 ? 'star' : 'glow',
          x: gate.x * W + Math.cos(ang) * gate.rx,
          y: gate.y * H + Math.sin(ang) * gate.ry,
          orbitCx: gate.x * W,
          orbitCy: gate.y * H,
          orbitRx: gate.rx * rand(0.60, 1.18),
          orbitRy: gate.ry * rand(0.60, 1.18),
          orbitAng: ang,
          orbitSpd: rand(1.4, 2.6),
          vy: rand(-10, -3),
          size: rand(2.2, 4.0),
          endSize: 1.0,
          maxAlpha: rand(0.72, 0.96),
          maxLife: maxL,
          initialLife: prewarm ? rand(0, maxL) : 0,
          color: pick(['#7dd3fc', '#bae6fd', '#e0f2fe', '#38bdf8']),
          blend: 'lighter',
          vRot: rand(-2.5, 2.5),
        });
      }
    } else if (roll < 0.91) {
      // 5) Ascending golden `+✨` luminous orbs (and warm hearts above friend_kiosk!) on built pads!
      const pads = (ds && ds.WORKSHOP_PADS) || [];
      const slots = (st && st.pads) || [];
      const built = [];
      for (let i = 0; i < pads.length; i++) {
        if (slots[i]) built.push({ pad: pads[i], slot: slots[i] });
      }
      const pickedEntry = built.length > 0 ? pick(built) : null;
      const targetPad = pickedEntry ? pickedEntry.pad : (pads[0] || { x: 0.35, y: 0.358 });
      const isFriendShop = Boolean(pickedEntry && pickedEntry.slot && pickedEntry.slot.buildingId === 'friend_kiosk');
      const maxL = rand(1.9, 3.4);
      spawnParticle({
        mapId: 'workshop',
        shape: (isFriendShop && Math.random() < 0.55) ? 'heart' : (Math.random() < 0.55 ? 'orb' : 'star'),
        x: targetPad.x * W + rand(-28, 28),
        y: (targetPad.y - 0.02) * H + rand(-12, 10),
        vx: rand(-8, 8),
        vy: rand(-36, -18),
        size: isFriendShop ? rand(3.6, 5.8) : rand(3.0, 5.4),
        endSize: 1.2,
        maxAlpha: rand(0.78, 1.0),
        maxLife: maxL,
        initialLife: prewarm ? rand(0, maxL) : 0,
        color: isFriendShop ? pick(['#fb7185', '#f472b6', '#fde047', '#fda4af']) : pick(['#fde047', '#facc15', '#fffbeb', '#fbbf24']),
        blend: 'lighter',
        swayAmp: 10,
        freq: 2.5,
      });
    } else {
      // 6) East Wooden Waterwheel & Stone Channel sparkling water droplets + forge chimney puff
      const isChimney = Math.random() < 0.25;
      if (isChimney) {
        const maxL = rand(2.2, 3.8);
        spawnParticle({
          mapId: 'workshop',
          shape: 'steam',
          x: a.chimneyTop.x * W + rand(-8, 8),
          y: a.chimneyTop.y * H + rand(-4, 6),
          vx: rand(6, 16),
          vy: rand(-18, -8),
          size: rand(7, 12),
          endSize: rand(20, 30),
          maxAlpha: 0.26,
          maxLife: maxL,
          initialLife: prewarm ? rand(0, maxL) : 0,
          color: '#fed7aa',
          blend: 'lighter',
        });
      } else {
        const wSrc = Math.random() < 0.55 ? a.waterwheelTop : a.waterfallLower;
        const maxL = rand(0.9, 1.8);
        spawnParticle({
          mapId: 'workshop',
          shape: 'pixel',
          x: wSrc.x * W + rand(-18, 18),
          y: wSrc.y * H + rand(-24, 24),
          vx: rand(-26, 20),
          vy: rand(-34, 18),
          ay: 110,
          size: rand(2.2, 3.8),
          endSize: 1.2,
          maxAlpha: rand(0.68, 0.96),
          maxLife: maxL,
          initialLife: prewarm ? rand(0, maxL) : 0,
          color: pick(['#e0f2fe', '#7dd3fc', '#ffffff', '#bae6fd']),
          blend: 'lighter',
        });
      }
    }
  }

  function emitOneForLighthouse(W, H, prewarm) {
    const a = ANCHORS.lighthouse;
    const roll = Math.random();

    if (roll < 0.42) {
      // 1) Crashing cliffside white pixel sea-wave foam & spray!
      const wz = pick(a.waveCrashZones);
      const maxL = rand(1.1, 2.3);
      spawnParticle({
        mapId: 'lighthouse',
        shape: 'pixel',
        x: (wz.x + rand(-wz.spread, wz.spread)) * W,
        y: (wz.y + rand(-0.025, 0.025)) * H,
        vx: rand(-34, 34),
        vy: rand(-72, -24),
        ay: 138,
        size: rand(2.4, 5.0),
        endSize: 1.2,
        maxAlpha: rand(0.75, 1.0),
        maxLife: maxL,
        initialLife: prewarm ? rand(0, maxL) : 0,
        color: pick(['#ffffff', '#e0f2fe', '#bae6fd', '#7dd3fc']),
        blend: 'lighter',
      });
    } else if (roll < 0.70) {
      // 2) Horizontal drifting sea-mist wisps & cone-illuminated air motes!
      const isBank = Math.random() < 0.32;
      const maxL = isBank ? rand(6.0, 10.5) : rand(4.0, 7.2);
      spawnParticle({
        mapId: 'lighthouse',
        shape: isBank ? 'fog' : 'glow',
        x: prewarm ? rand(0.04, 0.96) * W : rand(-0.06, 0.35) * W,
        y: rand(0.16, 0.74) * H,
        vx: isBank ? rand(18, 36) : rand(14, 28),
        vy: rand(-4, 4),
        size: isBank ? rand(44, 84) : rand(2.0, 4.0),
        endSize: isBank ? rand(64, 105) : rand(1.5, 3.2),
        maxAlpha: isBank ? rand(0.12, 0.22) : rand(0.32, 0.62),
        maxLife: maxL,
        initialLife: prewarm ? rand(0, maxL) : 0,
        color: isBank ? '#93c5fd' : '#e0f2fe',
        blend: 'lighter',
        coneSensitive: true,
        swayAmp: 8,
        freq: 1.1,
      });
    } else {
      // 3) Twilight sky twinkling pixel star-cluster & causeway lamp sparks
      const inSky = Math.random() < 0.82;
      if (inSky) {
        const maxL = rand(2.6, 5.5);
        spawnParticle({
          mapId: 'lighthouse',
          shape: Math.random() < 0.55 ? 'star' : 'pixel',
          x: rand(0.03, 0.97) * W,
          y: rand(0.02, 0.22) * H,
          vx: 0,
          vy: 0,
          size: rand(1.8, 3.8),
          endSize: rand(1.6, 3.4),
          maxAlpha: rand(0.65, 1.0),
          maxLife: maxL,
          initialLife: prewarm ? rand(0, maxL) : 0,
          color: pick(['#ffffff', '#fef08a', '#bae6fd', '#ddd6fe']),
          blend: 'lighter',
          freq: rand(2.2, 4.8),
        });
      } else {
        const lmp = pick(a.bridgeLamps);
        const maxL = rand(1.8, 3.2);
        spawnParticle({
          mapId: 'lighthouse',
          shape: 'glow',
          x: lmp.x * W + rand(-10, 10),
          y: lmp.y * H + rand(-10, 6),
          vx: rand(-6, 8),
          vy: rand(-16, -5),
          size: rand(2.2, 3.8),
          endSize: 1.0,
          maxAlpha: 0.85,
          maxLife: maxL,
          initialLife: prewarm ? rand(0, maxL) : 0,
          color: '#fde047',
          blend: 'lighter',
        });
      }
    }
  }

  function emitOneForNeighbor(W, H, st, ds, prewarm) {
    const a = ANCHORS.neighbor;
    const deptTheme = getActiveNeighborTheme(st);
    const isNightShield = isNeighborNightShieldActive(st, ds);
    const roll = Math.random();

    // v26.0 Warm Sunlit Co-Creation Ecology across all 14 Department Showcases!
    if (isNightShield && roll < 0.46) {
      const maxL = rand(3.6, 6.8);
      spawnParticle({
        mapId: 'neighbor',
        shape: 'firefly',
        x: rand(0.10, 0.90) * W,
        y: rand(0.18, 0.86) * H,
        vx: rand(-12, 12),
        vy: rand(-14, 10),
        size: rand(3.2, 5.8),
        endSize: rand(2.6, 4.8),
        maxAlpha: rand(0.78, 1.0),
        maxLife: maxL,
        initialLife: prewarm ? rand(0, maxL) : 0,
        color: pick(['#a7f3d0', '#6ee7b7', '#d8b4fe', '#c4b5fd', '#fef08a']),
        blend: 'lighter',
        swayAmp: rand(14, 28),
        freq: rand(1.6, 3.0),
      });
      return;
    }

    if (!isNightShield && roll < 0.28) {
      const maxL = rand(4.2, 7.6);
      spawnParticle({
        mapId: 'neighbor',
        shape: Math.random() < 0.65 ? 'glow' : 'orb',
        x: rand(0.06, 0.88) * W,
        y: rand(0.08, 0.84) * H,
        vx: rand(6, 18),
        vy: rand(-12, 6),
        size: rand(2.4, 4.8),
        endSize: rand(1.6, 3.4),
        maxAlpha: rand(0.56, 0.86),
        maxLife: maxL,
        initialLife: prewarm ? rand(0, maxL) : 0,
        color: pick(['#fef3c7', '#fde68a', '#fffbeb', '#fed7aa']),
        blend: 'lighter',
        swayAmp: rand(10, 20),
        freq: rand(1.1, 2.2),
      });
      return;
    }

    if (roll < 0.64) {
      // 1) Department-Signature Petal / Blossom / Pine-Spore Breeze Rain (#118 6 Dept Gardens!)
      const fromTrellis = Math.random() < 0.40;
      const tr = pick(a.bougainvilleaTrellises);
      const maxL = rand(4.2, 7.6);
      const shape = deptTheme.petalShape || 'petal';
      spawnParticle({
        mapId: 'neighbor',
        shape,
        x: fromTrellis ? tr.x * W + rand(-48, 48) : (prewarm ? rand(0.05, 0.95) * W : rand(-0.05, 0.72) * W),
        y: fromTrellis ? tr.y * H + rand(-24, 24) : (prewarm ? rand(0.04, 0.92) * H : rand(-0.05, 0.25) * H),
        vx: rand(28, 58),
        vy: shape === 'orb' ? rand(-18, 16) : rand(22, 48),
        size: shape === 'orb' ? rand(3.2, 5.4) : rand(4.4, 7.4),
        endSize: shape === 'orb' ? rand(2.2, 4.0) : rand(3.6, 6.2),
        maxAlpha: rand(0.76, 0.96),
        maxLife: maxL,
        initialLife: prewarm ? rand(0, maxL) : 0,
        color: pick(deptTheme.petals),
        blend: shape === 'orb' ? 'lighter' : 'source-over',
        rot: rand(0, TWO_PI),
        vRot: rand(-2.4, 2.4),
        swayAmp: rand(14, 28),
        freq: rand(1.6, 3.1),
      });
    } else if (roll < 0.84) {
      // 2) Silky Curved Ghibli Stars over the overflowing department orchard planter boxes!
      const spots = deptTheme.planterSpots || (ds && ds.MAPS && ds.MAPS.neighbor && ds.MAPS.neighbor.overflowSpots) || a.fruitPlanters;
      const box = pick(spots.length ? spots : a.fruitPlanters);
      const maxL = rand(1.5, 2.8);
      spawnParticle({
        mapId: 'neighbor',
        shape: 'star',
        x: box.x * W + rand(-30, 30),
        y: box.y * H + rand(-24, 14),
        vx: rand(-6, 6),
        vy: rand(-20, -6),
        size: rand(3.4, 6.2),
        endSize: 1.4,
        maxAlpha: rand(0.82, 1.0),
        maxLife: maxL,
        initialLife: prewarm ? rand(0, maxL) : 0,
        color: pick(deptTheme.stars),
        blend: 'lighter',
        vRot: rand(-1.6, 1.6),
      });
    } else {
      // 3) Department-Signature Crystal-Dew Bubbles / Bamboo Waterfall Mist / Alpine Cloud Drift
      const maxL = rand(2.8, 5.4);
      const dShape = deptTheme.dewShape || 'bubble';
      const wf = deptTheme.waterfalls && deptTheme.waterfalls.length ? pick(deptTheme.waterfalls) : null;
      spawnParticle({
        mapId: 'neighbor',
        shape: dShape,
        x: wf ? wf.x * W + rand(-14, 14) : rand(0.06, 0.94) * W,
        y: wf ? wf.y * H + rand(-18, 22) : rand(0.18, 0.90) * H,
        vx: wf ? rand(-16, 16) : (dShape === 'fog' ? rand(14, 30) : rand(8, 22)),
        vy: wf ? rand(18, 52) : (dShape === 'fog' ? rand(-6, 6) : rand(-18, -4)),
        size: dShape === 'fog' ? rand(24, 46) : (dShape === 'bubble' ? rand(3.6, 7.2) : rand(2.6, 4.8)),
        endSize: dShape === 'fog' ? rand(34, 62) : (dShape === 'bubble' ? rand(4.8, 8.8) : 1.4),
        maxAlpha: dShape === 'fog' ? rand(0.12, 0.24) : (dShape === 'bubble' ? rand(0.45, 0.78) : rand(0.55, 0.90)),
        maxLife: maxL,
        initialLife: prewarm ? rand(0, maxL) : 0,
        color: dShape === 'fog' ? 'rgba(224, 242, 254, 0.65)' : pick(deptTheme.stars),
        blend: dShape === 'fog' ? 'source-over' : 'lighter',
        swayAmp: wf ? 6 : 10,
        freq: 1.8,
      });
    }
  }

  function emitOneForPalace(W, H, prewarm) {
    const a = ANCHORS.palace;
    const roll = Math.random();

    if (roll < 0.46) {
      // 1) Majestic Royal Gold & Warm Crimson Starlight Motes across the Gilded Marble Hall!
      const maxL = rand(3.6, 6.8);
      spawnParticle({
        mapId: 'palace',
        shape: Math.random() < 0.52 ? 'star' : 'orb',
        x: rand(0.14, 0.86) * W,
        y: rand(0.14, 0.86) * H,
        vx: rand(-8, 8),
        vy: rand(-22, -6),
        size: rand(2.4, 4.8),
        endSize: 1.1,
        maxAlpha: rand(0.72, 0.98),
        maxLife: maxL,
        initialLife: prewarm ? rand(0, maxL) : 0,
        color: pick(['#fbbf24', '#fde047', '#fffbeb', '#fb7185', '#fda4af']),
        blend: 'lighter',
        swayAmp: rand(10, 20),
        freq: rand(1.4, 2.6),
        vRot: rand(-2.2, 2.2),
      });
    } else if (roll < 0.78) {
      // 2) Crystal Chandelier & Concierge Crown Shimmer Glints!
      const ch = Math.random() < 0.65 ? pick(a.chandeliers) : a.conciergeDesk;
      const maxL = rand(1.8, 3.4);
      spawnParticle({
        mapId: 'palace',
        shape: 'star',
        x: ch.x * W + rand(-42, 42),
        y: ch.y * H + rand(-18, 26),
        vx: rand(-6, 6),
        vy: rand(-14, 12),
        size: rand(2.6, 5.0),
        endSize: 1.0,
        maxAlpha: rand(0.76, 1.0),
        maxLife: maxL,
        initialLife: prewarm ? rand(0, maxL) : 0,
        color: pick(['#fffbeb', '#fde047', '#fbbf24', '#fecdd3']),
        blend: 'lighter',
        vRot: rand(-2.4, 2.4),
      });
    } else {
      // 3) South Velvet Return Arch (0.500, 0.865) Royal Gold & Crimson Vortex Sparkles!
      const arch = a.southReturnArch;
      const ang = rand(0, TWO_PI);
      const maxL = rand(1.8, 3.2);
      spawnParticle({
        mapId: 'palace',
        shape: Math.random() < 0.55 ? 'star' : 'glow',
        x: arch.x * W + Math.cos(ang) * arch.rx,
        y: arch.y * H + Math.sin(ang) * arch.ry,
        orbitCx: arch.x * W,
        orbitCy: arch.y * H,
        orbitRx: arch.rx * rand(0.60, 1.18),
        orbitRy: arch.ry * rand(0.60, 1.18),
        orbitAng: ang,
        orbitSpd: rand(1.4, 2.6),
        vy: rand(-12, -3),
        size: rand(2.6, 4.6),
        endSize: 1.1,
        maxAlpha: rand(0.74, 0.98),
        maxLife: maxL,
        initialLife: prewarm ? rand(0, maxL) : 0,
        color: pick(['#fbbf24', '#fde047', '#e11d48', '#fb7185', '#fffbeb']),
        blend: 'lighter',
        vRot: rand(-2.6, 2.6),
      });
    }
  }

  function emitOneForGallery(W, H, prewarm) {
    const a = ANCHORS.gallery;
    const roll = Math.random();
    if (roll < 0.42) {
      // 1) Sunlit glass-dome holographic cyan & champagne-gold motes
      const maxL = rand(3.6, 6.8);
      spawnParticle({
        mapId: 'gallery',
        shape: Math.random() < 0.48 ? 'star' : 'glow',
        x: rand(0.14, 0.86) * W,
        y: rand(0.08, 0.82) * H,
        vx: rand(-6, 8),
        vy: rand(-12, 4),
        size: rand(2.2, 4.2),
        endSize: 1.0,
        maxAlpha: rand(0.55, 0.92),
        maxLife: maxL,
        initialLife: prewarm ? rand(0, maxL) : 0,
        color: pick(['#67e8f9', '#fde047', '#fffbeb', '#38bdf8', '#fbbf24']),
        blend: 'lighter',
        swayAmp: rand(8, 16),
        freq: rand(1.2, 2.4),
      });
    } else if (roll < 0.76) {
      // 2) Shimmering sparkles around the 6 gilded AI asset frames
      const fr = pick(a.frames);
      const maxL = rand(1.6, 3.0);
      spawnParticle({
        mapId: 'gallery',
        shape: Math.random() < 0.65 ? 'star' : 'orb',
        x: fr.x * W + rand(-22, 22),
        y: (fr.y - 0.03) * H + rand(-24, 14),
        vx: rand(-5, 5),
        vy: rand(-20, -6),
        size: rand(2.4, 4.4),
        endSize: 1.0,
        maxAlpha: rand(0.68, 0.96),
        maxLife: maxL,
        initialLife: prewarm ? rand(0, maxL) : 0,
        color: pick(['#fde047', '#fbbf24', '#67e8f9', '#fffbeb']),
        blend: 'lighter',
        vRot: rand(-2.2, 2.2),
      });
    } else {
      // 3) South Gallery Archway cyan-gold return vortex
      const arch = a.southReturnArch;
      const ang = rand(0, TWO_PI);
      const maxL = rand(1.8, 3.2);
      spawnParticle({
        mapId: 'gallery',
        shape: Math.random() < 0.55 ? 'star' : 'glow',
        x: arch.x * W + Math.cos(ang) * arch.rx,
        y: arch.y * H + Math.sin(ang) * arch.ry,
        orbitCx: arch.x * W,
        orbitCy: arch.y * H,
        orbitRx: arch.rx * rand(0.60, 1.15),
        orbitRy: arch.ry * rand(0.60, 1.15),
        orbitAng: ang,
        orbitSpd: rand(1.4, 2.5),
        vy: rand(-10, -3),
        size: rand(2.4, 4.4),
        endSize: 1.1,
        maxAlpha: rand(0.72, 0.96),
        maxLife: maxL,
        initialLife: prewarm ? rand(0, maxL) : 0,
        color: pick(['#38bdf8', '#67e8f9', '#fde047', '#fbbf24']),
        blend: 'lighter',
      });
    }
  }

  const TARGET_COUNTS = {
    studio: 270,
    sanctuary: 325,
    gallery: 265,
    workshop: 275,
    palace: 265,
    lighthouse: 315,
    neighbor: 285,
  };

  function emitOneForMap(mapId, W, H, st, ds, prewarm) {
    switch (mapId) {
      case 'sanctuary':  emitOneForSanctuary(W, H, st, ds, prewarm); break;
      case 'gallery':    emitOneForGallery(W, H, prewarm); break;
      case 'workshop':   emitOneForWorkshop(W, H, st, ds, prewarm); break;
      case 'palace':     emitOneForPalace(W, H, prewarm); break;
      case 'lighthouse': emitOneForLighthouse(W, H, prewarm); break;
      case 'neighbor':   emitOneForNeighbor(W, H, st, ds, prewarm); break;
      case 'studio':
      default:           emitOneForStudio(W, H, prewarm, st, ds); break;
    }
  }

  function prewarmScene(mapId) {
    const ds = getDS();
    const st = getState();
    currentScene = mapId || 'studio';
    currentTreeSig = getTreeSignature(st, ds);
    currentNeighborDeptSig = getNeighborSignature(st, ds);
    clearSceneParticles(null);

    const W = getActiveWorldW();
    const H = getActiveWorldH();
    const target = TARGET_COUNTS[currentScene] || 280;

    for (let i = 0; i < target; i++) {
      emitOneForMap(currentScene, W, H, st, ds, true);
    }

    if (currentScene === 'sanctuary') {
      const aw = ANCHORS.sanctuary.altarWaterCenter;
      const mode = (st && st.treeMode) || 'thriving';
      for (let k = 0; k < 4; k++) {
        addWaterRipple(aw.x * W, aw.y * H, aw.pondRx * W * 0.92, aw.pondRy * H * 0.92, '52, 211, 153', 0.24, 1.8);
        waterRipples[waterRipples.length - 1].r = 0.22 + k * 0.21;
      }
      if (mode === 'overtime' || mode === 'composite') {
        const tc = ANCHORS.sanctuary.treeCrown;
        for (let b = 0; b < 3; b++) {
          spawnParticle({
            mapId: 'sanctuary',
            shape: 'star',
            x: (tc.x + rand(-0.14, 0.14)) * W,
            y: (tc.y + rand(-0.11, 0.08)) * H,
            vx: rand(-18, 18),
            vy: rand(-30, -12),
            size: 4.2,
            endSize: 1.2,
            maxAlpha: 0.88,
            maxLife: 1.8,
            initialLife: 0.2,
            color: b % 2 === 0 ? '#fde047' : '#6ee7b7',
            blend: 'lighter',
          });
        }
      } else if (mode === 'night') {
        for (let m = 0; m < 2; m++) {
          spawnParticle({
            mapId: 'sanctuary',
            shape: 'meteor',
            x: (0.34 + m * 0.34) * W,
            y: (0.08 + m * 0.06) * H,
            vx: -210,
            vy: 135,
            size: 3.4,
            endSize: 1.0,
            maxAlpha: 1.0,
            maxLife: 0.95,
            initialLife: 0.22,
            color: m === 0 ? '#fde047' : '#7dd3fc',
            blend: 'lighter',
          });
        }
      }
    }
  }

  // =========================================================================
  // 4. SIMULATION STEP (60FPS ZERO-GC UPDATE)
  // =========================================================================
  function update(dtRaw, mapIdArg, stArg) {
    const nowMs = global.performance ? global.performance.now() : Date.now();
    lastUpdateStamp = nowMs;

    const dt = clamp(Number.isFinite(dtRaw) ? dtRaw : 0.00833, 0.0005, 0.055);
    clockSec += dt;

    const ds = getDS();
    const st = stArg || getState();
    const mapId = mapIdArg || (st && st.currentMap) || currentScene || 'studio';
    const W = getActiveWorldW();
    const H = getActiveWorldH();

    // Detect external map, World Tree mode, or Neighbor Department Garden switch -> instant prewarm!
    if (mapId !== currentScene) {
      prewarmScene(mapId);
    } else if (mapId === 'sanctuary') {
      const sig = getTreeSignature(st, ds);
      if (sig !== currentTreeSig) {
        currentTreeSig = sig;
        prewarmScene('sanctuary');
      }
    } else if (mapId === 'neighbor') {
      const nSig = getNeighborSignature(st, ds);
      if (nSig !== currentNeighborDeptSig) {
        currentNeighborDeptSig = nSig;
        prewarmScene('neighbor');
      }
    }

    // Update Lighthouse Rotating Volumetric Cone angle
    if (mapId === 'lighthouse') {
      const lo = (ds && ds.MAPS && ds.MAPS.lighthouse && ds.MAPS.lighthouse.beaconLightPos) || ANCHORS.lighthouse.lanternOrigin;
      beamState.ox = lo.x * W;
      beamState.oy = lo.y * H;
      // Sweeps gracefully across the twilight sea & stone causeway (-0.28 rad to +0.86 rad)
      beamState.angle = 0.29 + Math.sin(clockSec * 0.46) * 0.56;
      beamState.isLiveBp = Boolean(st && st.bpLiveOnline && st.lhMode === 'live_bp');

      // Periodic dramatic ocean wave crash surges on the rocky cliffs
      waveSurgeAcc += dt;
      if (waveSurgeAcc >= 1.85) {
        waveSurgeAcc = 0;
        const wz = pick(ANCHORS.lighthouse.waveCrashZones);
        addWaterRipple(wz.x * W, wz.y * H, 54, 24, '186, 230, 253', 0.65, 2.0);
        for (let k = 0; k < 14; k++) {
          spawnParticle({
            mapId: 'lighthouse',
            shape: 'pixel',
            x: (wz.x + rand(-0.04, 0.04)) * W,
            y: wz.y * H,
            vx: rand(-55, 55),
            vy: rand(-95, -35),
            ay: 165,
            size: rand(2.6, 5.4),
            endSize: 1.0,
            maxAlpha: 1.0,
            maxLife: rand(0.9, 1.7),
            color: pick(['#ffffff', '#e0f2fe', '#7dd3fc']),
            blend: 'lighter',
          });
        }
      }
    }

    // Sanctuary dynamic altar ripples, overtime canopy electric arcs, night shooting stars
    if (mapId === 'sanctuary') {
      const aw = ANCHORS.sanctuary.altarWaterCenter;
      const mode = (st && st.treeMode) || 'thriving';
      const f = (st && st.factors) || {};
      const isOvertime = mode === 'overtime' || mode === 'composite' || (mode !== 'thriving' && mode !== 'night' && f.restHealth < 58);

      emitAcc += dt;
      if (emitAcc >= 1.35) {
        emitAcc = 0;
        const ripCol =
          isOvertime ? '253, 224, 71' :
          mode === 'petrified' ? '147, 197, 253' :
          mode === 'foggy' ? '192, 132, 252' :
          mode === 'night' ? '125, 211, 252' : '52, 211, 153';
        addWaterRipple(aw.x * W, aw.y * H, aw.pondRx * W * 0.94, aw.pondRy * H * 0.94, ripCol, 0.26, 1.7);
      }

      if (isOvertime) {
        arcAcc += dt;
        if (arcAcc >= 0.45) {
          arcAcc = 0;
          const tc = ANCHORS.sanctuary.treeCrown;
          spawnParticle({
            mapId: 'sanctuary',
            shape: 'star',
            x: (tc.x + rand(-0.15, 0.15)) * W,
            y: (tc.y + rand(-0.12, 0.08)) * H,
            vx: rand(-14, 14),
            vy: rand(-26, -10),
            size: rand(3.2, 4.8),
            endSize: 1.0,
            maxAlpha: 0.82,
            maxLife: rand(1.4, 2.4),
            color: '#fde047',
            blend: 'lighter',
          });
        }
      }

      if (mode === 'night') {
        meteorAcc += dt;
        if (meteorAcc >= 1.65) {
          meteorAcc = 0;
          spawnParticle({
            mapId: 'sanctuary',
            shape: 'meteor',
            x: rand(0.18, 0.88) * W,
            y: rand(0.02, 0.16) * H,
            vx: rand(-260, -160),
            vy: rand(110, 175),
            size: rand(2.5, 4.0),
            endSize: 0.8,
            maxAlpha: 1.0,
            maxLife: rand(0.55, 0.95),
            color: pick(['#fde047', '#7dd3fc', '#ffffff']),
            blend: 'lighter',
          });
        }
      }
    }

    // Astral Spirit ethereal trail (active on ANY map when Decoy Potion is active!)
    if (st && st.astral && Math.random() < 0.65) {
      const engPlayer = global.DioramaEngine && typeof global.DioramaEngine.getPlayer === 'function'
        ? global.DioramaEngine.getPlayer()
        : st.playerPos;
      if (engPlayer && Number.isFinite(engPlayer.x)) {
        spawnParticle({
          mapId,
          shape: Math.random() < 0.45 ? 'star' : 'glow',
          x: engPlayer.x * W + rand(-12, 12),
          y: (engPlayer.y - 0.025) * H + rand(-14, 8),
          vx: rand(-10, 10),
          vy: rand(-26, -10),
          size: rand(2.5, 4.8),
          endSize: 0.8,
          maxAlpha: 0.85,
          maxLife: rand(0.65, 1.25),
          color: pick(['#38bdf8', '#a78bfa', '#67e8f9']),
          blend: 'lighter',
        });
      }
    }

    // Wandering Corgi Pet Guide "Xiaodu" (小绿) cheerful paw-sparkle trail in Studio!
    if (mapId === 'studio' && Math.random() < 0.36 && global.DioramaEngine) {
      const pet = typeof global.DioramaEngine.getPet === 'function'
        ? global.DioramaEngine.getPet()
        : (typeof global.DioramaEngine.getGuidePet === 'function' ? global.DioramaEngine.getGuidePet() : null);
      if (pet && Number.isFinite(pet.x) && Number.isFinite(pet.y)) {
        spawnParticle({
          mapId: 'studio',
          shape: Math.random() < 0.5 ? 'star' : 'glow',
          x: pet.x * W + rand(-9, 9),
          y: (pet.y - 0.012) * H + rand(-5, 5),
          vx: rand(-8, 8),
          vy: rand(-18, -6),
          size: rand(2.2, 3.8),
          endSize: 0.9,
          maxAlpha: 0.76,
          maxLife: rand(0.55, 1.05),
          color: pick(['#fde047', '#fbbf24', '#fda4af', '#fffbeb']),
          blend: 'lighter',
          vRot: rand(-2, 2),
        });
      }
    }

    // Subtle warm-gold & rose heart-star twinkles around "Only-Visible-To-You" friends in Studio!
    if (mapId === 'studio' && Math.random() < 0.16 && ds && typeof ds.isFriend === 'function' && global.DioramaEngine && typeof global.DioramaEngine.getCoworkers === 'function') {
      const cws = global.DioramaEngine.getCoworkers() || [];
      const friendCws = cws.filter(c => c && ds.isFriend(c.id));
      if (friendCws.length > 0) {
        const fcw = pick(friendCws);
        spawnParticle({
          mapId: 'studio',
          shape: Math.random() < 0.58 ? 'heart' : 'star',
          x: fcw.x * W + rand(-16, 16),
          y: (fcw.y - 0.042) * H + rand(-8, 6),
          vx: rand(-5, 5),
          vy: rand(-22, -10),
          size: rand(3.2, 4.8),
          endSize: 1.4,
          maxAlpha: 0.85,
          maxLife: rand(1.1, 1.9),
          color: pick(['#fde047', '#fb7185', '#f472b6', '#fef08a']),
          blend: 'lighter',
          swayAmp: 6,
          freq: 2.2,
        });
      }
    }

    // Step active particles in pool
    let alive = 0;
    for (let i = 0; i < POOL_CAPACITY; i++) {
      const p = pool[i];
      if (!p.active) continue;
      if (p.mapId !== mapId) {
        p.active = false;
        continue;
      }

      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }

      const u = p.life / p.maxLife;
      // Smooth fade-in (0..0.18) and fade-out (0.72..1.0)
      const env = u < 0.18 ? (u / 0.18) : u > 0.72 ? ((1 - u) / 0.28) : 1.0;
      p.alpha = p.maxAlpha * env;

      if (p.orbitRx > 0) {
        p.orbitAng += p.orbitSpd * dt;
        const shrink = p.shape === 'spark' ? (1 - u * 0.28) : 1;
        p.x = p.orbitCx + Math.cos(p.orbitAng) * p.orbitRx * shrink;
        p.y = p.orbitCy + Math.sin(p.orbitAng) * p.orbitRy * shrink + p.vy * p.life * 0.35;
      } else {
        p.vx += p.ax * dt;
        p.vy += p.ay * dt;
        const sway = p.swayAmp ? Math.sin(clockSec * p.freq + p.phase) * p.swayAmp : 0;
        p.x += (p.vx + sway) * dt;
        p.y += p.vy * dt;

        if (p.floorY > 0 && p.y >= p.floorY) {
          if (p.shape === 'rain') {
            addWaterRipple(p.x, p.floorY, 18, 9, '196, 181, 253', 1.5, 1.1);
            p.active = false;
            continue;
          } else if (p.bounce > 0 && Math.abs(p.vy) > 18) {
            p.y = p.floorY;
            p.vy = -Math.abs(p.vy) * p.bounce;
            p.vx *= 0.78;
          }
        }
      }

      p.rot += p.vRot * dt;
      alive++;
    }
    activeCount = alive;

    // Refill to keep 240 ~ 340 active particles smoothly on screen
    const target = TARGET_COUNTS[mapId] || 275;
    const deficit = target - activeCount;
    if (deficit > 0) {
      const spawnQuota = Math.min(deficit, 18);
      for (let s = 0; s < spawnQuota; s++) {
        emitOneForMap(mapId, W, H, st, ds, false);
      }
    }

    // Step water ripples
    for (let i = waterRipples.length - 1; i >= 0; i--) {
      const rp = waterRipples[i];
      rp.r += rp.speed * dt;
      if (rp.r >= 1.0) {
        waterRipples.splice(i, 1);
      }
    }

    // Step chapter banner hold after transition opens
    if (!trans.active && trans.bannerHoldSec > 0) {
      trans.bannerHoldSec = Math.max(0, trans.bannerHoldSec - dt);
    }

    // Step soft Polaroid camera shutter flash bloom (#155 v5.0!)
    if (snapshotFlash.alpha > 0) {
      snapshotFlash.alpha = Math.max(0, snapshotFlash.alpha - dt * 2.25);
    }

    // Step v6.0 Golden Medal Star-Rings (#172 achievement:unlocked!)
    for (let i = achievementRings.length - 1; i >= 0; i--) {
      const ar = achievementRings[i];
      ar.life += dt;
      if (ar.life >= ar.maxLife) {
        achievementRings.splice(i, 1);
      }
    }

    // Step v8.0 Pastel Gacha Capsule Rainbow Rings (#206 wardrobe:gachaUnlocked!)
    for (let i = gachaCapsules.length - 1; i >= 0; i--) {
      const gc = gachaCapsules[i];
      gc.life += dt;
      if (gc.life >= gc.maxLife) {
        gachaCapsules.splice(i, 1);
      }
    }

    // Step v12.0 Look-Code Aurora Star-Rings & Sanctuary Tea-Party Ginkgo×Sakura Shower (#274!)
    for (let i = auroraRings.length - 1; i >= 0; i--) {
      const ar = auroraRings[i];
      ar.life += dt;
      if (ar.life >= ar.maxLife) {
        auroraRings.splice(i, 1);
      }
    }

    if (teaPartyBlossomSec > 0) {
      teaPartyBlossomSec = Math.max(0, teaPartyBlossomSec - dt);
      teaPartyShowerAcc += dt;
      if (teaPartyShowerAcc >= 0.055) {
        teaPartyShowerAcc = 0;
        const GINKGO_SAKURA = ['#fde047', '#fbbf24', '#fbcfe8', '#f9a8d4', '#fef08a', '#fda4af'];
        for (let b = 0; b < 3; b++) {
          const isGinkgo = b % 2 === 0;
          spawnParticle({
            mapId,
            shape: isGinkgo ? 'ginkgo' : 'petal',
            x: rand(0.06, 0.94) * W,
            y: rand(-0.04, 0.16) * H,
            vx: rand(-22, 34),
            vy: rand(34, 68),
            size: isGinkgo ? rand(5.2, 8.4) : rand(4.6, 7.6),
            endSize: isGinkgo ? rand(4.0, 6.6) : rand(3.6, 6.0),
            maxAlpha: rand(0.84, 1.0),
            maxLife: rand(3.4, 5.8),
            color: GINKGO_SAKURA[(b + ((clockSec * 10) | 0)) % GINKGO_SAKURA.length],
            blend: 'lighter',
            rot: rand(0, TWO_PI),
            vRot: rand(-2.6, 2.6),
            swayAmp: rand(18, 34),
            freq: rand(1.5, 2.8),
          });
        }
      }
    } else {
      teaPartyShowerAcc = 0;
    }

    // Step v9.0 Xiaodu 45s Grand World Tour Warm Stardust Guiding Trail (#223!)
    const eng = global.DioramaEngine;
    const engineTourOn = Boolean(eng && typeof eng.isTourActive === 'function' && eng.isTourActive());
    if (tourTrailHoldSec > 0) {
      tourTrailHoldSec = Math.max(0, tourTrailHoldSec - dt);
    }
    if (engineTourOn || tourTrailHoldSec > 0) {
      tourFootstepAcc += dt;
      if (tourFootstepAcc >= 0.065) {
        tourFootstepAcc = 0;
        const px = (st && st.playerPos && Number.isFinite(st.playerPos.x) ? st.playerPos.x : 0.50) * W;
        const py = (st && st.playerPos && Number.isFinite(st.playerPos.y) ? st.playerPos.y : 0.55) * H;
        for (let k = 0; k < 2; k++) {
          spawnParticle({
            mapId,
            shape: k === 0 ? 'star' : 'orb',
            x: px + rand(-18, 18),
            y: py - 6 + rand(-10, 8),
            vx: rand(-14, 14),
            vy: rand(-30, -10),
            size: k === 0 ? rand(3.2, 5.4) : rand(2.6, 4.4),
            endSize: 1.0,
            maxAlpha: rand(0.76, 0.98),
            maxLife: rand(0.85, 1.55),
            color: pick(['#fde047', '#fffbeb', '#6ee7b7', '#fbcfe8', '#7dd3fc']),
            blend: 'lighter',
            swayAmp: 8,
            freq: 2.8,
            vRot: rand(-2.5, 2.5),
          });
        }
      }
    } else {
      tourFootstepAcc = 0;
    }

    // Step v16.0 Ghibli Micro-Ecological Walking Footsteps & Water-Mirror Ripples (#332!)
    if (st && st.playerPos && Number.isFinite(st.playerPos.x) && Number.isFinite(st.playerPos.y)) {
      const curPx = st.playerPos.x;
      const curPy = st.playerPos.y;
      const seated = Boolean(mapId === 'studio' && st.seatedAtDesk);
      if (walkTracker.mapId !== mapId || walkTracker.px < 0) {
        walkTracker.mapId = mapId;
        walkTracker.px = curPx;
        walkTracker.py = curPy;
        walkTracker.acc = 0;
      } else {
        const dx = curPx - walkTracker.px;
        const dy = curPy - walkTracker.py;
        const stepDist = Math.hypot(dx, dy);
        walkTracker.px = curPx;
        walkTracker.py = curPy;
        walkTracker.acc += dt;
        if (!seated && stepDist > 0.0012 && stepDist < 0.14 && walkTracker.acc >= 0.115) {
          walkTracker.acc = 0;
          spawnFootstepPuff(curPx, curPy + 0.012, { mapId, actor: 'player' });
          const dirX = stepDist > 0.0001 ? dx / stepDist : 1;
          const dirY = stepDist > 0.0001 ? dy / stepDist : 0;
          spawnFootstepPuff(
            clamp(curPx - dirX * 0.036, 0.04, 0.96),
            clamp(curPy - dirY * 0.024 + 0.014, 0.06, 0.96),
            { mapId, actor: 'pet', scale: 0.78 }
          );
        }
      }
    }
  }

  function ensureAutoUpdated(dt, mapId, st) {
    const nowMs = global.performance ? global.performance.now() : Date.now();
    if (nowMs - lastUpdateStamp > 8) {
      update(dt || 0.016, mapId, st);
    }
  }

  // =========================================================================
  // 5. UNDERLAY GROUND RENDERING (Below Characters, Trees & Buildings)
  // =========================================================================
  function renderUnderlay(ctx, wArg, hArg, mapIdArg, tArg, dtArg) {
    if (!ctx) return;
    const W = wArg || getActiveWorldW();
    const H = hArg || getActiveWorldH();
    syncWorldDims(W, H);
    const ds = getDS();
    const st = getState();
    const mapId = mapIdArg || (st && st.currentMap) || currentScene;
    const t = Number.isFinite(tArg) ? tArg : clockSec;
    ensureAutoUpdated(dtArg, mapId, st);

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (mapId === 'studio') {
      // 4 Clean Cardinal Portal Floor Vortex Rings (Cached getGlowStamp — Zero per-frame radial gradient!)
      ctx.globalCompositeOperation = 'lighter';
      const portals = getStudioPortalAnchors(ds);
      portals.forEach((pt, idx) => {
        const px = pt.x * W;
        const py = pt.y * H;
        const pulse = 0.86 + Math.sin(t * 3.1 + idx) * 0.14;

        if (pt.kind === 'royal') {
          // South Gate (0.500, 0.905) -> Royal Gold & Warm Crimson Palace Arch Glow!
          drawSoftGlowEllipse(ctx, px, py + 2, pt.rx * 1.72 * pulse, pt.ry * 1.68 * pulse, 'rgb(225, 29, 72)', 0.32, false);
          drawSoftGlowEllipse(ctx, px, py - 2, pt.rx * 1.32 * pulse, pt.ry * 1.35 * pulse, 'rgb(251, 191, 36)', 0.46, true);
          drawSoftGlowEllipse(ctx, px - pt.rx * 1.15, py + 4, 24 * pulse, 14 * pulse, 'rgb(251, 191, 36)', 0.28, true);
          drawSoftGlowEllipse(ctx, px + pt.rx * 1.15, py + 4, 24 * pulse, 14 * pulse, 'rgb(251, 191, 36)', 0.28, true);

          ctx.save();
          ctx.translate(px, py);
          ctx.scale(1, pt.ry / pt.rx);
          ctx.rotate(t * 0.95);
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.82)';
          ctx.lineWidth = 1.9;
          ctx.setLineDash([8, 5]);
          ctx.beginPath();
          ctx.arc(0, 0, pt.rx * 0.96, 0, TWO_PI);
          ctx.stroke();

          ctx.rotate(-t * 1.85);
          ctx.strokeStyle = 'rgba(251, 113, 133, 0.62)';
          ctx.lineWidth = 1.3;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.arc(0, 0, pt.rx * 0.74, 0, TWO_PI);
          ctx.stroke();
          ctx.restore();
        } else {
          drawSoftGlowEllipse(ctx, px, py, pt.rx * 1.45 * pulse, pt.ry * 1.45 * pulse, pt.c1, 0.38);

          // Rotating arcane dashed ellipse
          ctx.save();
          ctx.translate(px, py);
          ctx.scale(1, pt.ry / pt.rx);
          ctx.rotate(t * (idx % 2 === 0 ? 1.1 : -1.1));
          ctx.strokeStyle = pt.c1 + '88';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([7, 5]);
          ctx.beginPath();
          ctx.arc(0, 0, pt.rx * 0.92, 0, TWO_PI);
          ctx.stroke();
          ctx.restore();
        }
      });

      // Subtle purple illusion aura under Decoy in Studio when Astral is active
      if (st && st.astral && st.decoy && st.decoy.active && st.decoy.mapId === 'studio') {
        drawSoftGlowEllipse(ctx, st.decoy.x * W, st.decoy.y * H, 34, 17, 'rgb(192, 132, 252)', 0.42);
      }

      // Dual-Monitor Cyan/Warm Ambient Screen Glow over active coding desks (Cached offscreen glow stamps — 0 gradients/frame!)
      const eng = global.DioramaEngine;
      const cws = (eng && typeof eng.getCoworkersRef === 'function')
        ? eng.getCoworkersRef()
        : ((eng && typeof eng.getCoworkers === 'function') ? eng.getCoworkers() : null);
      if (cws && cws.length > 0) {
        for (let ci = 0; ci < cws.length; ci++) {
          const cw = cws[ci];
          if (!cw || cw.state === 'idle') continue;
          const mx = cw.x * W;
          const my = (cw.y - 0.022) * H;
          const flk = 0.11 + Math.sin(t * 3.4 + ci * 1.7) * 0.025;
          drawSoftGlowEllipse(ctx, mx - 9, my + 2, 24, 14, 'rgb(56, 189, 248)', flk);
          drawSoftGlowEllipse(ctx, mx + 9, my + 2, 22, 13, 'rgb(251, 191, 36)', flk * 0.88);
        }
      }

      // v5.0 D-08 Personal Desk Cozy Todo-Pad & Hot-Coffee Lamp Warm Breathing Glow (#155!)
      const d08 = getPlayerDeskAnchor(st, ds);
      if (d08) {
        const todoItems = Array.isArray(st && st.deskTodos)
          ? st.deskTodos
          : (st && st.deskTodos && Array.isArray(st.deskTodos.items) ? st.deskTodos.items : []);
        const hasTodos = todoItems.length > 0;
        const dx = d08.x * W;
        const dy = (d08.y - 0.020) * H;
        const pulse = (hasTodos ? 0.24 : 0.18) + Math.sin(t * 2.35) * 0.06;
        drawSoftGlowEllipse(ctx, dx, dy, 44, 24, 'rgb(251, 191, 36)', pulse, true);
      }

      // Golden Morning Lucky Blind-Box Shimmer Halo on player's own desk when unopened!
      if (st && st.daily && !st.daily.blindboxOpened && ds && Array.isArray(ds.STUDIO_DESKS)) {
        const myDesk = ds.STUDIO_DESKS[st.deskIndex] || ds.STUDIO_DESKS[0];
        if (myDesk) {
          const bx = (myDesk.x + 0.020) * W;
          const by = (myDesk.y - 0.018) * H;
          const gp = 0.28 + Math.sin(t * 4.2) * 0.10;
          drawSoftGlowEllipse(ctx, bx, by, 32, 18, 'rgb(253, 224, 71)', gp, true);
        }
      }
    } else if (mapId === 'sanctuary') {
      const aw = ANCHORS.sanctuary.altarWaterCenter;
      const mode = (st && st.treeMode) || 'thriving';
      const ax = aw.x * W;
      const ay = aw.y * H;

      ctx.globalCompositeOperation = 'lighter';

      // Concentric Water-Mirror Altar & Lotus Pond Shimmering Ripples
      for (let i = 0; i < waterRipples.length; i++) {
        const rp = waterRipples[i];
        const a = (1 - rp.r) * rp.alpha * 0.65;
        if (a <= 0.01) continue;
        ctx.strokeStyle = `rgba(${rp.color}, ${a.toFixed(3)})`;
        ctx.lineWidth = rp.width;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.maxRx * rp.r, rp.maxRy * rp.r, 0, 0, TWO_PI);
        ctx.stroke();
      }

      // Mirror Pool Heart Glow (adapts gently to World Tree vitals, cached getRadialGlowStamp — zero per-frame createRadialGradient!)
      const heartRgb =
        (mode === 'overtime' || mode === 'composite') ? '251, 191, 36' :
        mode === 'petrified' ? '125, 211, 252' :
        mode === 'foggy' ? '168, 85, 247' :
        mode === 'night' ? '56, 189, 248' : '52, 211, 153';
      const breath = 0.22 + Math.sin(t * 2.1) * 0.07;
      drawSoftGlowEllipse(ctx, ax, ay + 14, aw.innerRx * W * 1.15, aw.innerRy * H * 1.15, `rgb(${heartRgb})`, breath, false);

      // Petrified ground frost crystal ring on the altar
      if (mode === 'petrified') {
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.42)';
        ctx.lineWidth = 2;
        for (let k = 0; k < 6; k++) {
          const ang = (k / 6) * TWO_PI + t * 0.08;
          const rx = ax + Math.cos(ang) * aw.innerRx * W * 0.78;
          const ry = ay + 18 + Math.sin(ang) * aw.innerRy * H * 0.78;
          drawIceCrystal(ctx, rx, ry, 10, ang, 'rgba(224, 242, 254, 0.55)');
        }
      }
    } else if (mapId === 'workshop') {
      ctx.globalCompositeOperation = 'lighter';

      // Warm Blacksmith Forge Hearth Breathing Floor Glow (Cached getGlowStamp!)
      const fc = ANCHORS.workshop.forgeCoals;
      const fx = fc.x * W;
      const fy = (fc.y + 0.03) * H;
      const flicker = 0.34 + Math.sin(t * 9.5) * 0.06 + Math.cos(t * 14.2) * 0.04;
      drawSoftGlowEllipse(ctx, fx, fy, 112, 112, 'rgb(251, 146, 60)', flicker, true);

      // Warm Amber Caravan-Lantern Floor Glow near 跨部门游走商人 (0.55, 0.50)!
      const wm = ANCHORS.workshop.wanderingMerchant;
      const wmPulse = 0.88 + Math.sin(t * 2.9) * 0.12;
      drawSoftGlowEllipse(ctx, wm.x * W, (wm.y + 0.008) * H, 46 * wmPulse, 24 * wmPulse, 'rgb(245, 158, 11)', 0.34, true);

      // Soft Sky-Cyan Portal Mist & Vortex Ring at NE 跨部门串门门 (0.855, 0.285)!
      const ng = ANCHORS.workshop.neCrossDeptGate;
      const ngx = ng.x * W;
      const ngy = ng.y * H;
      const ngPulse = 0.88 + Math.sin(t * 2.5 + 1.1) * 0.12;
      drawSoftGlowEllipse(ctx, ngx, ngy, ng.rx * 1.48 * ngPulse, ng.ry * 1.48 * ngPulse, 'rgb(56, 189, 248)', 0.32, false);
      ctx.save();
      ctx.translate(ngx, ngy);
      ctx.scale(1, ng.ry / ng.rx);
      ctx.rotate(t * 0.85);
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.62)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, ng.rx * 0.90, 0, TWO_PI);
      ctx.stroke();
      ctx.restore();

      // Gentle clear-pond concentric water rings at SE millpond (#134 { x: 0.865, y: 0.755 })
      const wp = ANCHORS.workshop.waterfallLower;
      for (let wr = 0; wr < 2; wr++) {
        const prog = ((t * 0.38 + wr * 0.5) % 1);
        const alphaR = Math.sin(prog * Math.PI) * 0.32;
        ctx.strokeStyle = `rgba(186, 230, 253, ${alphaR.toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(wp.x * W, wp.y * H, 12 + prog * 46, 6 + prog * 22, 0, 0, TWO_PI);
        ctx.stroke();
      }

      // Flowing Golden Electric Resonance Beams (+20% Adjacency Synergy!)
      if (ds && typeof ds.getActiveSynergyLinks === 'function') {
        const pads = ds.WORKSHOP_PADS || [];
        const { links } = ds.getActiveSynergyLinks();
        for (let l = 0; l < links.length; l++) {
          const [i, j] = links[l];
          const p1 = pads[i];
          const p2 = pads[j];
          if (!p1 || !p2) continue;
          drawGoldenResonanceBeam(
            ctx,
            p1.x * W, (p1.y + 0.015) * H,
            p2.x * W, (p2.y + 0.015) * H,
            t,
            l
          );
        }
      }
    } else if (mapId === 'palace') {
      // Majestic Royal Gold & Warm Crimson Velvet Hallway & South Return Arch (0.500, 0.865)!
      ctx.globalCompositeOperation = 'lighter';
      const pa = ANCHORS.palace;
      const pulse = 0.88 + Math.sin(t * 2.6) * 0.12;
      drawSoftGlowEllipse(ctx, pa.conciergeDesk.x * W, (pa.conciergeDesk.y + 0.055) * H, 78 * pulse, 36 * pulse, 'rgb(251, 191, 36)', 0.24, true);
      drawSoftGlowEllipse(ctx, pa.royalCarpetCenter.x * W, pa.royalCarpetCenter.y * H, 96, 52, 'rgb(225, 29, 72)', 0.16, false);

      const arch = pa.southReturnArch;
      const ax = arch.x * W;
      const ay = arch.y * H;
      drawSoftGlowEllipse(ctx, ax, ay + 2, arch.rx * 1.60 * pulse, arch.ry * 1.55 * pulse, 'rgb(225, 29, 72)', 0.28, false);
      drawSoftGlowEllipse(ctx, ax, ay - 2, arch.rx * 1.25 * pulse, arch.ry * 1.25 * pulse, 'rgb(251, 191, 36)', 0.42, true);
      ctx.save();
      ctx.translate(ax, ay);
      ctx.scale(1, arch.ry / arch.rx);
      ctx.rotate(-t * 0.9);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.78)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, arch.rx * 0.92, 0, TWO_PI);
      ctx.stroke();
      ctx.restore();
    } else if (mapId === 'gallery') {
      // Sunlit Cyan-Gold Holographic Dais & South Return Arch in Knowledge Gallery (`gallery`)
      ctx.globalCompositeOperation = 'lighter';
      const ga = ANCHORS.gallery;
      const pulse = 0.88 + Math.sin(t * 2.4) * 0.12;
      drawSoftGlowEllipse(ctx, ga.curatorPodium.x * W, (ga.curatorPodium.y + 0.04) * H, 84 * pulse, 36 * pulse, 'rgb(56, 189, 248)', 0.22, true);
      drawSoftGlowEllipse(ctx, ga.curatorPodium.x * W, (ga.curatorPodium.y + 0.04) * H, 54 * pulse, 24 * pulse, 'rgb(251, 191, 36)', 0.28, true);

      const arch = ga.southReturnArch;
      const ax = arch.x * W;
      const ay = arch.y * H;
      drawSoftGlowEllipse(ctx, ax, ay, arch.rx * 1.45 * pulse, arch.ry * 1.45 * pulse, 'rgb(56, 189, 248)', 0.32, false);
      drawSoftGlowEllipse(ctx, ax, ay - 2, arch.rx * 1.15 * pulse, arch.ry * 1.15 * pulse, 'rgb(251, 191, 36)', 0.36, true);
      ctx.save();
      ctx.translate(ax, ay);
      ctx.scale(1, arch.ry / arch.rx);
      ctx.rotate(t * 0.9);
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.78)';
      ctx.lineWidth = 1.7;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, arch.rx * 0.92, 0, TWO_PI);
      ctx.stroke();
      ctx.restore();
    } else if (mapId === 'lighthouse') {
      // Sea-foam surge rings along the dark cliffs
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < waterRipples.length; i++) {
        const rp = waterRipples[i];
        const a = (1 - rp.r) * 0.36;
        ctx.strokeStyle = `rgba(${rp.color}, ${a.toFixed(3)})`;
        ctx.lineWidth = rp.width;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.maxRx * rp.r, rp.maxRy * rp.r, 0, 0, TWO_PI);
        ctx.stroke();
      }
    } else if (mapId === 'neighbor') {
      // Soft department-signature floor aura around the garden fruit planters (Cached getRadialGlowStamp!)
      ctx.globalCompositeOperation = 'lighter';
      const dTheme = getActiveNeighborTheme(st);
      const spots = dTheme.planterSpots || (ds && ds.MAPS && ds.MAPS.neighbor && ds.MAPS.neighbor.overflowSpots) || ANCHORS.neighbor.fruitPlanters;
      spots.forEach((sp, si) => {
        const sx = sp.x * W;
        const sy = (sp.y + 0.015) * H;
        const p = 0.16 + Math.sin(t * 2.5 + si) * 0.05;
        drawSoftGlowEllipse(ctx, sx, sy, 52, 28, `rgb(${dTheme.washRgb})`, p, false);
      });
    }

    ctx.restore();
  }

  // =========================================================================
  // 6. OVERLAY ATMOSPHERIC & VOLUMETRIC RENDERING (Above Sprites, Below UI)
  // =========================================================================
  function renderOverlay(ctx, wArg, hArg, mapIdArg, tArg, dtArg) {
    if (!ctx) return;
    const W = wArg || getActiveWorldW();
    const H = hArg || getActiveWorldH();
    syncWorldDims(W, H);
    const ds = getDS();
    const st = getState();
    const mapId = mapIdArg || (st && st.currentMap) || currentScene;
    const t = Number.isFinite(tArg) ? tArg : clockSec;
    ensureAutoUpdated(dtArg, mapId, st);

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // A. Scene-Specific Pre-Particle Volumetric Light Beams (`screen`)
    if (mapId === 'studio') {
      drawSunbeams(ctx, W, H, ANCHORS.studio.godRays, t);
      drawLanternHalos(ctx, W, H, ANCHORS.studio.kopitiamLamps, [251, 191, 36], 34, t);
      // South Gate (0.500, 0.905) Royal Gold & Warm Crimson Palace Arch Lanterns & Crown Halo!
      drawLanternHalos(ctx, W, H, ANCHORS.studio.southLanterns, [251, 191, 36], 42, t);
      drawLanternHalos(ctx, W, H, ANCHORS.studio.southLanterns, [225, 29, 72], 28, t + 0.9);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawSoftGlowEllipse(ctx, 0.500 * W, 0.896 * H, 48, 22, 'rgb(251, 191, 36)', 0.20 + Math.sin(t * 2.8) * 0.04, true);
      ctx.restore();
    } else if (mapId === 'sanctuary') {
      drawSanctuaryAtmosphere(ctx, W, H, st, t);
      drawLanternHalos(ctx, W, H, ANCHORS.sanctuary.fluoritePillars, [103, 232, 249], 36, t);
    } else if (mapId === 'workshop') {
      drawSunbeams(ctx, W, H, ANCHORS.workshop.sunRays, t);
      // Warm Amber Caravan-Lantern Halo above 跨部门游走商人 (0.55, 0.50) + Soft Sky-Cyan Mist at NE Gate (0.855, 0.285)!
      const wm = ANCHORS.workshop.wanderingMerchant;
      const ng = ANCHORS.workshop.neCrossDeptGate;
      drawLanternHalos(ctx, W, H, [{ x: wm.x, y: wm.y - 0.024 }], [245, 158, 11], 40, t);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawSoftGlowEllipse(ctx, ng.x * W, ng.y * H, 46, 26, 'rgb(125, 211, 252)', 0.18 + Math.sin(t * 2.1) * 0.04, false);
      ctx.restore();
    } else if (mapId === 'lighthouse') {
      drawLanternHalos(ctx, W, H, ANCHORS.lighthouse.bridgeLamps, [251, 191, 36], 38, t);
    } else if (mapId === 'palace') {
      drawLanternHalos(ctx, W, H, ANCHORS.palace.chandeliers, [253, 224, 71], 46, t);
      drawSunbeams(ctx, W, H, ANCHORS.palace.sunRays, t);
    } else if (mapId === 'neighbor') {
      // 6 Distinct Department Color-Temperature + Day/Night Firefly Ecology (Zero Milky Full-Screen Haze!)
      const dTheme = getActiveNeighborTheme(st);
      const nightShield = isNeighborNightShieldActive(st, ds);
      const deptRays = nightShield
        ? [
            { x0: 0.08, y0: 0.00, w0: 0.09, x1: 0.40, y1: 0.52, w1: 0.18, col: [216, 180, 254], alpha: 0.06 },
            { x0: 0.64, y0: 0.00, w0: 0.08, x1: 0.52, y1: 0.48, w1: 0.17, col: [110, 231, 183], alpha: 0.055 },
          ]
        : [
            { x0: 0.04, y0: 0.00, w0: 0.08, x1: 0.34, y1: 0.46, w1: 0.16, col: dTheme.rayCol, alpha: 0.05 },
            { x0: 0.24, y0: 0.00, w0: 0.07, x1: 0.50, y1: 0.42, w1: 0.14, col: dTheme.rayCol2, alpha: 0.04 },
          ];
      drawSunbeams(ctx, W, H, deptRays, t);
      if (dTheme.focalHalos && dTheme.focalHalos.length) {
        drawLanternHalos(ctx, W, H, dTheme.focalHalos, nightShield ? [167, 243, 208] : (dTheme.haloRgb || [253, 224, 71]), dTheme.haloRadius || 42, t);
      }
    }

    // B. Render Pooled Active Particles with Camera Viewport Frustum Culling!
    const camB = (global.DioramaEngine && typeof global.DioramaEngine.getCameraBounds === 'function')
      ? global.DioramaEngine.getCameraBounds()
      : null;
    const cullPad = 60;
    const cMinX = camB ? (camB.minX - cullPad) : -Infinity;
    const cMaxX = camB ? (camB.maxX + cullPad) : Infinity;
    const cMinY = camB ? (camB.minY - cullPad) : -Infinity;
    const cMaxY = camB ? (camB.maxY + cullPad) : Infinity;

    let currentBlend = '';
    for (let i = 0; i < POOL_CAPACITY; i++) {
      const p = pool[i];
      if (!p.active || p.mapId !== mapId || p.alpha <= 0.01) continue;
      if (p.x < cMinX || p.x > cMaxX || p.y < cMinY || p.y > cMaxY) continue;

      if (p.blend !== currentBlend) {
        currentBlend = p.blend;
        ctx.globalCompositeOperation = currentBlend;
      }

      const u = p.life / p.maxLife;
      const sz = p.size + (p.endSize - p.size) * u;
      let a = currentBlend === 'lighter' ? p.alpha * 0.76 : p.alpha;

      // Dynamic cone illumination in Lighthouse: mist & air motes inside the sweeping beam flare brightly!
      let drawCol = p.color;
      if (p.coneSensitive && mapId === 'lighthouse') {
        const angToMote = Math.atan2(p.y - beamState.oy, p.x - beamState.ox);
        let diff = angToMote - beamState.angle;
        while (diff > Math.PI) diff -= TWO_PI;
        while (diff < -Math.PI) diff += TWO_PI;
        const absDiff = Math.abs(diff);
        if (absDiff < beamState.halfSpread * 1.25) {
          const boost = 1 - absDiff / (beamState.halfSpread * 1.25);
          a = Math.min(1, a * (1 + boost * 1.85));
          if (p.shape !== 'fog') {
            drawCol = beamState.isLiveBp ? '#a7f3d0' : '#fef08a';
          }
        }
      }

      drawSingleParticle(ctx, p, sz, a, drawCol, t);
    }

    // C. Post-Particle Volumetric Wonders (Reset globalAlpha to 1.0 after particle loop!)
    ctx.globalAlpha = 1.0;
    ctx.globalCompositeOperation = 'lighter';

    if (mapId === 'lighthouse') {
      drawLighthouseVolumetricCone(ctx, W, H, t, st);
    } else if (mapId === 'sanctuary') {
      const mode = (st && st.treeMode) || 'thriving';
      if (mode === 'night') {
        drawSanctuaryStarShieldDome(ctx, W, H, t);
      }
    }

    // Soft Cream-Gold Polaroid OOTD Shutter Flash Bloom (#155 v5.0 — Cached getRadialGlowStamp!)
    if (snapshotFlash.alpha > 0.005) {
      const fx = snapshotFlash.x * W;
      const fy = snapshotFlash.y * H;
      const fr = Math.hypot(W, H) * 0.48;
      drawSoftGlowEllipse(ctx, fx, fy, fr, fr, 'rgb(253, 230, 138)', snapshotFlash.alpha * 0.85, true);
    }

    // v6.0 Golden Achievement Medal Star-Rings (#172 'achievement:unlocked'!)
    if (achievementRings.length > 0) {
      for (let i = 0; i < achievementRings.length; i++) {
        const ar = achievementRings[i];
        const u = clamp(ar.life / ar.maxLife, 0, 1);
        const ease = 1 - Math.pow(1 - u, 3);
        const fade = u < 0.22 ? (u / 0.22) : Math.pow(1 - (u - 0.22) / 0.78, 1.35);
        const cx = ar.nx * W;
        const cy = ar.ny * H;
        const rad = 16 + ease * 82;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        drawSoftGlowEllipse(ctx, cx, cy, rad * 1.25, rad * 1.25, 'rgb(253, 224, 71)', fade * 0.34, true);

        ctx.strokeStyle = `rgba(253, 224, 71, ${(fade * 0.88).toFixed(3)})`;
        ctx.lineWidth = 2.6 * (1 - u * 0.45);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rad, rad * 0.64, 0, 0, TWO_PI);
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 251, 235, ${(fade * 0.62).toFixed(3)})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rad * 0.82, rad * 0.52, 0, 0, TWO_PI);
        ctx.stroke();

        ctx.globalAlpha = clamp(fade, 0, 1);
        for (let k = 0; k < 8; k++) {
          const ang = (k / 8) * TWO_PI + u * 2.1;
          const sx = cx + Math.cos(ang) * rad;
          const sy = cy + Math.sin(ang) * rad * 0.64;
          drawFourPointStar(ctx, sx, sy, (k % 2 === 0 ? 6.4 : 4.6) * (1 - u * 0.3), ang * 0.5, k % 2 === 0 ? '#fffbeb' : '#fde047');
        }
        ctx.restore();
      }
    }

    // v8.0 Pastel Rainbow Gacha Capsule Pop Rings (#206 'wardrobe:gachaUnlocked'!)
    if (gachaCapsules.length > 0) {
      const GACHA_RING_COLS = ['#f472b6', '#fde047', '#38bdf8', '#c084fc', '#34d399', '#fb7185'];
      for (let i = 0; i < gachaCapsules.length; i++) {
        const gc = gachaCapsules[i];
        const u = clamp(gc.life / gc.maxLife, 0, 1);
        const ease = 1 - Math.pow(1 - u, 3);
        const fade = u < 0.20 ? (u / 0.20) : Math.pow(1 - (u - 0.20) / 0.80, 1.3);
        const cx = gc.nx * W;
        const cy = gc.ny * H;
        const rad = 18 + ease * 92;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        drawSoftGlowEllipse(ctx, cx, cy, rad * 1.2, rad * 1.2, 'rgb(244, 114, 182)', fade * 0.42, true);

        ctx.strokeStyle = `rgba(251, 207, 232, ${(fade * 0.85).toFixed(3)})`;
        ctx.lineWidth = 2.4 * (1 - u * 0.4);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rad, rad * 0.68, 0, 0, TWO_PI);
        ctx.stroke();

        ctx.globalAlpha = clamp(fade, 0, 1);
        for (let k = 0; k < 6; k++) {
          const ang = (k / 6) * TWO_PI - u * 2.4;
          const sx = cx + Math.cos(ang) * rad;
          const sy = cy + Math.sin(ang) * rad * 0.68;
          drawFourPointStar(ctx, sx, sy, 6.2 * (1 - u * 0.25), ang, GACHA_RING_COLS[k % GACHA_RING_COLS.length]);
        }
        ctx.restore();
      }
    }

    // v12.0 Look-Code Aurora Borealis Star-Rings (#274 'wardrobe:lookCodeApplied'!)
    if (auroraRings.length > 0) {
      const AURORA_COLS = ['#2dd4bf', '#38bdf8', '#c084fc', '#f472b6', '#fde047', '#a7f3d0'];
      for (let i = 0; i < auroraRings.length; i++) {
        const ar = auroraRings[i];
        const u = clamp(ar.life / ar.maxLife, 0, 1);
        const ease = 1 - Math.pow(1 - u, 3);
        const fade = u < 0.18 ? (u / 0.18) : Math.pow(1 - (u - 0.18) / 0.82, 1.3);
        const cx = ar.nx * W;
        const cy = ar.ny * H;
        const rad = 20 + ease * 96;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        drawSoftGlowEllipse(ctx, cx, cy, rad * 1.25, rad * 1.25, 'rgb(56, 189, 248)', fade * 0.36, true);

        const lg = getCachedLinearGrad(ctx, `aurora|${Math.round(cx)}|${Math.round(cy)}|${Math.round(rad)}`, cx - rad, cy, cx + rad, cy, [
          [0, 'rgba(45, 212, 191, 1)'],
          [0.5, 'rgba(192, 132, 252, 1)'],
          [1, 'rgba(244, 114, 182, 1)'],
        ]);
        ctx.strokeStyle = lg;
        ctx.globalAlpha = clamp(fade * 0.90, 0, 1);
        ctx.lineWidth = 2.6 * (1 - u * 0.4);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rad, rad * 0.65, 0, 0, TWO_PI);
        ctx.stroke();

        ctx.globalAlpha = clamp(fade, 0, 1);
        for (let k = 0; k < 10; k++) {
          const ang = (k / 10) * TWO_PI + u * 2.6;
          const sx = cx + Math.cos(ang) * rad;
          const sy = cy + Math.sin(ang) * rad * 0.65;
          drawFourPointStar(ctx, sx, sy, (k % 2 === 0 ? 6.6 : 4.4) * (1 - u * 0.25), ang * 0.6, AURORA_COLS[k % AURORA_COLS.length]);
        }
        ctx.restore();
      }
    }

    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1.0;
    ctx.restore();
  }

  // Pre-baked 64x64 Radial Glow Stamp & Linear Gradient Caches
  const linearGradCache = new Map();
  let linearGradCtx = null;
  function getCachedLinearGrad(ctx, key, x0, y0, x1, y1, stops) {
    if (linearGradCtx !== ctx) {
      linearGradCache.clear();
      linearGradCtx = ctx;
    }
    const hit = linearGradCache.get(key);
    if (hit) return hit;
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    for (let i = 0; i < stops.length; i++) {
      g.addColorStop(stops[i][0], stops[i][1]);
    }
    if (linearGradCache.size >= 64) linearGradCache.clear();
    linearGradCache.set(key, g);
    return g;
  }

  const glowStampCache = new Map();
  let domeShellStampCache = null;
  function getRadialGlowStamp(colorStr, withWarmCore = false) {
    const key = `${colorStr}|${withWarmCore ? 1 : 0}`;
    const hit = glowStampCache.get(key);
    if (hit !== undefined) return hit;
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const gctx = c.getContext('2d');
    if (!gctx) return null;
    const g = gctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    if (withWarmCore) {
      g.addColorStop(0, 'rgba(255, 251, 235, 1)');
      g.addColorStop(0.42, colorStr);
      g.addColorStop(1, 'rgba(0,0,0,0)');
    } else {
      g.addColorStop(0, colorStr);
      g.addColorStop(1, 'rgba(0,0,0,0)');
    }
    gctx.fillStyle = g;
    gctx.fillRect(0, 0, 64, 64);
    if (glowStampCache.size >= 64) glowStampCache.clear();
    glowStampCache.set(key, c);
    return c;
  }
  const getGlowStamp = getRadialGlowStamp;

  function getDomeShellStamp() {
    if (domeShellStampCache !== null) return domeShellStampCache;
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const gctx = c.getContext('2d');
    if (!gctx) return null;
    const dg = gctx.createRadialGradient(64, 52, 10, 64, 64, 64);
    dg.addColorStop(0, 'rgba(56, 189, 248, 0.04)');
    dg.addColorStop(0.62, 'rgba(99, 102, 241, 0.12)');
    dg.addColorStop(0.88, 'rgba(56, 189, 248, 0.26)');
    dg.addColorStop(0.97, 'rgba(224, 242, 254, 0.40)');
    dg.addColorStop(1, 'rgba(253, 224, 71, 0)');
    gctx.fillStyle = dg;
    gctx.fillRect(0, 0, 128, 128);
    domeShellStampCache = c;
    return c;
  }

  function drawSoftGlowEllipse(ctx, cx, cy, rx, ry, colorStr, alpha, warmCore = false) {
    if (alpha <= 0.004) return;
    const stamp = getRadialGlowStamp(colorStr, warmCore);
    if (!stamp) return;
    const prevAlpha = ctx.globalAlpha;
    const blendTone = ctx.globalCompositeOperation === 'lighter' ? 0.75 : 1.0;
    ctx.globalAlpha = prevAlpha * clamp(alpha * blendTone, 0, 1);
    ctx.drawImage(stamp, cx - rx, cy - ry, rx * 2, ry * 2);
    ctx.globalAlpha = prevAlpha;
  }

  // =========================================================================
  // 7. SPECIALIZED PROCEDURAL SHADERS / CANVAS ARTISAN RENDERERS
  // =========================================================================
  function drawSingleParticle(ctx, p, sz, alpha, col, t) {
    ctx.globalAlpha = clamp(alpha, 0, 1);

    switch (p.shape) {
      case 'code_bit': {
        // Silky anti-aliased rounded pearl / soft pill above coding keyboards (ZERO sharp squares!)
        ctx.fillStyle = col;
        const r = Math.max(1.2, sz * 0.72);
        ctx.beginPath();
        if (((p.phase * 10) | 0) % 2 === 0 && typeof ctx.roundRect === 'function') {
          ctx.roundRect(p.x - r * 1.35, p.y - r * 0.65, r * 2.7, r * 1.3, r);
        } else {
          ctx.arc(p.x, p.y, r, 0, TWO_PI);
        }
        ctx.fill();
        break;
      }

      case 'pixel': {
        // Upgraded in v4.0 to silky anti-aliased water-pearl droplet (ZERO jagged pixel squares!)
        const r = Math.max(1.2, sz * 0.58);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, TWO_PI);
        ctx.fill();
        if (r > 1.8) {
          ctx.globalAlpha = clamp(alpha * 0.55, 0, 1);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(p.x - r * 0.26, p.y - r * 0.26, r * 0.36, 0, TWO_PI);
          ctx.fill();
        }
        break;
      }

      case 'bubble': {
        // Iridescent pastel soap/crystal-dew bubble with crescent specular highlight!
        const br = Math.max(2.4, sz);
        ctx.globalAlpha = clamp(alpha * 0.26, 0, 1);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(p.x, p.y, br, 0, TWO_PI);
        ctx.fill();

        ctx.globalAlpha = clamp(alpha * 0.82, 0, 1);
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(p.x, p.y, br, 0, TWO_PI);
        ctx.stroke();

        ctx.globalAlpha = clamp(alpha * 0.92, 0, 1);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.15;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(p.x, p.y, br * 0.66, -Math.PI * 0.82, -Math.PI * 0.32);
        ctx.stroke();
        break;
      }

      case 'glow': {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1.0, sz), 0, TWO_PI);
        ctx.fill();
        if (sz > 2.4) {
          ctx.globalAlpha = clamp(alpha * 0.34, 0, 1);
          ctx.beginPath();
          ctx.arc(p.x, p.y, sz * 2.15, 0, TWO_PI);
          ctx.fill();
        }
        break;
      }

      case 'orb': {
        const pulse = 0.72 + Math.sin(t * p.freq + p.phase) * 0.28;
        ctx.globalAlpha = clamp(alpha * pulse * 0.38, 0, 1);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(p.x, p.y, sz * 2.6, 0, TWO_PI);
        ctx.fill();

        ctx.globalAlpha = clamp(alpha * pulse, 0, 1);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1.3, sz * 0.68), 0, TWO_PI);
        ctx.fill();
        break;
      }

      case 'note': {
        // v11.0 Silky Musical Note (♪) for Friend Teh-Tarik Cup-Clink Toast (#257!)
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.sin(t * (p.freq || 2.6) + p.phase) * 0.24);
        const nr = Math.max(2.6, sz * 0.68);
        ctx.globalAlpha = clamp(alpha * 0.32, 0, 1);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(0, 0, nr * 2.5, 0, TWO_PI);
        ctx.fill();

        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.fillStyle = col;
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(1.5, nr * 0.44);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.ellipse(-nr * 0.32, nr * 0.55, nr * 0.78, nr * 0.56, -0.36, 0, TWO_PI);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(nr * 0.34, nr * 0.42);
        ctx.lineTo(nr * 0.34, -nr * 1.45);
        ctx.quadraticCurveTo(nr * 1.38, -nr * 1.10, nr * 1.05, -nr * 0.22);
        ctx.stroke();
        ctx.restore();
        break;
      }

      case 'spark': {
        const vx = p.orbitRx > 0 ? -Math.sin(p.orbitAng) * 28 : p.vx * 0.055;
        const vy = p.orbitRx > 0 ? Math.cos(p.orbitAng) * 18 : p.vy * 0.055;
        ctx.globalAlpha = clamp(alpha * 0.36, 0, 1);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(p.x, p.y, sz * 1.9, 0, TWO_PI);
        ctx.fill();

        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(1.6, sz * 0.78);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - vx, p.y - vy);
        ctx.stroke();

        ctx.fillStyle = '#fffbeb';
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1.2, sz * 0.44), 0, TWO_PI);
        ctx.fill();
        break;
      }

      case 'star': {
        const tw = 0.65 + Math.sin(t * p.freq * 1.6 + p.phase) * 0.35;
        ctx.globalAlpha = clamp(alpha * tw, 0, 1);
        drawFourPointStar(ctx, p.x, p.y, sz * 1.45, p.rot, col);
        break;
      }

      case 'ice': {
        drawIceCrystal(ctx, p.x, p.y, sz * 1.2, p.rot, col);
        break;
      }

      case 'petal': {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        const tumble = 0.42 + Math.abs(Math.cos(t * p.freq + p.phase)) * 0.58;
        ctx.scale(1, tumble);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(0, -sz);
        ctx.quadraticCurveTo(sz * 0.85, 0, 0, sz);
        ctx.quadraticCurveTo(-sz * 0.85, 0, 0, -sz);
        ctx.fill();
        ctx.restore();
        break;
      }

      case 'ginkgo': {
        // v12.0 Silky Fan-Shaped Golden Ginkgo Leaf for Sanctuary Tea-Party Shower (#274!)
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        const tumble = 0.48 + Math.abs(Math.cos(t * (p.freq || 2.0) + p.phase)) * 0.52;
        ctx.scale(1, tumble);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(0, sz * 0.88);
        ctx.quadraticCurveTo(-sz * 1.15, sz * 0.12, -sz * 0.92, -sz * 0.68);
        ctx.quadraticCurveTo(-sz * 0.32, -sz * 0.95, 0, -sz * 0.48);
        ctx.quadraticCurveTo(sz * 0.32, -sz * 0.95, sz * 0.92, -sz * 0.68);
        ctx.quadraticCurveTo(sz * 1.15, sz * 0.12, 0, sz * 0.88);
        ctx.fill();

        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(1.1, sz * 0.20);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, sz * 0.85);
        ctx.lineTo(0, sz * 1.28);
        ctx.stroke();
        ctx.restore();
        break;
      }

      case 'ribbon': {
        // v8.0 Silky Fluttering Satin Confetti Ribbon Streamer (100% smooth Bezier wave, ZERO sharp corners!)
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        const wave = Math.sin(t * (p.freq || 3.4) + p.phase) * sz * 0.72;
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(2.0, sz * 0.48);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-sz * 1.35, -wave * 0.5);
        ctx.bezierCurveTo(-sz * 0.45, wave, sz * 0.45, -wave, sz * 1.35, wave * 0.5);
        ctx.stroke();
        ctx.restore();
        break;
      }

      case 'dandelion': {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.sin(t * 1.5 + p.phase) * 0.35);
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.15;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, sz * 0.9);
        ctx.quadraticCurveTo(sz * 0.15, sz * 0.2, 0, -sz * 0.3);
        ctx.moveTo(-sz * 0.72, -sz * 0.82);
        ctx.quadraticCurveTo(-sz * 0.25, -sz * 0.42, 0, -sz * 0.25);
        ctx.quadraticCurveTo(sz * 0.25, -sz * 0.42, sz * 0.72, -sz * 0.82);
        ctx.moveTo(0, -sz);
        ctx.lineTo(0, -sz * 0.25);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, sz * 0.9, 1.3, 0, TWO_PI);
        ctx.fill();
        ctx.restore();
        break;
      }

      case 'steam':
      case 'fog': {
        const rad = Math.max(4, p.shape === 'fog' ? sz * 0.72 : sz);
        const effAlpha = p.shape === 'fog' ? clamp(alpha * 0.36, 0, 1) : clamp(alpha * 0.65, 0, 1);
        ctx.globalAlpha = effAlpha;
        const stamp = getGlowStamp(col, false);
        if (stamp) {
          ctx.drawImage(stamp, p.x - rad, p.y - rad, rad * 2, rad * 2);
        } else {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(p.x, p.y, rad * 0.5, 0, TWO_PI);
          ctx.fill();
        }
        break;
      }

      case 'aroma': {
        // v16.0 Silky Curling Cubic-Bezier Coffee & Teh-Tarik Milk Aroma Ribbon (#332!)
        ctx.save();
        ctx.translate(p.x, p.y);
        const curl = Math.sin(t * (p.freq || 2.3) + p.phase) * sz * 0.58;
        ctx.globalAlpha = clamp(alpha * 0.30, 0, 1);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(3.5, sz * 0.95), 0, TWO_PI);
        ctx.fill();

        ctx.globalAlpha = clamp(alpha * 0.85, 0, 1);
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(1.5, sz * 0.28);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, sz * 0.95);
        ctx.bezierCurveTo(-curl, sz * 0.32, curl, -sz * 0.32, -curl * 0.45, -sz * 0.95);
        ctx.stroke();
        ctx.restore();
        break;
      }

      case 'puff': {
        // v16.0 Feather-Soft 3-Lobed Ghibli Footstep Dust Cloudlet (#332!)
        const pr = Math.max(2.2, sz);
        ctx.globalAlpha = clamp(alpha * 0.62, 0, 1);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(p.x, p.y, pr * 0.78, 0, TWO_PI);
        ctx.arc(p.x - pr * 0.58, p.y + pr * 0.16, pr * 0.56, 0, TWO_PI);
        ctx.arc(p.x + pr * 0.58, p.y + pr * 0.14, pr * 0.54, 0, TWO_PI);
        ctx.fill();
        break;
      }

      case 'rain': {
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.35;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + 2.6, p.y - sz);
        ctx.stroke();
        break;
      }

      case 'lantern': {
        // Smooth rounded oval Kongming sky-lantern + warm candle core (ZERO sharp corners!)
        ctx.globalAlpha = clamp(alpha * 0.38, 0, 1);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(p.x, p.y, sz * 2.4, 0, TWO_PI);
        ctx.fill();

        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, sz * 0.62, sz * 0.82, 0, 0, TWO_PI);
        ctx.fill();

        ctx.fillStyle = '#fffbeb';
        ctx.beginPath();
        ctx.arc(p.x, p.y + sz * 0.12, sz * 0.30, 0, TWO_PI);
        ctx.fill();
        break;
      }

      case 'heart': {
        // Warm gold-pink friendship heart mote with soft halo (#94 v3.5 social!)
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.sin(t * p.freq + p.phase) * 0.22);
        ctx.globalAlpha = clamp(alpha * 0.32, 0, 1);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(0, 0, sz * 1.9, 0, TWO_PI);
        ctx.fill();

        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.fillStyle = col;
        const hs = Math.max(2.6, sz);
        ctx.beginPath();
        ctx.moveTo(0, hs * 0.68);
        ctx.bezierCurveTo(-hs * 1.15, -hs * 0.05, -hs * 0.95, -hs * 0.95, 0, -hs * 0.35);
        ctx.bezierCurveTo(hs * 0.95, -hs * 0.95, hs * 1.15, -hs * 0.05, 0, hs * 0.68);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        break;
      }

      case 'meteor': {
        const tailX = p.x - p.vx * 0.14;
        const tailY = p.y - p.vy * 0.14;
        const mg = ctx.createLinearGradient(p.x, p.y, tailX, tailY);
        mg.addColorStop(0, '#ffffff');
        mg.addColorStop(0.3, col);
        mg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.strokeStyle = mg;
        ctx.lineWidth = sz;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
        drawFourPointStar(ctx, p.x, p.y, sz * 2.1, 0, '#ffffff');
        break;
      }
    }
  }

  function drawFourPointStar(ctx, x, y, r, rot, color) {
    // Silky Ghibli / Sky-style curved concave Bezier 4-point star (soft organic curves!)
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.fillStyle = color;
    const c = r * 0.16;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(c, -c, r, 0);
    ctx.quadraticCurveTo(c, c, 0, r);
    ctx.quadraticCurveTo(-c, c, -r, 0);
    ctx.quadraticCurveTo(-c, -c, 0, -r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawIceCrystal(ctx, x, y, r, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.45;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI) / 3;
      const cx = Math.cos(a) * r;
      const cy = Math.sin(a) * r;
      ctx.moveTo(-cx, -cy);
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 1.5, 0, TWO_PI);
    ctx.fill();
    ctx.restore();
  }

  function drawSunbeams(ctx, W, H, rays, t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < rays.length; i++) {
      const r = rays[i];
      const pulse = 0.86 + Math.sin(t * 0.85 + i * 1.7) * 0.14;
      // Crisp ultra-subtle light shafts (toned x0.75 for hardware Porter-Duff 'lighter'!)
      const a = (r.alpha || 0.08) * 0.21 * pulse;
      const x0 = r.x0 * W, y0 = r.y0 * H, w0 = r.w0 * W * 0.82;
      const x1 = r.x1 * W, y1 = r.y1 * H, w1 = r.w1 * W * 0.82;
      const c = r.col || [254, 240, 138];

      const gKey = `ray|${c[0]},${c[1]},${c[2]}|${Math.round(x0)}|${Math.round(y0)}|${Math.round(x1)}|${Math.round(y1)}`;
      const g = getCachedLinearGrad(ctx, gKey, x0, y0, x1, y1, [
        [0, `rgba(${c[0]}, ${c[1]}, ${c[2]}, 1)`],
        [0.55, `rgba(${c[0]}, ${c[1]}, ${c[2]}, 0.435)`],
        [1, `rgba(${c[0]}, ${c[1]}, ${c[2]}, 0)`],
      ]);

      ctx.globalAlpha = Math.max(0, Math.min(1, a * 1.15));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x0 - w0 * 0.5, y0);
      ctx.lineTo(x0 + w0 * 0.5, y0);
      ctx.lineTo(x1 + w1 * 0.5, y1);
      ctx.lineTo(x1 - w1 * 0.5, y1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawLanternHalos(ctx, W, H, pts, rgb, radius, t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const stamp = getRadialGlowStamp(`rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`, true);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const lx = p.x * W;
      const ly = p.y * H;
      const fl = (0.15 + Math.sin(t * 3.1 + i * 1.3) * 0.04) * 0.75;
      const r = radius * (0.88 + Math.sin(t * 2.3 + i) * 0.05);
      if (stamp) {
        ctx.globalAlpha = fl;
        ctx.drawImage(stamp, lx - r, ly - r, r * 2, r * 2);
      } else {
        ctx.globalAlpha = fl * 0.65;
        ctx.fillStyle = `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
        ctx.beginPath();
        ctx.arc(lx, ly, r * 0.6, 0, TWO_PI);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawSanctuaryAtmosphere(ctx, W, H, st, t) {
    const a = ANCHORS.sanctuary;
    const mode = (st && st.treeMode) || 'thriving';

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (mode === 'thriving') {
      const rays = a.skylightRays.map(r => ({ ...r, col: [167, 243, 208], alpha: 0.085 }));
      drawSunbeams(ctx, W, H, rays, t);
      drawLanternHalos(ctx, W, H, a.fluoritePillars, [34, 211, 238], 38, t);
    } else if (mode === 'overtime' || mode === 'composite') {
      // Warm soothing amber-mint starlight glow (Cached getRadialGlowStamp — zero per-frame gradient!)
      const cx = a.treeCrown.x * W;
      const cy = (a.treeCrown.y + 0.12) * H;
      const pulse = 0.12 + Math.sin(t * 2.2) * 0.04;
      drawSoftGlowEllipse(ctx, cx, cy, 370, 370, 'rgb(52, 211, 153)', pulse, true);
    } else if (mode === 'petrified') {
      const rays = a.skylightRays.map(r => ({ ...r, col: [186, 230, 253], alpha: 0.075 }));
      drawSunbeams(ctx, W, H, rays, t);
      drawLanternHalos(ctx, W, H, a.fluoritePillars, [125, 211, 252], 42, t);
    } else if (mode === 'foggy') {
      // Rolling multi-layer translucent purple-cyan mist ribbons across the temple
      for (let k = 0; k < 4; k++) {
        const my = (0.30 + k * 0.14) * H + Math.sin(t * 0.7 + k) * 12;
        const mx = (0.50 + Math.sin(t * 0.35 + k * 1.8) * 0.16) * W;
        const col = k % 2 === 0 ? '168, 85, 247' : '45, 212, 191';
        drawSoftGlowEllipse(ctx, mx, my, 340, 74, `rgb(${col})`, 0.16, false);
      }
    } else if (mode === 'night') {
      // Deep celestial twilight veil + fluorite pillar starlight halos
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(8, 18, 46, 0.24)';
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      drawLanternHalos(ctx, W, H, a.fluoritePillars, [96, 165, 250], 54, t);
    }

    ctx.restore();
  }

  function drawSanctuaryStarShieldDome(ctx, W, H, t) {
    const aw = ANCHORS.sanctuary.altarWaterCenter;
    const cx = aw.x * W;
    const cy = (aw.y + 0.065) * H;
    const rx = W * 0.318;
    const ry = H * 0.405;
    const baseRy = aw.pondRy * H * 0.86;
    const breath = 0.92 + Math.sin(t * 2.2) * 0.08;

    ctx.save();
    ctx.globalAlpha = 1.0;
    ctx.globalCompositeOperation = 'lighter';

    // 1) Translucent Starlight Forcefield Dome Shell (Cached 128x128 offscreen dome stamp — zero per-frame gradient!)
    const domeStamp = getDomeShellStamp();
    if (domeStamp) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, TWO_PI, false);
      ctx.ellipse(cx, cy, rx, baseRy, 0, 0, Math.PI, false);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(domeStamp, cx - rx * 1.04, cy - ry * 1.04, rx * 2.08, (ry + baseRy) * 1.04);
      ctx.restore();
    }

    // 2) 5 Curved Starlight Meridian Energy Ribs + 2 Latitude Rings (#AC-04)
    const ribFactors = [-0.76, -0.40, 0, 0.40, 0.76];
    for (let rIdx = 0; rIdx < ribFactors.length; rIdx++) {
      const k = ribFactors[rIdx];
      const ribRx = Math.max(8, Math.abs(k) * rx);
      const ribPulse = 0.36 + Math.sin(t * 2.6 + rIdx * 1.1) * 0.12;
      ctx.strokeStyle = rIdx === 2
        ? `rgba(253, 224, 71, ${(ribPulse * 1.15).toFixed(2)})`
        : `rgba(125, 211, 252, ${ribPulse.toFixed(2)})`;
      ctx.lineWidth = rIdx === 2 ? 2.2 : 1.75;
      ctx.beginPath();
      if (Math.abs(k) < 0.05) {
        ctx.moveTo(cx, cy - ry);
        ctx.quadraticCurveTo(cx + Math.sin(t * 1.4) * 8, cy - ry * 0.45, cx, cy + baseRy * 0.96);
      } else {
        const startA = k < 0 ? Math.PI : Math.PI * 1.5;
        const endA = k < 0 ? Math.PI * 1.5 : TWO_PI;
        ctx.ellipse(cx, cy, ribRx, ry, 0, startA, endA, false);
      }
      ctx.stroke();
    }

    // Latitude parallel energy bands across the dome
    [0.36, 0.68].forEach((lat, li) => {
      const ly = cy - ry * lat;
      const lrx = rx * Math.sqrt(Math.max(0.05, 1 - lat * lat));
      const lry = baseRy * (1 - lat * 0.58);
      ctx.strokeStyle = li === 0 ? 'rgba(125, 211, 252, 0.38)' : 'rgba(253, 224, 71, 0.42)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([9, 6]);
      ctx.lineDashOffset = (li === 0 ? 1 : -1) * t * 20;
      ctx.beginPath();
      ctx.ellipse(cx, ly, lrx, lry, 0, 0, TWO_PI);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // 3) Epic Luminous Double Outer Dome Contour Rim (Pure Multi-Stroke Glow!)
    ctx.save();
    ctx.strokeStyle = `rgba(56, 189, 248, ${(0.32 * breath).toFixed(2)})`;
    ctx.lineWidth = 8.0;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 0.96, Math.PI * 2.04, false);
    ctx.stroke();

    ctx.strokeStyle = `rgba(125, 211, 252, ${(0.92 * breath).toFixed(2)})`;
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 0.96, Math.PI * 2.04, false);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(240, 249, 255, 0.92)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 0.98, Math.PI * 2.02, false);
    ctx.stroke();
    ctx.restore();

    // Outer Golden Astral Dashed Crest Arch
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.78)';
    ctx.lineWidth = 2.1;
    ctx.setLineDash([12, 7]);
    ctx.lineDashOffset = t * 22;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx + 9, ry + 9, 0, Math.PI * 1.01, Math.PI * 1.99, false);
    ctx.stroke();
    ctx.setLineDash([]);

    // Base Altar Protective Seal Ellipse
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.56)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, baseRy, 0, 0, Math.PI, false);
    ctx.stroke();

    // Apex Crown Star Beacon at top of the forcefield dome (Cached getRadialGlowStamp!)
    const apexY = cy - ry;
    drawSoftGlowEllipse(ctx, cx, apexY, 36, 36, 'rgb(253, 224, 71)', 0.88, true);
    drawFourPointStar(ctx, cx, apexY, 13 + Math.sin(t * 3.5) * 2, t * 0.5, '#ffffff');

    // 4) Counter-Rotating Celestial Rune Ring with Enlarged Glowing Halos!
    const ringCount = 14;
    const ringRy = baseRy * 0.78;
    const ringCy = cy - 42;
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.62)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([10, 7]);
    ctx.lineDashOffset = -t * 24;
    ctx.beginPath();
    ctx.ellipse(cx, ringCy, rx * 0.96, ringRy, 0, 0, TWO_PI);
    ctx.stroke();
    ctx.setLineDash([]);

    const RUNES = ['✦', '❖', '✧', '✴', '◇', '⟡', '✹'];
    ctx.font = '800 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < ringCount; i++) {
      const ang = (i / ringCount) * TWO_PI + t * 0.38;
      const gx = cx + Math.cos(ang) * rx * 0.96;
      const gy = ringCy + Math.sin(ang) * ringRy;
      const frontFactor = (Math.sin(ang) + 1) * 0.5; // 0 (back) -> 1 (front)
      const depthAlpha = 0.48 + frontFactor * 0.50;
      const isGold = i % 2 === 0;

      // Soft cached halo behind each rune (Zero per-frame radial gradient!)
      const runeRad = 16 + frontFactor * 6;
      drawSoftGlowEllipse(ctx, gx, gy, runeRad, runeRad, isGold ? 'rgb(253, 224, 71)' : 'rgb(56, 189, 248)', depthAlpha * 0.52);

      ctx.fillStyle = isGold
        ? `rgba(254, 249, 195, ${depthAlpha.toFixed(2)})`
        : `rgba(224, 242, 254, ${depthAlpha.toFixed(2)})`;
      ctx.fillText(RUNES[i % RUNES.length], gx, gy);
    }

    ctx.restore();
  }

  function drawGoldenResonanceBeam(ctx, x1, y1, x2, y2, t, seed) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const nx = -dy;
    const ny = dx;
    const len = Math.hypot(dx, dy) || 1;
    const ux = nx / len;
    const uy = ny / len;

    // 1) Animated crackling golden lightning filament between adjacent pads
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    const steps = 8;
    for (let s = 0; s <= steps; s++) {
      const f = s / steps;
      const env = Math.sin(f * Math.PI);
      const wave = Math.sin(t * 14 + s * 2.1 + seed * 3.7) * 6.5 * env;
      const px = x1 + dx * f + ux * wave;
      const py = y1 + dy * f + uy * wave;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // 2) Travelling golden energy orb zipping between the two resonating buildings (Cached getRadialGlowStamp!)
    const travel = (t * 0.85 + seed * 0.37) % 1;
    const ox = x1 + dx * travel;
    const oy = y1 + dy * travel;
    drawSoftGlowEllipse(ctx, ox, oy, 12, 12, 'rgb(250, 204, 21)', 0.88, true);
  }

  function drawLighthouseVolumetricCone(ctx, W, H, t, st) {
    const ox = beamState.ox;
    const oy = beamState.oy;
    const ang = beamState.angle;
    const isLive = Boolean(st && st.bpLiveOnline && st.lhMode === 'live_bp');

    const cPrimary = isLive ? '52, 211, 153' : '253, 224, 71';
    const cSecondary = isLive ? '110, 231, 183' : '251, 191, 36';
    const reach = 1180;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 1) Wide Atmospheric Outer Volumetric Cone
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(ang);

    const outerG = getCachedLinearGrad(ctx, `lh_outer|${cPrimary}|${reach}`, 0, 0, reach, 0, [
      [0, `rgba(${cPrimary}, 0.42)`],
      [0.28, `rgba(${cSecondary}, 0.22)`],
      [0.68, `rgba(${cSecondary}, 0.08)`],
      [1, `rgba(${cSecondary}, 0)`],
    ]);

    const outerSpread = Math.tan(beamState.halfSpread * 1.28) * reach;
    ctx.fillStyle = outerG;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(reach, -outerSpread);
    ctx.lineTo(reach, outerSpread);
    ctx.lineTo(0, 6);
    ctx.closePath();
    ctx.fill();

    // 2) Crisp Bright Inner Volumetric Core Cone
    const innerG = getCachedLinearGrad(ctx, `lh_inner|${cPrimary}|${reach}`, 0, 0, reach * 0.85, 0, [
      [0, 'rgba(255, 255, 255, 0.56)'],
      [0.18, `rgba(${cPrimary}, 0.34)`],
      [0.62, `rgba(${cPrimary}, 0.10)`],
      [1, `rgba(${cPrimary}, 0)`],
    ]);

    const innerSpread = Math.tan(beamState.halfSpread * 0.52) * (reach * 0.85);
    ctx.fillStyle = innerG;
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.lineTo(reach * 0.85, -innerSpread);
    ctx.lineTo(reach * 0.85, innerSpread);
    ctx.lineTo(0, 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 3) Glowing Lantern Room Core Halo & Anamorphic Star Flare (Cached getRadialGlowStamp!)
    const pulse = 1 + Math.sin(t * 4.2) * 0.07;
    drawSoftGlowEllipse(ctx, ox, oy, 68 * pulse, 68 * pulse, `rgb(${cPrimary})`, 0.86, true);

    // Horizontal subtle lens streak
    const sg = getCachedLinearGrad(ctx, `lh_streak|${cPrimary}|${Math.round(ox)}|${Math.round(oy)}`, ox - 85, oy, ox + 85, oy, [
      [0, 'rgba(255,255,255,0)'],
      [0.5, `rgba(${cPrimary}, 0.55)`],
      [1, 'rgba(255,255,255,0)'],
    ]);
    ctx.strokeStyle = sg;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(ox - 85, oy);
    ctx.lineTo(ox + 85, oy);
    ctx.stroke();

    ctx.restore();
  }

  // =========================================================================
  // 8. SEA-OF-STARS IRIS WIPE & CHAPTER BANNER TRANSITION
  // =========================================================================
  function triggerTransition(fromMap, toMap, titleText, optsOrMidpoint) {
    // Flush previous pending midpoint callback safely if rapid-fired (200x QA stress test safe!)
    if (trans.safetyTimer) {
      clearTimeout(trans.safetyTimer);
      trans.safetyTimer = null;
    }
    if (trans.active && !trans.midpointFired && typeof trans.onMidpoint === 'function') {
      trans.midpointFired = true;
      try { trans.onMidpoint(); } catch (_) {}
    }

    const ds = getDS();
    const st = getState();
    const isEn = ds && typeof ds.getLang === 'function' && ds.getLang() === 'en';
    const destMeta = (ds && ds.MAPS && ds.MAPS[toMap]) || null;

    let onMidpoint = null;
    let onComplete = null;
    let durationMs = 720;
    let subtitle = destMeta ? (isEn ? destMeta.subtitleEn : destMeta.subtitleZh) : '';
    let focusX = 0.50;
    let focusY = 0.50;

    if (typeof optsOrMidpoint === 'function') {
      onMidpoint = optsOrMidpoint;
    } else if (optsOrMidpoint && typeof optsOrMidpoint === 'object') {
      onMidpoint = optsOrMidpoint.onMidpoint || optsOrMidpoint.callback || null;
      onComplete = optsOrMidpoint.onComplete || null;
      if (Number.isFinite(optsOrMidpoint.durationMs)) durationMs = optsOrMidpoint.durationMs;
      else if (Number.isFinite(optsOrMidpoint.duration)) {
        durationMs = optsOrMidpoint.duration < 10 ? optsOrMidpoint.duration * 1000 : optsOrMidpoint.duration;
      }
      if (optsOrMidpoint.subtitle != null) subtitle = String(optsOrMidpoint.subtitle);
      if (Number.isFinite(optsOrMidpoint.focusX)) focusX = optsOrMidpoint.focusX;
      if (Number.isFinite(optsOrMidpoint.focusY)) focusY = optsOrMidpoint.focusY;
    }

    // Center iris around current player position if available
    if (st && st.playerPos && Number.isFinite(st.playerPos.x)) {
      focusX = clamp(st.playerPos.x, 0.16, 0.84);
      focusY = clamp(st.playerPos.y - 0.03, 0.20, 0.80);
    }

    const resolvedTitle = titleText || (destMeta ? `${destMeta.icon} ${isEn ? destMeta.titleEn : destMeta.titleZh}` : String(toMap || ''));
    const theme = MAP_THEME_COLORS[toMap] || MAP_THEME_COLORS.studio;

    trans.active = true;
    trans.bannerHoldSec = 0.65;
    trans.startMs = global.performance ? global.performance.now() : Date.now();
    trans.durationMs = clamp(durationMs, 380, 1400);
    trans.midpointFired = false;
    trans.completeFired = false;
    trans.fromMap = fromMap || currentScene;
    trans.toMap = toMap || currentScene;
    trans.title = resolvedTitle;
    trans.subtitle = subtitle;
    trans.focusX = focusX;
    trans.focusY = focusY;
    trans.primaryCol = theme.primary;
    trans.secondaryCol = theme.secondary;
    trans.darkCol = theme.dark;
    trans.onMidpoint = onMidpoint;
    trans.onComplete = onComplete;

    // Failsafe timer so midpoint & completion ALWAYS fire even if headless browser throttles RAF
    trans.safetyTimer = setTimeout(() => {
      if (trans.active && !trans.midpointFired) {
        fireTransitionMidpoint();
      }
      setTimeout(() => {
        if (trans.active) finishTransition();
      }, Math.ceil(trans.durationMs * 0.55));
    }, Math.ceil(trans.durationMs * 0.49));

    return true;
  }

  function fireTransitionMidpoint() {
    if (trans.midpointFired) return;
    trans.midpointFired = true;
    if (typeof trans.onMidpoint === 'function') {
      try { trans.onMidpoint(); } catch (_) {}
    }
    if (trans.toMap) {
      prewarmScene(trans.toMap);
      const st = getState();
      if (st && st.playerPos && Number.isFinite(st.playerPos.x)) {
        trans.focusX = clamp(st.playerPos.x, 0.16, 0.84);
        trans.focusY = clamp(st.playerPos.y - 0.03, 0.20, 0.80);
      }
    }
  }

  function finishTransition() {
    trans.active = false;
    if (trans.safetyTimer) {
      clearTimeout(trans.safetyTimer);
      trans.safetyTimer = null;
    }
    if (!trans.completeFired) {
      trans.completeFired = true;
      if (typeof trans.onComplete === 'function') {
        try { trans.onComplete(); } catch (_) {}
      }
    }
  }

  function renderTransition(ctx, wArg, hArg) {
    if (!ctx) return;
    const W = (Number.isFinite(wArg) && wArg > 100) ? wArg : getActiveWorldW();
    const H = (Number.isFinite(hArg) && hArg > 100) ? hArg : getActiveWorldH();
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (trans.active) {
      const nowMs = global.performance ? global.performance.now() : Date.now();
      const p = clamp((nowMs - trans.startMs) / trans.durationMs, 0, 1);

      if (p >= 0.47 && !trans.midpointFired) {
        fireTransitionMidpoint();
      }

      // Smooth cubic ease Iris Close (0..0.44), Hold (0.44..0.54), Iris Open (0.54..1.0)
      let openness;
      if (p < 0.44) {
        const k = p / 0.44;
        openness = 1 - k * k * (3 - 2 * k);
      } else if (p <= 0.54) {
        openness = 0;
      } else {
        const k = (p - 0.54) / 0.46;
        openness = k * k * (3 - 2 * k);
      }

      const maxR = Math.hypot(W, H) * 0.78;
      const radius = Math.max(0, openness * maxR);
      const cx = trans.focusX * W;
      const cy = trans.focusY * H;

      ctx.save();
      ctx.fillStyle = trans.darkCol;
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      if (radius > 1.2) {
        ctx.arc(cx, cy, radius, 0, TWO_PI, true);
      }
      ctx.fill();

      // Ornate Silky Double Luminous Aperture Ring
      if (radius > 3 && radius < maxR * 0.96) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = trans.primaryCol;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, TWO_PI);
        ctx.stroke();

        ctx.strokeStyle = trans.secondaryCol;
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([12, 8]);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cx, cy, radius + 9, 0, TWO_PI);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();

      const cardAlpha = p < 0.25 ? p / 0.25 : 1.0;
      drawChapterBanner(ctx, W, H, cardAlpha);

      if (p >= 1) {
        finishTransition();
      }
    } else if (trans.bannerHoldSec > 0 && trans.title) {
      // Gentle lingering chapter card fade-out over the newly revealed diorama!
      const holdAlpha = clamp(trans.bannerHoldSec / 0.65, 0, 1);
      drawChapterBanner(ctx, W, H, holdAlpha, true);
    }
    ctx.restore();
  }

  function drawChapterBanner(ctx, W, H, alpha, topPosition) {
    if (!trans.title || alpha <= 0.02) return;
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);

    const titleFont = '800 22px "Nunito", "PingFang SC", -apple-system, BlinkMacSystemFont, sans-serif';
    const subFont = '700 14px "Nunito", "PingFang SC", -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.font = titleFont;
    const titleW = ctx.measureText(trans.title).width;
    let subW = 0;
    if (trans.subtitle) {
      ctx.font = subFont;
      subW = ctx.measureText(trans.subtitle).width;
    }

    const cy = topPosition ? H * 0.165 : H * 0.485;
    const boxW = Math.round(clamp(Math.max(titleW, subW) + 118, 360, Math.min(740, W * 0.80)));
    const boxH = trans.subtitle ? 82 : 58;
    const bx = Math.round((W - boxW) * 0.5);
    const by = Math.round(cy - boxH * 0.5);
    const radius = 24;

    // v20.0 High-Contrast 2.5x Retina Obsidian-Navy Pill Plaque (Pure Offset Drop Shadow!)
    ctx.fillStyle = 'rgba(2, 6, 23, 0.68)';
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(bx, by + 5, boxW, boxH, radius);
    } else {
      ctx.rect(bx, by + 5, boxW, boxH);
    }
    ctx.fill();

    ctx.fillStyle = 'rgba(13, 20, 36, 0.98)';
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(bx, by, boxW, boxH, radius);
    } else {
      ctx.arc(bx + radius, cy, radius, Math.PI * 0.5, Math.PI * 1.5);
      ctx.arc(bx + boxW - radius, cy, radius, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.closePath();
    }
    ctx.fill();

    // Bright gold outer pill border + luminous inner hairline
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.96)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    if (typeof ctx.roundRect === 'function') {
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(bx + 5, by + 5, boxW - 10, boxH - 10, radius - 5);
      ctx.stroke();
    }

    // Smooth circular gold pearl studs & curved Ghibli stars on left & right
    [bx + 26, bx + boxW - 26].forEach(sx => {
      drawFourPointStar(ctx, sx, cy, 7.4, 0, trans.primaryCol);
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(sx + (sx < W * 0.5 ? 12 : -12), cy, 2.3, 0, TWO_PI);
      ctx.fill();
    });

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;

    const titleY = trans.subtitle ? cy - 12 : cy;
    ctx.font = titleFont;
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.96)';
    ctx.lineWidth = 4.2;
    ctx.strokeText(trans.title, W * 0.5, titleY);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(trans.title, W * 0.5, titleY);

    if (trans.subtitle) {
      const subY = cy + 16;
      ctx.globalAlpha = clamp(alpha * 0.96, 0, 1);
      ctx.font = subFont;
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.95)';
      ctx.lineWidth = 3.4;
      ctx.strokeText(trans.subtitle, W * 0.5, subY);
      ctx.fillStyle = '#fde68a';
      ctx.fillText(trans.subtitle, W * 0.5, subY);
    }

    ctx.restore();
  }

  // =========================================================================
  // 9. GAMEPLAY BURSTS, CELEBRATION FIREWORKS & STATE BUS INTEGRATION
  // =========================================================================
  function launchFireworks(opts = {}) {
    const W = getActiveWorldW();
    const H = getActiveWorldH();
    const salvos = clamp(Number(opts.count) || 5, 2, 9);
    const PALETTES = [
      ['#fde047', '#fbbf24', '#fffbeb'],
      ['#fb7185', '#f472b6', '#ffe4e6'],
      ['#34d399', '#6ee7b7', '#ecfdf5'],
      ['#38bdf8', '#7dd3fc', '#e0f2fe'],
      ['#c084fc', '#e879f9', '#fae8ff'],
    ];

    for (let s = 0; s < salvos; s++) {
      if (fireworkTimers.length >= 14) {
        clearTimeout(fireworkTimers.shift());
      }
      const tid = setTimeout(() => {
        const idx = fireworkTimers.indexOf(tid);
        if (idx >= 0) fireworkTimers.splice(idx, 1);
        const cx = (opts.x != null ? clamp(opts.x + rand(-0.18, 0.18), 0.15, 0.85) : rand(0.20, 0.80)) * W;
        const cy = (opts.y != null ? clamp(opts.y + rand(-0.12, 0.08), 0.14, 0.52) : rand(0.16, 0.44)) * H;
        const pal = PALETTES[s % PALETTES.length];
        addWaterRipple(cx, cy, 78, 78, '253, 224, 71', 1.35, 2.2);

        const spokes = 30;
        for (let i = 0; i < spokes; i++) {
          const ang = (i / spokes) * TWO_PI + rand(-0.08, 0.08);
          const spd = rand(65, 195);
          spawnParticle({
            mapId: currentScene,
            shape: i % 3 === 0 ? 'star' : 'spark',
            x: cx,
            y: cy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 16,
            ay: 105,
            size: rand(3.2, 6.2),
            endSize: 0.9,
            maxAlpha: 1.0,
            maxLife: rand(0.95, 1.75),
            color: pal[i % pal.length],
            blend: 'lighter',
            vRot: rand(-4, 4),
          });
        }
      }, s * 170);
      fireworkTimers.push(tid);
    }
  }

  function spawnFriendHeartBurst(nx, ny) {
    const W = getActiveWorldW();
    const H = getActiveWorldH();
    const px = clamp(Number.isFinite(nx) ? nx : 0.5, 0.04, 0.96) * W;
    const py = clamp(Number.isFinite(ny) ? ny : 0.5, 0.04, 0.96) * H;
    const HEART_COLS = ['#fb7185', '#f472b6', '#fde047', '#fda4af', '#fef08a'];

    addWaterRipple(px, py, 64, 34, '251, 113, 133', 1.18, 2.2);
    addWaterRipple(px, py, 46, 24, '253, 224, 71', 1.45, 1.8);

    // Wave 1: Radial starburst + warm golden-pink hearts
    const total = 38;
    for (let i = 0; i < total; i++) {
      const isHeart = i % 2 === 0;
      const ang = (i / total) * TWO_PI + rand(-0.12, 0.12);
      const spd = isHeart ? rand(42, 115) : rand(58, 155);
      spawnParticle({
        mapId: currentScene,
        shape: isHeart ? 'heart' : (i % 4 === 1 ? 'star' : 'spark'),
        x: px + rand(-8, 8),
        y: py - 10 + rand(-8, 8),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (isHeart ? rand(35, 78) : rand(18, 45)),
        ay: isHeart ? 52 : 95,
        size: isHeart ? rand(4.5, 7.6) : rand(3.2, 5.8),
        endSize: isHeart ? 2.0 : 0.9,
        maxAlpha: 1.0,
        maxLife: rand(0.95, 1.85),
        color: HEART_COLS[i % HEART_COLS.length],
        blend: 'lighter',
        swayAmp: isHeart ? 10 : 0,
        freq: 2.6,
        vRot: rand(-3, 3),
      });
    }
  }

  function spawnWardrobeSparkleBurst(nx, ny) {
    const W = getActiveWorldW();
    const H = getActiveWorldH();
    const px = clamp(Number.isFinite(nx) ? nx : 0.5, 0.04, 0.96) * W;
    const py = clamp(Number.isFinite(ny) ? ny : 0.48, 0.04, 0.96) * H;
    const COLS = ['#f472b6', '#fde047', '#c084fc', '#67e8f9', '#fbcfe8', '#fffbeb'];

    addWaterRipple(px, py + 12, 72, 38, '244, 114, 182', 1.25, 2.2);
    addWaterRipple(px, py + 12, 52, 26, '253, 224, 71', 1.55, 1.8);

    const total = 40;
    for (let i = 0; i < total; i++) {
      const ang = (i / total) * TWO_PI + rand(-0.1, 0.1);
      const spd = rand(45, 150);
      const shape = i % 3 === 0 ? 'bubble' : (i % 2 === 0 ? 'star' : 'petal');
      spawnParticle({
        mapId: currentScene,
        shape,
        x: px + rand(-10, 10),
        y: py - 8 + rand(-10, 10),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - rand(24, 65),
        ay: shape === 'bubble' ? -15 : 68,
        size: shape === 'bubble' ? rand(4.5, 8.5) : rand(3.5, 6.5),
        endSize: 1.2,
        maxAlpha: 1.0,
        maxLife: rand(0.9, 1.7),
        color: COLS[i % COLS.length],
        blend: 'lighter',
        vRot: rand(-3.5, 3.5),
      });
    }
  }

  function spawnSnapshotFlashBurst(nx, ny) {
    const W = getActiveWorldW();
    const H = getActiveWorldH();
    const xNorm = clamp(Number.isFinite(nx) ? nx : 0.50, 0.04, 0.96);
    const yNorm = clamp(Number.isFinite(ny) ? ny : 0.48, 0.04, 0.96);
    const px = xNorm * W;
    const py = yNorm * H;
    const COLS = ['#fffbeb', '#fde047', '#fbcfe8', '#bae6fd', '#e9d5ff', '#f472b6'];

    snapshotFlash.alpha = 0.48;
    snapshotFlash.x = xNorm;
    snapshotFlash.y = yNorm;

    addWaterRipple(px, py + 8, 86, 46, '255, 251, 235', 1.55, 2.4);
    addWaterRipple(px, py + 8, 58, 30, '244, 114, 182', 1.25, 1.8);

    const total = 44;
    for (let i = 0; i < total; i++) {
      const ang = (i / total) * TWO_PI + rand(-0.08, 0.08);
      const spd = rand(52, 168);
      const shape = i % 3 === 0 ? 'star' : (i % 3 === 1 ? 'bubble' : 'orb');
      spawnParticle({
        mapId: currentScene,
        shape,
        x: px + rand(-10, 10),
        y: py - 10 + rand(-10, 10),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - rand(18, 52),
        ay: shape === 'bubble' ? -18 : 55,
        size: shape === 'bubble' ? rand(4.5, 8.8) : rand(3.4, 6.8),
        endSize: 1.2,
        maxAlpha: 1.0,
        maxLife: rand(0.95, 1.80),
        color: COLS[i % COLS.length],
        blend: 'lighter',
        vRot: rand(-3.5, 3.5),
      });
    }
  }

  function spawnTeaGiftBurst(nx, ny) {
    const W = getActiveWorldW();
    const H = getActiveWorldH();
    const px = clamp(Number.isFinite(nx) ? nx : 0.50, 0.04, 0.96) * W;
    const py = clamp(Number.isFinite(ny) ? ny : 0.50, 0.04, 0.96) * H;
    const HEART_TEA_COLS = ['#fb7185', '#fde68a', '#fda4af', '#fed7aa', '#f472b6', '#6ee7b7'];

    addWaterRipple(px, py + 6, 62, 32, '253, 230, 138', 1.20, 2.1);
    addWaterRipple(px, py + 6, 44, 22, '251, 113, 133', 1.48, 1.8);

    // 1) Fragrant warm Nanyang Teh-Tarik cream aroma steam wisps curling upward!
    for (let s = 0; s < 14; s++) {
      spawnParticle({
        mapId: currentScene,
        shape: 'steam',
        x: px + rand(-14, 14),
        y: py - 8 + rand(-6, 6),
        vx: rand(-10, 10),
        vy: rand(-38, -16),
        size: rand(4.2, 7.5),
        endSize: rand(14, 22),
        maxAlpha: rand(0.36, 0.54),
        maxLife: rand(1.4, 2.5),
        color: s % 2 === 0 ? '#fffbeb' : '#fed7aa',
        blend: 'lighter',
        swayAmp: rand(8, 16),
        freq: rand(1.8, 3.0),
      });
    }

    // 2) Warm rose-coral hearts & honey-gold Ghibli stars!
    const total = 28;
    for (let i = 0; i < total; i++) {
      const isHeart = i % 2 === 0;
      const ang = (i / total) * TWO_PI + rand(-0.12, 0.12);
      const spd = rand(36, 112);
      spawnParticle({
        mapId: currentScene,
        shape: isHeart ? 'heart' : 'star',
        x: px + rand(-8, 8),
        y: py - 10 + rand(-8, 8),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - rand(28, 66),
        ay: 46,
        size: isHeart ? rand(4.4, 7.2) : rand(3.2, 5.6),
        endSize: isHeart ? 1.8 : 1.0,
        maxAlpha: 1.0,
        maxLife: rand(1.0, 1.9),
        color: HEART_TEA_COLS[i % HEART_TEA_COLS.length],
        blend: 'lighter',
        swayAmp: isHeart ? 10 : 4,
        freq: 2.4,
        vRot: rand(-2.8, 2.8),
      });
    }
  }

  function spawnAchievementRingBurst(nx, ny) {
    const W = getActiveWorldW();
    const H = getActiveWorldH();
    const xNorm = clamp(Number.isFinite(nx) ? nx : 0.50, 0.05, 0.95);
    const yNorm = clamp(Number.isFinite(ny) ? ny : 0.48, 0.05, 0.95);
    const px = xNorm * W;
    const py = yNorm * H;
    const MEDAL_COLS = ['#fde047', '#fffbeb', '#fbbf24', '#fef08a', '#f9a8d4', '#6ee7b7'];

    achievementRings.push({ nx: xNorm, ny: yNorm - 0.015, life: 0, maxLife: 1.18 });
    if (achievementRings.length > 6) achievementRings.shift();

    addWaterRipple(px, py + 8, 76, 40, '253, 224, 71', 1.25, 2.3);
    addWaterRipple(px, py + 8, 52, 26, '255, 251, 235', 1.55, 1.8);

    const total = 36;
    for (let i = 0; i < total; i++) {
      const ang = (i / total) * TWO_PI + rand(-0.08, 0.08);
      const spd = rand(46, 148);
      const shape = i % 3 === 0 ? 'star' : (i % 3 === 1 ? 'orb' : 'bubble');
      spawnParticle({
        mapId: currentScene,
        shape,
        x: px + Math.cos(ang) * 10,
        y: py - 8 + Math.sin(ang) * 6,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - rand(22, 58),
        ay: shape === 'bubble' ? -16 : 52,
        size: shape === 'bubble' ? rand(4.2, 7.8) : rand(3.4, 6.4),
        endSize: 1.2,
        maxAlpha: 1.0,
        maxLife: rand(0.95, 1.85),
        color: MEDAL_COLS[i % MEDAL_COLS.length],
        blend: 'lighter',
        vRot: rand(-3.2, 3.2),
      });
    }
  }

  function spawnGachaRibbonBurst(nx, ny) {
    const W = getActiveWorldW();
    const H = getActiveWorldH();
    const xNorm = clamp(Number.isFinite(nx) ? nx : 0.50, 0.05, 0.95);
    const yNorm = clamp(Number.isFinite(ny) ? ny : 0.48, 0.05, 0.95);
    const px = xNorm * W;
    const py = yNorm * H;
    const GACHA_COLS = ['#f472b6', '#fde047', '#38bdf8', '#c084fc', '#34d399', '#fb7185', '#fffbeb'];

    gachaCapsules.push({ nx: xNorm, ny: yNorm - 0.02, life: 0, maxLife: 0.98 });
    if (gachaCapsules.length > 6) gachaCapsules.shift();

    addWaterRipple(px, py + 10, 84, 44, '244, 114, 182', 1.35, 2.3);
    addWaterRipple(px, py + 10, 58, 30, '56, 189, 248', 1.65, 1.9);

    const total = 48;
    for (let i = 0; i < total; i++) {
      const ang = (i / total) * TWO_PI + rand(-0.09, 0.09);
      const isRibbon = i % 2 === 0;
      const shape = isRibbon ? 'ribbon' : (i % 4 === 1 ? 'star' : 'bubble');
      const spd = isRibbon ? rand(58, 175) : rand(45, 145);
      spawnParticle({
        mapId: currentScene,
        shape,
        x: px + rand(-8, 8),
        y: py - 12 + rand(-8, 8),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - rand(34, 78),
        ay: shape === 'bubble' ? -16 : (isRibbon ? 72 : 56),
        size: isRibbon ? rand(4.8, 7.6) : (shape === 'bubble' ? rand(4.4, 8.2) : rand(3.6, 6.4)),
        endSize: isRibbon ? rand(3.2, 5.4) : 1.2,
        maxAlpha: 1.0,
        maxLife: rand(1.05, 1.95),
        color: GACHA_COLS[i % GACHA_COLS.length],
        blend: 'lighter',
        rot: rand(0, TWO_PI),
        vRot: rand(-4.2, 4.2),
        swayAmp: isRibbon ? 16 : 8,
        freq: rand(2.6, 4.4),
      });
    }
  }

  function spawnTourStardustTrail(nx, ny, tx, ty) {
    const W = getActiveWorldW();
    const H = getActiveWorldH();
    const x0 = clamp(Number.isFinite(nx) ? nx : 0.50, 0.04, 0.96);
    const y0 = clamp(Number.isFinite(ny) ? ny : 0.52, 0.04, 0.96);
    const px = x0 * W;
    const py = y0 * H;
    const TRAIL_COLS = ['#fde047', '#fffbeb', '#6ee7b7', '#fbcfe8', '#7dd3fc', '#fbbf24'];

    tourTrailHoldSec = Math.max(tourTrailHoldSec, 2.8);
    addWaterRipple(px, py + 6, 58, 30, '253, 224, 71', 1.35, 2.0);

    // If destination waypoint (tx, ty) is supplied, weave a warm curved stardust ribbon toward it!
    const hasTarget = Number.isFinite(tx) && Number.isFinite(ty);
    const x1 = hasTarget ? clamp(tx, 0.04, 0.96) : x0;
    const y1 = hasTarget ? clamp(ty, 0.04, 0.96) : y0;
    const arcNodes = hasTarget ? 18 : 0;
    for (let s = 0; s < arcNodes; s++) {
      const u = (s + 1) / (arcNodes + 1);
      const lift = Math.sin(u * Math.PI) * 26;
      const ax = (x0 + (x1 - x0) * u) * W + rand(-6, 6);
      const ay = (y0 + (y1 - y0) * u) * H - lift + rand(-5, 5);
      spawnParticle({
        mapId: currentScene,
        shape: s % 2 === 0 ? 'star' : 'orb',
        x: ax,
        y: ay,
        vx: rand(-10, 10),
        vy: rand(-22, -6),
        size: rand(3.0, 5.4),
        endSize: 1.0,
        maxAlpha: 0.94,
        maxLife: rand(0.95, 1.75),
        color: TRAIL_COLS[s % TRAIL_COLS.length],
        blend: 'lighter',
        vRot: rand(-3, 3),
      });
    }

    const burstCount = 24;
    for (let i = 0; i < burstCount; i++) {
      const ang = (i / burstCount) * TWO_PI + rand(-0.1, 0.1);
      const spd = rand(34, 108);
      const shape = i % 3 === 0 ? 'star' : (i % 3 === 1 ? 'orb' : 'bubble');
      spawnParticle({
        mapId: currentScene,
        shape,
        x: px + rand(-8, 8),
        y: py - 8 + rand(-8, 8),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - rand(18, 46),
        ay: shape === 'bubble' ? -14 : 42,
        size: shape === 'bubble' ? rand(4.0, 7.2) : rand(3.2, 5.8),
        endSize: 1.1,
        maxAlpha: 0.96,
        maxLife: rand(0.90, 1.65),
        color: TRAIL_COLS[i % TRAIL_COLS.length],
        blend: 'lighter',
        vRot: rand(-3, 3),
      });
    }
  }

  function spawnLuckyColorBurst(nx, ny, payload) {
    const W = getActiveWorldW();
    const H = getActiveWorldH();
    const xNorm = clamp(Number.isFinite(nx) ? nx : 0.50, 0.05, 0.95);
    const yNorm = clamp(Number.isFinite(ny) ? ny : 0.48, 0.05, 0.95);
    const px = xNorm * W;
    const py = yNorm * H;
    const RAINBOW_6 = ['#38bdf8', '#f472b6', '#34d399', '#fbbf24', '#c084fc', '#fffbeb'];
    const accentHex = payload && typeof (payload.hex || payload.colorHex || payload.color) === 'string'
      ? (payload.hex || payload.colorHex || payload.color)
      : null;

    gachaCapsules.push({ nx: xNorm, ny: yNorm - 0.018, life: 0, maxLife: 1.05 });
    if (gachaCapsules.length > 6) gachaCapsules.shift();

    addWaterRipple(px, py + 10, 82, 44, '56, 189, 248', 1.35, 2.3);
    addWaterRipple(px, py + 10, 56, 28, '251, 191, 36', 1.62, 1.9);

    const total = 44;
    for (let i = 0; i < total; i++) {
      const ang = (i / total) * TWO_PI + rand(-0.08, 0.08);
      const spd = rand(48, 156);
      const shape = i % 3 === 0 ? 'star' : (i % 3 === 1 ? 'bubble' : 'orb');
      const col = (accentHex && i % 2 === 0) ? accentHex : RAINBOW_6[i % RAINBOW_6.length];
      spawnParticle({
        mapId: currentScene,
        shape,
        x: px + rand(-9, 9),
        y: py - 10 + rand(-9, 9),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - rand(22, 58),
        ay: shape === 'bubble' ? -15 : 54,
        size: shape === 'bubble' ? rand(4.4, 8.2) : rand(3.4, 6.6),
        endSize: 1.2,
        maxAlpha: 1.0,
        maxLife: rand(0.95, 1.85),
        color: col,
        blend: 'lighter',
        vRot: rand(-3.5, 3.5),
      });
    }
  }

  function spawnToastClinkBurst(nx, ny) {
    const W = getActiveWorldW();
    const H = getActiveWorldH();
    const xNorm = clamp(Number.isFinite(nx) ? nx : 0.50, 0.05, 0.95);
    const yNorm = clamp(Number.isFinite(ny) ? ny : 0.50, 0.05, 0.95);
    const px = xNorm * W;
    const py = yNorm * H;
    const TOAST_COLS = ['#fde047', '#fbbf24', '#fb7185', '#fffbeb', '#6ee7b7', '#f472b6'];

    addWaterRipple(px, py + 6, 68, 34, '253, 224, 71', 1.45, 2.2);
    addWaterRipple(px, py + 6, 46, 24, '251, 113, 133', 1.75, 1.8);

    // 1) Fragrant warm Nanyang Teh-Tarik milk-tea steam wisps from the clinking cups
    for (let s = 0; s < 12; s++) {
      spawnParticle({
        mapId: currentScene,
        shape: 'steam',
        x: px + rand(-12, 12),
        y: py - 8 + rand(-5, 5),
        vx: rand(-9, 9),
        vy: rand(-34, -15),
        size: rand(3.8, 6.8),
        endSize: rand(12, 20),
        maxAlpha: rand(0.36, 0.52),
        maxLife: rand(1.3, 2.3),
        color: s % 2 === 0 ? '#fffbeb' : '#fde68a',
        blend: 'lighter',
        swayAmp: rand(7, 14),
        freq: rand(1.8, 3.0),
      });
    }

    // 2) Warm golden musical notes (♪), friendship hearts & curved Ghibli starflowers!
    const total = 38;
    for (let i = 0; i < total; i++) {
      const ang = (i / total) * TWO_PI + rand(-0.09, 0.09);
      const shape = i % 3 === 0 ? 'note' : (i % 3 === 1 ? 'star' : 'heart');
      const spd = shape === 'note' ? rand(38, 108) : rand(46, 132);
      spawnParticle({
        mapId: currentScene,
        shape,
        x: px + rand(-8, 8),
        y: py - 10 + rand(-8, 8),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - rand(28, 68),
        ay: shape === 'note' ? 32 : 48,
        size: shape === 'note' ? rand(4.8, 7.6) : rand(3.6, 6.4),
        endSize: shape === 'note' ? rand(3.4, 5.4) : 1.2,
        maxAlpha: 1.0,
        maxLife: rand(1.05, 1.95),
        color: TOAST_COLS[i % TOAST_COLS.length],
        blend: 'lighter',
        swayAmp: shape === 'note' ? 12 : 8,
        freq: rand(2.2, 3.6),
        vRot: rand(-2.8, 2.8),
      });
    }
  }

  function spawnCommissionRibbonBurst(nx, ny) {
    const W = getActiveWorldW();
    const H = getActiveWorldH();
    const xNorm = clamp(Number.isFinite(nx) ? nx : 0.50, 0.05, 0.95);
    const yNorm = clamp(Number.isFinite(ny) ? ny : 0.48, 0.05, 0.95);
    const px = xNorm * W;
    const py = yNorm * H;
    const COMM_COLS = ['#f472b6', '#fde047', '#fffbeb', '#c084fc', '#fb7185', '#67e8f9', '#6ee7b7'];

    achievementRings.push({ nx: xNorm, ny: yNorm - 0.015, life: 0, maxLife: 1.15 });
    gachaCapsules.push({ nx: xNorm, ny: yNorm - 0.02, life: 0, maxLife: 1.02 });
    if (achievementRings.length > 6) achievementRings.shift();
    if (gachaCapsules.length > 6) gachaCapsules.shift();

    addWaterRipple(px, py + 10, 86, 46, '244, 114, 182', 1.38, 2.3);
    addWaterRipple(px, py + 10, 58, 30, '253, 224, 71', 1.65, 1.9);

    const total = 46;
    for (let i = 0; i < total; i++) {
      const ang = (i / total) * TWO_PI + rand(-0.08, 0.08);
      const isRibbon = i % 2 === 0;
      const shape = isRibbon ? 'ribbon' : (i % 4 === 1 ? 'star' : 'bubble');
      const spd = isRibbon ? rand(56, 172) : rand(46, 148);
      spawnParticle({
        mapId: currentScene,
        shape,
        x: px + rand(-9, 9),
        y: py - 12 + rand(-9, 9),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - rand(32, 76),
        ay: shape === 'bubble' ? -16 : (isRibbon ? 70 : 54),
        size: isRibbon ? rand(4.8, 7.8) : (shape === 'bubble' ? rand(4.4, 8.2) : rand(3.6, 6.5)),
        endSize: isRibbon ? rand(3.2, 5.4) : 1.2,
        maxAlpha: 1.0,
        maxLife: rand(1.05, 1.95),
        color: COMM_COLS[i % COMM_COLS.length],
        blend: 'lighter',
        rot: rand(0, TWO_PI),
        vRot: rand(-4.2, 4.2),
        swayAmp: isRibbon ? 16 : 8,
        freq: rand(2.6, 4.4),
      });
    }
  }

  function spawnTeaPartyBlossomShower(nx, ny) {
    const W = getActiveWorldW();
    const H = getActiveWorldH();
    const xNorm = clamp(Number.isFinite(nx) ? nx : 0.50, 0.08, 0.92);
    const yNorm = clamp(Number.isFinite(ny) ? ny : 0.48, 0.08, 0.92);
    const px = xNorm * W;
    const py = yNorm * H;
    const GINKGO_SAKURA = ['#fde047', '#fbbf24', '#fbcfe8', '#f9a8d4', '#fef08a', '#fda4af', '#fffbeb'];

    teaPartyBlossomSec = Math.max(teaPartyBlossomSec, 7.5);
    achievementRings.push({ nx: xNorm, ny: yNorm - 0.02, life: 0, maxLife: 1.25 });
    if (achievementRings.length > 6) achievementRings.shift();

    addWaterRipple(px, py + 12, 118, 62, '253, 224, 71', 1.15, 2.3);
    addWaterRipple(px, py + 12, 82, 44, '249, 168, 212', 1.45, 1.9);

    // Pre-populate canopy-wide golden ginkgo fans, sakura petals, warm hearts & Ghibli stars!
    const total = 56;
    for (let i = 0; i < total; i++) {
      const isSkyShower = i < 34;
      const shape = i % 3 === 0 ? 'ginkgo' : (i % 3 === 1 ? 'petal' : (i % 6 === 2 ? 'heart' : 'star'));
      const ang = (i / total) * TWO_PI + rand(-0.1, 0.1);
      const spd = rand(36, 118);
      spawnParticle({
        mapId: currentScene,
        shape,
        x: isSkyShower ? rand(0.08, 0.92) * W : px + rand(-18, 18),
        y: isSkyShower ? rand(0.04, 0.62) * H : py - 14 + rand(-12, 12),
        vx: isSkyShower ? rand(-24, 34) : Math.cos(ang) * spd,
        vy: isSkyShower ? rand(26, 58) : Math.sin(ang) * spd - rand(22, 54),
        ay: isSkyShower ? 6 : 38,
        size: (shape === 'ginkgo' || shape === 'petal') ? rand(5.0, 8.2) : rand(3.6, 6.4),
        endSize: (shape === 'ginkgo' || shape === 'petal') ? rand(3.8, 6.4) : 1.2,
        maxAlpha: rand(0.86, 1.0),
        maxLife: isSkyShower ? rand(2.6, 5.2) : rand(1.1, 2.1),
        color: GINKGO_SAKURA[i % GINKGO_SAKURA.length],
        blend: 'lighter',
        rot: rand(0, TWO_PI),
        vRot: rand(-2.8, 2.8),
        swayAmp: rand(16, 32),
        freq: rand(1.6, 2.9),
      });
    }
  }

  function spawnLookCodeAuroraBurst(nx, ny) {
    const W = getActiveWorldW();
    const H = getActiveWorldH();
    const xNorm = clamp(Number.isFinite(nx) ? nx : 0.50, 0.05, 0.95);
    const yNorm = clamp(Number.isFinite(ny) ? ny : 0.48, 0.05, 0.95);
    const px = xNorm * W;
    const py = yNorm * H;
    const AURORA_COLS = ['#2dd4bf', '#38bdf8', '#c084fc', '#f472b6', '#a7f3d0', '#fde047', '#fffbeb'];

    auroraRings.push({ nx: xNorm, ny: yNorm - 0.018, life: 0, maxLife: 1.12 });
    if (auroraRings.length > 6) auroraRings.shift();

    addWaterRipple(px, py + 10, 84, 44, '45, 212, 191', 1.38, 2.3);
    addWaterRipple(px, py + 10, 58, 30, '192, 132, 252', 1.68, 1.9);

    const total = 42;
    for (let i = 0; i < total; i++) {
      const ang = (i / total) * TWO_PI + rand(-0.08, 0.08);
      const spd = rand(48, 158);
      const shape = i % 3 === 0 ? 'star' : (i % 3 === 1 ? 'orb' : 'bubble');
      spawnParticle({
        mapId: currentScene,
        shape,
        x: px + rand(-9, 9),
        y: py - 10 + rand(-9, 9),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - rand(22, 58),
        ay: shape === 'bubble' ? -15 : 52,
        size: shape === 'bubble' ? rand(4.4, 8.2) : rand(3.4, 6.6),
        endSize: 1.2,
        maxAlpha: 1.0,
        maxLife: rand(0.95, 1.85),
        color: AURORA_COLS[i % AURORA_COLS.length],
        blend: 'lighter',
        vRot: rand(-3.5, 3.5),
      });
    }
  }

  function spawnFootstepPuff(nx, ny, opts) {
    const nowMs = Date.now();
    const actor = (opts && opts.actor) || 'player';
    if (actor === 'pet') {
      if (nowMs - walkTracker.lastPetMs < 65) return;
      walkTracker.lastPetMs = nowMs;
    } else {
      if (nowMs - walkTracker.lastPlayerMs < 65) return;
      walkTracker.lastPlayerMs = nowMs;
    }

    const W = getActiveWorldW();
    const H = getActiveWorldH();
    const mapId = (opts && opts.mapId) || currentScene || 'studio';
    const sc = clamp(Number(opts && opts.scale) || 1.0, 0.55, 1.35);
    const xNorm = clamp(Number.isFinite(nx) ? nx : 0.50, 0.03, 0.97);
    const yNorm = clamp(Number.isFinite(ny) ? ny : 0.55, 0.04, 0.97);
    const px = xNorm * W;
    const py = yNorm * H;

    // 1) Sanctuary Water-Mirror Pond & Shallow Bridge Edge: Silky sky-blue concentric step ripples!
    if (mapId === 'sanctuary') {
      const aw = ANCHORS.sanctuary.altarWaterCenter;
      const pondDist = Math.hypot(xNorm - aw.x, (yNorm - aw.y) * 1.28);
      if (pondDist < 0.305) {
        addWaterRipple(px, py, 28 * sc, 14 * sc, '125, 211, 252', 1.45, 1.5);
        for (let w = 0; w < 2; w++) {
          spawnParticle({
            mapId,
            shape: 'pixel',
            x: px + rand(-6, 6),
            y: py + rand(-3, 3),
            vx: rand(-16, 16),
            vy: rand(-24, -10),
            ay: 55,
            size: rand(1.8, 3.0) * sc,
            endSize: 0.8,
            maxAlpha: 0.78,
            maxLife: rand(0.45, 0.78),
            color: w === 0 ? '#bae6fd' : '#6ee7b7',
            blend: 'lighter',
          });
        }
        return;
      }
    }

    // 2) Stone-Arch Causeway & Cloud Bridges vs Meadow Lawn vs Indoor Warm Floor (#344 v17.0!)
    const onStoneBridge = mapId === 'lighthouse' && xNorm >= 0.35 && xNorm <= 0.82 && yNorm >= 0.49 && yNorm <= 0.85;
    const onCloudBridge = mapId === 'neighbor' && (xNorm <= 0.31 || xNorm >= 0.75);
    const isLawn = !onStoneBridge && !onCloudBridge && (mapId === 'sanctuary' || mapId === 'neighbor' || mapId === 'workshop' || mapId === 'lighthouse');
    const puffCol = onStoneBridge
      ? 'rgba(254, 243, 199, 0.76)'
      : onCloudBridge
        ? 'rgba(224, 242, 254, 0.82)'
        : isLawn
          ? 'rgba(209, 250, 229, 0.78)'
          : mapId === 'palace'
            ? 'rgba(254, 240, 138, 0.76)'
            : 'rgba(254, 243, 199, 0.72)';
    const moteCols = onStoneBridge
      ? ['#fde68a', '#fef3c7', '#bae6fd']
      : onCloudBridge
        ? ['#bae6fd', '#fffbeb', '#fde68a']
        : isLawn
          ? ['#6ee7b7', '#86efac', '#fde68a', '#bae6fd']
          : mapId === 'palace'
            ? ['#fbbf24', '#fde68a', '#fb7185']
            : ['#fde68a', '#fef3c7', '#fdba74'];

    for (let k = 0; k < 2; k++) {
      spawnParticle({
        mapId,
        shape: 'puff',
        x: px + rand(-5, 5) * sc,
        y: py + rand(-2, 3) * sc,
        vx: rand(-12, 12),
        vy: rand(-15, -5),
        size: rand(2.8, 4.4) * sc,
        endSize: rand(5.8, 8.6) * sc,
        maxAlpha: rand(0.34, 0.52),
        maxLife: rand(0.46, 0.76),
        color: puffCol,
        blend: 'lighter',
      });
    }

    spawnParticle({
      mapId,
      shape: isLawn ? (Math.random() < 0.5 ? 'petal' : 'star') : 'glow',
      x: px + rand(-6, 6) * sc,
      y: py - 2 + rand(-3, 3) * sc,
      vx: rand(-14, 14),
      vy: rand(-22, -9),
      size: rand(2.2, 3.6) * sc,
      endSize: 0.9,
      maxAlpha: rand(0.62, 0.88),
      maxLife: rand(0.52, 0.88),
      color: pick(moteCols),
      blend: 'lighter',
      rot: rand(0, TWO_PI),
      vRot: rand(-2.5, 2.5),
    });
  }

  function spawnBurst(nx, ny, colorOrOpts, kindArg) {
    const W = getActiveWorldW();
    const H = getActiveWorldH();
    const px = clamp(Number.isFinite(nx) ? nx : 0.5, 0.02, 0.98) * W;
    const py = clamp(Number.isFinite(ny) ? ny : 0.5, 0.02, 0.98) * H;

    let color = '#fde047';
    let kind = kindArg || 'sparkle';
    let count = 24;

    if (typeof colorOrOpts === 'string') {
      color = colorOrOpts;
    } else if (colorOrOpts && typeof colorOrOpts === 'object') {
      color = colorOrOpts.color || color;
      kind = colorOrOpts.kind || kind;
      count = colorOrOpts.count || count;
    }

    if (kind === 'fireworks' || kind === 'celebrate') {
      launchFireworks({ x: nx, y: ny, count: 5 });
      return;
    }
    if (kind === 'friend' || kind === 'heart') {
      spawnFriendHeartBurst(nx, ny);
      return;
    }
    if (kind === 'wardrobe' || kind === 'outfit') {
      spawnWardrobeSparkleBurst(nx, ny);
      return;
    }
    if (kind === 'snapshot' || kind === 'polaroid' || kind === 'camera') {
      spawnSnapshotFlashBurst(nx, ny);
      return;
    }
    if (kind === 'tea' || kind === 'teaGifted') {
      spawnTeaGiftBurst(nx, ny);
      return;
    }
    if (kind === 'achievement' || kind === 'medal' || kind === 'badge') {
      spawnAchievementRingBurst(nx, ny);
      return;
    }
    if (kind === 'gacha' || kind === 'ribbon' || kind === 'capsule') {
      spawnGachaRibbonBurst(nx, ny);
      return;
    }
    if (kind === 'tour' || kind === 'stardust') {
      spawnTourStardustTrail(nx, ny);
      return;
    }
    if (kind === 'luckyColor' || kind === 'rainbow') {
      spawnLuckyColorBurst(nx, ny, typeof colorOrOpts === 'object' ? colorOrOpts : null);
      return;
    }
    if (kind === 'toast' || kind === 'toastClink' || kind === 'clink') {
      spawnToastClinkBurst(nx, ny);
      return;
    }
    if (kind === 'commission' || kind === 'commissionCleared') {
      spawnCommissionRibbonBurst(nx, ny);
      return;
    }
    if (kind === 'teaParty' || kind === 'ginkgo' || kind === 'blossomShower') {
      spawnTeaPartyBlossomShower(nx, ny);
      return;
    }
    if (kind === 'lookCode' || kind === 'aurora') {
      spawnLookCodeAuroraBurst(nx, ny);
      return;
    }
    if (kind === 'footstep' || kind === 'step' || kind === 'puff') {
      spawnFootstepPuff(nx, ny, typeof colorOrOpts === 'object' ? colorOrOpts : null);
      return;
    }

    if (kind === 'elixir' || kind === 'water' || kind === 'blindbox') count = 36;
    else if (kind === 'build' || kind === 'upgrade') count = 32;

    addWaterRipple(px, py, 56, 30, kind === 'elixir' ? '196, 181, 253' : '253, 224, 71', 1.15, 2.0);

    for (let i = 0; i < count; i++) {
      const ang = (i / count) * TWO_PI + rand(-0.2, 0.2);
      const spd = rand(38, 135);
      const shape =
        kind === 'build' || kind === 'upgrade' ? (i % 2 === 0 ? 'spark' : 'star') :
        kind === 'elixir' ? (i % 2 === 0 ? 'star' : 'orb') :
        i % 3 === 0 ? 'star' : 'glow';

      spawnParticle({
        mapId: currentScene,
        shape,
        x: px + rand(-6, 6),
        y: py + rand(-6, 6),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - rand(18, 52),
        ay: 95,
        size: rand(2.8, 5.8),
        endSize: 0.8,
        maxAlpha: 1.0,
        maxLife: rand(0.75, 1.55),
        color: i % 4 === 0 ? '#ffffff' : color,
        blend: 'lighter',
        vRot: rand(-4, 4),
      });
    }
  }

  function spawnRipple(nx, ny, rgbStr) {
    const W = getActiveWorldW();
    const H = getActiveWorldH();
    addWaterRipple(nx * W, ny * H, 42, 22, rgbStr || '125, 211, 252', 1.25, 1.8);
  }

  function onMapChanged(toMap) {
    if (!toMap) return;
    if (toMap !== currentScene) {
      prewarmScene(toMap);
    }
  }

  function setMapAnchors(mapId, patch) {
    if (!ANCHORS[mapId] || !patch || typeof patch !== 'object') return;
    Object.assign(ANCHORS[mapId], patch);
  }

  function bindStateBus() {
    if (stateBound) return;
    const ds = getDS();
    if (!ds || typeof ds.on !== 'function') return;
    stateBound = true;

    ds.on('tree:modeChanged', () => {
      if (currentScene === 'sanctuary') {
        prewarmScene('sanctuary');
        spawnBurst(0.50, 0.45, '#6ee7b7', 'elixir');
      }
    });

    // v12.0 Sanctuary Tree Tea-Party Golden Ginkgo × Sakura Shower & Look-Code Aurora Ring (#274!)
    let lastTeaPartyMs = 0;
    const onSanctuaryTeaParty = payload => {
      const nowMs = Date.now();
      if (nowMs - lastTeaPartyMs < 320) return;
      lastTeaPartyMs = nowMs;
      const tx = (payload && Number.isFinite(payload.x)) ? payload.x : ANCHORS.sanctuary.altarWaterCenter.x;
      const ty = (payload && Number.isFinite(payload.y)) ? payload.y : ANCHORS.sanctuary.altarWaterCenter.y;
      spawnTeaPartyBlossomShower(tx, ty);
    };
    ds.on('sanctuary:teaParty', onSanctuaryTeaParty);
    ds.on('tree:teaParty', onSanctuaryTeaParty);

    let lastLookCodeMs = 0;
    const onLookCodeApplied = payload => {
      const nowMs = Date.now();
      if (nowMs - lastLookCodeMs < 260) return;
      lastLookCodeMs = nowMs;
      const st = ds.state;
      const lx = (payload && Number.isFinite(payload.x)) ? payload.x : (st && st.playerPos ? st.playerPos.x : 0.50);
      const ly = (payload && Number.isFinite(payload.y)) ? payload.y : (st && st.playerPos ? st.playerPos.y - 0.02 : 0.48);
      spawnLookCodeAuroraBurst(lx, ly);
    };
    ds.on('wardrobe:lookCodeApplied', onLookCodeApplied);
    ds.on('wardrobe:lookCodeImported', onLookCodeApplied);
    ds.on('wardrobe:lookCodeClaimed', onLookCodeApplied);
    ds.on('sg:checkToggled', () => {
      const st = ds.state;
      if (st && st.playerPos) spawnBurst(st.playerPos.x, st.playerPos.y - 0.02, '#6ee7b7', 'sparkle');
    });
    ds.on('workshop:recommendationApplied', () => {
      const st = ds.state;
      if (st && st.playerPos) spawnBurst(st.playerPos.x, st.playerPos.y - 0.02, '#fde047', 'build');
    });

    ds.on('astral:started', () => {
      const st = ds.state;
      if (st && st.playerPos) {
        spawnBurst(st.playerPos.x, st.playerPos.y, '#38bdf8', 'astral');
      }
    });

    // v4.0 108-Outfit Wardrobe Transformation & 6-Department Garden Instant Switch!
    const onWardrobeChange = payload => {
      const st = ds.state;
      const wx = (payload && Number.isFinite(payload.x)) ? payload.x : (st && st.playerPos ? st.playerPos.x : 0.50);
      const wy = (payload && Number.isFinite(payload.y)) ? payload.y : (st && st.playerPos ? st.playerPos.y - 0.02 : 0.48);
      spawnWardrobeSparkleBurst(wx, wy);
    };
    ds.on('wardrobe:equipped', onWardrobeChange);
    ds.on('wardrobe:changed', onWardrobeChange);
    ds.on('wardrobe:unlocked', onWardrobeChange);
    ds.on('wardrobe:deptOutfitEquipped', onWardrobeChange);
    ds.on('wardrobe:ootdClaimed', () => launchFireworks({ count: 4 }));
    ds.on('wardrobe:themeBonusClaimed', () => launchFireworks({ count: 4 }));
    ds.on('neighbor:passportClaimed', () => launchFireworks({ count: 5 }));
    ds.on('garden:passportClaimed', () => launchFireworks({ count: 5 }));
    ds.on('player:footstep', p => {
      if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) {
        spawnFootstepPuff(p.x, p.y, { mapId: p.mapId, actor: 'player' });
      }
    });
    ds.on('pet:footstep', p => {
      if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) {
        spawnFootstepPuff(p.x, p.y, { mapId: p.mapId, actor: 'pet', scale: 0.78 });
      }
    });

    // v10.0 Lucky-Color Compass Rainbow Starlight & Garden Blessing / Status Sign (#239!)
    let lastLuckyColorMs = 0;
    ds.on('wardrobe:luckyColorEquipped', payload => {
      const nowMs = Date.now();
      if (nowMs - lastLuckyColorMs < 260) return;
      lastLuckyColorMs = nowMs;
      const st = ds.state;
      const lx = (payload && Number.isFinite(payload.x)) ? payload.x : (st && st.playerPos ? st.playerPos.x : 0.50);
      const ly = (payload && Number.isFinite(payload.y)) ? payload.y : (st && st.playerPos ? st.playerPos.y - 0.02 : 0.48);
      spawnLuckyColorBurst(lx, ly, payload);
    });
    const onGardenBlessing = () => {
      const st = ds.state;
      if (st && st.playerPos) spawnBurst(st.playerPos.x, st.playerPos.y - 0.02, '#6ee7b7', 'sparkle');
    };
    ds.on('garden:blessingPosted', onGardenBlessing);
    ds.on('garden:blessingPinned', onGardenBlessing);
    ds.on('neighbor:blessingPosted', onGardenBlessing);
    ds.on('neighbor:blessingClaimed', onGardenBlessing);
    const onStatusSign = () => {
      const d08 = getPlayerDeskAnchor(ds.state, ds);
      spawnBurst(d08.x, d08.y - 0.02, '#7dd3fc', 'sparkle');
    };
    ds.on('desk:statusSignCopied', onStatusSign);
    ds.on('desk:statusSignClaimed', onStatusSign);

    // v5.0 OOTD Polaroid Lookbook Snapshot Shutter Flash & Starlight (#155!)
    const onSnapshot = payload => {
      const st = ds.state;
      const sx = (payload && Number.isFinite(payload.x)) ? payload.x : (st && st.playerPos ? st.playerPos.x : 0.50);
      const sy = (payload && Number.isFinite(payload.y)) ? payload.y : (st && st.playerPos ? st.playerPos.y - 0.02 : 0.48);
      spawnSnapshotFlashBurst(sx, sy);
    };
    ds.on('wardrobe:snapshot', onSnapshot);
    ds.on('wardrobe:lookbookExported', onSnapshot);

    // v8.0 Wardrobe Lucky Gacha Capsule Ribbon & Starlight Celebration (#206!)
    let lastGachaBurstMs = 0;
    const onGachaUnlocked = payload => {
      const nowMs = Date.now();
      if (nowMs - lastGachaBurstMs < 320) return;
      lastGachaBurstMs = nowMs;
      const st = ds.state;
      const gx = (payload && Number.isFinite(payload.x)) ? payload.x : (st && st.playerPos ? st.playerPos.x : 0.50);
      const gy = (payload && Number.isFinite(payload.y)) ? payload.y : (st && st.playerPos ? st.playerPos.y - 0.02 : 0.48);
      spawnGachaRibbonBurst(gx, gy);
    };
    ds.on('wardrobe:gachaUnlocked', onGachaUnlocked);
    ds.on('wardrobe:gachaRolled', onGachaUnlocked);
    ds.on('weekly:reportClaimed', () => {
      const d08 = getPlayerDeskAnchor(ds.state, ds);
      spawnGachaRibbonBurst(d08.x, d08.y - 0.02);
    });

    ds.on('neighbor:deptChanged', () => {
      if (currentScene === 'neighbor') {
        prewarmScene('neighbor');
      }
    });
    let lastCoopClaimMs = 0;
    const onCoopClaimed = () => {
      const nowMs = Date.now();
      if (nowMs - lastCoopClaimMs < 600) return;
      lastCoopClaimMs = nowMs;
      launchFireworks({ count: 5 });
    };
    ds.on('deptCoop:claimed', onCoopClaimed);
    ds.on('neighbor:coopClaimed', onCoopClaimed);
    const onCoopStep = () => {
      const st = ds.state;
      if (st && st.playerPos) spawnBurst(st.playerPos.x, st.playerPos.y - 0.02, '#fde047', 'sparkle');
    };
    ds.on('deptCoop:contributed', onCoopStep);
    ds.on('neighbor:coopUpdated', onCoopStep);

    // v9.0 Xiaodu 45s Grand World Tour Stardust Trail & Goose Honor Gift (#223!)
    let lastTourStepMs = 0;
    const onTourStep = payload => {
      const nowMs = Date.now();
      if (nowMs - lastTourStepMs < 180) return;
      lastTourStepMs = nowMs;
      const st = ds.state;
      const sx = (payload && Number.isFinite(payload.x)) ? payload.x : (st && st.playerPos ? st.playerPos.x : 0.50);
      const sy = (payload && Number.isFinite(payload.y)) ? payload.y : (st && st.playerPos ? st.playerPos.y - 0.02 : 0.52);
      const tx = payload && (Number.isFinite(payload.targetX) ? payload.targetX : payload.tx);
      const ty = payload && (Number.isFinite(payload.targetY) ? payload.targetY : payload.ty);
      spawnTourStardustTrail(sx, sy, tx, ty);
    };
    ds.on('tour:step', onTourStep);
    ds.on('tour:started', onTourStep);
    ds.on('tour:stopped', () => {
      tourTrailHoldSec = 0;
    });
    ds.on('tour:completed', () => {
      tourTrailHoldSec = 0;
      launchFireworks({ count: 5 });
    });

    let lastHonorBurstMs = 0;
    const onHonorGift = payload => {
      const nowMs = Date.now();
      if (nowMs - lastHonorBurstMs < 450) return;
      lastHonorBurstMs = nowMs;
      const st = ds.state;
      const hx = (payload && Number.isFinite(payload.x)) ? payload.x : (st && st.playerPos ? st.playerPos.x : 0.50);
      const hy = (payload && Number.isFinite(payload.y)) ? payload.y : (st && st.playerPos ? st.playerPos.y - 0.02 : 0.50);
      spawnAchievementRingBurst(hx, hy);
    };
    ds.on('neighbor:honorGiftClaimed', onHonorGift);
    ds.on('neighbor:honorClaimed', onHonorGift);
    ds.on('dept:honorClaimed', onHonorGift);

    // v6.0 Golden Achievement Medal Star-Ring & Runway Applause / Voucher Celebrations (#172!)
    let lastAchBurstMs = 0;
    ds.on('achievement:unlocked', payload => {
      const nowMs = Date.now();
      if (nowMs - lastAchBurstMs < 450) return;
      lastAchBurstMs = nowMs;
      const st = ds.state;
      const ax = (payload && Number.isFinite(payload.x)) ? payload.x : (st && st.playerPos ? st.playerPos.x : 0.50);
      const ay = (payload && Number.isFinite(payload.y)) ? payload.y : (st && st.playerPos ? st.playerPos.y - 0.02 : 0.50);
      spawnAchievementRingBurst(ax, ay);
    });

    const onRunwayApplaud = payload => {
      const st = ds.state;
      const rx = (payload && Number.isFinite(payload.x)) ? payload.x : (st && st.playerPos ? st.playerPos.x : 0.50);
      const ry = (payload && Number.isFinite(payload.y)) ? payload.y : (st && st.playerPos ? st.playerPos.y - 0.02 : 0.48);
      spawnFriendHeartBurst(rx, ry);
    };
    ds.on('wardrobe:runwayApplauded', onRunwayApplaud);
    ds.on('wardrobe:applaud', onRunwayApplaud);
    ds.on('voucher:redeemed', () => {
      const st = ds.state;
      if (st && st.playerPos) spawnBurst(st.playerPos.x, st.playerPos.y - 0.02, '#fde047', 'sparkle');
    });
    ds.on('workshop:harvestAll', () => {
      const st = ds.state;
      if (st && st.playerPos) spawnBurst(st.playerPos.x, st.playerPos.y - 0.02, '#fde047', 'build');
    });

    // v3.0 Daily Lucky Blind-Box & 3-Mini-Goals Celebration Fireworks!
    ds.on('daily:blindboxOpened', () => {
      const st = ds.state;
      const myDesk = Array.isArray(ds.STUDIO_DESKS) ? (ds.STUDIO_DESKS[st.deskIndex] || ds.STUDIO_DESKS[0]) : null;
      const bx = myDesk ? myDesk.x : (st.playerPos ? st.playerPos.x : 0.5);
      const by = myDesk ? myDesk.y - 0.02 : (st.playerPos ? st.playerPos.y - 0.02 : 0.5);
      spawnBurst(bx, by, '#fde047', 'blindbox');
      spawnBurst(bx, by, '#f472b6', 'sparkle');
    });

    ds.on('daily:taskCompleted', () => {
      const st = ds.state;
      if (st && st.playerPos) {
        spawnBurst(st.playerPos.x, st.playerPos.y - 0.02, '#34d399', 'sparkle');
      }
    });

    ds.on('daily:bonusClaimed', () => {
      launchFireworks({ count: 6 });
    });

    ds.on('vfx:fireworks', payload => {
      launchFireworks(payload || { count: 5 });
    });

    // v3.5 & v5.0 Coworker Friendship & Teh-Tarik Tea Gift Celebration!
    function resolveCoworkerCoords(payload) {
      const st = ds.state;
      let fx = payload && Number.isFinite(payload.x) ? payload.x : null;
      let fy = payload && Number.isFinite(payload.y) ? payload.y : null;
      const cwId = payload && (payload.cwId || payload.id || payload.coworkerId);
      const deskCode = payload && (payload.deskCode || (payload.friend && payload.friend.deskCode));

      if (fx == null && global.DioramaEngine && typeof global.DioramaEngine.getCoworkers === 'function') {
        const cws = global.DioramaEngine.getCoworkers() || [];
        const match = cws.find(c => c && ((cwId && c.id === cwId) || (deskCode && c.deskCode === deskCode)));
        if (match) {
          fx = match.x;
          fy = match.y - 0.02;
        }
      }
      if (fx == null && deskCode && Array.isArray(ds.STUDIO_DESKS)) {
        const dsk = ds.STUDIO_DESKS.find(d => d && d.code === deskCode);
        if (dsk) {
          fx = dsk.x;
          fy = dsk.y - 0.02;
        }
      }
      if (fx == null && st && st.playerPos) {
        fx = st.playerPos.x;
        fy = st.playerPos.y - 0.02;
      }
      return { x: fx ?? 0.5, y: fy ?? 0.5 };
    }

    let lastFriendBurstMs = 0;
    ds.on('friend:added', payload => {
      const nowMs = Date.now();
      if (nowMs - lastFriendBurstMs < 120) return;
      lastFriendBurstMs = nowMs;
      const pos = resolveCoworkerCoords(payload);
      spawnFriendHeartBurst(pos.x, pos.y);
    });

    ds.on('friend:tokenCrafted', payload => {
      const st = ds.state;
      const tx = (payload && Number.isFinite(payload.x)) ? payload.x : (st && st.playerPos ? st.playerPos.x : 0.5);
      const ty = (payload && Number.isFinite(payload.y)) ? payload.y : (st && st.playerPos ? st.playerPos.y - 0.03 : 0.5);
      spawnFriendHeartBurst(tx, ty);
    });

    let lastTeaBurstMs = 0;
    const onTeaGifted = payload => {
      const nowMs = Date.now();
      if (nowMs - lastTeaBurstMs < 120) return;
      lastTeaBurstMs = nowMs;
      const pos = resolveCoworkerCoords(payload);
      spawnTeaGiftBurst(pos.x, pos.y);
    };
    ds.on('friend:teaGifted', onTeaGifted);
    ds.on('friend:giftedTea', onTeaGifted);

    // v11.0 Friend Teh-Tarik Toast Clink & Coco Couture Commission Ribbon Confetti (#257!)
    let lastToastClinkMs = 0;
    const onToastClink = payload => {
      const nowMs = Date.now();
      if (nowMs - lastToastClinkMs < 240) return;
      lastToastClinkMs = nowMs;
      const st = ds.state;
      const tx = (payload && Number.isFinite(payload.x))
        ? payload.x
        : (st && st.playerPos ? st.playerPos.x : 0.50);
      const ty = (payload && Number.isFinite(payload.y))
        ? payload.y
        : (st && st.playerPos ? st.playerPos.y - 0.025 : 0.50);
      spawnToastClinkBurst(tx, ty);
    };
    ds.on('friend:toastClink', onToastClink);
    ds.on('friend:toast', onToastClink);

    let lastCommissionMs = 0;
    const onCommissionCleared = payload => {
      const nowMs = Date.now();
      if (nowMs - lastCommissionMs < 320) return;
      lastCommissionMs = nowMs;
      const st = ds.state;
      const cx = (payload && Number.isFinite(payload.x)) ? payload.x : (st && st.playerPos ? st.playerPos.x : 0.50);
      const cy = (payload && Number.isFinite(payload.y)) ? payload.y : (st && st.playerPos ? st.playerPos.y - 0.02 : 0.48);
      spawnCommissionRibbonBurst(cx, cy);
      launchFireworks({ x: cx, y: Math.max(0.18, cy - 0.14), count: 2 });
    };
    ds.on('wardrobe:commissionCleared', onCommissionCleared);
    ds.on('wardrobe:commissionClaimed', onCommissionCleared);

    const onEchoShell = () => {
      const st = ds.state;
      const ex = (st && st.playerPos) ? st.playerPos.x : 0.36;
      const ey = (st && st.playerPos) ? st.playerPos.y - 0.02 : 0.48;
      spawnBurst(ex, ey, '#7dd3fc', 'sparkle');
    };
    ds.on('lighthouse:echoShellDrawn', onEchoShell);
    ds.on('hrbp:echoShellClaimed', onEchoShell);
    ds.on('echo:claimed', onEchoShell);

    const onHandoffCard = () => {
      const d08 = getPlayerDeskAnchor(ds.state, ds);
      spawnBurst(d08.x, d08.y - 0.02, '#fde047', 'sparkle');
    };
    ds.on('desk:handoffCardClaimed', onHandoffCard);
    ds.on('desk:handoffCopied', onHandoffCard);

    const onDeskSummary = () => {
      const d08 = getPlayerDeskAnchor(ds.state, ds);
      spawnBurst(d08.x, d08.y - 0.02, '#fde047', 'sparkle');
    };
    ds.on('desk:summaryCopied', onDeskSummary);
    ds.on('desk:summaryClaimed', onDeskSummary);

    ds.on('economy:tick', payload => {
      const st = ds.state;
      if (st && st.currentMap === 'workshop' && payload && Array.isArray(payload.builtPadIndices)) {
        const pads = ds.WORKSHOP_PADS || [];
        const W = getActiveWorldW();
        const H = getActiveWorldH();
        payload.builtPadIndices.forEach(idx => {
          const pad = pads[idx];
          if (!pad) return;
          for (let k = 0; k < 5; k++) {
            spawnParticle({
              mapId: 'workshop',
              shape: k % 2 === 0 ? 'orb' : 'star',
              x: pad.x * W + rand(-18, 18),
              y: (pad.y - 0.02) * H,
              vx: rand(-12, 12),
              vy: rand(-52, -26),
              size: rand(3.5, 6.0),
              endSize: 1.2,
              maxAlpha: 1.0,
              maxLife: rand(1.2, 2.2),
              color: '#fde047',
              blend: 'lighter',
            });
          }
        });
      }
    });
  }

  function init(canvas, ctx, logicalW, logicalH) {
    if (canvas && canvas.getContext) {
      canvasRef = canvas;
      ctxRef = ctx || canvas.getContext('2d');
      if (Number.isFinite(logicalW) && Number.isFinite(logicalH) && logicalW > 200 && logicalH > 200) {
        worldW = logicalW;
        worldH = logicalH;
      } else {
        worldW = DEFAULT_W;
        worldH = DEFAULT_H;
      }
    }
    bindStateBus();
    const st = getState();
    prewarmScene((st && st.currentMap) || 'studio');
    return DioramaVFX;
  }

  function render(ctx, dtOrW, maybeMapId, maybeSt) {
    const W = getActiveWorldW();
    const H = getActiveWorldH();
    const dt = Number.isFinite(dtOrW) && dtOrW < 2 ? dtOrW : 0.016;
    renderUnderlay(ctx, W, H, maybeMapId, clockSec, dt);
    renderOverlay(ctx, W, H, maybeMapId, clockSec, dt);
    renderTransition(ctx, W, H, dt);
  }

  function getStats() {
    return {
      version: '20.0.0-cardinal-5map-vfx',
      activeParticles: activeCount,
      poolCapacity: POOL_CAPACITY,
      waterRipples: waterRipples.length,
      lightningArcs: 0,
      achievementRings: achievementRings.length,
      gachaCapsules: gachaCapsules.length,
      auroraRings: auroraRings.length,
      pendingFireworkTimers: fireworkTimers.length,
      zeroUnboundedGrowth:
        pool.length === POOL_CAPACITY &&
        waterRipples.length <= 42 &&
        achievementRings.length <= 6 &&
        gachaCapsules.length <= 6 &&
        auroraRings.length <= 6 &&
        fireworkTimers.length <= 14,
      currentScene,
      worldW,
      worldH,
      transitioning: trans.active,
    };
  }

  function getPoolDiagnostics() {
    return getStats();
  }

  // Auto-bind to DioramaState on load so events work even before engine init
  bindStateBus();

  const DioramaVFX = {
    VERSION: '20.0.0-cardinal-5map-vfx',
    version: '20.0.0-cardinal-5map-vfx',
    ANCHORS,
    NEIGHBOR_DEPT_THEMES,
    isNeighborNightShieldActive,
    init,
    update,
    renderUnderlay,
    renderBack: renderUnderlay,
    renderOverlay,
    renderFront: renderOverlay,
    renderTransition,
    render,
    triggerTransition,
    isTransitioning: () => trans.active,
    onMapChanged,
    prewarmScene,
    spawnBurst,
    spawnFriendHeartBurst,
    spawnWardrobeSparkleBurst,
    spawnSnapshotFlashBurst,
    spawnTeaGiftBurst,
    spawnAchievementRingBurst,
    spawnGachaRibbonBurst,
    spawnTourStardustTrail,
    spawnLuckyColorBurst,
    spawnToastClinkBurst,
    spawnCommissionRibbonBurst,
    spawnTeaPartyBlossomShower,
    spawnLookCodeAuroraBurst,
    spawnFootstepPuff,
    spawnRipple,
    launchFireworks,
    triggerFireworks: launchFireworks,
    setMapAnchors,
    getRadialGlowStamp,
    getStats,
    getPoolDiagnostics,
  };

  global.DioramaVFX = DioramaVFX;
})(typeof window !== 'undefined' ? window : globalThis);
