/* ============================================================================
 * Oasis Courtyard · 52/52 Bespoke 1-of-1 Character Ultimate World VFX Engine
 * File: modules/cameo_ult_vfx_52.js
 * Version: 33.1
 *
 * Guarantees:
 *   1. 52/52 unique VFX_PROFILES_52 entries & 52 dedicated Canvas2D renderers
 *      (16 JP + 16 CN + 16 US + 4 SG) — ZERO shared/generic VFX branches!
 *   2. Mandatory Multiplayer Visibility Rule: EVERY renderer uses semi-transparent
 *      domain tints and invokes drawMultiplayerVisibilityHalos(...) so all online
 *      players, coworkers, and courtyard props remain 100% clearly visible!
 * ============================================================================ */
(function (global) {
  'use strict';

  const VERSION = '33.1';
  const TAU = Math.PI * 2;

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, u) {
    return a + (b - a) * u;
  }

  function normalizeWing(w) {
    const s = String(w || '').trim().toLowerCase();
    if (s === 'jp' || s === 'cn' || s === 'us' || s === 'sg') return s;
    return 'cn';
  }

  const DEFAULT_PARTICLES = Object.freeze(
    Array.from({ length: 140 }, (_, i) => ({
      ang: (i / 140) * TAU + Math.sin(i * 19.7) * 0.3,
      spd: 0.25 + (((i * 37) % 100) / 100) * 1.15,
      size: i % 3 === 0 ? 8 : (i % 2 === 0 ? 6 : 4),
      phase: (i * 0.41) % TAU,
      rx: ((i * 73) % 100) / 100,
      ry: ((i * 41) % 100) / 100,
    }))
  );

  // ==========================================================================
  // Crisp Pixel & Vector Hybrid Canvas2D Primitives (Mock-Context Safe)
  // ==========================================================================
  function pxRect(ctx, x, y, w, h, color) {
    if (w <= 0 || h <= 0) return;
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawBackdropTint(ctx, W, H, mainColor, topColor, bottomColor) {
    if (topColor && bottomColor && typeof ctx.createLinearGradient === 'function') {
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, topColor);
      grad.addColorStop(0.52, mainColor);
      grad.addColorStop(1, bottomColor);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    } else {
      pxRect(ctx, 0, 0, W, H, mainColor);
    }
  }

  function drawSoftGlow(ctx, cx, cy, radius, innerCol, outerCol, squashY = 1) {
    if (radius <= 2) return;
    if (typeof ctx.createRadialGradient === 'function' && typeof ctx.scale === 'function') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, squashY);
      const grad = ctx.createRadialGradient(0, 0, radius * 0.08, 0, 0, radius);
      grad.addColorStop(0, innerCol);
      grad.addColorStop(1, outerCol || 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
      ctx.restore();
    } else {
      drawPixelDisc(ctx, cx, cy, radius * 0.65, 10, innerCol, squashY);
    }
  }

  function drawPixelRing(ctx, cx, cy, radius, step, thickness, color, squashY = 1) {
    if (radius <= 2) return;
    const st = Math.max(4, step || 8);
    ctx.fillStyle = color;
    const count = Math.max(24, Math.min(220, Math.floor((TAU * radius) / st)));
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU;
      const rx = Math.round((cx + Math.cos(a) * radius) / st) * st;
      const ry = Math.round((cy + Math.sin(a) * radius * squashY) / st) * st;
      ctx.fillRect(rx - (thickness >> 1), ry - (thickness >> 1), thickness, thickness);
    }
  }

  function drawDashedRing(ctx, cx, cy, radius, dashes, fillRatio, thickness, color, rot = 0, squashY = 1) {
    if (radius <= 2 || dashes <= 0) return;
    ctx.fillStyle = color;
    const subSteps = 6;
    for (let d = 0; d < dashes; d++) {
      const a0 = rot + (d / dashes) * TAU;
      const span = (TAU / dashes) * clamp(fillRatio, 0.1, 0.9);
      for (let s = 0; s <= subSteps; s++) {
        const a = a0 + (span * s) / subSteps;
        const rx = Math.round(cx + Math.cos(a) * radius);
        const ry = Math.round(cy + Math.sin(a) * radius * squashY);
        ctx.fillRect(rx - (thickness >> 1), ry - (thickness >> 1), thickness, thickness);
      }
    }
  }

  function drawPixelDisc(ctx, cx, cy, radius, block, color, squashY = 1) {
    if (radius <= 0) return;
    const blk = Math.max(2, block || 6);
    ctx.fillStyle = color;
    const ryMax = radius * squashY;
    const minY = Math.floor((cy - ryMax) / blk) * blk;
    const maxY = Math.ceil((cy + ryMax) / blk) * blk;
    for (let y = minY; y <= maxY; y += blk) {
      const normDy = (y - cy) / Math.max(0.05, squashY);
      const rem = radius * radius - normDy * normDy;
      if (rem <= 0) continue;
      const span = Math.floor(Math.sqrt(rem) / blk) * blk;
      const x0 = Math.round((cx - span) / blk) * blk;
      const w = Math.max(blk, span * 2 + blk);
      ctx.fillRect(x0, y, w, blk);
    }
  }

  function drawPolygon(ctx, cx, cy, radius, sides, rot, strokeCol, lineW = 3, squashY = 1, fillCol = null) {
    if (sides < 3 || radius <= 1) return;
    if (typeof ctx.beginPath !== 'function') {
      drawPixelRing(ctx, cx, cy, radius, 8, lineW, strokeCol || fillCol || '#FFFFFF', squashY);
      return;
    }
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = rot + (i / sides) * TAU;
      const px = cx + Math.cos(a) * radius;
      const py = cy + Math.sin(a) * radius * squashY;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (fillCol && typeof ctx.fill === 'function') {
      ctx.fillStyle = fillCol;
      ctx.fill();
    }
    if (strokeCol && typeof ctx.stroke === 'function') {
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = lineW;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStar(ctx, cx, cy, outerR, innerR, points, rot, fillCol, strokeCol = null, lineW = 2, squashY = 1) {
    if (points < 3 || outerR <= 1) return;
    if (typeof ctx.beginPath !== 'function') {
      drawPixelDisc(ctx, cx, cy, outerR * 0.6, 4, fillCol || strokeCol || '#FDE047', squashY);
      return;
    }
    ctx.save();
    ctx.beginPath();
    const total = points * 2;
    for (let i = 0; i < total; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = rot + (i / total) * TAU - Math.PI / 2;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r * squashY;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (fillCol && typeof ctx.fill === 'function') {
      ctx.fillStyle = fillCol;
      ctx.fill();
    }
    if (strokeCol && typeof ctx.stroke === 'function') {
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = lineW;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSparkle4(ctx, sx, sy, size, outerCol, coreCol = '#FFFFFF') {
    const s = Math.max(4, Math.round(size));
    const arm = Math.max(2, Math.round(s * 0.24));
    pxRect(ctx, sx - s, sy - arm / 2, s * 2, arm, outerCol);
    pxRect(ctx, sx - arm / 2, sy - s, arm, s * 2, outerCol);
    const diag = Math.round(s * 0.45);
    pxRect(ctx, sx - diag, sy - diag, diag * 2, arm, outerCol);
    pxRect(ctx, sx - arm, sy - arm, arm * 2, arm * 2, coreCol);
  }

  function drawPixelHeart(ctx, hx, hy, scale, color) {
    const pattern = [
      [0, 1, 1, 0, 1, 1, 0],
      [1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1],
      [0, 1, 1, 1, 1, 1, 0],
      [0, 0, 1, 1, 1, 0, 0],
      [0, 0, 0, 1, 0, 0, 0],
    ];
    ctx.fillStyle = color;
    const s = Math.max(2, Math.round(scale));
    for (let r = 0; r < pattern.length; r++) {
      for (let c = 0; c < pattern[r].length; c++) {
        if (pattern[r][c]) {
          ctx.fillRect(Math.round(hx + (c - 3.5) * s), Math.round(hy + (r - 3) * s), s, s);
        }
      }
    }
  }

  function drawPetal(ctx, px, py, len, wid, angle, fillCol, innerCol = null) {
    if (typeof ctx.beginPath !== 'function' || typeof ctx.translate !== 'function') {
      pxRect(ctx, px - wid / 2, py - len / 2, wid, len, fillCol);
      return;
    }
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(len * 0.42, -wid * 0.5);
    ctx.lineTo(len, 0);
    ctx.lineTo(len * 0.42, wid * 0.5);
    ctx.closePath();
    ctx.fillStyle = fillCol;
    ctx.fill();
    if (innerCol) {
      ctx.beginPath();
      ctx.moveTo(len * 0.12, 0);
      ctx.lineTo(len * 0.45, -wid * 0.24);
      ctx.lineTo(len * 0.78, 0);
      ctx.lineTo(len * 0.45, wid * 0.24);
      ctx.closePath();
      ctx.fillStyle = innerCol;
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFlower(ctx, fx, fy, petalCount, petalLen, petalWid, rot, petalCol, innerPetalCol, centerCol, squashY = 1) {
    ctx.save();
    if (squashY !== 1 && typeof ctx.translate === 'function' && typeof ctx.scale === 'function') {
      ctx.translate(fx, fy);
      ctx.scale(1, squashY);
      for (let i = 0; i < petalCount; i++) {
        drawPetal(ctx, 0, 0, petalLen, petalWid, rot + (i / petalCount) * TAU, petalCol, innerPetalCol);
      }
      drawPixelDisc(ctx, 0, 0, Math.max(3, petalWid * 0.36), 3, centerCol, 1);
    } else {
      for (let i = 0; i < petalCount; i++) {
        drawPetal(ctx, fx, fy, petalLen, petalWid, rot + (i / petalCount) * TAU, petalCol, innerPetalCol);
      }
      drawPixelDisc(ctx, fx, fy, Math.max(3, petalWid * 0.36), 3, centerCol, squashY);
    }
    ctx.restore();
  }

  function drawGearWheel(ctx, gx, gy, rOuter, rInner, teeth, rot, fillCol, rimCol, squashY = 1) {
    drawPixelRing(ctx, gx, gy, rOuter, 8, 8, rimCol, squashY);
    drawPixelRing(ctx, gx, gy, rInner, 6, 6, fillCol, squashY);
    for (let i = 0; i < teeth; i++) {
      const a = rot + (i / teeth) * TAU;
      const tx = gx + Math.cos(a) * (rOuter + 8);
      const ty = gy + Math.sin(a) * (rOuter + 8) * squashY;
      pxRect(ctx, tx - 6, ty - 6, 12, 12, rimCol);
      if (i % 2 === 0) {
        for (let s = 1; s <= 4; s++) {
          const u = s / 4;
          const sx = gx + Math.cos(a) * (rInner + (rOuter - rInner) * u);
          const sy = gy + Math.sin(a) * (rInner + (rOuter - rInner) * u) * squashY;
          pxRect(ctx, sx - 3, sy - 3, 6, 6, fillCol);
        }
      }
    }
  }

  function drawLightningSeg(ctx, x0, y0, x1, y1, seed, outerCol, innerCol, thickness = 8, amp = 22) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    if (len < 4) return;
    const angle = Math.atan2(dy, dx);
    const steps = Math.max(6, Math.min(48, Math.floor(len / 20)));
    const perpX = -Math.sin(angle);
    const perpY = Math.cos(angle);
    let px = x0;
    let py = y0;
    for (let s = 1; s <= steps; s++) {
      const frac = s / steps;
      const jitter = s === steps ? 0 : Math.sin(seed * 7.3 + s * 2.9) * amp * Math.sin(frac * Math.PI);
      const nx = x0 + dx * frac + perpX * jitter;
      const ny = y0 + dy * frac + perpY * jitter;
      for (let k = 0; k < 4; k++) {
        const u = k / 4;
        const bx = Math.round((px + (nx - px) * u) / 4) * 4;
        const by = Math.round((py + (ny - py) * u) / 4) * 4;
        pxRect(ctx, bx - thickness / 2 - 2, by - thickness / 2 - 2, thickness + 4, thickness + 4, outerCol);
        pxRect(ctx, bx - thickness / 2 + 1, by - thickness / 2 + 1, Math.max(3, thickness - 2), Math.max(3, thickness - 2), innerCol);
      }
      if (s === Math.floor(steps * 0.55)) {
        const branchAng = angle + (seed % 2 === 0 ? 0.55 : -0.55);
        for (let b = 1; b <= 5; b++) {
          const bDist = b * 15;
          const fx = Math.round(nx + Math.cos(branchAng) * bDist);
          const fy = Math.round(ny + Math.sin(branchAng) * bDist);
          pxRect(ctx, fx - 4, fy - 4, 8, 8, outerCol);
          pxRect(ctx, fx - 2, fy - 2, 4, 4, innerCol);
        }
      }
      px = nx;
      py = ny;
    }
  }

  function drawPixelLightningRay(ctx, x0, y0, angle, length, seed, outerCol, innerCol, thickness = 8) {
    drawLightningSeg(
      ctx,
      x0,
      y0,
      x0 + Math.cos(angle) * length,
      y0 + Math.sin(angle) * length,
      seed,
      outerCol,
      innerCol,
      thickness,
      22
    );
  }

  function drawBeam(ctx, x0, y0, x1, y1, width, outerCol, midCol, coreCol) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    if (len < 2) return;
    if (typeof ctx.translate === 'function' && typeof ctx.rotate === 'function') {
      ctx.save();
      ctx.translate(x0, y0);
      ctx.rotate(Math.atan2(dy, dx));
      ctx.fillStyle = outerCol;
      ctx.fillRect(0, -width * 0.62, len, width * 1.24);
      ctx.fillStyle = midCol;
      ctx.fillRect(0, -width * 0.38, len, width * 0.76);
      ctx.fillStyle = coreCol;
      ctx.fillRect(0, -width * 0.18, len, width * 0.36);
      ctx.restore();
    } else {
      const steps = Math.max(8, Math.floor(len / 18));
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const bx = x0 + dx * u;
        const by = y0 + dy * u;
        pxRect(ctx, bx - width / 2, by - width / 2, width, width, midCol);
        pxRect(ctx, bx - width / 4, by - width / 4, width / 2, width / 2, coreCol);
      }
    }
  }

  function drawMusicNote(ctx, nx, ny, scale, color, beamed = false) {
    const s = Math.max(2, Math.round(scale));
    pxRect(ctx, nx - s * 2, ny, s * 3, s * 2, color);
    pxRect(ctx, nx + s * 0.5, ny - s * 5, s, s * 6, color);
    if (beamed) {
      pxRect(ctx, nx + s * 0.5, ny - s * 5, s * 5, s * 1.4, color);
      pxRect(ctx, nx + s * 4.5, ny - s * 5, s, s * 6, color);
      pxRect(ctx, nx + s * 2.5, ny + s * 0.5, s * 3, s * 2, color);
    } else {
      pxRect(ctx, nx + s * 1.5, ny - s * 4.5, s * 2, s * 1.5, color);
    }
  }

  function drawCalloutText(ctx, text, x, y, sizePx, fillCol, shadowCol = 'rgba(5, 8, 20, 0.85)') {
    if (typeof ctx.fillText !== 'function') return;
    ctx.save();
    ctx.font = `900 ${sizePx}px "PingFang SC","Hiragino Sans","Microsoft YaHei",monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = shadowCol;
    ctx.fillText(text, Math.round(x) + 2, Math.round(y) + 2);
    ctx.fillStyle = fillCol;
    ctx.fillText(text, Math.round(x), Math.round(y));
    ctx.restore();
  }

  // ==========================================================================
  // MANDATORY MULTIPLAYER VISIBILITY HALOS (Called in ALL 52 Renderers!)
  // ==========================================================================
  function drawMultiplayerVisibilityHalos(ctx, MAP_W, MAP_H, player, courtyardPeers, ringColor, coreColor, t) {
    const entities = [];
    if (player && Number.isFinite(player.x) && Number.isFinite(player.y)) {
      const px = player.x <= 2 ? player.x * MAP_W : player.x;
      const py = player.y <= 2 ? player.y * MAP_H : player.y;
      entities.push({ x: px, y: py, isSelf: true });
    }
    if (Array.isArray(courtyardPeers)) {
      for (let i = 0; i < courtyardPeers.length; i++) {
        const cw = courtyardPeers[i];
        if (cw && Number.isFinite(cw.x) && Number.isFinite(cw.y)) {
          const cx = cw.x <= 2 ? cw.x * MAP_W : cw.x;
          const cy = cw.y <= 2 ? cw.y * MAP_H : cw.y;
          entities.push({ x: cx, y: cy, isSelf: false });
        }
      }
    }
    const safeRing = ringColor || '#38BDF8';
    const safeCore = coreColor || 'rgba(56, 189, 248, 0.25)';
    const timeVal = Number.isFinite(t) ? t : 0;
    for (let idx = 0; idx < entities.length; idx++) {
      const ent = entities[idx];
      const r = (ent.isSelf ? 38 : 34) + Math.sin(timeVal * 5 + idx) * 4;
      drawPixelDisc(ctx, ent.x, ent.y + 4, r + 10, 6, safeCore, 0.46);
      drawPixelRing(ctx, ent.x, ent.y + 4, r, 6, 4, safeRing, 0.46);
      if (ent.isSelf) {
        drawPixelRing(ctx, ent.x, ent.y + 4, r + 10, 8, 2, 'rgba(255, 255, 255, 0.78)', 0.46);
      }
    }
  }

  // ==========================================================================
  // 16 JAPAN (JP) BESPOKE 1-OF-1 ULTIMATE RENDERERS
  // ==========================================================================

  // 1. jp_gojo — 无量空处: 2-phase black-hole singularity (0–2.15s) -> cosmic neural starfield + Six-Eyes cyan event horizon (2.15s+)
  function render_jp_gojo(rc) {
    const { ctx, W, H, cx, cy, fx, fy, t, particles, player, courtyardPeers } = rc;
    const handX = fx - 10;
    const handY = fy - 6;

    if (t < 2.15) {
      const p = clamp(t / 2.15, 0, 1);
      drawBackdropTint(ctx, W, H, `rgba(4, 8, 24, ${(0.52 * p).toFixed(3)})`);
      const coreR = 26 + p * p * 265;
      drawSoftGlow(ctx, handX, handY, coreR * 1.45, 'rgba(56, 189, 248, 0.42)', 'rgba(14, 24, 68, 0)', 1);
      drawPixelDisc(ctx, handX, handY, coreR, 8, 'rgba(4, 5, 14, 0.84)');
      drawPixelRing(ctx, handX, handY, coreR + 8, 8, 8, '#38BDF8');
      drawPixelRing(ctx, handX, handY, coreR + 22, 10, 6, '#FFFFFF');
      // Inward-spiraling Blue/Red Limitless singularity convergence
      for (let b = 0; b < 10; b++) {
        const ang = (b / 10) * TAU + t * 2.6;
        drawPixelLightningRay(ctx, handX, handY, ang, 90 + p * 260, b + Math.floor(t * 14), '#38BDF8', '#E0F2FE', 6);
      }
      drawCalloutText(ctx, '領 域 展 開 · 無 量 空 処', cx, cy + 128, 19, '#7DD3FC');
    } else {
      const p2 = clamp((t - 2.15) / 0.48, 0, 1);
      // Semi-transparent cosmic abyss so courtyard & multiplayer peers remain 100% visible!
      drawBackdropTint(
        ctx,
        W,
        H,
        `rgba(4, 8, 26, ${(0.46 + 0.16 * p2).toFixed(3)})`,
        'rgba(2, 6, 22, 0.62)',
        'rgba(10, 20, 52, 0.50)'
      );
      const vcx = cx + 96;
      const vcy = cy - 108;
      drawSoftGlow(ctx, vcx, vcy, 480, 'rgba(56, 189, 248, 0.34)', 'rgba(30, 58, 138, 0)', 0.9);
      // Cosmic neural-synapse starfield filaments
      for (let i = 0; i < 68; i++) {
        const a = (i / 68) * TAU + t * 0.16;
        const rStart = 132 + ((i * 37 + Math.floor(t * 250)) % 150);
        const rLen = 85 + (i % 5) * 54;
        const col = i % 4 === 0 ? '#FFFFFF' : (i % 2 === 0 ? '#38BDF8' : '#818CF8');
        for (let s = 0; s < 10; s++) {
          const rr = rStart + (rLen * s) / 10;
          pxRect(ctx, vcx + Math.cos(a) * rr, vcy + Math.sin(a) * rr * 0.82, 7, 7, col);
        }
      }
      // Six-Eyes Cyan Event Horizon & Accretion Rings
      drawPixelDisc(ctx, vcx, vcy, 114, 8, 'rgba(2, 4, 12, 0.88)');
      drawPixelRing(ctx, vcx, vcy, 118, 8, 10, '#FFFFFF');
      drawPixelRing(ctx, vcx, vcy, 134, 8, 8, '#38BDF8');
      drawPixelRing(ctx, vcx, vcy, 198 + Math.sin(t * 4.5) * 8, 10, 6, '#60A5FA', 0.66);
      drawPixelRing(ctx, vcx, vcy, 320 + Math.cos(t * 3.2) * 12, 12, 6, '#A5B4FC', 0.60);
      // Infinity Starlight Synapse Nodes
      for (let idx = 0; idx < particles.length; idx += 2) {
        const pt = particles[idx];
        const px = (((pt.rx * W + Math.cos(pt.ang) * t * 52) % W) + W) % W;
        const py = (((pt.ry * H + Math.sin(pt.ang) * t * 40) % H) + H) % H;
        drawSparkle4(ctx, px, py, pt.size + 2, idx % 3 === 0 ? '#38BDF8' : '#C4B5FD', '#FFFFFF');
      }
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#38BDF8', 'rgba(56, 189, 248, 0.28)', t);
  }

  // 2. jp_jotaro — 白金之星·世界: inverted negative flash -> giant Roman-numeral golden clockface + frozen time gears + purple オラ fist barrages
  function render_jp_jotaro(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    // Phase 1 inverted negative time-stop pulse -> deep violet-teal frozen world
    if (t < 0.45) {
      const flashP = t / 0.45;
      drawBackdropTint(ctx, W, H, 'rgba(18, 42, 52, 0.48)');
      const negR = flashP * Math.hypot(W, H) * 0.65;
      drawPixelDisc(ctx, cx, cy - 20, negR, 14, 'rgba(45, 212, 191, 0.28)');
      drawPixelRing(ctx, cx, cy - 20, negR, 12, 14, '#FDE047');
      drawPixelRing(ctx, cx, cy - 20, Math.max(20, negR - 28), 12, 10, '#A855F7');
    } else {
      drawBackdropTint(ctx, W, H, 'rgba(26, 14, 58, 0.56)', 'rgba(16, 36, 52, 0.58)', 'rgba(36, 12, 64, 0.52)');
    }

    // 5 Frozen Interlocking Time Gears around courtyard
    const gearFrozenAngle = t < 1.05 ? t * 3.4 : 3.57;
    const gearSpots = [
      [-390, -140, 88, 12, 1],
      [395, -135, 92, 12, -1],
      [-430, 120, 74, 10, -1],
      [430, 125, 78, 10, 1],
      [0, -225, 68, 10, 1],
    ];
    for (let g = 0; g < gearSpots.length; g++) {
      const [gx, gy, gr, teeth, dir] = gearSpots[g];
      drawGearWheel(ctx, cx + gx, cy + gy, gr, gr * 0.48, teeth, gearFrozenAngle * dir, '#2DD4BF', '#F59E0B', 0.62);
    }

    // Giant Roman-Numeral Golden Clockface on Courtyard Floor
    const clkR = 325;
    drawPixelRing(ctx, cx, cy + 8, clkR, 10, 10, '#FDE047', 0.58);
    drawPixelRing(ctx, cx, cy + 8, clkR - 34, 10, 6, '#A855F7', 0.58);
    const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    for (let h = 0; h < 12; h++) {
      const ha = (h / 12) * TAU - Math.PI / 2;
      const rx = cx + Math.cos(ha) * (clkR - 18);
      const ry = cy + 8 + Math.sin(ha) * (clkR - 18) * 0.58;
      pxRect(ctx, rx - 14, ry - 11, 28, 22, 'rgba(15, 23, 42, 0.78)');
      drawCalloutText(ctx, romans[h], rx, ry, 13, h % 3 === 0 ? '#2DD4BF' : '#FDE047');
    }
    // Clock Hands (abruptly freeze at t = 1.05s!)
    const minuteAng = (t < 1.05 ? t * 7.5 : 7.875) - Math.PI / 2;
    const hourAng = (t < 1.05 ? t * 1.9 : 1.995) - Math.PI / 2;
    drawBeam(ctx, cx, cy + 8, cx + Math.cos(minuteAng) * 245, cy + 8 + Math.sin(minuteAng) * 245 * 0.58, 12, '#A855F7', '#FDE047', '#FFFFFF');
    drawBeam(ctx, cx, cy + 8, cx + Math.cos(hourAng) * 165, cy + 8 + Math.sin(hourAng) * 165 * 0.58, 16, '#0F766E', '#2DD4BF', '#FEF08A');
    drawPixelDisc(ctx, cx, cy + 8, 22, 4, '#FDE047', 0.58);

    // Purple Star Platinum Fist Barrages & オラ! Callouts
    if (t > 0.65) {
      const tick = Math.floor(t * 22);
      for (let i = 0; i < 20; i++) {
        const seed = tick * 19 + i * 37;
        const bx = cx - 460 + ((seed * 173) % 920);
        const by = cy - 260 + ((seed * 131) % 460);
        // Knuckle Fist Silhouette + Kinetic Streak
        pxRect(ctx, bx - 38, by + 6, 36, 12, 'rgba(192, 132, 252, 0.55)');
        pxRect(ctx, bx - 4, by - 2, 28, 26, '#7E22CE');
        pxRect(ctx, bx, by + 2, 20, 18, '#C084FC');
        pxRect(ctx, bx + 14, by + 2, 8, 18, '#FDE047'); // Golden knuckle studs
        if (i % 3 === 0) {
          drawCalloutText(ctx, 'オラ!', bx + 48, by + 10, 20, i % 6 === 0 ? '#2DD4BF' : '#FDE047');
        }
      }
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#2DD4BF', 'rgba(168, 85, 247, 0.28)', t);
  }

  // 3. jp_naruto — 风遁·螺旋手里剑: golden Kurama chakra cloak + giant high-RPM 4-bladed cyan-white Wind Rasenshuriken + flying wind needles
  function render_jp_naruto(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(10, 24, 44, 0.54)', 'rgba(8, 18, 38, 0.58)', 'rgba(38, 22, 8, 0.46)');

    // Golden Kurama Nine-Tails Chakra Cloak & 9 Swaying Chakra Tails
    drawSoftGlow(ctx, cx, cy - 10, 310, 'rgba(251, 191, 36, 0.38)', 'rgba(249, 115, 22, 0)', 0.65);
    drawPixelRing(ctx, cx, cy + 10, 240 + Math.sin(t * 7) * 14, 10, 10, '#F59E0B', 0.56);
    drawPixelRing(ctx, cx, cy + 10, 365 + Math.cos(t * 5.5) * 16, 12, 8, '#FDE047', 0.56);
    for (let tail = 0; tail < 9; tail++) {
      const baseA = -Math.PI * 0.88 + (tail / 8) * Math.PI * 0.76;
      for (let seg = 1; seg <= 12; seg++) {
        const u = seg / 12;
        const sway = Math.sin(t * 5.2 + tail * 0.7 + u * 3) * 0.14;
        const tx = cx + Math.cos(baseA + sway) * (70 + u * 235);
        const ty = cy - 20 + Math.sin(baseA + sway) * (60 + u * 185);
        const sz = Math.max(8, Math.round(28 * (1 - u * 0.55)));
        pxRect(ctx, tx - sz / 2, ty - sz / 2, sz, sz, seg > 9 ? '#FEF08A' : '#F97316');
      }
    }

    // Giant High-RPM 4-Bladed Cyan-White Wind Rasenshuriken + 2 Flanking Shurikens
    const drawShuriken = (vx, vy, steps, dir, scale) => {
      for (let b = 0; b < 4; b++) {
        const baseA = t * 15.0 * dir + (b * Math.PI) / 2;
        for (let s = 1; s <= steps; s++) {
          const dist = s * 14 * scale;
          const curveA = baseA - s * 0.07 * dir;
          const bx = vx + Math.cos(curveA) * dist;
          const by = vy + Math.sin(curveA) * dist * 0.62;
          const sz = Math.max(6, Math.round((32 - s * 0.68) * scale));
          pxRect(ctx, bx - sz / 2, by - sz / 2, sz, sz, s < 8 ? '#FFFFFF' : (s % 2 === 0 ? '#38BDF8' : '#E0F2FE'));
        }
      }
      drawPixelRing(ctx, vx, vy, Math.round(94 * scale), 6, 6, '#BAE6FD', 0.62);
      drawPixelDisc(ctx, vx, vy, Math.round(62 * scale), 6, '#0EA5E9', 0.82);
      drawPixelDisc(ctx, vx, vy, Math.round(36 * scale), 6, '#FFFFFF', 0.82);
    };
    drawShuriken(cx, cy - 38, 30, 1, 1.08);
    drawShuriken(cx - 355, cy - 12, 16, -1.25, 0.58);
    drawShuriken(cx + 355, cy - 12, 16, -1.25, 0.58);

    // 64 Supersonic Flying Wind Chakra Needles
    for (let n = 0; n < 64; n++) {
      const na = (n / 64) * TAU + t * 8.8;
      const nr = 110 + ((n * 47 + Math.floor(t * 360)) % 420);
      const nx = cx + Math.cos(na) * nr;
      const ny = cy - 34 + Math.sin(na) * nr * 0.58;
      drawBeam(ctx, nx, ny, nx + Math.cos(na + 1.35) * 26, ny + Math.sin(na + 1.35) * 16, 4, '#38BDF8', '#BAE6FD', '#FFFFFF');
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#FDE047', 'rgba(56, 189, 248, 0.28)', t);
  }

  // 4. jp_luffy — 五档·太阳神尼卡: bouncy white cartoon cloud steam rings + purple-gold Haki jagged lightning + giant Bajrang fist shadow & ドンドットット drumbeats
  function render_jp_luffy(rc) {
    const { ctx, W, H, cx, cy, fx, fy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(38, 16, 64, 0.52)', 'rgba(28, 12, 54, 0.56)', 'rgba(58, 22, 48, 0.46)');

    const drumBeat = Math.abs(Math.sin(t * 7.6));
    // Heartbeat Drumshock Rings on Rubberized Ground
    for (let ring = 1; ring <= 5; ring++) {
      const baseR = ((t * 210 + ring * 135) % 690) + 45;
      drawPixelRing(ctx, cx, cy + 8, baseR, 10, ring === 1 ? 10 : 8, ring % 2 === 0 ? '#FFFFFF' : '#FDE047', 0.56);
    }

    // Colossal Bajrang Gun Giant Fist Shadow Descending from Upper Heavens!
    const fistBounce = Math.sin(t * 6.2) * 18;
    const fistY = 145 + fistBounce;
    drawPixelDisc(ctx, cx, cy + 16, 195 + drumBeat * 28, 10, 'rgba(15, 10, 28, 0.34)', 0.48); // Ground shadow
    pxRect(ctx, cx - 72, 0, 144, fistY - 30, 'rgba(30, 27, 75, 0.62)'); // Giant Arm
    drawPixelDisc(ctx, cx, fistY, 118, 8, '#1E1B4B', 0.86); // Haki-coated Bajrang Fist
    drawPixelRing(ctx, cx, fistY, 124, 8, 8, '#EF4444', 0.86);
    drawPixelRing(ctx, cx, fistY, 134, 10, 6, '#FDE047', 0.86);

    // Bouncy White Cartoon Cloud Steam Hagoromo Rings
    for (let cIdx = 0; cIdx < 28; cIdx++) {
      const a = (cIdx / 28) * TAU + t * 1.45;
      const bounce = Math.sin(t * 7.6 + cIdx * 0.9) * 22;
      const radX = 205 + (cIdx % 3) * 140 + bounce;
      const radY = 120 + (cIdx % 3) * 82;
      const clx = cx + Math.cos(a) * radX;
      const cly = cy - 18 + Math.sin(a) * radY;
      const rCloud = cIdx % 2 === 0 ? 30 : 22;
      drawPixelDisc(ctx, clx, cly, rCloud + 4, 6, '#CBD5E1');
      drawPixelDisc(ctx, clx, cly - 4, rCloud, 6, '#FFFFFF');
    }

    // Purple-Gold-Crimson Conqueror's Haki Jagged Lightning
    const boltSeed = Math.floor(t * 14);
    for (let k = 0; k < 12; k++) {
      const ang = (k / 12) * TAU + Math.sin(boltSeed * 0.7 + k) * 0.2;
      const len = 270 + ((k * 83 + boltSeed * 31) % 280);
      drawPixelLightningRay(ctx, fx, fy, ang, len, boltSeed + k * 13, k % 2 === 0 ? '#A855F7' : '#EF4444', '#FDE047', 8);
    }

    // Floating Comic ドンドットット! Drumbeats
    const drumPositions = [[-310, -165], [320, -150], [-280, 130], [305, 135]];
    for (let d = 0; d < drumPositions.length; d++) {
      const [dx, dy] = drumPositions[d];
      const bob = Math.sin(t * 7.6 + d * 1.5) * 12;
      drawCalloutText(ctx, d % 2 === 0 ? 'ドンドットット!!' : 'あっはっは!!', cx + dx, cy + dy + bob, 20, '#FFFFFF');
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#FFFFFF', 'rgba(254, 240, 138, 0.30)', t);
  }

  // 5. jp_tanjiro — 火之神神乐·碧罗之天: spiraling crimson-gold Sun-Breathing flame dragon coiling around courtyard + blazing Nichirin wheel arc
  function render_jp_tanjiro(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(44, 12, 8, 0.50)', 'rgba(28, 10, 14, 0.54)', 'rgba(58, 18, 6, 0.46)');

    // Blazing Clear Blue Sky (碧罗之天) 360° Nichirin Wheel Arc
    drawSoftGlow(ctx, cx, cy - 18, 320, 'rgba(249, 115, 22, 0.38)', 'rgba(220, 38, 38, 0)', 0.72);
    drawPixelRing(ctx, cx, cy - 18, 225, 8, 16, '#DC2626', 0.72);
    drawPixelRing(ctx, cx, cy - 18, 208, 8, 12, '#F97316', 0.72);
    drawPixelRing(ctx, cx, cy - 18, 194, 8, 8, '#FEF08A', 0.72);
    drawPixelRing(ctx, cx, cy - 18, 182, 8, 5, '#38BDF8', 0.72); // Clear Blue Sky inner azure blade gleam!
    for (let sp = 0; sp < 16; sp++) {
      const sa = (sp / 16) * TAU + t * 4.8;
      const sx0 = cx + Math.cos(sa) * 175;
      const sy0 = cy - 18 + Math.sin(sa) * 175 * 0.72;
      const sx1 = cx + Math.cos(sa - 0.25) * 265;
      const sy1 = cy - 18 + Math.sin(sa - 0.25) * 265 * 0.72;
      drawBeam(ctx, sx0, sy0, sx1, sy1, 12, '#DC2626', '#F97316', '#FEF08A');
    }

    // Spiraling Crimson-Gold Sun-Breathing Flame Dragon Coiling Around Courtyard!
    const segCount = 52;
    let headX = cx;
    let headY = cy;
    let headAng = 0;
    for (let s = segCount; s >= 0; s--) {
      const trailT = t * 3.1 - s * 0.068;
      const rad = 360 + Math.sin(trailT * 2.0) * 95;
      const dx = cx + Math.cos(trailT) * rad;
      const dy = cy - 24 + Math.sin(trailT) * rad * 0.56 + Math.sin(trailT * 3) * 28;
      if (s === 0) {
        headX = dx;
        headY = dy;
        headAng = trailT + Math.PI / 2;
      }
      const bodyR = Math.max(10, 34 - s * 0.44);
      drawPixelDisc(ctx, dx, dy, bodyR + 6, 6, 'rgba(185, 28, 28, 0.75)');
      drawPixelDisc(ctx, dx, dy, bodyR, 6, s % 2 === 0 ? '#F97316' : '#EF4444');
      drawPixelDisc(ctx, dx, dy - 3, Math.max(5, bodyR * 0.52), 4, '#FEF08A');
    }
    // Sculpted Horned Solar Dragon Head & Whiskers
    drawPixelDisc(ctx, headX, headY, 44, 6, '#DC2626');
    drawPixelDisc(ctx, headX, headY - 4, 30, 6, '#F97316');
    drawStar(ctx, headX, headY, 58, 24, 6, headAng, '#FEF08A', '#EA580C', 3);
    pxRect(ctx, headX - 14, headY - 10, 10, 8, '#FFFFFF'); // Glowing Dragon Eye L
    pxRect(ctx, headX + 6, headY - 10, 10, 8, '#FFFFFF'); // Glowing Dragon Eye R

    // Floating Hinokami Embers
    for (let e = 0; e < 44; e++) {
      const ex = ((e * 131 + Math.round(t * 95)) % (W - 80)) + 40;
      const ey = H - (((e * 83 + Math.round(t * 150)) % (H - 60)) + 30);
      pxRect(ctx, ex, ey, e % 3 === 0 ? 8 : 5, e % 3 === 0 ? 8 : 5, e % 2 === 0 ? '#FEF08A' : '#F97316');
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#FEF08A', 'rgba(249, 115, 22, 0.30)', t);
  }

  // 6. jp_frieren — 花畑を出す魔法 & ゾルトラーク: lush glowing blue-moonweed (蒼月草) flower field blooming across ground + white-gold hexagonal Zoltraak magic staves & beam
  function render_jp_frieren(rc) {
    const { ctx, W, H, cx, cy, fy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(12, 28, 56, 0.44)', 'rgba(8, 20, 46, 0.50)', 'rgba(16, 42, 68, 0.40)');

    // Lush Glowing Blue-Moonweed (蒼月草) Flower Field Blooming Across Courtyard Ground!
    const bloomScale = clamp(t / 0.85, 0.25, 1);
    for (let i = 0; i < 88; i++) {
      const fxPos = 70 + ((i * 157 + (i % 7) * 29) % (W - 140));
      const fyPos = Math.round(H * 0.24) + ((i * 97 + (i % 5) * 43) % Math.round(H * 0.70));
      const sway = Math.sin(t * 2.4 + i * 0.6) * 5;
      // Emerald stem
      pxRect(ctx, fxPos + sway * 0.5 - 1, fyPos, 3, 12, 'rgba(52, 211, 153, 0.65)');
      const isMoonweed = i % 3 !== 0;
      drawFlower(
        ctx,
        fxPos + sway,
        fyPos,
        5,
        Math.round((isMoonweed ? 15 : 12) * bloomScale),
        Math.round(8 * bloomScale),
        i * 0.5 + sway * 0.03,
        isMoonweed ? '#60A5FA' : '#FFFFFF',
        isMoonweed ? '#DBEAFE' : '#FEF3C7',
        '#FDE047',
        0.72
      );
    }

    // White-Gold Hexagonal Zoltraak (ゾルトラーク) Magic Circles & Mage Staff Crest
    const staveX = cx - 40;
    const staveY = fy - 12;
    for (let m = 0; m < 3; m++) {
      const mx = staveX + m * 68;
      const mr = 148 - m * 28;
      const rot = t * (m % 2 === 0 ? 1.35 : -1.65);
      drawPolygon(ctx, mx, staveY, mr, 6, rot, '#FEF08A', 3, 1.15, 'rgba(255, 255, 255, 0.07)');
      drawPolygon(ctx, mx, staveY, mr * 0.78, 6, -rot, '#93C5FD', 2, 1.15, null);
      drawPixelRing(ctx, mx, staveY, mr + 10, 8, 4, '#FFFFFF', 1.15);
    }
    // Frieren's Golden Crescent Mage Staff Finial
    drawBeam(ctx, staveX - 110, staveY + 65, staveX + 18, staveY - 10, 8, '#78350F', '#D97706', '#FEF08A');
    drawPixelRing(ctx, staveX + 24, staveY - 14, 24, 4, 5, '#F59E0B');
    drawPixelDisc(ctx, staveX + 24, staveY - 14, 9, 3, '#EF4444'); // Red jewel

    // Piercing White-Gold-Azure Zoltraak Beam
    if (t > 0.35) {
      const beamLen = Math.min(W, (t - 0.35) * W * 2.4);
      drawBeam(ctx, staveX + 96, staveY, staveX + 96 + beamLen, staveY - 28, 76, 'rgba(96, 165, 250, 0.45)', 'rgba(254, 249, 195, 0.85)', '#FFFFFF');
      for (let h = 0; h < 6; h++) {
        const hx = staveX + 150 + (((t * 480) + h * 180) % Math.max(180, beamLen));
        drawPolygon(ctx, hx, staveY - 28 * ((hx - staveX - 96) / Math.max(1, beamLen)), 46, 6, t * 2 + h, '#FFFFFF', 3, 1.25);
      }
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#93C5FD', 'rgba(96, 165, 250, 0.26)', t);
  }

  // 7. jp_anya — わくわく☆ピーナッツ星雨: pastel pink telepathy waves, raining golden peanuts, Imperial Scholar Stella gold stars & sparkly ✦ shockwaves
  function render_jp_anya(rc) {
    const { ctx, W, H, cx, cy, fx, fy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(58, 18, 46, 0.44)', 'rgba(46, 14, 52, 0.48)', 'rgba(68, 24, 44, 0.40)');

    // Pastel Pink Telepathy Brainwaves & Sparkly ✦ Shockwaves
    for (let w = 1; w <= 5; w++) {
      const wr = ((t * 185 + w * 115) % 580) + 45;
      drawDashedRing(ctx, fx, fy - 12, wr, 10, 0.65, 8, w % 2 === 0 ? '#F9A8D4' : '#FDE047', t * 0.9, 0.58);
    }
    // Telepathy Horn Sparks above Anya
    drawLightningSeg(ctx, fx - 26, fy - 42, fx - 64, fy - 92, Math.floor(t * 12), '#F472B6', '#FEF08A', 5, 10);
    drawLightningSeg(ctx, fx + 26, fy - 42, fx + 64, fy - 92, Math.floor(t * 12) + 5, '#F472B6', '#FEF08A', 5, 10);
    drawCalloutText(ctx, 'わくわくっ☆ STELLA!!', fx, fy - 102, 20, '#FDE047');

    // 8 Orbiting Imperial Scholar "Stella" 8-Pointed Gold Stars
    for (let s = 0; s < 8; s++) {
      const sa = (s / 8) * TAU + t * 1.15;
      const sx = cx + Math.cos(sa) * 315;
      const sy = cy - 10 + Math.sin(sa) * 185;
      drawStar(ctx, sx, sy, 34, 13, 8, t * 1.8 + s, '#FACC15', '#FEF9C3', 3);
      drawSparkle4(ctx, sx, sy, 12, '#FFFFFF', '#FDE047');
    }

    // 44 Raining Golden Peanuts (Cute Twin-Lobed Peanut Shells!) & Sparkles
    for (let p = 0; p < 44; p++) {
      const px = 60 + ((p * 139 + Math.round(Math.sin(t * 2.5 + p) * 28)) % (W - 120));
      const py = ((p * 89 + Math.round(t * 195)) % (H + 60)) - 30;
      const tilt = Math.sin(t * 3 + p) * 6;
      // Twin-lobed golden peanut
      drawPixelDisc(ctx, px - 6, py - 7 + tilt * 0.3, 10, 3, '#D97706');
      drawPixelDisc(ctx, px + 6, py + 5 - tilt * 0.3, 10, 3, '#D97706');
      drawPixelDisc(ctx, px - 6, py - 8 + tilt * 0.3, 7, 3, '#FDE68A');
      drawPixelDisc(ctx, px + 6, py + 4 - tilt * 0.3, 7, 3, '#FDE68A');
      if (p % 2 === 0) {
        drawSparkle4(ctx, (px + 90) % W, (py + 55) % H, 14, '#F9A8D4', '#FFFFFF');
      }
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#F9A8D4', 'rgba(250, 204, 21, 0.28)', t);
  }

  // 8. jp_kaguya — お可愛いこと·恋爱头脑战: crimson Shuichiin stage curtains, giant golden folding fan, heart-shaped sniper crosshairs & fluttering love letters
  function render_jp_kaguya(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(52, 8, 22, 0.50)', 'rgba(38, 6, 16, 0.56)', 'rgba(64, 12, 28, 0.44)');

    // Crimson Shuichiin Stage Curtains framing left & right of courtyard!
    const curtainW = Math.round(W * 0.11);
    for (let fold = 0; fold < 5; fold++) {
      const fw = Math.round(curtainW / 5);
      const col = fold % 2 === 0 ? 'rgba(153, 27, 27, 0.72)' : 'rgba(185, 28, 28, 0.64)';
      pxRect(ctx, fold * fw, 0, fw, H * 0.78 - fold * 28, col);
      pxRect(ctx, W - (fold + 1) * fw, 0, fw, H * 0.78 - fold * 28, col);
    }
    pxRect(ctx, 0, 0, W, 22, 'rgba(245, 158, 11, 0.68)'); // Golden stage valance

    // Giant Unfurling Golden Folding Fan (金扇) behind Kaguya
    const fanOpen = clamp(t / 0.6, 0.2, 1) * Math.PI * 0.84;
    const fanCy = cy + 16;
    for (let rib = 0; rib <= 14; rib++) {
      const a = -Math.PI / 2 - fanOpen / 2 + (rib / 14) * fanOpen;
      const rx1 = cx + Math.cos(a) * 320;
      const ry1 = fanCy + Math.sin(a) * 280;
      drawBeam(ctx, cx, fanCy, rx1, ry1, 24, 'rgba(245, 158, 11, 0.52)', '#FBBF24', '#FEF3C7');
    }
    drawPixelDisc(ctx, cx, fanCy - 145, 52, 6, '#DC2626'); // Crimson Rising Sun on Golden Fan

    // 5 Heart-Shaped Sniper Crosshairs & お可愛いこと…
    const reticles = [[0, -60], [-340, -110], [345, -100], [-290, 115], [305, 110]];
    for (let r = 0; r < reticles.length; r++) {
      const [ox, oy] = reticles[r];
      const rx = cx + ox + Math.sin(t * 2.6 + r) * 24;
      const ry = cy + oy + Math.cos(t * 2.2 + r) * 16;
      drawPixelRing(ctx, rx, ry, 54, 6, 4, '#FB7185');
      pxRect(ctx, rx - 72, ry - 1, 144, 3, '#FDA4AF');
      pxRect(ctx, rx - 1, ry - 72, 3, 144, '#FDA4AF');
      drawPixelHeart(ctx, rx, ry, 4, '#F43F5E');
    }
    drawCalloutText(ctx, 'お可愛いこと… ♡', cx, cy - 235, 22, '#FFE4E6');

    // 32 Fluttering Wax-Sealed Love Letters
    for (let l = 0; l < 32; l++) {
      const lx = 140 + ((l * 127 + Math.round(Math.sin(t * 3 + l) * 35)) % (W - 280));
      const ly = ((l * 83 + Math.round(t * 140)) % (H - 80)) + 40;
      pxRect(ctx, lx - 15, ly - 10, 30, 20, '#FFF1F2');
      pxRect(ctx, lx - 15, ly - 10, 30, 3, '#FDA4AF');
      drawPixelHeart(ctx, lx, ly + 1, 2, '#E11D48'); // Red heart wax seal
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#FDA4AF', 'rgba(225, 29, 72, 0.28)', t);
  }

  // 9. jp_marin — 闪耀Cosplay聚光灯: 4 crisscrossing prism concert spotlights, camera viewfinder frames + shutter flashes, neon pink lace hearts & runway stars
  function render_jp_marin(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(36, 10, 50, 0.48)', 'rgba(24, 8, 42, 0.54)', 'rgba(56, 14, 58, 0.42)');

    // 4 Crisscrossing Prism Concert Spotlights
    const spotCols = [
      'rgba(244, 114, 182, 0.24)',
      'rgba(56, 189, 248, 0.22)',
      'rgba(192, 132, 252, 0.24)',
      'rgba(250, 204, 21, 0.20)',
    ];
    for (let s = 0; s < 4; s++) {
      const srcX = W * (0.16 + s * 0.22);
      const targetX = cx + Math.sin(t * 2.5 + s * 1.4) * 360;
      drawBeam(ctx, srcX, 0, targetX, H, 130, spotCols[s], spotCols[s], 'rgba(255, 255, 255, 0.14)');
    }

    // Neon Pink Lace Heart Runway Circle
    drawPixelRing(ctx, cx, cy + 10, 290, 10, 8, '#EC4899', 0.58);
    drawDashedRing(ctx, cx, cy + 10, 315, 24, 0.55, 6, '#FBCFE8', -t * 1.1, 0.58);
    for (let h = 0; h < 12; h++) {
      const a = (h / 12) * TAU + t * 1.2;
      const hx = cx + Math.cos(a) * 290;
      const hy = cy + 10 + Math.sin(a) * 290 * 0.58;
      drawPixelHeart(ctx, hx, hy, 4, h % 2 === 0 ? '#F472B6' : '#FDE047');
    }

    // 3 DSLR Camera Viewfinder Frames + Shutter Flashes!
    const camBoxes = [[cx, cy - 36, 360, 230], [cx - 420, cy - 70, 240, 165], [cx + 420, cy - 60, 240, 165]];
    for (let c = 0; c < camBoxes.length; c++) {
      const [bx, by, bw, bh] = camBoxes[c];
      const x0 = bx - bw / 2;
      const y0 = by - bh / 2;
      const flash = Math.sin(t * 7 + c * 2.1) > 0.86;
      if (flash) {
        pxRect(ctx, x0, y0, bw, bh, 'rgba(255, 255, 255, 0.30)');
      }
      const bCol = flash ? '#FFFFFF' : '#67E8F9';
      // Corner L-brackets
      for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const cxp = sx === 0 ? x0 : x0 + bw - 28;
        const cyp = sy === 0 ? y0 : y0 + bh - 4;
        pxRect(ctx, cxp, sy === 0 ? y0 : y0 + bh - 4, 28, 4, bCol);
        pxRect(ctx, sx === 0 ? x0 : x0 + bw - 4, sy === 0 ? y0 : y0 + bh - 28, 4, 28, bCol);
      }
      drawCalloutText(ctx, c === 0 ? '● REC [COSPLAY ★ AF-LOCK]' : '[SHUTTER 1/1000]', bx, y0 + 18, 12, '#F9A8D4');
    }

    // Glittering Runway Stars
    for (let st = 0; st < 36; st++) {
      const sx = 90 + ((st * 137) % (W - 180));
      const sy = 60 + ((st * 89 + Math.round(t * 85)) % (H - 120));
      drawStar(ctx, sx, sy, 14, 6, 5, t * 2 + st, st % 2 === 0 ? '#FDE047' : '#F472B6');
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#F472B6', 'rgba(236, 72, 153, 0.28)', t);
  }

  // 10. jp_mitsuha — 黄昏之时·结绳彗星: gradient かたわれ時 indigo-coral sky, splitting Tiamat twin-tail blue/pink comet streak + weaving red 組紐 braided ribbon
  function render_jp_mitsuha(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    // Kataware-doki (かたわれ時) Indigo -> Violet -> Coral Twilight Gradient
    drawBackdropTint(ctx, W, H, 'rgba(76, 29, 105, 0.46)', 'rgba(20, 22, 68, 0.56)', 'rgba(244, 114, 146, 0.38)');

    // Splitting Tiamat Twin-Tail Blue & Pink Comet Streaking Across Sky!
    const cometProgress = clamp(0.18 + (t % 3.8) / 3.8 * 0.72, 0.18, 0.92);
    const steps = 68;
    for (let s = 0; s <= steps; s++) {
      const u = (s / steps) * cometProgress;
      const cmx = W * 0.08 + u * W * 0.84;
      const cmy = H * 0.46 - Math.sin(u * Math.PI) * 290;
      const splitOffset = u > 0.34 ? (u - 0.34) * 95 : 0;
      // Main Ice-Blue Comet Tail
      pxRect(ctx, cmx, cmy - 6, 20, 14, 'rgba(56, 189, 248, 0.78)');
      pxRect(ctx, cmx + 4, cmy - 2, 12, 6, '#FFFFFF');
      // Splitting Rose-Pink Fragment Tail
      if (u > 0.32) {
        pxRect(ctx, cmx - 10, cmy + splitOffset, 16, 10, 'rgba(244, 114, 182, 0.82)');
        pxRect(ctx, cmx - 6, cmy + splitOffset + 2, 8, 5, '#FEF08A');
      }
    }
    const headX = W * 0.08 + cometProgress * W * 0.84;
    const headY = H * 0.46 - Math.sin(cometProgress * Math.PI) * 290;
    drawSoftGlow(ctx, headX, headY, 95, 'rgba(186, 230, 253, 0.85)', 'rgba(56, 189, 248, 0)', 1);
    drawSparkle4(ctx, headX, headY, 32, '#38BDF8', '#FFFFFF');

    // Weaving Red-Orange Kumihimo (組紐) Braided Ribbon across Courtyard!
    for (let x = 40; x < W - 40; x += 12) {
      const u = x / W;
      const waveA = cy + 12 + Math.sin(u * TAU * 2.2 + t * 3.8) * 95;
      const waveB = cy + 12 + Math.sin(u * TAU * 2.2 + t * 3.8 + Math.PI * 0.85) * 72;
      pxRect(ctx, x, waveA - 6, 14, 12, '#EF4444');
      pxRect(ctx, x + 2, waveA - 2, 10, 4, '#FDE047'); // Gold-orange braided thread
      pxRect(ctx, x, waveB - 5, 14, 10, '#F97316');
    }
    drawPixelRing(ctx, cx, cy + 14, 245, 10, 6, '#FB7185', 0.56);
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#7DD3FC', 'rgba(244, 114, 182, 0.28)', t);
  }

  // 11. jp_mikasa — 立体机动·雷枪斩击风暴: taut steel ODM anchor cables across courtyard walls, supersonic silver twin-blade X-slashes & emerald-orange Thunder Spear blasts
  function render_jp_mikasa(rc) {
    const { ctx, W, H, cx, cy, fx, fy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(12, 24, 34, 0.52)', 'rgba(8, 18, 28, 0.58)', 'rgba(22, 34, 38, 0.46)');

    // 8 Taut Dark-Steel ODM Anchor Cables Across Courtyard Walls + White Gas Steam Trails!
    const anchors = [
      [0, 80], [W, 95], [0, H * 0.55], [W, H * 0.52],
      [W * 0.22, 0], [W * 0.78, 0], [80, H - 40], [W - 80, H - 40],
    ];
    for (let a = 0; a < anchors.length; a++) {
      const [ax, ay] = anchors[a];
      drawBeam(ctx, ax, ay, fx, fy, 4, '#334155', '#94A3B8', '#E2E8F0');
      // Pressurized ODM Iceburst Gas Puffs along cable
      const puffU = ((t * 2.2 + a * 0.23) % 1);
      const px = lerp(fx, ax, puffU);
      const py = lerp(fy, ay, puffU);
      drawPixelDisc(ctx, px, py, 16, 4, 'rgba(241, 245, 249, 0.52)');
    }

    // Supersonic Silver Twin-Blade X-Slashes & Crimson Scarf Arc
    const slashCenters = [[cx, cy - 40], [cx - 330, cy - 90], [cx + 340, cy - 75], [cx - 250, cy + 95], [cx + 270, cy + 90]];
    for (let s = 0; s < slashCenters.length; s++) {
      const [sx, sy] = slashCenters[s];
      const ang = t * 5.4 + s * 1.1;
      const len = s === 0 ? 230 : 145;
      drawBeam(ctx, sx - Math.cos(ang) * len, sy - Math.sin(ang) * len * 0.7, sx + Math.cos(ang) * len, sy + Math.sin(ang) * len * 0.7, 14, 'rgba(148, 163, 184, 0.55)', '#E2E8F0', '#FFFFFF');
      drawBeam(ctx, sx - Math.cos(ang + 1.15) * len, sy - Math.sin(ang + 1.15) * len * 0.7, sx + Math.cos(ang + 1.15) * len, sy + Math.sin(ang + 1.15) * len * 0.7, 12, 'rgba(52, 211, 153, 0.50)', '#CBD5E1', '#FFFFFF');
    }
    // Crimson Scarf Fluttering Ring
    drawDashedRing(ctx, fx, fy, 115, 6, 0.45, 10, '#DC2626', t * 4.2, 0.65);

    // 6 Emerald-Orange Thunder Spear (雷枪) Rocket Trails & Detonations!
    for (let sp = 0; sp < 6; sp++) {
      const sa = (sp / 6) * TAU + t * 1.6;
      const prog = ((t * 1.9 + sp * 0.18) % 1);
      const tx = cx + Math.cos(sa) * (130 + prog * 360);
      const ty = cy - 20 + Math.sin(sa) * (85 + prog * 210);
      drawBeam(ctx, fx, fy, tx, ty, 10, 'rgba(16, 185, 129, 0.55)', '#F97316', '#FEF08A');
      if (prog > 0.72) {
        const boomR = (prog - 0.72) * 260;
        drawPixelRing(ctx, tx, ty, boomR, 8, 8, '#F97316', 0.75);
        drawStar(ctx, tx, ty, boomR * 0.85, boomR * 0.35, 8, t * 4, 'rgba(254, 240, 138, 0.72)', '#EA580C', 2);
      }
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#34D399', 'rgba(249, 115, 22, 0.28)', t);
  }

  // 12. jp_goku — 自在极意·龟派气功波: silver-blue Ultra Instinct rising heat galaxy + colossal multi-core azure-white Kamehameha beam & crater rings
  function render_jp_goku(rc) {
    const { ctx, W, H, cx, cy, fx, fy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(8, 18, 48, 0.54)', 'rgba(4, 10, 34, 0.60)', 'rgba(14, 28, 68, 0.48)');

    // Silver-Blue Ultra Instinct Rising Heat Galaxy & Crater Rings
    drawSoftGlow(ctx, cx, cy - 25, 360, 'rgba(186, 230, 253, 0.38)', 'rgba(59, 130, 246, 0)', 0.75);
    for (let cr = 1; cr <= 4; cr++) {
      const rad = 140 + cr * 95 + Math.sin(t * 8 + cr) * 12;
      drawPixelRing(ctx, cx, cy + 14, rad, 10, cr === 1 ? 10 : 6, cr % 2 === 0 ? '#E2E8F0' : '#38BDF8', 0.52);
    }
    // Swirling Silver-Indigo Galaxy Stars Rising Around Goku
    for (let g = 0; g < 64; g++) {
      const ga = (g / 64) * TAU * 2 + t * 2.4;
      const gr = 45 + g * 5.2;
      const gx = cx + Math.cos(ga) * gr;
      const gy = cy - 20 + Math.sin(ga) * gr * 0.48 - ((t * 110 + g * 19) % 180) * 0.35;
      pxRect(ctx, gx - 3, gy - 3, g % 3 === 0 ? 8 : 5, g % 3 === 0 ? 8 : 5, g % 2 === 0 ? '#FFFFFF' : '#7DD3FC');
    }

    // Charging Kamehameha Star Core -> Colossal Multi-Core Azure-White Kamehameha Beam!
    const cupX = fx + 18;
    const cupY = fy + 4;
    if (t < 0.75) {
      const chargeR = 24 + (t / 0.75) * 58;
      drawStar(ctx, cupX, cupY, chargeR * 1.8, chargeR * 0.45, 8, t * 6, '#38BDF8', '#FFFFFF', 2);
      drawPixelDisc(ctx, cupX, cupY, chargeR, 4, '#FFFFFF');
      drawCalloutText(ctx, 'か・め・は・め……', cx, cy - 175, 22, '#BAE6FD');
    } else {
      const bw = Math.min(W - cupX + 80, (t - 0.75) * W * 2.5);
      const pulse = Math.sin(t * 30) * 14;
      const bh = 136 + pulse;
      pxRect(ctx, cupX, cupY - bh * 0.68, bw, bh * 1.36, 'rgba(37, 99, 235, 0.48)');
      pxRect(ctx, cupX, cupY - bh * 0.48, bw, bh * 0.96, 'rgba(56, 189, 248, 0.82)');
      pxRect(ctx, cupX, cupY - bh * 0.28, bw, bh * 0.56, '#BAE6FD');
      pxRect(ctx, cupX, cupY - bh * 0.15, bw, bh * 0.30, '#FFFFFF');
      for (let r = 0; r < 5; r++) {
        const rx = cupX + 80 + (((t - 0.75) * 580 + r * 175) % Math.max(160, bw));
        drawPixelRing(ctx, rx, cupY, 82 + r * 10, 8, 8, r % 2 === 0 ? '#FFFFFF' : '#7DD3FC', 1.35);
      }
      drawStar(ctx, cupX, cupY, 96, 36, 8, t * 8, '#FFFFFF', '#38BDF8', 3);
      drawCalloutText(ctx, '波ーーーーーーッ！！', cx + 180, cupY - 108, 22, '#FFFFFF');
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#E2E8F0', 'rgba(56, 189, 248, 0.30)', t);
  }

  // 13. jp_conan — 真相只有一个: giant luminous anesthetic-watch crosshair + glowing blue lightning-wrapped soccer ball ricocheting in a pentagram trajectory
  function render_jp_conan(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(8, 24, 54, 0.52)', 'rgba(6, 16, 42, 0.58)', 'rgba(12, 32, 68, 0.46)');

    // Giant Luminous Stun-Gun Wristwatch Crosshair!
    const retR = 285;
    drawPixelRing(ctx, cx, cy - 12, retR, 8, 8, '#22D3EE', 0.78);
    drawDashedRing(ctx, cx, cy - 12, retR - 36, 24, 0.5, 5, '#4ADE80', t * 0.65, 0.78);
    drawPixelRing(ctx, cx, cy - 12, 110, 6, 5, '#38BDF8', 0.78);
    pxRect(ctx, cx - retR - 45, cy - 13, (retR + 45) * 2, 3, 'rgba(34, 211, 238, 0.72)');
    pxRect(ctx, cx - 1, cy - 12 - retR * 0.85, 3, retR * 1.7, 'rgba(34, 211, 238, 0.72)');
    for (let tick = -6; tick <= 6; tick++) {
      if (tick === 0) continue;
      pxRect(ctx, cx + tick * 38, cy - 22, 3, 20, '#4ADE80');
      pxRect(ctx, cx - 10, cy - 12 + tick * 28, 20, 3, '#4ADE80');
    }
    drawCalloutText(ctx, '真実はいつもひとつ！', cx, cy + 235, 20, '#67E8F9');

    // Pentagram Ricochet Vertices + Glowing Blue Lightning-Wrapped Soccer Ball!
    const starOrder = [0, 2, 4, 1, 3, 0];
    const verts = [];
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + (k / 5) * TAU;
      verts.push([cx + Math.cos(a) * 440, cy - 12 + Math.sin(a) * 285]);
    }
    // Glowing Pentagram Trajectory Trail
    for (let i = 0; i < 5; i++) {
      const [x0, y0] = verts[starOrder[i]];
      const [x1, y1] = verts[starOrder[i + 1]];
      drawBeam(ctx, x0, y0, x1, y1, 8, 'rgba(56, 189, 248, 0.35)', '#38BDF8', '#E0F2FE');
      drawSparkle4(ctx, x0, y0, 18, '#FDE047', '#FFFFFF');
    }
    // Ricocheting Soccer Ball Position along Pentagram
    const segFloat = (t * 3.6) % 5;
    const segIdx = Math.floor(segFloat);
    const segU = segFloat - segIdx;
    const [bx0, by0] = verts[starOrder[segIdx]];
    const [bx1, by1] = verts[starOrder[segIdx + 1]];
    const ballX = lerp(bx0, bx1, segU);
    const ballY = lerp(by0, by1, segU);
    drawSoftGlow(ctx, ballX, ballY, 86, 'rgba(56, 189, 248, 0.75)', 'rgba(37, 99, 235, 0)', 1);
    drawPixelDisc(ctx, ballX, ballY, 38, 4, '#FFFFFF');
    drawPolygon(ctx, ballX, ballY, 18, 5, t * 12, '#0F172A', 2, 1, '#1E293B'); // Classic pentagon soccer panel!
    drawPixelRing(ctx, ballX, ballY, 44, 6, 6, '#38BDF8');
    for (let b = 0; b < 5; b++) {
      drawPixelLightningRay(ctx, ballX, ballY, (b / 5) * TAU + t * 9, 95, Math.floor(t * 20) + b, '#38BDF8', '#FEF08A', 6);
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#22D3EE', 'rgba(56, 189, 248, 0.28)', t);
  }

  // 14. jp_doraemon — 四次元百宝袋·任意门: giant pink Anywhere Door opening to a starry galaxy + orbiting Take-copter, Time Kerchief, Memory Bread & golden collar bells
  function render_jp_doraemon(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(12, 38, 78, 0.46)', 'rgba(8, 26, 62, 0.52)', 'rgba(18, 52, 92, 0.42)');

    // Giant Pink Anywhere Door (どこでもドア) Opening to a Starry 4D Galaxy!
    const doorX = cx - 72;
    const doorY = cy - 235;
    const doorW = 144;
    const doorH = 228;
    // Outer Pink Frame
    pxRect(ctx, doorX - 14, doorY - 14, doorW + 28, doorH + 22, '#EC4899');
    pxRect(ctx, doorX - 8, doorY - 8, doorW + 16, doorH + 12, '#F9A8D4');
    // Starry Galaxy Inside Open Doorway
    pxRect(ctx, doorX, doorY, doorW, doorH, '#0F172A');
    drawSoftGlow(ctx, cx, doorY + doorH * 0.5, 92, 'rgba(139, 92, 246, 0.65)', 'rgba(14, 165, 233, 0)', 1.2);
    for (let s = 0; s < 22; s++) {
      const sx = doorX + 14 + ((s * 37 + Math.round(t * 28)) % (doorW - 28));
      const sy = doorY + 14 + ((s * 53 + Math.round(t * 22)) % (doorH - 28));
      pxRect(ctx, sx, sy, s % 3 === 0 ? 5 : 3, s % 3 === 0 ? 5 : 3, s % 2 === 0 ? '#FDE047' : '#38BDF8');
    }
    // Swinging Pink Door Leaf + Golden Doorknob
    const leafW = Math.max(22, Math.round(doorW * (0.28 + 0.14 * Math.cos(t * 1.8))));
    pxRect(ctx, doorX, doorY, leafW, doorH, '#F472B6');
    drawPixelDisc(ctx, doorX + leafW - 8, doorY + doorH * 0.52, 7, 2, '#FACC15');

    // 4D Pocket Orbit Rings
    drawPixelRing(ctx, cx, cy + 12, 330, 10, 8, '#38BDF8', 0.58);
    drawDashedRing(ctx, cx, cy + 12, 235, 16, 0.55, 6, '#FDE047', -t * 1.1, 0.58);

    // 8 Orbiting Secret Gadgets: Take-copter, Time Kerchief, Memory Bread & Golden Collar Bells!
    for (let g = 0; g < 8; g++) {
      const ga = (g / 8) * TAU + t * 1.15;
      const gx = cx + Math.cos(ga) * 330;
      const gy = cy + 4 + Math.sin(ga) * 330 * 0.58;
      const kind = g % 4;
      if (kind === 0) {
        // Take-copter (竹蜻蜓)
        pxRect(ctx, gx - 3, gy - 12, 6, 22, '#FACC15');
        drawPixelDisc(ctx, gx, gy + 12, 10, 3, '#F59E0B');
        const bladeW = 28 + Math.round(Math.sin(t * 26) * 8);
        pxRect(ctx, gx - bladeW, gy - 16, bladeW * 2, 6, '#FEF08A');
      } else if (kind === 1) {
        // Time Kerchief (时间包袱皮)
        pxRect(ctx, gx - 22, gy - 16, 44, 32, g < 4 ? '#EF4444' : '#2563EB');
        drawPixelRing(ctx, gx - 8, gy - 3, 7, 3, 2, '#FFFFFF');
        drawPixelRing(ctx, gx + 9, gy + 4, 7, 3, 2, '#FFFFFF');
      } else if (kind === 2) {
        // Memory Bread (记忆面包)
        pxRect(ctx, gx - 18, gy - 20, 36, 40, '#B45309');
        pxRect(ctx, gx - 14, gy - 15, 28, 30, '#FEF3C7');
        drawCalloutText(ctx, '2+2', gx, gy, 11, '#78350F');
      } else {
        // Golden Collar Bell (金色铃铛)
        drawPixelDisc(ctx, gx, gy, 18, 4, '#FACC15');
        pxRect(ctx, gx - 18, gy - 2, 36, 5, '#D97706');
        drawPixelDisc(ctx, gx, gy + 7, 5, 2, '#1E1B18');
      }
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#38BDF8', 'rgba(244, 114, 182, 0.28)', t);
  }

  // 15. jp_sakura — 封印解除·樱花星杖魔阵: double counter-rotating pink-gold Clow/Star seal with white angel wings + swirling 80-petal sakura storm
  function render_jp_sakura(rc) {
    const { ctx, W, H, cx, cy, fy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(48, 14, 38, 0.46)', 'rgba(38, 10, 36, 0.52)', 'rgba(62, 18, 44, 0.40)');

    // Double Counter-Rotating Pink-Gold Clow / Star Magic Seal!
    const sealY = cy + 10;
    drawPixelRing(ctx, cx, sealY, 345, 10, 8, '#F9A8D4', 0.58);
    drawPixelRing(ctx, cx, sealY, 315, 10, 6, '#FDE047', 0.58);
    drawStar(ctx, cx, sealY, 310, 145, 6, t * 0.85, 'rgba(244, 114, 182, 0.14)', '#FDE047', 3, 0.58);
    drawStar(ctx, cx, sealY, 215, 95, 5, -t * 1.15, 'rgba(254, 240, 138, 0.16)', '#FB7185', 3, 0.58);
    // Sun & Crescent Moon Emblems on Opposite Seal Axes
    const sunX = cx + Math.cos(t * 0.85) * 330;
    const sunY = sealY + Math.sin(t * 0.85) * 330 * 0.58;
    const moonX = cx - Math.cos(t * 0.85) * 330;
    const moonY = sealY - Math.sin(t * 0.85) * 330 * 0.58;
    drawStar(ctx, sunX, sunY, 26, 12, 12, t * 2, '#FACC15', '#FEF9C3', 2);
    drawPixelDisc(ctx, moonX, moonY, 20, 4, '#FEF08A');
    drawPixelDisc(ctx, moonX + 7, moonY - 3, 16, 4, '#3B0764');

    // Pure White Feathered Angel Wings Unfurling from Star Wand!
    const flap = Math.sin(t * 4.2) * 0.14;
    for (const side of [-1, 1]) {
      for (let f = 0; f < 7; f++) {
        const ang = side === 1 ? (-0.55 + f * 0.17 + flap) : (Math.PI + 0.55 - f * 0.17 - flap);
        const len = 135 - f * 11;
        drawPetal(ctx, cx + side * 26, fy - 12, len, 26, ang, '#FFFFFF', '#FCE7F3');
      }
    }
    drawStar(ctx, cx, fy - 16, 28, 12, 5, t * 2.5, '#FDE047', '#FB7185', 2);

    // Swirling 80-Petal Sakura Storm!
    for (let p = 0; p < 80; p++) {
      const spiralA = (p / 80) * TAU * 3 + t * 2.1;
      const spiralR = 70 + ((p * 29 + Math.round(t * 140)) % 560);
      const px = cx + Math.cos(spiralA) * spiralR;
      const py = cy - 20 + Math.sin(spiralA) * spiralR * 0.58 - Math.sin(t * 3 + p) * 24;
      drawPetal(ctx, px, py, 16, 10, spiralA + t * 3, p % 3 === 0 ? '#FFE4E6' : '#FB7185', '#FFFFFF');
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#F9A8D4', 'rgba(251, 113, 133, 0.28)', t);
  }

  // 16. jp_pikachu — 千万伏特·黄金雷霆: 7-color rainbow Pikachu thunderbolt arcs radiating from red electric cheek sparks + giant jagged #FDE047 sky bolts
  function render_jp_pikachu(rc) {
    const { ctx, W, H, cx, cy, fx, fy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(18, 16, 52, 0.50)', 'rgba(12, 10, 42, 0.56)', 'rgba(38, 28, 12, 0.44)');

    // Red Electric Cheek Pouches Sparking
    const cheekL = [fx - 28, fy + 8];
    const cheekR = [fx + 28, fy + 8];
    drawSoftGlow(ctx, cheekL[0], cheekL[1], 48, 'rgba(239, 68, 68, 0.85)', 'rgba(239, 68, 68, 0)', 1);
    drawSoftGlow(ctx, cheekR[0], cheekR[1], 48, 'rgba(239, 68, 68, 0.85)', 'rgba(239, 68, 68, 0)', 1);
    drawPixelDisc(ctx, cheekL[0], cheekL[1], 16, 4, '#EF4444');
    drawPixelDisc(ctx, cheekR[0], cheekR[1], 16, 4, '#EF4444');

    // 7-Color Rainbow 10,000,000 Volt Thunderbolt Arcs Radiating from Cheeks!
    const rainbow7 = ['#EF4444', '#F97316', '#FDE047', '#22C55E', '#38BDF8', '#6366F1', '#D946EF'];
    const seed = Math.floor(t * 18);
    for (let r = 0; r < 14; r++) {
      const src = r % 2 === 0 ? cheekL : cheekR;
      const ang = (r / 14) * TAU + t * 2.2;
      const col = rainbow7[r % 7];
      drawPixelLightningRay(ctx, src[0], src[1], ang, 390, seed + r * 7, col, '#FFFFFF', 8);
    }

    // Giant Jagged #FDE047 Sky-to-Ground Thunderbolts Across Courtyard!
    for (let b = 0; b < 9; b++) {
      const bx = Math.round(W * (0.10 + b * 0.10)) + Math.sin(t * 6 + b) * 32;
      const byEnd = cy - 60 + (b % 3) * 110;
      drawLightningSeg(ctx, bx - 25, 0, bx, byEnd, seed + b * 19, '#FACC15', '#FEF9C3', 12, 28);
      drawPixelRing(ctx, bx, byEnd, 42 + ((t * 180 + b * 30) % 70), 8, 6, '#FDE047', 0.56);
    }
    drawCalloutText(ctx, '10,000,000 VOLT · ピカチュウーーッ⚡', cx, cy - 220, 20, '#FDE047');
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#FDE047', 'rgba(250, 204, 21, 0.30)', t);
  }

  // ==========================================================================
  // 16 CHINA (CN) BESPOKE 1-OF-1 ULTIMATE RENDERERS
  // ==========================================================================

  // 17. cn_wukong — 如意金箍棒定海: golden somersault clouds + colossal crimson-gold Ruyi Jingu Bang pillar slamming from heaven with seismic rings
  function render_cn_wukong(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(42, 18, 6, 0.48)', 'rgba(54, 20, 8, 0.54)', 'rgba(32, 14, 6, 0.44)');

    // Rolling Golden Somersault Clouds (筋斗云) Across Courtyard
    for (let i = 0; i < 24; i++) {
      const clx = ((i * 139 + t * 165) % (W + 180)) - 90;
      const cly = cy - 90 + ((i * 59) % 260);
      drawPixelDisc(ctx, clx, cly, 40, 6, 'rgba(245, 158, 11, 0.45)');
      drawPixelDisc(ctx, clx + 22, cly - 8, 30, 6, 'rgba(254, 240, 138, 0.54)');
      drawPixelRing(ctx, clx + 8, cly, 18, 4, 4, '#FBBF24'); // Auspicious cloud curl
    }

    // Colossal Crimson-Gold Ruyi Jingu Bang Pillar Slamming from Heaven!
    const dropP = clamp(t / 0.52, 0, 1);
    const pillarX = cx + 92;
    const staffW = 98;
    const staffBottom = Math.round((cy - 12) * dropP);
    const sx = Math.round(pillarX - staffW / 2);

    // Outer dark iron-gold outline + crimson shaft
    pxRect(ctx, sx - 8, 0, staffW + 16, staffBottom, '#1C1714');
    pxRect(ctx, sx, 0, staffW, staffBottom, '#B91C1C');
    pxRect(ctx, sx + 16, 0, 22, staffBottom, '#EF4444');
    // Top & Bottom Dragon-Carved Golden Ferrules (两端金箍)
    const botBandH = Math.min(118, staffBottom);
    pxRect(ctx, sx - 6, staffBottom - botBandH, staffW + 12, botBandH, '#D97706');
    pxRect(ctx, sx + 8, staffBottom - botBandH + 10, 26, Math.max(8, botBandH - 20), '#FEF08A');
    if (staffBottom > 180) {
      pxRect(ctx, sx - 6, 64, staffW + 12, 82, '#D97706');
      pxRect(ctx, sx + 8, 72, 26, 66, '#FEF08A');
      drawCalloutText(ctx, '如 意 金 箍 棒', pillarX, Math.round(staffBottom * 0.48), 18, '#FDE047');
    }

    // Multi-Ring Ocean-Calming (定海) Seismic Shockwaves & Golden Sparks
    if (dropP >= 0.94) {
      for (let r = 0; r < 4; r++) {
        const sr = (((t - 0.5) * 390 + r * 145) % 680) + 36;
        drawPixelRing(ctx, pillarX, cy - 10, sr, 10, r === 0 ? 12 : 8, r % 2 === 0 ? '#FDE047' : '#EF4444', 0.55);
      }
      for (let sp = 0; sp < 16; sp++) {
        const ang = (sp / 16) * TAU + t * 2;
        const dist = 60 + (((t * 340) + sp * 37) % 320);
        pxRect(ctx, pillarX + Math.cos(ang) * dist, cy - 10 + Math.sin(ang) * dist * 0.55, 10, 6, '#FEF08A');
      }
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#FDE047', 'rgba(245, 158, 11, 0.30)', t);
  }

  // 18. cn_nezha — 三头六臂·红莲混天绫: blooming 12-petal crimson lotus mandala + twin spinning Wind-Fire Wheels (风火轮) + undulating red-silk 混天绫 ribbons
  function render_cn_nezha(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(48, 10, 12, 0.50)', 'rgba(38, 8, 12, 0.54)', 'rgba(64, 18, 8, 0.44)');

    // Blooming 12-Petal Double-Layer Crimson Fire Lotus Mandala!
    drawSoftGlow(ctx, cx, cy + 6, 360, 'rgba(239, 68, 68, 0.36)', 'rgba(249, 115, 22, 0)', 0.58);
    drawFlower(ctx, cx, cy + 8, 12, 320, 74, t * 0.95, 'rgba(220, 38, 38, 0.68)', '#F97316', '#FEF08A', 0.58);
    drawFlower(ctx, cx, cy + 8, 12, 210, 52, -t * 1.35, 'rgba(249, 115, 22, 0.78)', '#FDE047', '#FFFFFF', 0.58);
    drawPixelRing(ctx, cx, cy + 8, 130, 8, 8, '#FACC15', 0.58); // Qiankun Golden Hoop (乾坤圈)

    // Twin Spinning Wind-Fire Wheels (风火轮) on Figure-8 Orbit!
    for (const dir of [-1, 1]) {
      const u = t * 3.2 + (dir === 1 ? 0 : Math.PI);
      const wx = cx + Math.sin(u) * 355;
      const wy = cy - 10 + Math.sin(u * 2) * 125;
      drawGearWheel(ctx, wx, wy, 56, 22, 8, t * 14 * dir, '#F97316', '#FEF08A', 0.72);
      drawPixelRing(ctx, wx, wy, 68, 6, 6, '#EF4444', 0.72);
    }

    // Undulating Red-Silk Huntian Ling (混天绫) Ribbons Weaving Across Courtyard!
    for (let x = 20; x < W - 20; x += 14) {
      const yA = cy - 95 + Math.sin(x * 0.011 + t * 6.8) * 90;
      const yB = cy + 65 + Math.cos(x * 0.010 - t * 6.2) * 78;
      pxRect(ctx, x, yA, 16, 14, '#DC2626');
      pxRect(ctx, x, yA + 4, 16, 5, '#FDE047');
      pxRect(ctx, x, yB, 16, 12, '#EF4444');
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#F97316', 'rgba(239, 68, 68, 0.30)', t);
  }

  // 19. cn_laozi — 紫气东来·乾坤太极八卦阵: rolling violet auspicious clouds + rotating Yin-Yang Taiji disc + 8 golden I-Ching trigrams (乾坤震巽坎离艮兑)
  function render_cn_laozi(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(32, 16, 58, 0.50)', 'rgba(24, 12, 48, 0.56)', 'rgba(48, 22, 74, 0.44)');

    // Rolling Violet Auspicious Clouds (紫气东来 — Drifting from East/Right to West/Left!)
    for (let c = 0; c < 26; c++) {
      const cloudX = W - (((c * 149 + t * 135) % (W + 220)) - 110);
      const cloudY = 85 + ((c * 71) % Math.round(H * 0.38));
      drawPixelDisc(ctx, cloudX, cloudY, 46, 6, 'rgba(168, 85, 247, 0.38)', 0.65);
      drawPixelDisc(ctx, cloudX - 24, cloudY + 6, 34, 6, 'rgba(216, 180, 254, 0.44)', 0.65);
      pxRect(ctx, cloudX - 18, cloudY - 2, 36, 4, 'rgba(253, 224, 71, 0.48)');
    }

    // Outer Octagonal Bagua Compass Rings
    const baguaY = cy + 10;
    drawPolygon(ctx, cx, baguaY, 365, 8, t * 0.55, '#C084FC', 4, 0.58, 'rgba(30, 27, 75, 0.24)');
    drawPixelRing(ctx, cx, baguaY, 330, 10, 8, '#FDE047', 0.58);
    drawPixelRing(ctx, cx, baguaY, 225, 10, 6, '#D8B4FE', 0.58);

    // 8 Golden I-Ching Trigrams (乾坤震巽坎离艮兑)
    const trigramNames = ['乾', '兑', '离', '震', '巽', '坎', '艮', '坤'];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + t * 0.72;
      const gx = cx + Math.cos(a) * 282;
      const gy = baguaY + Math.sin(a) * 282 * 0.58;
      for (let bar = 0; bar < 3; bar++) {
        const broken = ((i >> bar) & 1) === 1;
        const by = gy - 14 + bar * 9;
        if (broken) {
          pxRect(ctx, gx - 18, by, 14, 5, '#FEF08A');
          pxRect(ctx, gx + 4, by, 14, 5, '#FEF08A');
        } else {
          pxRect(ctx, gx - 18, by, 36, 5, '#FEF08A');
        }
      }
      drawCalloutText(ctx, trigramNames[i], gx, gy + 22, 13, '#E9D5FF');
    }

    // Rotating Yin-Yang Taiji Disc (阴阳双鱼)
    const rot = t * 1.85;
    drawPixelDisc(ctx, cx, baguaY, 152, 8, '#1E1B4B', 0.58);
    drawPixelRing(ctx, cx, baguaY, 156, 8, 6, '#FDE047', 0.58);
    const yangX = cx + Math.cos(rot) * 72;
    const yangY = baguaY + Math.sin(rot) * 72 * 0.58;
    const yinX = cx - Math.cos(rot) * 72;
    const yinY = baguaY - Math.sin(rot) * 72 * 0.58;
    drawPixelDisc(ctx, yangX, yangY, 74, 6, '#FFFBEB', 0.58);
    drawPixelDisc(ctx, yinX, yinY, 74, 6, '#0F172A', 0.58);
    drawPixelDisc(ctx, yangX, yangY, 18, 4, '#0F172A', 0.58); // Yin eye in Yang
    drawPixelDisc(ctx, yinX, yinY, 18, 4, '#FFFBEB', 0.58); // Yang eye in Yin

    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#E9D5FF', 'rgba(168, 85, 247, 0.28)', t);
  }

  // 20. cn_libai — 青莲剑歌·明月二十四飞剑: luminous full moon reflected in jade wine ripples + 24 cyan-silver flying swords orbiting in lotus formation
  function render_cn_libai(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(8, 28, 46, 0.50)', 'rgba(6, 18, 38, 0.56)', 'rgba(10, 42, 54, 0.44)');

    // Luminous Full Moon in Sky + Shimmering Reflection in Jade Wine Ripples!
    const moonX = cx + 260;
    const moonY = 148;
    drawSoftGlow(ctx, moonX, moonY, 165, 'rgba(254, 249, 195, 0.52)', 'rgba(56, 189, 248, 0)', 1);
    drawPixelDisc(ctx, moonX, moonY, 88, 6, '#FEFCE8');
    drawPixelRing(ctx, moonX, moonY, 96, 8, 4, '#67E8F9');
    // Jade Wine Pond Ripples & Reflected Moon on Courtyard Floor
    for (let r = 1; r <= 5; r++) {
      const wr = ((t * 115 + r * 68) % 360) + 40;
      drawPixelRing(ctx, cx, cy + 16, wr, 10, 5, r % 2 === 0 ? '#2DD4BF' : '#67E8F9', 0.54);
    }
    drawFlower(ctx, cx, cy + 16, 8, 245, 58, t * 0.65, 'rgba(45, 212, 191, 0.34)', 'rgba(165, 243, 252, 0.45)', '#FEF08A', 0.54);

    // 24 Cyan-Silver Flying Swords Orbiting in Lotus Formation!
    for (let i = 0; i < 24; i++) {
      const ringLayer = i < 12 ? 0 : 1;
      const idxInLayer = i % 12;
      const a = (idxInLayer / 12) * TAU + t * (ringLayer === 0 ? 3.2 : -2.6);
      const rad = ringLayer === 0 ? 235 : 355;
      const sx = cx + Math.cos(a) * rad;
      const sy = cy - 12 + Math.sin(a) * rad * 0.56 + Math.sin(t * 5 + i) * 14;
      const swordAng = a + Math.PI / 2;
      const tipX = sx + Math.cos(swordAng) * 38;
      const tipY = sy + Math.sin(swordAng) * 38;
      const hiltX = sx - Math.cos(swordAng) * 18;
      const hiltY = sy - Math.sin(swordAng) * 18;
      drawBeam(ctx, hiltX, hiltY, tipX, tipY, 8, '#0EA5E9', '#A5F3FC', '#FFFFFF');
      pxRect(ctx, hiltX - 5, hiltY - 5, 10, 10, '#FACC15'); // Golden sword guard
    }
    drawCalloutText(ctx, '十步杀一人 · 青莲剑歌！', cx, cy - 225, 20, '#A5F3FC');
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#2DD4BF', 'rgba(45, 212, 191, 0.28)', t);
  }

  // 21. cn_zhongli — 天星·天动万象: dark amber sky fissure + colossal faceted Geo meteor descending diagonally -> petrification golden hexagonal shockwave grid
  function render_cn_zhongli(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(38, 22, 8, 0.52)', 'rgba(24, 12, 6, 0.60)', 'rgba(54, 32, 10, 0.46)');

    // Dark-Amber Sky Fissure (天星裂隙) in Upper Heavens
    const fissureX = cx + 280;
    const fissureY = 115;
    drawPolygon(ctx, fissureX, fissureY, 175, 8, t * 0.45, '#F59E0B', 4, 0.52, 'rgba(28, 16, 6, 0.72)');
    drawPolygon(ctx, fissureX, fissureY, 125, 4, -t * 0.65, '#FDE047', 3, 0.52);

    // Diagonal Descent of Colossal Faceted Geo Meteor (0–1.35s) -> Petrification Hex Shockwave Grid!
    const dropFrac = clamp(t / 1.35, 0, 1);
    const mx = lerp(fissureX, cx, dropFrac);
    const my = lerp(fissureY, cy - 16, dropFrac);

    if (dropFrac < 1) {
      // Blazing Geo Wake Trail
      drawBeam(ctx, fissureX, fissureY, mx, my, 96, 'rgba(180, 83, 9, 0.42)', 'rgba(245, 158, 11, 0.70)', '#FEF08A');
    }

    // Petrification Golden Hexagonal Shockwave Grid on Ground!
    const hexReach = dropFrac < 0.95 ? 180 : Math.min(620, 180 + (t - 1.25) * 440);
    for (let gx = cx - 540; gx <= cx + 540; gx += 90) {
      const shift = Math.abs(Math.round((gx - cx) / 90)) % 2 === 1 ? 30 : 0;
      for (let gy = cy - 240 + shift; gy <= cy + 250; gy += 60) {
        const d = Math.hypot(gx - cx, (gy - cy) * 1.55);
        if (d <= hexReach) {
          drawPolygon(ctx, gx, gy, 29, 6, 0, d > hexReach - 90 ? '#FEF08A' : 'rgba(245, 158, 11, 0.58)', 2.5, 0.62);
        }
      }
    }

    // Colossal Faceted Geo Meteor (Dark Basalt + Glowing Golden Lattice Lines!)
    const metR = dropFrac < 1 ? 124 : Math.max(76, 124 - (t - 1.35) * 10);
    drawPolygon(ctx, mx, my, metR, 8, t * 0.4, '#FDE047', 5, 0.92, '#451A03');
    drawPolygon(ctx, mx, my, metR * 0.72, 4, t * 0.4 + 0.4, '#F59E0B', 4, 0.92, '#78350F');
    drawStar(ctx, mx, my, metR * 0.92, metR * 0.28, 4, t * 0.4, '#FEF08A', '#D97706', 2);

    if (dropFrac >= 0.96) {
      // Rising Crystalline Geo Stele Pillars Around Crater
      for (let p = 0; p < 6; p++) {
        const pa = (p / 6) * TAU + 0.3;
        const px = cx + Math.cos(pa) * 320;
        const py = cy + Math.sin(pa) * 320 * 0.56;
        pxRect(ctx, px - 14, py - 68, 28, 72, '#78350F');
        pxRect(ctx, px - 6, py - 62, 12, 60, '#FACC15');
      }
      drawCalloutText(ctx, '天 动 万 象 · ORDER!', cx, cy - 215, 21, '#FDE047');
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#FDE047', 'rgba(217, 119, 6, 0.30)', t);
  }

  // 22. cn_luoxiaohei — 黑咻空间领域: ink-teal geometric spatial cubes folding in/out + dozens of blinking cute black 嘿咻 cat-spirit orbs orbiting
  function render_cn_luoxiaohei(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(8, 30, 36, 0.50)', 'rgba(6, 20, 28, 0.56)', 'rgba(12, 42, 46, 0.44)');

    // Ink-Teal Geometric Spatial Cubes Folding In & Out Across Courtyard!
    for (let c = 0; c < 14; c++) {
      const ca = (c / 14) * TAU + t * (c % 2 === 0 ? 0.65 : -0.55);
      const rad = 160 + (c % 3) * 135;
      const bx = cx + Math.cos(ca) * rad;
      const by = cy - 10 + Math.sin(ca) * rad * 0.58;
      const foldSz = 36 + Math.sin(t * 3.8 + c) * 14;
      drawPolygon(ctx, bx, by, foldSz, 6, t * 1.2 + c, '#2DD4BF', 2.5, 0.88, 'rgba(15, 23, 42, 0.52)');
      drawPolygon(ctx, bx, by, foldSz * 0.58, 4, -t * 1.5, '#A7F3D0', 2, 0.88);
    }
    drawPolygon(ctx, cx, cy + 6, 285, 6, t * 0.4, '#14B8A6', 4, 0.58);

    // 28 Blinking Cute Black "嘿咻" (Hei-Xiu) Cat-Spirit Orbs Orbiting!
    for (let h = 0; h < 28; h++) {
      const ha = (h / 28) * TAU + t * 1.65;
      const hr = 125 + (h % 4) * 92;
      const hx = cx + Math.cos(ha) * hr;
      const hy = cy - 16 + Math.sin(ha) * hr * 0.58 + Math.sin(t * 6 + h) * 12;
      // Little pointed cat ears + round jet-black Hei-Xiu body
      pxRect(ctx, hx - 14, hy - 20, 8, 8, '#09090B');
      pxRect(ctx, hx + 6, hy - 20, 8, 8, '#09090B');
      drawPixelDisc(ctx, hx, hy, 18, 3, '#09090B');
      drawPixelRing(ctx, hx, hy, 20, 5, 2, '#2DD4BF');
      // Blinking Big Mint-Green / Lemon Eyes!
      const blinking = Math.sin(t * 4.5 + h * 1.7) > 0.92;
      if (blinking) {
        pxRect(ctx, hx - 10, hy - 2, 7, 2, '#4ADE80');
        pxRect(ctx, hx + 3, hy - 2, 7, 2, '#4ADE80');
      } else {
        drawPixelDisc(ctx, hx - 7, hy - 2, 5, 2, h % 3 === 0 ? '#FDE047' : '#4ADE80');
        drawPixelDisc(ctx, hx + 7, hy - 2, 5, 2, h % 3 === 0 ? '#FDE047' : '#4ADE80');
        pxRect(ctx, hx - 8, hy - 3, 2, 3, '#09090B');
        pxRect(ctx, hx + 6, hy - 3, 2, 3, '#09090B');
      }
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#4ADE80', 'rgba(45, 212, 191, 0.28)', t);
  }

  // 23. cn_fengbaobao — 阿威十八式·炁体源流: cyan-white translucent Qi streams + spinning silver kitchen-shovel afterimages & bamboo leaf vortex
  function render_cn_fengbaobao(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(10, 34, 38, 0.48)', 'rgba(8, 24, 32, 0.54)', 'rgba(14, 44, 38, 0.42)');

    // Cyan-White Translucent Qi Streams (炁体源流) Spiraling from Center!
    drawSoftGlow(ctx, cx, cy - 8, 330, 'rgba(165, 243, 252, 0.36)', 'rgba(34, 211, 238, 0)', 0.62);
    for (let s = 0; s < 6; s++) {
      for (let k = 1; k <= 26; k++) {
        const u = k / 26;
        const qa = (s / 6) * TAU + u * 4.2 - t * 3.4;
        const qr = u * 420;
        const qx = cx + Math.cos(qa) * qr;
        const qy = cy + Math.sin(qa) * qr * 0.58;
        pxRect(ctx, qx - 6, qy - 6, 12, 12, k % 2 === 0 ? 'rgba(224, 242, 254, 0.72)' : 'rgba(34, 211, 238, 0.55)');
      }
    }

    // 12 Spinning Silver Kitchen-Shovel / Steel Spade Afterimages!
    for (let sh = 0; sh < 12; sh++) {
      const sa = (sh / 12) * TAU + t * 4.6;
      const sr = 215 + (sh % 2) * 95;
      const sx = cx + Math.cos(sa) * sr;
      const sy = cy - 14 + Math.sin(sa) * sr * 0.58;
      const spinA = t * 14 + sh;
      const hdx = Math.cos(spinA) * 28;
      const hdy = Math.sin(spinA) * 28;
      // Wooden handle + gleaming silver spade head
      drawBeam(ctx, sx - hdx, sy - hdy, sx + hdx, sy + hdy, 6, '#78350F', '#D97706', '#FEF3C7');
      pxRect(ctx, sx + hdx - 11, sy + hdy - 11, 22, 22, '#CBD5E1');
      pxRect(ctx, sx + hdx - 7, sy + hdy - 7, 14, 14, '#FFFFFF');
    }

    // Swirling Emerald Bamboo Leaf Vortex!
    for (let lf = 0; lf < 54; lf++) {
      const la = (lf / 54) * TAU * 2 + t * 2.8;
      const lr = 80 + ((lf * 37 + Math.round(t * 160)) % 480);
      const lx = cx + Math.cos(la) * lr;
      const ly = cy - 10 + Math.sin(la) * lr * 0.58;
      drawPetal(ctx, lx, ly, 20, 7, la + 1.2, lf % 2 === 0 ? '#34D399' : '#A7F3D0', '#ECFDF5');
    }
    drawCalloutText(ctx, '阿威十八式 · 炁体源流！', cx, cy - 220, 20, '#E0F2FE');
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#67E8F9', 'rgba(52, 211, 153, 0.28)', t);
  }

  // 24. cn_baili — 苦情巨树·转世续缘红线: towering glowing pink-gold Sacred Tree canopy + hundreds of glowing red fate-threads (红线) & golden fox-bells
  function render_cn_baili(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(46, 12, 28, 0.46)', 'rgba(36, 10, 26, 0.52)', 'rgba(58, 18, 32, 0.40)');

    // Towering Glowing Pink-Gold Tushan Sacred Bitter-Love Tree (苦情巨树)!
    const treeX = cx;
    const trunkTopY = 230;
    pxRect(ctx, treeX - 36, trunkTopY, 72, cy - trunkTopY + 10, 'rgba(92, 42, 28, 0.72)');
    pxRect(ctx, treeX - 18, trunkTopY + 12, 36, cy - trunkTopY, 'rgba(146, 64, 14, 0.58)');
    // Sprawling Luminous Pink-Gold Blossom Canopy
    const canopyBlobs = [
      [0, -90, 185], [-175, -55, 138], [175, -55, 138],
      [-310, -15, 105], [310, -15, 105], [-95, -135, 120], [95, -135, 120],
    ];
    for (let b = 0; b < canopyBlobs.length; b++) {
      const [ox, oy, br] = canopyBlobs[b];
      drawPixelDisc(ctx, treeX + ox, trunkTopY + oy, br, 10, b % 2 === 0 ? 'rgba(244, 114, 182, 0.56)' : 'rgba(251, 113, 133, 0.52)', 0.68);
      drawPixelDisc(ctx, treeX + ox, trunkTopY + oy - 8, br * 0.62, 8, 'rgba(254, 240, 138, 0.42)', 0.68);
    }

    // Glowing Red Fate-Threads (转世续缘红线) Draping & Weaving Across Courtyard!
    for (let th = 0; th < 28; th++) {
      const drapeX = cx - 460 + th * 34 + Math.sin(t * 2.4 + th) * 10;
      const drapeLen = 150 + (th % 5) * 48;
      pxRect(ctx, drapeX, trunkTopY - 20, 3, drapeLen, '#F43F5E');
      // Golden Fox-Bell (狐铃) at tip of every 3rd red thread!
      if (th % 3 === 0) {
        const bellY = trunkTopY - 20 + drapeLen;
        drawPixelDisc(ctx, drapeX + 1, bellY, 10, 3, '#FACC15');
        drawPixelRing(ctx, drapeX + 1, bellY, 16 + Math.sin(t * 5 + th) * 4, 4, 2, '#FEF08A');
      }
    }
    for (let w = 0; w < 3; w++) {
      for (let x = 40; x < W - 40; x += 16) {
        const ry = cy - 40 + w * 55 + Math.sin(x * 0.012 + t * 3.8 + w * 1.4) * 48;
        pxRect(ctx, x, ry, 18, 4, w === 1 ? '#FDE047' : '#E11D48');
      }
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#FDA4AF', 'rgba(244, 63, 94, 0.28)', t);
  }

  // 25. cn_weiwuxian — 陈情笛音·云深莲花灯海: moonlit Gusu water surface + 36 floating glowing pink-amber lotus lanterns + jade musical flute notes
  function render_cn_weiwuxian(rc) {
    const { ctx, W, H, cx, cy, fx, fy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(10, 22, 48, 0.50)', 'rgba(6, 14, 36, 0.56)', 'rgba(12, 36, 58, 0.44)');

    // Moonlit Gusu / Lotus Pier Water Ripples
    drawSoftGlow(ctx, cx - 280, 140, 150, 'rgba(224, 242, 254, 0.46)', 'rgba(56, 189, 248, 0)', 1);
    drawPixelDisc(ctx, cx - 280, 140, 74, 6, '#F8FAFC');
    for (let r = 1; r <= 4; r++) {
      drawPixelRing(ctx, cx, cy + 18, r * 115 + Math.sin(t * 3 + r) * 10, 10, 4, 'rgba(94, 234, 212, 0.45)', 0.54);
    }

    // Chenqing Black Bamboo Flute (陈情笛) + Crimson Tassel Emblem
    drawBeam(ctx, fx - 55, fy - 24, fx + 65, fy - 42, 8, '#09090B', '#1E293B', '#EF4444');
    pxRect(ctx, fx + 62, fy - 40, 6, 38 + Math.sin(t * 6) * 6, '#DC2626'); // Red tassel

    // 36 Floating Glowing Pink-Amber Lotus Lanterns (莲花灯海)!
    for (let i = 0; i < 36; i++) {
      const lx = 90 + ((i * 151 + Math.round(t * 36)) % (W - 180));
      const ly = Math.round(H * 0.30) + ((i * 89) % Math.round(H * 0.60));
      const bob = Math.sin(t * 2.6 + i) * 6;
      // Water reflection beneath lantern
      pxRect(ctx, lx - 12, ly + bob + 12, 24, 5, 'rgba(253, 224, 71, 0.35)');
      drawFlower(ctx, lx, ly + bob, 6, 18, 10, 0.2, '#F472B6', '#FBCFE8', '#FEF08A', 0.62);
      drawPixelDisc(ctx, lx, ly + bob - 2, 6, 2, '#FEF08A'); // Warm candle flame
    }

    // Soaring Jade & Crimson Musical Flute Notes!
    for (let n = 0; n < 18; n++) {
      const na = (n / 18) * TAU + t * 1.4;
      const nr = 110 + ((n * 41 + Math.round(t * 120)) % 340);
      const nx = fx + Math.cos(na) * nr;
      const ny = fy - 20 + Math.sin(na) * nr * 0.58;
      drawMusicNote(ctx, nx, ny, 3, n % 3 === 0 ? '#F87171' : '#5EEAD4', n % 2 === 0);
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#5EEAD4', 'rgba(244, 114, 182, 0.26)', t);
  }

  // 26. cn_yexiu — 千机伞·伏龙翔天: mechanical transforming silver-crimson Myriad Manifestations Umbrella + roaring golden-purple pixel dragon spiraling across screen
  function render_cn_yexiu(rc) {
    const { ctx, W, H, cx, cy, fy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(20, 14, 44, 0.52)', 'rgba(14, 10, 34, 0.58)', 'rgba(34, 16, 56, 0.46)');

    // Mechanical Transforming Silver-Crimson Myriad Manifestations Umbrella (千机伞)!
    const umbX = cx - 90;
    const umbY = fy;
    const ribOpen = 0.65 + 0.35 * Math.sin(t * 4.5);
    drawPolygon(ctx, umbX, umbY, 138 * ribOpen, 8, t * 2.8, '#EF4444', 4, 0.85, 'rgba(226, 232, 240, 0.22)');
    for (let r = 0; r < 8; r++) {
      const ra = (r / 8) * TAU + t * 2.8;
      drawBeam(ctx, umbX, umbY, umbX + Math.cos(ra) * 142 * ribOpen, umbY + Math.sin(ra) * 142 * ribOpen * 0.85, 7, '#DC2626', '#E2E8F0', '#FFFFFF');
    }
    // Battle-Lance Spear Tip Extending Forward from Umbrella Shaft!
    drawBeam(ctx, umbX - 60, umbY, umbX + 220, umbY - 12, 14, '#991B1B', '#E2E8F0', '#FEF08A');

    // Roaring Golden-Purple Pixel Dragon (伏龙翔天) Spiraling Across Screen!
    const segs = 46;
    let dHeadX = cx;
    let dHeadY = cy;
    for (let s = segs; s >= 0; s--) {
      const u = (s / segs);
      const dx = W * 0.14 + (1 - u) * W * 0.72;
      const dy = cy - 30 + Math.sin((1 - u) * TAU * 1.6 - t * 5.2) * 175;
      if (s === 0) {
        dHeadX = dx;
        dHeadY = dy;
      }
      const rad = Math.max(10, 34 - s * 0.45);
      drawPixelDisc(ctx, dx, dy, rad + 5, 6, '#6B21A8');
      drawPixelDisc(ctx, dx, dy, rad, 6, s % 2 === 0 ? '#A855F7' : '#FACC15');
      pxRect(ctx, dx - 6, dy - rad - 6, 12, 8, '#FDE047'); // Golden dorsal spine
    }
    // Roaring Dragon Head
    drawPixelDisc(ctx, dHeadX, dHeadY, 44, 6, '#7E22CE');
    drawStar(ctx, dHeadX + 10, dHeadY, 62, 26, 6, t * 3, '#FDE047', '#A855F7', 3);
    pxRect(ctx, dHeadX + 8, dHeadY - 12, 12, 8, '#FFFFFF');
    drawCalloutText(ctx, '千机伞 · 伏龙翔天！！', cx, cy + 220, 20, '#FDE047');
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#C084FC', 'rgba(250, 204, 21, 0.28)', t);
  }

  // 27. cn_zhugeliang — 奇门遁甲·七星祈风坛: glowing cyan Stone Sentinel Maze (八阵图) + Big Dipper 7-Star (北斗七星) sky lanterns & sweeping emerald East Wind gusts
  function render_cn_zhugeliang(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(8, 28, 48, 0.50)', 'rgba(6, 18, 40, 0.56)', 'rgba(10, 44, 48, 0.44)');

    // Glowing Cyan Stone Sentinel Maze (奇门遁甲·八阵图) on Ground!
    const altarY = cy + 12;
    drawPolygon(ctx, cx, altarY, 370, 8, t * 0.35, '#38BDF8', 4, 0.58, 'rgba(14, 116, 144, 0.18)');
    drawPolygon(ctx, cx, altarY, 265, 8, -t * 0.5, '#FDE047', 3, 0.58);
    const gates = ['休', '生', '伤', '杜', '景', '死', '惊', '开'];
    for (let g = 0; g < 8; g++) {
      const ga = (g / 8) * TAU + t * 0.35;
      const sx = cx + Math.cos(ga) * 320;
      const sy = altarY + Math.sin(ga) * 320 * 0.58;
      // Stone Sentinel Monolith + Gate Rune
      pxRect(ctx, sx - 16, sy - 38, 32, 46, '#1E293B');
      pxRect(ctx, sx - 12, sy - 34, 24, 38, '#0284C7');
      drawCalloutText(ctx, gates[g], sx, sy - 15, 14, '#FEF08A');
    }

    // Big Dipper 7-Star (北斗七星) Sky Lanterns Linked by Starlight!
    const dipper = [
      [-260, -210], [-165, -185], [-75, -145], [15, -120],
      [65, -55], [175, -42], [235, -118],
    ];
    for (let i = 0; i < dipper.length; i++) {
      const [ox, oy] = dipper[i];
      const lx = cx + ox;
      const ly = cy + oy + Math.sin(t * 3 + i) * 6;
      if (i < dipper.length - 1) {
        const [nx, ny] = dipper[i + 1];
        drawBeam(ctx, lx, ly, cx + nx, cy + ny + Math.sin(t * 3 + i + 1) * 6, 4, 'rgba(56, 189, 248, 0.45)', '#BAE6FD', '#FFFFFF');
      }
      drawSoftGlow(ctx, lx, ly, 44, 'rgba(254, 240, 138, 0.75)', 'rgba(245, 158, 11, 0)', 1);
      pxRect(ctx, lx - 12, ly - 15, 24, 30, '#F59E0B');
      pxRect(ctx, lx - 8, ly - 10, 16, 20, '#FEF9C3');
    }

    // Sweeping Emerald East Wind Gusts (借东风)!
    for (let w = 0; w < 5; w++) {
      for (let s = 0; s < 36; s++) {
        const wx = W - (((s * 62 + Math.round(t * 420) + w * 210) % (W + 120)));
        const wy = cy - 120 + w * 68 + Math.sin(wx * 0.01 + w) * 28;
        pxRect(ctx, wx, wy, 28, 5, s % 2 === 0 ? '#34D399' : '#A7F3D0');
      }
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#38BDF8', 'rgba(52, 211, 153, 0.28)', t);
  }

  // 28. cn_mulan — 巾帼破阵·烈火凤凰枪: crimson war-banner阵法 + soaring fiery golden-red Phoenix wings & sweeping silver spear arcs
  function render_cn_mulan(rc) {
    const { ctx, W, H, cx, cy, fy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(48, 14, 10, 0.50)', 'rgba(36, 10, 10, 0.56)', 'rgba(64, 22, 8, 0.44)');

    // Crimson War-Banner Formation (破阵旗海) Planted Around Courtyard!
    drawPixelRing(ctx, cx, cy + 12, 335, 10, 8, '#DC2626', 0.58);
    for (let b = 0; b < 8; b++) {
      const ba = (b / 8) * TAU;
      const bx = cx + Math.cos(ba) * 350;
      const by = cy + 12 + Math.sin(ba) * 350 * 0.58;
      pxRect(ctx, bx - 3, by - 92, 6, 96, '#F59E0B'); // Golden flagpole
      const flutter = Math.sin(t * 8 + b) * 8;
      pxRect(ctx, bx + 3, by - 88, 46 + flutter, 34, '#B91C1C');
      pxRect(ctx, bx + 3, by - 88, 46 + flutter, 5, '#FDE047');
    }

    // Soaring Fiery Golden-Red Phoenix Wings Unfurling!
    const wingBeat = Math.sin(t * 5.2) * 0.16;
    for (const side of [-1, 1]) {
      for (let f = 0; f < 9; f++) {
        const ang = side === 1 ? (-0.72 + f * 0.16 + wingBeat) : (Math.PI + 0.72 - f * 0.16 - wingBeat);
        const len = 245 - f * 16;
        drawPetal(ctx, cx + side * 24, fy - 8, len, 36, ang, f % 2 === 0 ? '#DC2626' : '#F97316', '#FEF08A');
      }
    }
    // Phoenix Crest above Mulan
    drawStar(ctx, cx, fy - 96, 42, 16, 5, 0, '#FEF08A', '#EF4444', 3);

    // Sweeping Silver-White Spear Crescent Arcs!
    for (let s = 0; s < 3; s++) {
      const rot = t * 6.4 + s * (TAU / 3);
      drawDashedRing(ctx, cx, fy, 195 + s * 38, 3, 0.42, 12, s === 0 ? '#FFFFFF' : '#E2E8F0', rot, 0.64);
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#F97316', 'rgba(220, 38, 38, 0.30)', t);
  }

  // 29. cn_baisuzhen — 西湖断桥·烟雨纸伞: misty emerald West Lake rain curtains + rotating painted oil-paper umbrella canopy & jade-white surging water dragon waves
  function render_cn_baisuzhen(rc) {
    const { ctx, W, H, cx, cy, fy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(8, 44, 48, 0.46)', 'rgba(6, 32, 42, 0.52)', 'rgba(12, 58, 56, 0.40)');

    // Misty Emerald West Lake Rain Curtains + Ground Raindrop Ripples!
    for (let r = 0; r < 68; r++) {
      const rx = ((r * 97 + Math.round(t * 60)) % W);
      const ry = ((r * 73 + Math.round(t * 420)) % H);
      drawBeam(ctx, rx, ry, rx - 8, ry + 28, 2, '#5EEAD4', '#CCFBF1', '#FFFFFF');
      if (r % 5 === 0) {
        drawPixelRing(ctx, rx, Math.max(cy - 120, ry), 18 + ((t * 45 + r * 7) % 26), 6, 2, 'rgba(153, 246, 228, 0.55)', 0.52);
      }
    }

    // Rotating Hand-Painted Oil-Paper Umbrella Canopy (西湖油纸伞)!
    const umbY = fy - 42;
    const umbR = 148;
    drawPixelDisc(ctx, cx, umbY, umbR, 6, 'rgba(255, 251, 235, 0.82)', 0.68);
    drawPixelRing(ctx, cx, umbY, umbR, 8, 6, '#0D9488', 0.68);
    for (let rib = 0; rib < 16; rib++) {
      const ra = (rib / 16) * TAU + t * 1.4;
      drawBeam(ctx, cx, umbY, cx + Math.cos(ra) * umbR, umbY + Math.sin(ra) * umbR * 0.68, 3, '#B45309', '#D97706', '#FEF3C7');
      if (rib % 4 === 0) {
        // Painted Pink Lotus Motif on Umbrella Silk
        drawFlower(ctx, cx + Math.cos(ra + 0.2) * 88, umbY + Math.sin(ra + 0.2) * 88 * 0.68, 5, 14, 8, ra, '#F472B6', '#FBCFE8', '#FDE047', 0.68);
      }
    }

    // Jade-White Surging Water Dragon Waves Across Courtyard!
    for (let x = 0; x < W; x += 18) {
      const wy = cy + 68 + Math.sin(x * 0.012 - t * 5.6) * 44;
      pxRect(ctx, x, wy, 20, 22, 'rgba(20, 184, 166, 0.62)');
      pxRect(ctx, x, wy - 6, 20, 8, '#F0FDFA'); // Jade-white wave crest foam
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#5EEAD4', 'rgba(20, 184, 166, 0.28)', t);
  }

  // 30. cn_change — 广寒月宫·桂花银河: giant pearlescent Harvest Moon + cascading golden osmanthus blossoms (金桂), silver celestial ribbons & leaping Jade Rabbits
  function render_cn_change(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(18, 14, 52, 0.48)', 'rgba(10, 8, 38, 0.56)', 'rgba(32, 20, 68, 0.42)');

    // Giant Pearlescent Harvest Moon (广寒月宫)!
    const moonX = cx;
    const moonY = 175;
    drawSoftGlow(ctx, moonX, moonY, 240, 'rgba(254, 249, 195, 0.52)', 'rgba(192, 132, 252, 0)', 1);
    drawPixelDisc(ctx, moonX, moonY, 124, 6, '#FEFCE8');
    drawPixelRing(ctx, moonX, moonY, 136, 8, 5, '#FDE047');
    // Subtle Moon Palace Eaves Silhouette inside Harvest Moon
    pxRect(ctx, moonX - 46, moonY + 12, 92, 8, 'rgba(217, 119, 6, 0.28)');
    pxRect(ctx, moonX - 32, moonY - 12, 64, 24, 'rgba(217, 119, 6, 0.22)');

    // Flowing Silver-Violet Celestial Ribbons (银河霓裳)
    for (let x = 40; x < W - 40; x += 16) {
      const sy = cy - 30 + Math.sin(x * 0.009 + t * 2.8) * 110;
      pxRect(ctx, x, sy, 18, 10, 'rgba(226, 232, 240, 0.55)');
      pxRect(ctx, x, sy + 12, 18, 6, 'rgba(192, 132, 252, 0.48)');
    }

    // 72 Cascading 4-Petaled Golden Osmanthus Blossoms (金桂)!
    for (let g = 0; g < 72; g++) {
      const gx = 60 + ((g * 137 + Math.round(Math.sin(t * 2 + g) * 30)) % (W - 120));
      const gy = ((g * 79 + Math.round(t * 115)) % (H - 60)) + 30;
      drawFlower(ctx, gx, gy, 4, 10, 6, t * 2 + g, '#FACC15', '#FEF08A', '#D97706', 1);
    }

    // 6 Leaping Snowy-White Jade Rabbits (玉兔) Bounding Along Moonbeam Arcs!
    for (let rb = 0; rb < 6; rb++) {
      const ra = (rb / 6) * TAU + t * 1.35;
      const rx = cx + Math.cos(ra) * 320;
      const leap = Math.abs(Math.sin(t * 5.2 + rb)) * 36;
      const ry = cy + 16 + Math.sin(ra) * 185 - leap;
      drawPixelDisc(ctx, rx, ry, 15, 3, '#FFFFFF'); // Body
      drawPixelDisc(ctx, rx + 11, ry - 8, 10, 3, '#FFFFFF'); // Head
      pxRect(ctx, rx + 8, ry - 26, 5, 14, '#FCE7F3'); // Long rabbit ear L
      pxRect(ctx, rx + 15, ry - 25, 5, 14, '#FCE7F3'); // Long rabbit ear R
      pxRect(ctx, rx + 16, ry - 10, 3, 3, '#EF4444'); // Ruby eye
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#FEF08A', 'rgba(192, 132, 252, 0.28)', t);
  }

  // 31. cn_blackcat — 黑猫警长·正义追击: navy-blue radar grid + sweeping dual red/blue police searchlights + crisp yellow-cyan laser beams & 5-pointed sheriff badges
  function render_cn_blackcat(rc) {
    const { ctx, W, H, cx, cy, fx, fy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(10, 22, 52, 0.52)', 'rgba(8, 16, 42, 0.58)', 'rgba(14, 28, 64, 0.46)');

    // Navy-Blue Tactical Radar Coordinate Grid + Rotating Radar Sweep
    for (let y = 60; y < H; y += 64) pxRect(ctx, 0, y, W, 2, 'rgba(56, 189, 248, 0.16)');
    for (let x = 80; x < W; x += 80) pxRect(ctx, x, 0, 2, H, 'rgba(56, 189, 248, 0.16)');
    drawPixelRing(ctx, cx, cy + 8, 290, 8, 6, '#38BDF8', 0.58);
    drawPixelRing(ctx, cx, cy + 8, 175, 8, 4, '#4ADE80', 0.58);
    const sweepA = t * 3.6;
    drawBeam(ctx, cx, cy + 8, cx + Math.cos(sweepA) * 290, cy + 8 + Math.sin(sweepA) * 290 * 0.58, 10, 'rgba(74, 222, 128, 0.35)', '#4ADE80', '#FFFFFF');

    // Sweeping Dual Red & Blue Police Searchlights!
    const swayL = Math.sin(t * 3.4) * 340;
    const swayR = Math.cos(t * 3.4) * 340;
    drawBeam(ctx, W * 0.18, 0, cx + swayL, H, 150, 'rgba(239, 68, 68, 0.28)', 'rgba(239, 68, 68, 0.18)', 'rgba(255, 255, 255, 0.12)');
    drawBeam(ctx, W * 0.82, 0, cx + swayR, H, 150, 'rgba(37, 99, 235, 0.30)', 'rgba(59, 130, 246, 0.20)', 'rgba(255, 255, 255, 0.12)');

    // Crisp Yellow-Cyan Laser Pistol Beams & 5-Pointed Golden Sheriff Badges!
    for (let k = 0; k < 5; k++) {
      const la = -0.6 + k * 0.3 + Math.sin(t * 6 + k) * 0.08;
      const tx = cx + Math.cos(la) * 440 * (k % 2 === 0 ? 1 : -1);
      const ty = cy - 80 + Math.sin(la) * 220;
      drawBeam(ctx, fx, fy, tx, ty, 10, '#06B6D4', '#FACC15', '#FFFFFF');
      // 5-Pointed Golden Sheriff Badge at Impact Target
      drawStar(ctx, tx, ty, 34, 15, 5, t * 2 + k, '#FACC15', '#FEF9C3', 3);
    }
    drawCalloutText(ctx, '请看下集 · 黑猫警长正义追击！', cx, cy - 225, 20, '#FACC15');
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#FACC15', 'rgba(56, 189, 248, 0.28)', t);
  }

  // 32. cn_huluwa — 七色神山·紫金宝葫芦: 7-color rainbow mountain prism aura + giant tilted purple-gold Calabash gourd (宝葫芦) inhaling/radiating rainbow vortex rings
  function render_cn_huluwa(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(28, 16, 48, 0.48)', 'rgba(20, 12, 42, 0.54)', 'rgba(38, 24, 52, 0.42)');

    const cols7 = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#06B6D4', '#3B82F6', '#A855F7'];
    // 7-Color Rainbow Sacred Mountain Peaks (七色神山) Glowing Behind Center!
    for (let m = 0; m < 7; m++) {
      const mx = cx - 330 + m * 110;
      const peakH = m === 3 ? 210 : (145 + (3 - Math.abs(3 - m)) * 18);
      drawPolygon(ctx, mx, cy - 40, peakH * 0.65, 3, -Math.PI / 2, cols7[m], 4, 1.25, 'rgba(15, 23, 42, 0.42)');
    }

    // Giant Tilted Purple-Gold Calabash Gourd (紫金宝葫芦) Hovering Overhead!
    const gx = cx;
    const gy = 185 + Math.sin(t * 3.5) * 10;
    // Upper small bulb + Lower large bulb + Golden waist sash
    drawPixelDisc(ctx, gx - 28, gy - 26, 42, 5, '#7E22CE');
    drawPixelDisc(ctx, gx + 18, gy + 22, 64, 6, '#6B21A8');
    drawPixelRing(ctx, gx + 18, gy + 22, 68, 6, 5, '#FACC15');
    pxRect(ctx, gx - 24, gy - 8, 48, 12, '#F59E0B'); // Golden gourd waist ribbon
    drawPixelDisc(ctx, gx - 54, gy - 52, 16, 4, '#FEF08A'); // Glowing gourd mouth!

    // Inhaling / Radiating 7-Color Rainbow Vortex Rings from Gourd Mouth to Courtyard!
    for (let r = 0; r < 7; r++) {
      const prog = ((t * 0.85 + r / 7) % 1);
      const rx = lerp(cx, gx - 54, prog);
      const ry = lerp(cy + 24, gy - 52, prog);
      const rad = lerp(340, 24, prog);
      drawPixelRing(ctx, rx, ry, rad, 8, 8, cols7[r], 0.60);
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#FACC15', 'rgba(168, 85, 247, 0.28)', t);
  }

  // ==========================================================================
  // 16 UNITED STATES (US) BESPOKE 1-OF-1 ULTIMATE RENDERERS
  // ==========================================================================

  // 33. us_ironman — Mark 85 House Party Protocol: Phase 1 JARVIS HUD hex lock -> Phase 2 6 orbiting Iron Legion drones firing converging beams into giant Unibeam column
  function render_us_ironman(rc) {
    const { ctx, W, H, cx, cy, fy, t, particles, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, t < 1.6 ? 'rgba(6, 18, 38, 0.54)' : 'rgba(4, 16, 36, 0.60)');

    // Hexagonal Nano-Shield Grid across Courtyard Floor
    const hexProgress = clamp(t / 1.35, 0, 1);
    const maxHexDist = 140 + hexProgress * 540;
    const hexStroke = t < 1.6 ? 'rgba(34, 211, 238, 0.45)' : 'rgba(245, 158, 11, 0.28)';
    for (let gx = cx - 504; gx <= cx + 504; gx += 84) {
      const rowShift = Math.abs(Math.round((gx - cx) / 84)) % 2 === 1 ? 28 : 0;
      for (let gy = cy - 224 + rowShift; gy <= cy + 224; gy += 56) {
        if (Math.hypot(gx - cx, (gy - cy) * 1.45) <= maxHexDist) {
          drawPolygon(ctx, gx, gy, 26, 6, 0, hexStroke, 2, 0.62);
        }
      }
    }

    // Rotating J.A.R.V.I.S. Golden-Cyan Holographic HUD Rings
    const hudScale = t < 1.6 ? (1.32 - 0.32 * (t / 1.6)) : 1.0;
    drawPixelRing(ctx, cx, cy, Math.round(136 * hudScale), 8, 8, '#22D3EE', 0.60);
    drawPixelRing(ctx, cx, cy, Math.round(228 * hudScale), 10, 6, '#F59E0B', 0.60);
    drawDashedRing(ctx, cx, cy, Math.round(325 * hudScale), 16, 0.55, 6, '#38BDF8', t * 1.4, 0.60);

    if (t < 1.6) {
      pxRect(ctx, cx - 280, fy, 560, 3, 'rgba(103, 232, 249, 0.72)');
      pxRect(ctx, cx, fy - 190, 3, 380, 'rgba(251, 191, 36, 0.72)');
      for (let dIdx = 0; dIdx < 6; dIdx++) {
        const da = (dIdx / 6) * TAU + t * 1.15;
        const dx = cx + Math.cos(da) * 390;
        const dy = cy - 24 + Math.sin(da) * 215;
        drawPixelRing(ctx, dx, dy, 28, 6, 4, '#F59E0B');
        pxRect(ctx, dx - 4, dy - 4, 8, 8, '#22D3EE');
      }
      drawCalloutText(ctx, `JARVIS TARGET LOCKED · MARK 85 [${Math.min(400, Math.round((t / 1.6) * 400))}%]`, cx, cy + 132, 18, '#FBBF24');
    } else {
      const p2 = clamp((t - 1.6) / 0.35, 0, 1);
      const nexusX = Math.min(W - 220, cx + 120);
      const nexusY = fy;
      const beamRightW = Math.max(120, (W - cx) * p2);
      const beamLeftW = Math.max(80, cx * p2 * 0.90);
      const bh = 116 + Math.sin(t * 32) * 14;

      // Colossal Multi-Core Unibeam Column
      pxRect(ctx, cx - beamLeftW, nexusY - bh * 0.64, beamLeftW + beamRightW, bh * 1.28, 'rgba(2, 132, 199, 0.50)');
      pxRect(ctx, cx - beamLeftW * 0.65, nexusY - bh * 0.45, beamLeftW * 0.65 + beamRightW, bh * 0.90, 'rgba(14, 165, 233, 0.84)');
      pxRect(ctx, cx - 20, nexusY - bh * 0.28, beamRightW + 20, bh * 0.56, '#67E8F9');
      pxRect(ctx, cx - 10, nexusY - bh * 0.16, beamRightW + 10, bh * 0.32, '#FFFFFF');

      // 6 Orbiting Iron Legion Drones Firing Converging Repulsor Beams!
      const orbitRx = Math.min(465, W * 0.37);
      const orbitRy = Math.min(240, H * 0.29);
      for (let dIdx = 0; dIdx < 6; dIdx++) {
        const da = (dIdx / 6) * TAU + (t - 1.6) * 1.75;
        const dx = cx + Math.cos(da) * orbitRx;
        const dy = cy - 28 + Math.sin(da) * orbitRy;
        drawBeam(ctx, dx, dy, nexusX, nexusY, 12, 'rgba(34, 211, 238, 0.55)', '#67E8F9', '#FFFFFF');
        const isSilver = dIdx % 3 === 2;
        pxRect(ctx, dx - 18, dy - 22, 36, 40, '#1E1B18');
        pxRect(ctx, dx - 14, dy - 18, 28, 32, isSilver ? '#64748B' : '#DC2626');
        pxRect(ctx, dx - 9, dy - 14, 18, 10, isSilver ? '#CBD5E1' : '#FBBF24');
        drawPixelDisc(ctx, dx, dy + 4, 7, 2, '#FFFFFF');
      }
      drawPixelDisc(ctx, nexusX, nexusY, 54, 6, '#38BDF8');
      drawPixelDisc(ctx, nexusX, nexusY, 30, 4, '#FFFFFF');
      for (let idx = 0; idx < particles.length; idx += 4) {
        const pt = particles[idx];
        const dist = 45 + (((t - 1.6) * 380 + idx * 23) % 580);
        pxRect(ctx, nexusX + Math.cos(pt.ang) * dist, nexusY + Math.sin(pt.ang) * dist * 0.65, 7, 7, idx % 8 === 0 ? '#FDE047' : '#FFFFFF');
      }
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#38BDF8', 'rgba(6, 182, 212, 0.30)', t);
  }

  // 34. us_terminator — T-800 Cyberdyne HUD: crimson infrared scanlines + targeting telemetry boxes + molten steel orange-red endoskeleton eye flare
  function render_us_terminator(rc) {
    const { ctx, W, H, cx, cy, fx, fy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(92, 10, 14, 0.52)', 'rgba(68, 6, 10, 0.58)', 'rgba(115, 22, 10, 0.46)');

    // Crimson Infrared CRT Scanlines & Sweeping Laser Scan Bar
    for (let y = 0; y < H; y += 36) {
      pxRect(ctx, 0, y, W, 3, 'rgba(252, 165, 165, 0.18)');
    }
    const scanY = Math.round((t * 390) % H);
    pxRect(ctx, 0, scanY - 6, W, 12, 'rgba(249, 115, 22, 0.45)');
    pxRect(ctx, 0, scanY - 2, W, 4, '#FEF08A');

    // Targeting Telemetry Boxes & Hex Dump Readouts
    const boxes = [
      [cx - 430, cy - 190, 210, 110, 'CYBERDYNE CSM-101'],
      [cx + 220, cy - 180, 220, 110, 'HASTA LA VISTA · LOCK'],
      [cx - 410, cy + 75, 210, 95, 'MOLTEN CORE: 1200°C'],
    ];
    for (let b = 0; b < boxes.length; b++) {
      const [bx, by, bw, bh, label] = boxes[b];
      pxRect(ctx, bx, by, bw, bh, 'rgba(24, 6, 8, 0.52)');
      pxRect(ctx, bx, by, bw, 3, '#FCA5A5');
      pxRect(ctx, bx, by + bh - 3, bw, 3, '#FCA5A5');
      drawCalloutText(ctx, label, bx + bw / 2, by + 24, 12, '#FEF08A');
      for (let bar = 0; bar < 4; bar++) {
        const wFill = 40 + ((Math.round(t * 90) + bar * 43 + b * 29) % (bw - 60));
        pxRect(ctx, bx + 16, by + 44 + bar * 13, wFill, 7, bar % 2 === 0 ? '#EF4444' : '#F97316');
      }
    }

    // Molten Steel Orange-Red T-800 Endoskeleton Optic Eye Flare!
    const eyeX = fx + 14;
    const eyeY = fy - 18;
    drawPixelRing(ctx, cx, cy - 10, 215, 8, 8, '#EF4444', 0.65);
    drawDashedRing(ctx, cx, cy - 10, 165, 12, 0.55, 6, '#F97316', -t * 1.6, 0.65);
    drawSoftGlow(ctx, eyeX, eyeY, 130, 'rgba(239, 68, 68, 0.88)', 'rgba(249, 115, 22, 0)', 1);
    // Anamorphic Horizontal & Vertical Molten Optic Flare
    pxRect(ctx, eyeX - 240, eyeY - 4, 480, 8, 'rgba(249, 115, 22, 0.85)');
    pxRect(ctx, eyeX - 140, eyeY - 2, 280, 4, '#FFFFFF');
    pxRect(ctx, eyeX - 3, eyeY - 120, 6, 240, 'rgba(239, 68, 68, 0.85)');
    drawStar(ctx, eyeX, eyeY, 52, 14, 4, t * 2, '#FEF08A', '#EF4444', 3);

    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#F97316', 'rgba(239, 68, 68, 0.30)', t);
  }

  // 35. us_bond007 — 007 Gunbarrel Overture: wandering white spotlight -> classic spiraling gunbarrel rifling grooves + golden tuxedo reticle
  function render_us_bond007(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(10, 14, 24, 0.58)');

    // Wandering White Spotlight (0–1.1s) -> Snapping to Center!
    let spotX = cx;
    const spotY = cy - 32;
    if (t < 1.1) {
      const p = t / 1.1;
      spotX = lerp(W * 0.18, cx, p);
      // Trailing classic 007 intro white dots
      for (let d = 0; d < 3; d++) {
        const dx = W * (0.10 + d * 0.08);
        if (dx < spotX - 90) {
          drawPixelDisc(ctx, dx, spotY, 26, 4, 'rgba(255, 255, 255, 0.42)');
        }
      }
    }

    // Crisp White-Champagne Spotlight Aperture + Golden Tuxedo Reticle!
    drawPixelDisc(ctx, spotX, spotY, 195, 8, 'rgba(254, 249, 195, 0.28)');
    drawPixelRing(ctx, spotX, spotY, 200, 8, 10, '#F59E0B');
    drawPixelRing(ctx, spotX, spotY, 216, 8, 5, '#E2E8F0');
    pxRect(ctx, spotX - 235, spotY - 1, 70, 3, '#FDE047');
    pxRect(ctx, spotX + 165, spotY - 1, 70, 3, '#FDE047');
    pxRect(ctx, spotX - 1, spotY - 235, 3, 70, '#FDE047');
    pxRect(ctx, spotX - 1, spotY + 165, 3, 70, '#FDE047');

    // Classic 10-Groove Spiraling Gunbarrel Rifling Grooves!
    for (let g = 0; g < 10; g++) {
      const baseA = (g / 10) * TAU + t * 0.55;
      for (let r = 212; r < 860; r += 20) {
        const spiralA = baseA + (r - 212) * 0.0042;
        const gx = spotX + Math.cos(spiralA) * r;
        const gy = spotY + Math.sin(spiralA) * r * 0.86;
        pxRect(ctx, gx - 6, gy - 6, 13, 13, g % 2 === 0 ? '#94A3B8' : '#F59E0B');
      }
    }

    // Translucent Crimson Overture Curtain Wash after Shot (t > 1.35s)
    if (t > 1.35) {
      const dropH = Math.min(H * 0.45, (t - 1.35) * 260);
      pxRect(ctx, 0, 0, W, dropH, 'rgba(185, 28, 28, 0.22)');
      drawCalloutText(ctx, 'BOND · JAMES BOND [007]', spotX, spotY - 228, 20, '#FDE047');
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#F59E0B', 'rgba(245, 158, 11, 0.28)', t);
  }

  // 36. us_indy — Raiders Golden Ark: glowing Mayan/Egyptian sun-temple concentric stone glyphs + cracking pixel bullwhip wave & golden Ark beams
  function render_us_indy(rc) {
    const { ctx, W, H, cx, cy, fx, fy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(44, 26, 8, 0.48)', 'rgba(34, 18, 6, 0.54)', 'rgba(62, 38, 10, 0.44)');

    // Glowing Mayan / Egyptian Sun-Temple Concentric Stone Glyphs!
    const templeY = cy + 10;
    const radii = [165, 265, 365];
    for (let rIdx = 0; rIdx < radii.length; rIdx++) {
      const rad = radii[rIdx];
      const dir = rIdx % 2 === 0 ? 1 : -1;
      drawPixelRing(ctx, cx, templeY, rad, 10, 10, rIdx === 1 ? '#D97706' : '#FACC15', 0.58);
      const glyphCount = 12 + rIdx * 4;
      for (let g = 0; g < glyphCount; g++) {
        const ga = (g / glyphCount) * TAU + t * 0.55 * dir;
        const gx = cx + Math.cos(ga) * (rad - 18);
        const gy = templeY + Math.sin(ga) * (rad - 18) * 0.58;
        pxRect(ctx, gx - 7, gy - 7, 14, 14, g % 2 === 0 ? '#FEF08A' : '#B45309');
      }
    }

    // Golden Ark of the Covenant Chest & Radiant Skyward Beams!
    const arkX = cx + 115;
    const arkY = cy - 28;
    for (let b = -2; b <= 2; b++) {
      drawBeam(ctx, arkX + b * 14, arkY - 20, arkX + b * 115, 0, 26, 'rgba(245, 158, 11, 0.28)', 'rgba(253, 224, 71, 0.52)', 'rgba(255, 255, 255, 0.65)');
    }
    pxRect(ctx, arkX - 38, arkY - 24, 76, 44, '#D97706');
    pxRect(ctx, arkX - 32, arkY - 18, 64, 32, '#FDE047');

    // Cracking Braided Leather-and-Gold Pixel Bullwhip Wave!
    let tipX = fx;
    let tipY = fy;
    for (let s = 0; s <= 46; s++) {
      const u = s / 46;
      const wx = fx - 40 + u * 520;
      const wy = fy + Math.sin(u * Math.PI * 2.5 - t * 15) * (78 * u);
      const sz = Math.max(5, Math.round(14 * (1 - u * 0.55)));
      pxRect(ctx, wx, wy, sz, sz, s > 40 ? '#FFFFFF' : (s % 2 === 0 ? '#92400E' : '#FACC15'));
      if (s === 46) {
        tipX = wx;
        tipY = wy;
      }
    }
    drawStar(ctx, tipX, tipY, 38, 12, 8, t * 8, '#FFFFFF', '#FDE047', 2); // Bullwhip sonic crack spark!
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#FDE047', 'rgba(217, 119, 6, 0.30)', t);
  }

  // 37. us_cap — Avengers Assemble: giant concentric red-white-blue Star-Spangled Vibranium Shield spinning & ricocheting between 5 star beacons with blue Mjolnir lightning
  function render_us_cap(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(12, 24, 54, 0.50)', 'rgba(8, 18, 44, 0.56)', 'rgba(24, 32, 68, 0.44)');

    // 5 Avengers Star Beacons Around Courtyard
    const beacons = [];
    for (let b = 0; b < 5; b++) {
      const ba = -Math.PI / 2 + (b / 5) * TAU;
      const bx = cx + Math.cos(ba) * 410;
      const by = cy - 10 + Math.sin(ba) * 245;
      beacons.push([bx, by]);
      drawPixelRing(ctx, bx, by, 44, 6, 5, '#60A5FA', 0.65);
      drawStar(ctx, bx, by, 26, 11, 5, 0, '#FFFFFF', '#DC2626', 2);
    }

    // Ricochet Path + Blue Worthy Mjolnir Lightning Arcs!
    const bounceOrder = [0, 2, 4, 1, 3, 0];
    const segF = (t * 2.9) % 5;
    const segI = Math.floor(segF);
    const segU = segF - segI;
    const [p0x, p0y] = beacons[bounceOrder[segI]];
    const [p1x, p1y] = beacons[bounceOrder[segI + 1]];
    const shX = lerp(p0x, p1x, segU);
    const shY = lerp(p0y, p1y, segU);
    drawBeam(ctx, p0x, p0y, shX, shY, 14, 'rgba(239, 68, 68, 0.45)', '#93C5FD', '#FFFFFF');

    // Center Avengers Seal + Mjolnir Lightning
    drawPixelRing(ctx, cx, cy + 8, 250, 10, 8, '#DC2626', 0.58);
    drawPixelRing(ctx, cx, cy + 8, 225, 10, 6, '#FFFFFF', 0.58);
    drawPixelRing(ctx, cx, cy + 8, 200, 10, 8, '#2563EB', 0.58);
    drawStar(ctx, cx, cy + 8, 125, 52, 5, t * 0.9, 'rgba(255, 255, 255, 0.25)', '#FFFFFF', 3, 0.58);
    for (let l = 0; l < 6; l++) {
      drawPixelLightningRay(ctx, shX, shY, (l / 6) * TAU + t * 6, 130, Math.floor(t * 16) + l, '#38BDF8', '#FFFFFF', 6);
    }

    // Giant Concentric Red-White-Blue Star-Spangled Vibranium Shield Spinning!
    drawPixelDisc(ctx, shX, shY, 64, 4, '#DC2626');
    drawPixelDisc(ctx, shX, shY, 50, 4, '#FFFFFF');
    drawPixelDisc(ctx, shX, shY, 36, 4, '#DC2626');
    drawPixelDisc(ctx, shX, shY, 22, 3, '#1D4ED8');
    drawStar(ctx, shX, shY, 20, 8, 5, t * 14, '#FFFFFF', '#93C5FD', 2);
    drawCalloutText(ctx, 'AVENGERS…… ASSEMBLE!!', cx, cy - 230, 21, '#FFFFFF');
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#60A5FA', 'rgba(220, 38, 38, 0.28)', t);
  }

  // 38. us_thor — Bifrost Stormbreaker: rainbow Bifrost bridge rune burn-in on ground + spinning Stormbreaker axe & 12 sky-to-ground electric cyan thunderbolts
  function render_us_thor(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(10, 20, 46, 0.52)', 'rgba(6, 12, 36, 0.58)', 'rgba(14, 30, 62, 0.46)');

    // Shimmering 7-Color Rainbow Bifrost Pillar + Seared Ground Rune Burn-In!
    const bifrostCols = [
      'rgba(239, 68, 68, 0.34)', 'rgba(249, 115, 22, 0.34)', 'rgba(250, 204, 21, 0.34)',
      'rgba(34, 197, 94, 0.34)', 'rgba(56, 189, 248, 0.38)', 'rgba(99, 102, 241, 0.34)', 'rgba(168, 85, 247, 0.34)',
    ];
    for (let i = 0; i < bifrostCols.length; i++) {
      pxRect(ctx, cx - 105 + i * 30, 0, 30, cy + 16, bifrostCols[i]);
    }
    // Bifrost Seared Nordic Knotwork Rune Mandala on Ground
    drawPixelRing(ctx, cx, cy + 12, 315, 8, 10, '#F59E0B', 0.56);
    drawPolygon(ctx, cx, cy + 12, 305, 8, t * 0.4, '#FEF08A', 3, 0.56);
    drawPolygon(ctx, cx, cy + 12, 225, 8, -t * 0.4 + 0.39, '#38BDF8', 3, 0.56);
    drawStar(ctx, cx, cy + 12, 295, 110, 8, 0, null, '#FDE047', 2.5, 0.56);

    // Spinning Stormbreaker Battle-Axe Overhead!
    const axeX = cx;
    const axeY = cy - 110;
    const axeAng = t * 11.5;
    const hx = Math.cos(axeAng) * 78;
    const hy = Math.sin(axeAng) * 78;
    drawBeam(ctx, axeX - hx, axeY - hy, axeX + hx, axeY + hy, 12, '#78350F', '#A16207', '#FDE68A'); // Groot handle
    // Broad Uru Crescent Axe Head + Hammer Back
    const perpX = -Math.sin(axeAng) * 46;
    const perpY = Math.cos(axeAng) * 46;
    drawPolygon(ctx, axeX + hx * 0.65 + perpX * 0.4, axeY + hy * 0.65 + perpY * 0.4, 48, 5, axeAng, '#FFFFFF', 3, 1, '#CBD5E1');
    pxRect(ctx, axeX + hx * 0.5 - perpX * 0.5 - 12, axeY + hy * 0.5 - perpY * 0.5 - 12, 24, 24, '#94A3B8');

    // 12 Sky-to-Ground Electric Cyan Thunderbolts!
    const seed = Math.floor(t * 18);
    for (let b = 0; b < 12; b++) {
      const ba = (b / 12) * TAU + t * 0.6;
      const tx = cx + Math.cos(ba) * (160 + (b % 3) * 125);
      const ty = cy + Math.sin(ba) * (95 + (b % 3) * 68);
      drawLightningSeg(ctx, tx + Math.sin(b) * 40, 0, tx, ty, seed + b * 11, '#0EA5E9', '#FFFFFF', 10, 26);
      drawPixelRing(ctx, tx, ty, 32, 6, 5, '#7DD3FC', 0.56);
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#38BDF8', 'rgba(56, 189, 248, 0.30)', t);
  }

  // 39. us_strange — Mirror Dimension & Portals: 5 fiery orange-gold Eldritch Sling-Ring spark portals + rotating kaleidoscopic emerald Eye of Agamotto mandala
  function render_us_strange(rc) {
    const { ctx, W, H, cx, cy, fy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(16, 14, 44, 0.48)', 'rgba(12, 10, 36, 0.54)', 'rgba(22, 20, 54, 0.42)');

    // Mirror Dimension Refracted Crystalline Shards Around Perimeter
    for (let m = 0; m < 10; m++) {
      const ma = (m / 10) * TAU - t * 0.3;
      const mx = cx + Math.cos(ma) * 490;
      const my = cy + Math.sin(ma) * 280;
      drawPolygon(ctx, mx, my, 68, 3, t * 0.8 + m, 'rgba(148, 163, 184, 0.42)', 2, 1, 'rgba(56, 189, 248, 0.08)');
    }

    // 5 Fiery Orange-Gold Eldritch Sling-Ring Spark Portals!
    for (let p = 0; p < 5; p++) {
      const pa = (p / 5) * TAU + t * 0.55;
      const px = cx + Math.cos(pa) * 355;
      const py = cy - 12 + Math.sin(pa) * 205;
      drawPixelDisc(ctx, px, py, 72, 6, 'rgba(15, 23, 42, 0.45)', 0.85);
      drawPixelRing(ctx, px, py, 76, 6, 8, '#F97316', 0.85);
      drawPixelRing(ctx, px, py, 84, 8, 5, '#FDE047', 0.85);
      // Tangential flying Sling-Ring sparks!
      for (let sp = 0; sp < 10; sp++) {
        const sa = (sp / 10) * TAU + t * 6.5;
        const sx = px + Math.cos(sa) * 78;
        const sy = py + Math.sin(sa) * 78 * 0.85;
        drawBeam(ctx, sx, sy, sx - Math.sin(sa) * 26, sy + Math.cos(sa) * 22, 4, '#EA580C', '#FACC15', '#FFFFFF');
      }
    }

    // Rotating Kaleidoscopic Emerald Eye of Agamotto Time-Stone Mandala!
    drawSoftGlow(ctx, cx, fy, 180, 'rgba(16, 185, 129, 0.44)', 'rgba(52, 211, 153, 0)', 0.85);
    drawPixelRing(ctx, cx, fy, 138, 6, 6, '#10B981', 0.85);
    drawPolygon(ctx, cx, fy, 128, 4, t * 1.4, '#4ADE80', 3, 0.85);
    drawPolygon(ctx, cx, fy, 128, 4, -t * 1.4 + Math.PI / 4, '#A7F3D0', 3, 0.85);
    drawPolygon(ctx, cx, fy, 82, 6, t * 2.1, '#ECFDF5', 2.5, 0.85);
    // Glowing Time Stone Eye Core
    drawPixelDisc(ctx, cx, fy, 26, 4, '#10B981', 0.62);
    drawPixelDisc(ctx, cx, fy, 12, 3, '#ECFDF5', 1);

    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#4ADE80', 'rgba(249, 115, 22, 0.28)', t);
  }

  // 40. us_wanda — Scarlet Chaos Hex: hexagonal Westview crimson reality boundary walls + orbiting glowing red Chaos Magic runes & Scarlet Witch crown sigil
  function render_us_wanda(rc) {
    const { ctx, W, H, cx, cy, fy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(48, 8, 24, 0.50)', 'rgba(36, 6, 18, 0.56)', 'rgba(64, 12, 32, 0.44)');

    // Hexagonal Westview Crimson Reality Boundary Walls + TV Static Glitch Ticks!
    for (let layer = 0; layer < 3; layer++) {
      const hr = 460 - layer * 52;
      drawPolygon(ctx, cx, cy, hr, 6, 0, layer === 0 ? '#E11D48' : 'rgba(251, 113, 133, 0.65)', layer === 0 ? 6 : 3, 0.60, layer === 0 ? 'rgba(159, 18, 57, 0.12)' : null);
    }
    for (let g = 0; g < 32; g++) {
      const ga = (g / 32) * TAU + t * 0.4;
      const gx = cx + Math.cos(ga) * 455;
      const gy = cy + Math.sin(ga) * 455 * 0.60;
      pxRect(ctx, gx - 12, gy - 3, 24, 6, g % 3 === 0 ? '#FFFFFF' : '#F43F5E'); // CMBR sitcom static glitch bar
    }

    // Orbiting Glowing Red Chaos Magic Runes & Wisps!
    const chaosRunes = ['ᛉ', 'ᛟ', 'ᛞ', 'ᚦ', 'ᚨ', 'ᛇ', 'ᚹ', 'ᛊ'];
    for (let r = 0; r < 8; r++) {
      const ra = (r / 8) * TAU - t * 1.35;
      const rx = cx + Math.cos(ra) * 245;
      const ry = cy - 6 + Math.sin(ra) * 245 * 0.58;
      drawSoftGlow(ctx, rx, ry, 52, 'rgba(225, 29, 72, 0.68)', 'rgba(225, 29, 72, 0)', 1);
      drawPolygon(ctx, rx, ry, 28, 6, t * 2 + r, '#FB7185', 2);
      drawCalloutText(ctx, chaosRunes[r], rx, ry, 20, '#FFE4E6');
    }

    // Iconic Glowing Scarlet Witch Twin-Peaked Crown Sigil Above Center!
    const crY = fy - 62;
    drawBeam(ctx, cx - 54, crY + 28, cx - 28, crY - 32, 10, '#9F1239', '#F43F5E', '#FFE4E6');
    drawBeam(ctx, cx - 28, crY - 32, cx, crY + 8, 10, '#9F1239', '#F43F5E', '#FFE4E6');
    drawBeam(ctx, cx, crY + 8, cx + 28, crY - 32, 10, '#9F1239', '#F43F5E', '#FFE4E6');
    drawBeam(ctx, cx + 28, crY - 32, cx + 54, crY + 28, 10, '#9F1239', '#F43F5E', '#FFE4E6');
    drawSparkle4(ctx, cx, crY - 8, 22, '#F43F5E', '#FFFFFF');

    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#FB7185', 'rgba(225, 29, 72, 0.30)', t);
  }

  // 41. us_judy — Zootopia Parade: flashing blue/red ZPD lightbars, giant carrot-pen soundwaves, paw-psicle icons & colorful Gazelle concert confetti
  function render_us_judy(rc) {
    const { ctx, W, H, cx, cy, fx, fy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(16, 30, 62, 0.44)', 'rgba(12, 24, 54, 0.50)', 'rgba(28, 38, 72, 0.38)');

    // Flashing Blue / Red ZPD Lightbars Across Top!
    const strobeFlip = Math.floor(t * 7) % 2 === 0;
    drawSoftGlow(ctx, cx - 260, 95, 220, strobeFlip ? 'rgba(37, 99, 235, 0.55)' : 'rgba(239, 68, 68, 0.55)', 'rgba(0,0,0,0)', 0.7);
    drawSoftGlow(ctx, cx + 260, 95, 220, strobeFlip ? 'rgba(239, 68, 68, 0.55)' : 'rgba(37, 99, 235, 0.55)', 'rgba(0,0,0,0)', 0.7);
    pxRect(ctx, cx - 160, 26, 150, 22, strobeFlip ? '#3B82F6' : '#EF4444');
    pxRect(ctx, cx + 10, 26, 150, 22, strobeFlip ? '#EF4444' : '#3B82F6');

    // Giant Carrot-Pen & Radiating Soundwaves!
    const penX = fx + 54;
    const penY = fy - 24;
    drawPolygon(ctx, penX, penY, 34, 3, Math.PI * 0.75, '#EA580C', 3, 1, '#F97316'); // Carrot body
    pxRect(ctx, penX + 16, penY - 28, 14, 14, '#22C55E'); // Green leafy top
    for (let sw = 1; sw <= 4; sw++) {
      const sr = ((t * 175 + sw * 90) % 420) + 40;
      drawDashedRing(ctx, penX, penY, sr, 12, 0.6, 6, sw % 2 === 0 ? '#F97316' : '#38BDF8', t, 0.58);
    }

    // 8 Orbiting Cherry-Red Paw-psicle (爪爪冰棍) Icons!
    for (let p = 0; p < 8; p++) {
      const pa = (p / 8) * TAU + t * 1.25;
      const px = cx + Math.cos(pa) * 305;
      const py = cy + 6 + Math.sin(pa) * 305 * 0.58;
      pxRect(ctx, px - 3, py + 8, 6, 18, '#FDE68A'); // Popsicle stick
      drawPixelDisc(ctx, px, py, 14, 3, '#F43F5E'); // Main paw pad
      for (const txOff of [-12, -4, 4, 12]) {
        drawPixelDisc(ctx, px + txOff, py - 14, 5, 2, '#FB7185'); // 4 cute toe beans!
      }
    }

    // 72 Colorful Gazelle Concert Confetti Pieces!
    const confCols = ['#F472B6', '#FACC15', '#38BDF8', '#4ADE80', '#C084FC'];
    for (let c = 0; c < 72; c++) {
      const kx = 50 + ((c * 131 + Math.round(Math.sin(t * 3 + c) * 24)) % (W - 100));
      const ky = ((c * 83 + Math.round(t * 155)) % (H - 40)) + 20;
      pxRect(ctx, kx, ky, 10, 6, confCols[c % confCols.length]);
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#38BDF8', 'rgba(249, 115, 22, 0.28)', t);
  }

  // 42. us_walle — Space Extinguisher Waltz: deep-space starfield + WALL·E & EVE twin white/blue swirling figure-8 thruster trails + glowing green boot-plant emblem
  function render_us_walle(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(8, 14, 38, 0.54)', 'rgba(4, 8, 28, 0.60)', 'rgba(14, 24, 54, 0.48)');

    // Deep-Space Starfield (84 Twinkling Multi-Tone Stars)
    for (let s = 0; s < 84; s++) {
      const sx = 40 + ((s * 149) % (W - 80));
      const sy = 30 + ((s * 79) % (H - 60));
      const twinkle = Math.sin(t * 4 + s) > 0.3 ? 5 : 3;
      pxRect(ctx, sx, sy, twinkle, twinkle, s % 4 === 0 ? '#BAE6FD' : (s % 3 === 0 ? '#FEF08A' : '#FFFFFF'));
    }

    // WALL·E (Puffy White Extinguisher Foam) & EVE (Sleek Cyan-Blue Plasma) Swirling Figure-8 Waltz!
    const trailSteps = 56;
    let walleX = cx;
    let walleY = cy;
    let eveX = cx;
    let eveY = cy;
    for (let i = 0; i <= trailSteps; i++) {
      const u = t * 2.2 - (trailSteps - i) * 0.048;
      const wx = cx + Math.sin(u) * 430;
      const wy = cy - 20 + Math.sin(u * 2) * 175;
      const ex = cx - Math.sin(u) * 430;
      const ey = cy - 20 - Math.sin(u * 2) * 175;
      const sz = Math.max(4, Math.round((i / trailSteps) * 18));
      // WALL·E puffy white fire-extinguisher foam puffs
      drawPixelDisc(ctx, wx, wy, sz, 4, 'rgba(248, 250, 252, 0.72)');
      // EVE sleek cyan-blue ion trail
      drawPixelDisc(ctx, ex, ey, sz * 0.85, 4, i > 44 ? '#FFFFFF' : '#38BDF8');
      if (i === trailSteps) {
        walleX = wx; walleY = wy;
        eveX = ex; eveY = ey;
      }
    }
    // WALL·E Amber Cube & EVE White Egg Silhouettes Dancing!
    pxRect(ctx, walleX - 14, walleY - 12, 28, 24, '#F59E0B');
    pxRect(ctx, walleX - 10, walleY - 18, 8, 7, '#94A3B8');
    pxRect(ctx, walleX + 2, walleY - 18, 8, 7, '#94A3B8');
    drawPixelDisc(ctx, eveX, eveY, 16, 3, '#FFFFFF', 1.25);
    pxRect(ctx, eveX - 8, eveY - 6, 6, 4, '#38BDF8');
    pxRect(ctx, eveX + 2, eveY - 6, 6, 4, '#38BDF8');

    // Glowing Green Boot-Plant Directive Emblem at Center!
    drawSoftGlow(ctx, cx, cy - 16, 110, 'rgba(74, 222, 128, 0.48)', 'rgba(34, 197, 94, 0)', 0.85);
    drawPixelRing(ctx, cx, cy - 16, 78, 6, 5, '#4ADE80', 0.68);
    pxRect(ctx, cx - 14, cy - 8, 22, 20, '#78350F'); // Old brown boot
    pxRect(ctx, cx - 14, cy + 4, 32, 10, '#78350F');
    pxRect(ctx, cx - 3, cy - 30, 5, 22, '#22C55E'); // Sprout stem
    drawPetal(ctx, cx - 2, cy - 28, 18, 10, -2.4, '#4ADE80', '#BBF7D0');
    drawPetal(ctx, cx + 2, cy - 28, 18, 10, -0.7, '#4ADE80', '#BBF7D0');

    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#38BDF8', 'rgba(74, 222, 128, 0.28)', t);
  }

  // 43. us_mia — City of Stars Twilight Waltz: purple-violet Griffith Observatory twilight sky + vintage streetlamp warm glow + swirling golden musical notes & stars
  function render_us_mia(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(59, 20, 100, 0.48)', 'rgba(30, 14, 68, 0.56)', 'rgba(126, 34, 206, 0.40)');

    // Distant Los Angeles / Griffith Horizon Sparkling City-Lights Grid
    for (let x = 60; x < W - 60; x += 28) {
      const cityY = Math.round(H * 0.24) + ((x * 13) % 24);
      pxRect(ctx, x, cityY, 6, 4, x % 56 === 0 ? '#FDE047' : 'rgba(254, 243, 199, 0.55)');
    }

    // Vintage Hollywood Wrought-Iron Streetlamp + Warm Golden Spotlight Cone!
    const lampX = cx - 145;
    const lampTopY = cy - 235;
    drawBeam(ctx, lampX, lampTopY + 18, cx, cy + 40, 220, 'rgba(253, 224, 71, 0.16)', 'rgba(254, 240, 138, 0.22)', 'rgba(255, 251, 235, 0.18)');
    pxRect(ctx, lampX - 5, lampTopY, 10, 255, '#1E1B18'); // Lamp post
    pxRect(ctx, lampX - 28, lampTopY, 56, 6, '#1E1B18'); // Crossbar
    drawSoftGlow(ctx, lampX - 24, lampTopY - 8, 48, 'rgba(254, 240, 138, 0.90)', 'rgba(250, 204, 21, 0)', 1);
    drawSoftGlow(ctx, lampX + 24, lampTopY - 8, 48, 'rgba(254, 240, 138, 0.90)', 'rgba(250, 204, 21, 0)', 1);
    drawPixelDisc(ctx, lampX - 24, lampTopY - 8, 13, 3, '#FEF9C3');
    drawPixelDisc(ctx, lampX + 24, lampTopY - 8, 13, 3, '#FEF9C3');

    // Swirling Golden Jazz Musical Notes & City of Stars Stardust!
    drawPixelRing(ctx, cx, cy + 14, 265, 10, 6, '#FDE047', 0.56);
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * TAU * 2 + t * 1.45;
      const rad = 75 + i * 10.5;
      const nx = cx + Math.cos(a) * rad;
      const ny = cy + Math.sin(a) * rad * 0.58 - Math.sin(t * 3 + i) * 14;
      if (i % 2 === 0) {
        drawMusicNote(ctx, nx, ny, 3, '#FDE047', i % 4 === 0);
      } else {
        drawSparkle4(ctx, nx, ny, 14, '#FACC15', '#FFFFFF');
      }
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#FDE047', 'rgba(192, 132, 252, 0.28)', t);
  }

  // 44. us_buzz — To Infinity and Beyond: Star Command emerald-purple hyperspace tunnel + expanding green/red wing-tip strobes & red wrist-laser beams
  function render_us_buzz(rc) {
    const { ctx, W, H, cx, cy, fx, fy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(18, 12, 52, 0.50)', 'rgba(12, 8, 40, 0.56)', 'rgba(24, 20, 64, 0.44)');

    // Star Command Emerald-Purple Hyperspace Warp Tunnel!
    for (let r = 0; r < 6; r++) {
      const rad = ((t * 240 + r * 95) % 580) + 45;
      drawPixelRing(ctx, cx, cy - 16, rad, 10, 8, r % 2 === 0 ? '#4ADE80' : '#A855F7', 0.64);
    }
    for (let st = 0; st < 32; st++) {
      const sa = (st / 32) * TAU;
      const r0 = 90 + ((st * 37 + Math.round(t * 340)) % 380);
      drawBeam(ctx, cx + Math.cos(sa) * r0, cy - 16 + Math.sin(sa) * r0 * 0.64, cx + Math.cos(sa) * (r0 + 55), cy - 16 + Math.sin(sa) * (r0 + 55) * 0.64, 4, '#A855F7', '#86EFAC', '#FFFFFF');
    }

    // Snap-Open Star Command Aerofoil Wings + Flashing Green/Red Wing-Tip Strobes!
    const wingSpan = Math.round(clamp(t / 0.35, 0.2, 1) * 215);
    // Left & Right Purple-White Jetpack Wings
    pxRect(ctx, fx - wingSpan, fy - 24, wingSpan - 24, 34, '#7E22CE');
    pxRect(ctx, fx - wingSpan, fy - 12, wingSpan - 24, 10, '#FFFFFF');
    pxRect(ctx, fx + 24, fy - 24, wingSpan - 24, 34, '#7E22CE');
    pxRect(ctx, fx + 24, fy - 12, wingSpan - 24, 10, '#FFFFFF');
    // Port Red Strobe (Left) & Starboard Green Strobe (Right)!
    const blink = Math.floor(t * 10) % 2 === 0;
    drawSoftGlow(ctx, fx - wingSpan, fy - 8, blink ? 65 : 32, 'rgba(239, 68, 68, 0.90)', 'rgba(239, 68, 68, 0)', 1);
    drawSoftGlow(ctx, fx + wingSpan, fy - 8, !blink ? 65 : 32, 'rgba(34, 197, 94, 0.90)', 'rgba(34, 197, 94, 0)', 1);
    drawPixelDisc(ctx, fx - wingSpan, fy - 8, 12, 3, '#EF4444');
    drawPixelDisc(ctx, fx + wingSpan, fy - 8, 12, 3, '#22C55E');

    // Crisp Ruby-Red Wrist-Laser Beams!
    for (let l = -1; l <= 1; l++) {
      const la = -0.22 + l * 0.24 + Math.sin(t * 7) * 0.06;
      drawBeam(ctx, fx + 22, fy, fx + Math.cos(la) * 620, fy + Math.sin(la) * 320, 10, 'rgba(239, 68, 68, 0.55)', '#EF4444', '#FEF08A');
    }
    drawCalloutText(ctx, 'TO INFINITY…… AND BEYOND!!', cx, cy - 225, 20, '#86EFAC');
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#4ADE80', 'rgba(168, 85, 247, 0.28)', t);
  }

  // 45. us_stitch — Hawaiian Ohana Plasma Party: turquoise-coral Hawaiian hibiscus surf waves + Stitch blue plasma bolts & floating vinyl records
  function render_us_stitch(rc) {
    const { ctx, W, H, cx, cy, fx, fy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(8, 44, 58, 0.46)', 'rgba(14, 34, 68, 0.52)', 'rgba(20, 68, 76, 0.40)');

    // Turquoise-Coral Hawaiian Surf Waves Across Courtyard!
    for (let w = 0; w < 3; w++) {
      for (let x = 0; x < W; x += 18) {
        const wy = cy + 20 + w * 48 + Math.sin(x * 0.013 + t * 5.2 + w) * 32;
        pxRect(ctx, x, wy, 20, 18, w % 2 === 0 ? 'rgba(6, 182, 212, 0.58)' : 'rgba(45, 212, 191, 0.54)');
        pxRect(ctx, x, wy - 5, 20, 6, '#F0FDFA');
      }
    }

    // Blooming Coral-Pink & Golden Hawaiian Hibiscus Flowers!
    for (let h = 0; h < 20; h++) {
      const hx = 90 + ((h * 149) % (W - 180));
      const hy = 90 + ((h * 97 + Math.round(t * 48)) % (H - 160));
      drawFlower(ctx, hx, hy, 5, 20, 12, t * 1.2 + h, h % 2 === 0 ? '#FB7185' : '#FACC15', '#FFE4E6', '#FEF08A', 0.85);
    }

    // 6 Floating Spinning Elvis Vinyl Records + Music Notes!
    for (let v = 0; v < 6; v++) {
      const va = (v / 6) * TAU + t * 1.1;
      const vx = cx + Math.cos(va) * 325;
      const vy = cy - 18 + Math.sin(va) * 185;
      drawPixelDisc(ctx, vx, vy, 30, 4, '#09090B', 0.78);
      drawPixelRing(ctx, vx, vy, 22, 5, 2, '#475569', 0.78);
      drawPixelDisc(ctx, vx, vy, 11, 3, v % 2 === 0 ? '#F97316' : '#EC4899', 0.78); // Vinyl center label
      drawPixelDisc(ctx, vx, vy, 3, 2, '#FFFFFF', 0.78);
      drawMusicNote(ctx, vx + 34, vy - 18, 3, '#FDE047', true);
    }

    // Experiment-626 Stitch Blue Plasma Bolts!
    const seed = Math.floor(t * 16);
    for (let p = 0; p < 8; p++) {
      drawPixelLightningRay(ctx, fx, fy, (p / 8) * TAU + t * 2.4, 275, seed + p * 9, '#38BDF8', '#E0F2FE', 8);
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#2DD4BF', 'rgba(251, 113, 133, 0.28)', t);
  }

  // 46. us_minion — Banana Fiesta: raining pixel bananas, blue-yellow goggle rings & booming yellow confetti fireworks
  function render_us_minion(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(24, 36, 64, 0.44)', 'rgba(18, 28, 56, 0.50)', 'rgba(48, 42, 14, 0.38)');

    // Blue-Yellow Minion Overalls & Silver Goggle Rings!
    drawPixelRing(ctx, cx, cy + 10, 290, 10, 10, '#2563EB', 0.58);
    drawPixelRing(ctx, cx, cy + 10, 245, 10, 8, '#FACC15', 0.58);
    // Twin Giant Minion Goggle Eyes Emblem above Center!
    const gogY = cy - 155;
    pxRect(ctx, cx - 96, gogY - 8, 192, 16, '#1E293B'); // Black goggle strap
    for (const gxOff of [-36, 36]) {
      drawPixelDisc(ctx, cx + gxOff, gogY, 36, 4, '#94A3B8'); // Silver goggle rim
      drawPixelDisc(ctx, cx + gxOff, gogY, 26, 4, '#FFFFFF'); // Sclera
      const lookX = Math.sin(t * 3.5) * 6;
      drawPixelDisc(ctx, cx + gxOff + lookX, gogY, 11, 3, '#78350F'); // Brown iris
      pxRect(ctx, cx + gxOff + lookX - 3, gogY - 3, 5, 5, '#09090B');
    }

    // 48 Raining Curved Yellow Pixel Bananas!
    for (let b = 0; b < 48; b++) {
      const bx = 60 + ((b * 137 + Math.round(Math.sin(t * 2.8 + b) * 26)) % (W - 120));
      const by = ((b * 79 + Math.round(t * 175)) % (H + 50)) - 25;
      // Curved pixel banana arc + brown stem tips
      pxRect(ctx, bx - 12, by, 24, 8, '#FACC15');
      pxRect(ctx, bx - 16, by - 6, 10, 8, '#FACC15');
      pxRect(ctx, bx + 8, by - 6, 10, 8, '#FEF08A');
      pxRect(ctx, bx - 18, by - 8, 4, 4, '#78350F');
      pxRect(ctx, bx + 16, by - 8, 4, 4, '#78350F');
    }

    // 5 Booming Yellow & Magenta Confetti Fireworks!
    for (let f = 0; f < 5; f++) {
      const fxPos = W * (0.18 + f * 0.16);
      const fyPos = 140 + (f % 2) * 85;
      const burstR = ((t * 165 + f * 64) % 135) + 20;
      drawDashedRing(ctx, fxPos, fyPos, burstR, 12, 0.35, 8, f % 2 === 0 ? '#FDE047' : '#38BDF8', t * 2 + f, 1);
    }
    drawCalloutText(ctx, 'BELLO!! BA-NA-NAAAA!! 🍌', cx, cy + 215, 20, '#FDE047');
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#FACC15', 'rgba(37, 99, 235, 0.28)', t);
  }

  // 47. us_grogu — This Is The Way · Force & Darksaber: swirling purple-teal Mandalorian nebula + crackle-edged black-and-white Darksaber slash & green Force levitation halo
  function render_us_grogu(rc) {
    const { ctx, W, H, cx, cy, fx, fy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(14, 24, 42, 0.50)', 'rgba(22, 14, 48, 0.56)', 'rgba(10, 38, 46, 0.44)');

    // Swirling Purple-Teal Mandalorian Nebula Clouds
    drawSoftGlow(ctx, cx - 180, cy - 80, 320, 'rgba(139, 92, 246, 0.32)', 'rgba(0,0,0,0)', 0.72);
    drawSoftGlow(ctx, cx + 190, cy - 40, 320, 'rgba(20, 184, 166, 0.32)', 'rgba(0,0,0,0)', 0.72);

    // Emerald-Green Force Levitation Halo + Floating Silver Shift-Knob Spheres!
    drawPixelRing(ctx, cx, cy + 8, 260 + Math.sin(t * 4) * 12, 8, 8, '#4ADE80', 0.58);
    drawDashedRing(ctx, cx, cy + 8, 175, 10, 0.6, 6, '#A7F3D0', -t * 1.4, 0.58);
    for (let k = 0; k < 6; k++) {
      const ka = (k / 6) * TAU + t * 1.5;
      const kx = cx + Math.cos(ka) * 235;
      const ky = cy - 18 + Math.sin(ka) * 135 + Math.sin(t * 4 + k) * 14;
      drawSoftGlow(ctx, kx, ky, 34, 'rgba(74, 222, 128, 0.55)', 'rgba(0,0,0,0)', 1);
      drawPixelDisc(ctx, kx, ky, 13, 3, '#CBD5E1'); // Grogu's favorite Razor Crest silver ball!
      drawPixelDisc(ctx, kx - 4, ky - 4, 5, 2, '#FFFFFF');
    }

    // Crackle-Edged Void-Black & Pure-White Mandalorian Darksaber Slash!
    const slashAng = -0.45 + Math.sin(t * 4.2) * 0.38;
    const hiltX = fx + 16;
    const hiltY = fy - 8;
    const tipX = hiltX + Math.cos(slashAng) * 380;
    const tipY = hiltY + Math.sin(slashAng) * 380;
    // Outer pure-white crackling plasma halo + pitch-black flat katana core!
    drawBeam(ctx, hiltX, hiltY, tipX, tipY, 30, 'rgba(255, 255, 255, 0.45)', '#FFFFFF', '#050507');
    drawLightningSeg(ctx, hiltX, hiltY, tipX, tipY, Math.floor(t * 22), '#FFFFFF', '#050507', 6, 12);
    pxRect(ctx, hiltX - 18, hiltY - 6, 26, 12, '#94A3B8'); // Beskar hilt

    drawCalloutText(ctx, 'THIS IS THE WAY.', cx, cy - 225, 20, '#E2E8F0');
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#4ADE80', 'rgba(255, 255, 255, 0.26)', t);
  }

  // 48. us_optimus — Matrix of Leadership: unfolding blue-silver Cybertronian gear/Autobot insignia + blazing cyan-gold Matrix of Leadership core rays
  function render_us_optimus(rc) {
    const { ctx, W, H, cx, cy, fy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(10, 22, 48, 0.52)', 'rgba(8, 16, 40, 0.58)', 'rgba(20, 28, 58, 0.46)');

    // Unfolding Blue-Silver Cybertronian Interlocking Gears on Ground!
    drawGearWheel(ctx, cx, cy + 12, 315, 210, 16, t * 0.75, '#3B82F6', '#CBD5E1', 0.58);
    drawGearWheel(ctx, cx, cy + 12, 185, 115, 12, -t * 1.15, '#EF4444', '#60A5FA', 0.58);
    // Geometric Autobot Crest Silhouette
    drawPolygon(ctx, cx, cy + 12, 145, 5, Math.PI, '#EF4444', 4, 0.58, 'rgba(30, 58, 138, 0.35)');

    // Blazing Cyan-Gold Matrix of Leadership Core & 16 Light Rays!
    const matY = fy - 26;
    for (let r = 0; r < 16; r++) {
      const ra = (r / 16) * TAU + t * 0.65;
      const len = r % 2 === 0 ? 480 : 310;
      drawBeam(ctx, cx, matY, cx + Math.cos(ra) * len, matY + Math.sin(ra) * len * 0.68, r % 2 === 0 ? 18 : 10, 'rgba(56, 189, 248, 0.28)', 'rgba(250, 204, 21, 0.48)', 'rgba(255, 255, 255, 0.80)');
    }
    // Opening Orange-Gold Matrix Casing Handles + Brilliant Cyan Crystal Core!
    const pullOpen = 48 + Math.sin(t * 4) * 10;
    pxRect(ctx, cx - pullOpen - 34, matY - 26, 34, 52, '#D97706');
    pxRect(ctx, cx + pullOpen, matY - 26, 34, 52, '#D97706');
    pxRect(ctx, cx - pullOpen, matY - 18, pullOpen * 2, 36, '#F59E0B');
    drawSoftGlow(ctx, cx, matY, 95, 'rgba(103, 232, 249, 0.92)', 'rgba(59, 130, 246, 0)', 1);
    drawPixelDisc(ctx, cx, matY, 34, 4, '#38BDF8');
    drawPixelDisc(ctx, cx, matY, 18, 3, '#FFFFFF');

    drawCalloutText(ctx, 'AUTOBOTS · LIGHT OUR DARKEST HOUR!!', cx, cy + 225, 19, '#67E8F9');
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#38BDF8', 'rgba(59, 130, 246, 0.30)', t);
  }

  // ==========================================================================
  // 4 SINGAPORE (SG) BESPOKE 1-OF-1 ULTIMATE RENDERERS
  // ==========================================================================

  // 49. sg_jjlin — 圣所万人紫海: sweeping violet concert laser beams, equalizer bars & 60 waving purple lightsticks (紫海)
  function render_sg_jjlin(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(28, 10, 58, 0.52)', 'rgba(18, 6, 44, 0.58)', 'rgba(46, 14, 76, 0.46)');

    // 7 Sweeping Royal-Violet & Magenta Sanctuary Concert Laser Beams!
    for (let b = 0; b < 7; b++) {
      const srcX = W * (0.14 + b * 0.12);
      const sway = Math.sin(t * 2.9 + b * 1.1) * 320;
      const outer = b % 2 === 0 ? 'rgba(168, 85, 247, 0.30)' : 'rgba(232, 121, 249, 0.28)';
      drawBeam(ctx, srcX, 0, srcX + sway, H, 88, outer, outer, 'rgba(255, 255, 255, 0.18)');
    }

    // Sanctuary Diamond Crest & 28-Band Audio Equalizer Spectrum Ring!
    drawPolygon(ctx, cx, cy - 120, 74, 4, 0, '#E879F9', 4, 1.25, 'rgba(107, 33, 168, 0.35)');
    drawCalloutText(ctx, 'SANCTUARY · 圣所紫海', cx, cy - 120, 14, '#F5D0FE');
    for (let eq = 0; eq < 28; eq++) {
      const ex = cx - 350 + eq * 26;
      const barH = 18 + Math.round(Math.abs(Math.sin(t * 11 + eq * 0.65)) * 68);
      pxRect(ctx, ex, cy + 28 - barH, 16, barH, eq % 2 === 0 ? '#A855F7' : '#E879F9');
      pxRect(ctx, ex, cy + 28 - barH - 5, 16, 4, '#FEF08A');
    }

    // 60 Synchronized Waving Purple Lightsticks (万人紫海)!
    for (let i = 0; i < 60; i++) {
      const lx = 70 + ((i * 97) % (W - 140));
      const ly = Math.round(H * 0.46) + ((i * 67) % Math.round(H * 0.46));
      const waveX = Math.round(Math.sin(t * 5.4 + (i % 6) * 0.35) * 14);
      drawSoftGlow(ctx, lx + waveX, ly, 24, 'rgba(192, 132, 252, 0.65)', 'rgba(0,0,0,0)', 1);
      pxRect(ctx, lx + waveX - 3, ly, 7, 24, i % 3 === 0 ? '#E879F9' : '#A855F7');
      pxRect(ctx, lx + waveX - 3, ly - 5, 7, 6, '#FFFFFF');
      pxRect(ctx, lx + waveX - 2, ly + 24, 5, 8, '#1E1B18'); // Lightstick handle
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#E879F9', 'rgba(168, 85, 247, 0.30)', t);
  }

  // 50. sg_merlion — 滨海湾七彩水幕: turquoise Marina Bay lagoon ripples + parabolic rainbow fountain water-jet arches & star sparkles
  function render_sg_merlion(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(6, 44, 56, 0.46)', 'rgba(8, 32, 52, 0.52)', 'rgba(12, 62, 68, 0.40)');

    // Turquoise Marina Bay Lagoon Concentric Water Ripples!
    for (let r = 1; r <= 5; r++) {
      const rad = ((t * 145 + r * 85) % 480) + 55;
      drawPixelRing(ctx, cx, cy + 18, rad, 10, 6, r % 2 === 0 ? '#2DD4BF' : '#67E8F9', 0.54);
    }

    // Parabolic 7-Color Rainbow Fountain Water-Jet Arches & Mist Spray!
    const rainbowCols = ['#EF4444', '#F97316', '#FDE047', '#22C55E', '#38BDF8', '#6366F1', '#C084FC'];
    for (let ci = 0; ci < rainbowCols.length; ci++) {
      const archH = 290 + ci * 18;
      for (let s = 0; s <= 64; s++) {
        const u = s / 64;
        const jx = cx - 480 + u * 960;
        const jy = cy + 30 - Math.sin(u * Math.PI) * archH + Math.sin(t * 14 + s * 0.5) * 4;
        pxRect(ctx, jx - 6, jy - 6, 13, 13, rainbowCols[ci]);
      }
    }
    // High-Pressure Merlion White Water-Jet Spout Stream
    for (let w = 0; w < 38; w++) {
      const u = ((w / 38 + t * 1.6) % 1);
      const wx = cx - 30 + u * 440;
      const wy = cy - 45 - Math.sin(u * Math.PI) * 195;
      drawPixelDisc(ctx, wx, wy, 12 + u * 10, 4, 'rgba(240, 253, 250, 0.82)');
    }

    // Shimmering Marina Bay Star Sparkles!
    for (let sp = 0; sp < 36; sp++) {
      const sx = 90 + ((sp * 139) % (W - 180));
      const sy = 70 + ((sp * 83 + Math.round(t * 60)) % (H - 140));
      drawSparkle4(ctx, sx, sy, 15, sp % 2 === 0 ? '#6EE7B7' : '#FDE047', '#FFFFFF');
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#6EE7B7', 'rgba(45, 212, 191, 0.28)', t);
  }

  // 51. sg_nyonya — 娘惹花砖万代兰: intricate pastel Peranakan geometric tile mandala + blooming magenta-orchid (Vanda Miss Joaquim) petals
  function render_sg_nyonya(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(10, 44, 44, 0.46)', 'rgba(12, 36, 42, 0.52)', 'rgba(24, 52, 48, 0.40)');

    // Intricate Pastel Peranakan Encaustic Geometric Tile Mandala!
    const tileCols = ['#2DD4BF', '#FB7185', '#FDE047', '#60A5FA', '#FFF8EA'];
    drawPolygon(ctx, cx, cy + 10, 365, 8, t * 0.35, '#FFF8EA', 4, 0.58, 'rgba(20, 184, 166, 0.16)');
    drawPolygon(ctx, cx, cy + 10, 275, 8, -t * 0.45 + 0.39, '#FDE047', 3, 0.58);
    for (let ring = 1; ring <= 4; ring++) {
      const rad = ring * 84;
      const n = ring * 8;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + t * (ring % 2 === 0 ? 0.65 : -0.65);
        const tx = cx + Math.cos(a) * rad;
        const ty = cy + 10 + Math.sin(a) * rad * 0.58;
        drawPolygon(ctx, tx, ty, 20, 4, a + Math.PI / 4, '#FFF8EA', 2, 0.68, tileCols[(i + ring) % tileCols.length]);
        pxRect(ctx, tx - 4, ty - 4, 8, 8, '#FFF8EA');
      }
    }

    // Blooming Magenta-Orchid (Vanda Miss Joaquim · 卓锦万代兰) Blossoms & Drifting Petals!
    for (let o = 0; o < 12; o++) {
      const oa = (o / 12) * TAU + t * 0.85;
      const ox = cx + Math.cos(oa) * 320;
      const oy = cy + 4 + Math.sin(oa) * 320 * 0.58;
      drawFlower(ctx, ox, oy, 5, 24, 14, oa + t, '#D946EF', '#F5D0FE', '#FACC15', 0.82);
    }
    for (let p = 0; p < 40; p++) {
      const px = 80 + ((p * 131 + Math.round(Math.sin(t * 2 + p) * 28)) % (W - 160));
      const py = ((p * 79 + Math.round(t * 95)) % (H - 80)) + 40;
      drawPetal(ctx, px, py, 16, 10, t * 2 + p, p % 2 === 0 ? '#E879F9' : '#FB7185', '#FDF4FF');
    }
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#2DD4BF', 'rgba(217, 70, 239, 0.28)', t);
  }

  // 52. sg_kopiuncle — 双壶黄金拉茶天际弧: warm kopitiam mosaic aura + twin golden teapots pouring a steaming amber-gold Teh Tarik parabolic rainbow arc
  function render_sg_kopiuncle(rc) {
    const { ctx, W, H, cx, cy, t, player, courtyardPeers } = rc;
    drawBackdropTint(ctx, W, H, 'rgba(46, 26, 10, 0.46)', 'rgba(38, 20, 8, 0.52)', 'rgba(58, 34, 12, 0.40)');

    // Warm Nanyang Kopitiam Mosaic Floor Ring & Vintage Green-Rim Porcelain Cups!
    drawPixelRing(ctx, cx, cy + 12, 310, 10, 10, '#FDE68A', 0.58);
    drawDashedRing(ctx, cx, cy + 12, 245, 20, 0.55, 8, '#10B981', t * 0.65, 0.58);
    drawPixelRing(ctx, cx, cy + 12, 175, 10, 8, '#D97706', 0.58);

    // Twin Golden Long-Spouted Kopitiam Teapots (双壶) on Left & Right!
    const potLX = cx - 390;
    const potRX = cx + 390;
    const potY = cy - 10 + Math.sin(t * 4.5) * 12;
    for (const [px, dir] of [[potLX, 1], [potRX, -1]]) {
      // Brass conical teapot body + handle + pouring spout
      pxRect(ctx, px - 28, potY - 34, 56, 68, '#D97706');
      pxRect(ctx, px - 20, potY - 28, 40, 54, '#FBBF24');
      drawPixelRing(ctx, px - dir * 32, potY, 18, 4, 5, '#F59E0B'); // Handle
      drawBeam(ctx, px + dir * 24, potY + 6, px + dir * 64, potY - 32, 10, '#B45309', '#F59E0B', '#FEF08A'); // Spout
    }

    // Steaming Amber-Gold Teh Tarik Parabolic Rainbow Arc Pouring High Overhead!
    const shimmerCols = ['#92400E', '#B45309', '#D97706', '#F59E0B', '#FDE68A'];
    for (let i = 0; i <= 76; i++) {
      const frac = i / 76;
      const sx = lerp(potLX + 58, potRX - 58, frac);
      const arc = Math.sin(frac * Math.PI) * 355;
      const sy = potY - 28 - arc + Math.sin(t * 15 + i * 0.4) * 7;
      pxRect(ctx, sx - 12, sy - 14, 24, 28, shimmerCols[i % shimmerCols.length]);
      pxRect(ctx, sx - 6, sy - 10, 12, 18, '#FEF3C7'); // Frothy pulled-tea silk ribbon
      // Rising aromatic steam curls along the Teh Tarik arc!
      if (i % 7 === 0) {
        const steamRise = ((t * 55 + i * 9) % 52);
        drawPixelDisc(ctx, sx + Math.sin(t * 4 + i) * 8, sy - 22 - steamRise, 10, 3, 'rgba(255, 251, 235, 0.52)');
      }
    }
    drawCalloutText(ctx, 'TEH TARIK HUAT AH · 黄金拉茶天际弧！', cx, cy + 218, 19, '#FDE68A');
    drawMultiplayerVisibilityHalos(ctx, W, H, player, courtyardPeers, '#FEF08A', 'rgba(217, 119, 6, 0.30)', t);
  }

  // ==========================================================================
  // 52/52 UNIQUE VFX PROFILES REGISTRY (ZERO DUPLICATE CONFIGS OR RENDERERS!)
  // ==========================================================================
  function defProfile(id, wing, signature, nameZh, nameEn, backdropTint, palette, haloRing, haloCore, motifs, render) {
    return Object.freeze({
      id,
      wing,
      signature,
      primarySignature: signature,
      nameZh,
      nameEn,
      backdropTint,
      primaryColor: palette[0],
      secondaryColor: palette[1],
      accentColor: palette[2],
      palette: Object.freeze(palette.slice()),
      haloRing,
      haloCore,
      motifs: Object.freeze(motifs.slice()),
      render,
    });
  }

  const VFX_PROFILES_52 = Object.freeze({
    // --- JP (16) ---
    jp_gojo: defProfile('jp_gojo', 'jp', 'sig_jp_gojo_infinite_void_v331', '无量空处', 'Infinite Void', 'rgba(4, 8, 26, 0.58)', ['#38BDF8', '#04081A', '#818CF8', '#FFFFFF'], '#38BDF8', 'rgba(56, 189, 248, 0.28)', ['singularity_phase1', 'cosmic_neural_starfield', 'six_eyes_horizon'], render_jp_gojo),
    jp_jotaro: defProfile('jp_jotaro', 'jp', 'sig_jp_jotaro_star_platinum_world_v331', '白金之星·世界', 'Star Platinum: The World', 'rgba(26, 14, 58, 0.56)', ['#A855F7', '#FDE047', '#2DD4BF', '#7E22CE'], '#2DD4BF', 'rgba(168, 85, 247, 0.28)', ['negative_flash', 'roman_clockface', 'frozen_gears', 'ora_fist_barrage'], render_jp_jotaro),
    jp_naruto: defProfile('jp_naruto', 'jp', 'sig_jp_naruto_wind_rasenshuriken_v331', '风遁·螺旋手里剑', 'Wind Style: Rasenshuriken', 'rgba(10, 24, 44, 0.54)', ['#F97316', '#38BDF8', '#FDE047', '#E0F2FE'], '#FDE047', 'rgba(56, 189, 248, 0.28)', ['kurama_chakra_tails', 'four_blade_rasenshuriken', 'wind_chakra_needles'], render_jp_naruto),
    jp_luffy: defProfile('jp_luffy', 'jp', 'sig_jp_luffy_gear5_sun_nika_v331', '五档·太阳神尼卡', 'Gear 5: Sun God Nika', 'rgba(38, 16, 64, 0.52)', ['#FFFFFF', '#A855F7', '#EF4444', '#FDE047'], '#FFFFFF', 'rgba(254, 240, 138, 0.30)', ['cartoon_steam_clouds', 'haki_lightning', 'bajrang_fist_shadow', 'liberation_drums'], render_jp_luffy),
    jp_tanjiro: defProfile('jp_tanjiro', 'jp', 'sig_jp_tanjiro_hinokami_dragon_v331', '火之神神乐·碧罗之天', 'Hinokami Kagura: Clear Blue Sky', 'rgba(44, 12, 8, 0.50)', ['#EA580C', '#DC2626', '#FEF08A', '#38BDF8'], '#FEF08A', 'rgba(249, 115, 22, 0.30)', ['sun_breathing_flame_dragon', 'nichirin_wheel_arc', 'clear_blue_edge'], render_jp_tanjiro),
    jp_frieren: defProfile('jp_frieren', 'jp', 'sig_jp_frieren_moonweed_zoltraak_v331', '花畑を出す魔法 & ゾルトラーク', 'Blue-Moonweed Field & Zoltraak', 'rgba(12, 28, 56, 0.44)', ['#60A5FA', '#FFFFFF', '#FDE047', '#93C5FD'], '#93C5FD', 'rgba(96, 165, 250, 0.26)', ['blue_moonweed_field', 'hex_zoltraak_staves', 'zoltraak_beam'], render_jp_frieren),
    jp_anya: defProfile('jp_anya', 'jp', 'sig_jp_anya_waku_peanut_stella_v331', 'わくわく☆ピーナッツ星雨', 'Waku-Waku Peanut & Stella Rain', 'rgba(58, 18, 46, 0.44)', ['#F9A8D4', '#FACC15', '#D97706', '#FFFFFF'], '#F9A8D4', 'rgba(250, 204, 21, 0.28)', ['telepathy_pink_waves', 'golden_peanuts', 'imperial_stella_stars', 'sparkle_shockwaves'], render_jp_anya),
    jp_kaguya: defProfile('jp_kaguya', 'jp', 'sig_jp_kaguya_shuichiin_mindgame_v331', 'お可愛いこと·恋爱头脑战', 'Love Is War: Shuichiin Stage', 'rgba(52, 8, 22, 0.50)', ['#DC2626', '#FBBF24', '#FB7185', '#FFF1F2'], '#FDA4AF', 'rgba(225, 29, 72, 0.28)', ['shuichiin_stage_curtains', 'golden_folding_fan', 'heart_sniper_crosshairs', 'love_letters'], render_jp_kaguya),
    jp_marin: defProfile('jp_marin', 'jp', 'sig_jp_marin_cosplay_runway_v331', '闪耀Cosplay聚光灯', 'Dazzling Cosplay Prism Runway', 'rgba(36, 10, 50, 0.48)', ['#EC4899', '#67E8F9', '#C084FC', '#FDE047'], '#F472B6', 'rgba(236, 72, 153, 0.28)', ['prism_spotlights', 'dslr_viewfinder_flashes', 'neon_lace_hearts', 'runway_stars'], render_jp_marin),
    jp_mitsuha: defProfile('jp_mitsuha', 'jp', 'sig_jp_mitsuha_katawaredoki_comet_v331', '黄昏之时·结绳彗星', 'Kataware-doki Kumihimo Comet', 'rgba(76, 29, 105, 0.46)', ['#38BDF8', '#F472B6', '#EF4444', '#FDE047'], '#7DD3FC', 'rgba(244, 114, 182, 0.28)', ['katawaredoki_sky', 'splitting_tiamat_comet', 'kumihimo_braided_cord'], render_jp_mitsuha),
    jp_mikasa: defProfile('jp_mikasa', 'jp', 'sig_jp_mikasa_odm_thunderspear_v331', '立体机动·雷枪斩击风暴', 'ODM Twin-Blade & Thunder Spear', 'rgba(12, 24, 34, 0.52)', ['#E2E8F0', '#10B981', '#F97316', '#DC2626'], '#34D399', 'rgba(249, 115, 22, 0.28)', ['odm_steel_cables', 'silver_x_slashes', 'thunder_spear_blasts'], render_jp_mikasa),
    jp_goku: defProfile('jp_goku', 'jp', 'sig_jp_goku_ultra_kamehameha_v331', '自在极意·龟派气功波', 'Ultra Instinct Kamehameha', 'rgba(8, 18, 48, 0.54)', ['#38BDF8', '#E2E8F0', '#BAE6FD', '#2563EB'], '#E2E8F0', 'rgba(56, 189, 248, 0.30)', ['ultra_instinct_galaxy', 'multi_core_kamehameha', 'crater_shockwaves'], render_jp_goku),
    jp_conan: defProfile('jp_conan', 'jp', 'sig_jp_conan_watch_pentagram_kick_v331', '真相只有一个', 'One Truth: Stun-Watch & Pentagram Kick', 'rgba(8, 24, 54, 0.52)', ['#22D3EE', '#4ADE80', '#38BDF8', '#FEF08A'], '#22D3EE', 'rgba(56, 189, 248, 0.28)', ['anesthetic_watch_crosshair', 'lightning_soccer_ball', 'pentagram_ricochet'], render_jp_conan),
    jp_doraemon: defProfile('jp_doraemon', 'jp', 'sig_jp_doraemon_4d_anywhere_door_v331', '四次元百宝袋·任意门', '4D Pocket & Anywhere Door', 'rgba(12, 38, 78, 0.46)', ['#F472B6', '#38BDF8', '#FACC15', '#EF4444'], '#38BDF8', 'rgba(244, 114, 182, 0.28)', ['pink_anywhere_door', 'takecopter', 'time_kerchief', 'memory_bread', 'collar_bells'], render_jp_doraemon),
    jp_sakura: defProfile('jp_sakura', 'jp', 'sig_jp_sakura_star_seal_wings_v331', '封印解除·樱花星杖魔阵', 'Release: Sakura Star Seal & Wings', 'rgba(48, 14, 38, 0.46)', ['#FB7185', '#FDE047', '#FFFFFF', '#F9A8D4'], '#F9A8D4', 'rgba(251, 113, 133, 0.28)', ['double_clow_star_seal', 'white_angel_wings', 'eighty_petal_sakura_storm'], render_jp_sakura),
    jp_pikachu: defProfile('jp_pikachu', 'jp', 'sig_jp_pikachu_10m_volt_rainbow_v331', '千万伏特·黄金雷霆', '10,000,000 Volt Thunderbolt', 'rgba(18, 16, 52, 0.50)', ['#FDE047', '#EF4444', '#38BDF8', '#D946EF'], '#FDE047', 'rgba(250, 204, 21, 0.30)', ['red_cheek_sparks', 'seven_color_volt_arcs', 'golden_sky_bolts'], render_jp_pikachu),

    // --- CN (16) ---
    cn_wukong: defProfile('cn_wukong', 'cn', 'sig_cn_wukong_ruyi_jingu_bang_v331', '如意金箍棒定海', 'Ruyi Jingu Bang Heaven Pillar', 'rgba(42, 18, 6, 0.48)', ['#B91C1C', '#F59E0B', '#FEF08A', '#EF4444'], '#FDE047', 'rgba(245, 158, 11, 0.30)', ['golden_somersault_clouds', 'colossal_ruyi_pillar', 'seismic_rings'], render_cn_wukong),
    cn_nezha: defProfile('cn_nezha', 'cn', 'sig_cn_nezha_crimson_lotus_wheels_v331', '三头六臂·红莲混天绫', 'Crimson Lotus & Wind-Fire Wheels', 'rgba(48, 10, 12, 0.50)', ['#DC2626', '#F97316', '#FACC15', '#FEF08A'], '#F97316', 'rgba(239, 68, 68, 0.30)', ['twelve_petal_lotus', 'twin_wind_fire_wheels', 'huntian_silk_ribbons'], render_cn_nezha),
    cn_laozi: defProfile('cn_laozi', 'cn', 'sig_cn_laozi_violet_qi_taiji_v331', '紫气东来·乾坤太极八卦阵', 'Auspicious Violet Qi & Taiji Bagua', 'rgba(32, 16, 58, 0.50)', ['#A855F7', '#FFFBEB', '#0F172A', '#FDE047'], '#E9D5FF', 'rgba(168, 85, 247, 0.28)', ['violet_east_clouds', 'rotating_taiji_disc', 'eight_iching_trigrams'], render_cn_laozi),
    cn_libai: defProfile('cn_libai', 'cn', 'sig_cn_libai_azure_lotus_24swords_v331', '青莲剑歌·明月二十四飞剑', 'Azure Lotus Song & 24 Flying Swords', 'rgba(8, 28, 46, 0.50)', ['#2DD4BF', '#A5F3FC', '#FEFCE8', '#FACC15'], '#2DD4BF', 'rgba(45, 212, 191, 0.28)', ['moon_in_jade_wine', 'twenty_four_flying_swords', 'azure_lotus_array'], render_cn_libai),
    cn_zhongli: defProfile('cn_zhongli', 'cn', 'sig_cn_zhongli_planet_befall_geo_v331', '天星·天动万象', 'Planet Befall: Geo Meteor', 'rgba(38, 22, 8, 0.52)', ['#F59E0B', '#451A03', '#FDE047', '#78350F'], '#FDE047', 'rgba(217, 119, 6, 0.30)', ['amber_sky_fissure', 'faceted_geo_meteor', 'petrification_hex_grid'], render_cn_zhongli),
    cn_luoxiaohei: defProfile('cn_luoxiaohei', 'cn', 'sig_cn_luoxiaohei_spatial_heixiu_v331', '黑咻空间领域', 'Spatial Cubes & Hei-Xiu Domain', 'rgba(8, 30, 36, 0.50)', ['#2DD4BF', '#09090B', '#4ADE80', '#A7F3D0'], '#4ADE80', 'rgba(45, 212, 191, 0.28)', ['folding_spatial_cubes', 'blinking_heixiu_cat_orbs'], render_cn_luoxiaohei),
    cn_fengbaobao: defProfile('cn_fengbaobao', 'cn', 'sig_cn_fengbaobao_qi_shovel_bamboo_v331', '阿威十八式·炁体源流', 'Origin of Qi & Shovel Flurry', 'rgba(10, 34, 38, 0.48)', ['#67E8F9', '#CBD5E1', '#34D399', '#E0F2FE'], '#67E8F9', 'rgba(52, 211, 153, 0.28)', ['translucent_qi_streams', 'spinning_silver_shovels', 'bamboo_leaf_vortex'], render_cn_fengbaobao),
    cn_baili: defProfile('cn_baili', 'cn', 'sig_cn_baili_sacred_tree_redthread_v331', '苦情巨树·转世续缘红线', 'Sacred Bitter-Love Tree & Red Threads', 'rgba(46, 12, 28, 0.46)', ['#F472B6', '#F43F5E', '#FACC15', '#FDE047'], '#FDA4AF', 'rgba(244, 63, 94, 0.28)', ['sacred_tree_canopy', 'crimson_fate_threads', 'golden_fox_bells'], render_cn_baili),
    cn_weiwuxian: defProfile('cn_weiwuxian', 'cn', 'sig_cn_weiwuxian_chenqing_lanterns_v331', '陈情笛音·云深莲花灯海', 'Chenqing Flute & 36 Lotus Lanterns', 'rgba(10, 22, 48, 0.50)', ['#5EEAD4', '#F472B6', '#FEF08A', '#DC2626'], '#5EEAD4', 'rgba(244, 114, 182, 0.26)', ['moonlit_gusu_ripples', 'thirtysix_lotus_lanterns', 'jade_flute_notes'], render_cn_weiwuxian),
    cn_yexiu: defProfile('cn_yexiu', 'cn', 'sig_cn_yexiu_umbrella_rising_dragon_v331', '千机伞·伏龙翔天', 'Myriad Umbrella & Rising Dragon', 'rgba(20, 14, 44, 0.52)', ['#A855F7', '#FACC15', '#EF4444', '#E2E8F0'], '#C084FC', 'rgba(250, 204, 21, 0.28)', ['transforming_myriad_umbrella', 'golden_purple_pixel_dragon'], render_cn_yexiu),
    cn_zhugeliang: defProfile('cn_zhugeliang', 'cn', 'sig_cn_zhugeliang_bagua_7star_wind_v331', '奇门遁甲·七星祈风坛', 'Stone Maze & 7-Star East Wind Altar', 'rgba(8, 28, 48, 0.50)', ['#38BDF8', '#FEF08A', '#34D399', '#0284C7'], '#38BDF8', 'rgba(52, 211, 153, 0.28)', ['stone_sentinel_maze', 'big_dipper_lanterns', 'emerald_east_wind'], render_cn_zhugeliang),
    cn_mulan: defProfile('cn_mulan', 'cn', 'sig_cn_mulan_phoenix_spear_banners_v331', '巾帼破阵·烈火凤凰枪', 'War Banners & Blazing Phoenix Spear', 'rgba(48, 14, 10, 0.50)', ['#DC2626', '#F97316', '#FEF08A', '#E2E8F0'], '#F97316', 'rgba(220, 38, 38, 0.30)', ['crimson_war_banners', 'fiery_phoenix_wings', 'silver_spear_arcs'], render_cn_mulan),
    cn_baisuzhen: defProfile('cn_baisuzhen', 'cn', 'sig_cn_baisuzhen_westlake_umbrella_v331', '西湖断桥·烟雨纸伞', 'West Lake Misty Umbrella & Waves', 'rgba(8, 44, 48, 0.46)', ['#14B8A6', '#FFFBEB', '#5EEAD4', '#F472B6'], '#5EEAD4', 'rgba(20, 184, 166, 0.28)', ['west_lake_emerald_rain', 'painted_oilpaper_umbrella', 'jade_water_waves'], render_cn_baisuzhen),
    cn_change: defProfile('cn_change', 'cn', 'sig_cn_change_harvest_moon_rabbits_v331', '广寒月宫·桂花银河', 'Moon Palace Osmanthus & Jade Rabbits', 'rgba(18, 14, 52, 0.48)', ['#FEFCE8', '#FACC15', '#C084FC', '#FFFFFF'], '#FEF08A', 'rgba(192, 132, 252, 0.28)', ['pearlescent_harvest_moon', 'golden_osmanthus_cascade', 'silver_ribbons', 'leaping_jade_rabbits'], render_cn_change),
    cn_blackcat: defProfile('cn_blackcat', 'cn', 'sig_cn_blackcat_radar_sheriff_laser_v331', '黑猫警长·正义追击', 'Black Cat Sheriff Radar & Lasers', 'rgba(10, 22, 52, 0.52)', ['#FACC15', '#38BDF8', '#EF4444', '#4ADE80'], '#FACC15', 'rgba(56, 189, 248, 0.28)', ['navy_radar_grid', 'dual_police_searchlights', 'yellow_cyan_lasers', 'sheriff_star_badges'], render_cn_blackcat),
    cn_huluwa: defProfile('cn_huluwa', 'cn', 'sig_cn_huluwa_7mountain_calabash_v331', '七色神山·紫金宝葫芦', '7-Color Peaks & Purple-Gold Calabash', 'rgba(28, 16, 48, 0.48)', ['#7E22CE', '#FACC15', '#EF4444', '#22C55E'], '#FACC15', 'rgba(168, 85, 247, 0.28)', ['seven_color_mountain_peaks', 'purple_gold_calabash', 'rainbow_vortex_rings'], render_cn_huluwa),

    // --- US (16) ---
    us_ironman: defProfile('us_ironman', 'us', 'sig_us_ironman_mk85_house_party_v331', 'Mark 85 House Party Protocol', 'Mark 85 House Party Unibeam', 'rgba(6, 18, 38, 0.56)', ['#22D3EE', '#F59E0B', '#DC2626', '#FFFFFF'], '#38BDF8', 'rgba(6, 182, 212, 0.30)', ['jarvis_hex_shield', 'six_iron_legion_drones', 'unibeam_column'], render_us_ironman),
    us_terminator: defProfile('us_terminator', 'us', 'sig_us_terminator_t800_cyberdyne_v331', 'T-800 Cyberdyne HUD', 'T-800 Cyberdyne Infrared HUD', 'rgba(92, 10, 14, 0.52)', ['#EF4444', '#F97316', '#FEF08A', '#FCA5A5'], '#F97316', 'rgba(239, 68, 68, 0.30)', ['crimson_infrared_scanlines', 'telemetry_boxes', 'molten_optic_flare'], render_us_terminator),
    us_bond007: defProfile('us_bond007', 'us', 'sig_us_bond007_gunbarrel_overture_v331', '007 Gunbarrel Overture', '007 Gunbarrel Overture', 'rgba(10, 14, 24, 0.58)', ['#F59E0B', '#94A3B8', '#FEF9C3', '#B91C1C'], '#F59E0B', 'rgba(245, 158, 11, 0.28)', ['wandering_spotlight', 'spiraling_gunbarrel_grooves', 'golden_tuxedo_reticle'], render_us_bond007),
    us_indy: defProfile('us_indy', 'us', 'sig_us_indy_temple_whip_ark_v331', 'Raiders Golden Ark', 'Sun-Temple Whip & Golden Ark', 'rgba(44, 26, 8, 0.48)', ['#FACC15', '#D97706', '#92400E', '#FEF08A'], '#FDE047', 'rgba(217, 119, 6, 0.30)', ['sun_temple_stone_glyphs', 'cracking_bullwhip', 'golden_ark_beams'], render_us_indy),
    us_cap: defProfile('us_cap', 'us', 'sig_us_cap_vibranium_mjolnir_v331', 'Avengers Assemble', 'Vibranium Shield Ricochet & Mjolnir', 'rgba(12, 24, 54, 0.50)', ['#DC2626', '#2563EB', '#FFFFFF', '#38BDF8'], '#60A5FA', 'rgba(220, 38, 38, 0.28)', ['ricocheting_vibranium_shield', 'five_star_beacons', 'mjolnir_lightning'], render_us_cap),
    us_thor: defProfile('us_thor', 'us', 'sig_us_thor_bifrost_stormbreaker_v331', 'Bifrost Stormbreaker', 'Bifrost Runes & Stormbreaker Thunder', 'rgba(10, 20, 46, 0.52)', ['#38BDF8', '#F59E0B', '#A855F7', '#FFFFFF'], '#38BDF8', 'rgba(56, 189, 248, 0.30)', ['rainbow_bifrost_runes', 'spinning_stormbreaker', 'twelve_sky_thunderbolts'], render_us_thor),
    us_strange: defProfile('us_strange', 'us', 'sig_us_strange_slingring_agamotto_v331', 'Mirror Dimension & Portals', 'Sling-Ring Portals & Eye of Agamotto', 'rgba(16, 14, 44, 0.48)', ['#F97316', '#10B981', '#FDE047', '#4ADE80'], '#4ADE80', 'rgba(249, 115, 22, 0.28)', ['five_eldritch_spark_portals', 'emerald_agamotto_mandala', 'mirror_shards'], render_us_strange),
    us_wanda: defProfile('us_wanda', 'us', 'sig_us_wanda_westview_chaos_hex_v331', 'Scarlet Chaos Hex', 'Westview Hex & Scarlet Crown', 'rgba(48, 8, 24, 0.50)', ['#E11D48', '#FB7185', '#FFE4E6', '#9F1239'], '#FB7185', 'rgba(225, 29, 72, 0.30)', ['hexagonal_westview_walls', 'chaos_magic_runes', 'scarlet_witch_crown'], render_us_wanda),
    us_judy: defProfile('us_judy', 'us', 'sig_us_judy_zpd_carrot_parade_v331', 'Zootopia Parade', 'ZPD Lightbars & Carrot Parade', 'rgba(16, 30, 62, 0.44)', ['#3B82F6', '#F97316', '#F43F5E', '#FACC15'], '#38BDF8', 'rgba(249, 115, 22, 0.28)', ['zpd_police_lightbars', 'carrot_pen_soundwaves', 'pawpsicles', 'gazelle_confetti'], render_us_judy),
    us_walle: defProfile('us_walle', 'us', 'sig_us_walle_extinguisher_waltz_v331', 'Space Extinguisher Waltz', 'WALL·E & EVE Space Waltz', 'rgba(8, 14, 38, 0.54)', ['#38BDF8', '#F8FAFC', '#4ADE80', '#F59E0B'], '#38BDF8', 'rgba(74, 222, 128, 0.28)', ['deep_space_starfield', 'figure8_extinguisher_trails', 'boot_plant_emblem'], render_us_walle),
    us_mia: defProfile('us_mia', 'us', 'sig_us_mia_city_of_stars_waltz_v331', 'City of Stars Twilight Waltz', 'Griffith Twilight Streetlamp Waltz', 'rgba(59, 20, 100, 0.48)', ['#FDE047', '#9333EA', '#FEF9C3', '#C084FC'], '#FDE047', 'rgba(192, 132, 252, 0.28)', ['griffith_violet_twilight', 'vintage_streetlamp_glow', 'jazz_notes_stardust'], render_us_mia),
    us_buzz: defProfile('us_buzz', 'us', 'sig_us_buzz_star_command_warp_v331', 'To Infinity and Beyond', 'Star Command Hyperspace & Lasers', 'rgba(18, 12, 52, 0.50)', ['#4ADE80', '#A855F7', '#EF4444', '#FFFFFF'], '#4ADE80', 'rgba(168, 85, 247, 0.28)', ['hyperspace_warp_tunnel', 'wingtip_green_red_strobes', 'red_wrist_lasers'], render_us_buzz),
    us_stitch: defProfile('us_stitch', 'us', 'sig_us_stitch_ohana_plasma_surf_v331', 'Hawaiian Ohana Plasma Party', 'Hibiscus Surf, Plasma & Vinyls', 'rgba(8, 44, 58, 0.46)', ['#06B6D4', '#FB7185', '#38BDF8', '#FACC15'], '#2DD4BF', 'rgba(251, 113, 133, 0.28)', ['turquoise_surf_waves', 'hibiscus_blossoms', 'blue_plasma_bolts', 'floating_vinyl_records'], render_us_stitch),
    us_minion: defProfile('us_minion', 'us', 'sig_us_minion_banana_goggle_fiesta_v331', 'Banana Fiesta', 'Raining Bananas & Goggle Fireworks', 'rgba(24, 36, 64, 0.44)', ['#FACC15', '#2563EB', '#94A3B8', '#FEF08A'], '#FACC15', 'rgba(37, 99, 235, 0.28)', ['raining_pixel_bananas', 'minion_goggle_rings', 'yellow_confetti_fireworks'], render_us_minion),
    us_grogu: defProfile('us_grogu', 'us', 'sig_us_grogu_darksaber_force_v331', 'This Is The Way · Force & Darksaber', 'Mandalorian Nebula & Darksaber', 'rgba(14, 24, 42, 0.50)', ['#4ADE80', '#FFFFFF', '#050507', '#8B5CF6'], '#4ADE80', 'rgba(255, 255, 255, 0.26)', ['mandalorian_nebula', 'crackle_darksaber_slash', 'emerald_force_spheres'], render_us_grogu),
    us_optimus: defProfile('us_optimus', 'us', 'sig_us_optimus_matrix_leadership_v331', 'Matrix of Leadership', 'Cybertronian Gears & Matrix Rays', 'rgba(10, 22, 48, 0.52)', ['#38BDF8', '#EF4444', '#F59E0B', '#CBD5E1'], '#38BDF8', 'rgba(59, 130, 246, 0.30)', ['cybertronian_gears_insignia', 'matrix_of_leadership_rays'], render_us_optimus),

    // --- SG (4) ---
    sg_jjlin: defProfile('sg_jjlin', 'sg', 'sig_sg_jjlin_sanctuary_violet_sea_v331', '圣所万人紫海', 'Sanctuary Violet Lightstick Sea', 'rgba(28, 10, 58, 0.52)', ['#A855F7', '#E879F9', '#FEF08A', '#FFFFFF'], '#E879F9', 'rgba(168, 85, 247, 0.30)', ['violet_concert_lasers', 'spectrum_equalizer_bars', 'sixty_purple_lightsticks'], render_sg_jjlin),
    sg_merlion: defProfile('sg_merlion', 'sg', 'sig_sg_merlion_marina_rainbow_jets_v331', '滨海湾七彩水幕', 'Marina Bay Rainbow Water-Jet Arches', 'rgba(6, 44, 56, 0.46)', ['#2DD4BF', '#38BDF8', '#FDE047', '#F472B6'], '#6EE7B7', 'rgba(45, 212, 191, 0.28)', ['marina_lagoon_ripples', 'parabolic_rainbow_fountain', 'star_sparkles'], render_sg_merlion),
    sg_nyonya: defProfile('sg_nyonya', 'sg', 'sig_sg_nyonya_peranakan_orchid_v331', '娘惹花砖万代兰', 'Peranakan Tile Mandala & Vanda Orchid', 'rgba(10, 44, 44, 0.46)', ['#2DD4BF', '#D946EF', '#FB7185', '#FFF8EA'], '#2DD4BF', 'rgba(217, 70, 239, 0.28)', ['peranakan_tile_mandala', 'vanda_miss_joaquim_orchids'], render_sg_nyonya),
    sg_kopiuncle: defProfile('sg_kopiuncle', 'sg', 'sig_sg_kopiuncle_teh_tarik_arc_v331', '双壶黄金拉茶天际弧', 'Twin-Pot Golden Teh Tarik Sky Arc', 'rgba(46, 26, 10, 0.46)', ['#D97706', '#FDE68A', '#10B981', '#FEF3C7'], '#FEF08A', 'rgba(217, 119, 6, 0.30)', ['kopitiam_mosaic_ring', 'twin_golden_teapots', 'steaming_teh_tarik_arc'], render_sg_kopiuncle),
  });

  // Legacy ultimateType string fallback (kept private so VFX_PROFILES_52 has strictly 52 keys!)
  const LEGACY_TYPE_TO_ID = Object.freeze({
    gojo_void: 'jp_gojo',
    jotaro_timestop: 'jp_jotaro',
    naruto_rasen: 'jp_naruto',
    luffy_gear5: 'jp_luffy',
    solar_slash: 'jp_tanjiro',
    flower_meadow: 'jp_frieren',
    star_peanut_rain: 'jp_anya',
    romance_hearts: 'jp_kaguya',
    cosplay_spotlight: 'jp_marin',
    twilight_comet: 'jp_mitsuha',
    blade_tempest: 'jp_mikasa',
    kamehameha_beam: 'jp_goku',
    detective_blitz: 'jp_conan',
    dokodemo_portal: 'jp_doraemon',
    sakura_star_seal: 'jp_sakura',
    thunder_million_volt: 'jp_pikachu',
    wukong_staff: 'cn_wukong',
    nezha_lotus: 'cn_nezha',
    laozi_taiji: 'cn_laozi',
    libai_swords: 'cn_libai',
    geo_meteor: 'cn_zhongli',
    hei_space_domain: 'cn_luoxiaohei',
    qi_blade_flurry: 'cn_fengbaobao',
    red_thread_tree: 'cn_baili',
    lotus_lantern_sea: 'cn_weiwuxian',
    rising_dragon_umbrella: 'cn_yexiu',
    eight_trigram_stars: 'cn_zhugeliang',
    crimson_spear_dance: 'cn_mulan',
    misty_umbrella_rain: 'cn_baisuzhen',
    moon_osmanthus_galaxy: 'cn_change',
    justice_laser_grid: 'cn_blackcat',
    rainbow_gourd_mountain: 'cn_huluwa',
    ironman_unibeam: 'us_ironman',
    iron_unibeam: 'us_ironman',
    terminator_scan: 'us_terminator',
    bond_gunbarrel: 'us_bond007',
    indy_relic: 'us_indy',
    vibranium_shield_rally: 'us_cap',
    bifrost_thunder: 'us_thor',
    eldritch_sling_portal: 'us_strange',
    chaos_hex_dome: 'us_wanda',
    zootopia_parade: 'us_judy',
    space_extinguisher_waltz: 'us_walle',
    city_of_stars_waltz: 'us_mia',
    star_command_wings: 'us_buzz',
    ohana_surf_party: 'us_stitch',
    banana_carnival_rain: 'us_minion',
    darksaber_force_dome: 'us_grogu',
    matrix_of_leadership: 'us_optimus',
    jjlin_concert: 'sg_jjlin',
    merlion_rainbow: 'sg_merlion',
    nyonya_bloom: 'sg_nyonya',
    kopi_tarik: 'sg_kopiuncle',
  });

  function getVfxProfile(idOrCameo) {
    if (!idOrCameo) return null;
    if (typeof idOrCameo === 'string') {
      const key = idOrCameo.trim();
      if (Object.prototype.hasOwnProperty.call(VFX_PROFILES_52, key)) {
        return VFX_PROFILES_52[key];
      }
      const mapped = LEGACY_TYPE_TO_ID[key];
      return mapped ? VFX_PROFILES_52[mapped] : null;
    }
    if (typeof idOrCameo === 'object') {
      const candidates = [
        idOrCameo.id,
        idOrCameo.cameoId,
        idOrCameo.cameo && idOrCameo.cameo.id,
        idOrCameo.ultimateType,
        idOrCameo.cameo && idOrCameo.cameo.ultimateType,
      ];
      for (let i = 0; i < candidates.length; i++) {
        const c = candidates[i];
        if (typeof c === 'string' && c.trim()) {
          const hit = getVfxProfile(c);
          if (hit) return hit;
        }
      }
    }
    return null;
  }

  function hasDedicatedVfx(idOrCameo) {
    if (!idOrCameo) return false;
    if (typeof idOrCameo === 'string') {
      return Object.prototype.hasOwnProperty.call(VFX_PROFILES_52, idOrCameo.trim());
    }
    if (typeof idOrCameo === 'object') {
      const directId = idOrCameo.id || idOrCameo.cameoId || (idOrCameo.cameo && idOrCameo.cameo.id);
      if (typeof directId === 'string') {
        return Object.prototype.hasOwnProperty.call(VFX_PROFILES_52, directId.trim());
      }
    }
    return false;
  }

  // ==========================================================================
  // PUBLIC WORLD-SPACE DOMAIN DISPATCHER (2200x1240 Courtyard Underlay)
  // ==========================================================================
  function drawCameoUltimateWorld(ctx, MAP_W, MAP_H, ultState, ctMeta, player, courtyardPeers) {
    if (!ctx || !ultState) return false;

    const stateObj = typeof ultState === 'string'
      ? { cameo: { id: ultState, wing: (VFX_PROFILES_52[ultState] && VFX_PROFILES_52[ultState].wing) || 'jp' }, startedAtMs: Date.now() - 2200, duration: 7.4 }
      : ultState;

    const profile = getVfxProfile(stateObj);
    if (!profile || typeof profile.render !== 'function') return false;

    if (ctMeta && ctMeta.id && stateObj.wing) {
      if (normalizeWing(ctMeta.id) !== normalizeWing(stateObj.wing)) {
        return false;
      }
    }

    const dur = Number(stateObj.duration) > 0 ? Number(stateObj.duration) : 7.4;
    const t = Number.isFinite(stateObj.elapsedSec)
      ? Math.max(0, Number(stateObj.elapsedSec))
      : (Number.isFinite(stateObj.startedAtMs) ? Math.max(0, (Date.now() - Number(stateObj.startedAtMs)) / 1000) : 2.2);

    if (t >= dur) return false;

    const fadeOut = t > dur - 0.85 ? clamp((dur - t) / 0.85, 0, 1) : 1;
    if (fadeOut <= 0.01) return false;

    const W = Number(MAP_W) > 0 ? Number(MAP_W) : 2200;
    const H = Number(MAP_H) > 0 ? Number(MAP_H) : 1240;
    const cp = (ctMeta && ctMeta.cameoPos && Number.isFinite(ctMeta.cameoPos.x))
      ? ctMeta.cameoPos
      : ((stateObj.origin && Number.isFinite(stateObj.origin.x)) ? stateObj.origin : { x: 0.44, y: 0.58 });

    const cx = Math.round(cp.x * W);
    const cy = Math.round(cp.y * H);
    const fx = cx;
    const fy = cy - 58;
    const particles = (Array.isArray(stateObj.particles) && stateObj.particles.length > 0)
      ? stateObj.particles
      : DEFAULT_PARTICLES;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const prevAlpha = Number.isFinite(ctx.globalAlpha) ? ctx.globalAlpha : 1;
    ctx.globalAlpha = prevAlpha * fadeOut;

    profile.render({
      ctx,
      W,
      H,
      MAP_W: W,
      MAP_H: H,
      cx,
      cy,
      fx,
      fy,
      t,
      dur,
      fadeOut,
      profile,
      cameo: stateObj.cameo || { id: profile.id, wing: profile.wing },
      particles,
      player,
      courtyardPeers,
    });

    ctx.restore();
    return true;
  }

  const OasisCameoVfx52 = Object.freeze({
    VERSION,
    VFX_PROFILES_52,
    hasDedicatedVfx,
    getVfxProfile,
    drawCameoUltimateWorld,
    drawMultiplayerVisibilityHalos,
  });

  global.OasisCameoVfx52 = OasisCameoVfx52;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = OasisCameoVfx52;
  }
})(typeof window !== 'undefined' ? window : globalThis);
