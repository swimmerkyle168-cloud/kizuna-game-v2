#!/usr/bin/env python3
"""
Deterministic Pure Monospace ASCII Grid Renderer (Zero Pixel Underlay)
Converts raster/concept art into crisp 128-col / 96-col monospace ASCII PNG + TXT + JSON.
"""
import argparse, json, os, hashlib
import numpy as np
from PIL import Image, ImageDraw, ImageFont

BG_RGB = (9, 13, 18)
DENSITY_RAMP = "@#%#*+=-:. "

def find_mono_font(custom_path=None):
    candidates = [
        custom_path,
        "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf",
        "/Library/Fonts/DejaVuSansMono-Bold.ttf",
        "C:/Windows/Fonts/DejaVuSansMono-Bold.ttf",
        "C:/Windows/Fonts/consolab.ttf",
    ]
    for p in candidates:
        if p and os.path.exists(p):
            return p
    return None

def render_pure_ascii(img_path, cols=128, font_size=14, aspect_corr=0.58, edge_thresh=0.22, font_path=None):
    im = Image.open(img_path).convert("RGB")
    w, h = im.size
    rows = max(8, int(round((h / w) * cols * aspect_corr)))
    small = im.resize((cols, rows), Image.Resampling.BILINEAR)
    arr = np.asarray(small, dtype=np.float32)

    lum = (0.2126 * arr[:, :, 0] + 0.7152 * arr[:, :, 1] + 0.0722 * arr[:, :, 2]) / 255.0
    gx = np.zeros_like(lum)
    gy = np.zeros_like(lum)
    gx[:, 1:-1] = lum[:, 2:] - lum[:, :-2]
    gy[1:-1, :] = lum[2:, :] - lum[:-2, :]
    mag = np.hypot(gx, gy)
    ang = np.degrees(np.arctan2(gy, gx)) % 180.0

    bg_vec = np.array(BG_RGB, dtype=np.float32)
    bg_dist = np.linalg.norm(arr - bg_vec, axis=2)

    glyphs, colors, txt_rows = [], [], []
    for y in range(rows):
        row_chars = []
        for x in range(cols):
            lv = float(lum[y, x])
            if float(bg_dist[y, x]) < 16.0 and lv < 0.14:
                glyphs.append(" ")
                colors.append("#090d12")
                row_chars.append(" ")
                continue
            if float(mag[y, x]) > edge_thresh:
                a = float(ang[y, x])
                if a < 22.5 or a >= 157.5:
                    ch = "|"
                elif a < 67.5:
                    ch = "/"
                elif a < 112.5:
                    ch = "-"
                else:
                    ch = "\\"
            else:
                l_lift = min(1.0, (lv ** 0.82) * 1.12)
                idx = int(round((1.0 - l_lift) * (len(DENSITY_RAMP) - 2)))
                idx = max(0, min(len(DENSITY_RAMP) - 2, idx))
                ch = DENSITY_RAMP[idx]

            c_out = arr[y, x] * np.array([1.25, 1.22, 1.25], dtype=np.float32)
            if lv > 0.72:
                c_out = c_out + (255.0 - arr[y, x]) * 0.20
            r_i, g_i, b_i = [int(np.clip(round(v), 0, 255)) for v in c_out]

            glyphs.append(ch)
            colors.append(f"#{r_i:02x}{g_i:02x}{b_i:02x}")
            row_chars.append(ch)
        txt_rows.append("".join(row_chars))

    fp = find_mono_font(font_path)
    font = ImageFont.truetype(fp, font_size) if fp else ImageFont.load_default()
    bbox = font.getbbox("@") if fp else (0, 0, 8, 12)
    cw = max(8, round(bbox[2] - bbox[0]) + 1)
    ch_h = max(12, round(bbox[3] - bbox[1]) + 3)

    canvas = Image.new("RGB", (cols * cw, rows * ch_h), BG_RGB)
    draw = ImageDraw.Draw(canvas)
    for y in range(rows):
        off = y * cols
        for x in range(cols):
            sym = glyphs[off + x]
            if sym == " ":
                continue
            hx = colors[off + x]
            col = (int(hx[1:3], 16), int(hx[3:5], 16), int(hx[5:7], 16))
            draw.text((x * cw, y * ch_h), sym, font=font, fill=col)

    grid_obj = {
        "w": cols,
        "h": rows,
        "g": "".join(glyphs),
        "c": colors,
        "meta": {
            "pureMonospace": True,
            "pixelUnderlayAlpha": 0.0,
            "blurRadius": 0.0,
            "glowRadius": 0.0,
            "bgColor": "#090d12"
        }
    }
    return canvas, "\n".join(txt_rows), grid_obj

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--input", required=True)
    ap.add_argument("--out-dir", default="ascii_out")
    ap.add_argument("--cols", type=int, default=128)
    ap.add_argument("--font-size", type=int, default=14)
    ap.add_argument("--font", default=None)
    args = ap.parse_args()
    os.makedirs(args.out_dir, exist_ok=True)
    stem = os.path.splitext(os.path.basename(args.input))[0]
    img, txt, obj = render_pure_ascii(args.input, cols=args.cols, font_size=args.font_size, font_path=args.font)
    img.save(os.path.join(args.out_dir, f"{stem}_true_ascii_{args.cols}.png"))
    with open(os.path.join(args.out_dir, f"{stem}_true_ascii_{args.cols}.txt"), "w", encoding="utf-8") as f:
        f.write(txt)
    with open(os.path.join(args.out_dir, f"{stem}_true_ascii_{args.cols}.json"), "w", encoding="utf-8") as f:
        json.dump(obj, f, indent=2)
    print(f"Saved {stem}_true_ascii_{args.cols}.* ({obj['w']}x{obj['h']})")

if __name__ == "__main__":
    main()
