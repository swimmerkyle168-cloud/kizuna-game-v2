KIZUNA handoff for Google AI Studio — Part 1 of 4. Paste the 4 parts in order. This part is the brief and the diagnosis (why the images are not coming out properly).

# KIZUNA — ASCII Sprite + 2.5D Canvas Handoff (for Google AI Studio / Gemini)

## What this is

A handoff package for rebuilding Kizuna's boss sprites as **ASCII art for a Canvas2D 2.5D combat arena**, and for rebuilding every skill/spell projection so it obeys **one physical law** and follows **the Excel workbook**.

You are the worker. The human (Kyle, the chief engineer) decides from options; you execute and verify. Do not redesign anything. Do not touch the live game file. Do not invent attacks, mechanics, or numbers. The Excel workbook in this zip is the mechanical source of truth. The approved art in this zip is the visual source of truth.

## The game in one paragraph

Kizuna (Banana Blaster) is a **DENSE-ASCII game rendered on Canvas 2D**. There is no WebGL and no pixel-art sprite drawn at runtime. Every character, boss, projectile, and effect on screen is an **ASCII grid**: a glyph string plus a color array, stored as a `DENSE_` JavaScript const (for example `DENSE_SEV`, 48x100). At draw time the runtime scales that grid to a target height and stamps it on the canvas (`drawDense`). The color PNGs in the production packs are **production references only**. They are never drawn at runtime. If a sprite exists only as a PNG, it does not exist in the game yet.

## Part 1 — Why the images are not coming out properly (diagnosis)

Six root causes, each with its fix. Every one of them is verified from the files on disk.

### 1. The generator redesigns instead of posing

When the image generator is asked to make an attack pose from a neutral sprite, it reinterprets the character: different face, different proportions, different anatomy. The output is a new character, not the same character in a new pose.

Fix (already proven on Moonhowl, see `moonhowl-example/`): the **reference-crop workflow**. (a) Locate the actual approved reference image. (b) Crop the exact boss sprite from it. (c) Clean and isolate that crop without redesigning it. (d) Pass the cropped sprite directly into the generator as the mandatory image reference. (e) Change only the pose. Never generate from a text description alone. Never use a rejected candidate as a reference. The concept art must be present as an image input for every generation.

### 2. The animator/converter degrades the art — it comes out different, less detailed, less beautiful

This is the biggest complaint, and it has three layers. All three are lossy translations, and each one throws detail away.

**Layer A — the downscale.** The concept art is 512x512 or larger. The ASCII grid is about 48 cells wide. That is a 10x reduction. The glyph assignment (luminance to glyph density) is coarse by nature. If the downscale averages pixels (LANCZOS), colors muddy into grey and fine detail smears. The proven fix is peak downscale (pick the max saturation x luminance pixel per cell), never averaging.

**Layer B — color compression.** Earlier brighten/pop passes compressed the color variety of the older conversions. Color passes cannot add detail; detail only comes from re-converting the high-resolution source. This was proven on Oct 18: Lina is the most detailed sprite because she got a fresh conversion from her high-res source (full color variety, fresh luminance-based glyph assignment). The other bosses were only color-adjusted versions of older conversions, and Kyle's verdict was "nowhere as close, details missing." The fix is to rebuild every boss from its source with the Lina pipeline, never to keep patching an already-processed conversion. Never re-render the same photo repeatedly; each re-render degrades quality. If the source has problems, generate new source.

**Layer C — the runtime animation.** The game animates sprites at draw time with cheap tricks: walk frames shift the whole sprite plus or minus one cell, idle breathes by squashing 3% vertically, recovery settles by squashing 2% and dropping 1px. These are not real animation frames. They distort the sprite the artist approved. The fix is to author real keyframes (the Excel defines 5 stages per attack: TELEGRAPH, LOAD, RELEASE, CONTACT, RECOVERY) and to keep the draw-time tricks small and honest. If an ASCII frame does not read as the character in motion, the source needs clearer poses; do not try to fix blur in conversion.

Rule that covers all three layers: **the conversion preserves the approved look; it does not restyle.** Enhance, never redesign, at conversion time.

### 3. The color PNGs are not the runtime art

The 20 production packs ship bright ASCII as review PNGs in their `debug_ascii/` folders (2,444 files across the packs). But those are pictures of ASCII, not runtime art. No pack ships a runtime `_consts.js` file. Verified: the only `_consts.js` files on disk are the Wobble and Vespa pilots. The separate `ascii_production/` run (1,293 PNGs) converted the old live-game DENSE consts, not the new pack PNGs. So the new pack art has never become game art. The fix is the pipeline in Part 2: every pack PNG goes through crop, peak downscale, Lina, and out comes a `DENSE_` const. Then a QC sheet. Then Kyle approves. Then insertion (a separate step, with backup first).

### 4. The 2.5D contract is broken in the packs

Verified in the Moonhowl audit and the Nov 11 cut audit: per-panel sockets were copy-pasted identically across panels (do not trust them); several crops clip the figure (A02/A07 release, movement, defeat); stray fragments from neighboring panels sit in the frames; ground anchors are fixed at one coordinate instead of measured per panel; contact/ and impacts/ folders are byte-duplicates of body panels, not separate effects; telegraphs are mislabeled duplicates (a circle labeled as a radial, a line labeled as an arc). The fix is per-panel measurement: every socket remeasured from that panel's pixels, every crop re-cut from its source sheet, every telegraph drawn as a real ground shape.

### 5. Spell and skill projections do not follow the Excel or the body

The Excel defines every attack mechanically (class, telegraph, projectile spawn, behavior, collision, dodge read). The packs do not match it. Examples: the claw slash was filed as a travelling projectile when the Excel says both attacks are melee collision; the A03 radial and A04 arcs did not exist as real shapes; the A04 trail was missing entirely. The fix is Part 3: the universal projection law, applied per attack, per boss, from the Excel.

### 6. No single ASCII standard is enforced across packs

Different packs were built at different times with different ramps, brightness handling, and grids. The Nov 10 standard fixes this (Part 2). The fix is to re-run every pack through the same pipeline with the same settings, and to verify the output against the same tolerances.
