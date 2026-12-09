#!/usr/bin/env python3
import argparse, json, os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import frost_renderer as fr

def main():
    p = argparse.ArgumentParser(description="Render semantic close-up view (crown/face/shoulder/shard).")
    p.add_argument("--input", required=True)
    p.add_argument("--out-png", required=True)
    p.add_argument("--out-json", required=True)
    p.add_argument("--crop", nargs=4, type=int, default=[80, 40, 960, 740])
    p.add_argument("--cols", type=int, default=88)
    p.add_argument("--font-size", type=int, default=20)
    args = p.parse_args()

    img = Image.open(args.input).convert("RGBA").crop(tuple(args.crop))
    canvas, payload, _, _ = fr.convert_image_to_pure_ascii(img, cols=args.cols, font_size=args.font_size)
    os.makedirs(os.path.dirname(os.path.abspath(args.out_png)), exist_ok=True)
    os.makedirs(os.path.dirname(os.path.abspath(args.out_json)), exist_ok=True)
    canvas.save(args.out_png)
    with open(args.out_json, "w", encoding="utf-8") as f:
        json.dump({"DENSE_CRYSTALWARDEN_CLOSEUP": payload}, f, indent=2)
    print(f"Rendered closeup -> {args.out_png} ({payload['w']}x{payload['h']})")

if __name__ == "__main__":
    main()
