# KIZUNA INTERRUPTED TASK CHAINS & SUPERSESSION RECONCILIATION

## ITC-001: Frost A01 visible 16-frame physical body animation (staff, hand, arm, torso, recoil, recovery) with all effects turned off
- **Last Completed Stage**: `KINETIC_CHAIN_ANIMATION_REPAIRED_AND_VERIFIED`
- **Interruption Point**: Temporarily displaced when early projectile work reused a static neutral body frame in ROSTER_REVIEW.html before being caught by Creator Prompt 1.
- **Later Task That Displaced It**: Early A01/A02 projectile effect pass
- **Current Artifact State**: CLOSED_AND_FROZEN (16 distinct ASCII body frames, 71.4% load peak diff, 73.7px staff tip travel, golden hashes locked)
- **Risk**: `LOW (guarded by test_frost_a01_visible_body_motion.mjs and golden hash check)`
- **Exact Action Required to Close**: Closed and verified; keep automated regression gate active.
- **Continuing Later Work Safe**: `true`

## ITC-002: Eliminate systemic duplicate projectile and shared mid-arena ghost SFX (FROST_SHARED_GHOST_SFX) across all 7 Frost attacks
- **Last Completed Stage**: `SYSTEMIC_GHOST_SFX_PURGED_AND_ALLOW_LISTS_ENFORCED`
- **Interruption Point**: Initially patched only on A01 legacy diamond fallback while leaving 919 baked energy cells at cols 56..106 in frost_bolt_attack[6..13].ascii.energy/.final and BossFixtureRegistry returning kf.ascii.final.
- **Later Task That Displaced It**: Boss-body-first roster pipeline planning (Prompts 4 & 7)
- **Current Artifact State**: CLOSED_AND_VERIFIED (919 detached cells stripped, BossFixtureRegistry bodyLayerOnly=true, 49/49 attack-stage cells verified clean)
- **Risk**: `LOW (guarded by test_no_shared_ghost_sfx_across_frost_attacks)`
- **Exact Action Required to Close**: Closed and verified in unified sandbox renderer.
- **Continuing Later Work Safe**: `true`

## ITC-003: Complete Frost A03, A04, and A07 attack identity and range/wall/transformation fidelity before starting Lina Reverse 3D modelling
- **Last Completed Stage**: `A03_LARGE_NOVA_A04_BEEFY_BARRIER_A07_CRYSTAL_MAIDEN_BUILT_PENDING_CREATOR_REVIEW`
- **Interruption Point**: A03 (small torso ring), A04 (thin single-glyph wall), and A07 (separate monolith beside normal Frost) were initially deferred as CANONICAL_PROVISIONAL placeholders when preparing the Lina Reverse checkpoint.
- **Later Task That Displaced It**: Lina Reverse 27-mask disassembly checkpoint (Prompt 7)
- **Current Artifact State**: REWORKED_IN_THIS_TURN (models/export/frost_a03_large_nova_runtime.json, frost_a04_beefy_barrier_runtime.json, frost_a07_crystal_maiden_transformation_runtime.json)
- **Risk**: `MEDIUM until creator visually approves A03 Large Nova, A04 Beefy Barrier, and A07 Shell-Shatter Transformation in KIZUNA_CREATOR_SANDBOX.html`
- **Exact Action Required to Close**: Creator visual review of A03, A04, and A07 in KIZUNA_CREATOR_SANDBOX.html before unlocking Lina Reverse neutral 3D modelling.
- **Continuing Later Work Safe**: `false`

## ITC-004: Single authoritative Creator Sandbox without desynchronized duplicate pages (ROSTER_REVIEW.html vs FROST_ATTACK_SANDBOX.html vs FROST_PROJECTILE_SANDBOX.html vs KIZUNA_CREATOR_REVIEW_HUB.html)
- **Last Completed Stage**: `UNIFIED_KIZUNA_CREATOR_SANDBOX_CONSOLIDATED`
- **Interruption Point**: Separate task-specific sandboxes were created across earlier prompts, causing state, socket, and cache drift between pages.
- **Later Task That Displaced It**: Per-attack diagnostic sandboxes
- **Current Artifact State**: CONSOLIDATED into KIZUNA_CREATOR_SANDBOX.html; legacy pages archived with non-authoritative banners.
- **Risk**: `LOW (guarded by test_unified_sandbox_feature_parity and test_archived_sandboxes_not_authoritative)`
- **Exact Action Required to Close**: Creator unified-UI review of KIZUNA_CREATOR_SANDBOX.html.
- **Continuing Later Work Safe**: `true`
