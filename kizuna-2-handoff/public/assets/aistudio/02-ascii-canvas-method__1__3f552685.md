KIZUNA handoff for Google AI Studio — Part 2 of 4. Read Part 1 first. This part is the ASCII-on-Canvas2D method: how to keep everything ASCII on canvas, consistently.

## Part 2 — How to keep everything ASCII on canvas, consistently

### 2.1 What "ASCII on canvas" means in this game

The runtime does not draw PNGs. It draws ASCII grids. The mechanism, verified in `kizuna-CLEAN.html`:

- Each sprite is a const: `{w, h, g: "<glyphs>", c: ["#hex", ...]}`. `g` is the glyph grid (one character per cell), `c` is the color per cell.
- At draw time the runtime pre-renders the const into an offscreen canvas (`DENSE_CV`), then `drawDense(id, cx, cy, th, anim)` scales it to a target height `th` and stamps it centered on `(cx, cy)`.
- `DENSE_CELL` is 6. Sev is drawn at height 72. Bosses are drawn at height 190.
- Depth (the "2.5D") comes from draw order and Y position: things lower on the screen (larger world Y) are drawn later, so they appear in front. The ground anchor (the feet) is the depth reference. Telegraphs are drawn on the floor plane. Projectiles are separate runtime entities after release.

So "keep it in ASCII on canvas" means: **the ASCII grid is the sprite, and the canvas only ever stamps ASCII grids.** The PNG is a reference that lives in the production pack. It never reaches the canvas.

### 2.2 The one pipeline (Lina standard)

Every sprite, every boss, every time. No exceptions.

1. **Crop** the exact frame from the source sheet. Inset 10-12px to exclude cell borders. Exclude label text. Verify the full figure is in frame (head, weapon, feet, tail). Record every box.
2. **Convert** with `pipe_bright.py::convert_source(downscale='peak')`, then `lina.py::lina_style(...)`, then vivid boost. Peak downscale only. Never LANCZOS averaging.
3. **Lina standard on every conversion:** selective brighten (brightest 25% of cells by luminance, 30% toward white), glyph densify one step, accent boost on element colors, darks stay dark. No blanket brightening. Brightness formula: `value_out = clamp(value_in x 1.12 + 8, 0, 255)`.
4. **Emit** `<key>_consts.js`: `const DENSE_<KEY>_<NAME>={w:W,h:H,g:"<glyphs>",c:["#hex",...]};`
5. **Pivots** `<key>_pivots.json`: per-piece anchor, per-attack formation/load/release points, facing. Mark estimated values `"estimated": true`.
6. **QC render** `<key>_qc.png` and **comparison sheet** `<key>_compare.png` (source crop next to ASCII for each cell). This is what Kyle reviews.
7. **Verify:** `node --check`; names unique; spot-check 3 renders; game file md5 unchanged.

### 2.3 The one ASCII standard (Nov 10, locked)

- **Direction:** bright, readable, full-color ASCII. No dark silhouette ASCII, no near-black debug renders, no grayscale.
- **Glyph ramp (primary):** `'.:-=+*#%@'` (10 glyphs). The legacy Wobble ramp is comparison-only, never for production.
- **Grids:** THUMBNAIL 48x36 (indexes only), STANDARD 96x72, HERO_DETAIL 128x96. Boss bodies about 48 cells wide; projectiles and telegraphs about 32x32.
- **Brightness tolerances:** average luminance within 10%, p90 within 8%, saturation within 12%. The formula exceeds the average tolerance by construction; flags are accepted as-is, do not loop on them.
- **Source-color sampling:** sample source RGBA per cell. Glyph density from luminance plus local detail. Glyph color from source hue/saturation. Background is spaces. Never colorize from grayscale.
- **Canvas contract (2.5D):** 512x512 production canvas, genuine RGBA transparency, isolated complete body, no roster background/labels/borders/neighbors, consistent ground or hover anchor, stable scale per boss, left/right facing only (one authored side, mirrored opposite with manual corrections), Y-sort metadata, no filtered scaling, no background halos, no baked telegraph unless it is intentionally part of a review composite.
- **Per-boss size:** preserve intentional size differences between bosses. Do not normalize every boss to the same height. Record per boss: authority-source height, generated-body height, intended gameplay height, shared canvas dimensions, ground or hover anchor, scale relative to Sev.

### 2.4 The one socket method (Moonhowl checkpoint, proven)

Sockets are measured from each panel's pixels, never copied across panels. Eleven sockets per frame: muzzle, front-left claw, front-right claw, rear-left claw, rear-right claw, chest, body root, ground anchor, shadow anchor, tail base, contact point. Claw sockets come from dilated claw-color clusters in the bottom 25% of the figure. The ground anchor is the measured paw baseline (x = bbox center, y = measured baseline). A socket is null when that paw is not visible or not readable in the pose; a null is honest, a guessed coordinate is not. See `moonhowl-example/checkpoint-quadruped-v001/sockets/frame_socket_manifest.json` for the worked example.

### 2.5 Consistency checklist (run it on every pack)

- [ ] One ramp, one brightness formula, one grid standard.
- [ ] Every PNG converted from its own source, never from an older conversion.
- [ ] Approved cells locked and never re-converted.
- [ ] Every socket remeasured per panel.
- [ ] Every telegraph a real ground shape, not a relabeled duplicate.
- [ ] Contact and impact effects are separate assets, not copies of body panels.
- [ ] QC sheet and comparison sheet exist and were viewed at 2x.
- [ ] Manifest is 14 sheets, all filled.
