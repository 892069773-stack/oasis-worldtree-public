#!/usr/bin/env python3
"""
Crisp Pixel-Art Quantizer, Anti-Spike Cleaner & 4-Connected Sharp Outline Builder
for Oasis Studio Global Product Division Oasis Four-Country Courtyard Daily Easter-Egg Cameos (16 sprites).

Key guarantees requested by user:
  1. 1:1 faithful pixel-art likeness onto a clean logical pixel grid (64x64)
  2. Anti-spike / de-jaggy morphological cleanup (no spiky 1px needles or sawtooth jaggies)
  3. Edge-preserving sharpening + clean flat-color palette (zero dithering mud, zero alpha halo)
  4. Uniform 1-pixel 4-connected dark ink outline (#1C1714) for crisp rounded-feeling pixel silhouettes
  5. Exact 4x nearest-neighbor export (256x256 lossless PNG)
"""
import collections
import os
import sys
from PIL import Image, ImageEnhance, ImageFilter

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "sprites", "cameos")
PREVIEW_OUT = "/tmp/oasis_preview_artifact.png"

GRID_SIZE = 64        # Final logical pixel grid (64x64)
INNER_SIZE = 60       # Character fits within 60x60 leaving 2px margin for crisp 1px outline
EXPORT_SCALE = 4      # 64 * 4 = 256x256 exact integer nearest-neighbor PNG
OUTLINE_RGBA = (28, 23, 20, 255)  # Warm deep ink (#1C1714) matching Oasis storybook ink


def is_bg_magenta(r, g, b, bg_rgb):
    br, bg, bb = bg_rgb
    dist = abs(r - br) + abs(g - bg) + abs(b - bb)
    # Strong magenta signature: both R and B clearly dominate G
    mag_margin = min(r, b) - g
    if dist < 95 and mag_margin > 35:
        return True
    if mag_margin > 70 and r > 150 and b > 140 and g < 130:
        return True
    if dist < 55:
        return True
    return False


def estimate_bg_rgb(img):
    px = img.load()
    w, h = img.size
    samples = []
    for y in (2, 6, h - 7, h - 3):
        for x in (2, 6, w - 7, w - 3):
            r, g, b = px[x, y][:3]
            samples.append((r, g, b))
    rs = sorted(s[0] for s in samples)
    gs = sorted(s[1] for s in samples)
    bs = sorted(s[2] for s in samples)
    mid = len(samples) // 2
    return (rs[mid], gs[mid], bs[mid])


def find_clean_split(img, axis):
    """Find the purest background row/col near the 50% midpoint (±9%) so no sprite is clipped."""
    rgb = img.convert("RGB")
    px = rgb.load()
    w, h = rgb.size
    bg = estimate_bg_rgb(rgb)
    if axis == "x":
        lo, hi = int(w * 0.41), int(w * 0.59)
        best_pos, best_fg = w // 2, 10**9
        for x in range(lo, hi, 2):
            fg = 0
            for y in range(0, h, 4):
                r, g, b = px[x, y]
                if not is_bg_magenta(r, g, b, bg):
                    fg += 1
            if fg < best_fg or (fg == best_fg and abs(x - w // 2) < abs(best_pos - w // 2)):
                best_fg = fg
                best_pos = x
        return best_pos
    else:
        lo, hi = int(h * 0.41), int(h * 0.59)
        best_pos, best_fg = h // 2, 10**9
        for y in range(lo, hi, 2):
            fg = 0
            for x in range(0, w, 4):
                r, g, b = px[x, y]
                if not is_bg_magenta(r, g, b, bg):
                    fg += 1
            if fg < best_fg or (fg == best_fg and abs(y - h // 2) < abs(best_pos - h // 2)):
                best_fg = fg
                best_pos = y
        return best_pos


def extract_foreground_rgba(quad_img):
    """Flood-fill remove outer magenta bg + enclosed pure magenta pockets + defringe spill."""
    rgb = quad_img.convert("RGB")
    w, h = rgb.size
    px = rgb.load()
    bg = estimate_bg_rgb(rgb)

    visited = bytearray(w * h)
    is_bg = bytearray(w * h)
    q = collections.deque()

    def try_push(x, y):
        idx = y * w + x
        if visited[idx]:
            return
        r, g, b = px[x, y]
        if is_bg_magenta(r, g, b, bg):
            visited[idx] = 1
            is_bg[idx] = 1
            q.append((x, y))

    for x in range(w):
        try_push(x, 0)
        try_push(x, h - 1)
    for y in range(h):
        try_push(0, y)
        try_push(w - 1, y)

    while q:
        cx, cy = q.popleft()
        if cx > 0:
            try_push(cx - 1, cy)
        if cx + 1 < w:
            try_push(cx + 1, cy)
        if cy > 0:
            try_push(cx, cy - 1)
        if cy + 1 < h:
            try_push(cx, cy + 1)

    # Also knock out strongly pure enclosed magenta pockets (between legs/arms/handles)
    br, bg_g, bb = bg
    for y in range(h):
        row_off = y * w
        for x in range(w):
            idx = row_off + x
            if is_bg[idx]:
                continue
            r, g, b = px[x, y]
            dist = abs(r - br) + abs(g - bg_g) + abs(b - bb)
            if dist < 68 and (min(r, b) - g) > 72:
                is_bg[idx] = 1

    # Remove tiny disconnected stray background-edge fragments (keep primary component + nearby accessories)
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    opx = out.load()
    for y in range(h):
        row_off = y * w
        for x in range(w):
            if not is_bg[row_off + x]:
                r, g, b = px[x, y]
                # Spill suppression on edge pixels touching magenta
                touches_bg = False
                for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and is_bg[ny * w + nx]:
                        touches_bg = True
                        break
                if touches_bg and (min(r, b) - g) > 28:
                    # Drop anti-aliased pink halo pixel cleanly
                    continue
                opx[x, y] = (r, g, b, 255)
    return out


def keep_main_components(rgba):
    """Drop tiny stray speckles (< 0.4% of largest component) while preserving real accessories."""
    w, h = rgba.size
    px = rgba.load()
    seen = bytearray(w * h)
    comps = []
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 0 or seen[y * w + x]:
                continue
            q = collections.deque([(x, y)])
            seen[y * w + x] = 1
            pts = []
            while q:
                cx, cy = q.popleft()
                pts.append((cx, cy))
                for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    nx, ny = cx + dx, cy + dy
                    if 0 <= nx < w and 0 <= ny < h:
                        idx = ny * w + nx
                        if not seen[idx] and px[nx, ny][3] > 0:
                            seen[idx] = 1
                            q.append((nx, ny))
            comps.append(pts)
    if not comps:
        return rgba
    max_len = max(len(c) for c in comps)
    min_keep = max(25, int(max_len * 0.008))
    for c in comps:
        if len(c) < min_keep:
            for cx, cy in c:
                px[cx, cy] = (0, 0, 0, 0)
    return rgba


def pixelize_and_sharpen(quad_img):
    """
    Convert a single character quadrant into a razor-sharp, non-spiky 64x64 logical pixel sprite
    with 4-connected dark ink outline and clean quantized palette, then return (grid64, scaled256).
    """
    fg = extract_foreground_rgba(quad_img)
    fg = keep_main_components(fg)

    bbox = fg.getbbox()
    if not bbox:
        empty = Image.new("RGBA", (GRID_SIZE, GRID_SIZE), (0, 0, 0, 0))
        return empty, empty.resize((GRID_SIZE * EXPORT_SCALE, GRID_SIZE * EXPORT_SCALE), Image.NEAREST)

    cropped = fg.crop(bbox)
    cw, ch = cropped.size

    # Sharpen RGB slightly before block sampling so crisp features survive grid quantization
    r_ch, g_ch, b_ch, a_ch = cropped.split()
    rgb_crop = Image.merge("RGB", (r_ch, g_ch, b_ch))
    rgb_crop = rgb_crop.filter(ImageFilter.UnsharpMask(radius=1.2, percent=135, threshold=2))
    rgb_crop = ImageEnhance.Contrast(rgb_crop).enhance(1.08)
    rgb_crop = ImageEnhance.Color(rgb_crop).enhance(1.08)
    r2, g2, b2 = rgb_crop.split()
    cropped = Image.merge("RGBA", (r2, g2, b2, a_ch))

    # Fit proportionally inside INNER_SIZE x INNER_SIZE (bottom-centered for consistent feet grounding)
    scale = min(INNER_SIZE / float(cw), INNER_SIZE / float(ch))
    tw = max(8, int(round(cw * scale)))
    th = max(8, int(round(ch * scale)))

    # Block-level crisp quantization onto (tw, th) — NEVER average with transparent pixels!
    cpx = cropped.load()
    grid_rgb = [[None] * GRID_SIZE for _ in range(GRID_SIZE)]
    grid_a = [[0] * GRID_SIZE for _ in range(GRID_SIZE)]

    off_x = (GRID_SIZE - tw) // 2
    off_y = GRID_SIZE - 2 - th  # 2px bottom margin for crisp 1px outline + safe edge

    for gy in range(th):
        y0 = int(gy * ch / th)
        y1 = max(y0 + 1, int((gy + 1) * ch / th))
        for gx in range(tw):
            x0 = int(gx * cw / tw)
            x1 = max(x0 + 1, int((gx + 1) * cw / tw))
            opaque_cols = []
            total = 0
            for sy in range(y0, min(ch, y1)):
                for sx in range(x0, min(cw, x1)):
                    total += 1
                    pr, pg, pb, pa = cpx[sx, sy]
                    if pa >= 128:
                        opaque_cols.append((pr, pg, pb))
            if not total or len(opaque_cols) < total * 0.44:
                continue
            # Median color of opaque pixels in cell -> crisp edge without muddy blur!
            opaque_cols.sort(key=lambda c: c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114)
            med = opaque_cols[len(opaque_cols) // 2]
            px_x = off_x + gx
            px_y = off_y + gy
            if 1 <= px_x < GRID_SIZE - 1 and 1 <= px_y < GRID_SIZE - 1:
                grid_a[px_y][px_x] = 1
                grid_rgb[px_y][px_x] = med

    # === ANTI-SPIKE / DE-JAGGY MORPHOLOGICAL CLEANUP ("像素的边缘不能尖尖的") ===
    # Pass 1 & 2: Remove protruding 1-pixel spikes (opaque pixels with <= 1 opaque 4-neighbor)
    for _ in range(2):
        to_erase = []
        for y in range(1, GRID_SIZE - 1):
            for x in range(1, GRID_SIZE - 1):
                if not grid_a[y][x]:
                    continue
                n4 = grid_a[y - 1][x] + grid_a[y + 1][x] + grid_a[y][x - 1] + grid_a[y][x + 1]
                if n4 <= 1:
                    to_erase.append((x, y))
        for x, y in to_erase:
            grid_a[y][x] = 0
            grid_rgb[y][x] = None

    # Pass 3: Fill 1-pixel jagged concave pinholes (transparent pixel with >= 3 opaque 4-neighbors)
    to_fill = []
    for y in range(1, GRID_SIZE - 1):
        for x in range(1, GRID_SIZE - 1):
            if grid_a[y][x]:
                continue
            neigh = []
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                if grid_a[y + dy][x + dx] and grid_rgb[y + dy][x + dx] is not None:
                    neigh.append(grid_rgb[y + dy][x + dx])
            if len(neigh) >= 3:
                neigh.sort(key=lambda c: c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114)
                to_fill.append((x, y, neigh[len(neigh) // 2]))
    for x, y, col in to_fill:
        grid_a[y][x] = 1
        grid_rgb[y][x] = col

    # Pass 4: Final stray-tip trim so silhouette corners are smooth & rounded, never spiky
    to_erase2 = []
    for y in range(1, GRID_SIZE - 1):
        for x in range(1, GRID_SIZE - 1):
            if not grid_a[y][x]:
                continue
            n4 = grid_a[y - 1][x] + grid_a[y + 1][x] + grid_a[y][x - 1] + grid_a[y][x + 1]
            if n4 <= 1:
                to_erase2.append((x, y))
    for x, y in to_erase2:
        grid_a[y][x] = 0
        grid_rgb[y][x] = None

    # === CRISP PALETTE QUANTIZATION (Zero dithering speckles, vivid flat pixel blocks) ===
    temp_rgb = Image.new("RGB", (GRID_SIZE, GRID_SIZE), (0, 0, 0))
    tpx = temp_rgb.load()
    opaque_coords = []
    for y in range(GRID_SIZE):
        for x in range(GRID_SIZE):
            if grid_a[y][x] and grid_rgb[y][x] is not None:
                tpx[x, y] = grid_rgb[y][x]
                opaque_coords.append((x, y))

    if opaque_coords:
        # Pack opaque pixels into a 1D strip so quantization devotes ALL 36 colors strictly to the character!
        strip = Image.new("RGB", (len(opaque_coords), 1))
        spx = strip.load()
        for idx, (x, y) in enumerate(opaque_coords):
            spx[idx, 0] = grid_rgb[y][x]
        quant_strip = strip.quantize(colors=36, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
        qpx = quant_strip.load()
        for idx, (x, y) in enumerate(opaque_coords):
            grid_rgb[y][x] = qpx[idx, 0]

    # === 4-CONNECTED CRISP 1-PIXEL DARK INK OUTLINE (Smooth rounded corners, RAZOR SHARP!) ===
    grid64 = Image.new("RGBA", (GRID_SIZE, GRID_SIZE), (0, 0, 0, 0))
    gpx = grid64.load()

    for y in range(GRID_SIZE):
        for x in range(GRID_SIZE):
            if grid_a[y][x] and grid_rgb[y][x] is not None:
                r, g, b = grid_rgb[y][x]
                gpx[x, y] = (r, g, b, 255)
            else:
                # 4-connected outline check (N/S/E/W ONLY — zero spiky diagonal corner dots!)
                has_n4 = False
                for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < GRID_SIZE and 0 <= ny < GRID_SIZE and grid_a[ny][nx]:
                        has_n4 = True
                        break
                if has_n4:
                    gpx[x, y] = OUTLINE_RGBA

    scaled256 = grid64.resize((GRID_SIZE * EXPORT_SCALE, GRID_SIZE * EXPORT_SCALE), Image.NEAREST)
    return grid64, scaled256


def process_sheet(sheet_path, names_tl_tr_bl_br):
    img = Image.open(sheet_path).convert("RGB")
    w, h = img.size
    mx = find_clean_split(img, "x")
    my = find_clean_split(img, "y")
    pad = max(6, int(min(w, h) * 0.014))  # Skip any thin center quadrant divider line cleanly
    quads = [
        img.crop((0, 0, max(1, mx - pad), max(1, my - pad))),       # Top-Left
        img.crop((min(w - 1, mx + pad), 0, w, max(1, my - pad))),   # Top-Right
        img.crop((0, min(h - 1, my + pad), max(1, mx - pad), h)),   # Bottom-Left
        img.crop((min(w - 1, mx + pad), min(h - 1, my + pad), w, h)),  # Bottom-Right
    ]
    os.makedirs(OUT_DIR, exist_ok=True)
    results = []
    for cid, qimg in zip(names_tl_tr_bl_br, quads):
        _, scaled256 = pixelize_and_sharpen(qimg)
        out_path = os.path.join(OUT_DIR, f"cameo_{cid}.png")
        scaled256.save(out_path, "PNG", optimize=True)
        results.append((cid, out_path, scaled256))
        print(f"  [OK] {cid} -> {out_path} ({os.path.getsize(out_path)} bytes)")
    return results


def build_contact_sheet(all_items):
    """Build a crisp 4x4 verification sheet on warm parchment so every edge can be visually inspected."""
    cols = 4
    rows = (len(all_items) + cols - 1) // cols
    cell = 280
    sheet = Image.new("RGB", (cols * cell, rows * cell), (247, 238, 218))
    for i, (cid, _, sprite) in enumerate(all_items):
        r, c = divmod(i, cols)
        ox = c * cell + (cell - sprite.width) // 2
        oy = r * cell + (cell - sprite.height) // 2
        # Subtle tile border
        for dx in range(cell - 8):
            sheet.putpixel((c * cell + 4 + dx, r * cell + 4), (212, 198, 172))
            sheet.putpixel((c * cell + 4 + dx, r * cell + cell - 5), (212, 198, 172))
        for dy in range(cell - 8):
            sheet.putpixel((c * cell + 4, r * cell + 4 + dy), (212, 198, 172))
            sheet.putpixel((c * cell + cell - 5, r * cell + 4 + dy), (212, 198, 172))
        sheet.paste(sprite, (ox, oy), sprite)
    os.makedirs(os.path.dirname(PREVIEW_OUT), exist_ok=True)
    sheet.save(PREVIEW_OUT, "PNG")
    print(f"[PREVIEW] Contact sheet written to {PREVIEW_OUT}")


if __name__ == "__main__":
    # Usage: pixelize_courtyard_cameos.py <jp_sheet> <us_sheet> <cn_sheet> <sg_sheet>
    if len(sys.argv) != 5:
        print("Usage: pixelize_courtyard_cameos.py <jp_sheet> <us_sheet> <cn_sheet> <sg_sheet>")
        sys.exit(1)
    spec = [
        (sys.argv[1], ["jp_gojo", "jp_jotaro", "jp_naruto", "jp_luffy"]),
        (sys.argv[2], ["us_terminator", "us_bond007", "us_indy", "us_ironman"]),
        (sys.argv[3], ["cn_wukong", "cn_nezha", "cn_laozi", "cn_libai"]),
        (sys.argv[4], ["sg_jjlin", "sg_merlion", "sg_nyonya", "sg_kopiuncle"]),
    ]
    all_out = []
    for spath, names in spec:
        print(f"Processing {spath} -> {names}")
        all_out.extend(process_sheet(spath, names))
    build_contact_sheet(all_out)
