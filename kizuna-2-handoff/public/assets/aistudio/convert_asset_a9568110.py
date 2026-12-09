#!/usr/bin/env python3
import argparse, json, os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import frost_renderer as fr

def main():
    p = argparse.ArgumentParser(description="Convert a single KIZUNA asset to pure monospace ASCII JSON + PNG.")
    p.add_argument("--input", required=True)
    p.add_argument("--out-json", required=True)
    p.add_argument("--out-png", required=True)
    p.add_argument("--constant", default="DENSE_CRYSTALWARDEN")
    p.add_argument("--cols", type=int, default=128)
    p.add_argument("--font-size", type=int, default=14)
    p.add_argument("--crop", nargs=4, type=int, default=None)
    p.add_argument("--patches", default=None)
    args = p.parse_args()

    img = Image.open(args.input).convert("RGBA")
    if args.crop:
        img = img.crop(tuple(args.crop))
    patches = []
    if args.patches and os.path.exists(args.patches):
        with open(args.patches, "r", encoding="utf-8") as f:
            patches = json.load(f).get("patches", [])

    canvas, payload, _, _ = fr.convert_image_to_pure_ascii(
        img, cols=args.cols, font_size=args.font_size, manual_patches=patches
    )
    os.makedirs(os.path.dirname(os.path.abspath(args.out_json)), exist_ok=True)
    os.makedirs(os.path.dirname(os.path.abspath(args.out_png)), exist_ok=True)
    with open(args.out_json, "w", encoding="utf-8") as f:
        json.dump({args.constant: payload}, f, indent=2)
    canvas.save(args.out_png)
    print(f"Converted {args.input} -> {args.out_png} ({payload['w']}x{payload['h']}, active={payload['meta']['activeCells']})")

if __name__ == "__main__":
    main()
