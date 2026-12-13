# KIZUNA — Living Sprite, Rig & Combat Design Canon

**Status:** Living Reference Document (distilled from Creator Audits through 2026-12-12)  
**Purpose:** Single actionable rulebook for every future boss, mob, rig, attack animation, and combat VFX in KIZUNA—ensuring every sprite obeys bullet-hell clarity, ARPG combat feel, roguelite fairness, anatomical truth, and KIZUNA's ASCII visual identity.

---

## 1. The 7 Immutable KIZUNA Design Laws

### Law 1 — ASCII Restraint Over Loud Vector Spectacle
- **DO:** Construct attack telegraphs, focus rings, weapon lances, and slipstream wakes out of crisp monospace ASCII glyphs (`=`, `-`, `#`, `>`, `:`, `.`, `~`, `(`, `)`) using restrained, desaturated palette tokens that harmonize with the boss's 3D baked ASCII body and arena corridor borders (benchmark: **Queen Vespa A07 muted dusty crimson** `#7f2b32` → `#b84a4f` → `#d48c8a`).
- **DON'T:** Drop oversized glowing vector polygons, bright white `#ffffff` laser cores, neon yellow shock-cones, solid red corridor washes, or heavy `shadowBlur` bloom halos on top of ASCII sprites. If an effect looks louder and smoother than the boss itself, it violates KIZUNA's style.

### Law 2 — Hitbox, Socket & Elevation Truth (Never Lie to the Player)
- **DO:** Lock the 3D attacking limb/weapon socket (`STINGER_TIP`, `WEAPON_TIP_R`, `HAND_CAST_L`) at the **exact elevation and corridor axis** where the 2D hitbox and telegraph live across every frame from windup through active release (benchmark: **Queen Vespa A07** staying at `cell Y = 85–89` from F02 through F13; **Vespa A06** locking all 3 thrusts onto one straight corridor through `@ PLAYER`).
- **DON'T:** Allow a charging weapon to curl 25–30 rows above its danger corridor, drift vertically off the player's plane, clip outside the frame boundary, or lose weapon segments mid-swing (the bug fixed on **Honey Bear A01**).

### Law 3 — Unmistakable Attack Silhouette & Cadence Separation
- **DO:** Make every one of a boss's 7 attacks (`A01–A07`) visually distinct within the first 2–4 frames of windup via silhouette, posture, limb lead, and physical arena movement (benchmark: **Honey Bear A01** rapid fury swipes vs **A03** dip-in-pot → forward arena dash → slow heavy uppercut; **Lina Reverse** 7/7 unique wing & dragon trajectories).
- **DON'T:** Reuse near-identical arm swings or neutral poses across multiple attack slots (`< 45%` mid-frame character difference is a red flag; `0%` is only valid for explicitly flagged TBD stubs).

### Law 4 — Strict Bullet-Hell Signal-to-Noise & Z-Order Hierarchy
- **DO:** Enforce strict layer separation on every frame:
  1. `Layer 1`: Arena Background
  2. `Layer 2`: Floor Telegraphs & Persistent Puddles (always **under** boss body and `@ PLAYER`)
  3. `Layer 6`: Physical 3D-Baked ASCII Boss Body
  4. `Layer 12`: Active Projectiles, Hitbox Arcs & Front Debris
  5. `Layer 15`: `@ PLAYER` Reference Marker
- **DO:** Cap decorative clutter ruthlessly (**Conductor** caps: halo ≤ 14px, staff ≤ 4.5, wake ≤ 8, qi ≤ 10; **Isoka**: -75% lightning with faint-to-strong precast ramp). Cut projectile trails cleanly the moment the final projectile exits.
- **DON'T:** Let ambient particles, floating rings, or decorative lightning compete with lethal projectile hitboxes or obscure the player marker.

### Law 5 — Explicit Roguelite Threat Taxonomy (Never Blur Player Verbs)
Every boss threat must clearly belong to **one** of four mutually exclusive classes so players instantly know whether to **dodge**, **swat**, **reposition**, or **side-dash**:

| Threat Class | Player Verb | Visual & Behavioral Contract | Canonical Benchmark |
| :--- | :--- | :--- | :--- |
| **1. Dodge-Only Bullet Pattern** | **Dodge** (unattackable) | Crisp geometric trajectory (radial ring, homing curve, spiral, staff wave); deals collision damage; cannot be swatted. | Queen Vespa `A01` (8-bee expanding radial homing ring); Conductor `A01–A03` |
| **2. Interactive 1-HP Suicide Minion** | **Attack / Swat OR Dodge** | Chases player; dies in **1 hit** (`[E]` or click) with clear kill feedback; dies on player collision while dealing damage (suicide-collision). | Queen Vespa `A05` (1-HP killer swarm); Honey Bear triangle bee swarm |
| **3. Persistent Zoning AoE** | **Reposition / Space** | Large, honest floor telegraph matching exact puddle/hazard radius (`2×` scale when intended as true arena denial) drawn strictly on Layer 2. | Honey Bear `A04` (`248px` scaled Honey Nova puddle); Conductor `A06` floor drums |
| **4. Fair OHK Corridor / Orb** | **Side-Dash / Step Clear** | Long, unmistakable lock-on windup (`~3.8s–5.5s`) + explicit `DASH SAFE` flanking lanes + decisive execution leading directly with the lethal limb/weapon. | Moonhowl `A07`, Queen Vespa `A07`, Isoka `A07`, Ronin `A07`, Brinebeard `A07` |

### Law 6 — 3D-to-2D Palette & Material Cohesion
- **DO:** Share exact color ramps between 3D baked ASCII materials and 2D Canvas projectiles/effects (benchmark: **Lina Reverse** 4-stop `wing_flame` `#e42a16` / `#ff7420` / `#ffd446` / `#fffcd0`; **Queen Vespa** strict amber/gold/ivory/obsidian/crimson with zero green or blue).
- **DO:** Verify readability with **Glow OFF** first, then allow subtle accents with Glow ON—never rely on neon bloom to make a silhouette or projectile visible.
- **DON'T:** Mix clashing off-palette hues or emissive candy colors onto grounded dark-fantasy/martial/insect bosses.

### Law 7 — Anatomical Rig & Silhouette Truth (Never Stretch a Wrong Skeleton)
- **DO:** Sculpt species-accurate and personality-accurate silhouettes—swept-back predatory hornet blades with branching chitin veins & pterostigma over friendly circles; front-vs-rear volumetric balance (e.g., Queen Vespa's strong front queen abdomen with -15% rear depth trim); iconic character traits (Lina's bare-foot Nezha Wind-Fire Wheels, Honey Bear's fierce fanged grizzly in Red Dragon Scale armor, Conductor's sad Phantom half-mask).
- **DO:** Match every creature to its native anatomical rig archetype (never use negative `scale.x = -1` mirroring on bones/groups—always mirror geometry vertices cleanly so normals and lighting stay valid).

---

## 2. Modular Rig Selection Guide

Use the native skeleton family that matches the boss or mob's locomotion and attack anatomy:

```text
┌───────────────────┬──────────────────────────────────────────────────────┐
│ Rig Family        │ Use When Designing...                                │
├───────────────────┼──────────────────────────────────────────────────────┤
│ Human / Biped     │ Swordsmen, casters, monarchs, duelist assassins,     │
│ (5 sub-builds)    │ armored brutes, or floating humanoid sovereigns.     │
├───────────────────┼──────────────────────────────────────────────────────┤
│ Quadruped         │ Wolves, bears on all fours, lions, hounds, or        │
│ (Savage Beast)    │ bounding terrestrial predators (Moonhowl archetype). │
├───────────────────┼──────────────────────────────────────────────────────┤
│ Flying Insect     │ Wasps, hornets, dragonflies, locusts, or winged      │
│ (4-Wing Hover)    │ hive monarchs with stinger-curl & dive-wing poses.   │
├───────────────────┼──────────────────────────────────────────────────────┤
│ Spider (8-Leg)    │ Arachnids, weavers, ambush stalkers with 8-leg       │
│                   │ stances, rear-abdomen web drops, and fang strikes.   │
├───────────────────┼──────────────────────────────────────────────────────┤
│ Ground Insect     │ Beetles, scarabs, armored mantises, centipedes, or   │
│                   │ low-slung carapace chargers with horn/pincer arcs.   │
└───────────────────┴──────────────────────────────────────────────────────┘
```

---

## 3. Pre-Bake & Sandbox Sign-Off Checklist (12 Gates)

Before marking any new or revised boss/sprite complete, verify every item:

1. **Silhouette Instant-Read:** Can you recognize the boss's species, personality, and weapon in 0.5s with Glow OFF?
2. **Front & Rear Volume Check:** Does the body look balanced in `S` (front), `E/W` (side), and `N` (rear) views without rear bloat or flat cardboard sides?
3. **Zero Clipping & Finite Rig:** Do all 8 directions × 16 frames stay inside the grid bounds with zero edge clipping and zero `NaN` or negative-scale transforms?
4. **7/7 Attack Distinctness:** Does every non-TBD attack differ cleanly in opening windup silhouette, weapon trajectory, and rhythm (`≥ 45%` mid-frame diff)?
5. **Weapon Mesh Continuity:** Is the entire weapon intact across every frame of every swipe, lunge, or swing (no disappearing shafts or detached heads)?
6. **Physical Commitment:** Do heavy melee strikes or dashes displace the boss physically in the arena with clear anticipation → active → recovery beats?
7. **Socket & Elevation Lock:** Does the 3D attack socket (`STINGER_TIP`, `WEAPON_TIP_R`, etc.) stay level with its 2D hitbox and corridor across the entire active window?
8. **Clear Threat Class:** Is every projectile unambiguously **Dodge-Only**, **1-HP Killable Suicide Minion**, **Layer-2 Zoning AoE**, or **Fair OHK**?
9. **Muted ASCII VFX Parity:** Are 2D projectiles, rings, and lances built from crisp ASCII glyphs in a restrained palette matching the boss and corridor borders (no loud neon vector lasers or excess `shadowBlur`)?
10. **Strict Z-Order:** Do all floor telegraphs, puddles, and drum zones draw strictly beneath Layer 6 (boss body) and Layer 15 (`@ PLAYER`)?
11. **Clutter Cutoff:** Do trailing wakes, notes, and sparks respect clutter caps and terminate cleanly once the active threat leaves the arena?
12. **Parity & Live Game Lock:** Are root and handoff export/sandbox mirrors byte-identical, and is `KIZUNA_Complete_Edition.html` untouched unless explicitly scheduled for live integration?
