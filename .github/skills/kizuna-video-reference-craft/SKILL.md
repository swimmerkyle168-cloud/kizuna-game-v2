---
name: kizuna-video-reference-craft
description: Frame-accurate combat motion, telegraph timing, impact weight, and cinema pacing forensics anchored strictly in SHA-256 deduplicated on-disk MP4s under pipeline/video_lab/.
---

# KIZUNA Video Reference Craft & Parity Ledger

> **Canonical Scope:** Owns empirical frame-by-frame motion, timing, impact, and video-clip parity audits (`pipeline/video_lab/`). Global art palettes live in `anvil2d-living-art-direction`; Tier 1–2 cinematography & geography live in [`../anvil2d-master-art-department/references/two_tier_cinematics_and_direction.md`](../anvil2d-master-art-department/references/two_tier_cinematics_and_direction.md).

## Triggers
- Auditing boss/hero animation weight, anticipation/recovery cadence, cloth impulse springs, beam thickness/fade timing, or Tier 2 pacing against on-disk MP4 footage (`src/server/gemini_video_analyzer.mjs`).
- Ingesting new creator reference MP4s into `pipeline/video_lab/video_reference_checkpoint.json`.

## Core Workflow
1. **Verify On-Disk Hash First:** Check `pipeline/video_lab/video_reference_checkpoint.json` (`#1–#21`, 19 unique SHA-256 + preserved creator duplicate) before claiming any clip observation.
2. **Decode Sequentially (`1` Worker Max):** Extract bounded 60s segments / contact sheets; **never** run `npm run test:all` concurrently with headless Playwright or video extraction.
3. **Update Ledger & Cross-Check:** Record verified timings in `pipeline/video_lab/`, then pass live engine checks to [`../visual-qa-verification/SKILL.md`](../visual-qa-verification/SKILL.md).

## Non-Duplicated Motion & Combat Readability Invariants
- **Strict 3-Authority Honesty:** Label decoded on-disk frames `VERIFIED_ON_DISK`; tag unmounted external games `NOT_MOUNTED_ON_DISK` / `VIDEO_NOT_UPLOADED_ON_DISK`. Zero invented timestamps; never delete duplicate creator MP4s (`sha256Deduplication`).
- **Locomotion & Attack Cadence (Derived from `Sequences A–H`):**
  - Lock idle stride when `speed < 1e-3`; anchor planted stance foot XZ during pivots; keep idle/windup/strike poses `>= 25°` distinct.
  - Keep telegraph floor fill `<= 0.16` with `1.5–2px` outer rim + dashed timing ring, clearing immediately on `RECOVERY`.
  - Keep beam core spine `<= 6px`, outer sheath `<= 18px`, and post-burst fade tail `<= 0.35s`.
  - Hold `0.35–0.55s` quiet anticipation before portal ignition, chasm collapse, or boss strike beats.

## Single Sources of Truth (`pipeline/video_lab/`)
- [`pipeline/video_lab/video_reference_checkpoint.json`](../../../pipeline/video_lab/video_reference_checkpoint.json) · [`pipeline/video_lab/audit_210_parity.json`](../../../pipeline/video_lab/audit_210_parity.json)
- [`pipeline/video_lab/VIDEO_FIDELITY_AUDIT.md`](../../../pipeline/video_lab/VIDEO_FIDELITY_AUDIT.md) · [`pipeline/video_lab/REFERENCE_ATTACK_ANALYSIS.md`](../../../pipeline/video_lab/REFERENCE_ATTACK_ANALYSIS.md) · [`pipeline/video_lab/VIDEO_ART_AND_ANIMATION_FINDINGS.md`](../../../pipeline/video_lab/VIDEO_ART_AND_ANIMATION_FINDINGS.md)

## Failure Modes & Output Contract
- **Failure Modes:** Parallel GPU/test runs stalling Chromium; claiming unmounted reference video behavior; auto-promoting visual or creator sign-off from numerical parity tests alone.
- **Output / Checkpoint Contract:** Update `pipeline/video_lab/video_reference_checkpoint.json` first and report `CLIP_SHA256 | EXTRACTED_TIMINGS | TECH_VERIFIED | VISUAL_VERIFIED | CREATOR_APPROVED` separately.
