# KIZUNA 2 — Complete Technical, Creative, Pipeline & Historical Handoff Bible

**Generated:** 2026-12-08  
**Purpose:** Exhaustive, zero-summarization handoff package transferring the entire KIZUNA project—playable game, Creator Sandbox, 3D-to-ASCII production pipeline, skills, quality gates, concept art, Spreadsheet 6 mechanics, attack inspirations, audit ledgers, scripts, and architectural decisions—into the new GitHub-connected **Kizuna 2** repository/app.

---

## 1. Repository & App Merge / Import Overview

This archive contains **two distinct layers of the KIZUNA project** plus the complete historical production trail connecting them:

1. **Protected Live Playable Cartridge (`KIZUNA_Complete_Edition.html`)**
   - `1,412,361` bytes, `9,743` lines, protected SHA-256 `88a9c5ef86016f180b398f81421d39eb80fa1170cdea1c78709dd445c5d37d7d`.
   - **Rule:** NEVER modify this file directly during boss/sprite R&D until a boss passes Creator Review and enters final game integration.
   - **What it runs:** `640x480` 2.5D HTML5 Canvas arena (`image-rendering: pixelated`), fixed `60 Hz` (`1000/60`) simulation accumulator, 31-wave gauntlet across `26` bosses (`21` solo pool + `pip`/`pop` Wave-31 finale + `porkking`, `hollowwarden`, `crystalwarden`), `player_sev` (`64px` height vs `88px` boss height), `14` equipment items, `8` canonical Drop Skills + `36` Kirby 64 dual-skill combinations, `6.0s` Dash System (`2.0s` minimum floor), and Space Invaders secret ending (`W31` Jamina rescue).

2. **Active Authoring & Review Surface (`KIZUNA_CREATOR_SANDBOX.html`)**
   - Served at `/` by `server.ts`.
   - Houses the **16-Layer Authoritative 2.5D Canvas Renderer**, live frame scrubber (`F00–F15`), `BODY_ONLY` / `COMPOSITE_16_LAYER` / `GLOW ON vs OFF` toggles, movable `@ PLAYER` interactive arena (`WASD` / `IJKL` / click-drag, real `64/88` height box, real collision & status reactions), native 8-direction switching (`S, SE, E, NE, N, NW, W, SW`) with `AUTO-FACE: ON`, and the Universal Bounds / Coverage debug inspectors.
   - **Current Roster Status inside Sandbox:**
     - **4 `APPROVED_BENCHMARK` Bosses:** `Frost`, `Lina Reverse`, `Moonhowl`, `Isoka`.
     - **4 `COLD_REVIEW_READY` Batch-1 Bosses:** `Captain Brinebeard` (recently overhauled across A01–A07), `Ronin`, `Conductor`, `Queen Vespa`.
     - **Queued Roster:** Remaining 17+ bosses in `pipeline/roster_body_production_queue.json`.

3. **Note on Trimmed GitHub Zip vs This Full Archive**
   - Earlier, `kizuna-game-github-export.zip` (`36.72 MB`, `127` files) was built as a lean runtime-only GitHub export.
   - **This archive (`kizuna-2-complete-handoff.zip`)** intentionally keeps **everything**—all concept art (`public/assets/aistudio/`, `src/assets/images/`), all `skills/`, all `scripts/`, all 3D models & GLBs (`models/source/`, `models/interchange/`, `models/export/`), all `kizuna-sprites/` (`1,728+` DENSE JSONs & PNGs), all proof sheets (`FROST_*.png`, `LINA_*.png`, `UNIVERSAL_*.png`, `renders/`, `reviews/`), all historical docs/spreadsheets, and all pipeline ledgers—so **Kizuna 2** has 100% full fidelity and zero lost context.

---

## 2. Chronological Evolution: How We Got Here & Why Every Choice Was Made

### Stage 1 — Single-Source Relay & Repo Governance (`DECISIONS.md`, `ARCHITECTURE.md`, `HANDOFF.md`)
- **Why:** Work bounced across multiple AI seats (Gemini, Antigravity, Google AI Studio, Muse, Copilot CLI) and previously suffered from context drift and overwritten states.
- **Choices Locked (`2026-10-25`):**
  - GitHub (`swimmerkyle168-cloud/kizuna`) is the single source of truth; `HANDOFF.md` is the canonical state file.
  - Kyle (creator) approves everything; a push is never approval.
  - `KIZUNA_Complete_Edition.html` stays strictly read-only until explicit creator integration sign-off.
  - `ADDENDUM.md` established that the current code lineage supersedes the older `KizunaCleaned` Muse snapshot.

### Stage 2 — Same-Reality Cartridge Repairs & `kizuna-sprites/` (`GEMINI_HANDOFF.md`)
- **Problem Diagnosed:**
  1. `CRYSTALWARDEN` (Ice Queen) and `FROST` (Hulking Ice Golem) had swapped windup files (`DENSE_WINDUPFULL_BOSS_*` and `DENSE_ATKWINDUP_*`).
  2. Six bosses (`BRINEBEARD`, `HONEYBEAR`, `INDIE`, `JESTER`, `PORKKING`, `WOBBLE`) used `t: 1` tile-compressed JSONs referencing omitted `TILE8` dictionaries, causing horizontal scanline tearing and blank attack frames (`BRINEBEARD_ANCHOR` & `BRINEBEARD_SIG` were 100% blank).
  3. Four bosses (`DREADNOUGHT`, `GATEKEEPER`, `LEVIATHAN`, `LIBRARIAN`) morphed into completely different characters mid-attack.
  4. Projectiles felt disconnected (`WOBBLE` fired a purple potion instead of his royal mallet; `PORKKING` fired flat brown noise).
- **Fixes Built:** Rebuilt `26` windups and `189` per-attack windups into flat `t: 0` RLE JSONs (`kizuna-sprites/dense-frames/`) and sculpted `26` primary + `182` per-attack physical projectiles (`DENSE_ATKPROJ_<BOSS>_<ATK>.json`) with 6-shade bevel dithering and `1px` dark Selout outlines.

### Stage 3 — Authoritative Identity Corrections & Game-Feel Audit (`KIZUNA_STATUS_AND_AUDIT_UPDATE_2026-12-05.md`)
- **Identity Locks (`APPROVED DESIGN DECISION`):**
  - **Frost (`frost`):** Display name **Frost** (previously `Frost Warden`); canonical sprite reassigned to **Ice Queen** (`DENSE_CRYSTALWARDEN`, `APPROVED_SPRITE_REASSIGNMENT`). Legacy golem `DENSE_FROST` is `SUPERSEDED_VISUAL_REFERENCE` (`DO_NOT_RESTORE_AUTOMATICALLY`).
  - **Lina Reverse (`pyre` / `lina_reverse`):** Single boss renamed from `Pyre` (`DISPLAY_NAME_RENAME`, never counted twice).
  - **Crystal Warden (`crystalwarden`):** Explicitly `BLOCKED_PENDING_CURRENT_AUTHORITY_CONFIRMATION` until new visual authority is provided.
  - **Moonhowl:** Locked strictly as a **quadrupedal wolf beast** (never upright werewolf).
  - **King Wobble:** Locked as red-skin, blue-jacket royal penguin with wooden/gold mallet (no star emblem on mallet) and baseball-style Tomato Finale.
- **Game Mechanics Audit Findings in `KIZUNA_Complete_Edition.html`:**
  - `KIRBY_8_DROP_SKILLS` currently auto-fires every `150` frames (`2.5s`) toward `state.boss`, contradicting both Oct 25 and Dec 5 directives requiring **manual cursor aim + click/button fire** for Drop Skills while keeping equipped items/Trait Skills automatic.
  - `spatialGrid` allocates buckets every tick only for telemetry—it is never queried for collision yet.
  - Zero object pooling for projectiles (`spawnProjectile`) or particles (`Array.shift()`/`splice()`), and zero `localStorage` save persistence (`NG+` only flips `veteranOverride = true` without altering telegraphs/worlds/Stash).

### Stage 4 — Diagnosing Why Image Generators & Early ASCII Failed (`01-brief-and-diagnosis_18b3886a.md` & `skills/kizuna-ascii-art-pipeline/`)
- **6 Root Causes Identified:**
  1. Image generators redesigned faces/anatomy when asked for attack poses -> Fixed via reference-crop workflow & true 3D skeletal rigs.
  2. `LANCZOS` downscaling smeared colors into grey mud (`10x` reduction from `512px` to `48–128` cols) -> Fixed via **Peak Downscale** (max saturation × luminance per cell) + direct multi-pass 3D rasterization.
  3. Cheap runtime tricks (`±1 cell` shift, `3%` squash) ruined silhouette motion -> Fixed via **16-frame keyframed attack cycles (`F00–F15`)**.
  4. `debug_ascii/` PNGs were pictures of ASCII, not runtime art -> Fixed via pure runtime JSON manifests (`models/export/*.json`).
  5. Per-panel sockets and ground anchors were copy-pasted across panels and `contact/` duplicated `body/` -> Fixed via live per-frame socket measurement and separated layers.
  6. Uniform neon outlines turned characters into glowing blobs -> Fixed by **v4.0 Source-Driven Internal Energy Lighting (`skills/kizuna-ascii-art-pipeline/`)**:
     - `70–85%` Detailed Base Art (MUST pass cleanly with `GLOW OFF` / `ENERGY OFF`, zero uniform silhouette outline!).
     - `10–20%` Active Energy Propagation & Reflected Light (`>= 85%` base glyph preservation).
     - `2–5%` Bright Emissive Core (`@ % # *` clusters).
     - `3–10%` External Dissipation Particles.
     - **8 Material Profiles:** `METAL`, `CRYSTAL`, `CLOTH`, `FUR`, `WOOD`, `STONE`, `SKIN`, `SPECTRAL` (each with bespoke `reflect_gain`, `falloff_exp`, `hue_preserve`, `specular_sharpness`, `breakup`).
     - Pure Monospace ASCII (`JetBrains Mono Bold`, `0.60` cell aspect ratio, `#050608` void, `pixelUnderlayAlpha = 0.0`).

### Stage 5 — V3 Retrospective Audit & True 3D XYZ Skeletal Rig Breakthrough (`reports/KIZUNA_ASCII_PIPELINE_AUDIT_V3.md` & `skills/kizuna-boss-sprite-pipeline/SKILL.md`)
- **Why 2D Front-Extrusion Collapsed:** Extruding front art into voxels created flat cardboard slabs on `E`/`W` (`±90°`) turns.
- **Why Early Lina Looked Chibi:** `4.6`-head proportion, `0.88m` bell skirt, and `46%` legs looked stocky vs concept `PYRE`. Rebuilt to **`~7.0` heads tall** (`54%` legs, petite head, slender wasp waist, vertically draped high-slit coat-tails, 46 named 3D `partId` meshes).
- **Mandatory Technical Laws Locked in V3:**
  1. **True Right-Handed XYZ Model Space (`kizuna_3d_skeletal_engine.mjs`):** `+Y = Up`, `+Z = Forward/Aim`, `+X = Character Left`, `-X = Character Right`. Native `rootGroup.rotation.y = yaw` across all 8 directions (`S, SE, E, NE, N, NW, W, SW`) — **zero horizontal mirror cheats**.
  2. **Ground-Plane Feet Aim & Upright West Flip:** Aim from `groundOriginY` (never chest midpoint, which aimed `E`/`W` shots diagonally upward!). When rotating directional ASCII projectiles (`ctx.rotate(angleRad)`), apply `if (Math.cos(angleRad) < 0) ctx.scale(1, -1)` so West-facing waves, blades, anchors, cards, and arrows stay upright.
  3. **True Visual Spine Centerline (`visual_centerline`):** Export `spine_col`, `norm_x`, `norm_core_y`, `norm_feet_y` so ground shadows, floor lights, and OHK radial shatters align at `0.0px` delta even with asymmetric weapons/tails.
  4. **Proportional Expanded Action Boxes:** Keep Neutral turnarounds at `128×74`, but render dynamic attack cycles onto expanded grids (`236×152` Lina, `224×110` Moonhowl, `232×144` Brinebeard, etc.) while scaling camera `halfHeight` by `ATK_ROWS / 74` and pinning feet to `expectedGroundOffsetY` — giving **`0` clipped frames**, **`0` square-corner clamping**, and **100% identical on-screen stature**.
  5. **Projectile Trail vs Telegraph vs Height-Drip Separation (Creator Audit Fix):**
     - **Telegraph:** Always aligns along the floor ahead of the caster along the exact travel direction the projectile will follow so the danger lane is readable before launch.
     - **Elevated Projectile Height Trail (`drawElevatedProjectileHeightTrail`):** Elevated flying orbs/bolts (`Frost Bolt`, `Frost Orb`, `Abyssal Water Orb`) render a **ground shadow ellipse + vertical drip column directly beneath the projectile** (`groundY -> orbY`) to communicate 2.5D height, strictly distinct from the **backward wake/trail** behind the projectile and the **floor telegraph** underneath.
  6. **Crisp Anti-Smudge ASCII Scaling:** Large airborne sprites (`Meteors`, `Boulders`, `Water Orb`) use bold `19–32` col grids drawn with `cellW >= 4.2px`, `cellH >= 6.5px` and low `shadowBlur` so individual ASCII glyphs remain sharp rather than blurring into pixel blocks.

---

## 3. Skills, Quality Gates & Production Scripts Reference

### A. Custom Skills in `/skills/` & `/docs/`
1. **`skills/kizuna-ascii-art-pipeline/SKILL.md` & `config/unified_style_v3.json`** — v4.0 art direction, 4-band energy hierarchy, 8 material response curves, 10-stage attack energy progression (`IDLE -> INTENT -> FORMATION -> LOAD -> RELEASE -> TRAVEL -> CONTACT -> IMPACT -> RECOVERY -> DISSIPATION`), and `validateSourceDrivenEnergy()` Section 14 validator.
2. **`skills/kizuna-boss-sprite-pipeline/SKILL.md`** — V2 5-stage boss workflow (Stage A 3D Neutral + 8-Dir -> Stage B 16-Frame Weight-Driven Attack Cycles -> Stage C Causal Socket Accumulation & Projectiles -> Stage D 16-Layer Sandbox Wiring -> Stage E Cold-Review Proofs & Regression Tests), `64/88` scale authority, UI-matched chamfered ASCII OHK corridors (`drawKizunaOhkTelegraphCorridor`), and V3 audit extensions.
3. **`docs/kizuna-3d-ascii-production/SKILL.md`** — Canonical CLI & 12 Premortem Hard Gates (`node scripts/kizuna_pipeline.mjs audit|validate|build`).

### B. Blocking Quality Gates (`pipeline_quality_gates_v2.json` & `unified_style_v3.json`)
- `PASS_COMPLETE_CONCEPT_COVERAGE` (`100%` elements, `>= 95%` area)
- `PASS_IDENTITY_CRITICAL_ELEMENTS` (`100%`, zero omissions)
- `PASS_FULL_BOUNDS` (zero `CLIPPED_TOP/BOTTOM/LEFT/RIGHT`, `GROUND_CONTACT_MISSING`, `WEAPON_BOUNDS_TRUNCATED`)
- `PASS_NEGATIVE_SPACE` (`100%` negative-space holes preserved — prevents black-pit collapse)
- `PASS_EQUIPMENT_COMPLETENESS` & `PASS_LIMB_COMPLETENESS`
- `PASS_POSE_OCCLUSION` & `PASS_PROJECTILE_COMPLETENESS` (zero generic orb/bolt markers)
- `PASS_HORIZONTAL_BAND_LIMIT` (`<= 45%–55%` horizontal glyph band ratio)
- `PASS_TEMPORAL_STABILITY` (`>= 85%` unchanged-region retention paired with active motion proof)
- `PASS_SANDBOX_FIXTURE_PARITY` (hash & schema parity between manifests, sandbox, and runtime exports)

### C. Key Production & Verification Scripts (`/scripts/`)
- `scripts/lib/kizuna_3d_skeletal_engine.mjs` — Shared Three.js XYZ skeletal rig builder, `applyAnatomicalPose`, orthographic multi-pass rasterizer (`glowFinal` / `glowOff` / `ascii.body` / sockets / centerline).
- `scripts/build_all_3d_skeletal_bosses.mjs` — Generates full 3D skeletal 8-direction + 7-attack runtime packages for Batch-1 bosses (`isoka`, `brinebeard`, `ronin`, `conductor`, `vespa`, etc.).
- `scripts/build_frost_*`, `scripts/build_lina_reverse_benchmark_package.mjs`, `scripts/build_moonhowl_benchmark_package.mjs` — Reference boss builders.
- `scripts/test_lina_reverse_7_attacks_cold_review.mjs`, `scripts/test_moonhowl_7_attacks_cold_review.mjs`, `scripts/test_batch1_five_bosses_cold_review.mjs` — Automated structural gates + high-res contact sheet PNG generators.
- `scripts/run_19_boss_completeness_audit.mjs`, `scripts/build_19_boss_review_and_sheets.mjs` — Roster completeness audits across the 19/26 bosses.

---

## 4. Complete Bosses, Attacks, Mechanics & Inspirations (No Summarizing)

### Group A — The 4 `APPROVED_BENCHMARK` Bosses (Fully Built & Creator-Approved in Sandbox)

#### 1. Frost (`frost`) — Floating Ice Queen (`biped_floating`, Staff Tip)
- **Visual Authority & Evolution:** Reassigned from legacy golem `DENSE_FROST` to the Ice Queen (`DENSE_CRYSTALWARDEN` lineage), then rebuilt into **Bare Shoulders V2 (`108×60`, `spine_col: 42`)** with crystalline crown, open neckline, bare shoulders, flowing ice cape, and crystal staff.
- **All 7 Attacks & Exact Inspiration / Mechanics:**
  - **A01 — Frost Bolt:** `STAFF_TIP` single-point cryo compression (`2s` windup) -> fast `0.25D` (`8×18`) crystal lance projectile + `4×32` backward wake + elevated vertical drip & ground shadow; slows & damages on hit.
  - **A02 — Frost Orb Shatter:** Wide two-hand cradle -> `32×32` faceted carrier orb (`2–3s` cast) flying straight at player with ground shadow + vertical drip column; cracks 3 times and explodes into 8 blue frost shards over `360px` (`4.0D`) AoE.
  - **A03 — Solid Frost Ring:** Lowered ground brace, staff planted vertically -> `2x` (`480px`) expanding solid frost ring around Frost (`visual === collision`); contact chills/slows & damages.
  - **A04 — 3-Gap Ice Barrier:** Remote conducting stance -> ice fortification wall forms around player at `+100%` AoE (`>= 1.15x playerSpriteRefH`), depth-sorted (`REAR` behind player, `FRONT` in front), with **3 rotating exit gaps** every cast; touching barrier walls bounces player back and slows.
  - **A05 — Blizzard (`Diablo 2` Sorceress Blizzard inspiration):** Overhead `1.5x bossH` cloud canopy; **non-channeling** once cast—locks the blizzard storm onto the target area for **10 seconds** of whipping snow curtains and falling icicles while Frost is free to cast other attacks.
  - **A06 — 5-Spike Ice Line:** Low floor-directed lean -> sequential glacier spires (`1.0x bossH`) erupt along a narrow blue floor line; **spires persist on the map for 10 seconds**, acting as physical movement-blocking barriers that chill the player on touch.
  - **A07 — Central Crystal (Iceberg OHK):** Inward ceremonial enclosure -> summons sculpted 3-peak Iceberg (`+2301` cells) at `col 42` midpoint -> 12-way fracture over 3–4s -> wide center shatter (`440px`) releasing 8 slow dodgeable shards.

#### 2. Lina Reverse (`lina_reverse` / `pyre`) — Crimson-Gold Solar Sword & Pyro Caster (`biped_grounded_split_dress`)
- **Visual Authority & Evolution:** Renamed from `Pyre`. Evolved from 2D concept disassembly (`LINA_MASTER_5COL_DISSECTION_SHEET.png`) into a `~7.0`-head tall V3 Three.js skeletal rig (`236×152` action box, `128×74` neutral, `spine_col: 65`, `46` articulated parts: golden eyes, delicate chin, crimson-gold filigree corset, open front V-slit revealing sculpted thighs & bronze-gold heeled boots, 6 segmented flowing flame-red hair locks, right-hand winged solar greatsword, left-hand pyro orb palm). Self-lit inner-bright radial floor glow (zero dark oval shadow).
- **All 7 Attacks & Exact Inspiration / Mechanics:**
  - **A01 — Solar Greatwave:** 4-stage heated greatsword coil overhead -> heavy `190°` monotonic downward cleave -> fire ribbon trail -> `48×24` Solar Greatwave crescent projectile aimed parallel to ground plane.
  - **A02 — Radial Sunburst:** Candle palm + chest core compression -> 8 evenly spaced fireballs form edge-to-edge in a `360°` circle (`500px`) around Lina + continuous touching floor fire, then shoot linearly outward.
  - **A03 — Magma Geyser Line:** Heavy overhead blade slam into floor -> **10 tangent volcanic magma craters** (`+50%` range) erupt sequentially using irregular multi-tongue flames & splintered rock chunks (no geometric cones) + `5.0s` lingering floor burn.
  - **A04 — Magma Meteor Shower:** Sky-caller reach & pull conduit into `2.0x` overhead celestial magma portal -> **non-channeling** once cast, locking the meteor shower for **10 seconds** as 9 staggered crisp ASCII meteors (`44×24`) pepper marked AoE circles.
  - **A05 — Light Strike Array (`Dota 2` Lina Light Strike Array + Traditional Chinese `火` Fire Seal inspiration):** Left-hand fireball ignites a glowing **traditional Chinese `火` fireseal** inside a flame ring on the floor (`5s` telegraph) -> erupts into open multi-flame gasoline fire-pit plumes (`100%` AoE, zero cylinder caps).
  - **A06 — Radiant Sunlance:** Left-hand palm flame morphs into **5 solid-shaft Sunlances** (`48×10`, `1020px` long range) leaving continuous touching floor scorch trails.
  - **A07 — Supernova Phoenix (OHK):** Ceremonial ascension -> transforms into sculpted **Crested Spread-Wing Phoenix (`+2054` cells)** on `col 65` -> 12-way fracture shatter -> dramatic Phoenix Rebirth wings aftermath (Concept/Spreadsheet note also originally described a thin 4s blue lightning beam; evolved into Phoenix Supernova transformation in Sandbox benchmark).

#### 3. Moonhowl (`moonhowl`) — Quadrupedal Lunar Wolf Beast (`quadruped_wolf_beast`)
- **Visual Authority & Evolution:** True horizontal 4-legged, 4-pawed XYZ wolf rig (`moonhowl_quadruped_neutral.mjs`, `224×110` action box, `0/1008` clipped frames) with open fanged lunar maw, twin-crescent shoulder crest, flowing mane & bushy tail, and crimson-charged right forepaw. Zero upright werewolf drift.
- **All 7 Attacks & Exact Inspiration / Mechanics:**
  - **A01 — Cyclone Razor Wind Chakrams (ENERGY):** Back-mounted twin crescent discs detach from `CRESCENT_CREST` (zero double-draw on back during flight) and spin outward as `28×16` lunar wind chakram boomerangs.
  - **A02 — Sonic Howl Sound Beam (ENERGY):** Predator maw suction/compression -> parabolic acoustic sound pressure waves `)))` + oscillating harmonics launch parallel from `MAW_MOUTH`.
  - **A03 — Savage Wolf Pounce! (PHYSICAL):** Deep haunch crouch + claw skid marks -> parabolic cross-arena physical leap slam (`26×14` pounce claw wave); slows & damages on hit.
  - **A04 — Multi-Stage Double Claw (PHYSICAL):** Pounce/circle -> dual forepaw swipe -> `28×16` pincer fang claw waves surging forward across 3 distinct kinetic stages.
  - **A05 — Eclipse Haste Aura (ENERGY BUFF):** Arched sentinel stance activates a **10.0-second luminous chakra wisp aura circle** around Moonhowl (`-25%` skill cooldowns) that persists dynamically across subsequent attacks (`A03` Excel howl buff evolved into 10s haste wisp aura).
  - **A06 — Astral Starfall (ENERGY):** Zenith skyward howl (`MAW_MOUTH`) summons 7 sky runes & falling vertical starlight beams (`16×24`) dropping onto marked circles (adapted from `4s` moon-breaking starfall/boulder concepts).
  - **A07 — Blood-Moon Line-Strike (OHK HYBRID):** Long pounce coil telegraph while right forepaw ignites dark arterial crimson (`#7f1d1d` -> `#ef4444` -> `#fecdd3`) -> ultra-fast silhouette-hugging Blood-Moon linear dash + `2s` recovery pause, with fair inner hitbox inside chamfered OHK corridor.

#### 4. Isoka (`isoka` / `jester`) — Mature Phantom Magician (`agile_biped_jester`)
- **Inspiration & Visual Authority:** Directly inspired by **Hisoka (*Hunter × Hunter*)** ("court jester - rename to Isoka", razor suit playing cards, elastic pink **Bungee Gum**, bloodlusted **hair-down red-eye** execution) blended with ***Diablo 2* Hammerdin Blessed Hammers** for A03!
- **Creator Visual Fixes Locked:** Replaced an older caped avatar with the **mature, no-cape athletic jester** in tailored pants with full sculpted hair on the back of his head (zero bald spot when turning `N`/`NE`/`NW`), tall `1:5.5–7.0` sinister phantom proportions, and unclipped action bounds.
- **All 7 Attacks & Exact Mechanics:**
  - **A01 — Razor Card Throw (Color-Coded Deck & 6th-Card Recall):** Plucks a **color-coded suit card** matching the attack state (`♥/♦/♠/♣`) and fires it out to linger as a **field card obstacle** on the arena (up to **5 active cards**). **When all 5 cards are out and a 6th card is thrown, all 5 field cards are retrieved/recalled back to Isoka**, resetting the deck!
  - **A02 — 5-Card Linear Fan Spread:** Two-hand wide card fan spread -> shoots 5 cards linearly outward in a fan cone (fly off cleanly without staying on the field).
  - **A03 — Blessed Hammer Single Card Ring (`Diablo 2` Hammerdin inspiration):** Overhead twirl summons **one rotating set of 9 cards** that spirals outward at slowed rotation (`3x` wider AoE, `75%` slower rotation) out to target ring radius, then those **same cards hover and orbit in a circle for 5 seconds**, acting as a bullet-hell obstacle ring!
  - **A04 — Assassin Dash Dagger Neck-Swipe:** Coiled assassin lunge -> danger flash -> high-speed horizontal **throat-height dagger/card neck-swipe dash** across a narrow corridor (replaced earlier downward swipe).
  - **A05 — Bungee Gum 4-Turn Bending Card:** Isoka stands completely still with a finger snap and launches a card trailing elastic pink Bungee Gum that travels **5 full-length straight legs via 4 sharp 90° turns**, effectively tripling total reach while keeping each segment crisp.
  - **A06 — Bungee Gum Wall (`15s` Elastic Snare):** Smart field-card logic:
    - If **5 field cards** are already out, A06 **cannot throw a 6th card**—it connects elastic pink Bungee Gum directly between the existing field cards.
    - If **fewer than 4 field cards** are out, it throws a card onto the field and links the Bungee Gum tether between them.
    - **Wall Effect:** Lasts **15 seconds** (or resets cleanly when a 6th card recalls all 5). If `@ PLAYER` touches/walks into the Bungee Gum wall, they are **snared/stuck for `1.0s`** and take damage (Cards deal hit damage; Gum links trigger the `1.0s` rubber root).
  - **A07 — Hair-Down Red-Eye Black-Flame Ace (OHK):** Hair drops down, eyes glow crimson, one finger rises -> `5–6s` slow bloodlust buildup -> fires a fast Red Ace wreathed in black flames down a narrow fair *WoW*-style OHK telegraph corridor with a smaller inner lethal hitbox.

---

### Group B — The 4 `COLD_REVIEW_READY` Batch-1 Bosses (Built in Sandbox & Audited for Cold Review)

#### 5. Captain Brinebeard (`brinebeard`) — Admiral Pirate Brawler (`heavy_brawler_biped_with_chained_anchor`)
- **Inspiration & Visual Authority:** Modeled directly after **Edward Newgate / Whitebeard (*One Piece*)** and **Diablo 2 Whirlwind Barbarian** (`brinebeard_528d23d6.json`): bare muscular six-pack torso, upward crescent white mustache, dark pirate bandana, open white-and-gold Admiral cape-coat, and massive sea anchor slung across his back.
- **All 7 Attacks (Including Recent Full Overhaul):**
  - **A01 — 1.5x Iron-Fist Power Charge Rush:** Brawler fist enlarged by **50% (`1.5x`)** with a **pulsing crimson-gold shock aura** (`#dc2626`/`#f59e0b`/`#fef08a`) during chargeup (`F01–F05`), rushing forward with forward shockwaves (`F06–F11`).
  - **A02 — Chained Anchor Hook & Reel-In:** Pulls sea anchor off his back (zero double-draw), hurls it down a chained iron lane (`O=O=O`), and **hooks `@ PLAYER` if caught on throw/return—visibly dragging them back to Brinebeard's front (`F10–F12`) and releasing them immediately on arrival (`F13`)**.
  - **A03 — 3 Arena Whirlpools (`2x` AoE + Geyser Air Launch):** Dual-arm tide slam summons 3 spiraling whirlpools **`2x` wider (`rx=100, ry=48`)** that erupt into **tall layered water-spout geyser plumes**; hitting a geyser damages `@ PLAYER` and **launches them vertically into the air, holding them immobile in midair for `1.5s`** with water column & ground shadow underneath.
  - **A04 — 3-Turn Whirlwind Anchor (`Diablo 2` Whirlwind inspiration):** Stationary planted 360° spin swinging chained anchor through 3 expanding concentric turns—**+25% wider turn radii** (`(68 + turnIdx * 54) * 1.25`) sustained across **>= 5.5 seconds**.
  - **A05 — Pirate Ship Crosshair Barrage:** Raises spyglass as an auto-tracking crosshair follows `@ PLAYER`, locks stationary for `3s` so player can run out, then summons his Pirate War Galleon to rain cannonballs into the locked zone.
  - **A06 — Crashing Tsunami Tidal Wave (Replaced earlier Water Harpoons):** Two-arm tidal surge summons a **single massive curling tsunami wall** (`drawBrinebeardTsunamiWave`) sweeping forward down a wide ocean corridor.
  - **A07 — Abyssal Water Orb (OHK):** Replaces older blocky green tile with a **sculpted multi-layer abyssal ocean vortex sphere** (`drawBrinebeardAbyssalOrb`, `19×9` runtime ASCII + layered procedural currents, crimson OHK rings, and elevated vertical height-drip + ground shadow) drifting slowly along a fair OHK corridor.

#### 6. Ronin (`ronin`) — Severed-Horizon Iaijutsu Swordsman (`biped_iaijutsu_swordsman`)
- **Inspiration & All 7 Attacks (`Spreadsheet 6` + Sandbox):**
  - **A01 — Iaijutsu Horizon Cut:** Low scabbard crouch -> blinding draw-dash horizontal cut.
  - **A02 — Horizontal Windslash:** Sword swing launches crescent wind blade projectile straight at player.
  - **A03 — Staggered Triple Windslash:** Fires 3 slash projectiles **0.5s apart**, re-aimed between each shot so the blades **never overlap** and leave readable dodge gaps.
  - **A04 — 3 Shurikens Ice-Cream Cone:** Sleeve flick fires 3 steel shurikens in a linear fan cone with point toward Ronin.
  - **A05 — Omnislash (*Final Fantasy VII* Omnislash inspiration):** Chains **3 Iaijutsu horizon dash cuts in a row with `1.0s` poise rest between each cut** for counterplay windows.
  - **A06 — 3 Floor Caltrop Spike Circles:** Tosses 3 small *WoW*-style ground telegraph circles (`3–4s` telegraph) erupting into caltrop spikes lasting `4s` (slow + slight DoT on walk-through).
  - **A07 — Samurai Yumi Longbow (OHK):** Pulls out tall Yumi longbow for a long `5–6s` aim telegraph before loosing one blazing fast mid-range piercing arrow.

#### 7. Conductor (`conductor`) — Grand Finale Maestro (`biped_maestro_multi_instrument`)
- **Inspiration & All 7 Attacks (Music Notation / Rhythm Bullet-Hell):**
  - **A01 — 4/4 Sine Melody:** Chants a `4/4` bar, releasing **4 quarter notes (1.0s apart)** floating out in a winding precalculated **sine wave**.
  - **A02 — 8 Rapid Zigzag Half-Notes:** `4s` channel in `4/4` releases **8 faster half-notes** traveling along **angular zigzag parabolas**.
  - **A03 — Chained Double Note (`♫`):** Twin beamed notes flying linearly as a linked unit.
  - **A04 — Sonic Crescendo Howl:** Radial vocal chant blasting surrounding players outward with knockback + light damage.
  - **A05 — Chinese Lay-Down Guqin Zither (`16 Beats`):** Draws a traditional **Guqin** (Chinese lay-down zither) and rapid-fires **4 bars of `4/4` (= 16 beats)** in randomized order mixing half (`0.5s`) and full (`1.0s`) notes.
  - **A06 — War Timpani Drums:** Beats twin timpani drums, destabilizing ground circles for **5s** (slow + DoT while standing inside).
  - **A07 — Flipping Baton Chuck (OHK):** Long overarm toss of a small **end-over-end spinning conductor baton** traveling slowly at long range so players can dodge cleanly.

#### 8. Queen Vespa (`vespa`) — Royal Hive Empress (`airborne_insectoid_queen`)
- **Inspiration & Theme:** Regal amber/gold/crimson chitinous wasp queen (**strictly NO green/blue poison**).
- **All 7 Attacks:**
  - **A01 — Slinky Helix Hornets:** Summons 3 hornet bees advancing in a slow **unrolled slinky helix** formation at long range.
  - **A02 — Royal Stinger Straight Lunge:** Coils abdomen and lunges straight forward with her barbed stinger.
  - **A03 — Detached Barbed Stinger Bolt:** Fires her barbed stinger along a fast non-homing linear line.
  - **A04 — 3 Hovering Side-Turret Bees:** Summons 3 bees that stage/hover to the flanks, lock sightlines, and shoot linearly simultaneously.
  - **A05 — Worker Bee Synchronized Volley:** Phalanx of summoned worker bees fire stingers in unison alongside Queen Vespa.
  - **A06 — Triple Stinger Dash Lunge:** Performs **3 consecutive straight-line stinger lunges**.
  - **A07 — Crimson Royal Stinger Charge (OHK):** Extends and charges a glowing **red royal stinger** down a fair linear telegraph lane.

---

### Group C — All Remaining 18 Roster Bosses (Spreadsheet 6 Specs, Inspirations & Production Status)

1. **King Wobble (`wobble`) — Regal Penguin Monarch:**
   - **Visual:** Red skin, royal blue jacket, golden crown, barrel wooden & gold great-mallet (`HAMHAMMER` / `SQUEAKHAMMER`; **NO star emblem** on mallet).
   - **Attacks & Inspirations:** A01 Hammer Run-Swipe; A02 **Diablo 2 Whirlwind Barbarian** Hammer Spin; A03 Hammer Throw + Wobble chases his own thrown hammer (both hurt); A04 Floor Slam AoE knockback; A05 Throws a **purple-black tomato** that lingers as a **fake joke pickup** (picking it up damages player); A06 **3 Hammer Slams** (`1.5s` apart, `2` circles each = `6` fast `1.5s` slow/damage circles); A07 **OHK Baseball Tomato Finale** (tosses purple tomato into the air and bats it with his mallet—spawning tomato on hammer contact!).
2. **Honey Bear (`honeybear`) — Ursine Honey Brawler:**
   - **Attacks & Inspirations:** A01 **Monster Hunter Ursa** slow lumbering fury swipes; A02 Rolls a honey jar along a linear telegraph (knockback); A03 Wooden spoon swipe (slow); A04 Spoon honey glob + linear charging small Vespa bee; A05 Overhead Honey Pot toss creating a sticky slow AoE that spawns charging bees if touched/hit; A06 **Tummy Drum** shockwave sound-wave ring; A07 **OHK *Winnie the Pooh* Letter** ("takes a letter out of his pocket signed to Christopher Robin and throws it at you").
3. **Librarian (`librarian`) — Arcane Scholar:**
   - **Attacks:** A01 Opens book -> fan of pages; A02 Throws book -> opens at end range releasing **8 white pages in 360°** linearly; A03 Throws book -> **8 blue pages spiral in 360°** (slow + dmg); A04 Ground AoE bombarded by **6 sequential books** (`0.5s` each); A05 **"Shhh! Quiet!" Silence Zone** (large AoE where **only Drop Skills work**—signature spells & auto-attack weapons silenced); A06 Giant Grimoire lunge swipe; A07 **OHK "You're Late!" Library Card** throw.
4. **Gargantua (`gargantua`) — Colossal Stone Behemoth:**
   - **Attacks & Inspirations:** A01 Wall-bouncing rolling boulder; A02 Scattershot boulder shattering into 4 rock-shard AoEs; A03 ***Captain Falcon* Falcon Punch** windup; A04 ***Captain Falcon* Falcon Kick** windup; A05 Diving **360° × 2 Grab-and-Throw**; A06 **6s Enlarge** (grows giant, moves slower, swings titan fists); A07 **OHK Pitcher Skipped Pebble** (winds up like a baseball pitcher and skips a small rock across the floor).
5. **Dreadnought (`dreadnot`) — Armored Plasma Artillery Colossus:**
   - **Attacks & Inspirations:** A01 ***Metroid* Samus** small blue plasma orb; A02 `4s` charged big plasma circle; A03 Thin red laser beam; A04 `5s` **Charge Beam Cannon** thicker red beam; A05 3 big ground rocket circles; A06 Cluster homing missile (`4` sub-missiles); A07 **OHK Tiny Proximity Mine** sitting on the floor for `10s`.
6. **Starweaver (`starweaver`) — Celestial Astromancer:**
   - **Attacks:** A01 Shooting star leaving an impassable damage trail; A02 5 firework stars exploding into 4 sub-stars each; A03 Moving sunbeam sweeping along a floor telegraph; A04 Field stars connecting into live tripwire damage beams; A05 **3 Orbiting Solar-Ray Stars** rotating for `5s`; A06 Gravity vortex pull AoE; A07 **OHK Slow Supernova Ring**.
7. **Bananqueen (`bananqueen`) — Regal Simian Matriarch:**
   - **Attacks:** A01 Thrown banana leaving a **30s slip-hazard peel**; A02 Banana-bunch grenade exploding into shrapnel bananas; A03 Banana melee lunge swipe; A04 **Eats Banana Buff** (`6s` speed boost + size growth + drops peels behind her); A05 Jumping banana meteor shower; A06 Targets 4–5 small AoEs with multi-banana volleys; A07 **OHK Flipping Golden Crown Toss**.
8. **Time Oracle (`timeoracle`) — Chronomancer:**
   - **Attacks & Inspirations:** A01 **Old *Windows Pipes* Screensaver** blocking gear-pipes with knockback; A02 Giant barrier gears that bounce players; A03 Time-slow floor circle; A04 `15s` orbiting shield gears (non-channeling); A05 Gear melee rush; A06 Summons an invulnerable stationary **Mini Fire-Breath Dragon** (`5s`); A07 **OHK Giant Floor Clock** (long & short black clock hands sweep a full `360°`—touching either hand is instant death).
9. **Sugar Plum Fairy / Witch (`sugarplum`) — *The Nutcracker* Confection Caster:**
   - **Attacks:** A01 Hard nut toss; A02 Sweet bag bursting into 8–10 spiraling candies; A03 Giant growing candy-cane spear thrust; A04 Magic wand swipe; A05 Summons **3 Nutcrackers** throwing nuts; A06 `6s` slow ring of sweet sugar dust; A07 **OHK Rolling Growing Gobstopper**.
10. **Thorn Elemental Djinn (`thorndjinn`) — Briar Guardian:**
    - **Attacks & Inspirations:** A01 ***Inspector Gadget* telescoping oaken branch punch**; A02 Vine-arm hook-and-pull; A03 6 small root-spike circles; A04 **Thorn Bramble Maze** enclosure with at least **3 escape exits**; A05 **360° Weed-Whacker** spinning vine arm; A06 `4s` seed-to-root snare zone; A07 **OHK Charged Briar Spike**.
11. **Leviathan (`leviathan`) — Abyssal Sea Monster:**
    - **Attacks & Inspirations:** A01 Water orb + knockback stream; A02 3 tentacle water circles whipping like Indie's whip; A03 Anchor ring-wave knockback; A04 **Berserk Enlarge Passive** (as HP drops, grows larger, slower, hits harder); A05 **`10s` *Jaws* Shark-Fin Submerge** (only dorsal fin shows while charging straight lines); A06 Chasing `3s` stop -> rising shark bite; A07 **OHK *Jaws* Abyssal Pool Breach** (`4s` tracking stops -> leaps out).
12. **Indie Jones (`indie`) — Whip Explorer:**
    - **Attacks & Inspirations (*Indiana Jones*):** A01 **Saturn-Ring Outer Whip Hitbox** (only the outer ring tips hit); A02 Red Whip hook-and-pull; A03 Purple Whip multi-hit floor flurry (`4s`); A04 **Digs `30s` Pitfall Trap** (slow + dmg); A05 **Jar of Snakes** shattering into biting snake spawns; A06 *(Blank in Spreadsheet 6 — needs creator fill)*; A07 **OHK Charged Revolver Shot** (`Indiana Jones` Cairo swordsman gag!).
13. **Sora Gateguard (`sora`) — Keyblade Sentinel:**
    - **Attacks & Inspirations (*Kingdom Hearts* Sora):** A01 Keyblade lunge slide; A02 Boomerang Keyblade throw; A03 3 Keyblade energy bolts; A04 4-hit stationary Keyblade flurry; A05 Red Keyblade Meteor strike; A06 Ground lightning spark circle; A07 **OHK Black Heart Chest Reveal** (opens chest -> pulsing Heartless dark heart hurtles linearly).
14. **Pip & Pop (`pip`, `pop`) — Wave-31 Chained Duo Twins:**
    - **Attacks:** Linked duo mechanics—A01 Orbiting orbs (expand & fire linearly when **Chained**); A02 Solo charge / **Chained Ball-and-Chain Swing**; A03 Distant `75–200px` exploding orbs; A04 **2 Stationary 1-HP Mirror Images (`10s`)** soaking player shots; A05 **15s Chain Link Mode** (faster shared CD & upgraded moves); A06 **Summon Ghost Mirror Boss (`6s`, 1-HP)** from earlier in the run (cannot summon the same boss simultaneously); A07 **OHK 5s Bright Nova Pulse**.
15. **Unassigned / Blank Spreadsheet 6 Bosses (`4` Slots Requiring Creator Attack Specs before Batch Rollout):**
    - **Hollow Warden (`hollowwarden`):** Calibration Class 4 target (vessel knight with Soul Nail & void cloak—needs black-pit interior recovery + 7 attacks authored).
    - **Pork King (`porkking`):** Armored Boar Monarch with Royal Butcher Cleaver & Mudflinger / Iron Truffle Pots (has `DENSE_PORKKING` & `DENSE_PORKKING_MUDBLOB` sprite assets, needs formal Spreadsheet 6 7-attack table).
    - **Crystal Warden (`crystalwarden`):** Original Ice Queen slot—blocked pending updated visual identity now that **Frost** owns the Ice Queen visual lineage.
    - **Storm (`storm`):** Present as blank heading in Spreadsheet 6 only.

---

## 5. Player (`Sev`), Items, Drop Skills & Kizuna 2 Roadmap (`KIZUNA_STATUS_AND_AUDIT_UPDATE_2026-12-05.md`)

- **Player Rig (`player_sev`):** `64px` height in `KIZUNA_Complete_Edition.html`, `72×48` target pure-ASCII contract, strict **2-hand weapon limit** (`Left-Hand` + `Right-Hand`) + orbiting Jewelry Halo (`Aegis Pendant`).
- **8 Canonical Drop Skills + 36 Dual-Skill Combos (*Kirby 64* Inspiration):** `FIRE`, `ICE`, `HOMING`, `PIERCE`, `TRI`, `SPLIT`, `RAPID`, `BOMB` mixable across Slot A + Slot B (`DENSE_COMBO_<A>_<B>`).
- **233 Named Items (`kizuna-sprites/dense-frames/DENSE_NAMED_*` + `public/assets/aistudio/item-*.md`):** `14` currently wired in `ITEM_EQUIPMENT_CATALOG`; `219+` waiting for Item/Trait Workbook reconciliation in Kizuna 2.
- **5 Immediate Engineering & Design Gates for Kizuna 2:**
  1. Supply blank specs for `Crystal Warden`, `Hollow Warden`, `Pork King`, `Storm`, and `Indie Jones Sig 2`, plus the `233`-item Trait Workbook.
  2. Decide live runtime sprite path (`drawDense` ASCII grids compiled on load vs atlas PNGs) and finish Batch 2–4 bosses (`Ronin`, `Conductor`, `Queen Vespa` approval -> `Wobble`, `Honey Bear`, `Hollow Warden`, etc.).
  3. Fix **Manual Drop Skills** (remove auto-fire `synergyPeriod`; fire primary Drop Skill via manual cursor aim + click/key while keeping Item Trait Skills automatic).
  4. Replace per-frame particle/projectile allocation churn (`shift()`/`splice()`) with pooled object buffers, wire `spatialGrid` for 100+ enemy mob waves (`DENSE_MOB*`), cache static chamber floors, and implement `localStorage` persistence + real `NG+` & `Stash` progression.
  5. Integrate approved Sandbox bosses from `KIZUNA_CREATOR_SANDBOX.html` / `models/export/` into the 7-chamber vertical slice and full game!

---

## 6. Archive Directory Atlas & Pushing to GitHub (`Kizuna 2`)

- `KIZUNA_Complete_Edition.html` — Untouched playable HTML5 build (SHA-256 `88a9c5ef...`).
- `KIZUNA_CREATOR_SANDBOX.html` — Unified 2.5D Creator Sandbox & Cold-Review Arena.
- `models/source/`, `models/interchange/`, `models/export/` — Three.js 3D source scripts, `.glb` models, and runtime ASCII/calibrations/8-dir/projectile JSONs.
- `pipeline/` — Attack contracts (`*_7_attacks_contracts.json`), authorities (`authority/`), schemas (`schemas/`), regressions (`regressions/`), and production ledgers (`roster_body_production_queue.json`).
- `skills/` — `kizuna-ascii-art-pipeline` (v4.0) & `kizuna-boss-sprite-pipeline` (V2).
- `public/assets/aistudio/` — All uploaded concept art (`Roster_reference_sheet_c13de4ce.png`, boss JSONs/webps), `Spreadsheet 6`, `item-*.md` guides, `01–04` handoffs, and reference bundles.
- `kizuna-sprites/` — `1,728+` flat `t: 0` DENSE JSONs & PNG renders.
- `assets/`, `renders/`, `reviews/`, `reports/`, `docs/`, `scripts/`, `sandbox/`, `src/` — All supporting builders, tests, debuggers, proof sheets, and React/Express server code.

### Importing Into Kizuna 2 / Pushing via Terminal
```bash
unzip kizuna-2-complete-handoff.zip -d kizuna-2-handoff
cd kizuna-2-handoff
# Inspect KIZUNA_2_COMPLETE_HANDOFF_BIBLE.md first, then initialize/push to your Kizuna 2 GitHub repo:
git init
git add .
git commit -m "Complete Kizuna 1 -> Kizuna 2 handoff archive"
git branch -M main
git remote add origin <your-kizuna-2-github-repo-url>
git push -u origin main
```
