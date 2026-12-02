/**
 * Diorama Oasis · Storybook Hand-Painted Character & Pixel-Sticker Pet Renderer
 * Core Philosophy: "好玩不复杂" — Warm Picture-Book Ink (`#3d2817` / `#3b2516`),
 * Sunlit Subsurface Gradients, Breathing Squash-and-Stretch & Cozy Sticker Tokens!
 *
 * Exports on `window.OasisModules`:
 *   - `window.OasisModules.StorybookArt`
 */
(function (global) {
  'use strict';

  const OasisModules = (global.OasisModules = global.OasisModules || {});

  const INK_AVATAR_HEX = '#3d2817';
  const INK_STICKER_HEX = '#3b2516';
  const CREAM_RIM_HEX = '#fff7e6';

  // ==========================================================================
  // 1. DEFENSIVE CANVAS 2D PRIMITIVES (Browser + Headless Mock Canvas Safe!)
  // ==========================================================================

  function nowSec(overrideT) {
    if (Number.isFinite(overrideT)) return Number(overrideT);
    return (typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now()) * 0.001;
  }

  function safeEllipse(ctx, cx, cy, rx, ry, rot = 0, a0 = 0, a1 = Math.PI * 2) {
    const safeRx = Math.max(0.1, rx);
    const safeRy = Math.max(0.1, ry);
    if (typeof ctx.ellipse === 'function') {
      ctx.ellipse(cx, cy, safeRx, safeRy, rot, a0, a1);
      return;
    }
    ctx.save();
    ctx.translate(cx, cy);
    if (rot) ctx.rotate(rot);
    ctx.scale(safeRx, safeRy);
    ctx.arc(0, 0, 1, a0, a1);
    ctx.restore();
  }

  function roundedRectPath(ctx, x, y, w, h, r) {
    const cr = Math.max(0, Math.min(r, Math.abs(w) * 0.5, Math.abs(h) * 0.5));
    ctx.beginPath();
    ctx.moveTo(x + cr, y);
    ctx.lineTo(x + w - cr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + cr);
    ctx.lineTo(x + w, y + h - cr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - cr, y + h);
    ctx.lineTo(x + cr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - cr);
    ctx.lineTo(x, y + cr);
    ctx.quadraticCurveTo(x, y, x + cr, y);
    ctx.closePath();
  }

  function safeRadialGradient(ctx, x0, y0, r0, x1, y1, r1, stops, fallbackColor) {
    if (typeof ctx.createRadialGradient === 'function') {
      try {
        const g = ctx.createRadialGradient(x0, y0, Math.max(0, r0), x1, y1, Math.max(0.1, r1));
        if (g && typeof g.addColorStop === 'function') {
          for (let i = 0; i < stops.length; i++) {
            g.addColorStop(stops[i][0], stops[i][1]);
          }
          return g;
        }
      } catch (_) {}
    }
    return fallbackColor;
  }

  function safeLinearGradient(ctx, x0, y0, x1, y1, stops, fallbackColor) {
    if (typeof ctx.createLinearGradient === 'function') {
      try {
        const g = ctx.createLinearGradient(x0, y0, x1, y1);
        if (g && typeof g.addColorStop === 'function') {
          for (let i = 0; i < stops.length; i++) {
            g.addColorStop(stops[i][0], stops[i][1]);
          }
          return g;
        }
      } catch (_) {}
    }
    return fallbackColor;
  }

  const storybookGradCache = new Map();
  let storybookGradCtx = null;

  function cachedRadialGradient(ctx, key, x0, y0, r0, x1, y1, r1, stops, fallbackColor) {
    if (storybookGradCtx !== ctx) {
      storybookGradCache.clear();
      storybookGradCtx = ctx;
    }
    const hit = storybookGradCache.get(key);
    if (hit) return hit;
    const g = safeRadialGradient(ctx, x0, y0, r0, x1, y1, r1, stops, fallbackColor);
    if (g && typeof g !== 'string') {
      if (storybookGradCache.size >= 128) storybookGradCache.clear();
      storybookGradCache.set(key, g);
    }
    return g;
  }

  function cachedLinearGradient(ctx, key, x0, y0, x1, y1, stops, fallbackColor) {
    if (storybookGradCtx !== ctx) {
      storybookGradCache.clear();
      storybookGradCtx = ctx;
    }
    const hit = storybookGradCache.get(key);
    if (hit) return hit;
    const g = safeLinearGradient(ctx, x0, y0, x1, y1, stops, fallbackColor);
    if (g && typeof g !== 'string') {
      if (storybookGradCache.size >= 128) storybookGradCache.clear();
      storybookGradCache.set(key, g);
    }
    return g;
  }

  function drawGroundedWarmShadow(ctx, yOffset, rx, ry, liftRatio = 0) {
    const scale = Math.max(0.68, 1 - liftRatio * 0.22);
    const rxQ = Math.round(rx * scale * 2);
    const yQ = Math.round(yOffset);
    ctx.save();
    ctx.fillStyle = cachedRadialGradient(
      ctx,
      `sh|${yQ}|${rxQ}`,
      0, yOffset, rx * 0.12 * scale,
      0, yOffset, rx * 1.08 * scale,
      [
        [0.0, 'rgba(61, 40, 23, 0.30)'],
        [0.58, 'rgba(61, 40, 23, 0.16)'],
        [1.0, 'rgba(61, 40, 23, 0.00)'],
      ],
      'rgba(61, 40, 23, 0.22)'
    );
    ctx.beginPath();
    safeEllipse(ctx, 0, yOffset, rx * 1.08 * scale, ry * 1.12 * scale);
    ctx.fill();
    ctx.restore();
  }

  function drawFourPointStar(ctx, cx, cy, rOuter, fillHex, strokeHex, lineW) {
    ctx.save();
    ctx.fillStyle = fillHex;
    ctx.strokeStyle = strokeHex;
    ctx.lineWidth = lineW;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy - rOuter);
    ctx.quadraticCurveTo(cx, cy, cx + rOuter, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy + rOuter);
    ctx.quadraticCurveTo(cx, cy, cx - rOuter, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy - rOuter);
    ctx.closePath();
    ctx.fill();
    if (lineW > 0) ctx.stroke();
    ctx.restore();
  }

  // ==========================================================================
  // 2. WARM RIM-GLOW HELPER FOR `.webp` SPRITE SPECIES
  // ==========================================================================

  function drawWarmSpriteRimGlow(ctx, x, y, sizePx, opts = {}) {
    if (!ctx) return false;
    const s = Math.max(24, Number(sizePx) || 54);
    const bob = Number(opts.bob) || 0;
    const isSeated = opts.pose === 'seated';

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));

    if (!opts.noShadow) {
      drawGroundedWarmShadow(ctx, isSeated ? -1 : 1, s * 0.32, s * 0.11, Math.min(1, Math.max(0, bob / 10)));
    }

    const bodyCenterY = (isSeated ? 4 : 0) - bob - s * 0.48;
    ctx.fillStyle = safeRadialGradient(
      ctx,
      -s * 0.04, bodyCenterY - s * 0.06, s * 0.06,
      0, bodyCenterY, s * 0.42,
      [
        [0.0, 'rgba(254, 243, 199, 0.30)'],
        [0.55, 'rgba(253, 224, 71, 0.12)'],
        [1.0, 'rgba(253, 224, 71, 0.00)'],
      ],
      'rgba(254, 243, 199, 0.14)'
    );
    ctx.beginPath();
    safeEllipse(ctx, 0, bodyCenterY, s * 0.38, s * 0.42);
    ctx.fill();
    ctx.restore();
    return true;
  }

  // ==========================================================================
  // 3. STORYBOOK VECTOR AVATARS (`nailong` & `cloudspirit`)
  // ==========================================================================

  function normalizeSpeciesId(speciesId) {
    const raw = String(speciesId || '').trim().toLowerCase();
    if (raw === 'nailong' || raw.includes('nailong') || raw.includes('奶龙')) return 'nailong';
    if (raw === 'cloudspirit' || raw.includes('cloud') || raw.includes('云')) return 'cloudspirit';
    return raw;
  }

  function isStorybookVectorSpecies(speciesId) {
    const norm = normalizeSpeciesId(speciesId);
    return norm === 'nailong' || norm === 'cloudspirit';
  }

  function drawNailongStorybook(ctx, px, py, s, opts, t) {
    const isSeated = opts.pose === 'seated';
    const isWalk = !isSeated && opts.pose === 'walk';
    const dirX = (opts.facing != null ? Number(opts.facing) : (opts.flip != null ? Number(opts.flip) : 1)) < 0 ? -1 : 1;
    const wp = Number(opts.walkPhase) || 0;
    const swing = isWalk ? Math.sin(wp) : 0;
    const bob = Number(opts.bob) || 0;

    // Gentle organic breathing squash-and-stretch + walk waddle
    const breath = Math.sin(t * 2.8);
    const stepBounce = isWalk ? Math.abs(Math.cos(wp)) * 0.032 : 0;
    const squashX = 1 + breath * 0.022 + stepBounce;
    const squashY = 1 - breath * 0.020 - stepBounce * 0.85;
    const waddleRot = isWalk ? swing * 0.052 : Math.sin(t * 1.7) * 0.014;

    const inkOuter = Math.max(1.6, s * 0.035);
    const inkInner = Math.max(1.2, s * 0.024);

    ctx.save();
    if (Number.isFinite(opts.alpha)) ctx.globalAlpha = Math.max(0, Math.min(1, Number(opts.alpha)));
    ctx.translate(Math.round(px), Math.round(py));

    if (!opts.noShadow) {
      drawGroundedWarmShadow(ctx, isSeated ? -1 : 1, s * 0.32 * squashX, s * 0.11, Math.min(1, Math.max(0, bob / 8)));
    }

    ctx.translate(0, (isSeated ? 5 : 0) - bob);
    ctx.scale(dirX * squashX, squashY);
    ctx.rotate(waddleRot);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const sBucket = Math.round(s);

    // 1. Wagging chubby dragon tail with warm honey tip
    const wag = Math.sin(t * (isWalk ? 8.0 : 4.8)) * 0.046 * s;
    ctx.fillStyle = cachedLinearGradient(
      ctx,
      `nl_tail|${sBucket}`,
      -0.36 * s, -0.32 * s, -0.10 * s, -0.20 * s,
      [
        [0.0, '#fb923c'],
        [0.45, '#facc15'],
        [1.0, '#eab308'],
      ],
      '#facc15'
    );
    ctx.strokeStyle = INK_AVATAR_HEX;
    ctx.lineWidth = inkOuter;
    ctx.beginPath();
    ctx.moveTo(-0.13 * s, -0.19 * s);
    ctx.quadraticCurveTo(-0.37 * s, -0.15 * s + wag, -0.36 * s, -0.29 * s + wag);
    ctx.quadraticCurveTo(-0.33 * s, -0.36 * s + wag * 0.6, -0.13 * s, -0.34 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 2. Tiny scalloped coral-amber dorsal fins along spine & neck
    const fins = [
      [-0.215, -0.42, 0.056],
      [-0.205, -0.57, 0.062],
      [-0.155, -0.74, 0.054],
    ];
    for (let i = 0; i < fins.length; i++) {
      const [fx, fy, fr] = fins[i];
      ctx.fillStyle = cachedRadialGradient(
        ctx,
        `nl_fin|${sBucket}|${i}`,
        (fx - 0.015) * s, (fy - 0.015) * s, fr * 0.15 * s,
        fx * s, fy * s, fr * s,
        [
          [0.0, '#fed7aa'],
          [0.55, '#fb923c'],
          [1.0, '#ea580c'],
        ],
        '#fb923c'
      );
      ctx.strokeStyle = INK_AVATAR_HEX;
      ctx.lineWidth = inkInner;
      ctx.beginPath();
      ctx.arc(fx * s, fy * s, fr * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 3. Stubby feet (standing/walking) or cozy tucked soles (seated)
    ctx.strokeStyle = INK_AVATAR_HEX;
    ctx.lineWidth = inkOuter;
    if (!isSeated) {
      ctx.fillStyle = '#f59e0b';
      roundedRectPath(ctx, (-0.165 - swing * 0.042) * s, -0.135 * s, 0.125 * s, 0.125 * s, 0.058 * s);
      ctx.fill();
      ctx.stroke();

      roundedRectPath(ctx, (0.042 + swing * 0.042) * s, -0.135 * s, 0.125 * s, 0.125 * s, 0.058 * s);
      ctx.fill();
      ctx.stroke();
    }

    // 4. Plump pear-shaped golden-cream torso with warm subsurface belly gradient
    ctx.fillStyle = cachedRadialGradient(
      ctx,
      `nl_torso|${sBucket}`,
      -0.04 * s, -0.48 * s, 0.05 * s,
      0.01 * s, -0.33 * s, 0.30 * s,
      [
        [0.0, '#fef9c3'],
        [0.52, '#fde047'],
        [0.88, '#facc15'],
        [1.0, '#f59e0b'],
      ],
      '#fde047'
    );
    ctx.strokeStyle = INK_AVATAR_HEX;
    ctx.lineWidth = inkOuter;
    roundedRectPath(ctx, -0.22 * s, -0.57 * s, 0.44 * s, 0.455 * s, 0.205 * s);
    ctx.fill();
    ctx.stroke();

    // 5. Warm vanilla tummy patch + soft caramel tummy stripes
    ctx.fillStyle = cachedLinearGradient(
      ctx,
      `nl_tummy|${sBucket}`,
      0.04 * s, -0.49 * s, 0.05 * s, -0.16 * s,
      [
        [0.0, '#fffbeb'],
        [0.65, '#fef3c7'],
        [1.0, '#fde68a'],
      ],
      '#fef9c3'
    );
    ctx.beginPath();
    safeEllipse(ctx, 0.052 * s, -0.335 * s, 0.138 * s, 0.168 * s);
    ctx.fill();

    ctx.strokeStyle = 'rgba(146, 64, 14, 0.30)';
    ctx.lineWidth = Math.max(1.0, s * 0.020);
    ctx.beginPath();
    ctx.moveTo(-0.025 * s, -0.375 * s);
    ctx.quadraticCurveTo(0.052 * s, -0.358 * s, 0.125 * s, -0.375 * s);
    ctx.moveTo(-0.015 * s, -0.302 * s);
    ctx.quadraticCurveTo(0.052 * s, -0.286 * s, 0.118 * s, -0.302 * s);
    ctx.stroke();

    if (isSeated) {
      // Cute seated little dragon soles peeking forward
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = INK_AVATAR_HEX;
      ctx.lineWidth = inkInner;
      ctx.beginPath();
      safeEllipse(ctx, -0.09 * s, -0.14 * s, 0.062 * s, 0.048 * s, -0.2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      safeEllipse(ctx, 0.14 * s, -0.14 * s, 0.062 * s, 0.048 * s, 0.2);
      ctx.fill();
      ctx.stroke();
    }

    // 6. Stubby honey horns on crown
    const horns = [[-0.075, -0.925], [0.085, -0.925]];
    for (let i = 0; i < horns.length; i++) {
      const [hx, hy] = horns[i];
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = INK_AVATAR_HEX;
      ctx.lineWidth = inkInner;
      ctx.beginPath();
      ctx.arc(hx * s, hy * s, 0.054 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 251, 235, 0.72)';
      ctx.beginPath();
      ctx.arc((hx - 0.015) * s, (hy - 0.016) * s, 0.018 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Chubby round baby-dragon head + sunlit upper rim highlight
    ctx.fillStyle = cachedRadialGradient(
      ctx,
      `nl_head|${sBucket}`,
      -0.03 * s, -0.82 * s, 0.04 * s,
      0.02 * s, -0.73 * s, 0.27 * s,
      [
        [0.0, '#fffbeb'],
        [0.42, '#fde047'],
        [0.88, '#facc15'],
        [1.0, '#f59e0b'],
      ],
      '#fde047'
    );
    ctx.strokeStyle = INK_AVATAR_HEX;
    ctx.lineWidth = inkOuter;
    ctx.beginPath();
    safeEllipse(ctx, 0.022 * s, -0.735 * s, 0.248 * s, 0.206 * s);
    ctx.fill();
    ctx.stroke();

    // Subtle sunlit top crown highlight arc
    ctx.strokeStyle = 'rgba(255, 251, 235, 0.72)';
    ctx.lineWidth = Math.max(1.1, s * 0.022);
    ctx.beginPath();
    safeEllipse(ctx, 0.01 * s, -0.735 * s, 0.212 * s, 0.172 * s, 0, Math.PI * 1.12, Math.PI * 1.78);
    ctx.stroke();

    // 8. Soft peachy-coral blush
    const cheeks = [[-0.095, -0.682], [0.175, -0.682]];
    for (let i = 0; i < cheeks.length; i++) {
      const [cxp, cyp] = cheeks[i];
      ctx.fillStyle = cachedRadialGradient(
        ctx,
        `nl_chk|${sBucket}|${i}`,
        cxp * s, cyp * s, 0.005 * s,
        cxp * s, cyp * s, 0.056 * s,
        [
          [0.0, 'rgba(251, 113, 133, 0.58)'],
          [0.65, 'rgba(253, 164, 175, 0.26)'],
          [1.0, 'rgba(253, 164, 175, 0.00)'],
        ],
        'rgba(251, 113, 133, 0.45)'
      );
      ctx.beginPath();
      ctx.arc(cxp * s, cyp * s, 0.056 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // 9. Glossy espresso eyes with dual catchlights + tiny snout nostrils + happy smile
    const eyes = [[-0.042, -0.748], [0.122, -0.748]];
    for (let i = 0; i < eyes.length; i++) {
      const [ex, ey] = eyes[i];
      ctx.fillStyle = '#291811';
      ctx.beginPath();
      safeEllipse(ctx, ex * s, ey * s, 0.036 * s, 0.040 * s);
      ctx.fill();

      // Primary crisp white upper-left catchlight
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc((ex - 0.011) * s, (ey - 0.013) * s, 0.014 * s, 0, Math.PI * 2);
      ctx.fill();

      // Secondary warm amber lower-right bounce catchlight
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc((ex + 0.011) * s, (ey + 0.013) * s, 0.007 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tiny dragon snout nostrils
    ctx.fillStyle = 'rgba(120, 53, 15, 0.55)';
    ctx.beginPath();
    ctx.arc(0.032 * s, -0.722 * s, 0.008 * s, 0, Math.PI * 2);
    ctx.arc(0.064 * s, -0.722 * s, 0.008 * s, 0, Math.PI * 2);
    ctx.fill();

    // Rosy happy smile
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(0.048 * s, -0.678 * s, 0.036 * s, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.fill();

    ctx.strokeStyle = INK_AVATAR_HEX;
    ctx.lineWidth = Math.max(1.3, s * 0.026);
    ctx.beginPath();
    ctx.arc(0.048 * s, -0.682 * s, 0.046 * s, 0.14 * Math.PI, 0.86 * Math.PI);
    ctx.stroke();

    // 10. Plump little golden arm paw
    const armTap = isSeated ? Math.sin(t * 9.5) * 0.022 * s : swing * 0.034 * s;
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = INK_AVATAR_HEX;
    ctx.lineWidth = inkInner;
    ctx.beginPath();
    safeEllipse(ctx, 0.198 * s, -0.425 * s + armTap, 0.052 * s, 0.044 * s, 0.25);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
    return true;
  }

  function getCloudSpiritHoverFloat(tOpt, bobOpt) {
    const clock = nowSec(tOpt);
    return Math.sin(clock * 3.1) * 2.8 + (Number(bobOpt) || 0);
  }

  function drawCloudSpiritStorybook(ctx, px, py, s, opts, t) {
    const isSeated = opts.pose === 'seated';
    const dirX = (opts.facing != null ? Number(opts.facing) : (opts.flip != null ? Number(opts.flip) : 1)) < 0 ? -1 : 1;
    const hoverFloat = getCloudSpiritHoverFloat(t, opts.bob);
    const sBucket = Math.round(s);

    // Cushion-soft marshmallow breathing squash-and-stretch
    const breath = Math.sin(t * 2.4);
    const squashX = 1 + breath * 0.030;
    const squashY = 1 - breath * 0.026;

    const inkOuter = Math.max(1.5, s * 0.033);
    const inkInner = Math.max(1.15, s * 0.022);

    ctx.save();
    if (Number.isFinite(opts.alpha)) ctx.globalAlpha = Math.max(0, Math.min(1, Number(opts.alpha)));
    ctx.translate(Math.round(px), Math.round(py));

    if (!opts.noShadow) {
      const lift = Math.max(0, (hoverFloat + 3) / 10);
      drawGroundedWarmShadow(ctx, isSeated ? -1 : 1, s * 0.30 * squashX, s * 0.10, lift);
    }

    ctx.translate(0, (isSeated ? 4 : -3) - hoverFloat);
    ctx.scale(dirX * squashX, squashY);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 1. Warm golden-hour rim aura behind marshmallow cloud
    ctx.fillStyle = cachedRadialGradient(
      ctx,
      `cs_aura|${sBucket}`,
      0, -0.49 * s, 0.08 * s,
      0, -0.49 * s, 0.38 * s,
      [
        [0.0, 'rgba(254, 243, 199, 0.45)'],
        [0.58, 'rgba(253, 224, 71, 0.22)'],
        [1.0, 'rgba(186, 230, 253, 0.00)'],
      ],
      'rgba(254, 243, 199, 0.26)'
    );
    ctx.beginPath();
    safeEllipse(ctx, 0, -0.49 * s, 0.36 * s, 0.31 * s);
    ctx.fill();

    // 2. Scalloped marshmallow cloud puffs: `#3d2817` ink -> golden-cream rim -> warm subsurface -> fluffy white
    const puffs = [
      [ 0.00, -0.48, 0.235],
      [-0.18, -0.42, 0.152],
      [ 0.18, -0.42, 0.152],
      [-0.12, -0.60, 0.158],
      [ 0.11, -0.60, 0.158],
      [ 0.00, -0.66, 0.162],
      [-0.09, -0.30, 0.128],
      [ 0.09, -0.30, 0.128],
    ];

    // Layer A: Warm `#3d2817` organic picture-book ink silhouette
    ctx.fillStyle = INK_AVATAR_HEX;
    for (let i = 0; i < puffs.length; i++) {
      const [cxp, cyp, cr] = puffs[i];
      ctx.beginPath();
      ctx.arc(cxp * s, cyp * s, (cr + 0.030) * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Layer B: Sunlit golden-cream outer rim (`#fde68a` / `#fef3c7`)
    ctx.fillStyle = '#fde68a';
    for (let i = 0; i < puffs.length; i++) {
      const [cxp, cyp, cr] = puffs[i];
      ctx.beginPath();
      ctx.arc((cxp - 0.006) * s, (cyp - 0.006) * s, (cr + 0.006) * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Layer C: Warm sky-peach lower subsurface bounce
    ctx.fillStyle = '#e0f2fe';
    for (let i = 0; i < puffs.length; i++) {
      const [cxp, cyp, cr] = puffs[i];
      ctx.beginPath();
      ctx.arc((cxp + 0.005) * s, (cyp + 0.012) * s, cr * 0.98 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Layer D: Fluffy warm cream-white marshmallow fill
    ctx.fillStyle = cachedLinearGradient(
      ctx,
      `cs_fill|${sBucket}`,
      0, -0.80 * s, 0, -0.20 * s,
      [
        [0.0, '#ffffff'],
        [0.68, '#fffdf7'],
        [1.0, '#fef3c7'],
      ],
      '#fffdf9'
    );
    for (let i = 0; i < puffs.length; i++) {
      const [cxp, cyp, cr] = puffs[i];
      ctx.beginPath();
      ctx.arc(cxp * s, (cyp - 0.004) * s, cr * 0.94 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Delicate inner cloud volume dimple
    ctx.strokeStyle = 'rgba(180, 130, 90, 0.24)';
    ctx.lineWidth = Math.max(1.0, s * 0.018);
    ctx.beginPath();
    ctx.arc(-0.08 * s, -0.35 * s, 0.075 * s, 0.18 * Math.PI, 0.78 * Math.PI);
    ctx.stroke();

    // 3. Tilted golden starlight halo + floating 4-point star charm
    const haloY = -0.875 * s + Math.sin(t * 4.2) * 1.6;
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
    ctx.lineWidth = Math.max(1.2, s * 0.024);
    ctx.beginPath();
    safeEllipse(ctx, 0.01 * s, haloY + 0.03 * s, 0.155 * s, 0.044 * s, -0.10);
    ctx.stroke();

    drawFourPointStar(ctx, 0.01 * s, haloY - 0.01 * s, 0.078 * s, '#fde047', INK_AVATAR_HEX, inkInner);

    // Tiny twinkling golden motes beside halo
    const twinkle = 0.55 + 0.45 * Math.sin(t * 5.6);
    ctx.fillStyle = `rgba(251, 191, 36, ${twinkle.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(-0.18 * s, haloY + 0.05 * s, 0.018 * s, 0, Math.PI * 2);
    ctx.arc(0.19 * s, haloY + 0.02 * s, 0.015 * s, 0, Math.PI * 2);
    ctx.fill();

    // 4. Soft peachy-rose cheeks
    const cheeks = [[-0.112, -0.458], [0.172, -0.458]];
    for (let i = 0; i < cheeks.length; i++) {
      const [cxp, cyp] = cheeks[i];
      ctx.fillStyle = cachedRadialGradient(
        ctx,
        `cs_chk|${sBucket}|${i}`,
        cxp * s, cyp * s, 0.004 * s,
        cxp * s, cyp * s, 0.054 * s,
        [
          [0.0, 'rgba(251, 113, 133, 0.56)'],
          [0.7, 'rgba(253, 164, 175, 0.22)'],
          [1.0, 'rgba(253, 164, 175, 0.00)'],
        ],
        'rgba(251, 113, 133, 0.45)'
      );
      ctx.beginPath();
      ctx.arc(cxp * s, cyp * s, 0.054 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Sleepy-happy eyes (glossy warm-ink eyes with cozy sleepy upper lids + periodic happy crescent!)
    const eyes = [[-0.048, -0.515], [0.112, -0.515]];
    const isCrescentSmile = (t % 4.8) > 4.45;
    ctx.strokeStyle = INK_AVATAR_HEX;
    ctx.lineWidth = Math.max(1.35, s * 0.026);

    for (let i = 0; i < eyes.length; i++) {
      const [ex, ey] = eyes[i];
      if (isCrescentSmile) {
        ctx.beginPath();
        ctx.arc(ex * s, (ey + 0.012) * s, 0.034 * s, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#2b1810';
        ctx.beginPath();
        safeEllipse(ctx, ex * s, ey * s, 0.033 * s, 0.035 * s);
        ctx.fill();

        // Glossy catchlights
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc((ex - 0.010) * s, (ey - 0.010) * s, 0.012 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc((ex + 0.009) * s, (ey + 0.011) * s, 0.006 * s, 0, Math.PI * 2);
        ctx.fill();

        // Cozy sleepy-happy upper eyelid curve
        ctx.beginPath();
        ctx.moveTo((ex - 0.038) * s, (ey - 0.016) * s);
        ctx.quadraticCurveTo(ex * s, (ey - 0.036) * s, (ex + 0.038) * s, (ey - 0.014) * s);
        ctx.stroke();
      }
    }

    // Cozy ':3' marshmallow smile
    ctx.strokeStyle = INK_AVATAR_HEX;
    ctx.lineWidth = Math.max(1.3, s * 0.024);
    ctx.beginPath();
    ctx.moveTo(0.000 * s, -0.455 * s);
    ctx.quadraticCurveTo(0.016 * s, -0.430 * s, 0.032 * s, -0.458 * s);
    ctx.quadraticCurveTo(0.048 * s, -0.430 * s, 0.064 * s, -0.455 * s);
    ctx.stroke();

    ctx.restore();
    return true;
  }

  /**
   * Renders a hand-painted picture-book character avatar (`nailong` or `cloudspirit`),
   * or optionally adds a warm sunlit rim-glow + grounded shadow for `.webp` sprite species.
   */
  function drawStorybookAvatar(ctx, speciesId, x, y, sizePx, opts = {}) {
    if (!ctx) return false;
    const s = Math.max(24, Number(sizePx) || 54);
    const t = nowSec(opts.t != null ? opts.t : opts.time);
    const norm = normalizeSpeciesId(speciesId);

    if (norm === 'nailong') {
      return drawNailongStorybook(ctx, x, y, s, opts, t);
    }
    if (norm === 'cloudspirit') {
      return drawCloudSpiritStorybook(ctx, x, y, s, opts, t);
    }

    if (opts.drawRimGlow || typeof opts.renderSpriteFn === 'function') {
      drawWarmSpriteRimGlow(ctx, x, y, s, opts);
      if (typeof opts.renderSpriteFn === 'function') {
        opts.renderSpriteFn();
      }
      return true;
    }

    return false;
  }

  // ==========================================================================
  // 4. COZY HAND-INKED ROUNDED-PIXEL STICKER PET (`drawStorybookPixelPet`)
  // ==========================================================================

  const stickerCanvasCache = new Map();

  function clearStickerCache() {
    stickerCanvasCache.clear();
  }

  function renderPixelGridAsCozySticker(targetCtx, rows, palette, scale, padPx) {
    const gh = rows.length;
    let gw = 1;
    for (let i = 0; i < gh; i++) {
      if (typeof rows[i] === 'string' && rows[i].length > gw) gw = rows[i].length;
    }

    const activeCells = [];
    for (let ry = 0; ry < gh; ry++) {
      const line = rows[ry] || '';
      for (let rx = 0; rx < line.length; rx++) {
        const ch = line[rx];
        if (!ch || ch === '.' || ch === ' ') continue;
        const col = palette && palette[ch];
        if (!col) continue;
        activeCells.push({
          cx: padPx + (rx + 0.5) * scale,
          cy: padPx + (ry + 0.5) * scale,
          x0: padPx + rx * scale,
          y0: padPx + ry * scale,
          col,
        });
      }
    }

    if (activeCells.length === 0) return false;

    // Pass 1: Soft `#3b2516` hand-inked outer sticker silhouette (overlapping circles = zero jagged corners!)
    targetCtx.fillStyle = INK_STICKER_HEX;
    const rOuter = scale * 1.12;
    for (let i = 0; i < activeCells.length; i++) {
      const cell = activeCells[i];
      targetCtx.beginPath();
      targetCtx.arc(cell.cx, cell.cy, rOuter, 0, Math.PI * 2);
      targetCtx.fill();
    }

    // Pass 2: Warm cream inner sticker rim (`#fff7e6`)
    targetCtx.fillStyle = CREAM_RIM_HEX;
    const rCream = scale * 0.80;
    for (let i = 0; i < activeCells.length; i++) {
      const cell = activeCells[i];
      targetCtx.beginPath();
      targetCtx.arc(cell.cx, cell.cy, rCream, 0, Math.PI * 2);
      targetCtx.fill();
    }

    // Pass 3: Cozy rounded-pixel enamel tiles + warm sunlit bevel kiss
    const cornerR = scale * 0.28;
    for (let i = 0; i < activeCells.length; i++) {
      const cell = activeCells[i];
      targetCtx.fillStyle = cell.col;
      roundedRectPath(targetCtx, cell.x0 - 0.15, cell.y0 - 0.15, scale + 0.3, scale + 0.3, cornerR);
      targetCtx.fill();

      // Subtle top-left ceramic sheen
      targetCtx.fillStyle = 'rgba(255, 251, 235, 0.24)';
      targetCtx.fillRect(cell.x0 + 0.4, cell.y0 + 0.4, Math.max(1, scale * 0.55), Math.max(0.8, scale * 0.28));
    }

    return true;
  }

  function getCachedPixelStickerCanvases(customPet) {
    if (
      typeof document === 'undefined' ||
      typeof document.createElement !== 'function' ||
      !customPet ||
      !Array.isArray(customPet.pixelFrames) ||
      customPet.pixelFrames.length === 0 ||
      !customPet.palette
    ) {
      return null;
    }

    const cacheKey = `pix_${customPet.id || customPet.name || 'pet'}_${customPet.pixelFrames.length}_${(customPet.pixelFrames[0] && customPet.pixelFrames[0][0]) || ''}`;
    if (stickerCanvasCache.has(cacheKey)) {
      return stickerCanvasCache.get(cacheKey);
    }
    if (stickerCanvasCache.size > 24) {
      const oldest = stickerCanvasCache.keys().next().value;
      if (oldest) stickerCanvasCache.delete(oldest);
    }

    const scale = 4;
    const padPx = 6;
    const frames = [];

    customPet.pixelFrames.slice(0, 4).forEach(rows => {
      if (!Array.isArray(rows) || rows.length < 2) return;
      const gh = rows.length;
      const gw = Math.max(...rows.map(r => (typeof r === 'string' ? r.length : 0)), 1);
      const c = document.createElement('canvas');
      c.width = Math.ceil(gw * scale + padPx * 2);
      c.height = Math.ceil(gh * scale + padPx * 2);
      const pctx = c.getContext && c.getContext('2d');
      if (!pctx) return;
      pctx.imageSmoothingEnabled = false;
      if (renderPixelGridAsCozySticker(pctx, rows, customPet.palette, scale, padPx)) {
        frames.push(c);
      }
    });

    if (frames.length > 0) {
      stickerCanvasCache.set(cacheKey, frames);
      return frames;
    }
    return null;
  }

  function resolveBitmapDrawable(bitmapOrNull, frameClock) {
    if (!bitmapOrNull) return null;
    if (Array.isArray(bitmapOrNull) && bitmapOrNull.length > 0) {
      return bitmapOrNull[Math.floor(frameClock) % bitmapOrNull.length];
    }
    if (typeof bitmapOrNull === 'object') {
      if (Array.isArray(bitmapOrNull.images) && bitmapOrNull.images.length > 0) {
        const ready = bitmapOrNull.images.filter(im => im && (im.complete === undefined || (im.complete && im.naturalWidth > 0)));
        if (ready.length > 0) return ready[Math.floor(frameClock) % ready.length];
      }
      if (Array.isArray(bitmapOrNull.pixelCanvases) && bitmapOrNull.pixelCanvases.length > 0) {
        return bitmapOrNull.pixelCanvases[Math.floor(frameClock) % bitmapOrNull.pixelCanvases.length];
      }
      if (bitmapOrNull.width > 0 || bitmapOrNull.naturalWidth > 0 || bitmapOrNull._isMockBitmap) {
        return bitmapOrNull;
      }
    }
    return null;
  }

  function getCachedImageStickerCanvas(drawable, petIdHint) {
    if (
      typeof document === 'undefined' ||
      typeof document.createElement !== 'function' ||
      !drawable
    ) {
      return null;
    }
    const srcTag = drawable.src ? String(drawable.src).slice(-36) : `${drawable.width || 46}x${drawable.height || 46}`;
    const cacheKey = `bmp_${petIdHint || 'pet'}_${srcTag}`;
    if (stickerCanvasCache.has(cacheKey)) {
      return stickerCanvasCache.get(cacheKey);
    }
    if (stickerCanvasCache.size > 24) {
      const oldest = stickerCanvasCache.keys().next().value;
      if (oldest) stickerCanvasCache.delete(oldest);
    }

    const baseH = 44;
    const rawW = drawable.naturalWidth || drawable.width || 44;
    const rawH = Math.max(1, drawable.naturalHeight || drawable.height || 44);
    const baseW = Math.round(baseH * (rawW / rawH));
    const pad = 6;
    const superScale = 3;
    const logW = baseW + pad * 2;
    const logH = baseH + pad * 2;
    const cw = logW * superScale;
    const ch = logH * superScale;

    try {
      const tintCanvas = document.createElement('canvas');
      tintCanvas.width = cw;
      tintCanvas.height = ch;
      const tctx = tintCanvas.getContext('2d');

      const outCanvas = document.createElement('canvas');
      outCanvas.width = cw;
      outCanvas.height = ch;
      const octx = outCanvas.getContext('2d');
      if (!tctx || !octx) return null;
      tctx.imageSmoothingEnabled = true;
      octx.imageSmoothingEnabled = true;
      if ('imageSmoothingQuality' in tctx) tctx.imageSmoothingQuality = 'high';
      if ('imageSmoothingQuality' in octx) octx.imageSmoothingQuality = 'high';

      const angles = 8;
      // 1) Stamp outer `#3b2516` contour at 3x supersampled resolution
      tctx.clearRect(0, 0, cw, ch);
      tctx.save();
      tctx.scale(superScale, superScale);
      for (let i = 0; i < angles; i++) {
        const a = (i / angles) * Math.PI * 2;
        tctx.drawImage(drawable, pad + Math.cos(a) * 3.4, pad + Math.sin(a) * 3.4, baseW, baseH);
      }
      tctx.restore();
      tctx.globalCompositeOperation = 'source-in';
      tctx.fillStyle = INK_STICKER_HEX;
      tctx.fillRect(0, 0, cw, ch);
      tctx.globalCompositeOperation = 'source-over';
      octx.drawImage(tintCanvas, 0, 0);

      // 2) Stamp inner warm cream `#fff7e6` rim
      tctx.clearRect(0, 0, cw, ch);
      tctx.save();
      tctx.scale(superScale, superScale);
      for (let i = 0; i < angles; i++) {
        const a = (i / angles) * Math.PI * 2;
        tctx.drawImage(drawable, pad + Math.cos(a) * 1.8, pad + Math.sin(a) * 1.8, baseW, baseH);
      }
      tctx.restore();
      tctx.globalCompositeOperation = 'source-in';
      tctx.fillStyle = CREAM_RIM_HEX;
      tctx.fillRect(0, 0, cw, ch);
      tctx.globalCompositeOperation = 'source-over';
      octx.drawImage(tintCanvas, 0, 0);

      // 3) Crisp 3x foreground pet image
      octx.save();
      octx.scale(superScale, superScale);
      octx.drawImage(drawable, pad, pad, baseW, baseH);
      octx.restore();

      stickerCanvasCache.set(cacheKey, outCanvas);
      return outCanvas;
    } catch (_) {
      return null;
    }
  }

  /**
   * Renders a 16×16 DIY pixel pet or custom sprite inside a cozy rounded-pixel
   * hand-inked sticker silhouette (`#3b2516` outer contour + warm cream inner rim
   * + grounded warm shadow + bouncy hop arc).
   */
  function drawStorybookPixelPet(ctx, px, py, customPet, facing, t, bitmapOrNull) {
    if (!ctx) return false;

    const clock = nowSec(t);
    const rawPet = customPet && typeof customPet === 'object' ? customPet : {};
    const iconicVis = global.OasisModules?.PetGardenAI?.resolveRecognizablePetVisuals?.(rawPet) || null;
    const pet = iconicVis
      ? {
          id: `iconic_${iconicVis.archetypeKey}_${iconicVis.palette?.B || ''}`,
          name: rawPet.name,
          auraHex: rawPet.auraHex || iconicVis.auraHex,
          movementStyle: rawPet.movementStyle || iconicVis.movementStyle,
          vfxStyle: rawPet.vfxStyle || iconicVis.vfxStyle,
          pixelFrames: iconicVis.frames,
          palette: iconicVis.palette,
        }
      : rawPet;
    const auraHex = String(pet.auraHex || pet.color || '#f59e0b');
    const moveStyle = String(pet.movementStyle || 'bouncy_waddle');
    const vfxStyle = String(pet.vfxStyle || 'starlight');
    const dirX = (facing != null ? Number(facing) : 1) < 0 ? -1 : 1;

    // Bouncy hop arc + playful squash-and-stretch
    let hopFreq = 6.8;
    let hopAmp = 4.2;
    if (moveStyle === 'hero_hover') {
      hopFreq = 3.6;
      hopAmp = 3.0;
    } else if (moveStyle === 'swift_dash') {
      hopFreq = 10.2;
      hopAmp = 4.8;
    }
    const wave = Math.sin(clock * hopFreq);
    const hopArc = moveStyle === 'hero_hover'
      ? 5.2 + wave * hopAmp
      : Math.abs(wave) * hopAmp;

    const contactPhase = 1 - Math.min(1, hopArc / Math.max(1, hopAmp));
    const stretchX = 1 + contactPhase * 0.065;
    const stretchY = 1 - contactPhase * 0.052;
    const hopTilt = Math.cos(clock * hopFreq) * 0.045 * dirX;

    ctx.save();
    ctx.translate(Math.round(px), Math.round(py));

    // 1. Grounded warm storybook shadow + subtle hand-inked aura ring
    drawGroundedWarmShadow(ctx, 1.5, 20, 8.5, Math.min(1, hopArc / 8));

    ctx.save();
    ctx.globalAlpha = 0.52;
    ctx.strokeStyle = auraHex;
    ctx.lineWidth = 1.6;
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash([4, 3]);
      ctx.lineDashOffset = -clock * 14;
    }
    ctx.beginPath();
    safeEllipse(ctx, 0, 1.5, 17.5, 7.2);
    ctx.stroke();
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);
    ctx.restore();

    // 2. Render sticker silhouette in hopping local space
    ctx.save();
    ctx.translate(0, -hopArc);
    ctx.scale(dirX * stretchX, stretchY);
    ctx.rotate(hopTilt);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const cachedPixFrames = getCachedPixelStickerCanvases(pet);
    const hasPixelGrid = Array.isArray(pet.pixelFrames) && pet.pixelFrames.length > 0 && pet.palette;
    const resolvedBmp = resolveBitmapDrawable(bitmapOrNull, clock * 3.8);

    if (cachedPixFrames && cachedPixFrames.length > 0) {
      // Browser fast-path for 16×16 rounded-pixel sticker frames (pixel-crisp at 2K-4K!)
      const frameCvs = cachedPixFrames[Math.floor(clock * 3.8) % cachedPixFrames.length];
      const targetH = 48;
      const targetW = targetH * (frameCvs.width / Math.max(1, frameCvs.height));
      const prevSmooth = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(frameCvs, -targetW * 0.5, -targetH + 4, targetW, targetH);
      ctx.imageSmoothingEnabled = prevSmooth;
    } else if (hasPixelGrid && !resolvedBmp) {
      // Direct context rounded-pixel sticker rendering (works in headless Node & mock canvas!)
      const rows = pet.pixelFrames[Math.floor(clock * 3.8) % pet.pixelFrames.length];
      const gh = rows.length;
      const gw = Math.max(...rows.map(r => (typeof r === 'string' ? r.length : 0)), 1);
      const scale = Math.min(2.7, 40 / Math.max(gw, gh));
      const wPx = gw * scale;
      const hPx = gh * scale;
      ctx.save();
      ctx.translate(-wPx * 0.5, -hPx + 1);
      renderPixelGridAsCozySticker(ctx, rows, pet.palette, scale, 0);
      ctx.restore();
    } else if (resolvedBmp) {
      const stickerBmp = getCachedImageStickerCanvas(resolvedBmp, pet.id || pet.name);
      if (stickerBmp) {
        const targetH = 50;
        const targetW = targetH * (stickerBmp.width / Math.max(1, stickerBmp.height));
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(stickerBmp, -targetW * 0.5, -targetH + 5, targetW, targetH);
      } else {
        // Cozy hand-inked sticker backing medallion + foreground bitmap draw
        const rawW = resolvedBmp.naturalWidth || resolvedBmp.width || 44;
        const rawH = Math.max(1, resolvedBmp.naturalHeight || resolvedBmp.height || 44);
        const targetH = 44;
        const targetW = targetH * (rawW / rawH);

        ctx.fillStyle = CREAM_RIM_HEX;
        ctx.strokeStyle = INK_STICKER_HEX;
        ctx.lineWidth = 3.2;
        roundedRectPath(ctx, -targetW * 0.5 - 3, -targetH - 1, targetW + 6, targetH + 6, 12);
        ctx.fill();
        ctx.stroke();

        if (typeof ctx.drawImage === 'function') {
          ctx.drawImage(resolvedBmp, -targetW * 0.5, -targetH + 2, targetW, targetH);
        }
      }
    } else {
      // Adorable fallback storybook spirit droplet token inside `#3b2516` + cream sticker rim
      ctx.fillStyle = INK_STICKER_HEX;
      ctx.beginPath();
      safeEllipse(ctx, 0, -21, 18.5, 19.5);
      ctx.fill();

      ctx.fillStyle = CREAM_RIM_HEX;
      ctx.beginPath();
      safeEllipse(ctx, 0, -21, 15.8, 16.8);
      ctx.fill();

      ctx.fillStyle = auraHex;
      ctx.beginPath();
      safeEllipse(ctx, 0, -21, 13.4, 14.4);
      ctx.fill();

      ctx.fillStyle = '#291811';
      ctx.beginPath();
      ctx.arc(-4.2, -22, 2.1, 0, Math.PI * 2);
      ctx.arc(4.8, -22, 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-4.8, -22.8, 0.85, 0, Math.PI * 2);
      ctx.arc(4.2, -22.8, 0.85, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // 3. Charming hand-inked micro-motifs around sticker pet
    for (let i = 0; i < 2; i++) {
      const phase = clock * 2.8 + i * Math.PI;
      const mx = Math.cos(phase) * 19;
      const my = -18 - hopArc * 0.55 + Math.sin(phase) * 5.5;
      const dotCol = vfxStyle === 'flame_puff'
        ? (i === 0 ? '#fb923c' : '#fde047')
        : (i === 0 ? '#fde047' : auraHex);
      drawFourPointStar(ctx, mx, my, 3.3, dotCol, INK_STICKER_HEX, 0.9);
    }

    ctx.restore();
    return true;
  }

  let boundPetStateRef = null;

  function initStorybookArt(ctx) {
    const ds = (ctx && ctx.state) || global.DioramaState || null;
    if (ds && ds !== boundPetStateRef && typeof ds.on === 'function') {
      boundPetStateRef = ds;
      try {
        ds.on('customPet:forged', clearStickerCache);
        ds.on('customPet:updated', clearStickerCache);
      } catch (_) {}
    }
    return true;
  }

  const StorybookArt = Object.freeze({
    VERSION: '24.0.0',
    init: initStorybookArt,
    drawStorybookAvatar,
    drawStorybookPixelPet,
    drawWarmSpriteRimGlow,
    getCloudSpiritHoverFloat,
    isStorybookVectorSpecies,
    clearStickerCache,
    INK_AVATAR_HEX,
    INK_STICKER_HEX,
    CREAM_RIM_HEX,
  });

  if (typeof OasisModules.register === 'function') {
    OasisModules.register('StorybookArt', StorybookArt);
  } else {
    OasisModules.StorybookArt = StorybookArt;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      StorybookArt,
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
