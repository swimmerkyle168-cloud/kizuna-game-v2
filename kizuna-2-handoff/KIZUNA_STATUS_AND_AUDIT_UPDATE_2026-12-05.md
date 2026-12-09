# KIZUNA — Status, Audit Findings & Recommended Next Steps (2026-12-05)

**Mode:** Read-Only Audit & Planning Update  
**Safety Confirmation:** **Zero** live game files (`KIZUNA_Complete_Edition.html`), Excel workbooks, `kizuna-sprites/` assets, or generated images have been modified or created (aside from this status markdown report).

---

## 1. What We Have Done Today

1. **Completed Full Uploaded-Asset & Source Inventory (`public/assets/aistudio/` + Repo)**
   - Inspected `01-FINAL-EXCEL/KIZUNA-ATTACKS-ANIMATION-MASTER-CURRENT.xlsx` (`7` sheets, `10` bosses × `7` = `70` attacks; `11` bosses in `Original Attack Notes` including `condutor`).
   - Inspected `spreadsheet-6-attacks_*` (`Untitled_spreadsheet__6.xlsx` Sheet1: `27` boss headings × `7` = `189` slots). Identified `22` bosses with `6–7` defined attacks (`indie jones` missing `Signature Attack 2`) and **`4` completely blank bosses** (`crystal warden`, `hollowknight`, `storm`, `pork king`).
   - Visually inspected all `8` PNG sheets in `2_3f8a4597.zip` (`KIZUNA-STUDIO-AI-FINAL-BOSS-ATTACK-HANDOFF_3f8a4597.zip`), `Roster_reference_sheet_c13de4ce.png` (`850×2040`), and `Markdown-preview__1__156d760a.png` (`256×2268`). Verified `WhatsApp_Image_2026-12-04_at_12.52.23_PM_23820ada.jpeg` is an unrelated structural-engineering note.
   - Read `kizuna-ascii-2d5-handoff_a8166c0c.pdf`, `01`–`04` MD handoffs, `sprite-index_f2dc290e.md`, `KIZUNA-GEMINI-FULL-TECHNICAL-HANDOFF_264b1a4b.md`, `DECISIONS.md`, `HANDOFF.md`, `ARCHITECTURE.md`, `QUEUE.md`, `README.md`, `GEMINI_HANDOFF.md`, `KIZUNA_Master_Roadmap_and_Premortem.md`, and `KIZUNA_Copilot_and_Muse_Handoff_Pack.md`.
   - Audited `/kizuna-sprites/dense-frames/` (**`1,728` JSON files**, including `233` `DENSE_NAMED_*` items, `310` `DENSE_MOB*` enemy sprites, `194` `DENSE_SIGWINDUP*`, `189` `DENSE_ATKWINDUP*`, `184` `DENSE_SIGPROJ*`, `182` `DENSE_ATKPROJ*`, `26` `DENSE_BOSSPROJ*`, `26` `DENSE_WINDUPFULL*`, `40` `DENSE_TERR*`) and `/kizuna-sprites/png-renders/` (`190` PNGs).

2. **Locked Authoritative Identity Corrections (`APPROVED DESIGN DECISION`)**
   - **Frost (`frost`):** Display name **Frost** (previously `Frost Warden`), approved sprite **`DENSE_CRYSTALWARDEN`** (`APPROVED_SPRITE_REASSIGNMENT`, `LEGACY_CONSTANT_NAME_RETAINED`). Legacy `DENSE_FROST` is `SUPERSEDED_VISUAL_REFERENCE` / `DO_NOT_RESTORE_AUTOMATICALLY`. *(Live HTML L1231 still reads `'2. FROST WARDEN, ICE QUEEN (W2)'` — flagged for future text update.)*
   - **Lina Reverse (`pyre`):** Single boss renamed from `Pyre` (`DISPLAY_NAME_RENAME`, `SAME_RUNTIME_BOSS`, `LEGACY_RUNTIME_ID_RETAINED`). Never counted twice.
   - **Crystal Warden (`crystalwarden`):** **`BLOCKED: CRYSTAL WARDEN CURRENT VISUAL AUTHORITY REQUIRED`** (`BLOCKED_PENDING_CURRENT_AUTHORITY_CONFIRMATION`).
   - **Moonhowl & King Wobble:** Quadrupedal Moonhowl locked; red-skin / blue-jacket King Wobble (no mallet star emblem, baseball-style Tomato Finale spawning purple tomato on hammer contact) locked.

3. **Audited `KIZUNA_Complete_Edition.html` (`1,412,361` bytes, `9,743` lines) Against All Design Directives**
   - **Game Vision & Lore / Stash Audit:** Confirmed Wave-31 **Jamina** rescue ending (`"YOU FOUND HER... JAMINA."`), `ally_jamina`/`ally_ash`/`ally_dacerd`/`ally_vek` in the atlas, and boss `memory` strings in `BOSS_MANIFEST`. Confirmed **`stash`** (`0` hits), **`easter`** (`0` hits), save persistence (`localStorage = 0` hits), and item workbook (`233` items) are **`UNKNOWN` / absent from workspace**.
   - **Play-Model Audit (Manual Drop Skills vs. Auto Trait Skills):**
     - Found a **major contradiction**: `KIRBY_8_DROP_SKILLS` (`8` skills, `2` slots, `36` combos) currently **auto-fire every `150` frames (`2.5s`) toward `state.boss`** via `executeKirby64ComboRelease`, while `canvas` `pointerdown` does **not** fire Drop Skills (it only tracks `mouse.down` and HUD card clicks). Both Oct 25 and Dec 5 directives require **manual aim + manual fire**.
     - Audited all `14` items in `ITEM_EQUIPMENT_CATALOG` (`5` left hand, `5` right hand, `2` ring, `2` relic; all with `uniquePerk` descriptions) + `9` distinct `wpn_*` auto-firing weapons + `aegisWard` 9-stage defense halo + `8` `VENDOR_PERM_STAT_RELICS`. Identified **`219+` `DENSE_NAMED_*` items** on disk (including `NIGHTJAVELIN`, `CINDERCROWN`, `ANTIMAGICSHIELD`) not yet in runtime code or Excel.
   - **Run-Feel, Rotation, Level & NG+ Audit:**
     - Confirmed `BOSS_ORDER` (`26` entries = `21` solo pool + `pip`/`pop` Wave-31 finale + `3` special defs `porkking`, `hollowwarden`, `crystalwarden`; `storm` is in Spreadsheet 6 only).
     - Confirmed the run is currently a **31-wave back-to-back boss gauntlet** (`15/21` Reduced + `15/21` Veteran + `W31` Pip & Pop), with zero ordinary `mob_*` chambers, zero intermission/shop loops, zero run/persistent currencies, and only one detached secret level (`Space Invaders Secret Level`, unlocked post-W31).
     - Found **`NG+` discrepancy (`ANOMALY`):** `state.ngPlusLevel` forces `veteranOverride = true` from Wave 1 and updates badges, but **does not alter telegraph tempo, waves, secrets, or Stash** despite modal copy promising `"faster NG+ telegraph tempo, and deeper build synergy discovery"`.

4. **Completed Lean-Engineering & Performance Audit (§37, Items 1–25)** — documented in full below.

---

## 2. Lean-Engineering & Performance Audit (`KIZUNA_Complete_Edition.html`)

1. **Current Logical Resolution (`VERIFIED FACT`):** `W = 640`, `H = 480` on `<canvas id="gameCanvas" width="640" height="480">` (`L252`, `L1619`).
2. **Current Display Scaling (`VERIFIED FACT`):** CSS `width: 100%; height: auto; aspect-ratio: 4 / 3; image-rendering: pixelated;` (`L30–40`). Pointer events convert client coordinates to logical `640×480` space via `canvas.getBoundingClientRect()` (`L9537`, `L9543`). No DPR canvas resizing is performed.
3. **Current Simulation Loop (`VERIFIED FACT`):** Fixed-step `FIXED_STEP_MS = 1000 / 60` accumulator inside `requestAnimationFrame(loop)` (`L9636–9660`), with backlog clamp (`delta = Math.min(100, ...)` and reset if `frameAccumulator > FIXED_STEP_MS * 2`). Calls a structured 10-phase `updateGame()` (`Input → Player → Equipment → Enemy → Boss → Casting → Projectile → Status → Effect → Cleanup`), then `drawGame()`, plus `syncUI()` every 3rd frame.
4. **Current Rendering Path (`VERIFIED FACT`):** 8-phase guarded `DRAW_DIAG.runPhase()` pipeline (`World → Enemies → Player → Telegraphs → Projectiles → Effects → UI → Overlay`) with `DRAW_DIAG.resetCanvasState()` per frame (`setTransform`, `globalAlpha`, `source-over`, `imageSmoothingEnabled = false`, `filter = 'none'`).
5. **Canvas Count (`VERIFIED FACT`):**
   - `1` primary gameplay `<canvas id="gameCanvas">` (`640×480`).
   - `1` static offscreen `TORCH_CANVAS` (`220×220`).
   - Cached `32×32` offscreen canvases inside `PROJECTILE_PIXEL_ART_CACHE` (`L6253–6260`, created lazily per unique `(shape, palKey, frameIdx)`).
   - `1` inspector hero canvas (`cardHeroSpriteCvs`, `48×48`) plus multiple dynamic DOM `<canvas>` thumbnails (`24×24` / `32×32`) inside sidebar/codex cards (`L8541–9075`).
6. **Offscreen-Canvas Use (`VERIFIED FACT`):** Used effectively for `TORCH_CANVAS` (single pre-baked radial gradient, avoiding per-frame gradient allocation) and `PROJECTILE_PIXEL_ART_CACHE` (`32×32` pre-rendered projectile sprite stamps). **No** offscreen static terrain cache or offscreen ASCII glyph atlas exists yet.
7. **Current Glyph Rendering (`VERIFIED FACT` / `ANOMALY`):**
   - Authoritative bosses, player skins, props, and some projectiles render via `drawAuthoritativeDenseSprite` (`ctx.drawImage()` of pre-decoded base64 PNGs from `AUTHORITATIVE_DENSE_ATLAS_B64`), **not** runtime `drawDense` ASCII glyph grids.
   - Procedural `drawDenseGrid()` (`L1079–1184`) draws ASCII rigs via `ctx.fillRect()` (3-part selout + bevel + core) and optional `ctx.fillText()` glyph overlay.
   - Arena/UI labels in `World` (`L5296–5347`), `Enemies` (`L5389–5399`), and particles call `ctx.fillText()` directly every frame without a pre-rendered glyph atlas.
8. **Current DENSE Format (`VERIFIED FACT` / `ANOMALY`):**
   - On disk (`/kizuna-sprites/dense-frames/`), sprites use flat `t: 0` JSON `{w, h, g, c}` ASCII grids (`1,728` files).
   - Inside live `KIZUNA_Complete_Edition.html`, `AUTHORITATIVE_DENSE_ATLAS_B64` (`L791`) stores **137 PNG base64 data URIs** (`886,303` chars / `~865.5 KB`), diverging from the Dec 5 ASCII-PDF runtime contract (`{w, h, g, c}` + `drawDense`).
9. **Current Terrain Rendering (`VERIFIED FACT`):** Redrawn from scratch every frame inside `World` (`L5267–5303`): full `fillRect(0,0,W,H)`, `19+13` grid line paths (`stroke()`), `2–3` `TORCH_CANVAS` blits, `2` `fillText` border strings, and `3` prop sprites (`prop_grotto_lit`, `prop_waypoint_lit`). No chunking, dirty flags, or cached floor layer.
10. **Current Collision Method (`VERIFIED FACT` / `ANOMALY`):**
    - Projectile collision (`L5092–5160`) uses simple circle distance (`Math.hypot`) against the 1 active player or 1 active boss (plus linear check against 32 invaders in Space Invaders).
    - Blade/melee sweep uses 4-axis SAT (`satOverlap` on ~82% shrunken OBBs, `L2289–2304`, `L5767`).
    - **`spatialGrid` (`L2343–2355`) is rebuilt every frame (`rebuildSpatialGrid()` allocates new cell buckets into a `Map`) ONLY to display `activeSpatialCells` telemetry (`L8117`) — it is never queried for collision.**
11. **Current Object Allocations (`VERIFIED FACT`):**
    - **Zero pooling:** `spawnProjectile` (`L4550–4574`) pushes a freshly allocated ~40-field JS object per projectile and cleans up via `Array.splice()` (`L5255`).
    - `spawnParticle` (`L2246–2262`) allocates a new `{x,y,vx,vy,ch,color,life,maxLife}` object per spawn and evicts via `Array.shift()` / `Array.splice()` (`L5249`).
    - `rebuildSpatialGrid()` clears a `Map` and allocates new `[]` arrays every tick.
    - Pointer listeners (`pointermove`/`pointerdown`, `L9537–9543`) call `canvas.getBoundingClientRect()` on every event.
12. **Current Projectile Limits (`VERIFIED FACT`):** **Unbounded** (`no hard pool cap` in `spawnProjectile`, `L4550–4574`). Only `particlesT2` has spatial throttling.
13. **Current Particle Limits (`VERIFIED FACT`):** Capped across 3 priority arrays (`140` Tier-0 causal bursts + `180` Tier-1 trails + `80` Tier-2 cosmetic sparks = **`400` max particles**), using `shift()` FIFO eviction on overflow (`L2248–2261`).
14. **Current Entity Limits (`VERIFIED FACT`):** `1` player (`state.player`), `1` active boss (`state.boss`, with Pip & Pop coupled logically via boss slot), `32` invaders in Space Invaders mode (`4×8`), `5` arena skill pedestals (`state.pickups`), unbounded `arenaHazards` / `telegraphedAoEs`.
15. **Current Input Path (`VERIFIED FACT`):** Global `window` `keydown`/`keyup`/`blur` (`state.keys` dictionary) + `canvas` `pointermove`/`pointerdown`/`pointerup` (`state.mouse`). No gamepad API. Uses string key lookups per frame inside `updateInputPhase()` (`L2380–2384`).
16. **Current Save Format (`VERIFIED FACT`):** **None (`localStorage = 0` hits).** All progression (`ngPlusLevel`, `secretUnlocked`, `runSeed`, `vendorStats`) is volatile in-memory `state` only.
17. **Current Loading Strategy (`VERIFIED FACT`):** Monolithic single-HTML preload: all `137` `AUTHORITATIVE_DENSE_ATLAS_B64` PNGs (`new Image()`) + Web Audio + Tailwind CDN + Google Fonts load up front at boot (`L7–10`, `L793–799`), masked by `#loadingScreen`. No per-chamber or per-world lazy loading.
18. **Current Duplicate Data (`VERIFIED FACT`):**
    - `0` exact byte-identical base64 duplicates inside `AUTHORITATIVE_DENSE_ATLAS_B64` (verified via SHA-256 across all `137` keys).
    - **Structural/domain duplication:** `LEFT_HAND_CATALOG`/`RIGHT_HAND_CATALOG` (`L1724–1737`) duplicate metadata fields already present in `ITEM_EQUIPMENT_CATALOG` (`L1822+`); `kizuna-sprites/dense-frames/` holds legacy/superseded files alongside active ones; `public/assets/aistudio/` contains duplicate MD/ZIP uploads (`1_9decfb6e.zip`, `2_3f8a4597.zip` = `KIZUNA-STUDIO-AI-FINAL-BOSS-ATTACK-HANDOFF_3f8a4597.zip`).
19. **Current Large Embedded Assets (`VERIFIED FACT`):**
    - `KIZUNA_Complete_Edition.html`: **`1,412,361` bytes** total, of which `AUTHORITATIVE_DENSE_ATLAS_B64` (line `791`) accounts for **`886,342` chars (~`865.6 KB`, ~61% of file size)**. Remainder (~`526 KB`) is game script, boss/attack manifests, catalogs, and Tailwind DOM markup.
20. **Current Performance Measurements:**
    - **`NOT_YET_PROFILED` (`UNKNOWN`):** Live headless/browser frame-time captures (`avg`, `p95`, `p99`, `GC pauses`, `heap MB`, `300-projectile` stress trace) have not been measured in this read-only audit. Code exposes `#teleFps` (`state.frameMs`), `#teleProj`, and `#telePool` (`L8116–8121`), which measure `drawGame()` only (excluding `updateGame()` + DOM `syncUI()`).
21. **Highest-Risk Bottlenecks (Code-Verified Risks — `DERIVED FACT`):**
    - **Per-frame GC churn:** Unpooled projectile objects, unpooled particle objects with `Array.shift()`/`splice()`, and `rebuildSpatialGrid()` allocating cell arrays every tick without being used.
    - **Unbounded projectile growth:** No projectile pool cap during dense patterns or future multi-enemy waves.
    - **Per-frame terrain redraw + `ctx.fillText` churn:** Redrawing background grid + ASCII borders + UI labels via `fillText` every frame rather than caching static terrain chunks.
    - **DOM/CSS runtime dependencies:** External Tailwind Play CDN script + Google Fonts + `syncUI()` DOM mutations every 3 frames during combat.
    - **Missing spatial collision integration:** Once `DENSE_MOB*` wave chambers (`100–250` enemies) are introduced, linear collision will fail unless `spatialGrid` is actually queried and pooled.
22. **Recommended Optimizations (Wait for Profiling Gate Before Implementing):**
    - Instrument `updateGame()`, `drawGame()`, `syncUI()`, and heap allocations in Chrome DevTools / headless test harness first to establish baseline `p95`/`p99`.
    - Replace `Array.shift()`/`splice()` particle & projectile churn with fixed-capacity ring/free-list object pools (`projPool`, `partPool`).
    - Either **remove** dead `rebuildSpatialGrid()` array allocations in 1v1 boss mode OR upgrade `spatialGrid` into a reusable integer-bucket pool actually queried for enemy-wave & projectile collision.
    - Cache static chamber terrain onto an offscreen canvas (dirty-chunk updates only on decals/frost/scorch).
    - Cache `canvas.getBoundingClientRect()` on resize/scroll instead of per pointer event.
    - Consolidate `LEFT_HAND_CATALOG` / `RIGHT_HAND_CATALOG` into views over `ITEM_EQUIPMENT_CATALOG` and unify runtime sprite format (`drawDense` ASCII vs atlas PNG) per creator architecture decision.
23. **Optimizations That Should NOT Be Attempted Yet:**
    - Do **not** rewrite entity/projectile arrays into `Struct-of-Arrays` (`Float32Array`) before profiling shows JS object pooling is insufficient.
    - Do **not** build an offline pre-computed trig table (`sin`/`cos` LUT) or frame-delta compressor before validating sprite identity & animation pipeline.
    - Do **not** minify/pack `KIZUNA_Complete_Edition.html` or split lazy asset bundles until the vertical-slice architecture (chamber waves + manual Drop Skills + Item Trait Skills) is finalized.
24. **Proposed Vertical-Slice Budgets (`PROVISIONAL DESIGN PROPOSAL` — Requires Hardware Profiling Verification):**
    - **Frame budget:** `16.67 ms` (`60 FPS`), targeting `< 10 ms` combined `update + draw` in normal play, `p99 < 15 ms` in stress wave.
    - **Entity budgets:** `1` player, `1` active boss (or `1–2` coupled), `≤ 120` ordinary enemies, `≤ 6` elites, `≤ 600` pooled projectiles, `≤ 600` pooled cosmetic particles (with Tier-0 causal reserve protected), `≤ 32` simultaneous damaging AoEs, `≤ 12` local light masks.
25. **Decisions Requiring Creator Approval:**
    1. **Runtime Sprite Standard Decision:** Should the live runtime standardize on `{w,h,g,c}` `drawDense` ASCII grids (Dec PDF spec), or keep pre-rendered `AUTHORITATIVE_DENSE_ATLAS_B64` PNG blits, or compile ASCII grids once at chamber load into offscreen canvases?
    2. **Vertical-Slice Chamber Conversion:** Approve building the 7-chamber playable vertical slice (Entry → Mob Wave + Optional Objective → Elite → Safe Intermission/Shop → Foreshadow → Boss → Aftermath) using existing `DENSE_MOB*` + `Moonhowl`/`Lina Reverse` before refactoring all 26 bosses.
    3. **Manual Drop-Skill Control Fix:** Approve removing auto-fire from Drop Skills (`synergyPeriod`) and binding primary Drop Skill firing to manual cursor aim + left-click / mapped fire key while keeping equipped items & unique Trait Skills automatic.
    4. **Crystal Warden Visual Authority & Missing Data:** Provide Crystal Warden's approved visual reference, fill `Spreadsheet 6` blanks (`crystal warden`, `hollowknight`, `storm`, `pork king`, `indie` Sig 2), and supply the item workbook covering the `233` `DENSE_NAMED_*` items.
    5. **Stash / NG+ / Save Scope:** Define real `NG1+` world/wave/lore changes and `localStorage` save schema + non-spoilery `Stash` integration rules.

---

## 3. What We Suggest We Do Next (Recommended Sequence)

To turn today's audits into shipped progress without rework or scope drift, we recommend the following **5-step sequence**, pausing for your sign-off at each gate:

1. **Gate 1 — Creator Decisions & Missing Data Lock (No Code Changes)**
   - Confirm: (a) **Crystal Warden** visual authority, (b) **Spreadsheet 6** blank attack specs (`crystal warden`, `hollowknight`, `storm`, `pork king`, `indie` Sig 2), (c) **Item/Trait Workbook** for the `233` `DENSE_NAMED_*` items, (d) **Runtime sprite path** (`drawDense` `{w,h,g,c}` compiled on load vs. atlas PNGs), and (e) **Vertical-slice boss** (`Lina Reverse` or `Moonhowl`).
2. **Gate 2 — Profile Baseline & Lock Vertical-Slice Architecture Spec**
   - Run a lightweight frame-time / heap / draw-call benchmark on `KIZUNA_Complete_Edition.html` under a 300-projectile stress scenario so all optimization choices rest on real numbers.
   - Lock the **KIZUNA Play Model & Chamber Vertical-Slice Spec** (separating Manual Click-Fired Drop Skills, Automatic Item Trait Skills, Run-Only vs Persistent Progression, Save Schema, and NG1 World Changes).
3. **Gate 3 — Repair & Harden Core Play Model (Vertical Slice Foundation)**
   - Switch Drop Skills to true **manual aim + click/button firing**, keeping equipped weapons/halos/Trait Skills **automatic**.
   - Replace per-frame `shift()`/`splice()`/`rebuildSpatialGrid()` churn with pooled projectiles/particles, reusable spatial hash (actually used for wave collisions), cached static terrain canvas, and transactional `localStorage` save state.
   - Apply verified workbook & identity updates (`Frost` display label, Wobble baseball Tomato Finale, Librarian 8-page 360° / red spiral / sequential cannon-book impacts, Lina Reverse cards).
4. **Gate 4 — Ship & Playtest the 1-Zone Vertical Slice**
   - Connect `DENSE_MOB*` waves, optional objective + rating (`CLEAR`–`GOLD`), build-changing reward draft, safe Intermission/Relic trade, 1 finished boss (`Lina Reverse` or `Moonhowl`), aftermath lore/NG1 flag, and 1 subtle Stash clue. Stress-test at 60 FPS (`p99 < 16.67 ms`) across `1280×720` and `1920×1080`.
5. **Gate 5 — Scale Pipeline Across Full Content**
   - Once the vertical slice passes gameplay and 60 FPS gates, run the locked ASCII conversion + 2.5D socket/projection pipeline pack-by-pack across the remaining bosses and 233 named items.
