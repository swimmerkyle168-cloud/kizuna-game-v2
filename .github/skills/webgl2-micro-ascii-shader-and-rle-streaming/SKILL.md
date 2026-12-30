---
name: webgl2-micro-ascii-shader-and-rle-streaming
description: Render Three.js WebGL2 PBR scenes through a 2-pass micro-ASCII post-processor (126 authorized glyphs in 128-entry atlas, 15 material banks, 1,152,000+ cells) paired with a 2.0 ms/frame time-sliced KPACK RLE streamer.
---

# WebGL2 Micro-ASCII Shader & Time-Sliced RLE Streaming

> **Canonical Scope:** Owns GPU Three.js PBR-to-ASCII rendering, atlas/material bank routing, GPU perf telemetry, and `KpackStreamer` memory/raster budgeting (`src/shared/webgl_ascii_shader.mjs`, `src/game/kpack_streamer.mjs`, `src/shared/three_world_scenes.mjs`). Color progression & tonal laws live in [`../anvil2d-living-art-direction/SKILL.md`](../anvil2d-living-art-direction/SKILL.md).

## Triggers
- Modifying Three.js post-processing passes, glyph atlases, GPU material banks, `SwiftShader` parity paths, or `.kpack.json` runtime sprite decompression/LRU caching.

## Core Workflow
1. **Two-Pass WebGL2 Rendering:** Render lit Three.js geometry (`RoomEnvironment` PMREM + `PCFSoftShadowMap`) to an offscreen `WebGLRenderTarget` + `DepthTexture` + auxiliary surface/normal target (`uPassMode`: `FINAL_ASCII | LIT_3D_PBR | NORMALS_AND_DEPTH | GLYPH_ATLAS_DIAGNOSTIC`).
2. **Slope-Invariant ASCII & 128-Entry Atlas:** Sample procedural `126`-glyph unique BMP atlas (`ATLAS_GLYPH_COUNT = 128`, slots `0..125`, `NearestFilter`, `generateMipmaps = false`) across **15 Material Families (`0..14`)** targeting `>= 1,152,000` micro-cells with pure-glyph obsidian substrate (`bgScale = 0.0`). Use 4-neighbor depth Laplacian for contours so angled `38°` floors never noise up.
3. **Time-Sliced RLE Streaming (`KpackStreamer`):** Serve `.br`/`.gz` pre-compressed RLE frames (`"col:palIdx:glyphRun"`), cache stamps in hash-keyed IndexedDB (`PersistentStampStore`), drain raster queues only when frame elapsed time `< 11 ms` (`<= 2.0 ms/flush`), and zero evicted canvases (`w = h = 0`).

## Non-Duplicated Invariants & Performance
- Enforce byte + count LRU caps (`frameCache` / `effectCache` / `stampCache`, `maxBitmaps = 128`, `maxBitmapBytes = 48 MB`).
- Degrade software WebGL (`SwiftShader`) gracefully by tuning grid density/shadow resolution—never dropping core scene layout/entities; keep real-GPU profiling strictly on physical GPUs (`REL-0A`).
- Never call `ctx.getImageData()`, `ctx.filter`, `ctx.shadowBlur`, or on-demand telemetry samplers inside the combat hot loop.

## Failure Modes & Output Contract
- **Failure Modes:** Synchronous pack decompression spikes on wave start; Canvas2D actor sprites bypassed on top of WebGL2 (`ART-0`); raw depth diffs striping `38°` floors; stale `github-backup/skills/` shader instructions.
- **Output / Checkpoint Contract:** Report `CELL_GRID | ATLAS_BANK_COVERAGE | RASTER_BUDGET_MS | PASS_MODES | SHADER_ERRORS`, run `npm run lint` + `npm run check:budgets` + `node --test tests/webgl_ascii_128_atlas.test.mjs`.
