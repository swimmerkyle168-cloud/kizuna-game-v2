#!/usr/bin/env python3
import argparse, os, sys
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import frost_renderer as fr

def main():
    p = argparse.ArgumentParser(description="Build Frost Pure Monospace ASCII side-by-side contact sheet.")
    p.add_argument("--full-png", required=True)
    p.add_argument("--closeup-png", required=True)
    p.add_argument("--out-png", required=True)
    p.add_argument("--title", default="FROST — PURE MONOSPACE ASCII GRID")
    args = p.parse_args()

    full_ascii = Image.open(args.full_png).convert("RGB")
    loupe_ascii = Image.open(args.closeup_png).convert("RGB")
    font_20 = fr.load_font(fr.FONT_PATH, 20)
    font_16 = fr.load_font(fr.FONT_PATH, 16)

    target_h = 900
    left_img = full_ascii.resize((int(full_ascii.width * target_h / full_ascii.height), target_h), Image.Resampling.BILINEAR)
    right_img = loupe_ascii.resize((int(loupe_ascii.width * target_h / loupe_ascii.height), target_h), Image.Resampling.BILINEAR)

    header_h = 56
    pad = 24
    sheet = Image.new("RGB", (pad + left_img.width + pad + right_img.width + pad, header_h + target_h + pad), (9, 13, 18))
    sdraw = ImageDraw.Draw(sheet)
    sdraw.text((pad, 16), args.title, fill=(150, 235, 255), font=font_20)
    sdraw.text((pad, header_h - 20), "128-COL FULL BOSS", fill=(160, 195, 215), font=font_16)
    sdraw.text((pad + left_img.width + pad, header_h - 20), "CLOSE-UP GLYPH DETAIL (CROWN / FACE / SHOULDER / SHARD)", fill=(160, 195, 215), font=font_16)
    sheet.paste(left_img, (pad, header_h))
    sheet.paste(right_img, (pad + left_img.width + pad, header_h))
    os.makedirs(os.path.dirname(os.path.abspath(args.out_png)), exist_ok=True)
    sheet.save(args.out_png)
    print(f"Built contact sheet -> {args.out_png} ({sheet.size[0]}x{sheet.size[1]})")

if __name__ == "__main__":
    main()
