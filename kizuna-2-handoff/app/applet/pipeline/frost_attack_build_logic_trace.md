# Frost Attack-Build Logic Trace Report

## Runtime Path
- Attack Selection: `KIZUNA_CREATOR_SANDBOX.html` -> `STATE.selectedAttackId`
- Manifests: `models/export/frost_*.json`
- Renderer: 16-layer Canvas2D composite in `KIZUNA_CREATOR_SANDBOX.html`

## Summary
All seven attacks share core animation rig evaluation, but have distinct metadata and geometry layers.
