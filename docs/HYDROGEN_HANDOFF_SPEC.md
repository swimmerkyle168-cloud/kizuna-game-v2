# KIZUNA Complete Edition -> Hydrogen Handoff Engineering Specification

**Status:** Authoritative Engineering Contract  
**Runtime Source of Truth:** `src/game/hydrogen_contracts.mjs`

---

## 1. Non-Negotiable Architecture & Protection Invariants

1. **Protected Baselines (Do Not Regenerate Artwork or Break Gameplay):**
   - Baseline HTML: `KIZUNA_Complete_Edition.html`
   - Protected Boss Benchmarks: `ronin`, `brinebeard`, `frost`, `lina_reverse`, `vespa`, `moonhowl`
2. **Chrome Memory & Frame Budget Invariants:**
   - `KpackStreamer`: `maxBossPacks = 3`, `maxBitmaps = 128`, `maxBitmapBytes = 48 MiB`, evicted canvases explicitly zeroed (`width = 0; height = 0`), incremental time-sliced rasterization (`4 ms` idle budget).
   - Zero per-frame `ctx.fillText` RLE rasterization inside active combat ticks.
   - 3D Item/Character Forge: Software-GL detection (`SwiftShader` / `llvmpipe`), `antialias: false`, `pixelRatio: 1`, `disposeRigResources()`, `~95ms` render throttle.

---

## 2. Kpack 2.5D Coordinate & Socket Projection Contract

### 2.1 Ground-Anchor Projection Rule
- Every frame (`neutral[dir]`, `attacks[dir][attackId][frameIdx]`, or hero pose) **MUST** anchor by its embedded normalized `GROUND_ANCHOR` (`frame.s.GROUND_ANCHOR`) aligned directly to the world-space floor coordinate `(entity.x, entity.y)`.
- Centering by `fullH * 0.56` across mixed `128x74` (neutral) and `232x144` (attack) grids is **forbidden** because it causes vertical foot snapping (`-11.1 px` on `wobble`/`honeybear`/`porkking`) and hero-to-shadow mismatch (`28.9 px` on `sev`/`sevf`).

**Canonical Blit Formula:**
```text
scaleX = bmp.width / cropCols   (rendered width / cols ratio via targetScale)
gaCol = (GROUND_ANCHOR[0] / REF_W) * cols
gaRow = (GROUND_ANCHOR[1] / REF_H) * rows
drawX = entity.x - (gaCol * cellW - bmp.offsetX) * targetScale
drawY = entity.y - (gaRow * cellH - bmp.offsetY) * targetScale
```
- **Ground Contact Shadow:** Always centered at `(entity.x, entity.y)` directly beneath `GROUND_ANCHOR`, never offset arbitrarily by `+18` or `+34 px`.
- **2.5D Depth Foreshortening:** Ground circular hazards render with foreshortening `ry = rx * 0.64` and are hit-tested with the exact same elliptical dimensions in `pointTestCombatShape`.

### 2.2 Per-Frame Boss Weapon Socket Extraction (`frame.s`)
Every 16-frame `.kpack.json` attack clip exports `frame.s` containing `GROUND_ANCHOR`, `WEAPON_GRIP_R`, `WEAPON_TIP_R`, `HEAD_TOP`, `CHEST_CORE`, etc.
At runtime, `extractKpackAttackEnvelope()` transforms `frame.s` into world-space offsets relative to `GROUND_ANCHOR` so that:
- Visual peak swing frame determines `castFireTick` / `activeStartFrame` (not fixed hardcoded fractions).
- Swept melee reach (`maxTipDistPx`) bounds both the floor telegraph and active hitbox (`capsule` end-cap radius subtracted from segment length so lethal boundary === telegraph edge).

---

## 3. Canonical 8-Class Attack Taxonomy (Unreal GAS Parity)

| Class ID | Ownership & Physical Rule | Forbidden Anti-Patterns |
| :--- | :--- | :--- |
| `ATTACHED_PHYSICAL_MELEE` | Weapon stays attached to boss `WEAPON_GRIP_R -> WEAPON_TIP_R`; damage resolves via swept capsule/arc locked to active swing frames. | **NEVER** spawn detached flying weapon projectiles on melee swings (`wobble.A01`, `honeybear.A01`, `pork_cleave`, `sugar_candy_cane`, etc.). |
| `THROWN_PHYSICAL_WEAPON` | Physical weapon leaves boss socket along telegraphed corridor and returns/retrieves along exact path (`wobble.A03`, `brinebeard.A02`, `sora.A02`). | Untelegraphed boomerang return angles. |
| `MAGICAL_PROJECTILE` | Spawned detached orbs/bolts/shards flying along explicit telegraphed trajectories. | Visual-only telegraph hitboxes converting `damage: 0` into real hit damage. |
| `ATTACHED_MAGICAL_EFFECT` | Beams/auras/swarms tethered to caster origin or locked corridor (`BEAM_CORRIDOR`, `ORBIT_SWARM`). | Re-aiming after `AIM_LOCK` without fresh telegraph. |
| `WORLD_SPACE_AOE` | Expanding shockwaves/rings anchored to boss (`RADIAL_AOE`) matching elliptical ground telegraph 1:1. | Spawning extra untelegraphed outer projectiles beyond shockwave ring. |
| `GROUND_ERUPTION` | Targeted ground craters/traps (`TARGETED_ZONE`) with explicit pre-activation warmup warning matching all spawned circles/zones 1:1. | Telegraphing 1 circle when spawning 3 or 6 zones (`wobble.A06`, `honeybear.A06`). |
| `OVERHEAD_ATTACK` | Leaps/overhead slams (`LEAP_SLAM`, `OHK_CORRIDOR`) with end-cap-compensated lethal boundaries. | Capsule end-cap extending lethality `+40 px` past telegraph tip. |
| `TRANSFORMATION` | Self-buffs / form surges (`SELF_BUFF`) with non-deceptive aura footprints. | Instant unwarned minion damage upon spawn inside player hurtbox. |

### Visual-Only Telegraph Invariant
- Any telegraph shell created strictly to preview a projectile or zone arrival MUST set `damage: 0` and `visualOnly: true`.
- `spawnTelegraphHitbox` MUST use `cfg.damage ?? 20` (nullish coalescing, NEVER `cfg.damage || 20`) and `stepCombatFrame` MUST skip player damage when `hb.visualOnly || hb.damage <= 0`.

---

## 4. AAA Canvas2D Hero Avatar & Weapon Socket Contract (Sev & SevF)

### 4.1 14 Playable Forms
- `hero_sev_{base,sunfire,ice,swarm,tempest,void,werewolf}`
- `hero_sevf_{base,sunfire,ice,swarm,tempest,void,werewolf}`

### 4.2 Procedural-Over-Pack 7-State Animation Machine (`src/game/hero_avatar_rig.mjs`)
To achieve fluid AAA responsiveness without bloating `.kpack.json` packs or busting Chrome's 128-bitmap LRU cache:
- `idle`: subtle chest breathing (`sin(t) * 1.5 px`) + gentle cloak/stance pulse.
- `walk`: 6-phase stride cycle (`strideX`, vertical step lift `Math.abs(sin) * 3.2 px`, torso lean into velocity, alternating footplant dust particles).
- `dash`: directional squash/stretch (`scaleX/scaleY`) + 3-frame translucent silhouette afterimage ribbon.
- `attack_melee` / `attack_cast`: windup pullback -> peak extension slash/thrust -> tapered canvas weapon-swing arc ribbon.
- `hit_react`: crisp recoil tilt + white impact flash.
- `dead`: dedicated fallen ground silhouette + dropped equipped weapon beside corpse (replaces standing grayscale `idle` fallback).

### 4.3 Live 1-Neck + 2-Arm Equipment Sockets
- Reads `player.equipment.rightHand`, `player.equipment.leftHand`, and `player.equipment.neck`.
- Pre-renders equipped items from `item_art_engine.mjs` (`sharedItemIconAtlas`) at crisp icon resolution, rotates along player `aimAngle` + attack swing phase, and sorts Z-depth per `facingDir` via `HERO_SOCKET_LAYER_Z` (`back` before hero body, `front` after hero body).

---

## 5. Unique+ Item Silhouette & 2D/3D Item Forge Contract

### 5.1 Quantitative Silhouette Uniqueness Gate
- Every one of the **233 items** (171 Unique, 39 Set, 23 Mythic) across all 9 classes MUST be rendered onto a `64x64` binary alpha mask with **Aura OFF, Color OFF, Border OFF, Name OFF**.
- **Pass Criteria:**
  - `exactGeometryDuplicates === 0`
  - `sameClassPairsAtOrAbove080 === 0` (every pair within the same item class has Silhouette IoU `< 0.80`)
  - `incompleteSpellCount === 0`

### 5.2 2D-to-3D Item Forge Parameter Parity
- All 8 Item Forge controls (`shape`, `guard`, `handle`, `pommel`, `motif`, `material`, `accentMat`, `aura`) MUST trigger `rebuild3D: true` and map directly into the Three.js procedural geometry builder so 2D inventory icons, `SharedArtifactInspector` cards, ground drops, equipped arena weapons, and 3D Forge meshes share one authoritative silhouette definition.

---

## 6. Encounter Escalation Rules (Locked)
- **31 Mandatory Main Levels + 3 Optional Secret Levels = 34 Maximum.**
- **Levels 1–15 (Rotation 1):** 15 encounters from the 24 regular bosses (`A01–A05` unlocked).
- **Levels 16–30 (Rotation 2):** 15 encounters from the 24 regular bosses (`A01–A06` unlocked; max 1 appearance per rotation, max 2 across complete run).
- **Level 31:** Pip & Pop Twin Finale (`A01–A06` in NG; `A01–A07` in NG+).
- **NG+ (`ngPlus >= 1`):** `A07` OHK unlocked across bosses.
- **Secret Levels:** Pork King (`butcher_seal` / elite pig), Gatekeeper (5 Signs), Storm Sovereign (3 Stones).
