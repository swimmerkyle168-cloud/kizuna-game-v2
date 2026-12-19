# KIZUNA — Steam Release & Packaging Checklist

**Pricing Plan (Locked):**
- **Early Access:** `$3.00` (20% launch discount → `$2.40`)
- **Full Release:** `$5.00` (20% launch discount → `$4.00`)

## Early Access ($3) Readiness Gate
- [x] 31-wave Diablo 1 descent loop + 15/30 two-half random boss draw + Pip & Pop finale + NG+
- [x] Tristram 3-Stone optional Hollow Warden trigger (never replaces scheduled level boss)
- [x] Exactly 10 Gem Vendor offers on one screen (no pagination)
- [x] Strict boss-only equipment drops (regular & elite mobs drop Drop Skills only)
- [x] Zero Bloodbath / zero Graze Gain % active (`amethyst_cdr` replacement wired)
- [x] All 14 hero forms × 8 canonical poses (`idle, walk, windup, active, dash, hit_react, dead, transform`), Fire & Ice Valkyrie wings byte-intact
- [x] Dedicated dense-ASCII Sister Jamina sprite + sacred victory line: `"You wanted to bring her home... at least you found her."`
- [x] Fidelity audit: `43/45` PASS, `0` grip/edge errors, `0` generic projectiles (`gatekeeper` & `storm` preserved as `EXCEL_SLOT_TBD`)
- [x] Lossless gzip pack sidecars: `351.9 MB` raw → `88.92 MB` gzipped (`74.7%` smaller, exact SHA parity)
- [x] `core_secrets.kpack.json` auto-restore on server startup & request
- [x] Authoritative 60 Hz WebSocket LAN co-op (1–4 players, opt-in, zero PvP, solo untouched)
- [x] Save integrity verified (`reducedMotion`, `audioCaptions`, `hollowWardenCleared` preserved; `leechPct` compare fixed)
- [x] Achievement milestones (`10` local achievements persisted in `save_codex.mjs`)
- [ ] **Creator Action:** Author final Excel move sheets for `gatekeeper`, `storm`, `porkking`, `hollowwarden`, and `indie.A06`
- [ ] **Creator Action:** Sign off `CMP-02` Firestore security rules deployment when ready for cloud sync
- [ ] **Creator Action:** Bundle desktop shell via `release/electron_config_blueprint.json` + Steamworks SDK

## Full Release ($5) & Store Page Assets
- [ ] Mastered loopable JRPG-EDM `.ogg` stems (21 boss tracks + 7 terrain tracks + Pip & Pop motif) replacing procedural fallback
- [ ] Steam capsules: Header (`920×430`), Small (`462×174`), Main (`1232×706`), Vertical (`748×896`), Library Hero (`3840×1240`)
- [ ] 5+ real-browser 1920×1080 gameplay screenshots (boss windup telegraph, 10-offer shop, hero transform, Hollow Warden trigger, Sister Jamina ending)
- [ ] 60-second gameplay trailer cut (title → dodge gate → boss cast → loot roll → Sister Jamina teaser)
- [ ] Two-physical-machine 60-minute LAN soak log + opening/late-cast screenshots
- [ ] Localized string table extraction (`en`, `ja`, `zh-Hans`, `ko`, `es`, `pt-BR`)
