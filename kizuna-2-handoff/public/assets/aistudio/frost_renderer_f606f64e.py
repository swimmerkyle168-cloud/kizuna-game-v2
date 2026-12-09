#!/usr/bin/env python3
"""
KIZUNA Pure Monospace Micro-Glyph ASCII Renderer (V1)
Authoritative Golden Fixture: Frost (historical constant: DENSE_CRYSTALWARDEN)
Secondary Material Fixture: King Wobble
"""
import hashlib
import json
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont

FONT_PATH = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"
RAMP = "@#%#*+=-:. "
CONTOUR_GLYPHS = ["/", "\\", "|", "-"]
BG_RGB = (9, 13, 18)
BG_HEX = "#090d12"

def load_font(font_path: str = FONT_PATH, font_size: int = 14) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(font_path, font_size)

def measure_cell(font_obj: ImageFont.FreeTypeFont):
    bbox = font_obj.getbbox("@")
    cell_w = max(8, int(round(bbox[2] - bbox[0])) + 1)
    cell_h = max(12, int(round(bbox[3] - bbox[1])) + 3)
    return cell_w, cell_h, bbox

def apply_manual_patches(glyph_rows, color_rows, patches):
    if not patches:
        return glyph_rows, color_rows
    g_mut = [list(r) for r in glyph_rows]
    c_mut = [list(r) for r in color_rows]
    for p in patches:
        x = int(p["x"])
        y = int(p["y"])
        if 0 <= y < len(g_mut) and 0 <= x < len(g_mut[y]):
            if "glyph" in p and p["glyph"] is not None:
                g_mut[y][x] = p["glyph"]
            if "color" in p and p["color"] is not None:
                c_mut[y][x] = p["color"]
    return ["".join(r) for r in g_mut], c_mut

def convert_image_to_pure_ascii(
    pil_img: Image.Image,
    cols: int = 128,
    font_size: int = 14,
    font_path: str = FONT_PATH,
    aspect_correction: float = 0.58,
    bg_rgb: tuple = BG_RGB,
    bg_dist_thresh: float = 16.0,
    bg_lum_thresh: float = 0.14,
    grad_thresh: float = 0.22,
    lum_gamma: float = 0.82,
    lum_scale: float = 1.12,
    r_gain: float = 1.25,
    g_gain: float = 1.22,
    b_gain: float = 1.25,
    highlight_thresh: float = 0.72,
    highlight_white_mix: float = 0.20,
    manual_patches: list = None,
):
    img = pil_img.convert("RGBA")
    font_obj = load_font(font_path, font_size)
    cell_w, cell_h, bbox = measure_cell(font_obj)

    w, h = img.size
    rows = max(16, int(round((h / w) * cols * aspect_correction)))
    small = img.resize((cols, rows), Image.Resampling.BILINEAR)
    arr = np.array(small, dtype=np.float32)

    bg = np.array(bg_rgb, dtype=np.float32)
    diff = np.linalg.norm(arr[:, :, :3] - bg, axis=2)
    lum = (0.2126 * arr[:, :, 0] + 0.7152 * arr[:, :, 1] + 0.0722 * arr[:, :, 2]) / 255.0

    gx = np.zeros_like(lum)
    gy = np.zeros_like(lum)
    gx[:, 1:-1] = lum[:, 2:] - lum[:, :-2]
    gy[1:-1, :] = lum[2:, :] - lum[:-2, :]
    grad = np.hypot(gx, gy)

    glyph_rows = []
    color_rows = []

    for y in range(rows):
        row_chars = []
        row_cols = []
        for x in range(cols):
            if diff[y, x] < bg_dist_thresh and lum[y, x] < bg_lum_thresh:
                row_chars.append(" ")
                row_cols.append(BG_HEX)
                continue

            l = float(np.clip(lum[y, x], 0.0, 1.0))
            g_mag = float(grad[y, x])

            if g_mag > grad_thresh:
                ang = np.degrees(np.arctan2(gy[y, x], gx[y, x])) % 180.0
                if 22.5 <= ang < 67.5:
                    ch = "/"
                elif 112.5 <= ang < 157.5:
                    ch = "\\"
                elif ang < 22.5 or ang >= 157.5:
                    ch = "|"
                else:
                    ch = "-"
            else:
                l_lift = min(1.0, (l ** lum_gamma) * lum_scale)
                idx = min(len(RAMP) - 2, int(l_lift * (len(RAMP) - 1)))
                ch = RAMP[idx]

            mix = highlight_white_mix if l > highlight_thresh else 0.0
            r = int(np.clip(arr[y, x, 0] * r_gain + (255.0 - arr[y, x, 0]) * mix, 0, 255))
            g = int(np.clip(arr[y, x, 1] * g_gain + (255.0 - arr[y, x, 1]) * mix, 0, 255))
            b = int(np.clip(arr[y, x, 2] * b_gain + (255.0 - arr[y, x, 2]) * mix, 0, 255))

            row_chars.append(ch)
            row_cols.append(f"#{r:02x}{g:02x}{b:02x}")
        glyph_rows.append("".join(row_chars))
        color_rows.append(row_cols)

    glyph_rows, color_rows = apply_manual_patches(glyph_rows, color_rows, manual_patches)

    canvas = render_grid_to_image(
        glyph_rows=glyph_rows,
        color_rows=color_rows,
        cell_w=cell_w,
        cell_h=cell_h,
        font_obj=font_obj,
        bg_rgb=bg_rgb,
    )

    color_flat = [c for row in color_rows for c in row]
    active_cells = sum(1 for r in glyph_rows for ch in r if ch != " ")
    distinct_glyphs = sorted(set(ch for r in glyph_rows for ch in r if ch != " "))

    dense_payload = {
        "w": cols,
        "h": rows,
        "g": "".join(glyph_rows),
        "c": color_flat,
        "meta": {
            "playerName": "Frost",
            "legacyConstant": "DENSE_CRYSTALWARDEN",
            "historicalReviewName": "Frost Warden",
            "pipelineVersion": "1.0.0",
            "pureMonospace": True,
            "pixelUnderlayAlpha": 0.0,
            "blurRadius": 0.0,
            "glowRadius": 0.0,
            "cellW": cell_w,
            "cellH": cell_h,
            "fontSize": font_size,
            "activeCells": active_cells,
            "emptyCells": cols * rows - active_cells,
            "distinctGlyphs": distinct_glyphs,
        },
    }
    return canvas, dense_payload, glyph_rows, color_rows

def render_grid_to_image(glyph_rows, color_rows, cell_w, cell_h, font_obj, bg_rgb=BG_RGB):
    rows = len(glyph_rows)
    cols = len(glyph_rows[0]) if rows > 0 else 0
    canvas = Image.new("RGB", (cols * cell_w, rows * cell_h), bg_rgb)
    draw = ImageDraw.Draw(canvas)
    for y in range(rows):
        row_str = glyph_rows[y]
        row_col = color_rows[y]
        for x in range(cols):
            ch = row_str[x]
            if ch == " ":
                continue
            hc = row_col[x]
            rgb = (int(hc[1:3], 16), int(hc[3:5], 16), int(hc[5:7], 16))
            draw.text((x * cell_w, y * cell_h), ch, fill=rgb, font=font_obj)
    return canvas
