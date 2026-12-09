#!/usr/bin/env python3
import argparse, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import frost_renderer as fr

def main():
    p = argparse.ArgumentParser(description="Render a KIZUNA DENSE JSON grid back to pure monospace PNG.")
    p.add_argument("--json", required=True)
    p.add_argument("--key", default="DENSE_CRYSTALWARDEN")
    p.add_argument("--out-png", required=True)
    p.add_argument("--font-size", type=int, default=14)
    args = p.parse_args()

    with open(args.json, "r", encoding="utf-8") as f:
        spr = json.load(f)[args.key]
    w, h = spr["w"], spr["h"]
    g, c = spr["g"], spr["c"]
    glyph_rows = [g[y*w:(y+1)*w] for y in range(h)]
    color_rows = [c[y*w:(y+1)*w] for y in range(h)]
    font_obj = fr.load_font(fr.FONT_PATH, args.font_size)
    cell_w, cell_h, _ = fr.measure_cell(font_obj)
    img = fr.render_grid_to_image(glyph_rows, color_rows, cell_w, cell_h, font_obj)
    os.makedirs(os.path.dirname(os.path.abspath(args.out_png)), exist_ok=True)
    img.save(args.out_png)
    print(f"Rendered {args.key} -> {args.out_png}")

if __name__ == "__main__":
    main()
