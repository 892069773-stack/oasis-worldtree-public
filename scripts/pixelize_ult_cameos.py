#!/usr/bin/env python3
"""
Crisp Pixel-Art Quantizer, Anti-Spike Cleaner & 4-Connected Sharp Outline Builder
for Oasis Studio Global Product Division Oasis Courtyard Awakened Ultimate Transformation Sprites (16 sprites).
Preserves floating accessories (Truth-Seeking Orbs, Li Bai's flying swords, music notes)
while guaranteeing zero magenta halo, zero spiky 1px needles, and crisp 4-connected ink outlines.
"""
import collections
import os
import sys
from PIL import Image, ImageEnhance, ImageFilter

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "sprites", "cameos")
PREVIEW_OUT = "/tmp/oasis_preview_artifact.png"

GRID_SIZE = 84
INNER_SIZE = 78
EXPORT_SCALE = 4  # 84 * 4 = 336x336 exact integer nearest-neighbor PNG
OUTLINE_RGBA = (28, 23, 20, 255)


def is_bg_magenta(r, g, b, bg_rgb):
    br, bg, bb = bg_rgb
    dist = abs(r - br) + abs(g - bg) + abs(b - bb)
    mag_margin = min(r, b) - g
    if dist < 95 and mag_margin > 35:
        return True
    if mag_margin > 72 and r > 150 and b > 140 and g < 130:
        return True
    if dist < 52:
        return True
    return False


def estimate_bg_rgb(img):
    px = img.load()
    w, h = img.size
    samples = []
    for y in (2, 6, h - 7, h - 3):
        for x in (2, 6, w - 7, w - 3):
            samples.append(px[x, y][:3])
    rs = sorted(s[0] for s in samples)
    gs = sorted(s[1] for s in samples)
    bs = sorted(s[2] for s in samples)
    m = len(samples) // 2
    return (rs[m], gs[m], bs[m])


def find_clean_split(img, axis):
    rgb = img.convert("RGB")
    px = rgb.load()
    w, h = rgb.size
    bg = estimate_bg_rgb(rgb)
    if axis == "x":
        lo, hi = int(w * 0.42), int(w * 0.58)
        best_pos, best_fg = w // 2, 10**9
        for x in range(lo, hi, 2):
            fg = sum(1 for y in range(0, h, 4) if not is_bg_magenta(*px[x, y], bg))
            if fg < best_fg or (fg == best_fg and abs(x - w // 2) < abs(best_pos - w // 2)):
                best_fg, best_pos = fg, x
        return best_pos
    else:
        lo, hi = int(h * 0.42), int(h * 0.58)
        best_pos, best_fg = h // 2, 10**9
        for y in range(lo, hi, 2):
            fg = sum(1 for x in range(0, w, 4) if not is_bg_magenta(*px[x, y], bg))
            if fg < best_fg or (fg == best_fg and abs(y - h // 2) < abs(best_pos - h // 2)):
                best_fg, best_pos = fg, y
        return best_pos


def extract_foreground_rgba(quad_img):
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
        if is_bg_magenta(*px[x, y], bg):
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

    br, bg_g, bb = bg
    for y in range(h):
        row_off = y * w
        for x in range(w):
            idx = row_off + x
            if is_bg[idx]:
                continue
            r, g, b = px[x, y]
            dist = abs(r - br) + abs(g - bg_g) + abs(b - bb)
            if dist < 68 and (min(r, b) - g) > 74:
                is_bg[idx] = 1

    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    opx = out.load()
    for y in range(h):
        row_off = y * w
        for x in range(w):
            if not is_bg[row_off + x]:
                r, g, b = px[x, y]
                touches_bg = False
                for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and is_bg[ny * w + nx]:
                        touches_bg = True
                        break
                if touches_bg and (min(r, b) - g) > 32:
                    continue
                opx[x, y] = (r, g, b, 255)
    return out


def pixelize_and_sharpen(quad_img):
    fg = extract_foreground_rgba(quad_img)
    bbox = fg.getbbox()
    if not bbox:
        empty = Image.new("RGBA", (GRID_SIZE, GRID_SIZE), (0, 0, 0, 0))
        return empty, empty.resize((GRID_SIZE * EXPORT_SCALE, GRID_SIZE * EXPORT_SCALE), Image.NEAREST)

    cropped = fg.crop(bbox)
    cw, ch = cropped.size
    r_ch, g_ch, b_ch, a_ch = cropped.split()
    rgb_crop = Image.merge("RGB", (r_ch, g_ch, b_ch))
    rgb_crop = rgb_crop.filter(ImageFilter.UnsharpMask(radius=1.2, percent=135, threshold=2))
    rgb_crop = ImageEnhance.Contrast(rgb_crop).enhance(1.08)
    rgb_crop = ImageEnhance.Color(rgb_crop).enhance(1.08)
    r2, g2, b2 = rgb_crop.split()
    cropped = Image.merge("RGBA", (r2, g2, b2, a_ch))

    scale = min(INNER_SIZE / float(cw), INNER_SIZE / float(ch))
    tw = max(12, int(round(cw * scale)))
    th = max(12, int(round(ch * scale)))

    cpx = cropped.load()
    grid_rgb = [[None] * GRID_SIZE for _ in range(GRID_SIZE)]
    grid_a = [[0] * GRID_SIZE for _ in range(GRID_SIZE)]

    off_x = (GRID_SIZE - tw) // 2
    off_y = GRID_SIZE - 2 - th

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
            if not total or len(opaque_cols) < total * 0.42:
                continue
            opaque_cols.sort(key=lambda c: c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114)
            med = opaque_cols[len(opaque_cols) // 2]
            px_x = off_x + gx
            px_y = off_y + gy
            if 1 <= px_x < GRID_SIZE - 1 and 1 <= px_y < GRID_SIZE - 1:
                grid_a[px_y][px_x] = 1
                grid_rgb[px_y][px_x] = med

    # Anti-spike pass (removes isolated 1px needles while preserving floating orbs/swords >= 2x2)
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

    # Fill 1px inner notches
    to_fill = []
    for y in range(1, GRID_SIZE - 1):
        for x in range(1, GRID_SIZE - 1):
            if grid_a[y][x]:
                continue
            neigh = [grid_rgb[y + dy][x + dx] for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)) if grid_a[y + dy][x + dx] and grid_rgb[y + dy][x + dx] is not None]
            if len(neigh) >= 3:
                neigh.sort(key=lambda c: c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114)
                to_fill.append((x, y, neigh[len(neigh) // 2]))
    for x, y, col in to_fill:
        grid_a[y][x] = 1
        grid_rgb[y][x] = col

    # Crisp 44-color flat palette quantization
    opaque_coords = [(x, y) for y in range(GRID_SIZE) for x in range(GRID_SIZE) if grid_a[y][x] and grid_rgb[y][x] is not None]
    if opaque_coords:
        strip = Image.new("RGB", (len(opaque_coords), 1))
        spx = strip.load()
        for idx, (x, y) in enumerate(opaque_coords):
            spx[idx, 0] = grid_rgb[y][x]
        quant_strip = strip.quantize(colors=44, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
        qpx = quant_strip.load()
        for idx, (x, y) in enumerate(opaque_coords):
            grid_rgb[y][x] = qpx[idx, 0]

    # 4-connected crisp 1px dark outline
    grid_img = Image.new("RGBA", (GRID_SIZE, GRID_SIZE), (0, 0, 0, 0))
    gpx = grid_img.load()
    for y in range(GRID_SIZE):
        for x in range(GRID_SIZE):
            if grid_a[y][x] and grid_rgb[y][x] is not None:
                r, g, b = grid_rgb[y][x]
                gpx[x, y] = (r, g, b, 255)
            else:
                if any(0 <= x + dx < GRID_SIZE and 0 <= y + dy < GRID_SIZE and grid_a[y + dy][x + dx] for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1))):
                    gpx[x, y] = OUTLINE_RGBA

    scaled = grid_img.resize((GRID_SIZE * EXPORT_SCALE, GRID_SIZE * EXPORT_SCALE), Image.NEAREST)
    return grid_img, scaled


def process_sheet(sheet_path, names_tl_tr_bl_br):
    img = Image.open(sheet_path).convert("RGB")
    w, h = img.size
    mx = find_clean_split(img, "x")
    my = find_clean_split(img, "y")
    pad = max(4, int(min(w, h) * 0.008))
    quads = [
        img.crop((0, 0, max(1, mx - pad), max(1, my - pad))),
        img.crop((min(w - 1, mx + pad), 0, w, max(1, my - pad))),
        img.crop((0, min(h - 1, my + pad), max(1, mx - pad), h)),
        img.crop((min(w - 1, mx + pad), min(h - 1, my + pad), w, h)),
    ]
    os.makedirs(OUT_DIR, exist_ok=True)
    results = []
    for cid, qimg in zip(names_tl_tr_bl_br, quads):
        _, scaled = pixelize_and_sharpen(qimg)
        out_path = os.path.join(OUT_DIR, f"ult_{cid}.png")
        scaled.save(out_path, "PNG", optimize=True)
        results.append((cid, out_path, scaled))
        print(f"  [ULT OK] ult_{cid}.png ({os.path.getsize(out_path)} bytes)")
    return results


def build_contact_sheet(all_items):
    cols = 4
    rows = (len(all_items) + cols - 1) // cols
    cell = 360
    sheet = Image.new("RGB", (cols * cell, rows * cell), (247, 238, 218))
    for i, (_, _, sprite) in enumerate(all_items):
        r, c = divmod(i, cols)
        ox = c * cell + (cell - sprite.width) // 2
        oy = r * cell + (cell - sprite.height) // 2
        sheet.paste(sprite, (ox, oy), sprite)
    os.makedirs(os.path.dirname(PREVIEW_OUT), exist_ok=True)
    sheet.save(PREVIEW_OUT, "PNG")
    print(f"[ULT PREVIEW] {PREVIEW_OUT}")


if __name__ == "__main__":
    spec = [
        (sys.argv[1], ["jp_gojo", "jp_jotaro", "jp_naruto", "jp_luffy"]),
        (sys.argv[2], ["us_terminator", "us_bond007", "us_indy", "us_ironman"]),
        (sys.argv[3], ["cn_wukong", "cn_nezha", "cn_laozi", "cn_libai"]),
        (sys.argv[4], ["sg_jjlin", "sg_merlion", "sg_nyonya", "sg_kopiuncle"]),
    ]
    out = []
    for sp, nms in spec:
        out.extend(process_sheet(sp, nms))
    build_contact_sheet(out)
