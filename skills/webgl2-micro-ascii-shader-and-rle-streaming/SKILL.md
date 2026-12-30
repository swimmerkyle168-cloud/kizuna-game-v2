---
name: webgl2-micro-ascii-shader-and-rle-streaming
description: Render 3D PBR scenes through a 2-pass WebGL2 GLSL micro-ASCII post-processor (1.15M+ cells/frame with depth-Laplacian edge glyphs) paired with an LRU-bounded, IndexedDB-cached, 2 ms/frame time-sliced RLE ASCII sprite streamer. Use for stylized GPU ASCII 3D/2.5D renderers.
---

# WebGL2 Micro-ASCII Shader & Time-Sliced RLE Streaming

## Trigger Conditions
- Building a real-time 3D PBR-to-ASCII renderer that preserves crisp architectural depth, silhouettes, and lighting at 60 FPS.
- Streaming large multi-directional pre-baked ASCII sprite packs without main-thread frame hitches or GPU readback stalls.

## Core Architectural Rules & Contracts
1. **Two-Pass GPU Post-Process:** Render the lit 3D scene (with `RoomEnvironment` PMREM, directional key + rim + hemisphere lighting, and `PCFSoftShadowMap`) into an offscreen `WebGLRenderTarget` with an attached `DepthTexture`, then run a fullscreen fragment shader sampling a `NearestFilter` monospace glyph strip atlas.
2. **Slope-Invariant Silhouette Detection:** Use a 4-neighbor depth Laplacian (`|dL + dR - 2dC| + |dU + dD - 2dC|`) plus luminance gradient orientation to switch edge cells onto directional glyphs (`| / \ - _`) and darken silhouette perimeters without false edges on sloped floors.
3. **Software WebGL Graceful Degradation:** Detect software renderers (`SwiftShader`) and automatically cap cell grid density and shadow map resolution to preserve interactive frame rates.
4. **Split LRU & Bounded Byte Cache:** Partition sprite caches into `frameCache`, `effectCache`, and `stampCache`, enforce both entry-count and byte caps (e.g., `maxBitmaps = 128`, `maxBitmapBytes = 48 MB`), and zero canvas dimensions (`canvas.width = canvas.height = 0`) on eviction to release backing stores immediately.
5. **Hard 2.0 ms Time-Sliced Raster Queue:** Never synchronously rasterize an entire sprite pack on wave load. Prewarm in waiting rooms, cap synchronous in-frame rasters (`<= 1` / `<= 1.5 ms`), and drain background queues in glyph-bounded slices (`<= 2.0 ms/flush`) backed by an IndexedDB hash-validated stamp cache.

## Step-by-Step Implementation Blueprint
1. **Build the Procedural 128-Entry Glyph Atlas (126 Authorized Glyphs):** Render 126 authorized strictly unique BMP glyphs (`ATLAS_GLYPH_COUNT = 128`, slots `0..125` + `2` reserved slots) mapped across **15 Material Families (`0..14`)** onto a HiDPI canvas using crisp pixel-aligned vector strokes for edges, blocks, geometric/botanical/water symbols (zero tofu boxes on Linux headless Chromium), and upload as a `THREE.CanvasTexture` with `NearestFilter` and `generateMipmaps = false`. Preserve legacy 14-glyph exports (`ASCII_GLYPH_COUNT = 14`) for backwards compatibility.
2. **Write the Pass 2 Fragment Shader & On-Demand Telemetry:**
   - Compute `cellId = floor(vUv * uGridSize)` and `cellUv = fract(vUv * uGridSize)`.
   - Average a 2×2 color box inside each cell; compute 4-neighbor linearized depth Laplacian and luminance gradient.
   - Route each cell to one of the **15 Material Families (`0..14`)** via `selectMaterialBank(...)` / material LUT (`materialLutTex`, with strict cyan/saturation gating on `water_ice` so cool indigo masonry stays in `stone_masonry`) and select its glyph using multi-cue scoring (`luminance + curvatureCue + anisoCue + 3×3 coherent patchHash`) or directional edge glyphs on silhouettes.
   - Blend colored cell under-fills with adaptive 1-tap / 2×2 supersampled atlas lookups; expose `uPassMode` (`FINAL_ASCII | LIT_3D_PBR | NORMALS_AND_DEPTH | GLYPH_ATLAS_DIAGNOSTIC`) and an explicit on-demand diagnostic sampler (`sampleGlyphUsageTelemetry`) that is never invoked inside the combat hot loop.
3. **Implement `KpackStreamer`:**
   - Store baked frames as row-indexed RLE spans (`"col:palIdx:glyphRun"`), pre-compressed on disk as `.br` / `.gz` sidecars served with ETag/304.
   - Persist rasterized stamps in IndexedDB (`PersistentStampStore`) keyed by `(packKey, clipKey, hash)` and invalidate on hash mismatch.
   - Gate `flushRasterQueue()` in the main loop so it only executes when frame work finished in `< 11 ms`.

## Anti-Patterns & Pitfalls Solved
- **Calling `ctx.getImageData()` on Canvas2D during combat:** Triggers synchronous GPU pipeline flushes and 20–80 ms stalls.
- **Using raw depth differences (`|dL - dC|`) for edge detection:** Turns flat angled 38° floors into noisy edge lines; a 2nd-derivative Laplacian cancels linear slope gradients.
- **Unbounded offscreen canvas caches:** Exhausts browser GPU memory on long sessions; always track `w * h * 4` bytes and zero evicted canvases.
