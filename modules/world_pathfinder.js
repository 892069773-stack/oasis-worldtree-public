/**
 * Diorama Oasis · World Pathfinder & 1-Press Quick-E Interaction Module
 * Core Philosophy: "好玩不复杂" (Playful & Effortless — Silky 1-Click Walk & Instant 1st-Press [E]!)
 *
 * Exports on `window.OasisModules`:
 *   - `window.OasisModules.Pathfinder`
 *   - `window.OasisModules.QuickInteract`
 */
(function (global) {
  'use strict';

  const OasisModules = (global.OasisModules = global.OasisModules || {});

  // ==========================================================================
  // 1. BUILT-IN OBSTACLE TABLES & MAP WALKABILITY GEOMETRY
  // ==========================================================================

  const GRID_COLS = 60;
  const GRID_ROWS = 36;
  const TOTAL_CELLS = GRID_COLS * GRID_ROWS;
  const DX = 1 / GRID_COLS;
  const DY = 1 / GRID_ROWS;
  const DIAG_COST = Math.hypot(DX, DY);
  const DEFAULT_PADDING = 0.012;

  // v31.0 Enlarged 6-Island 36-Seat Office Hall (4 distinct wings: `map_studio`, `wing2`, `wing3`, `wing4`)
  // Upper-right coffee bar removed -> open Pizza Kitchen Doorway alcove at `(0.79, 0.21, standY: 0.30)`!
  const STUDIO_RECT_OBSTACLES = Object.freeze([
    Object.freeze({ id: 'nw_wall',          x1: 0.000, y1: 0.000, x2: 0.245, y2: 0.180 }),
    Object.freeze({ id: 'jukebox_counter',  x1: 0.865, y1: 0.155, x2: 0.958, y2: 0.245 }),
    Object.freeze({ id: 'island_nw',        x1: 0.168, y1: 0.315, x2: 0.382, y2: 0.365 }),
    Object.freeze({ id: 'island_ne',        x1: 0.618, y1: 0.315, x2: 0.812, y2: 0.365 }),
    Object.freeze({ id: 'island_mw',        x1: 0.158, y1: 0.535, x2: 0.376, y2: 0.585 }),
    Object.freeze({ id: 'island_me',        x1: 0.624, y1: 0.535, x2: 0.842, y2: 0.585 }),
    Object.freeze({ id: 'island_sw',        x1: 0.148, y1: 0.755, x2: 0.372, y2: 0.805 }),
    Object.freeze({ id: 'island_se',        x1: 0.628, y1: 0.755, x2: 0.852, y2: 0.805 }),
  ]);

  const STUDIO_CRYSTAL_ELLIPSE = Object.freeze({
    cx: 0.500,
    cy: 0.530,
    rx: 0.028,
    ry: 0.020,
  });

  const WORKSHOP_RECT_OBSTACLES = Object.freeze([
    Object.freeze({ id: 'north_shop_roof', x1: 0.405, y1: 0.000, x2: 0.595, y2: 0.255 }),
  ]);

  // v31.0 Sacred World Tree & Central Glowing Wishing Pool (`maps/map_sanctuary.webp?v=31.0`)
  // Circular stone rim around central pool `(0.50, 0.59)` + 4 bridges + right leadership signboard
  const SANCTUARY_POND_GEOM = Object.freeze({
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

  // Dedicated `gacha` Sanctuary (`maps/map_gacha.webp`):
  // Open Constellation Compass Plaza (`x: 0.25..0.75, y: 0.38..0.84`) + side stone bridges (`x: 0.06..0.94, y: 0.50..0.60`)
  // + bottom stone staircase (`x: 0.44..0.56, y: 0.80..0.92`), keeping surrounding starry reflection pool blocked!
  const GACHA_WALK_GEOM = Object.freeze({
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

  const MAP_OUTER_BOUNDS = Object.freeze({
    studio:            Object.freeze({ minX: 0.042, maxX: 0.958, minY: 0.145, maxY: 0.935 }),
    plaza:             Object.freeze({ minX: 0.080, maxX: 0.920, minY: 0.220, maxY: 0.880 }),
    pizza_kitchen:     Object.freeze({ minX: 0.120, maxX: 0.880, minY: 0.360, maxY: 0.900 }),
    workshop:          Object.freeze({ minX: 0.025, maxX: 0.975, minY: 0.120, maxY: 0.960 }),
    sanctuary:         Object.freeze({ minX: 0.085, maxX: 0.915, minY: 0.380, maxY: 0.935 }),
    palace:            Object.freeze({ minX: 0.160, maxX: 0.840, minY: 0.330, maxY: 0.915 }),
    gallery:           Object.freeze({ minX: 0.085, maxX: 0.915, minY: 0.245, maxY: 0.915 }),
    gallery_pizza:     Object.freeze({ minX: 0.030, maxX: 0.970, minY: 0.580, maxY: 0.900 }),
    gallery_architect: Object.freeze({ minX: 0.030, maxX: 0.970, minY: 0.580, maxY: 0.900 }),
    gallery_prod:      Object.freeze({ minX: 0.030, maxX: 0.970, minY: 0.580, maxY: 0.900 }),
    gallery_biz:       Object.freeze({ minX: 0.030, maxX: 0.970, minY: 0.580, maxY: 0.900 }),
    neighbor:          Object.freeze({ minX: 0.025, maxX: 0.975, minY: 0.120, maxY: 0.960 }),
    lighthouse:        Object.freeze({ minX: 0.045, maxX: 0.930, minY: 0.355, maxY: 0.745 }),
    gacha:             Object.freeze({ minX: 0.060, maxX: 0.940, minY: 0.380, maxY: 0.920 }),
  });

  // Moonlit BP Healing Temple walkable courtyard + south bridge (`sanctuaryMode === 'bp_healing'`)
  const SANCTUARY_BP_TEMPLE_GEOM = Object.freeze({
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

  // v31.0 Stormy Misty Lighthouse (`maps/map_lighthouse.webp?v=31.0`):
  // Left stormy rocky shore (`x: 0.06..0.28`) -> wooden suspension bridge -> warm golden right lighthouse terrace (`x: 0.78..0.90`)
  const LIGHTHOUSE_CTRL_PTS = Object.freeze([
    { x: 0.060, y: 0.678 },
    { x: 0.140, y: 0.668 },
    { x: 0.220, y: 0.646 },
    { x: 0.295, y: 0.622 },
    { x: 0.395, y: 0.590 },
    { x: 0.505, y: 0.556 },
    { x: 0.610, y: 0.514 },
    { x: 0.710, y: 0.470 },
    { x: 0.795, y: 0.448 },
  ]);

  const LIGHTHOUSE_GEOM = Object.freeze({
    plazaCx: 0.825,
    plazaCy: 0.442,
    rx: 0.095,
    ry: 0.060,
    bridgeHalfWidth: 0.042,
    subSteps: 16,
    ctrlPts: LIGHTHOUSE_CTRL_PTS,
  });

  function catmullRomPoint(p0, p1, p2, p3, t) {
    const t2 = t * t;
    const t3 = t2 * t;
    return {
      x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
      y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
    };
  }

  const LIGHTHOUSE_CURVE = (function buildSpline() {
    const pts = [];
    const n = LIGHTHOUSE_CTRL_PTS.length;
    const subSteps = LIGHTHOUSE_GEOM.subSteps;
    for (let i = 0; i < n - 1; i++) {
      const p0 = LIGHTHOUSE_CTRL_PTS[Math.max(0, i - 1)];
      const p1 = LIGHTHOUSE_CTRL_PTS[i];
      const p2 = LIGHTHOUSE_CTRL_PTS[Math.min(n - 1, i + 1)];
      const p3 = LIGHTHOUSE_CTRL_PTS[Math.min(n - 1, i + 2)];
      const steps = i === n - 2 ? subSteps + 1 : subSteps;
      for (let s = 0; s < steps; s++) {
        pts.push(catmullRomPoint(p0, p1, p2, p3, s / subSteps));
      }
    }
    return pts;
  })();

  function pointToSegmentDist(px, py, ax, ay, bx, by) {
    const vx = bx - ax;
    const vy = by - ay;
    const lenSq = vx * vx + vy * vy;
    if (lenSq < 1e-9) return Math.hypot(px - ax, py - ay);
    const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq));
    return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
  }

  function isPointInInflatedRect(x, y, r, pad) {
    return (
      x > r.x1 - pad &&
      x < r.x2 + pad &&
      y > r.y1 - pad &&
      y < r.y2 + pad
    );
  }

  // Exact Liang-Barsky slab segment-vs-inflated-AABB intersection check
  function segmentIntersectsInflatedRect(ax, ay, bx, by, r, pad) {
    const minX = r.x1 - pad;
    const maxX = r.x2 + pad;
    const minY = r.y1 - pad;
    const maxY = r.y2 + pad;

    const dx = bx - ax;
    const dy = by - ay;
    let tMin = 0.0;
    let tMax = 1.0;

    if (Math.abs(dx) < 1e-9) {
      if (ax <= minX || ax >= maxX) return false;
    } else {
      const invX = 1.0 / dx;
      let t1 = (minX - ax) * invX;
      let t2 = (maxX - ax) * invX;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      if (t1 > tMin) tMin = t1;
      if (t2 < tMax) tMax = t2;
      if (tMin >= tMax) return false;
    }

    if (Math.abs(dy) < 1e-9) {
      if (ay <= minY || ay >= maxY) return false;
    } else {
      const invY = 1.0 / dy;
      let t1 = (minY - ay) * invY;
      let t2 = (maxY - ay) * invY;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      if (t1 > tMin) tMin = t1;
      if (t2 < tMax) tMax = t2;
      if (tMin >= tMax) return false;
    }

    return tMin < tMax;
  }

  function isOnSanctuaryBridge(theta, halfAng) {
    const absT = Math.abs(theta);
    return (
      Math.abs(absT - Math.PI * 0.25) <= halfAng ||
      Math.abs(absT - Math.PI * 0.75) <= halfAng
    );
  }

  function isWalkableBuiltIn(mapId, x, y, pad, isAstral) {
    const key = mapId || 'studio';
    const b = MAP_OUTER_BOUNDS[key] || MAP_OUTER_BOUNDS.studio;
    const edgePad = Math.min(pad * 0.35, 0.004);
    if (x < b.minX + edgePad || x > b.maxX - edgePad || y < b.minY + edgePad || y > b.maxY - edgePad) {
      return false;
    }

    if (key === 'lighthouse') {
      const g = LIGHTHOUSE_GEOM;
      const plazaNorm = Math.hypot((x - g.plazaCx) / g.rx, (y - g.plazaCy) / g.ry);
      if (plazaNorm <= 1.0) return true;
      const bridgeLimit = Math.max(0.026, g.bridgeHalfWidth - Math.min(pad * 0.35, 0.005));
      for (let i = 0; i < LIGHTHOUSE_CURVE.length - 1; i++) {
        const pA = LIGHTHOUSE_CURVE[i];
        const pB = LIGHTHOUSE_CURVE[i + 1];
        if (pointToSegmentDist(x, y, pA.x, pA.y, pB.x, pB.y) <= bridgeLimit) {
          return true;
        }
      }
      return false;
    }

    if (key === 'neighbor' || key === 'workshop') {
      // Wide sunlit manor courtyard across all 11 department farms (`y >= 0.16` 100% open!)
      if (!isAstral) {
        const roofPad = Math.min(pad, 0.006);
        for (let i = 0; i < WORKSHOP_RECT_OBSTACLES.length; i++) {
          if (isPointInInflatedRect(x, y, WORKSHOP_RECT_OBSTACLES[i], roofPad)) return false;
        }
      }
      return true;
    }

    if (isAstral) return true;

    if (key === 'plaza') {
      return true;
    }

    if (key === 'pizza_kitchen') {
      return true;
    }

    if (
      key === 'gallery_pizza' ||
      key === 'gallery_architect' ||
      key === 'gallery_prod' ||
      key === 'gallery_biz'
    ) {
      return true;
    }

    if (key === 'palace') {
      const d = Math.hypot((x - 0.500) / (0.065 + pad), (y - 0.295) / (0.040 + pad));
      return d >= 1.0;
    }

    if (key === 'gallery') {
      const d = Math.hypot((x - 0.500) / (0.048 + pad), (y - 0.285) / (0.030 + pad));
      return d >= 1.0;
    }

    if (key === 'gacha') {
      const g = GACHA_WALK_GEOM;
      const effPad = Math.min(pad * 0.65, 0.008);
      const rxEff = Math.max(0.10, g.plazaRx - effPad);
      const ryEff = Math.max(0.10, g.plazaRy - effPad);
      if (Math.hypot((x - g.plazaCx) / rxEff, (y - g.plazaCy) / ryEff) <= 1.0) {
        return true;
      }
      if (
        x >= g.bridgeMinX + effPad * 0.5 &&
        x <= g.bridgeMaxX - effPad * 0.5 &&
        y >= g.bridgeMinY + effPad &&
        y <= g.bridgeMaxY - effPad
      ) {
        return true;
      }
      if (
        x >= g.stairMinX + effPad &&
        x <= g.stairMaxX - effPad &&
        y >= g.stairMinY &&
        y <= g.stairMaxY - effPad * 0.5
      ) {
        return true;
      }
      return false;
    }

    if (key === 'sanctuary') {
      const isBpTemple = Boolean(
        typeof global.getOasisSanctuaryMode === 'function' && global.getOasisSanctuaryMode() === 'bp_healing'
      );
      if (isBpTemple) {
        const bp = SANCTUARY_BP_TEMPLE_GEOM;
        const effPad = Math.min(pad * 0.5, 0.006);
        if (Math.hypot((x - bp.courtCx) / Math.max(0.10, bp.courtRx - effPad), (y - bp.courtCy) / Math.max(0.08, bp.courtRy - effPad)) <= 1.0) {
          return true;
        }
        if (x >= bp.stepsMinX + effPad && x <= bp.stepsMaxX - effPad && y >= bp.stepsMinY + effPad && y <= bp.stepsMaxY) {
          return true;
        }
        if (x >= bp.bridgeMinX + effPad && x <= bp.bridgeMaxX - effPad && y >= bp.bridgeMinY && y <= bp.bridgeMaxY - effPad * 0.5) {
          return true;
        }
        return false;
      }

      const g = SANCTUARY_POND_GEOM;
      // v31.0 Sacred World Tree & Central Glowing Wishing Pool:
      // Walk freely around the circular stone rim, 4 stone bridges & right signboard; keep wishing pool water & upper roots blocked!
      if (g.isWishingPoolCenter) {
        const dPool = Math.hypot((x - g.cx) / (g.rxIn + pad * 0.65), (y - g.cy) / (g.ryIn + pad * 0.65));
        if (dPool < 1.0) return false;
        const dRoots = Math.hypot((x - g.trunkCx) / (g.trunkRx + pad * 0.5), (y - g.trunkCy) / (g.trunkRy + pad * 0.5));
        if (dRoots < 1.0) return false;
        return true;
      }
      const dTrunk = Math.hypot((x - g.trunkCx) / (g.trunkRx + pad), (y - g.trunkCy) / (g.trunkRy + pad));
      if (dTrunk < 1.0) return false;

      const rxInEff = Math.max(0.05, g.rxIn - pad * 0.55);
      const ryInEff = Math.max(0.05, g.ryIn - pad * 0.55);
      const rxOutEff = g.rxOut + pad * 0.55;
      const ryOutEff = g.ryOut + pad * 0.55;

      const rIn = Math.hypot((x - g.cx) / rxInEff, (y - g.cy) / ryInEff);
      const rOut = Math.hypot((x - g.cx) / rxOutEff, (y - g.cy) / ryOutEff);
      if (rIn <= 1.0 || rOut >= 1.0) return true;

      const theta = Math.atan2((y - g.cy) / g.ryOut, (x - g.cx) / g.rxOut);
      const halfAngEff = Math.max(0.26, g.bridgeHalfAng - pad * 1.8);
      return isOnSanctuaryBridge(theta, halfAngEff);
    }

    // Default: `studio`
    // v32.1 Mega 80-Seat Country Office Wings (CN / US / SG / JP):
    // Wide open central cross corridors (`x: 0.44..0.56`, `y: 0.47..0.57`) + open aisles across all 4 bays (`x: 0.10..0.90, y: 0.20..0.90`)
    // + Grand North Archway `(0.500, 0.145)` & Country Wing Signpost `(0.375, 0.195)`!
    if (global.OASIS_MVP_MODE !== false) {
      if (x < 0.085 + edgePad || x > 0.915 - edgePad || y < 0.145 + edgePad || y > 0.915 - edgePad) {
        return false;
      }
      // Keep decorative far-north bamboo/window wall corners clear while keeping North Archway (`0.34..0.66`) open!
      if (y < 0.192 && (x < 0.340 || x > 0.660)) {
        return false;
      }
      return true;
    }

    for (let i = 0; i < STUDIO_RECT_OBSTACLES.length; i++) {
      if (isPointInInflatedRect(x, y, STUDIO_RECT_OBSTACLES[i], pad)) return false;
    }
    const cry = STUDIO_CRYSTAL_ELLIPSE;
    const dCry = Math.hypot((x - cry.cx) / (cry.rx + pad), (y - cry.cy) / (cry.ry + pad));
    if (dCry < 1.0) return false;

    return true;
  }

  const SAFETY_RING_DIRS = Object.freeze([
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [0.7071, 0.7071], [-0.7071, 0.7071], [0.7071, -0.7071], [-0.7071, -0.7071],
  ]);

  function checkPointWalkable(mapId, x, y, pad, isAstral, isWalkableFn) {
    if (!isWalkableBuiltIn(mapId, x, y, pad, isAstral)) {
      return false;
    }
    if (typeof isWalkableFn === 'function') {
      if (!isWalkableFn(x, y)) return false;
      if (pad > 0.002 && mapId !== 'lighthouse' && mapId !== 'neighbor' && mapId !== 'workshop') {
        const probe = pad * 0.75;
        for (let i = 0; i < SAFETY_RING_DIRS.length; i++) {
          const dir = SAFETY_RING_DIRS[i];
          if (!isWalkableFn(x + dir[0] * probe, y + dir[1] * probe)) {
            return false;
          }
        }
      }
    }
    return true;
  }

  function hasLineOfSightInternal(mapId, ax, ay, bx, by, pad, isAstral, isWalkableFn) {
    const key = mapId || 'studio';
    const rectPad = Math.max(0, pad * 0.92);

    if (!isAstral) {
      if (key === 'studio' && global.OASIS_MVP_MODE === false) {
        for (let i = 0; i < STUDIO_RECT_OBSTACLES.length; i++) {
          if (segmentIntersectsInflatedRect(ax, ay, bx, by, STUDIO_RECT_OBSTACLES[i], rectPad)) {
            return false;
          }
        }
      } else if (key === 'workshop' || key === 'neighbor') {
        const roofPad = Math.min(rectPad, 0.006);
        for (let i = 0; i < WORKSHOP_RECT_OBSTACLES.length; i++) {
          if (segmentIntersectsInflatedRect(ax, ay, bx, by, WORKSHOP_RECT_OBSTACLES[i], roofPad)) {
            return false;
          }
        }
      }
    }

    const dist = Math.hypot(bx - ax, by - ay);
    if (dist < 1e-6) {
      return checkPointWalkable(key, ax, ay, rectPad, isAstral, isWalkableFn);
    }

    const steps = Math.max(2, Math.ceil(dist / 0.006));
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const sx = ax + (bx - ax) * u;
      const sy = ay + (by - ay) * u;
      if (!checkPointWalkable(key, sx, sy, rectPad, isAstral, isWalkableFn)) {
        return false;
      }
    }
    return true;
  }

  // ==========================================================================
  // 2. SPIRAL SEARCH FOR OBSTACLE-EMBEDDED CLICKS & STARTS
  // ==========================================================================

  function spiralSearchWalkable(mapId, rawX, rawY, pad, isAstral, isWalkableFn, biasX, biasY) {
    const key = mapId || 'studio';
    const b = MAP_OUTER_BOUNDS[key] || MAP_OUTER_BOUNDS.studio;
    const cx = Math.max(b.minX, Math.min(b.maxX, Number(rawX) || 0.5));
    const cy = Math.max(b.minY, Math.min(b.maxY, Number(rawY) || 0.5));

    if (checkPointWalkable(key, cx, cy, pad, isAstral, isWalkableFn)) {
      return { x: cx, y: cy, snapped: Math.hypot(cx - rawX, cy - rawY) > 0.002 };
    }

    const hasBias = Number.isFinite(biasX) && Number.isFinite(biasY);
    let bestPt = null;
    let bestScore = Infinity;

    for (let r = 0.008; r <= 0.44; r += 0.008) {
      const samples = Math.max(16, Math.min(72, Math.round((2 * Math.PI * r) / 0.011)));
      for (let i = 0; i < samples; i++) {
        const ang = (i / samples) * Math.PI * 2;
        const px = cx + Math.cos(ang) * r;
        const py = cy + Math.sin(ang) * r;
        if (px < b.minX || px > b.maxX || py < b.minY || py > b.maxY) continue;
        if (checkPointWalkable(key, px, py, pad, isAstral, isWalkableFn)) {
          const dGoal = Math.hypot(px - rawX, py - rawY);
          const dBias = hasBias ? Math.hypot(px - biasX, py - biasY) * 0.008 : 0;
          const score = dGoal + dBias;
          if (score < bestScore) {
            bestScore = score;
            bestPt = { x: px, y: py, snapped: true };
          }
        }
      }
      // Once we found a valid edge on ring `r`, check one extra fine ring then return
      if (bestPt) {
        const rFine = r + 0.005;
        const fineSamples = Math.max(16, Math.min(72, Math.round((2 * Math.PI * rFine) / 0.011)));
        for (let i = 0; i < fineSamples; i++) {
          const ang = (i / fineSamples) * Math.PI * 2;
          const px = cx + Math.cos(ang) * rFine;
          const py = cy + Math.sin(ang) * rFine;
          if (px < b.minX || px > b.maxX || py < b.minY || py > b.maxY) continue;
          if (checkPointWalkable(key, px, py, pad, isAstral, isWalkableFn)) {
            const dGoal = Math.hypot(px - rawX, py - rawY);
            const dBias = hasBias ? Math.hypot(px - biasX, py - biasY) * 0.05 : 0;
            const score = dGoal + dBias;
            if (score < bestScore) {
              bestScore = score;
              bestPt = { x: px, y: py, snapped: true };
            }
          }
        }
        return bestPt;
      }
    }

    if (pad > 0) {
      return spiralSearchWalkable(key, rawX, rawY, 0, isAstral, isWalkableFn, biasX, biasY);
    }

    return { x: cx, y: cy, snapped: true };
  }

  // ==========================================================================
  // 3. ZERO-ALLOCATION BINARY-HEAP 60×36 A* + STRING-PULLING SMOOTHER
  // ==========================================================================

  const gScoreBuf = new Float64Array(TOTAL_CELLS);
  const fScoreBuf = new Float64Array(TOTAL_CELLS);
  const cameFromBuf = new Int32Array(TOTAL_CELLS);
  const heapPosBuf = new Int32Array(TOTAL_CELLS);
  const seenStampBuf = new Uint32Array(TOTAL_CELLS);
  const closedStampBuf = new Uint32Array(TOTAL_CELLS);
  const walkStampBuf = new Uint32Array(TOTAL_CELLS);
  const walkValBuf = new Uint8Array(TOTAL_CELLS);
  const heapBuf = new Int32Array(TOTAL_CELLS);
  let searchStamp = 1;

  const NEIGHBOR_DELTAS = Object.freeze([
    Object.freeze([ 1,  0, DX,        0]),
    Object.freeze([-1,  0, DX,        0]),
    Object.freeze([ 0,  1, DY,        0]),
    Object.freeze([ 0, -1, DY,        0]),
    Object.freeze([ 1,  1, DIAG_COST, 1]),
    Object.freeze([-1,  1, DIAG_COST, 1]),
    Object.freeze([ 1, -1, DIAG_COST, 1]),
    Object.freeze([-1, -1, DIAG_COST, 1]),
  ]);

  function coordToCol(x) {
    return Math.max(0, Math.min(GRID_COLS - 1, Math.floor(x * GRID_COLS)));
  }

  function coordToRow(y) {
    return Math.max(0, Math.min(GRID_ROWS - 1, Math.floor(y * GRID_ROWS)));
  }

  function colToCenterX(col) {
    return (col + 0.5) * DX;
  }

  function rowToCenterY(row) {
    return (row + 0.5) * DY;
  }

  function heapPush(nodeIdx, size) {
    let i = size;
    heapBuf[i] = nodeIdx;
    heapPosBuf[nodeIdx] = i;
    const f = fScoreBuf[nodeIdx];
    while (i > 0) {
      const parent = (i - 1) >> 1;
      const pNode = heapBuf[parent];
      if (fScoreBuf[pNode] <= f) break;
      heapBuf[i] = pNode;
      heapPosBuf[pNode] = i;
      i = parent;
    }
    heapBuf[i] = nodeIdx;
    heapPosBuf[nodeIdx] = i;
    return size + 1;
  }

  function heapDecreaseKey(nodeIdx) {
    let i = heapPosBuf[nodeIdx];
    const f = fScoreBuf[nodeIdx];
    while (i > 0) {
      const parent = (i - 1) >> 1;
      const pNode = heapBuf[parent];
      if (fScoreBuf[pNode] <= f) break;
      heapBuf[i] = pNode;
      heapPosBuf[pNode] = i;
      i = parent;
    }
    heapBuf[i] = nodeIdx;
    heapPosBuf[nodeIdx] = i;
  }

  function heapPop(size) {
    const top = heapBuf[0];
    heapPosBuf[top] = -1;
    const nextSize = size - 1;
    if (nextSize > 0) {
      const last = heapBuf[nextSize];
      const f = fScoreBuf[last];
      let i = 0;
      const half = nextSize >> 1;
      while (i < half) {
        let left = (i << 1) + 1;
        const right = left + 1;
        let bestChild = heapBuf[left];
        if (right < nextSize && fScoreBuf[heapBuf[right]] < fScoreBuf[bestChild]) {
          left = right;
          bestChild = heapBuf[right];
        }
        if (f <= fScoreBuf[bestChild]) break;
        heapBuf[i] = bestChild;
        heapPosBuf[bestChild] = i;
        i = left;
      }
      heapBuf[i] = last;
      heapPosBuf[last] = i;
    }
    return top;
  }

  function runGridAStar(mapId, startPt, goalPt, pad, isAstral, isWalkableFn) {
    searchStamp = (searchStamp + 1) >>> 0;
    if (searchStamp === 0) {
      seenStampBuf.fill(0);
      closedStampBuf.fill(0);
      walkStampBuf.fill(0);
      searchStamp = 1;
    }
    const stamp = searchStamp;

    function isCellWalkable(col, row) {
      if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return false;
      const idx = row * GRID_COLS + col;
      if (walkStampBuf[idx] === stamp) {
        return walkValBuf[idx] === 1;
      }
      const ok = checkPointWalkable(mapId, colToCenterX(col), rowToCenterY(row), pad, isAstral, isWalkableFn);
      walkStampBuf[idx] = stamp;
      walkValBuf[idx] = ok ? 1 : 0;
      return ok;
    }

    function findNearestOpenCell(pt) {
      const c0 = coordToCol(pt.x);
      const r0 = coordToRow(pt.y);
      if (isCellWalkable(c0, r0)) return { col: c0, row: r0 };
      let best = null;
      let bestDist = Infinity;
      for (let rad = 1; rad <= 5; rad++) {
        for (let dr = -rad; dr <= rad; dr++) {
          for (let dc = -rad; dc <= rad; dc++) {
            if (Math.abs(dc) !== rad && Math.abs(dr) !== rad) continue;
            const nc = c0 + dc;
            const nr = r0 + dr;
            if (isCellWalkable(nc, nr)) {
              const d = Math.hypot(colToCenterX(nc) - pt.x, rowToCenterY(nr) - pt.y);
              if (d < bestDist) {
                bestDist = d;
                best = { col: nc, row: nr };
              }
            }
          }
        }
        if (best) return best;
      }
      return null;
    }

    const startCell = findNearestOpenCell(startPt);
    const goalCell = findNearestOpenCell(goalPt);
    if (!startCell || !goalCell) return null;

    const startIdx = startCell.row * GRID_COLS + startCell.col;
    const goalIdx = goalCell.row * GRID_COLS + goalCell.col;
    if (startIdx === goalIdx) {
      return [startPt, goalPt];
    }

    gScoreBuf[startIdx] = 0;
    fScoreBuf[startIdx] = Math.hypot((startCell.col - goalCell.col) * DX, (startCell.row - goalCell.row) * DY);
    cameFromBuf[startIdx] = -1;
    seenStampBuf[startIdx] = stamp;

    let heapSize = heapPush(startIdx, 0);
    let found = false;

    while (heapSize > 0) {
      const curIdx = heapPop(heapSize);
      heapSize--;

      if (curIdx === goalIdx) {
        found = true;
        break;
      }

      closedStampBuf[curIdx] = stamp;
      const curRow = (curIdx / GRID_COLS) | 0;
      const curCol = curIdx - curRow * GRID_COLS;
      const curG = gScoreBuf[curIdx];

      for (let d = 0; d < 8; d++) {
        const delta = NEIGHBOR_DELTAS[d];
        const nc = curCol + delta[0];
        const nr = curRow + delta[1];
        if (nc < 0 || nc >= GRID_COLS || nr < 0 || nr >= GRID_ROWS) continue;

        const nIdx = nr * GRID_COLS + nc;
        if (closedStampBuf[nIdx] === stamp) continue;
        if (!isCellWalkable(nc, nr)) continue;

        // Corner-cutting prevention for diagonal steps!
        if (delta[3] === 1) {
          if (!isCellWalkable(curCol + delta[0], curRow) || !isCellWalkable(curCol, curRow + delta[1])) {
            continue;
          }
        }

        const tentativeG = curG + delta[2];
        if (seenStampBuf[nIdx] !== stamp) {
          seenStampBuf[nIdx] = stamp;
          cameFromBuf[nIdx] = curIdx;
          gScoreBuf[nIdx] = tentativeG;
          const h = Math.hypot((nc - goalCell.col) * DX, (nr - goalCell.row) * DY) * 1.0002;
          fScoreBuf[nIdx] = tentativeG + h;
          heapSize = heapPush(nIdx, heapSize);
        } else if (tentativeG + 1e-9 < gScoreBuf[nIdx]) {
          cameFromBuf[nIdx] = curIdx;
          gScoreBuf[nIdx] = tentativeG;
          const h = Math.hypot((nc - goalCell.col) * DX, (nr - goalCell.row) * DY) * 1.0002;
          fScoreBuf[nIdx] = tentativeG + h;
          if (heapPosBuf[nIdx] >= 0) {
            heapDecreaseKey(nIdx);
          } else {
            heapSize = heapPush(nIdx, heapSize);
          }
        }
      }
    }

    if (!found) return null;

    // Reconstruct cell centers from goal back to start
    const rev = [];
    let trace = goalIdx;
    while (trace !== -1) {
      const r = (trace / GRID_COLS) | 0;
      const c = trace - r * GRID_COLS;
      rev.push({ x: colToCenterX(c), y: rowToCenterY(r) });
      trace = cameFromBuf[trace];
    }
    rev.reverse();

    // Anchor exact float start & goal endpoints
    const raw = [{ x: startPt.x, y: startPt.y }];
    for (let i = 1; i < rev.length - 1; i++) {
      raw.push(rev[i]);
    }
    if (rev.length >= 2) {
      // Keep start/goal cell centers as inner hinges if exact start/goal are slightly offset
      if (!hasLineOfSightInternal(mapId, startPt.x, startPt.y, rev[1]?.x ?? goalPt.x, rev[1]?.y ?? goalPt.y, pad, isAstral, isWalkableFn)) {
        raw.splice(1, 0, rev[0]);
      }
      const lastPrev = raw[raw.length - 1];
      if (!hasLineOfSightInternal(mapId, lastPrev.x, lastPrev.y, goalPt.x, goalPt.y, pad, isAstral, isWalkableFn)) {
        raw.push(rev[rev.length - 1]);
      }
    }
    raw.push({ x: goalPt.x, y: goalPt.y });
    return raw;
  }

  function stringPullSmoothPath(mapId, rawPath, pad, isAstral, isWalkableFn) {
    if (!rawPath || rawPath.length <= 2) {
      return rawPath ? rawPath.slice() : [];
    }

    const smoothed = [rawPath[0]];
    let anchor = 0;

    while (anchor < rawPath.length - 1) {
      let nextIdx = anchor + 1;
      for (let probe = rawPath.length - 1; probe > anchor + 1; probe--) {
        if (hasLineOfSightInternal(
          mapId,
          rawPath[anchor].x,
          rawPath[anchor].y,
          rawPath[probe].x,
          rawPath[probe].y,
          pad,
          isAstral,
          isWalkableFn
        )) {
          nextIdx = probe;
          break;
        }
      }
      smoothed.push(rawPath[nextIdx]);
      anchor = nextIdx;
    }

    return smoothed;
  }

  function roundCoord(v) {
    return Math.round(v * 10000) / 10000;
  }

  /**
   * Lightweight 60×36 Grid A* + Line-of-Sight String-Pulling Smooth Pathfinder.
   *
   * @param {string} mapId - 'studio' | 'workshop' | 'sanctuary' | 'palace' | 'gallery' | 'neighbor' | 'lighthouse'
   * @param {number} fromX - Normalized start X [0..1]
   * @param {number} fromY - Normalized start Y [0..1]
   * @param {number} toX   - Normalized target X [0..1]
   * @param {number} toY   - Normalized target Y [0..1]
   * @param {object} [opts] - `{ isAstral?: boolean, isWalkableFn?: (x, y) => boolean, padding?: number, includeStart?: boolean }`
   * @returns {Array<{x: number, y: number}>} Smooth minimal waypoint array
   */
  function findSmoothPath(mapId, fromX, fromY, toX, toY, opts = {}) {
    const key = mapId || 'studio';
    const isAstral = Boolean(opts && opts.isAstral);
    const isWalkableFn = opts && typeof opts.isWalkableFn === 'function' ? opts.isWalkableFn : null;
    const pad = Number.isFinite(opts?.padding) ? Math.max(0, Number(opts.padding)) : DEFAULT_PADDING;

    const fx = Number.isFinite(fromX) ? Number(fromX) : 0.5;
    const fy = Number.isFinite(fromY) ? Number(fromY) : 0.5;
    const tx = Number.isFinite(toX) ? Number(toX) : fx;
    const ty = Number.isFinite(toY) ? Number(toY) : fy;

    // 1. Spiral-snap start (if inside obstacle) and goal (if player clicked on a desk/furnace/pond!)
    const safeStart = spiralSearchWalkable(key, fx, fy, pad, isAstral, isWalkableFn, tx, ty);
    const safeGoal = spiralSearchWalkable(key, tx, ty, pad, isAstral, isWalkableFn, safeStart.x, safeStart.y);

    const includeStart = Boolean(opts?.includeStart || safeStart.snapped);

    if (Math.hypot(safeGoal.x - safeStart.x, safeGoal.y - safeStart.y) < 0.002) {
      return [{ x: roundCoord(safeGoal.x), y: roundCoord(safeGoal.y) }];
    }

    // 2. Instant O(1) fast-path when unobstructed line-of-sight exists!
    if (hasLineOfSightInternal(key, safeStart.x, safeStart.y, safeGoal.x, safeGoal.y, pad, isAstral, isWalkableFn)) {
      const out = [];
      if (includeStart) out.push({ x: roundCoord(safeStart.x), y: roundCoord(safeStart.y) });
      out.push({ x: roundCoord(safeGoal.x), y: roundCoord(safeGoal.y) });
      return out;
    }

    // 3. 60×36 Binary-Heap A* with obstacle inflation (`padding = 0.012`), plus graceful narrow-corridor fallback
    let usedPad = pad;
    let rawPath = runGridAStar(key, safeStart, safeGoal, usedPad, isAstral, isWalkableFn);
    if (!rawPath && pad > 0.003) {
      usedPad = 0.003;
      rawPath = runGridAStar(key, safeStart, safeGoal, usedPad, isAstral, isWalkableFn);
    }
    if (!rawPath && usedPad > 0) {
      usedPad = 0;
      rawPath = runGridAStar(key, safeStart, safeGoal, 0, isAstral, isWalkableFn);
    }

    if (!rawPath || rawPath.length === 0) {
      const fallback = [];
      if (includeStart) fallback.push({ x: roundCoord(safeStart.x), y: roundCoord(safeStart.y) });
      fallback.push({ x: roundCoord(safeGoal.x), y: roundCoord(safeGoal.y) });
      return fallback;
    }

    // 4. Line-of-Sight String-Pulling Smoothing -> minimal, natural turns!
    const pulled = stringPullSmoothPath(key, rawPath, usedPad, isAstral, isWalkableFn);
    const startIndex = includeStart ? 0 : 1;
    const result = [];
    for (let i = startIndex; i < pulled.length; i++) {
      const pt = { x: roundCoord(pulled[i].x), y: roundCoord(pulled[i].y) };
      if (result.length === 0 || Math.hypot(pt.x - result[result.length - 1].x, pt.y - result[result.length - 1].y) > 0.0005) {
        result.push(pt);
      }
    }

    return result.length > 0 ? result : [{ x: roundCoord(safeGoal.x), y: roundCoord(safeGoal.y) }];
  }

  function findNearestWalkable(mapId, x, y, opts = {}) {
    const pad = Number.isFinite(opts?.padding) ? Math.max(0, Number(opts.padding)) : DEFAULT_PADDING;
    const res = spiralSearchWalkable(
      mapId || 'studio',
      x,
      y,
      pad,
      Boolean(opts?.isAstral),
      opts?.isWalkableFn || null,
      opts?.fromX,
      opts?.fromY
    );
    return { x: roundCoord(res.x), y: roundCoord(res.y) };
  }

  function isPointWalkable(mapId, x, y, opts = {}) {
    const pad = Number.isFinite(opts?.padding) ? Math.max(0, Number(opts.padding)) : 0;
    return checkPointWalkable(
      mapId || 'studio',
      x,
      y,
      pad,
      Boolean(opts?.isAstral),
      opts?.isWalkableFn || null
    );
  }

  function hasLineOfSight(mapId, x0, y0, x1, y1, opts = {}) {
    const pad = Number.isFinite(opts?.padding) ? Math.max(0, Number(opts.padding)) : DEFAULT_PADDING;
    return hasLineOfSightInternal(
      mapId || 'studio',
      x0,
      y0,
      x1,
      y1,
      pad,
      Boolean(opts?.isAstral),
      opts?.isWalkableFn || null
    );
  }

  let guidanceTrailEnabled = true;

  function setGuidanceTrailEnabled(enabled) {
    guidanceTrailEnabled = Boolean(enabled);
    return guidanceTrailEnabled;
  }

  function isGuidanceTrailEnabled() {
    return Boolean(guidanceTrailEnabled);
  }

  const Pathfinder = Object.freeze({
    VERSION: '25.0.0',
    init() { return true; },
    findSmoothPath,
    findNearestWalkable,
    isPointWalkable,
    hasLineOfSight,
    setGuidanceTrailEnabled,
    isGuidanceTrailEnabled,
    STUDIO_RECT_OBSTACLES,
    STUDIO_CRYSTAL_ELLIPSE,
    WORKSHOP_RECT_OBSTACLES,
    SANCTUARY_POND_GEOM,
    SANCTUARY_BP_TEMPLE_GEOM,
    GACHA_WALK_GEOM,
    LIGHTHOUSE_GEOM,
    MAP_OUTER_BOUNDS,
    GRID_COLS,
    GRID_ROWS,
    DEFAULT_PADDING,
  });

  // ==========================================================================
  // 4. IN-PLACE 1-PRESS `[E]` QUICK INTERACTION (`QuickInteract`)
  // ==========================================================================

  const SKILL_PLOT_CYCLE_MS = 15 * 60 * 1000;
  let quickWateredDayMemory = '';
  const wateredStateRefs = typeof WeakMap !== 'undefined' ? new WeakMap() : null;

  function resolveTodayKey(ds, st) {
    if (ds && typeof ds.getTodayDateStr === 'function') {
      const s = ds.getTodayDateStr();
      if (s) return String(s);
    }
    if (st && typeof st.dailyDate === 'string' && st.dailyDate.length >= 8) {
      return st.dailyDate;
    }
    // Use SGT (UTC+8) YYYY-MM-DD key consistent with DioramaState
    const sgtMs = Date.now() + 8 * 3600 * 1000;
    return new Date(sgtMs).toISOString().slice(0, 10);
  }

  function getReadyBatchesForSkill(plantedSkill) {
    if (!plantedSkill || typeof plantedSkill !== 'object') return 0;
    const baseReady = Math.max(
      Number(plantedSkill.readyBatches || 0),
      Number(plantedSkill.bonusReadyBatches || 0)
    );
    const lastTs = Number(plantedSkill.lastHarvestTs || 0);
    const elapsedCycles = lastTs > 0
      ? Math.max(0, Math.floor((Date.now() - lastTs) / SKILL_PLOT_CYCLE_MS))
      : 0;
    return Math.min(6, Math.max(0, baseReady + elapsedCycles));
  }

  function resolveQuickRefs(ctxCallbacks = {}) {
    const ds = ctxCallbacks.dioramaState || global.DioramaState || null;
    const st = (ctxCallbacks.state || (ds && ds.state)) || null;
    const econ = ctxCallbacks.dioramaEconomy || global.DioramaEconomy || null;

    const spawnFloat = typeof ctxCallbacks.spawnFloatText === 'function'
      ? ctxCallbacks.spawnFloatText
      : (global.DioramaEngine && typeof global.DioramaEngine.spawnFloatText === 'function'
          ? global.DioramaEngine.spawnFloatText
          : null);

    const spawnConfetti = typeof ctxCallbacks.spawnGachaConfettiBurst === 'function'
      ? ctxCallbacks.spawnGachaConfettiBurst
      : (global.DioramaEngine && typeof global.DioramaEngine.spawnGachaConfettiBurst === 'function'
          ? global.DioramaEngine.spawnGachaConfettiBurst
          : null);

    const playSfx = typeof ctxCallbacks.playSfx === 'function'
      ? ctxCallbacks.playSfx
      : (global.DioramaBiz && typeof global.DioramaBiz.playSfx === 'function'
          ? kind => { try { global.DioramaBiz.playSfx(kind); } catch (_) {} }
          : null);

    return { ds, st, econ, spawnFloat, spawnConfetti, playSfx };
  }

  function hasQuickWateredToday(dioramaStateOpt) {
    const ds = dioramaStateOpt || global.DioramaState || null;
    const st = ds && ds.state ? ds.state : null;
    const todayKey = resolveTodayKey(ds, st);
    if (st) {
      if (st.dailyWateredQuickDay === todayKey) return true;
      if (wateredStateRefs && wateredStateRefs.get(st) === todayKey) return true;
      return false;
    }
    return quickWateredDayMemory === todayKey;
  }

  function markQuickWateredToday(ds, st) {
    const todayKey = resolveTodayKey(ds, st);
    quickWateredDayMemory = todayKey;
    if (st) {
      if (wateredStateRefs) wateredStateRefs.set(st, todayKey);
      if (ds && typeof ds.batch === 'function') {
        try {
          ds.batch(s => { s.dailyWateredQuickDay = todayKey; });
        } catch (_) {
          st.dailyWateredQuickDay = todayKey;
        }
      } else {
        st.dailyWateredQuickDay = todayKey;
      }
    }
  }

  function resetSessionState() {
    quickWateredDayMemory = '';
  }

  /**
   * 1-Press In-Place `[E]` Quick Interaction handler.
   * Returns `true` if handled right in-place without opening a modal,
   * or `false` to fall through to `OasisDialogue.openForEntity(entity)`.
   */
  function tryQuickInteract(entity, ctxCallbacks = {}) {
    if (!entity || typeof entity !== 'object') return false;

    const { ds, st, econ, spawnFloat, spawnConfetti, playSfx } = resolveQuickRefs(ctxCallbacks);
    const ex = Number.isFinite(entity.x) ? Number(entity.x) : 0.50;
    const ey = Number.isFinite(entity.y) ? Number(entity.y) : 0.50;

    // ----------------------------------------------------------------------
    // Rule 1: Sibling Dept Showcase Box (`neighbor_plot` / `overflow_spot`)
    // ----------------------------------------------------------------------
    if (entity.kind === 'neighbor_plot' || entity.kind === 'overflow_spot') {
      if (entity.isSeedling) return false;
      const dept = (entity.deptId && econ && typeof econ.getNeighborDeptById === 'function' && econ.getNeighborDeptById(entity.deptId))
        || (econ && typeof econ.getActiveNeighborDept === 'function' && econ.getActiveNeighborDept())
        || (ds && typeof ds.getActiveNeighborDept === 'function' && ds.getActiveNeighborDept())
        || null;

      const myDeptId = String(
        (ds && typeof ds.getMyDeptId === 'function' && ds.getMyDeptId()) ||
        (st && (st.myDeptId || st.deptId)) ||
        'dept_agent'
      ).trim();
      const targetDeptId = String((dept && dept.id) || entity.deptId || (st && st.activeNeighborDeptId) || '').trim();
      const isCrossDept = Boolean(targetDeptId && targetDeptId !== 'home' && targetDeptId !== myDeptId);
      const deptStolen = Boolean(
        (dept && dept.stolen) ||
        (st && st.neighborDepts && st.neighborDepts[targetDeptId] && st.neighborDepts[targetDeptId].stolen)
      );

      if (targetDeptId && !deptStolen) {
        const deptDisplayName = (dept && dept.deptName) || entity.deptName || '隔壁部门';
        const deptFlag = (dept && dept.flag) || '🌾';
        const petAI = global.OasisModules && global.OasisModules.PetGardenAI;
        if (
          isCrossDept &&
          typeof document !== 'undefined' &&
          document.body &&
          petAI &&
          (typeof petAI.attemptNeighborSkillRaid === 'function' || typeof petAI.launchCrossDeptPetClash === 'function')
        ) {
          const raidHandler = typeof petAI.attemptNeighborSkillRaid === 'function'
            ? petAI.attemptNeighborSkillRaid
            : petAI.launchCrossDeptPetClash;
          const finishRaidLoot = (res) => {
            if (res && res.won === false && !res.stealth) return;
            if (econ && typeof econ.stealNeighbor === 'function') {
              try {
                econ.stealNeighbor({
                  deptId: targetDeptId,
                  plotIdx: entity.plotIdx,
                  cropWork: entity.cropWork || null,
                  skipClashPoints: true,
                });
              } catch (_) {}
            } else if (dept && typeof dept === 'object') {
              try { dept.stolen = true; } catch (_) {}
            }
            if (spawnConfetti) spawnConfetti(ex, ey);
            if (playSfx) playSfx('reward');
          };
          raidHandler({
            targetDeptId,
            deptId: targetDeptId,
            targetDeptName: `${deptFlag} ${deptDisplayName}`,
            deptName: deptDisplayName,
            deptFlag,
            plotIdx: Number.isInteger(entity.plotIdx) ? entity.plotIdx : 0,
            plotCode: entity.plotCode || 'T-01',
            plotPos: { x: ex, y: ey },
            skillWork: entity.cropWork || null,
            cropWork: entity.cropWork || null,
            x: ex,
            y: ey,
            onComplete: finishRaidLoot,
            onResolved: finishRaidLoot,
          });
          return true;
        }

        if (econ && typeof econ.stealNeighbor === 'function') {
          const res = econ.stealNeighbor({ deptId: targetDeptId });
          if (res === undefined || (res && res.ok !== false)) {
            if (res === undefined && dept && typeof dept === 'object') {
              try { dept.stolen = true; } catch (_) {}
            }
            if (spawnConfetti) spawnConfetti(ex, ey);
            if (res === undefined && spawnFloat) {
              spawnFloat(
                ex,
                Math.max(0.12, ey - 0.065),
                `✨ 串门采风【${deptDisplayName}】领星光！（再点一下免费下作品包）`,
                '#34d399'
              );
            }
            if (playSfx) playSfx('reward');
            return true;
          }
        }
      }
      return false;
    }

    // Also update `gallery_*` corridor bounds cleanly to match `y: 0.58 ~ 0.90`!
    // ----------------------------------------------------------------------
    // Rule 2: North Gate Dept World Tree (`world_tree`) — Coin-Toss Wishing Pool + Quick Water!
    // ----------------------------------------------------------------------
    if (entity.kind === 'world_tree') {
      const sceneApi = global.DioramaScene || global.DioramaEngine || null;
      const pl = (sceneApi && typeof sceneApi.getPlayer === 'function') ? sceneApi.getPlayer() : (st && st.playerPos);
      if (sceneApi && typeof sceneApi.triggerWorldTreeCoinToss === 'function') {
        try {
          sceneApi.triggerWorldTreeCoinToss({
            fromX: Number.isFinite(pl?.x) ? pl.x : 0.50,
            fromY: Number.isFinite(pl?.y) ? pl.y : 0.74,
            isRemote: false,
          });
        } catch (_) {}
      }

      if (!hasQuickWateredToday(ds)) {
        markQuickWateredToday(ds, st);

        if (ds && typeof ds.updateMats === 'function') {
          ds.updateMats({ wood: 2, leaf: 2, dew: 1 });
        } else if (st && st.mats && typeof st.mats === 'object') {
          st.mats.wood = (Number(st.mats.wood) || 0) + 2;
          st.mats.leaf = (Number(st.mats.leaf) || 0) + 2;
          st.mats.dew = (Number(st.mats.dew) || 0) + 1;
        }

        if (ds && typeof ds.addPoints === 'function') {
          ds.addPoints(20, 'quick_water_tree');
        } else if (st && typeof st.points === 'number') {
          st.points += 20;
        }

        const waterMsg = '🪙 投币许愿成功！世界树抖落 +2🪵 +2🍃 +1💧 +20✨';
        if (ds && typeof ds.pushLiveLog === 'function') {
          try { ds.pushLiveLog(waterMsg); } catch (_) {}
        }
        if (spawnConfetti) spawnConfetti(ex, Math.max(0.16, ey - 0.04));
        if (spawnFloat) {
          spawnFloat(ex, Math.max(0.14, ey - 0.085), waterMsg, '#fde047');
        }
        if (playSfx) playSfx('reward');
      }
      // Always fall through so clicking the World Tree directly opens the World Tree modal on 1st click!
      return false;
    }

    // ----------------------------------------------------------------------
    // Rule 3: Home Garden Mature Planted Skill Plot (`pad`)
    // ----------------------------------------------------------------------
    if (entity.kind === 'pad') {
      const padIdx = Number(entity.padIdx);
      const slot = (st && Array.isArray(st.pads) && Number.isFinite(padIdx)) ? st.pads[padIdx] : null;
      if (slot && slot.isSharedFromPeer) return false;
      const isSkillPlot = Boolean(
        slot &&
        (slot.type === 'skill_plot' || slot.buildingId === 'skill_plot' || slot.plantedSkill) &&
        slot.plantedSkill
      );

      if (isSkillPlot && econ && typeof econ.harvestSkillPlotPad === 'function') {
        const readyBatches = getReadyBatchesForSkill(slot.plantedSkill);
        if (readyBatches > 0) {
          const res = econ.harvestSkillPlotPad(padIdx);
          if (res === undefined || (res && res.ok !== false)) {
            if (res === undefined && Number(slot.plantedSkill.readyBatches) > 0) {
              slot.plantedSkill.readyBatches = 0;
            }
            if (spawnConfetti) spawnConfetti(ex, ey);
            if (spawnFloat) {
              spawnFloat(
                ex,
                Math.max(0.12, ey - 0.065),
                '🌾 秒收田地材料成功！再点一下查看作品详情',
                '#fde047'
              );
            }
            if (playSfx) playSfx('reward');
            return true;
          }
        }
      }
      return false;
    }

    return false;
  }

  /**
   * Enhances world hover/proximity prompt labels with crisp dual-friendly cues: BOTH Mouse-Click AND `[E]`!
   */
  function formatDualClickOrE(rawLabel, fallbackAction = '打开') {
    const s = String(rawLabel || '').trim();
    if (!s) return `点击或按 [E] ${fallbackAction}`;
    if (s.includes('[E]')) return s;
    if (/点我/.test(s)) {
      return s.replace(/点我/g, '点击或按 [E] ');
    }
    if (/Click/i.test(s) && !/\[E\]/i.test(s)) {
      return s.replace(/Click/i, 'Click or [E]');
    }
    return `${s} · 点击或按 [E] ${fallbackAction}`;
  }

  function enhancePromptLabel(entity, basePromptLabel) {
    const rawBase = typeof basePromptLabel === 'string' && basePromptLabel.trim()
      ? basePromptLabel.trim()
      : (entity && entity.promptLabel ? String(entity.promptLabel).trim() : `${(entity && entity.name) || '互动'} · 点击或按 [E] 打开`);
    const fallback = formatDualClickOrE(rawBase, '打开');

    if (!entity || typeof entity !== 'object') return fallback;

    const ds = global.DioramaState || null;
    const st = ds && ds.state ? ds.state : null;
    const econ = global.DioramaEconomy || null;

    if (entity.kind === 'teleport_waypoint') {
      return '💠 传送锚点 · 点击或按 [E] 打开 11 部门 Skill 基地直传';
    }

    if (entity.kind === 'studio_country_wing_kiosk') {
      return '🌍 切换国家工区（中/美/新/日）· 点击或按 [E] 打开';
    }

    if (entity.kind === 'neighbor_plot' || entity.kind === 'overflow_spot') {
      const dept = (entity.deptId && econ && typeof econ.getNeighborDeptById === 'function' && econ.getNeighborDeptById(entity.deptId))
        || (econ && typeof econ.getActiveNeighborDept === 'function' && econ.getActiveNeighborDept())
        || (ds && typeof ds.getActiveNeighborDept === 'function' && ds.getActiveNeighborDept())
        || null;
      const cropTitle = entity.cropWork && entity.cropWork.title
        ? Array.from(String(entity.cropWork.title).trim()).slice(0, 10).join('')
        : '';
      if (entity.isSeedling) {
        return `🌱 ${entity.plotCode || '新苗田'} · 点击或按 [E] 查看【${(dept && dept.deptName) || '本部门'}】作品货架`;
      }
      if (dept && dept.stolen) {
        return cropTitle
          ? `📦《${cropTitle}》· 点击或按 [E] 查看 / 免费下载`
          : '📚 部门 Skill 基地货架 · 点击或按 [E] 免费下载 Skill';
      }
      if (dept && !dept.stolen) {
        const matKey = dept.stealableMat || dept.matKey || 'leaf';
        const matIcon = (ds && ds.ITEMS && ds.ITEMS[matKey] && ds.ITEMS[matKey].icon) || '🍃';
        const qty = dept.stealMatQty || dept.matQty || 2;
        return cropTitle
          ? `🐾《${cropTitle}》· 点击或按 [E] 派灵宠去偷 Skill (${matIcon}×${qty})`
          : `🐾 串门偷菜【${dept.deptName || '隔壁 Skill 基地'}】· 点击或按 [E] 派灵宠切磋 (${matIcon}×${qty})`;
      }
      return fallback;
    }

    if (entity.kind === 'world_tree') {
      return '🌳 世界树 · 点击或按 [E] 留言';
    }

    if (entity.kind === 'sanctuary_bp_guardian') {
      return entity.id === 'bp_temple_guardian'
        ? '🩺 BP 疗愈师 · 点击或按 [E] 私密倾诉'
        : '🌙 进入 BP 治愈神殿 · 点击或按 [E] 私密倾诉';
    }

    if (entity.kind === 'pad') {
      const padIdx = Number(entity.padIdx);
      const slot = (st && Array.isArray(st.pads) && Number.isFinite(padIdx)) ? st.pads[padIdx] : null;
      const isSkillPlot = Boolean(
        slot &&
        (slot.type === 'skill_plot' || slot.buildingId === 'skill_plot' || slot.plantedSkill) &&
        slot.plantedSkill
      );
      if (isSkillPlot) {
        const rawTitle = String(slot.plantedSkill.title || slot.plantedSkill.fileName || '共创作品').trim();
        const shortTitle = Array.from(rawTitle).slice(0, 8).join('');
        if (slot.isSharedFromPeer) {
          const rawOwner = String(slot.ownerName || slot.plantedSkill.authorName || '队友').trim();
          const shortOwner = Array.from(rawOwner).slice(0, 6).join('') || '队友';
          return `📦《${shortTitle}》(${shortOwner}) · 点击或按 [E] 下载 / 帮浇水`;
        }
        const readyCnt = getReadyBatchesForSkill(slot.plantedSkill);
        if (readyCnt > 0) {
          return `🌾《${shortTitle}》· 点击或按 [E] 秒收材料(×${readyCnt})`;
        }
        return `📦《${shortTitle}》· 点击或按 [E] 查看 / 下载`;
      }
      return fallback;
    }

    return fallback;
  }

  const QuickInteract = Object.freeze({
    VERSION: '24.0.0',
    init() { return true; },
    tryQuickInteract,
    enhancePromptLabel,
    hasQuickWateredToday,
    resetSessionState,
  });

  if (typeof OasisModules.register === 'function') {
    OasisModules.register('Pathfinder', Pathfinder);
    OasisModules.register('QuickInteract', QuickInteract);
  } else {
    OasisModules.Pathfinder = Pathfinder;
    OasisModules.QuickInteract = QuickInteract;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      Pathfinder,
      QuickInteract,
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
