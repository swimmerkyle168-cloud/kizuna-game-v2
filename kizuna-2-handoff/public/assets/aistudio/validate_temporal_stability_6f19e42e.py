#!/usr/bin/env python3
import argparse, json, os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import frost_renderer as fr

def main():
    p = argparse.ArgumentParser(description="Verify deterministic temporal stability across repeated runs.")
    p.add_argument("--input", required=True)
    p.add_argument("--cols", type=int, default=128)
    args = p.parse_args()

    img = Image.open(args.input).convert("RGBA")
    _, p1, _, _ = fr.convert_image_to_pure_ascii(img, cols=args.cols, font_size=14)
    _, p2, _, _ = fr.convert_image_to_pure_ascii(img, cols=args.cols, font_size=14)
    if p1["g"] == p2["g"] and p1["c"] == p2["c"]:
        print("PASS_TEMPORAL_STABILITY: 100% deterministic across repeated conversions.")
    else:
        print("FAIL_TEMPORAL_STABILITY: non-deterministic drift detected.")
        sys.exit(1)

if __name__ == "__main__":
    main()
