# KIZUNA — Direct Sandbox Boot QA Report

## Verified Routes (`server.js`)
- `/sandbox` → serves `KIZUNA_CREATOR_SANDBOX.html` directly.
- `/boss-sandbox` → alias added; serves `KIZUNA_CREATOR_SANDBOX.html` directly.
- `/kizuna` → serves `KIZUNA_CREATOR_SANDBOX.html` directly.
- `/KIZUNA_CREATOR_SANDBOX.html` → serves `KIZUNA_CREATOR_SANDBOX.html` directly.
- `/?sandbox=1` and `/?view=sandbox` → shortcut directly to Boss Sandbox with zero campaign redirects or opening story triggers.

## Production Guard
- Dev routes remain intentionally gated behind HTTP `403` when `NODE_ENV=production` unless `KIZUNA_ALLOW_DEV_TOOLS=1` is set; error message updated to state this clearly.

## New Sandbox Diagnostics (`src/forge/unified_studio_ui.mjs`)
- Added **`Lighting & Scale`** tab alongside `Cold-Test Compare`, `Visual Audit`, and `Attack Inspector`.
- Displays live Citadel title scene with toggleable Light/Shadow/Probe/Occluder overlay, Decorative VFX toggle, Reduced Motion toggle, `BEFORE (84×74 balloon)` vs `AFTER (44×29 turbulent combustion)` Fireball comparison, Happi 72px ruler, Impact Dissipation preview, and full `PROJECTILE_SCALE_PROFILES` table.
