# KIZUNA — Four-Perspective × Five-Pass Engineering Review

> Every finding below is grounded in measured disk evidence at **`kizuna-quality-lock` → post-Nova grammar pass** (`src/game/radial_wavefront_grammar.mjs`, `233/233` tests target). No hardware GPU, physical LAN, or human playtest outcomes are fabricated.

---

## 1. Junior AAA Engineer (Clarity, Correctness, Onboarding, Tests)
1. **Architecture:** Clean single-authority modules under `src/game/` & `src/shared/` (`boundary_schemas.mjs` now enforces **16** validators).
2. **Runtime:** Verified `radial_wavefront_grammar.mjs` cleanly decouples visual Nova easing/glyphs from combat bolt damage; `universal_animation_controller.mjs` & `boss_enhancement_layer.mjs` spring labels now agree 100% (`ronin: robe_hem`, `brinebeard: chain_link`).
3. **Visual / Gameplay:** Real screenshot `01_live_wave1_normal.png` immediately communicates threat (`STEP 1/3 · MOVE`, dashed lane, circular AoE, inner hurtbox).
4. **Premortem:** Biggest onboarding risk for a newcomer touching the repo is the large size of `KIZUNA.html`, `boss_director.mjs`, and `combat_engine.mjs` — mitigated by `docs/ARCHITECTURE.md` and `docs/SCHEMAS.md`.
5. **Adversarial:** `tests/architecture_boundaries_and_schemas.test.mjs` caught our validator count bump (`15 -> 16`) immediately, proving the contract guard works.

## 2. Senior AAA Engineer (Architecture, Maintainability, Integration)
1. **Architecture:** Zero circular imports, zero legacy `kizuna-2-handoff` runtime imports, zero duplicate simulation loops.
2. **Runtime:** Non-destructive enhancement layer cleanly lets protected SHA-256 bosses gain exact telegraph projection (`frost.A07` `12.59% -> 0.00%`, `P1: 19 -> 8`, `P2: 2 -> 0`, `P3_PASS: 202/210`).
3. **Visual / Gameplay:** Shared 6-phase radial wavefront grammar eliminates fragmented Nova bursts without mutating hitboxes or creating a competing VFX engine.
4. **Premortem:** Remaining 8 `P1_BENCHMARK_PARITY` flags (`ronin.A03/A05`, `moonhowl.A01/A04`, `vespa.A01/A04/A06`, `brinebeard.A05`) are dynamic multi-beat re-aims — forcing static boxes around them would hurt player readability.
5. **Adversarial:** Locked `KIZUNA_CREATOR_SANDBOX.html` does not parse `?boss=` query param and displays `Hitbox / Dodge Rule: undefined` in one inspector field; preserved locked per SHA-256 policy rather than silently editing a protected file.

## 3. Indie Developer (Simplicity, Iteration Speed, Shipping)
1. **Architecture:** One unified `npm run build` clean-room `dist/` (`260` files, `524.07 MB`, `31` gzip sidecars, `3/3` locks PASS) plus dev-only studio routes (`HTTP 403` in prod).
2. **Runtime:** Full playable loop verified in Chromium from Title → 3 Save Slots → Character Creation → Wave 1 → Shop Hover → Wave 31 Finale → NG+1 with `0` console errors.
3. **Visual / Gameplay:** Preserving `Space=Dash`, Auto-Signatures, and one-click Bug Report Export (`#pause-bug-report-btn`) keeps cold testing fast and frictionless.
4. **Premortem:** Biggest shipping risk is **real human comprehension and feel** (`0` external playtests logged so far) and **Storm Sovereign (`EXCEL_SLOT_TBD`)** clarity if testers notice a held slot.
5. **Adversarial:** `dist/` at `524 MB` total (with `352 MB` packed sprites) requires CDN compression/header checks (`Runbook F`) before broad public download.

## 4. Demoscene / Cartridge Developer (Memory, Performance, Compactness)
1. **Architecture:** Fixed 60 Hz simulation, prebaked RLE `.kpack.json` packs, zero `ctx.filter`, zero `shadowBlur`, zero per-frame radial gradients across hot combat loops.
2. **Runtime:** Wave 1 avg `7.68 ms` (`heap 77.63 MB`), Wave 31 victory avg `7.33 ms` (`heap 92.89 MB`), `98/128` cached bitmaps (`0` evictions), LAN delta compression **`-72.17%`** (`0/360` hash mismatches).
3. **Visual / Gameplay:** `radial_wavefront_grammar.mjs` caps active wavefronts at `16`, steps glyphs down under `effectCullLevel >= 2`, and uses crisp monospace ASCII primitives rather than heavy offscreen blur passes.
4. **Premortem:** Cold wave-pack transitions still spike under CPU software Skia (`2.7s` cold burst in headless Chromium) — real integrated-GPU 60 FPS soak (`Runbook B`) is mandatory before claiming hardware performance.
5. **Adversarial:** No memory leak observed across Wave 1 → Wave 31 jump, yet continuous 15-minute combat soak on weak hardware remains unverified and is accurately labeled external.
