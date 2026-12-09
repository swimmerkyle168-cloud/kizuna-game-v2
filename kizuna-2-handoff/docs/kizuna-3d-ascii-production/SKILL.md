---
name: kizuna-3d-ascii-production
version: 2.0.0
description: Singular KIZUNA 3D-to-2.5D pure micro-glyph ASCII production pipeline with automated premortem hard gates and hands-off creator review.
---

# KIZUNA Singular 3D-to-2.5D Micro-Glyph ASCII Production Skill (v2.0)

## Division of Responsibility (Operating Rule)

- **Creator role**: Open `/KIZUNA_CREATOR_REVIEW_HUB.html` → compare approved concept against neutral 3D, animation, energy, micro-glyph ASCII, and gameplay scale → Approve, Reject, or request a specific artistic adjustment.
- **Pipeline / Studio AI role**: Validate `LOCKED` authority → dissect concept → reconstruct source-faithful 3D model → rig true body plan → author kinetic-chain animation → separate energy causality → capture locked native 8-direction multipass buffers → convert to temporally stable pure micro-glyph ASCII → export compact Canvas2D runtime manifests → verify SHA-256 sandbox fixture parity & all 12 premortem hard gates → fix technical failures BEFORE presentation.

## Canonical Single-Command Interface

```bash
# Phase 0 audit & full workspace stabilization ledger (no new final art)
node scripts/kizuna_pipeline.mjs audit

# Automated hard-gate verification & SHA-256 parity check for an asset
node scripts/kizuna_pipeline.mjs validate frost

# Clean one-command reproduction of Frost calibration from source (enforces LOCKED authority)
node scripts/kizuna_pipeline.mjs build frost
```

## Canonical Directory Layout

- `/pipeline/schemas/` — Versioned JSON schemas & 12 hard-gate definitions
- `/pipeline/authority/` — Machine-readable authority records (`approval_status: "LOCKED"` required before modelling)
- `/pipeline/golden_fixture_registry.json` — Immutable golden fixtures & SHA-256 hashes
- `/pipeline/production_queue.json` — Sequential Phase 0–5 queue & approval ledger
- `/pipeline/phase0_stabilization_ledger.json` — Machine-generated file inventory, canonical map, duplicate/superseded map, migration plan, and gate audit
- `/models/source/<asset>/` — Authoritative 3D model, animator, element inventory, semantic masks, and frozen golden fixture
- `/models/interchange/<asset>/` — Verified GLB round-trip exports (`dBBox < 0.001m`)
- `/models/export/` — Pure Canvas2D runtime JSON manifests (ZERO 3D dependencies in browser!)
- `/KIZUNA_CREATOR_REVIEW_HUB.html` — Single canonical creator review entry point

## 12 Non-Negotiable Premortem Hard Gates

1. **One-command reproducibility** from source on a clean workspace.
2. **Authority `LOCKED`** with SHA-256 hashes and explicit owner guards (Frost stays Frost; never silently reassigned).
3. **Semantic dissection complete** (body, garments, weapon, mount, rear/attached/front energy, reflected light, negative space) before 3D work.
4. **Neutral 3D unlit approval** across 8 native directions (energy/glow/debug OFF).
5. **Body-only animation pass** (kinetic chain, recoil, recovery readable with ENERGY OFF).
6. **Source-driven energy causality** (ordered rig nodes; never a neon silhouette outline).
7. **Element-by-element micro-glyph ASCII completeness** (never single-beauty conversion; preserve face, limbs, garments, weapons, dark interiors).
8. **Temporal stability `>= 85%`** unchanged-region retention paired with active moving-cell proof (no frozen puppets, no shimmer).
9. **Locked native 8-direction orthographic cameras** with zero clipping (`0` clipped frames) and no unsafe asymmetric mirroring.
10. **Canonical sandbox hash parity (`PASS_SANDBOX_FIXTURE_PARITY`)** — review hub, playable sandbox, and runtime export read the exact same manifest and hashes.
11. **Four calibration classes before roster rollout** (Frost → Lina Reverse → Moonhowl/Quadruped → One Weak Boss → Miniature Game Slice).
12. **Live game (`KIZUNA_Complete_Edition.html`) untouched** (`sha256: 88a9c5ef86016f180b398f81421d39eb80fa1170cdea1c78709dd445c5d37d7d`) until explicit creator integration approval.
