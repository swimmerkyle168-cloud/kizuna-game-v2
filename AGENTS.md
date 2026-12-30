# AGENTS.md — KIZUNA / Anvil2D Engineering Guide

## Documentation Lookup Table

| Topic | Source of Truth | When to Read / Update |
|---|---|---|
| Architecture, Hot Loop, Server & Persistence | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Modifying `src/engine/`, `server.js`, saves, multiplayer, or module boundaries |
| Art, Shaders, GLB Ingestion & Lore Factory CLI | [`docs/ART_PIPELINE.md`](docs/ART_PIPELINE.md) | Modifying WebGL2 ASCII/fire shaders, 3D scenes, `arena_renderer.mjs`, GLB loader, Forge tools, or `scripts/tools/lore_factory_ingest.mjs` |
| Math, 38° Projection, Combat & Boss Systems | [`docs/MATH_AND_COMBAT.md`](docs/MATH_AND_COMBAT.md) | Modifying projection math, collision shapes, telegraphs, damage/scaling formulas, animation FSM, or `boss_director.mjs` |
| AAA Release Gap Audit & Pre-Mortem | [`docs/AAA_AUDIT_AND_PREMORTEM.md`](docs/AAA_AUDIT_AND_PREMORTEM.md) | Prioritizing ship-blocking fixes, release readiness, and AAA quality milestones |

## Reusable Repository Skills (`.github/skills/`)

- `.github/skills/anvil2d-zero-gc-hot-loop/SKILL.md`
- `.github/skills/unified-38deg-projection-and-telegraph-unity/SKILL.md`
- `.github/skills/webgl2-micro-ascii-shader-and-rle-streaming/SKILL.md`
- `.github/skills/modular-kpack-kmap-kwad-mod-pipeline/SKILL.md`
- `.github/skills/asymmetric-combat-fsm-and-boss-director/SKILL.md`
- `.github/skills/authoritative-coop-lan-and-hardened-persistence/SKILL.md`
- `.github/skills/visual-qa-verification/SKILL.md`
- `.github/skills/kizuna-video-reference-craft/SKILL.md`
- `.github/skills/anvil2d-master-art-department/SKILL.md`
- `.github/skills/anvil2d-living-art-direction/SKILL.md`
- `.github/skills/senior-dev-team/SKILL.md`
- `.github/skills/SKILL_ALIASES.json` (canonical ownership matrix & deprecated mirror aliases)

## Mandatory Engineering Rules

### 1. Living Document Rule
Whenever you modify any subsystem, file format (`.kpack.json`, `.krecipe.json`, `.kmap.json`, `.kwad.json`, `.glb`), GLSL shader/uniform, combat formula, or CLI tool, you **MUST** update the corresponding file in `docs/*.md` in the same change set so documentation never drifts from live source code.

### 2. Visual QA Gate (`visual-qa-verification`)
Whenever you modify art, shaders, lighting, 3D scenes, title/start screens, cinematics, projectiles, hitboxes, or telegraphs, you **MUST** follow `.github/skills/visual-qa-verification/SKILL.md` and perform live gameplay capture / multi-keyframe visual inspection (never relying solely on static unit tests or single-frame assumptions).

### 3. Automated Verification Gates
Before closing any code change, run:
- `npm run lint`
- `node scripts/verify_38deg_projection_unity.mjs`
- `node scripts/check_lean_budgets.mjs`
- `npm run test:all` (or the targeted `tests/*.test.mjs` suite covering touched modules)
