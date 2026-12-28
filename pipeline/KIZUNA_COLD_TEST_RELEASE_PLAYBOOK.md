# KIZUNA — Cold-Test Release Readiness Playbook & Visual Lock Checklist

**Build Standard:** Universal HD-ASCII 3D Pigment Engine (`KIZUNA.html` Playable Master)  
**Target Hardware Floor:** Weak iGPU / Laptop integrated graphics at locked **60 Hz simulation / ≥55 FPS render**  
**Protected Parity Locks:** `KIZUNA_CREATOR_SANDBOX.html`, `KIZUNA_Complete_Edition.html`, `src/shared/kizuna_items_db_233.mjs`, and all 6 canonical benchmark `.kpack.json` packs.

---

## 1. Pre-Cold-Test Automated Verification Gates

Run all four mandatory locks before distributing a Cold-Test build link:

1. **Unit & Integration Test Suite**
   ```bash
   node --test tests/*.test.mjs
   ```
   - Verifies 0.85 inner hurtbox (zero graze bonuses/rings/verdicts), 8-skill / 36-fusion Kirby engine, HD-ASCII 3D projectile archetypes, live 8-direction Character Creation baking, 4–5× scrolling arena (`2880×1920`), obstacle collision sliding, and camera clamping.
2. **30-Boss Canonical Roster & Attack Parity Audit**
   ```bash
   node scripts/audit_full_boss_roster_parity.mjs
   ```
   - Verifies all 30 canonical bosses bind cleanly to verified `.kpack.json` frames with zero missing or generic fallback projectiles.
3. **Clean-Room Release Bundle & SHA-256 Lock Verification**
   ```bash
   node scripts/build_release.mjs
   ```
   - Must confirm `protectedLocksPassed: 3`, `cleanRoomOk: true`, and intact SHA-256 hashes on all 6 benchmark `.kpack.json` files.
4. **Firestore Security Rules Lint**
   ```bash
   npx eslint firestore.rules
   ```
   - Ensures zero security regressions while keeping backward-compatible save schema (`totalGrazes: 0` retained silently in save payload).

---

## 2. Live Browser Visual QA Gates (1280×720 & 1920×1080)

Every Cold-Test candidate must pass visual inspection across 5 live captures with zero console errors and zero runtime `ctx.filter` / `ctx.shadowBlur`:

| Gate | Screen / State | Acceptance Criteria |
| --- | --- | --- |
| **Gate 1** | Title Screen (`1920×1080`) & Opening Beat 1 (`1280×720`) | Ultra-dense 24-bit luminance+Sobel HD-ASCII plates render sharply over obsidian backing; animated embers & portal runes stay readable behind menu chrome. |
| **Gate 2** | Live Combat — Drop Skills, Kirby Fusions & Boss Spells (`1280×720`) | Every projectile has a sculpted 3D-lit silhouette, 5-stop elemental ramp, tapered glyph wake, and ground illumination — **zero coarse white ASCII blobs**. |
| **Gate 3** | Live Character Creation — Variant A vs. Variant B (`1280×720`) | Changing Body Build (6), Skin Tone (10), Hair (16×10), Eye Color (6), Cosmetic Starter Outfit (8, 0 stats), Cloak (6), Headgear (6), or Palette (6) visibly transforms BOTH the 8-direction ASCII sprite preview and ASCII close-up face inset within `< 8ms`. |
| **Gate 4** | 4–5× Scrolling Dungeon + Kiting Pillars + Tactical Minimap (`1280×720`) | Weathered HD-ASCII floor stays `≤ 24%` luminance; sculpted 3D-to-ASCII pillars depth-sort cleanly with Hero & Bosses; moving Happi scrolls camera smoothly; bottom-right Dota 2 / PoE2 tactical minimap tracks viewport, pillars, Happi, Boss, and relics accurately. |
| **Gate 5** | HUD & Combat Rule Integrity | Zero graze text, rings, or bonus triggers anywhere; `SPACE = DASH`; Auto Signature active; starter outfits grant zero gear stats (bare-handed start). |

---

## 3. Cold-Tester Onboarding & Observation Protocol

### 3.1 Blind Cold-Test Protocol (Zero Coaching)
Give first-time testers **only the live URL** — do not explain controls, drop skills, or kiting pillars beforehand. Observe silently for the first 10 minutes:

1. **First-10-Second Impression:** Does the tester immediately recognize the Citadel architecture, dark-fantasy tone, and ASCII painting craft on the Title and Opening Cinematics?
2. **Character Creation Agency:** Do they test multiple builds, skin tones, hairstyles, cloaks, and outfits and immediately notice the live ASCII sprite updating?
3. **3-Second Spell Readability:** When firing bare-handed, picking up their first Kirby Drop Relic, and triggering a 2-slot Fusion, can they immediately identify each element (Fire meteor, Frost lance, Lightning rail, Venom stinger, Siege bomb, Prism sawblade, Void wraith, Wind needles) without reading tooltips?
4. **Spatial Kiting & Minimap Usage:** Within Wave 1–3, do testers naturally kite around the sculpted 3D-to-ASCII pillars and glance at the tactical minimap to track bosses and secret relics?
5. **Dodge Fairness (0.85 Hurtbox):** Do tight dodges feel crisp and fair without confusing secondary graze popups?

### 3.2 Metrics to Log During Cold Tests
- **Time to First Kill & Wave 1 Clear Rate** (target: `> 75%` clear Wave 1 on first or second attempt).
- **Drop Skill Fusion Discovery Rate** (target: `> 85%` equip 2 drop skills within 2 minutes).
- **Frame Budget Telemetry (`?dev=1`):** Verify `P95 frame time < 16.6ms` during heavy boss bullet patterns + dual Kirby fusion salvos.
- **Zero-Crash Run Stability:** Complete Waves 1–5 + Character Creation + Merchant/Blacksmith + Pause/Resume + Reset without console errors or stuck inputs.
