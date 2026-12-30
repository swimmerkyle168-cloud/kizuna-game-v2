---
name: kizuna-video-reference-craft
description: Ground KIZUNA / Anvil2D combat readability, animation choreography, lighting, and cinematic pacing strictly in SHA-256 deduplicated on-disk reference footage and timestamped frame audits in pipeline/video_lab/.
---

# KIZUNA Video Reference Craft & Parity Ledger

## Trigger Conditions
- Auditing boss/hero animation weight, cloth motion, projectile trails, telegraph readability, lighting chiaroscuro, or Tier 2 cinematic pacing against reference footage.
- Appending a new reference clip analysis or checking whether a named title is mounted on disk vs. documented reference only.

## Single Sources of Truth (`pipeline/video_lab/`)
- [`pipeline/video_lab/video_reference_checkpoint.json`](../../../pipeline/video_lab/video_reference_checkpoint.json) — Deduplicated SHA-256 checkpoint covering verified on-disk MP4 entries (`#1–#21`, 19 unique SHA-256 hashes + 1 preserved exact duplicate in `public/assets/aistudio/`).
- [`pipeline/video_lab/VIDEO_FIDELITY_AUDIT.md`](../../../pipeline/video_lab/VIDEO_FIDELITY_AUDIT.md) — 12-axis visual fidelity comparison and explicit gap registry (`VIDEO_NOT_UPLOADED_ON_DISK` for unmounted games).
- [`pipeline/video_lab/REFERENCE_ATTACK_ANALYSIS.md`](../../../pipeline/video_lab/REFERENCE_ATTACK_ANALYSIS.md) — Timestamped consecutive-frame attack breakdowns (`Sequences A–H`) and verified combat-readability decisions.
- [`pipeline/video_lab/VIDEO_ART_AND_ANIMATION_FINDINGS.md`](../../../pipeline/video_lab/VIDEO_ART_AND_ANIMATION_FINDINGS.md) — Multi-segment cloth secondary motion, world-distance foot-locked locomotion, and modular Citadel architectural findings.
- [`pipeline/video_lab/audit_210_parity.json`](../../../pipeline/video_lab/audit_210_parity.json) — Automated parity ledger across 30 bosses (`210` boss attacks, `54` player skills, `12` dodge scenarios; `0` NaN, `0` false-safe damage, `0` duplicate damage).

## Hard Invariants & Guardrails
1. **3-Authority Split (Zero Fabrication):** Separate verified on-disk decoded frames from documented external references (`NOT_MOUNTED_ON_DISK` / `VIDEO_NOT_UPLOADED_ON_DISK`). Never claim to have watched unmounted video files.
2. **Sequential Single-Worker Processing:** Keep `maxConcurrentVideoWorkers: 1` with `60s` segments and bounded contact sheets. Never run `npm run test:all` concurrently with heavy GPU/Playwright captures.
3. **Zero Deletions:** Preserve all creator MP4s (including SHA-256 duplicates noted in `sha256Deduplication`) without deleting files.
4. **Canonical Visual Constraints:** Preserve `126` authorized ASCII glyphs (`128`-entry atlas), `15` material banks, `1,152,000` min ASCII cells, `38°` projection, `60Hz` determinism, `60 FPS` target, and **capeless Happi**.
5. **Combat Readability Rules Derived from Verified Footage:**
   - Combat floors stay desaturated (`HSV sat <= 0.36`) with crisp actor ink rim (`#03060a`) and dark under-boss contact footplate.
   - Telegraph fill stays calm (`<= 0.16`) with solid `1.5–2px` outer rim + dashed inner timing ring; zero linger in `RECOVERY`.
   - Beams keep white core spine `<= 6px`, bounded sheath `<= 18px`, and post-burst additive fade tail `<= 0.35s`.
   - Grounded actors freeze stride when `speed < 1e-3`, lock planted stance foot XZ during pivots, and separate idle/windup/strike poses `>= 25°`.
6. **Authority Verdict Separation:** Keep `TECH_VERIFIED`, `VISUAL_VERIFIED`, and `CREATOR_APPROVED` strictly separate; never auto-promote artistic approval.

## Failure Modes & Checkpoint Rule
- Parallel `npm run test:all` + Playwright SwiftShader captures cause container timeouts; execute strictly sequentially.
- On every completed clip or parity pass, update `pipeline/video_lab/video_reference_checkpoint.json` first and report `TECH_VERIFIED`, `VISUAL_VERIFIED`, and `CREATOR_APPROVED` separately.
