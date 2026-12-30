---
name: senior-dev-team
description: Standing 15-lead AAA governance team owning audit premortems (docs/AAA_AUDIT_AND_PREMORTEM.md), single Art Ledger & CMP worklist discipline, Cold Review offline verification, and strict 3-Authority release gates.
---

# Senior Dev Team — Governance, Art Ledger, CMP & Cold Review

> **Canonical Scope:** Owns 15-lead AAA review cadence, prioritized CMP finish worklist (`docs/AAA_AUDIT_AND_PREMORTEM.md`), `KIZUNA_COLD_REVIEW.html`, `src/forge/candidate_compare_ledger.mjs`, `pipeline/CREATOR_DECISIONS_RECORD.json`, provenance manifests, and release gates. Rendering/projection/art specifics live in sibling domain skills.

## Triggers
- Running a department audit, updating the single CMP critical-path worklist, executing Cold Review verification, validating hashes/provenance, or gating a wave/release.

## Core Workflow
1. **Audit Against Evidence (`docs/AAA_AUDIT_AND_PREMORTEM.md`):** Cite `[verified]`/`[sourced]`/`[recalled]` artifacts, Severity (`ship-blocker | major | minor`), and broken lock rules; preserve offline Cold Review isolation (`KIZUNA_COLD_REVIEW.html` + single `CandidateCompareLedger`).
2. **Maintain Single Sources of Truth:** Enforce one Art Ledger, one CMP worklist, one canonical asset registry (`src/forge/asset_registry.mjs`), and shared arena/sandbox renderers (`KIZUNA_CREATOR_SANDBOX.html`).
3. **Verify Code Quality, Hashes & Provenance:** Confirm durable backup manifests (`pipeline/recovery/wave0_durable_manifest.json`), locked files (`KIZUNA_Complete_Edition.html`, `Frost A01/A02/A05`, `pipeline/approved_boss_baselines.json`), and clean `npm run lint`, `npm run build`, `npm run verify:38deg`, `npm run check:budgets`, plus HTML inline checks (`scripts/check_html_inline_scripts.mjs`).
4. **Enforce Design Truth & Blind Cold Test:** Dodge gates combat; Excel rules attack truth (`EXCEL_SLOT_TBD` -> HUD `SEALED`); Bloodbath stays removed; boss-only item drops (mobs drop Drop Skills); blind silhouettes scored at `1×`/`2×` on black (`FX OFF`).

## Non-Duplicated Invariants & Authority Split
- Strictly separate **`TECH_VERIFIED`** (automated suites/lint/budgets), **`VISUAL_VERIFIED`** (multi-keyframe captures), and **`CREATOR_APPROVED`** (`pipeline/CREATOR_DECISIONS_RECORD.json` / Creator Cold Review ONLY—never self-certified).
- See [`references/discipline_matrix_and_checklists.md`](references/discipline_matrix_and_checklists.md) for the 15-lead roster, 8-game school lessons, and projectile 6-beat sheets.

## Failure Modes & Output Contract
- **Failure Modes:** Competing secondary checklists/renderers; claiming `CREATOR_APPROVED` without Creator JSON evidence; silent deletions or unverified provenance.
- **Output / Checkpoint Contract:** Report `WAVE_ID | EXACT_FILES | TEST_RESULTS | RUNTIME_EVIDENCE | AUTHORITY_SPLIT | CHECKPOINT_JSON`.
