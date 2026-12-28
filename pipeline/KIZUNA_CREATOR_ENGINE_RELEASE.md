# KIZUNA / Anvil2D — Reusable Creator Engine Release Report

**Product B:** `Anvil2D Creator Engine / Forge Suite`  
**Version:** `1.0.0`  
**Output Directory:** `dist/creator_engine/`  
**External Dependencies:** `0` (pure ES modules)

## 1. Included Subsystems
- `src/engine/` — Core Anvil2D runtime (`anvil2d_core.mjs`, `anvil2d_contracts.mjs`, `lean_primitives.mjs`, `index.mjs`).
- `src/forge/` — Unified Creator Studio UI, Video Lab tab, calibration overlays, live sync bridge, Excel/JSON exporters.
- Reusable gameplay contracts: `attack_trajectory_contract.mjs`, `attack_execution_record.mjs`, `scale_projection_contract.mjs`, `lighting_shadow_engine.mjs`, `hd_ascii_vfx_engine.mjs`, `material_ascii_vfx.mjs`.
- `examples/non_kizuna_engine_demo/` — Standalone demo (*Starward Bastion*).

## 2. Standalone Non-KIZUNA Demo Proof
- **Game:** *Starward Bastion* (original hero `Aegis Warden`, enemy `Pyro Sentinel`, ability `Arc Volley`, arena `Basalt Courtyard`).
- **Import Boundary:** Imports **strictly** from `../../src/engine/index.mjs` (**zero** KIZUNA story/boss/item/forge imports).
- **Executed Verification (`node examples/non_kizuna_engine_demo/demo.mjs`):**
  - `ok: true`
  - `hitTick: 37`, `impactPos: { x: 488, y: 240 }`, `enemyHpAfterHit: 332`
  - `animationFrameCount: 60`, `exportReloadOk: true`

## 3. Security & Isolation Scan
- `coreLeakageHits: []` (zero KIZUNA identifiers in `src/engine/` or `examples/non_kizuna_engine_demo/`)
- `hardcodedSecretHits: []`
- `securityAuditOk: true`
