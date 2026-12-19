# KIZUNA Tools, Forge & Sandbox Productivity Audit

**Audit Mode:** Strictly READ-ONLY Tooling & Pipeline Efficiency Review (`2026-12-18`)
**Owner Alignment:** Agent G (Boss Sandbox & Cold Review) and Agent M (3D Forge UI Wiring, Part Catalog Metadata & Creator Automation Tools).

---

## 1. Current Tooling Audit

### A. Boss Sandbox (`KIZUNA_CREATOR_SANDBOX.html` — 22,748 lines)
- **What Exists:**
  - `FROST_BODY_AUTHORITY`, `COMPOSITE_16_LAYER`, `BODY_ONLY`, `ATTACK_GEOMETRY_PARITY` layer filters.
  - `HONEYBEAR_A01_BEFORE_AFTER` and Wave 1 preset loader (`Wobble`, `Honey Bear`, `Ronin`, `Brinebeard`, etc.).
  - Camera scale presets (`GAMEPLAY SCALE` `1x`, `FIT_ACTIVE_ATTACK`, `FIT_FULL_BODY`, `REVIEW_SCALE (2x)`) and `@ PLAYER: ON` placement.
  - Direct integration button to `KIZUNA_COLD_REVIEW.html`.
- **Critical Gaps Blocking Calibration & Velocity:**
  1. **No Universal Scale & Collision Calibration Mode Wired to Production:** Currently relies on Sandbox-local geometry mirrors rather than executing live `evaluateWorld25DWeaponContact`, `buildAuthoritativeAttackEnvelope`, and `computeBossFrameScaleFactor` side-by-side against live `Sev` / `SevF` (`HERO_DEFAULT_SCALE = 0.52`, `HERO_WEREWOLF_SCALE = 0.58`) with `1 WU = 64px` grid overlay, ground anchors, socket markers, hurtboxes, active hitboxes, telegraphs, and 2.5D `elevationZ` bands (`playerHeightZ = 92px`).
  2. **No Interactive Attack Timeline Event Inspector:** Technical artists cannot scrub frame-by-frame to inspect `buildCanonicalEventTimeline` notify edges (`LOCK`, `FIRE`, `ACTIVE_START`, `ACTIVE_END`, `RECOVER`) vs collision onset ticks.
  3. **No Weapon Trajectory Recorder:** Missing swept ribbon / socket-tip path trace across `F00..F15` to compare physical weapon sweep against `sweptSector` / `sweptCapsule` boundaries.
  4. **No Telegraph Accuracy Heatmap:** Creators cannot toggle per-pixel false-positive (oversized telegraph) vs false-negative (unwarned damage) overlays directly inside Sandbox.
  5. **No 1-Click Full-Roster Parity Check:** Must run CLI `node scripts/audit_full_boss_roster_parity.mjs` manually and inspect JSON outside the tool.
  6. **Duplicated Range/Contract Tables:** 22,748-line HTML embeds range & contract tables duplicating `src/game/boss_attack_catalog.mjs`.

### B. 3D Forge (`KIZUNA_CHARACTER_FORGE.html` + `src/forge/*.mjs`)
- **Unwired Functional Exports (26 of 53 functions stranded from UI):**
  - `src/forge/asset_registry.mjs` (**4/10 unwired**): `AssetRegistry`, `buildDefaultAssetRegistry` (530 parts), `assembleModularWeapon`, and compatibility validators lack interactive modular kit-bashing UI.
  - `src/forge/rigging_skinning.mjs` (**13/19 unwired**): `JOINT_LIMITS`, `computeAutoWeights`, `paintVertexBoneWeights`, `bindGeometryToSkeleton`, `blendIKFK`, bone constraint sliders are inaccessible in UI.
  - `src/forge/animation_timeline.mjs` (**9/11 unwired**): `SecondarySpringSolver`, `compileForgeClipToThreeClip`, `POSE_LIBRARY`, `ATTACK_STAGE_MARKERS` have zero interactive keyframe / spring damping / windup-marker controls.
  - `src/forge/materials_vfx.mjs` (**1/6 unwired**) & `src/forge/history_intent_export.mjs` (**4/7 unwired**, notably `verifyVisualDiffGate` and `verifyClipDistinctnessGate`).
- **Missing Non-Destructive Guardrails:** Forge overwrites character assets without surfacing metadata diff or running automatic visual/clip distinctness gates before export.

### C. Item Forge (`/forge` + `src/game/item_art_engine.mjs`)
- **What Exists:** Craft Tradition (8 Global Traditions) + Stone Setting selectors, Aura ON/OFF preview toggle, 8-Item Blind Showcase (`CALIBRATION_8`), Undo/Redo, and Approval Lock.
- **What Is Missing:** Live **IoU Similarity Warning Meter** against same-class items (`max same-class IoU = 0.7967` on Shields) and **1-Click All-233 Aura-OFF Contact Sheet Generator** inside Item Forge so artists spot silhouette collisions in seconds instead of inspecting 233 icons individually.

### D. Part Catalog (`buildDefaultAssetRegistry()`)
- **Missing Metadata Across 530 Entries (`character_part`: 283, `armor_part`: 141, `weapon_assembly`: 80, `weapon_subcomponent`: 23, `crystal_preset`: 3):**
  - **530/530** missing `version` and `owner`/`author`.
  - **503/530** `sourceFile` strings point to `kizuna-2-handoff/` (`asset_registry.mjs:389-390`).
  - **0 draft tracking** (`draftCount = 0`; every part defaults to `'calibrated'`).
  - **Missing world-unit dimensions & asset dependencies** for safe cross-rig socket fitting.

---

## 2. Top 10 Creator-Time-Saving Automation Tools (Ranked by ROI & Defect Prevention)

All 10 tools target repetitive manual work that senior technical artists currently perform by hand, mapped to **CMP-22** (Sandbox overlay, Agent G) and **CMP-24** (Batch CLI & Forge tools, Agent M).

| Rank | Tool Name | Problem Eliminated | Time Saved / Impact | Implementation Owner |
|---:|---|---|---|---|
| **1** | **Universal Scale & Collision Calibration Mode** (Sandbox) | Guessing whether giant boss weapons or 2.5D overheads match `Sev`/`SevF` reach & `playerHeightZ` across Sandbox vs live game. | Eliminates multi-hour manual cold-test ping-pong; prevents `P0` unfair damage regressions. | `CMP-22` (Agent G) |
| **2** | **Attack Timeline Event Inspector & Telegraph Heatmap Overlay** (Sandbox) | Inspecting JSON timelines vs frame drawings separately to find unwarned ticks or oversized sectors. | Cuts per-attack calibration time from ~45 min to ~5 min across 210 slots. | `CMP-22` (Agent G) |
| **3** | **Auto-Telegraph Envelope Generator CLI** (`scripts/tools/generate_telegraph_envelopes.mjs`) | Hand-tuning telegraph radii/angles across 207 unmigrated boss slots. | Generates tight `sweptSector` / `sweptCapsule` bounds directly from physical socket motion with fairness margin; cuts weeks to hours. | `CMP-24` (Agent M) |
| **4** | **Incremental `.kpack` Smart Baker & Dirty Hash Manifest** | Re-exporting unchanged `.kpack.json` files or risking accidental protected benchmark mutation. | Skips unchanged rigs via SHA-256 cache; auto-aborts on protected 6-boss mutation. | `CMP-24` (Agent M) |
| **5** | **Batch Socket Completeness & Alias Validator** | Discovering `frost` has `0/112` sockets or missing `WEAPON_GRIP_R` / `WEAPON_TIP_R` only at runtime. | Instant CI/pre-save check across all 25+ `.kpack.json` files + hero pack. | `CMP-24` (Agent M) |
| **6** | **Batch Item Aura-OFF Contact Sheet & IoU Matrix Generator** | Visually comparing 233 item icons one-by-one in Item Forge UI. | Renders sorted grid PNG/HTML Sheets grouped by weapon/armor slot + highlights IoU > `0.72` pairs automatically. | `CMP-24` (Agent M) |
| **7** | **Secondary-Motion Spring Preview & Prebake CLI** | Manually tweaking RLE frames for cape/hair/fur follow-through. | Wires `SecondarySpringSolver` to Forge preview & bakes cloth/tail lag frames deterministically into `.kpack.json`. | `CMP-09` / `CMP-24` |
| **8** | **Attack Manifest Sync & Sandbox Deduplication Extractor** | Dual-editing range tables inside `KIZUNA_CREATOR_SANDBOX.html` and `src/game/boss_attack_catalog.mjs`. | Single import source eliminates drift forever. | `CMP-22` (Agent G) |
| **9** | **Asset Dependency & Orphan Tracer (`kizuna-2-handoff` Audit CLI)** | Manually hunting `import ... from '../../kizuna-2-handoff/'` or unreferenced 1.1 GB `models/export/` JSONs. | Automated graph verifies clean standalone `dist/` readiness. | `CMP-03` / `CMP-20` |
| **10** | **1-Click Parity Check & Diff Sheet Publisher in Sandbox** | Running CLI scripts externally and pasting results into Cold Review. | Runs `audit_full_boss_roster_parity.mjs` from Sandbox toolbar and highlights diffs vs previous baseline. | `CMP-22` (Agent G) |
