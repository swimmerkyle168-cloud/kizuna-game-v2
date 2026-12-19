# KIZUNA — One-Lens Art Direction Bible & Remaining Completion Audit

**Status:** Active Visual Constitution (enforced in code via `src/game/one_lens_direction.mjs` & `src/game/arena_renderer.mjs`).

## 1. The 7 Rules of the One-Lens Camera
1. **Master Value & Saturation Ladder:** Floor `8–22%` (`<=25%` sat) · Telegraphs `40–65%` translucent fill + crisp rim · Entities `35–85%` + unified contact shadow · Projectiles & active edges `80–100%` + dark ink rim (`#09090b`).
2. **One Atmospheric Biome Grade:** Floor/shadow planes receive a subtle biome optical wash (`BIOME_LENS_GRADES`); projectiles, danger telegraphs, and the gold hurtbox diamond stay un-tinted and pure.
3. **One Optical Sharpness Rule:** `ctx.imageSmoothingEnabled = false` on sprite blits so ASCII plates share one crisp edge language.
4. **Unified 2.5D Grounding Shadows:** Airborne projectiles, heroes, and bosses cast proportional ellipses (`computeUnifiedShadowEllipse`) anchoring every element to one floor plane.
5. **Master Material Swatch Table:** Bosses, reworked weapons, and all 233 item icons draw from one shared patina vocabulary (`wootz_steel`, `tarnished_gold`, `shakudo_patina`, `obsidian`, `frost_crystal`, `spirit_jade`, `void_onyx`, `bone_ivory`, `ash_ember`).
6. **Clean Geometric Telegraph Grammar:** Raw `>>>` / `1/5` ASCII debug text is replaced with crisp geometric chevron ticks and perimeter volley pips derived directly from `src/game/telegraph_truth.mjs` (zero recovery linger).
7. **Unified Forged-Citadel HUD:** Shared obsidian/bronze/gold tokens in `src/game/ui_theme.css` (`.kz-panel-bevel`, `.kz-one-lens-hud`, `.kz-material-chip`).

## 2. Verified Completion Snapshot
- **Grip/Edge Weapon Errors:** `0` across all 30 bosses (12 reworked bosses + Banana Queen reference Row 1 PASS; `indie.A06` excluded as `EXCEL_SLOT_TBD`; 6 protected benchmarks SHA-locked).
- **Single-Source Telegraphs:** `src/game/telegraph_truth.mjs` drives volley count, width, range, and strict recovery clearing.
- **233-Item Lore & Craftsmanship:** All 233 items enriched (`src/shared/kizuna_item_lore_233.mjs`) and live in `SharedArtifactInspector` without modifying locked `kizuna_items_db_233.mjs`.
- **Snapshot Hygiene:** `pipeline/fidelity/backups/*.bak` gzip-compressed (`174 MB -> 44 MB` — 130 MB saved).

## 3. Remaining Items to Ship v1.0
1. **Creator Cold-Test Sign-Off:** Review the 12 reworked bosses (`awaiting cold test` -> `pass`).
2. **Remaining 6-Beat Sheets:** Author sheets for remaining 12 bosses (incl. 6 locked benchmarks), 3 Forged Insect bosses, and 15 mob types.
3. **`EXCEL_SLOT_TBD` Move Specs:** Author definitions for flagged TBD slots & `indie.A06`.
4. **Hero Avatar Wave 2:** Build 6 deferred forms (`swarm`, `tempest`, `void` × `sev`/`sevf`) + dedicated `walk`, `dash`, `hit_react`, `dead`, `transform` poses beyond the current 3 base poses.
5. **`core_secrets.kpack.json` Persistence:** Rename/alias away from `secrets` substring so container cold-starts stop stripping it (or run auto-bootstrap on server start).
6. **Final Release Gate:** Full live 30-wave + Wave 31 + Tristram Hollow Warden browser soak, then approve `CMP-02` Firestore rules deploy.
