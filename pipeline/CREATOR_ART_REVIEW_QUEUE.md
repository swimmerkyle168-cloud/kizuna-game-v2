# KIZUNA Creator Art Review Queue (Gate G14 Sign-Off)

> **Creator Sovereignty Law:** AI verification (`G1–G13`) NEVER substitutes for Creator Approval (`G14`). Nothing listed below has been promoted to live gameplay code or overwritten on disk. All original creator videos (`20` MP4s / `19` unique SHA-256 streams) and protected boss packs (`6/6` SHA-256 locked) remain untouched.

---

## Queue A: Six Master Art Department Calibration Case Studies (`G14` Approval Required)

| Queue ID | Calibration Study | Linked Flash-Lite Task(s) | Defect Tags Addressed | Current Status | Creator Decision |
|---|---|---|---|---|---|
| `CR-CAL-01` | **Happi Locomotion, Grounded Breathing & Scarf Spring** (`KIZUNA_SIX_CALIBRATION_CASE_STUDIES.md` #1) | `FL-ART-01`, `FL-ART-05` | `FOOT_SLIDING`, `MISSING_BREATHING`, `MISSING_CLOTH_MOTION`, `BAD_SKINNING` | `PENDING_CREATOR_APPROVAL` | `[ ] Approve  [ ] Revise  [ ] Hold` |
| `CR-CAL-02` | **Ronin 3-Beat Iaijutsu Timing & Haori Secondary Motion** (*SHA-256 `.kpack` preserved intact*) (#2) | `FL-ART-06` | `MISSING_CLOTH_MOTION`, `LOW_DETAIL`, `VISUAL_DESYNC` | `PENDING_CREATOR_APPROVAL` | `[ ] Approve  [ ] Revise  [ ] Hold` |
| `CR-CAL-03` | **Citadel Modular Architecture & `[#]` Placeholder Purge** (#3) | `FL-ART-02`, `FL-ART-03`, `FL-ART-04` | `RIGID_GEOMETRY`, `LOW_DETAIL`, `POOR_LIGHTING`, `REPETITIVE_ASCII`, `ART_STYLE_MISMATCH` | `PENDING_CREATOR_APPROVAL` | `[ ] Approve  [ ] Revise  [ ] Hold` |
| `CR-CAL-04` | **Fireball 11-Stage Construction, Bright-Ground Skirt & Purple Disc Purge** (#4) | `FL-ART-07` | `GENERIC_MATERIAL`, `POOR_LIGHTING`, `ART_STYLE_MISMATCH` | `PENDING_CREATOR_APPROVAL` | `[ ] Approve  [ ] Revise  [ ] Hold` |
| `CR-CAL-05` | **Unique Item `seppukublade` Pedestal Lighting & Forge/Equipped Parity** (#5) | `FL-ART-08` | `POOR_LIGHTING`, `GENERIC_MATERIAL` | `PENDING_CREATOR_APPROVAL` | `[ ] Approve  [ ] Revise  [ ] Hold` |
| `CR-CAL-06` | **Cinematic Shot 1 (`shot_1_sahra_missing`) Stage 0 Sunlit Opening & `HAPPI` HUD Canon** (#6) | `FL-ART-01`, `FL-ART-03`, `FL-ART-09` | `ART_STYLE_MISMATCH`, `POOR_LIGHTING`, `VISUAL_DESYNC` | `PENDING_CREATOR_APPROVAL` | `[ ] Approve  [ ] Revise  [ ] Hold` |
| `CR-CAL-07` | **Crystal Warden Original Crystalline Sentinel Calibration** (*Frost Ice Maiden ownership strictly preserved!*) | Forge `UNREVIEWED` prototype | `RIGID_GEOMETRY`, `GENERIC_MATERIAL` | `PENDING_CREATOR_APPROVAL` | `[ ] Approve  [ ] Revise  [ ] Hold` |
| `CR-ENV-01` | **7-Component Citadel Entrance Modular Calibration Slice** (`KIZUNA_MODULAR_ENVIRONMENT_PRODUCTION.md`) | `FL-ENV-01`, `FL-ENV-02`, `FL-ENV-03` | `RIGID_GEOMETRY`, `LOW_DETAIL`, `POOR_LIGHTING`, `REPETITIVE_ASCII` | `PENDING_CREATOR_APPROVAL` | `[ ] Approve  [ ] Revise  [ ] Hold` |
| `CR-FOR-01` | **Forensic Priority Combat VFX Upgrades** (Isoka Bungee Gum, Frost Blizzard/Ice Cage, Brinebeard Hook, Meteor Storm) | `KIZUNA_GAMEPLAY_VIDEO_FORENSIC_REPORT.md` | `GENERIC_MATERIAL`, `VISUAL_DESYNC`, `LOW_DETAIL` | `PENDING_CREATOR_APPROVAL` | `[ ] Approve  [ ] Revise  [ ] Hold` |

---

## Queue B: Foundational Engine & Shader Art Upgrades (`G14` Sign-Off Before Execution)

| Queue ID | Task ID | Summary | Protected Assets Impacted | Current Status | Creator Decision |
|---|---|---|---|---|---|
| `CR-ENG-01` | `FL-ART-01` | Fix `sampleWindWaveGrassGlyph` `w.dx -> w.vx` `NaN` bug (pure bug fix restoring wind grass) | None | `READY_FOR_CREATOR_GO` | `[ ] Approve  [ ] Hold` |
| `CR-ENG-02` | `FL-ART-02` | 48-glyph 4-bank calligraphic WebGL2 ASCII atlas + remove `greenExcess` + chromatic shadow floors (`1,152,000` cells locked) | Preserves all `.kpack` sprites | `PENDING_CREATOR_APPROVAL` | `[ ] Approve  [ ] Revise  [ ] Hold` |
| `CR-ENG-03` | `FL-ART-03` | Stage 0–4 Progressive Lighting across `BIOME_3D_PALETTES`, `CITADEL_BIOMES`, `ONE_LENS_VALUE_LADDER` | Preserves all `.kpack` sprites | `PENDING_CREATOR_APPROVAL` | `[ ] Approve  [ ] Revise  [ ] Hold` |

---

## Queue C: Held Canonical & Asset Governance Items (Zero Unilateral Changes)

| Queue ID | Item | Observed State | Policy | Creator Decision |
|---|---|---|---|---|
| `CR-GOV-01` | **Female Protagonist Canonical Name (`SevF`)** | `src/game/canonical_names.mjs:12,30` holds `SevF` with no invented replacement while male `SEV -> HAPPI`. | Never invent a canonical name without Creator approval. | `[ ] Keep SevF  [ ] Provide Canonical Name: ________` |
| `CR-GOV-02` | **Protected SHA-256 Locked Bosses (`6/6`)** | `ronin`, `brinebeard`, `frost`, `lina_reverse`, `vespa`, `moonhowl` verified intact (`03_cold_review_quality_lock.png`). | Byte-locked; kinetic/cloth layers wrap non-destructively unless Creator explicitly unlocks a re-bake. | `[ ] Keep All 6 Locked  [ ] Unlock Specific Boss: ________` |
| `CR-GOV-03` | **Held Boss Slot (`Storm Sovereign`)** | `maxPerRun: 0` (held per creator direction). | Remains held until Creator promotes. | `[ ] Keep Held  [ ] Schedule Promotion` |
| `CR-GOV-04` | **GitHub Reference Video Library (`20` MP4s / `19` unique)** | 1 exact binary duplicate (`part09__1__29d72def.mp4` === `part09_29d72def.mp4`); `check_lean_budgets.mjs` flags `WORKSPACE_BUDGET_OVERFLOW` (`deferred_release_cleanup`). | All 20 original MP4s preserved intact; zero deletions performed. | `[ ] Keep All 20 On Disk  [ ] Deduplicate Duplicate Later` |

---

## Mandatory Pre-Promotion Sign-Off Checklist (Per Approved Queue Item)
1. Implement atomic Flash-Lite task (`FL-ART-01..09`) cleanly with zero-GC hot-loop discipline.
2. Run targeted `node --test`, `npm run lint`, `node scripts/verify_38deg_projection_unity.mjs`.
3. Execute **Gate G13 Mandatory Video Cold Test** (`30–60s` live capture + consecutive-frame burst + 3-pass `FINAL_ASCII` / `LIT_3D_PBR` / `NORMALS_AND_DEPTH` check, single worker only).
4. Present side-by-side Before/After evidence in `KIZUNA_COLD_REVIEW.html` for final Creator G14 promotion approval.

---

<!-- STUDIO_REVIEW_NOTES_DIGEST_START -->
## Queue D: Live Studio Review Notes Sync (Auto-Synced)

> Source: `pipeline/CREATOR_COLD_TEST_NOTES.json` · Updated: `2026-12-27T08:53:02.851Z` · Entries: **1**

| Asset Key | Display Name | Surface | Verdict | Note | Updated |
|---|---|---|---|---|---|
| `vfx_fireball` | Fireball & Pyro Plume | cold_test_compare | `KEEP_CANDIDATE` | Wave 1 verified: Fireball & Pyro Plume crisp contrast, tight core silhouette, zero clipping. | `2026-12-27T08:53:02.818Z` |
<!-- STUDIO_REVIEW_NOTES_DIGEST_END -->
