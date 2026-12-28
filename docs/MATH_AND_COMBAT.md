# KIZUNA Mathematical & Combat Systems Reference

> **Living Document:** Update this file whenever projection math, collision shapes, damage/scaling formulas, animation curves, boss progression invariants, or audio synthesis equations change.

## 1. Canonical 38° Orthographic Projection (`src/shared/projection_38deg.mjs`)

- `PITCH_RAD = (38 * Math.PI) / 180` (`≈ 0.6632251158 rad`)
- `FLOOR_SQUASH = Math.sin(PITCH_RAD)` (`≈ 0.6156614753`)
- `HEIGHT_SCALE = Math.cos(PITCH_RAD)` (`≈ 0.7880107536`)
- **World → Screen:** `sx = wx - camX`, `sy = wy * FLOOR_SQUASH - wz * HEIGHT_SCALE - camY`
- **Screen → Floor Inverse:** `wx = sx + camX`, `wy = (sy + camY) / FLOOR_SQUASH` (round-trip error `< 1e-6`)
- **Three.js 38° Ortho Camera Alignment (`src/shared/three_world_scenes.mjs`):**
  - `targetX = (camX + viewW * 0.5) * WORLD_SCALE`
  - `targetZ = ((camY + viewH * 0.5) / FLOOR_SQUASH) * WORLD_SCALE`
  - `camera.position = (targetX, 50 * FLOOR_SQUASH, targetZ + 50 * HEIGHT_SCALE)` looking at `(targetX, 0, targetZ)`.
- **Damped Follow-Camera (`src/game/combat_engine.mjs`):**
  - `lookX = clamp((aimX - p.x) * 0.12, -54, 54)`, `lookY = clamp((aimY - p.y) * FLOOR_SQUASH * 0.12, -40, 40)`
  - `cam.x += (clamp(p.x + lookX - viewW * 0.5, 0, maxCamX) - cam.x) * 0.14`
  - `cam.y += (clamp(p.y * FLOOR_SQUASH + lookY - viewH * 0.5, 0, maxCamY) - cam.y) * 0.14`
- **Universal Scale Standardization (`resolveCanonicalEntityScale`, `resolveCanonicalBossScale`, `computeNormalizedRenderScale`):** `FINAL_SCALE = CANONICAL_BASE_SCALE * ENTITY_MULTIPLIER`, where `CANONICAL_BASE_SCALE_2D = 0.52`, `CANONICAL_BASE_SCALE_3D = 1.78`, and `ENTITY_SCALE_MULTIPLIERS` holds 14 measured 2-decimal multipliers. For **4-Surface Visible Body Height Normalization** across `KIZUNA.html` (`arena_renderer.mjs`), `KIZUNA_CREATOR_SANDBOX.html`, `src/forge/unified_studio_ui.mjs`, and `KIZUNA_CHARACTER_FORGE.html`, **Frost** is locked at `1.00×` (`BASE_BOSS_SCALE = 0.6812`, `FROST_VISIBLE_BODY_BENCHMARK`: `34` neutral 8-connected visible rows → `139 px` rendered body height), **Happi / SevF** renders from `core_heroes.kpack.json` (or live-baked fallback) at `0.72×` Frost (`100 px`, `HERO_TARGET_FROST_RATIO = 0.72`; werewolf `0.80×` = `111 px`, `HERO_WEREWOLF_FROST_RATIO = 0.80`), **Mobs** scale via `resolveMobTargetFrostRatio` (`Swarmer 0.49×`, `Standard 0.70×`, `Brute 0.88×`), and **all 30 bosses** scale strictly `> Happi` (`0.86×–1.44×` Frost, capped `<= 45%` viewport height) via neutral measured `_visRows` (`measureVisibleBodyBoundsFrom*`). **Isoka** thrown/field playing cards normalize to `~16.6 × 23.6 px` (`~1.07×` orbiting `15.5 × 22 px` hand-held cards), eliminating legacy `Math.max(1.2/1.8)` billboard inflation.

## 2. Determinism, Hashing & Spatial Indexing (`src/engine/anvil2d_core.mjs`)

- **Mulberry32 PRNG (6 isolated streams: `drops`, `bossDraw`, `shop`, `combat`, `ai`, `fx`):**
  - `t = (state = (state + 0x6D2B79F5) >>> 0)`
  - `t = Math.imul(t ^ (t >>> 15), t | 1)`
  - `t ^= t + Math.imul(t ^ (t >>> 7), t | 61)`
  - `out = ((t ^ (t >>> 14)) >>> 0) / 4294967296`
- **FNV-1a 32-bit Hash:** `h = 0x811c9dc5; h = Math.imul(h ^ v, 0x01000193) >>> 0`
- **Integer Spatial Hash Key (`cellSize = 96`):** `((Math.floor(x / 96) + 2048) << 12) | ((Math.floor(y / 96) + 2048) & 0xfff)`

## 3. 2.5D Collision, Animated Socket Sidecar & Single-Source Telegraph Unity (`combat_engine.mjs`, `boss_socket_sidecar.mjs`, `telegraph_truth.mjs`)

- **Vertical Z-Band Gate:** `weaponBottomZ = elevationZ - strikeThicknessZ * 0.5`, `weaponTopZ = elevationZ + strikeThicknessZ * 0.5`; contact requires `weaponBottomZ <= targetZMax && weaponTopZ >= targetZMin`.
- **Player Forgiveness:** `innerR = playerBaseRadius * 0.85` (`HITBOX_FORGIVENESS_SCALE = 0.85`).
- **Rotated Ellipse (Exact 4-Iteration Chatillon Evolute Distance):** Transform `(px - cx, py - cy)` by `-θ` into the first quadrant and solve exact closest point on the ellipse boundary via 4 evolute iterations (`circleOverlapsEllipseLocal2D` / `circleOverlapsRotatedEllipse2D`) rather than naive radius-axis inflation.
- **OBB:** Hit iff `|lx| <= halfW + r && |ly| <= halfH + r`.
- **Swept Segment / Capsule:** `lenSq = (bx - ax)² + (by - ay)²`; if `lenSq <= 1e-8` clamp `t = 0` (zero-NaN point fallback), else `t = clamp(((px - ax)*(bx - ax) + (py - ay)*(by - ay)) / lenSq, 0, 1)`; hit iff squared distance to closest point `<= (radRaw + r)²`. Accepts `x1`/`y1` endpoint alias.
- **Ring-Arc / Sector:** Supports `arcSpan` / `arcRad` halved-span alias, origin overlap check when `rInner <= 0`, angular wedge test, and straight boundary ray segment checks for edge circles clipping radial edges.
- **External Animated Weapon Socket Sidecar (`src/game/boss_socket_sidecar.mjs`):** Calibrates all 30 bosses externally (`0` bytes of SHA-256-locked `.kpack.json` mutated). Enforces strict one-way world-space flow (`local → world → worldToScreen`, zero `1.28 * worldZ` elevation-Z unprojection drift), eliminates Ronin's legacy `dispFwd + tipFwd` 2× overshoot and `0.10` Y-collapse across all 8 facings (`resolveRoninAnimatedBladeWorld`), and exposes `evaluateDeterministicAttackReach` returning `IN_REACH | BOUNDARY | OUT_OF_REACH | OVERHEAD_CLEARANCE | INACTIVE_PHASE`.
- **Active Melee Visual Parity & Dodge Corridors (`src/game/boss_director.mjs`, `combat_engine.mjs`):** All 29 previously invisible melee attacks emit `visualOnly: true` ASCII slash/lunge waves (`emitVisibleMeleeSlashArc`); projectile travel strictly satisfies `TRAVEL_DISTANCE = SPEED * ACTIVE_DURATION`; 17 cramped spread fans widened to `>= 0.24 rad` (`>= 52 px` gap at `200 px` vs `27.2 px` hero diameter); short ranged attacks raised to `>= 460 px`; 5 non-OHK `speed=16` beams moderated to `10.4–12.2`.
- **Authoritative Telegraph Countdown Ring & Accessibility (`src/game/telegraph_truth.mjs`, `arena_renderer.mjs`):** `deriveTelegraphFromHitbox` computes `countdownRatio` (`1 → 0`), `outerRingScale` (`1.52 → 1.00`, hitting exact `1.00` + `impactTickSync: true` on `elapsedFrames === activeStartFrame`), safe `<= 2.5 Hz` `lockPulseAlpha` (`0.88` steady when `reducedFlashing` is active), 5 colorblind palettes (`off | deuteranopia | protanopia | tritanopia | high_contrast`), and immediate case-insensitive `RECOVERY` clearing (`returns null`).
- **Expanded-Frame Socket Normalization (`src/forge/sandbox_kpack_adapter.mjs`, `KIZUNA_CREATOR_SANDBOX.html`):** For boss attack frames whose packed grid exceeds canonical `128×74` (such as Ronin `E.A01` at `232×144` cells), `convertBossKpackToSandboxBundle()` emits per-direction `atk_render_size = [maxCols * 4, maxRows * 6]` and `atk_grid_size = [maxCols, maxRows]`. Socket projection (`getBatch1FrameSocketScreen`) normalizes `sock.cell` directly against `[fCols, fRows]` and mirrors symmetrically around `g.spineNormX` when `g.flipHoriz` is active so rendered katana VFX, socket pins, and collision hitboxes align `1:1`.

## 4. Damage, Mitigation, Breakpoints & Scaling Formulas

- **Player Hit Damage (`computePlayerHitDamage`):**
  - Splits `{ damage, physDamage, eleDamage, isCrit, isDeadly }` across physical and elemental portions: `physRaw = (roll + flatDmg) * edmg`, `eleRaw = flatEle`; elemental channels fold `physRaw + eleRaw` into `elePart * eleMult`, physical channels keep `physPart` and `elePart` separate.
  - Accepts per-channel `overrides` (`{ element, sigStarMult, sigBonusTier, baseDmgMin, baseDmgMax, ngScale, ngScaledBaseDmg }`) so weapon 1, weapon 2, Drop Skill (`isSig = false`), and all 3 Signature Spells each scale off their own element, base damage, and star rating.
  - `ngScale = overrides?.ngScaledBaseDmg ? 1 : Math.pow(1.3, ngPlus)` applies across all 6 offensive player channels while preventing double-dipping when NG+ drops pre-scale `minD/maxD`.
  - **Signature Spell Affixes & 3 Relics:** `sigDmgPct` (vendor soft diminishing returns above `+120%`, halves extra up to `+200%`), `sigCdrPct` (hard cap `40%`, combined with `cdrPct` up to `60%`), and `sigBonusTier` (`0..3` cap → `[0, +20%, +35%, +45%]` via `calcSignatureBonusTierMult`). Vendor relics (`generateSignatureRelicOffers`): `sig_runestone`, `sig_hourglass`, `sig_catalyst`.
  - **Strict D2 Crit / Deadly Mutual Exclusion & Zero Dead Zone:** `isCrit = roll < clamp(critChancePct/100, 0, 0.75)` → `2.0 + max(0, critDmgPct)/100`; `isDeadly = !isCrit && roll < clamp(deadlyChancePct/100, 0, 1.0)` → `2.0`.
- **Enemy Multipliers (`applyDamageToEnemy`):** Armor shred `×1.25` applies strictly to `physDamage` (never `eleDamage`); Execute (`hp/maxHp <= 0.25`) `×(1 + executePct/100)`; Leech `floor(actualDmg * leechPct / 100)`.
- **Player Mitigation (`applyDamageToPlayer`):** `reduced = round(rawDmg * (1 - clamp(armorMitPct/100, 0, 0.75)) - flatDr)`; if `reduced <= 0`, full chip absorption (`0` dmg, `0` trauma, `0` hitstop, `0` i-frames). Absorbs `shieldHp` first (`hitstop = 0` when fully shield-absorbed or `< 3% maxHp`); scales trauma/hitstop with `% maxHp`; grants `grazeInvulnFrames = 10` for light non-boss hits vs `invulnFrames = 36` for heavy/boss/OHK hits. Status ailments (`CHILL`/`SLOW`/`ROOT`) are skipped on hits received while invulnerable.
- **Elemental Aura Reactions (`applyElementalAuraAndReaction`):** `eleScale = 1 + max(0, eleDmgPct)/100 + formBonus` (`0.25` for matching 3-pc Avatar Form); `totalDamage = max(8, round(baseDamage * reaction.dmgMult * eleScale))`; chain splash `55%` of `bonusDamage`.
- **IAS Breakpoints (`calcD2BreakpointPeriodFrames`):** Positive ladder `tierPct = max { b ∈ [0, 15, 30, 45, 60] | fireRatePct >= b }`; negative slows (`D2_IAS_NEGATIVE_BREAKPOINTS_PCT = [-50, -35, -20, -10]`) return `max(-50, pct)` so chill debuffs (`round(-25 * (1 - chillResist))`) fairly slow attack cadence; `periodFrames = max(7, round(baseFrames / max(0.25, 1 + max(-50, tierPct)/100)))`.
- **Cooldowns (`cdr <= 0.50`):** `dashCd = max(DASH_MIN_FLOOR_FRAMES, round(180 * (1 - cdr)))`; `dropSkillCd = max(28, round(118 * cadenceMult * (1 - cdr)))`.
- **Star & Wave Scaling:** `starMult = min(1.5, 1 + 0.25 * clamp(stars, 0, 2))`; `sigStarMult = min(0.6, 0.3 * clamp(stars, 0, 2))` (`0★ = 0.00 / +0%`, `1★ = 0.30 / +30%`, `2★ = 0.60 / +60%`); `waveScale = (1 + (waveNumber - 1) * 0.045) * Math.pow(1.28, ngPlus)`.
- **Loot Rarity Curves (`getLootDropRatesForWave`):** Driven by `prog = clamp((wave - 1)/29, 0, 1)` and `mfMult = 1 + clamp(magicFindPct, 0, 200)/100` (Boss caps: Mythic `12%`, Set `22%`, Unique `35%`).

## 5. Animation Curves, Springs, IK & Boss Director

- **22-State Animation FSM (`src/game/universal_animation_controller.mjs`):** 16 combat/lifecycle states + 6 non-combat poses; 13 weapon class curves (`easeInQuad` coil → `1 - (1 - u)^3.2` snap → hold → `easeOutBackSoft` elastic recovery); contact-only entity-local hitstop (`0` on whiff).
- **Secondary Motion Spring:** `target = clamp(-rootV * drag + flutter, -maxDisp, maxDisp)`, `vel = (vel + (target - disp) * k + impulse) * damping`, `disp = clamp(disp + vel, -maxDisp, maxDisp)` (strictly visual, zero hurtbox mutation).
- **2-Bone Analytical IK (`src/shared/procedural_locomotion.mjs`):** `cycleHz = (1.35 + speed * 1.15) * (0.88 / avgLegLen)`; swing lift `sin(sT * π) * stepHeight * HEIGHT_SCALE * min(1.25, 0.35 + speed * 0.75)`.
- **Boss Director (`src/game/boss_director.mjs`):** 30 bosses (24 pool + twins `pip`/`pop` + 4 secrets), 31-wave run schedule (`maxAppearancesPerBoss = 2`), attack pools gated strictly on `(mainLevel, ngPlusLevel)` (`A07` OHK unlocked only at `ngPlus >= 1` with `globalOhkCooldownFrames = 240`), Phase 2 enrage at `hp <= 0.5 * maxHp` (`×1.25` speed, `×0.78` cadence, `28`-frame cooldown), and 210-frame alternating twin attack token. Hot-loop evaluation reuses pooled hitbox `hitMarkers` Sets (`combat_engine.mjs`), `_dropRelic*Scratch` draw structs (`arena_renderer.mjs`), zero-closure `findActiveHitbox()`, `for..in` cooldown ticks, and reference-cached `_customAttackSlots` with zero per-tick allocations.
- **Drop Skills & 6-Channel Loadout:** 8 base skills (`FIRE`, `ICE`, `HOMING`, `PIERCE`, `TRI`, `SPLIT`, `RAPID`, `BOMB`) → 36 dual-slot combos (`475 px` reach vs `300 px` unslotted); 3 canonical equip slots (`neck`, `leftArm`, `rightArm`), 233 items, 59 affixes, 13 sets, `multiShot = 1` invariant. All 6 concurrent offensive channels run independent timers: `dropSkillCooldownFrames` (`1` Drop Skill), `attackCooldownFrames` / `itemAttackCooldowns[1]` (`2` equipped weapon attacks via `calcD2BreakpointPeriodFrames`), and slot-keyed `signatureCooldownFrames` / `sigCooldowns[1..2]` (`3` Signature Spells; zero double-fire of slot 0, duplicate spell IDs run independent per-slot cooldowns guarded by `guardSpellTrigger`).

## 6. CPU Lighting & Procedural Audio Equations

- **CPU ASCII Light Solver (`src/engine/ascii_light_solver.mjs`):** `smoothstep(t) = t² * (3 - 2t)`; `diffuse = 0.28 + max(0, dot(N, L)) * 0.72`; unified Rec.709 luminance `lum = 0.2126R + 0.7152G + 0.0722B` (identical across GLSL shader, JS telemetry, light solver, rasterizer, and `kpack_streamer.mjs`).
- **Web Audio (`src/game/audio_engine.mjs`):** Master `DynamicsCompressorNode` (`-12 dB`, `12:1`, `3 ms` attack, `250 ms` release), `0.45 s` reverb IR `(rand*2-1)*(1 - i/len)^2.6`, deterministic LCG (`1664525`, `1013904223`) white/3-pole pink/metallic (`1430 Hz × 2270 Hz`) noise buffers, 240 ms step BGM sequencer.
- **Wave 3 Zero-Allocation 23-Material Sampling (`src/shared/ascii_material_shaders.mjs`):** `sampleMaterial23AsciiCell(materialId, lum01, gradX, gradY, col, row, tick, out)` mutates a caller-provided scratch object `{ glyph, colorHex, wave1Id, isEdge, isPatina }` with zero heap allocations across all 23 materials mapped to Wave 1's 15 GPU Material-ID banks, and aligns Wave 3's mounted Secret of Mana PS4 Remake (`xSgi9f6nWqU`) hit-flash/charge-ring readability observations directly with Wave 2's authoritative `telegraph_truth.mjs` countdown rings.
