# KIZUNA Player/Boss Scale, 2.5D Projection & Socket Audit

**Audit Mode:** Strictly READ-ONLY Empirical Pack & Source Inspection (`2026-12-18`)
**Core Principle:** Preserve KIZUNA's intentional large-boss art direction (**never shrink bosses arbitrarily; never enlarge players arbitrarily**). Visual Size, Collision Size, Weapon Reach, and Telegraph Size must remain physically consistent yet independently governed.

---

## 1. Empirical Pack Measurements (Decoded via `decodeRleFrameToSpans`)

**Arena Engine Constants (`src/game/contracts.mjs:22-27`):** `ARENA_W = 1280px`, `ARENA_H = 760px`, `CELL_W = 2.6px`, `CELL_H = 4.05px` (`fullH = rows * 4.05`).

### A. Playable Heroes (`models/pack/core_heroes.kpack.json`, `128x74` grid)
Live multipliers (`src/game/hero_avatar_rig.mjs:18-19`): `HERO_DEFAULT_SCALE = 0.52`, `HERO_WEREWOLF_SCALE = 0.58`.
*(Defect: `pipeline/KIZUNA_AVATAR_AUDIT_AND_CALIBRATION.json:11-12` still lists stale `0.42` and `0.48` baselines.)*

| Hero Form (`core_heroes`) | Scale | Idle Rows (`S`) | Rendered Height (px) | Active Rows | Pose Delta | Hurtbox / Elevation Contract |
|---|---:|---:|---:|---:|---:|---|
| `hero_sev_base` | `0.52` | `64` (`37` cols) | `134.8px` | `62` | `-3.1%` | Radius `15px` (`combat_engine.mjs:232`) × `0.85` = `12.75px` core / `22.2px` graze; `playerHeightZ = 92px` (`attack_spatial_contract.mjs:823`) vs `134.8px` visual! |
| `hero_sevf_base` | `0.52` | `62` (`51` cols) | `130.6px` | `60` | `-3.2%` | Same `12.75px` bullet-hell core (`92px` standing `heightZ`) |
| `hero_sev_werewolf` | `0.58` | `58` (`52` cols) | `136.2px` | `55` | `-5.2%` | Hunched digitigrade plan |
| `hero_sevf_werewolf` | `0.58` | `58` (`47` cols) | `136.2px` | `55` | `-5.2%` | Hunched digitigrade plan |
| `hero_sev_sunfire` / `sevf_sunfire` | `0.52` | `67` / `66` | `141.1px` / `139.0px` | — | Within `-9%..+4.9%` | Approved Fire Valkyrie wings intact |
| `hero_sev_ice` / `sevf_ice` | `0.52` | `64` / `61` | `134.8px` / `128.5px` | — | Within `-9%..+4.9%` | Approved Ice Valkyrie wings intact |
| Wave 2 (`swarm`, `tempest`, `void` x2) | `0.52` | `61–70` | `128.5–147.4px` | `-9%..+4.9%` | Deferred (`DEFERRED_WAVE2_PENDING_REVIEW`) | Reuses human silhouette templates pending Wave 2 calibration (`CMP-10`) |

### B. Mobs & Elites (`models/pack/core_mobs.kpack.json`, `128x74` grid)
Rendered in `arena_renderer.mjs:1144` at `0.36 * scale` (`scale = 0.86` standard mobs -> `0.310`, `1.05` elites -> `0.378`):
- Visible ASCII height: **`43–66` rows** (`~54–101px` rendered), leaving elites visually smaller than `Sev` (`134.8px`) despite larger `hurtboxRadius` (`28px` elite vs `21px` mob vs `15px` swat).

### C. Forged Insects (`models/pack/core_insects.kpack.json`, `128x74` grid)
Rendered at `0.62 * meta.scale` (`meta.scale = 1.1..1.2`):
- Neutral idle height: **`32–43` rows** (`92–130px` rendered); drops **`-12.1%` to `-20.9%`** in active attack poses (`27–34` rows) due to wide wing-spread frames compressing bounding rows.

### D. Canonical Bosses (25 Active `.kpack.json` Files, `0.62 * meta.scale * computeBossFrameScaleFactor`)
- **Grid Dimensions:** Neutral frames use `128x74` across 24 packs and **`108x60`** for `boss_frost`. Attack frames (`A01`) use `232x144` across 22 packs, **`108x60`** (`boss_frost`), **`236x152`** (`boss_lina_reverse`), and **`224x110`** (`boss_moonhowl`).
- **Rendered Neutral Heights (`rows * 4.05 * 0.62 * meta.scale`):**
  - `boss_frost`: `47` rows @ `1.0` = **`~118px`** (`108x60` grid—note Frost relies on levitation height & giant frost projectile scale).
  - `boss_moonhowl`: `54` rows @ `1.0` = **`~136px`** (quadruped horizontal silhouette).
  - `boss_honeybear`, `boss_pip`, `boss_pop`: `55–56` rows = **`~138–145px`**.
  - Standard/Large bosses (e.g., `ronin`, `brinebeard`, `gargantua`, `dreadnot`, `leviathan`): `63–71` rows @ `1.0–1.1` = **`~158–186px`** (`1.17x–1.38x` taller than Sev, `134.8px`), with decoupled ground-circle `hurtboxRadius = Math.round(44 * meta.scale)` (`44–53px`).
- **Neutral -> Attack Pop Ratio & Anti-Pop Guard (`computeBossFrameScaleFactor`):**
  - `thorndjinn`: `1.108x` raw pop -> clamped to `0.9028x`
  - `ronin` (**Protected**): `1.099x` raw pop -> `1.0x` protected bypass
  - `hollowwarden`: `1.060x` raw pop -> clamped to `0.9437x`
  - `wobble`: `1.045x` raw pop -> clamped to `0.9571x`
  - `vespa` (**Protected**): `1.045x` raw pop -> `1.0x` protected bypass
  - `sugarplum`: `1.043x` raw pop -> clamped to `0.9589x`
  - `lina_reverse`: `63 -> 78` visible rows at frame `f7` (`236x152` attack grid).

---

## 2. Three Un-Bridged Spatial Coordinate Systems & Canonical World-Unit Spec (`CMP-23`)

Currently KIZUNA converts ad hoc across **three** independent unit systems with no canonical owner:
1. **3D Forge World Meters (`worldY`):** Characters and weapons authored around `0.63..1.84 m`.
2. **ASCII Grid Cells:** 5 distinct RLE grid resolutions (`128x74`, `232x144`, `108x60`, `236x152`, `224x110`) × `CELL_W=2.6`, `CELL_H=4.05`.
3. **2.5D Arena Space (`1280x760` px):** Pixel circles, swept sectors, `playerHeightZ = 92px`, and `feetY` Z-order sorting (`arena_renderer.mjs:1043-1055`).

**Canonical Specification (`src/game/scale_projection_contract.mjs` under `CMP-23`):**
- **Canonical Conversion:** `1 World Unit (WU) = 64 px` (`Sev` standing hitbox height `92px = 1.44 WU`, visual silhouette height `134.8px = 2.11 WU`; boss core `hurtboxRadius` `44–53px = 0.69–0.83 WU`, large boss visual stature `2.47–2.91 WU`).
- **Four Strictly Independent Tunables (Never Merged Into One Scalar):**
  1. `Visual Scale`: `HERO_DEFAULT_SCALE (0.52)`, `HERO_WEREWOLF_SCALE (0.58)`, `0.62 * meta.scale * frameGuard` (bosses), `0.42 * scale` target fix or deliberate small-mob silhouette tier (`0.36` currently underscales elites).
  2. `Collision Hurtbox`: Ground projection (`12.75px` bullet-hell inner core + `22.2px` graze for player; `44–53px` boss ground disk; `playerHeightZ = 92px` vertical cylinder).
  3. `Weapon Physical Reach`: World-px tip radius derived from weapon socket length + lunge displacement, gated by 2.5D `weaponBottomZ <= playerHeightZ` (`evaluateWorld25DWeaponContact`). Overhead weapons (`> 92px`) **never** hit grounded targets even if floor rings overlap.
  4. `Telegraph Envelope`: Strictly derived from the active mechanical contact sweep + explicit `FAIRNESS_MARGIN_PX` (`+12px` / `+0.08 rad`), zero manual arbitrary sector fitting.

---

## 3. Empirical Socket Coverage Audit (`E` 112 Attack Frames per Pack)

| Pack Group | `GROUND_ANCHOR` | `Grip` / `WEAPON_GRIP_R` | `Tip` / `WEAPON_TIP_R` | `neutralSockets` | Impact / Action |
|---|---|---|---|---|---|
| **`boss_frost`** (`Protected`) | **0 / 112** | **0 / 112** | **0 / 112** | `[]` | Read-only SHA protected; derive deterministic socket fallback table inside `scale_projection_contract.mjs` without altering `.kpack.json`. |
| **`boss_moonhowl`** (`Protected`) | `112 / 112` | **0 / 112** | **0 / 112** | `[]` | Quadruped jaw/lunge anchor table via `scale_projection_contract.mjs` (`CMP-23`). |
| **`boss_isoka`** | `112 / 112` | **0 / 112** | **0 / 112** | Exists | Map or bake throwing-jester hand Grip/Tip sockets for `A01–A07`. |
| **`boss_brinebeard`** (`Protected`) | `112 / 112` | `112 / 112` (`ANCHOR_HEAD` / `BRAWLER_FIST`) | **0 / 112** | Exists | Map alias `ANCHOR_HEAD` -> Tip socket in universal resolver (preserve SHA). |
| **`conductor`, `lina_reverse`, `pip`, `pop`, `starweaver`, `sugarplum`, `vespa`** | `112 / 112` | **0 / 112** | `112 / 112` | Exists | Normalize `WEAPON_GRIP_R` aliases cleanly in universal resolver & bake missing non-protected grips (`CMP-08`/`CMP-23`). |
| **Missing Packs** (`core_secrets`, `boss_gatekeeper`, `boss_storm`) | N/A (**404 / Missing**) | N/A | N/A | N/A | Bake full 8-dir neutral + 112-frame socketed packs in `CMP-08`. |
