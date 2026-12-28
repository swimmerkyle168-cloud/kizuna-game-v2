# KIZUNA: Complete Edition — Master Architecture & Game Overview
**A Comprehensive Guide to Game Design, Custom Engines, Art Pipeline, and Technical Architecture**  
*Prepared for Studio Sync & Muse Knowledge Base*  
*Build Date: December 2026 | Engine Version: 1.1.0-kizuna-painterly-terrain | 60 FPS Deterministic Lockstep*

---

## 1. Executive Summary & Core Game Identity

**KIZUNA** is a high-speed, micro-glyph **2.5D bullet-hell action RPG** blending the precision boss-rush intensity of classic Japanese arcade shooters with the deep loot, affix customization, and character progression of *Diablo II* and the modular dual-ability alchemy of *Kirby 64: The Crystal Shards*.

### The Core Experience
- **Genre:** 2.5D Isometric Bullet-Hell Action RPG / Boss-Rush Roguelite.
- **Controls:** Responsive WASD movement, mouse-directed combat, **Space = Dash** (with invulnerability frames and projectile graze bonuses), Left Click / Auto-Fire Primary Weapon, Right Click Drop Skill, Auto-Signature item spells, and Q Potion.
- **Pacing:** Strict 60 FPS deterministic lockstep simulation. Zero stutter, zero garbage collection pauses mid-combat via pre-allocated monomorphic object pools.
- **Progression:** 31-Wave Citadel Descent spanning 5 distinct biomes, 30 bespoke bosses (210 individually scripted attack contracts), 3 secret endgame portal realms, 233 collectible relics/weapons/shields/charms, 8 base drop skills yielding 36 dual-elemental fusions, cross-run Stash Vault extraction, New Game Plus (NG+), and optional 1–4 player host-authoritative LAN Co-op.

---

## 2. The Visual Philosophy: "ASCII as a Painting Medium"

Old ASCII games used characters as symbolic tokens: a letter represented an entity like a chess piece on a board. In KIZUNA, **letters and glyphs are pigment**.

```
Pigment Shading Ramp (Low to High Luminance / Optical Density):
[Space]  .  :  -  =  +  *  #  %  @
Lightest ---------------------> Heaviest Value / Shadow Core
```

### The 3D-to-ASCII Pipeline
1. **Three-Dimensional Geometry Authoring:** Every character, boss, weapon, environmental pillar, and drop relic is modeled or proceduralized as a true 3D volumetric form with accurate anatomical planes, curvature, surface normals, and depth buffers.
2. **Pigment Lighting & BRDF Calculations (`src/shared/ascii_rig_rasterizer_128.mjs`):**
   - **Key & Fill Lighting:** Evaluates directional illumination across polygonal normals.
   - **Fresnel Rim Lighting:** Highlights silhouette contours where surface normals glance away from the camera.
   - **Z-Buffer Crevice Ambient Occlusion (AO):** Occlusion shading in deep recesses, folds, and joints.
   - **Material-Specific BRDF:** Distinct specular terms for Obsidian, Slag Iron, Radiant Gold, Ice/Frost, Ethereal Glass, Weathered Bone, and Cloth.
3. **Glyph & Palette Mapping:** Each cell maps surface illumination and depth to optimal character pigment, colored with rich 24-bit RGB palettes.
4. **Zero Runtime GPU Filter Overhead:** All complex vistas (such as the Title Screen Citadel Approach) and drop relic portraits are prebaked into optimized RLE/span data. The engine contains **zero** runtime `ctx.filter` or `ctx.shadowBlur` calls, ensuring consistent 60 FPS performance even on low-end hardware.
5. **Arena Visual Contrast Law:** Arena floor luminance is hard-capped at `≤ 24%` luminance, guaranteeing that player silhouettes, white/amber boss telegraphs, and hazard projectiles stand out with razor-sharp figure-ground separation.

---

## 3. Narrative & World Structure

### The Story: A Brother's Search
You play as **Happi** (Citadel Vanguard), an adventurer searching for his missing sister, **Sahra**. Following faint psychic traces and feathers left behind, Happi falls through a massive collapsed ash sinkhole into the subterranean depths of the ancient Citadel.

- **Dacer the Archivist:** The sole chronicler remaining in the Citadel. Dacer speaks directly to the player at every wave milestone through dynamic narrative banners (`#hud-dacer-lore`), offering cryptic guidance, warning of upcoming guardians, and unraveling the Citadel's cosmic history.
- **Customizable Chronicles:** Players can customize their Adventurer Name and optionally customize their **Sister's Name** (defaulting to `"Sahra"`, 1–24 sanitized characters) during Character Creation. A mandatory **Chronicle Confirmation Modal** displays both chosen names before descending, permanently locking them for that save file and all subsequent NG+ cycles.
- **Narrative Interpolation Engine (`src/game/canonical_names.mjs`):** Narrative text, Dacer banners, milestone dialogue, and the sacred Secret Ending automatically resolve dynamic tokens while keeping protected underlying save keys (`sister_jamina`, `sev`, `sevf`, `jaminaFound`) 100% intact.

---

## 4. World Progression: 5 Biomes & 31 Waves

The game guides the player down through 31 concentric tiers of the Citadel, organized into 5 thematic architectural biomes featuring sculpted 3D-to-ASCII corner pillars and carved masonry borders:

| Biome | Main Waves | Visual Theme & Architecture | Architectural Stamp Details |
|---|---|---|---|
| **Obsidian Courtyard** | Levels 1–6 | Sunken ash courtyards, scorched flagstones, dark obsidian obelisks | Fluted basalt obelisk capitals & dark carved stone courses |
| **Amber Catacombs** | Levels 7–12 | Golden crypts, illuminated ossuaries, gilded funerary urns | Chiseled ossuary monoliths & gilded sandstone stonework |
| **Sunken Foundry** | Levels 13–18 | Molten slag canals, brass gearworks, steam conduits | Riveted slag-iron pylons & forged cinder masonry |
| **Briar Abyss** | Levels 19–24 | Bioluminescent fungal hollows, root-choked cathedrals | Root-bound ruin columns & moss-etched plinths |
| **Astral Twin Sanctum** | Levels 25–31 | Prismatic marble, floating starlit platforms, celestial mirrors | Faceted crystalline spire piers & star-veined marble |

### Secret Endgame Portals
- **The Pork King's Lair:** Unlocked by collecting Butcher's Seals; a high-stakes gilded boar boss fight packed with gold and rare treasure.
- **Sora Gateguard Portal:** Unlocked by locating all 5 Ancient Signs scattered across the run.
- **Storm Sovereign Altar:** Unlocked by activating 3 Summoning Stones; summons the colossal storm sovereign in an optional high-difficulty showdown.
- **The Grand Finale (Level 31):** A climactic dual-boss encounter against the celestial astral twins **Pip & Pop**, unlocking the Space Invaders tribute mode, New Game Plus (+1 to +7), and the Sacred Secret Ending if all 5 feathers were gathered.

---

## 5. The 30-Boss Roster & 210 Combat Contracts

Every single boss in KIZUNA features **7 distinct attack patterns (A01 through A07)**, totaling **210 fully validated combat contracts** governed by `src/game/boss_attack_catalog.mjs`.

### 3-Tier Escalation System
1. **Rotation 1 (Levels 1–15):** Bosses draw from attacks `A01–A06` with introductory speed, telegraph windups, and manageable projectile densities.
2. **Rotation 2 (Levels 16–30):** Bosses re-enter with expanded hitpoints, tighter attack cooldowns, aggressive combo strings, and enrage states at `< 40% HP`.
3. **New Game Plus (NG+):** Unlocks the devastating **A07 Signature Attack** for each boss (bullet-hell screens, screen-wide laser sweeps, orbital summons, and gravity wells).

### Precision Hitbox & Telegraph Law
- Every boss hazard displays an unambiguous **Amber Windup Telegraph** prior to inflicting damage.
- Once damage is active, the telegraph snaps to **Crimson**.
- Collision uses precise geometric math (swept segments, oriented bounding boxes, circle sweeps) with an **Intersection-over-Union (IoU) precision ≥ 0.92**, ensuring zero cheap hits or telegraph mismatches.

---

## 6. The Kirby 64 Drop Skill & Fusion Engine

Inspired by *Kirby 64: The Crystal Shards*, non-boss elite enemies in KIZUNA carry one of **8 Base Elemental Drop Skills**.

### 8 Base Elements & Carriers
- `FIRE` (Ember Hound) — Sweeping flame arcs and ignite damage over time.
- `ICE` (Frost Sprite) — Chilling spikes and enemy freeze mechanics.
- `VOLT` (Spark Wasp) — High-velocity chain lightning.
- `WIND` (Gale Crow) — Piercing vortex gusts with knockback.
- `EARTH` (Crag Beetle) — Heavy seismic shockwaves and ground fissures.
- `POISON` (Blight Leech) — Lingering toxic caustic pools.
- `HOLY` (Dawn Seraph) — Cleansing radiant beams and player barrier shielding.
- `SHADOW` (Void Stalker) — Phasing shadow daggers and gravity implosions.

### 36 Dual-Element Fusions (`src/game/player_projectiles_and_skills.mjs`)
When Happi holds a skill in **HUD Slot A** and picks up another, they combine in **HUD Slot B** into a unique hybrid fusion with a **475px extended reach**:
- *Fire + Ice = Thermal Shockwave* (shatters frozen targets for bonus critical damage).
- *Volt + Earth = Magnetic Railgun* (super-accelerated metallic spikes piercing columns of foes).
- *Holy + Shadow = Twilight Singularity* (collapsing rift that draws enemies inward before radiant explosion).
- *Fire + Wind = Firestorm Vortex* (expanding vortex scattering ignited embers).

### 6 Lifecycle States of Drop Relics (`src/game/drop_artifact_engine.mjs`)
Drop relics are rendered as sculpted 3D-to-ASCII artifacts that transition smoothly through 6 visual lifecycle states:
1. `SPAWN` — Eruption from slain carrier with velocity scatter.
2. `FORMATION` — Glyphs coalesce into crystalline artifact geometry.
3. `SETTLING` — Soft bounce and ground dampening.
4. `IDLE` — Hovering, rotating gem with ambient elemental particle orbiters.
5. `PICKUP` — Magnetic convergence into Happi's floating orbiters.
6. `DISSOLUTION` — Fading dissipation if left uncollected before despawn.

---

## 7. 233-Item Diablo II Loot & Affix Economy

KIZUNA features a complete, immutable **233-item catalog** (`src/shared/kizuna_items_db_233.mjs` and `src/shared/item_spell_contracts.mjs`):
- **171 Unique Items:** Each possessing a unique named special spell.
- **39 Set Items:** Forming 6 legendary sets (Sunfire, Deepsea, Stormcaller, Voidwalker, Earthshaker, Bloodthorn) that unlock **Awakened Avatar Form Sprites** when completed.
- **23 Mythic Artifacts:** Ultra-rare endgame relics with game-altering passives.

### Item Affixes & Slot Mechanics
- **3 Equip Slots:** `Neck`, `Left Arm`, `Right Arm`.
- **Diablo II-Style Affixes:** Up to 2 Prefixes and 2 Suffixes rolled within calibrated `[Min–Max]` ranges (Attack Speed, Critical Hit Chance, Critical Multiplier, Elemental Damage %, Damage Reduction, Move Speed, Extra Gold).
- **Item Stars (★):** High-tier items can roll 1 or 2 stars, multiplying base stats up to `1.5x` without exceeding balance hard-caps.
- **Deterministic Spell Dispatcher:** Signature item spells fire in strict deterministic slot order (`neck -> leftArm -> rightArm`).
- **Anti-Infinite-Loop Circuit Breaker:**
  - `MAX_SPELL_CHAIN_DEPTH = 2` (prevents self-triggering feedback loops).
  - `MAX_ITEM_SPELLS_PER_TICK = 4`.
  - `MIN_ITEM_SPELL_COOLDOWN_FRAMES = 90` (1.5 seconds at 60 FPS).
- **Full Excel/CSV Catalog Export:** All 233 items with full mechanical properties are exported to `pipeline/KIZUNA_233_ITEMS_EXCEL_EXPORT.csv` and `.json`.

---

## 8. Technical Architecture & Custom Engine Stack

KIZUNA is built with a custom-engineered, modular ESM architecture running in standard modern browsers and served via Node.js/Express.

```
┌────────────────────────────────────────────────────────────────────────┐
│                               KIZUNA.html                              │
│  ┌─────────────────────────┐ ┌──────────────────────┐ ┌──────────────┐ │
│  │   Input & Audio Engine  │ │ 60 FPS Game Loop     │ │  DOM & HUD   │ │
│  └───────────┬─────────────┘ └──────────┬───────────┘ └──────┬───────┘ │
└──────────────┼──────────────────────────┼────────────────────┼─────────┘
               ▼                          ▼                    ▼
┌──────────────────────────────┐ ┌───────────────────────────────────────┐
│     Simulation Engine        │ │          Rendering Pipeline           │
│ - combat_engine.mjs          │ │ - arena_renderer.mjs                  │
│ - boss_director.mjs          │ │ - drop_artifact_engine.mjs            │
│ - player_projectiles_and_    │ │ - title_citadel_scene.mjs             │
│   skills.mjs                 │ │ - KpackStreamer (LRU Bitmap Cache)    │
│ - item_spell_contracts.mjs   │ │ - ascii_rig_rasterizer_128.mjs        │
└──────────────┬───────────────┘ └─────────────────┬─────────────────────┘
               ▼                                   ▼
┌──────────────────────────────┐ ┌───────────────────────────────────────┐
│   Save & Cloud Sync Stack    │ │        Networking & Multiplayer       │
│ - save_codex.mjs (5 slots)   │ │ - lan_multiplayer_server.mjs (WS)     │
│ - cloud_save.mjs (Google/FB) │ │ - lan_multiplayer_client.mjs          │
│ - firestore.rules (Deployed) │ │ - coop_session_manager.mjs            │
└──────────────────────────────┘ └───────────────────────────────────────┘
```

### Key Modules & Roles
1. **Clock & Simulation Loop (`src/engine/index.mjs`, `src/game/combat_core.mjs`):**
   - High-precision fixed-step accumulation loop (`dt = 16.666ms`).
   - Decoupled render interpolation: simulation state advances deterministically while rendering interpolates for silky-smooth motion.
2. **Kpack Streamer (`src/game/kpack_streamer.mjs`):**
   - Asynchronously streams `.kpack.json` asset bundles containing compressed run-length encoded (RLE) micro-glyph frames.
   - Maintains an in-memory 96MB LRU bitmap canvas cache, recycling off-screen surfaces to eliminate browser garbage collection pressure.
3. **Audio Engine (`src/game/audio_engine.mjs`):**
   - Web Audio API synthesizer generating responsive chiptune-orchestral fusion themes.
   - Dynamic combat intensity scaling: tracks live boss counts, enrage phases, and low player health to dynamically cross-fade drum layers and harmonic tension.
4. **Local-First Save & Multi-Slot System (`src/game/save_codex.mjs`):**
   - 5 independent local save slots with version migration, corrupt payload recovery, and instant `.json` text/file export & import.
   - Extraction Stash Vault: allows players to bank up to 48 discovered items outside of active runs.
5. **Cloud Backup & Security (`src/game/cloud_save.mjs`, `firestore.rules`):**
   - Optional Google Sign-In cloud save integration via Firebase Firestore.
   - Hardened `firestore.rules` enforcing strict user-ownership validation, character profile size constraints, schema validation, and rate limits.
6. **Host-Authoritative LAN Co-op (`src/game/lan_multiplayer_server.mjs`):**
   - Lightweight WebSocket protocol supporting 1–4 players over local network.
   - Host drives the boss AI and wave scheduling; allies send timestamped input vectors and render synchronized positions, drop skill casts, revives, and shared boss scaling.
   - Completely opt-in: single-player descent remains 100% offline and isolated.

---

## 9. Creator Studio & Tooling Suite

KIZUNA includes an authorized development and asset creation studio accessible in preview mode:

1. **Unified Creator Sandbox & Layered Forge (`KIZUNA_CREATOR_SANDBOX.html`):**
   - Unified 10-mode, 5-zone studio workspace (`pipeline/KIZUNA_SANDBOX_FORGE_INTEGRATION.md`).
   - Allows creators to select a boss (e.g., Ronin, Brinebeard, Frost), edit equipment, sculpt contours, paint ASCII pigment, preview frame-by-frame animations, test hitboxes, and verify changes live in the combat arena without touching source code or rebuilding packs.
2. **Character & Item Forge (`KIZUNA_CHARACTER_FORGE.html`):**
   - Authoring tool for 8-direction hero rigs, enemy mobs, equipment sockets, and 3D item rotations.
3. **Cold Review & Combat Calibration (`KIZUNA_COLD_REVIEW.html`):**
   - Comparative playback across Rotation 1, Rotation 2, and NG+ tiers.
   - Live AI roll validation: simulates 100 consecutive AI attack picks to prove deck probability and gating.
   - Hit-detection calibration: inspects swept melee sweeps, telegraph curves, and hurtbox margins.

---

## 10. Current Build Status & Verification Evidence

- **Automated Test Suite:** **20 / 20 PASS** (`tests/engine_overhaul_e2e.test.mjs`, `tests/round2_cold_test_corrections.test.mjs`, `tests/kizuna_engine.test.mjs`).
- **Boss Parity Audit:** **210 / 210 attacks verified (0 critical defects, 0 timing errors)** with average roster IoU precision of `0.922`.
- **Protected SHA-256 Locks:** 100% verified intact across `KIZUNA_CREATOR_SANDBOX.html`, `KIZUNA_Complete_Edition.html`, `src/shared/kizuna_items_db_233.mjs`, and all 6 benchmark boss packs (`ronin`, `brinebeard`, `frost`, `lina_reverse`, `vespa`, `moonhowl`).
- **Playwright Visual Verification:** Tested and visually confirmed at `1280×720` and `1920×1080` desktop resolutions:
  - `gate4_biome_architecture_1280.png`: Prebaked 3D-to-ASCII corner pillars and perimeter masonry.
  - `gate4_char_create_sistername_confirm.png`: Character creation with custom Adventurer and Sister Name confirmation modal.
  - `gate4_sistername_dialogue_1280.png`: Dynamic dialogue variable resolution in Dacer's live banner.
  - `gate4_title_1920.png`: Monumental prebaked Title Screen Citadel Approach.
- **Security & Cloud Rules:** Firestore security rules validated with ESLint (`0 errors / 0 warnings`) and deployed to the active database.
