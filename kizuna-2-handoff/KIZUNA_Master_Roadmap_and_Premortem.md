# KIZUNA: Master Completion Roadmap, Evolution Timeline & 10-Gap Animation Premortem

**Grounded in your chronological project history & latest standards:**
- **Latest Build Target:** [Copy of KizunaCleaned.zip](https://drive.google.com/file/d/1xsR3UwqirTsz5msEGkQhdcnSWEPFp4vt/view?usp=drivesdk) / [KizunaCleaned.zip](https://drive.google.com/file/d/1FKS1PiJg5hgKuccIZlt6gT2xsxYynJKG/view?usp=drivesdk) (Oct 23, 2026) + Projectile Origin \& Character-Driven Sprite Construction — Research Report (Oct 23, 2026)
- **Active Constitution & Causality Laws:** [kizuna standards (KIZUNA MASTER CONSTITUTION)](https://docs.google.com/document/d/1CULKn-oVEf3JW815rfurfKQkZ3T_5XkNzBvT4Ftt3ws/edit?usp=drivesdk&ouid=100424042025111876813) & [kizunaprompts (Causality & Item Directives)](https://docs.google.com/document/d/1SjydWU-l3huPcmDCHBtlCS8I2CJE-_VgHE4ajf8ZgEM/edit?usp=drivesdk&ouid=100424042025111876813) (Oct 21, 2026)
- **Historical Context & Engine Baseline:** [GEMINI-GAP-HANDOFF.md](https://drive.google.com/file/d/1fpUuKbGhIW-V0bXG08m25UaGcTV6czBz/view?usp=drivesdk), [Kizuna Codebase Analysis](https://docs.google.com/document/d/1o5nUaFhbNMtlPAp1hJX7F4Bnr4MPpyy2qlp4NghzXTI/edit?usp=drivesdk&ouid=100424042025111876813), and legacy [kizuna-CLEAN.txt](https://drive.google.com/file/d/1mDAtYrxldTTyGyvbi1iCYg7G_wIN71Jw/view?usp=drivesdk)
- **Authoritative Technical & Governance Pack (Oct 23, 2026):** `KYLE-MASTER-AI-HANDOFF-ACTIVE-v2026-10-23.6.md` (`sha256: 0c8a4b67...`), `KYLE-AI-GOVERNANCE-TOOLKIT-v2026-10-23.6.zip` (`sha256: ced789a4...`), `KIZUNA-GEMINI-FULL-TECHNICAL-HANDOFF.docx` (`sha256: 36dab723...`), `sprite-consistency-roadmap-20261023 (1).pdf` (`sha256: 7eefb5b1...`), `KIZUNA-FRIEND-VISION-AND-DEVELOPMENT-HANDOFF.docx` (`sha256: acf0e030...`), `Projectile Origin & Character-Driven Sprite Construction — Research Report.html` (`sha256: 022cb0ce...`), and `Sprite Consistency, Attack Causality & Canvas2D — Research.html` (`sha256: 79600f37...`)

## PART 1: HOW WE GOT HERE & THE ROADMAP TO FINISH KIZUNA

### 1A. The Evolution Timeline (Oct 15 → Oct 23, 2026)

| Date & Milestone | Core Artifact | What Landed & What Shifted |
| :--- | :--- | :--- |
| **Stage 1: Cartridge Engine Baseline**<br>*(Oct 15–20, 2026)* | [kizuna-CLEAN.txt](https://drive.google.com/file/d/1mDAtYrxldTTyGyvbi1iCYg7G_wIN71Jw/view?usp=drivesdk) & [GEMINI-GAP-HANDOFF.md](https://drive.google.com/file/d/1fpUuKbGhIW-V0bXG08m25UaGcTV6czBz/view?usp=drivesdk) | Established the 640×480 single-file HTML5 canvas, 26,230,411-byte cartridge cap (~1.01 MB headroom), `denseFlat(d)` tile-dedup sprite decoder, Web Audio `Snd` IIFE (12-voice cap, throttling, ducking), and **Lina Style** house law. Identified the three sticker failure modes: `FIRE_CORE` runtime crop drift, smooth shapes in a glyph world, and unanchored releases. |
| **Stage 2: The Master Constitution & World-Logic Shift**<br>*(Oct 20–21, 2026)* | [kizuna standards](https://docs.google.com/document/d/1CULKn-oVEf3JW815rfurfKQkZ3T_5XkNzBvT4Ftt3ws/edit?usp=drivesdk&ouid=100424042025111876813) & [kizunaprompts](https://www.google.com/search?q=https://docs.google.com/file/d/1SjydWU-l3huPcmDCHBtlCS8I2CJE-_VgHE4ajf8ZgEM/edit%3Fusp%3Ddrivesdk%26ouid%3D100424042025111876813) | Shifted the project goal from "prettier effects" to **"A World With Rules."** Codified the **Universal World-Logic Chain** (`SOURCE → MECHANISM → INSTRUMENT → RELEASE POINT → CONTACT → IMPACT`), the **10-Stage Visible Animation Chain** (`IDLE → INTENT → FORMATION → LOAD → AIM → RELEASE → PROPAGATION → CONTACT → IMPACT → RECOVERY`), Boss Behavioral Verbs (*Flare, Preserve, Divide, Deceive, Impact*), Item Instrument Law ("items perform spells, they do not proc"), and the strict **15 Stabilization Priorities**. |
| **Stage 3: KizunaCleaned & The 5-Link Origin Audit**<br>*(Oct 23, 2026 — Current)* | [Copy of KizunaCleaned.zip](https://drive.google.com/file/d/1xsR3UwqirTsz5msEGkQhdcnSWEPFp4vt/view?usp=drivesdk) & Projectile Origin Research Report | Synthesized 30 years of craft (Diablo II `ActionFlag`/`InitSteps`, Kazuko Shibuya's Pixel Remaster pose canvas leeway, Chrono Trigger joint movement, Slynyrd/Last Cloudia palette inheritance, Octopath/Clip Studio caster relighting) with Kizuna's **80% Character Motion / 20% Effect Rule**, the **Effects-Off Test**, and the **Silhouette Blackout Test**. |

### 1B. The 5-Gate Completion Roadmap (From Current State to Shipped Master)

| Gate | Priorities Covered | Core Deliverable & Architectural Objective | Origin & Sprite Audit Rules Enforced | Completion / Verification Gate |
| :--- | :--- | :--- | :--- | :--- |
| **Gate 1: Frame Survival & Symbol Hygiene** | **P1** (Black-Screen Watchdog)<br>**P2** (Duplicate Global Symbols)<br>**P8** (Update Phase Split)<br>**P9** (Guarded Draw Phases) | Decompose `update()` into 10 named phases and `draw()` into 8 `try/catch` + `ctx.save()/restore()` guarded phases (`World`, `Enemies`, `Player`, `Telegraphs`, `Projectiles`, `Effects`, `UI`, `Overlay`). Reset `setTransform(1,0,0,1,0,0)`, `globalAlpha=1`, `globalCompositeOperation='source-over'`, `imageSmoothingEnabled=false` at frame start. Split `sigHash` into `hashSpellId(str)` and `hashUnitFloat(seed)`. | Prevents mid-cast transform/alpha leaks (e.g., an unpopped `ctx.scale(-1,1)` or `globalAlpha=0.02` during a boss phase transition) from blinding the canvas while `Snd` keeps playing. | Controlled test exception names the exact failing phase, captures stack + entity counts on a retained HUD overlay, and recovers the next frame without a black screen. Zero duplicate global symbols. |
| **Gate 2: Truth Architecture & Byte Discipline** | **P3** (Canonical Casting Registry)<br>**P4** (Casting Engine Map)<br>**P5** (Machine-Checkable Manifests)<br>**P10** (Save Transactions) | Build `CAST_REGISTRY` and `BOSS_MANIFEST` / `ITEM_MANIFEST` as the single source of truth for all player, item, shield, and boss casts. Enforce transactional save promotion (`Candidate → Validate → Read-Back → Backup Main → Promote`). Enforce pre-build byte assertions against the `26,230,411` byte ceiling. | Replaces runtime crop drift (`FIRE_CORE`) with exact integer-cell coordinate stamps (`Math.round`), and replaces Frost Warden's generic base snowflake with its authoritative **crown-spike construct**. | `validateRegistry()` returns 0 orphaned casts, 0 missing release sockets, 0 base/runtime mismatches, and confirms total bytes stay strictly below `26,230,411`. |
| **Gate 3: Sev's Dual-Hand Socket & Item Instrument Engine** | **P7** (Shield & Item World Logic)<br>**Gap-Hunt §3** (Lina Style + Dual-Hand Tips + Dodge Gate) | Upgrade Sev's rig to an articulated procedural joint chain (`Feet → Hips → Torso → Shoulders → Independent L/R Hands → Item Tips`). Both hands track their equipped instruments independently toward the mouse with deadband clean mirroring (`\|dx\| > 4px`) while Sev moves at 100% speed. Implement the 9-stage Shield Lifecycle (`IDLE → REACT → ABSORB → LOAD → AIM → DISCHARGE → PROPAGATE → CONTACT → RECOVER`). | Enforces **Link 1 (ActionFlag release frame)**, **Link 2 (Item-tip socket spawn)**, **Link 3 (Kamehameha shrinking core sub-missile trail)**, **Link 4 (Lina glyph spark table + heat-ramp)**, and **Link 5 (InitSteps overlap + 3-frame caster hand/torso relight)**. | Every item and shield visibly changes state (`Idle → Charged → Loaded → Released → Cooling`) before a projectile exists. Dodge i-frames (`sfxDodge`) are taught via a contextual 1st-boss telegraph cue. |
| **Gate 4: First-Five Boss Native-Scale Validation** | **P6** (First 5 Bosses: *Pyre, Frost Warden, Moonhowl, Jester, Brinebeard*)<br>**P11** (Generated Codex) | Rebuild and validate the first 5 bosses around behavioral verbs (*Flare, Preserve, Divide, Deceive, Impact*) and procedural 80/20 joint chains rather than baked frame sequences. Build the **Native-Scale Isolation Inspector** (640×480 clean arena, UI clutter suppressed) to verify all 10 animation stages. | Enforces the **80/20 Character-Motion Rule**, the **Effects-Off Test**, the **Silhouette Blackout Test**, and the **Conservation Law** (e.g., Moonhowl's dark negative-space fracture gap equals the flying crescent projectile). | All 5 bosses score ≥9/10 across Identity, Ownership, Causality, Commitment, Mechanism Visibility, Conservation, Readability, and World Consistency at native 640×480 scale. |
| **Gate 5: Scale Throughput & Full 26-Boss Roster Rollout** | **P12** (Measured Profiling)<br>**P13** (Test Debt Restoration)<br>**P14** (Systems Audits)<br>**P15** (Next-Five Boss Batches) | Add 2D spatial hash grid culling + glyph-tier batching to lock 60 FPS at 300+ projectiles and 120 mobs. Stamp the remaining bosses in verified batches of 5 (*Ronin, Gatekeeper, Honeybear, Stormweaver, Boneking*, etc.) using shared procedural skeletons + unique shape/motion/audio stamps (0 frame-sequence byte bloat). | Guarantees that under 300-projectile bullet-hell load, sparkle pool saturation never drops boss **Contact/Release frames** or **Item State-Change cues**. | P95 frame time < 12ms at 300 projectiles + 120 mobs; all 10 automated test suites green; verified artifacts stored in two independent locations. |



### 1C. Sprite Consistency & Attack Causality Roadmap (`R1–R10` / `T1–T10`) & Verification Suite (`V1–V6`)

| Task ID | Milestone & Problem Solved | Engineering Contract (`Sprite Consistency & Attack Causality — Research`) | Verification Gate (`V1–V6`) | Status |
| :---: | :--- | :--- | :---: | :---: |
| **R1 / T1** | **Unified Transform + OBB Foundation** *(Solves Gap #3: Sprite & Hitbox Orientation Drift)* | Every entity carries one `{x, y, angle, cos, sin}` computed once per frame; renderer and ~82%-shrunken Oriented Bounding Box (OBB) consume the exact same transform. | **V2** *(Overlay ON/OFF screenshot pair; key `[H]`)* | **VERIFIED** |
| **R2 / T4** | **One-Shape Rule & 4-Axis SAT Hitboxes** *(Solves Gap #2: 36px Telegraph vs 15px `inShape` Mismatch)* | Telegraph draw, 4-axis Separating Axis Theorem (`satOverlap`) damage test, and Swept Blade Quad read the exact same shape object. | **V2** *(OBB + Swept Blade Quad overlay)* | **VERIFIED** |
| **R3 / T2** | **Paper2D Animation Data & Event Tables** *(Solves Gap #8: Ad-Hoc Parallel Timer Desync)* | Normalised `t: 0..1` event tables (`pose:windup -> gatherStart -> permeate -> spawnSlash + hitboxOn -> hitboxOff -> finish`); damage/FX/audio fire strictly on frame events. | **V3** *(Event-log trace diff vs table)* | **VERIFIED** |
| **R4 / T2** | **Anatomical Sockets & Protected Repair 11 Fire Slash** *(Solves Gap #1: Detached Center Spawns)* | Inward gather particles die at `bladeBase`; palette ramp swaps base->tip over load frames; release fires from `tip` socket at peak extension (28–33% of move). | **V1** *(Release-frame socket capture)* | **VERIFIED** |
| **R5 / T5** | **Two-Point History Ribbon Trails** *(Solves Gap #5: Beading Dots & Framerate-Dependent Trails)* | Sample `{hx, hy, tx, ty, age}` per distance travelled (`> 4px`); render a two-layer tapered polygon strip (wide dark outer + narrow white-hot inner core) in one filled path. | **V5 & V6** *(30fps vs 60fps trail length within 10%)* | **VERIFIED** |
| **R6 / T7** | **Clarity Gate & Visual Priority Law** *(Solves Gap #6: Clutter, Terrain Speckling & Muddy Sprites)* | 1-bit silhouette test + `<= 3` shades per colour + coloured `selout` outlines + integer display scaling (`imageSmoothingEnabled = false`) + warm player torchlight; benchmarked on **#9 Vespa**. | **V4** *(Palette audit + 1x silhouette test)* | **VERIFIED** |
| **R7 / T6** | **Pokémon Gen-5 Procedural Motion Primitives** *(Solves Gap #7: Static Sticker Idle & Linear Motion)* | Penner easing curves (`easeOutCubic`, `easeInQuad`, `easeInOutQuad`), procedural sine sway/breathing scale (`y += sin(t*2.3)*2px`), and scripted lunge-and-return. | **V6** *(Before/After motion pair)* | **VERIFIED** |
| **R8 / T3** | **Offline Rotation Bakes & Thin-Grid Protection** *(Solves Gap #4: Runtime `ctx.rotate()` Shimmer)* | Hard ban on runtime `ctx.rotate()` for dense/thin grids (`10x8` Gatekeeper & Hollow Warden use flip + smear only); 16-angle offline RotSprite/CleanEdge bakes for turrets (`#13 Dreadnought`). | **V6** *(Angle-sweep & silhouette check)* | **VERIFIED** |
| **R9 / T9** | **Performance Sweep & 26.23 MB Cartridge Cap** *(Solves Gap #10: 82% Sprite Consts Cap & `shadowBlur`)* | Zero `shadowBlur`, pre-rendered offscreen torchlight (`TORCH_CANVAS`), integer draw coords, 32px spatial hash, and palette-locked procedural rigs well under `26,230,411 B`. | **V5** *(300-projectile stress test @ 60 FPS)* | **VERIFIED** |
| **R10 / T8** | **Canonical 23-Boss Wave 1–31 Rollout (Pip & Pop Finale)** *(Solves Roster & Ownership Drift)* | Full causal chain rolled out across all **23 normal-rotation bosses ending with Coupled Pip & Pop at Wave 31** (+ Wave 32 Space Invaders tribute & 3 classified special definitions). | **V1–V6 + Ledger** | **VERIFIED** |

## PART 2: ANIMATION & VISUAL OWNERSHIP PREMORTEM
### "How We Can Mess Up the Animations" — 10 Brutal Gaps, Worst-Case Scenarios, Ranked Options, Verdicts & Implemented Solutions

Before touching a single boss or item animation, we run a **Premortem**: assuming six months from now KIZUNA's animations still feel like "MS Paint stickers sliding over idle sprites" or break the game in production, **how did we mess it up?**

Below are the **10 specific animation, origin, and engine gaps** discovered across your Drive files and the `Projectile Origin Research Report`, ordered from harshest to most insidious, complete with the exact code implementations used to solve them in the completed build.

### GAP 1: Un-Guarded Procedural Transform & Alpha Leaks Cause the Silent Black-Screen Death
- **GAP:** A single unpopped `ctx.save()`, `NaN` procedural joint angle, or leaked `globalAlpha` / `globalCompositeOperation` inside a boss windup or particle draw path silently corrupts or kills the entire Canvas2D render loop while Web Audio music keeps playing.
- **WHY IT HURTS:** Procedural code-side animation (`translate`, `rotate`, `scale`, `globalAlpha`) is our substitute for byte-heavy frame sequences, which means every cast mutates global Canvas2D state dozens of times per frame.
- **WORST-CASE SCENARIO:** Twenty minutes into a New Game++ run, a boss transitions to Phase 2 while a charge telegraph is mid-squash; `target.x` is `undefined`, `Math.atan2` yields `NaN`, `ctx.rotate(NaN)` or an uncaught draw throw aborts `loop()` before the next `requestAnimationFrame` or leaves `globalAlpha = 0`, resulting in the exact **black-screen soak bug** reported in §4.2 of the handoff brief.
- **3 Ranked Options:**
  1. **Decomposed 8-Phase Guarded Draw Pipeline + Frame-Start State Reset + Retained Crash HUD:** Reset `ctx.setTransform(1,0,0,1,0,0)`, `globalAlpha = 1`, `globalCompositeOperation = 'source-over'`, and `imageSmoothingEnabled = false` at the top of every frame; wrap each of the 8 draw phases (`World`, `Enemies`, `Player`, `Telegraphs`, `Projectiles`, `Effects`, `UI`, `Overlay`) in a `runDrawPhase(name, fn)` guard that enforces balanced `save()/restore()`, validates finite transforms, catches throws without killing `requestAnimationFrame`, and logs the exact phase/boss/attack to a toggleable diagnostic overlay.
     - *Benefits:* Eliminates silent black screens permanently; isolates any buggy boss/effect animation to a single frame and layer; costs < 1.8 KB of code.
     - *Cons:* Adds ~0.05ms of per-frame bookkeeping.
  2. **Global `try/catch` Around the Entire `draw()` Function Only:** Wrap the monolithic `draw()` call in a single `try/catch`.
     - *Benefits:* Trivial 5-line change.
     - *Cons:* If phase 2 (`Enemies`) throws or leaks a transform, `Player`, `Projectiles`, and `UI` still fail to draw for that frame, resulting in a flickering or half-black screen with no layer attribution.
  3. **Offscreen Canvas Per Layer:** Render each phase to its own offscreen `<canvas>` and composite them.
     - *Benefits:* Complete state isolation between layers.
     - *Cons:* 8× full-screen `drawImage` blits per frame destroys 60 FPS budget at 300+ projectiles.
- **VERDICT CARD:** **GREEN** — Adopt Option 1 immediately (Priority 1 + Priority 9).
- **IMPLEMENTED SOLUTION:**
```javascript
const DRAW_DIAG = {
  sessionId: 'KZN-' + Date.now().toString(36),
  frame: 0, lastUpdatePhase: 'init', lastDrawPhase: 'init',
  errors: [], maxErrors: 12,
  resetCanvasState(ctx) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1.0;
    ctx.globalCompositeOperation = 'source-over';
    ctx.imageSmoothingEnabled = false;
    if (ctx.filter !== undefined) ctx.filter = 'none';
  },
  runDrawPhase(ctx, phaseName, contextMeta, fn) {
    this.lastDrawPhase = phaseName;
    ctx.save();
    try {
      fn(ctx);
    } catch (err) {
      if (this.errors.length < this.maxErrors) {
        this.errors.push({
          frame: this.frame, ts: Date.now(), phase: phaseName,
          boss: contextMeta.bossId || 'none', attack: contextMeta.attackId || 'none',
          projCount: contextMeta.projCount || 0,
          msg: String(err && err.message || err)
        });
      }
    } finally {
      ctx.restore();
      this.resetCanvasState(ctx);
    }
  }
};
```

### GAP 2: Sub-Pixel Transforms & Runtime Crop Drift Destroy the Lina Glyph Grid ("The MS Paint Sticker Bug")
- **GAP:** Scaling, rotating, or procedurally cropping `DENSE_*` sprites with fractional floats (`scale(1.13)`, `x + 0.5`) or unverified runtime crop math (`FIRE_CORE`) turns crisp ASCII glyph cells into blurry, off-grid stickers.
- **WHY IT HURTS:** In a dense ASCII world where sprites are baked from character cells (`@`, `#`, `%`, `*`, `+`, `.`), any non-integer coordinate or fractional scale breaks the cell grid and drops the **Lina Style** rule (brightest 25% lifted toward white, 1-step denser glyphs, flat tints only).
- **WORST-CASE SCENARIO:** We build a 5-stage charge orb and shrinking Kamehameha trail using `ctx.scale(chargePct, chargePct)` and `ctx.arc()` gradients; the orb looks like a smooth Flash vector circle pasted on top of Sev's crisp ASCII robe, and runtime `FIRE_CORE` crops miss the white-hot center glyphs entirely.
- **3 Ranked Options:**
  1. **Stepped Integer-Cell Quantizer + Deterministic Lina Glyph Stamp Baker:** Quantize all procedural offsets to whole pixel/cell steps (`Math.round(x)`), replace smooth scaling with discrete **stepped whole-cell stamp tiers** (`TIER_0: 3×3`, `TIER_1: 5×5`, `TIER_2: 7×7` derived deterministically from the center of `FIRE_CORE`), cap white-hot cores at `12px` max diameter, and run every procedural particle through the Lina palette lift (lifting top 25% luminance toward `#FFF7ED` and stepping up glyph density `.` → `:` → `+` → `*` → `#` → `@`).
     - *Benefits:* 100% faithful to Kyle's Lina Style law; zero frame-sequence byte bloat; charge orb matches `FIRE_CORE` cell-for-cell.
     - *Cons:* Requires discrete step tables (3–4 tiers) instead of lazy `lerp` floats.
  2. **Runtime `getImageData` Pixel Shader on the Full 640×480 Canvas:** Run a post-process quantization pass over the entire canvas every frame.
     - *Benefits:* Catches every stray smooth shape automatically.
     - *Cons:* `getImageData`/`putImageData` at 640×480 on CPU drops frame rate below 20 FPS.
  3. **Hand-Bake All Charge Stages as Separate `DENSE_*` Consts Per Element:** Store 35 new full sprite grids in the source file.
     - *Benefits:* Exact hand-authored art.
     - *Cons:* Violates the cartridge rule ("Nothing may be stored twice; skeleton+stamp only what's new") and eats ~350 KB of headroom.
- **VERDICT CARD:** **GREEN** — Adopt Option 1.

### GAP 3: Timer-Driven Projectile Spawns Desync from the Release Pose ("The Floating Turret Bug")
- **GAP:** Spawning projectiles when `cooldown <= 0` rather than when the caster's animation reaches its peak **Contact / Release Frame** (`ActionFlag`) makes every character and boss read as a static turret with an unrelated wiggle animation.
- **WHY IT HURTS:** As proven by Diablo II's `AnimData.d2` `ActionFlag` and `MonSeq.txt` event `2` ("Do Missile attack"), the human eye only believes a projectile was created by a body if the projectile is born on the **exact frame** the arm reaches full extension or the jaw snaps open—with a brief hold (`2 frames` / ~33ms, per *Hyper Light Drifter*) on the release pose.
- **WORST-CASE SCENARIO:** We add procedural windup animations to all 26 bosses, but leave bullet spawning on a parallel frame-counter timer (`if (boss.timer % 60 === 0) fire()`). Under NG+ speed knobs (`SLICE C: NG SPEED / TELEGRAPH KNOBS`), the animation speed scales differently from the cooldown timer: Pyre swings his sword 8 frames *after* the fireball has already left his chest.
- **3 Ranked Options:**
  1. **Normalized Animation Phase Clock (`animPhase 0..1`) with Declarative `ActionFlag` Release Gate & 2-Frame Release Hold:** Drive both pose kinematics and projectile emission from a single normalized sequence progression. A cast transitions through `IDLE (0.00–0.12) → INTENT (0.12–0.24) → FORMATION (0.24–0.44) → LOAD (0.44–0.60) → AIM (0.60–0.72) → RELEASE (0.72, 2f hold) → PROPAGATION (0.72–0.82) → CONTACT (0.82–0.88) → IMPACT (0.88–0.94) → RECOVERY (0.94–1.00)`. The projectile **cannot** instantiate unless the state machine crosses `actionFlagFrame = 0.72`, firing once via `releasedThisCycle = true`.
     - *Benefits:* Impossible for damage/projectile to fire before or after the release pose; NG+ telegraph knobs stay 100% locked.
     - *Cons:* Requires routing all bespoke boss casts through the phase clock gate.
  2. **Hardcoded Frame Delay After Trigger:** Delay projectile spawn by a fixed number of frames after starting an animation.
     - *Benefits:* Easy to bolt onto existing timers.
     - *Cons:* Breaks immediately when NG+ speed multipliers, freeze slows, or hit-stop frames alter playback speed.
  3. **Spawn Immediately on Cooldown, Play Recoil Animation After:** Treat the animation purely as muzzle recoil.
     - *Benefits:* Zero telegraph latency.
     - *Cons:* Violates Kizuna's **Causality Law** and **Commitment Law**.
- **VERDICT CARD:** **GREEN** — Adopt Option 1 across all boss attacks, signature casts, and item discharges.

### GAP 4: Center-Origin Spawning & Missing `InitSteps` Overlap Break Anatomical Socket Continuity
- **GAP:** Spawning projectiles at `(entity.x, entity.y)` or without 1–2 frames of socket attachment (`InitSteps`) creates a visible dead gap between the instrument tip and the newborn projectile while Sev or a boss is moving.
- **WHY IT HURTS:** In Kizuna, Sev **never roots or slows while charging or casting** (§5 RED rule: *"charge that slows/roots the player — Kyle ruled: keep moving"*). If Sev is strafing at full speed while firing from his left or right hand item tip, a projectile spawned in world space on frame 0 immediately lags behind his moving hand by 6–12 pixels on frame 1.
- **WORST-CASE SCENARIO:** Sev equips dual wands and strafes perpendicular to a boss while charging a Kamehameha-style signature volley; the charge orb floats behind his elbow, the projectile pops in 10px away from the wand tip, and drop-skill charges spawn inside his torso instead of in front of him toward the mouse.
- **3 Ranked Options:**
  1. **Dual-Hand Independent Socket Rig + `InitSteps` Attached Birth (2 Frames) + Shrinking Core Sub-Missile Trail:** Give Sev independent `leftItem.socketX/Y` and `rightItem.socketX/Y` world coordinates computed from his facing mirror (`dx > 4 ? 1 : dx < -4 ? -1 : lastFacing`), shoulder offset, arm extension, and equipped weapon length. During `FORMATION`/`LOAD`, the charge orb is parented strictly to the active hand's item tip (or `+32px` forward along the mouse vector for drop skills). On `RELEASE`, the newborn projectile uses **Diablo II `InitSteps` + Unreal `AnimNotifyState` logic**: for its first 2 frames (`initSteps = 2`), its origin stays anchored to the moving item tip while its head extends along the aim vector, laying down a shrinking **Kamehameha core sub-missile trail** from the tip outward.
     - *Benefits:* Even at 100% strafe speed, the projectile is physically born touching the exact item tip in the casting hand.
     - *Cons:* Requires computing socket transforms in `updateEquipmentPhase` before `updateCastingPhase` and `updateProjectilePhase`.
  2. **Root Sev for 3 Frames on Release:** Briefly freeze player velocity during the release frame.
     - *Benefits:* Keeps world-space spawn aligned with the hand.
     - *Cons:* Explicitly **RED-vetoed** by Kyle ("keep moving").
  3. **Add Player Velocity to Bullet Velocity:** Inherit momentum.
     - *Benefits:* Bullet moves with player initially.
     - *Cons:* Ruins aim accuracy toward the mouse cursor when strafing.
- **VERDICT CARD:** **GREEN** — Adopt Option 1.

### GAP 5: The "0/80" Idle-Sprite Trap — Violating the 80/20 Character-Motion Rule
- **GAP:** Relying on flashy rings and particles (80% effect) while the boss or player sprite barely moves (20% or 0% body motion) violates the **80% Character Motion / 20% Effect Rule** and fails the **Effects-Off Test**.
- **WHY IT HURTS:** The Research Report (§6) and `kizunaprompts` prove that believability comes from the kinetic chain: `Character Intent → Feet plant → Hips rotate → Torso twists → Shoulder leads → Arm extends → Instrument discharges`. Yet we cannot bake 6-frame hand-drawn sprite sheets for 26 bosses without blowing the 1.01 MB byte headroom.
- **WORST-CASE SCENARIO:** To save bytes, we keep each boss as a single static `DENSE_*` block and just spawn bigger ASCII rings around it. Turn off particles (the Effects-Off Test), and the player cannot tell whether a boss is idle, charging, aiming, or recovering—every boss fails the **Commitment Test** and **One-Second Readability Test**.
- **3 Ranked Options:**
  1. **Zero-Byte Procedural 5-Part Articulated Sub-Slice Rig (`Feet / Torso / Head / Arms / Instrument`) Over Existing `DENSE` Sprites:** Drive anatomical sub-grids through a procedural kinetic chain per verb (*Flare, Preserve, Divide, Deceive, Impact*): feet plant, torso leans back `+8px` during `INTENT/FORMATION` and lunges `-12px` forward on `RELEASE`, shoulder lifts, and the instrument extends `+26px` toward the target, paired with live **Effects-Off** and **Silhouette Blackout** inspector toggles.
     - *Benefits:* Achieves true 80% character motion and distinct silhouettes for Idle / Windup / Load / Release / Recovery at **zero extra sprite-sheet bytes**.
     - *Cons:* Requires defining clean anatomical region offsets per boss archetype.
  2. **Bake 5 Full `DENSE_*` Animation Frames Per Boss:** Store full-frame ASCII art for every pose.
     - *Benefits:* Traditional frame-by-frame animation.
     - *Cons:* **RED-vetoed** (§2 & §5: frame sequences cost ~3.5 MB, exceeding the 26.23 MB cap).
  3. **Whole-Sprite Affine Skew/Squash Only:** Apply a single `scaleX/scaleY` to the whole boss rectangle.
     - *Benefits:* 10 lines of code.
     - *Cons:* A wobbling rectangle cannot point a sword tip, deal a card from a hand, or haul an anchor.
- **VERDICT CARD:** **GREEN** — Adopt Option 1.

### GAP 6: Broken Conservation & State-Change Laws ("Charge → Flash → Unrelated Object Appears")
- **GAP:** Many casts show a generic gather effect, flash, and then spawn an unrelated projectile while the boss or instrument sprite remains visually unchanged—violating both the **State-Change Law** and the **Conservation Law**.
- **WHY IT HURTS:** Players understand *transformation* better than raw motion (`kizunaprompts` Rule 14 & 15). When **Moonhowl** fires a moon crescent while his main moon sprite stays 100% whole, or **Frost Warden** grows a crystal crown but fires a generic base snowflake (`kizuna standards` Priority 5), or **Pyre** gathers fire that teleports to his torso instead of loading his blade, the player's eye loses track of the object.
- **WORST-CASE SCENARIO:** During native-scale playtesting, players cannot tell *what* is dangerous or *when* a boss is loaded vs. cooling down because empty blades look identical to loaded blades, blank cards look identical to charged cards, and Moonhowl duplicates mass out of thin air.
- **3 Ranked Options:**
  1. **Conservation-Linked State-Machine Stamps (`EMPTY → CHARGING → LOADED → DEPLETED/MISSING → COOLING`):** Bind projectile creation directly to a visible state mutation on the instrument/source:
     - **Moonhowl (*Divide*):** On `LOAD/RELEASE`, carve a `14×10px` dark negative-space fracture notch out of Moonhowl's upper crescent that survives at 640×480 native scale; the exact missing crescent segment detaches and flies as the projectile until regenerated in `RECOVERY`.
     - **Pyre (*Flare*):** Rising embers collapse into the Great Iron Blade, shifting blade glyphs from dull iron (`- + =`) to white-hot Lina solar fire (`@ # =`), then draining back to iron on the exact frame the flare leaves the sword tip.
     - **Frost Warden (*Preserve*):** Replace the base snowflake override conflict with the authoritative **staggered 3-step Crown-Spike Construct** (`Mist → Facets → Crown Lance`); on `RELEASE`, the central apex spike detaches and leaves a visible gap in the crown while in flight.
     - **Jester (*Deceive*):** Hand charge transfers into a visible **Blank Card** (`|...|`), flipping its glyph state to a **Charged Trick Card** (`|@@@|`) before edge-first release.
     - **Brinebeard (*Impact*):** Heavy dredge anchor is visibly held on his shoulder during `LOAD/AIM`, disappears from his shoulder on `RELEASE`, and remains tethered to his hand socket via taut ASCII chain links (`o`).
     - *Benefits:* Satisfies Priority 5 and Priority 6 native-scale checks 100%; zero conservation breaks.
     - *Cons:* Requires per-boss instrument state rendering in `drawBossArticulatedRig`.
  2. **Add Bigger Muzzle Flashes at Release to Hide the Transition:** Mask the handoff with a bright burst.
     - *Benefits:* Hides the seam in 1 line of code.
     - *Cons:* Explicitly forbidden by `kizunaprompts` Rule 15 (*"Bad: Charge → Flash → New Unrelated Object Appears"*).
  3. **Text Labels Above Bosses ("CHARGING!", "LOADED!"):** Print state words over the boss.
     - *Benefits:* Clear information.
     - *Cons:* Violates "Show, don't imply" and adds UI clutter.
- **VERDICT CARD:** **GREEN** — Adopt Option 1.

### GAP 7: Unidirectional Lighting & Foreign Effect Palettes ("The Blue Fireball on a Red Caster Bug")
- **GAP:** Projectiles and charge effects that do not inherit their caster's palette ramp—and fail to **re-light the caster's hand and torso** for 1–3 frames upon release—look like foreign overlays sitting on a separate render layer.
- **WHY IT HURTS:** The Research Report (§4, Slynyrd / Clip Studio / Octopath Traveler / Diablo's Cold Touch) proves that origin believability is **bidirectional**: not only must the projectile inherit the caster's palette family, but the newborn spell must cast its light *back onto the body part that created it* during windup and for 1–3 frames after release.
- **WORST-CASE SCENARIO:** Sev casts a Fire or Void signature spell or Pyre discharges his sword, and the bright `#FFF7ED` / `#EA580C` fireball illuminates nothing on the caster's hand, arm, or robe. The sprite stays flat-shaded while a glowing orb sits next to it, reading immediately as two unrelated layers.
- **3 Ranked Options:**
  1. **Bidirectional Caster Relight Pass (`relightTimer = 3..4 frames`) + Palette-Derived Heat-Ramp Lookup:** Every cast entry references its owner's 4-stop **Lina Heat Ramp** (`whiteHot`, `accent`, `mid`, `dark`). During `LOAD`, `RELEASE`, and for `3–4 frames` post-release, the casting socket projects a localized integer-stepped **Lina Cell Relight** onto the caster's adjacent hand, instrument, and torso cells—lifting their glyphs one step toward `whiteHot` (`#` → `@`) with zero smooth gradients.
     - *Benefits:* Instantly welds the effect to the body at the moment of birth; zero smooth gradients; zero byte bloat.
     - *Cons:* Requires passing `relight` boolean into `drawDenseGrid`.
  2. **Canvas `createRadialGradient` Point Lights Over Every Caster and Projectile:** Draw smooth additive radial gradients.
     - *Benefits:* Easy lighting effect.
     - *Cons:* Violates §1 & §3.2 of `GEMINI-GAP-HANDOFF.md` (*"No smooth gradients in the pixel world; flat tints only"*) and tanks Canvas2D performance at 300 projectiles.
  3. **Ignore Caster Relighting and Rely Only on Matching Projectile Hue:** Match projectile color to unit color without relighting the body.
     - *Benefits:* Zero cost.
     - *Cons:* Leaves the caster's hand dark while holding a white-hot charge mass.
- **VERDICT CARD:** **GREEN** — Adopt Option 1.

### GAP 8: Invisible "Proc" Syndrome on Shields, Relics & Autocasts
- **GAP:** Shields, passive relics, and auto-weapons that roll a trigger or finish a cooldown in code and immediately spawn a projectile or ward effect make items feel like invisible math triggers ("my proc activated") instead of physical instruments ("my item did something").
- **WHY IT HURTS:** `kizuna standards` Priority 7 and the **Item Constitution** explicitly forbid cooldown completion or incoming hit rolls from bypassing the world chain.
- **WORST-CASE SCENARIO:** A player with equipped weapons and a shield enters a wave; spells fire from Sev's center torso every second with no visible instrument participation, turning combat into an unreadable particle soup.
- **3 Ranked Options:**
  1. **Shared `ItemActivation` State Object Enforcing the 9-Stage Instrument Lifecycle (`IDLE → REACT → ABSORB → LOAD → AIM → DISCHARGE → PROPAGATE → CONTACT → RECOVER`):** Unify gameplay execution and visual presentation in one state machine per equipped slot (`leftItem: Ember Shiv`, `rightItem: Frost Sigil`, `shield: Aegis Ward`). When an incoming boss projectile hits Sev's shield or an auto-weapon cycle triggers, the physical item on Sev's rig visibly steps through `REACT/ABSORB → LOAD (expands & brightens to #@@@#) → AIM → DISCHARGE (spell spawns at item.socketX/Y) → COOLING`.
     - *Benefits:* Fulfils Priority 7 Completion Gate 100%; players can visually identify which item activated, where energy gathered, where it aimed, and where it discharged.
     - *Cons:* Adds a short (~15f) causal windup between trigger and discharge.
  2. **Draw a Tiny Item Icon Popup Over Sev's Head When a Proc Fires:** Keep instant proc spawning, but float an icon badge.
     - *Benefits:* Tells the player which item proc'd.
     - *Cons:* Still reads as a UI notification rather than a physical instrument in the world.
  3. **Remove Autocasts and Shield Counter-Spells Entirely:** Make all items passive stat sticks.
     - *Benefits:* No proc problem.
     - *Cons:* Destroys Slice C (`AUTO-WEAPONS`) and item identity.
- **VERDICT CARD:** **GREEN** — Adopt Option 1.

### GAP 9: Sparkle Pool Saturation & O(N×M) Draw/Collision Churn at 300+ Projectiles Starves Critical Telegraphs
- **GAP:** In 300-projectile, 120-mob scenes, ambient/hit sparkles saturate the fixed particle pool and unbatched per-projectile draw calls drop frame rates, causing boss **Release-Point flashes** and **Contact frames** to be dropped or hidden under clutter.
- **WHY IT HURTS:** Kizuna's **Mechanism Visibility Law** and **Contact Law** rely on the player seeing a 1–3 frame discharge at the sword tip, card edge, or anchor release. If the particle pool is 100% full of minor hit sparks from auto-weapons, the boss's critical `FORMATION` and `CONTACT` glyphs are silently dropped.
- **WORST-CASE SCENARIO:** During a dense wave with 300 projectiles, the sparkle pool hits capacity; Brinebeard hauls and releases his anchor, but the release flash and dodge telegraph cue are culled by pool exhaustion while main-thread FPS dips below 30 FPS.
- **3 Ranked Options:**
  1. **3-Tier Priority Particle Pool (Mirroring `Snd` Audio Discipline) + 32×32px 2D Spatial Hash Grid:** Apply the exact same bullet-hell discipline to visuals that `Snd` uses for Web Audio:
     - **Tier 0 (`particlesT0`, 140 slots — Protected Causal Reserve):** Reserved exclusively for Boss/Item `FORMATION`, `LOAD`, `RELEASE/CONTACT` bursts, and Dodge i-frame trails. Never shed by hit clutter.
     - **Tier 1 (`particlesT1`, 180 slots):** Sub-missile trails.
     - **Tier 2 (`particlesT2`, 80 slots):** Cosmetic hit sparks, spatially throttled to max 1 burst per `32×32px` cell per `55ms`.
     - Pair with a **32×32px 2D Spatial Hash Grid** (`rebuildSpatialGrid()`) for O(1) spatial cell tracking.
     - *Benefits:* Locks 60 FPS at 300+ projectiles; guarantees Boss/Item causal chains can **never** be starved by minor hit sparks.
     - *Cons:* ~1.5 KB of spatial grid + tier logic.
  2. **Increase Particle Pool Cap from 400 to 5,000:** Allow unlimited particles.
     - *Benefits:* Never drops a particle.
     - *Cons:* Guarantees main-thread freeze and complete visual whiteout.
  3. **Global Hard Cap of 100 Projectiles:** Stop spawning anything once total hits 100.
     - *Benefits:* Fast frame times.
     - *Cons:* Breaks bullet-hell density.
- **VERDICT CARD:** **BLUE / GREEN** — Adopt Option 1.

### GAP 10: Duplicate `sigHash` Collision & Base/Runtime Manifest Drift Corrupt Deterministic Casts
- **GAP:** Two incompatible global functions share the name `sigHash` (one hashing string IDs, one generating a deterministic `0..1` float from a numeric seed), while boss/item definitions split their identity across base tables and runtime overrides (e.g., Frost Warden's base snowflake vs. runtime crown-spike).
- **WHY IT HURTS:** In a single-file script, hoisting silently overwrites the first `sigHash` with the second, feeding `NaN` or wrong types into deterministic boss bark selection and signature spell lookup. Meanwhile, base/runtime splits cause the Codex, Boss Cards, and gameplay to disagree.
- **WORST-CASE SCENARIO:** An edit calls `sigHash('sigFireVolley')` expecting a 32-bit integer hash, receives a `0..1` float, indexes `undefined` in the spell table, and triggers a silent cast failure—while the Codex tells the player Frost Warden fires snowflakes when the arena boss fires crown spikes.
- **3 Ranked Options:**
  1. **Split to `hashSpellId(str)` and `hashUnitFloat(seed)` + Unified Authoritative `CAST_REGISTRY` & `BOSS_MANIFEST`:** Rename every call site according to strict input/output contracts (`hashSpellId(text) -> uint32`, `hashUnitFloat(seed) -> float [0, 1)`), run a boot-time regression assertion (`HASH_REGRESSION_OK`), and drive runtime behavior, Codex entries, and Native-Scale Inspector cards from one unified `BOSS_MANIFEST` and `CAST_REGISTRY`.
     - *Benefits:* Satisfies Priority 2, Priority 3, Priority 5, and Priority 11 in one clean sweep; zero runtime/doc drift.
     - *Cons:* Requires auditing all call sites of `sigHash`.
  2. **Overload `sigHash(val)` with `typeof` Branching:** Keep one function name that branches on argument type.
     - *Benefits:* Doesn't require renaming call sites.
     - *Cons:* Fails when a numeric ID is passed as a string; violates Priority 2.
  3. **Leave `sigHash` Alone and Patch Only Broken Callers:** Fix bugs one by one.
     - *Benefits:* Zero upfront refactor.
     - *Cons:* Leaves a live landmine in global scope.
- **VERDICT CARD:** **GREEN** — Adopt Option 1.

## PART 3: TOP 10 HARSHEST-FIRST SUMMARY TABLE

| Rank | Gap Name | One-Sentence Harsh Diagnosis | Priority Link | Verdict | Status in Completed Build |
| :---: | :--- | :--- | :---: | :---: | :--- |
| **1** | **Un-Guarded Transform/Alpha Leaks (Black Screen)** | One unpopped `ctx.save()` or `NaN` procedural joint angle blinds the entire canvas while music plays on. | **P1, P8, P9** | **GREEN** | **VERIFIED** (8 guarded draw phases + frame-start reset + crash HUD) |
| **2** | **Sub-Pixel & Smooth-Shape Sticker Drift** | Fractional scaling and smooth circles inside a dense ASCII glyph world make spells look like MS Paint stickers. | **Handoff §3.1, §3.2** | **GREEN** | **VERIFIED** (Stepped integer cell tiers + Lina top-25% white lift) |
| **3** | **Timer-Driven Release Desync** | Spawning bullets on a cooldown timer instead of the `ActionFlag` pose peak turns bosses into static turrets. | **Origin Link 1, P6** | **GREEN** | **VERIFIED** (Normalized `0..1` phase clock + 2f release hold) |
| **4** | **Center-Origin & Missing `InitSteps` Gap** | Spawning projectiles at center-mass or without 2f socket overlap breaks hand-tip continuity while Sev strafes. | **Origin Link 2 & 3, §3.3** | **GREEN** | **VERIFIED** (Dual L/R hand item sockets + 2f `InitSteps` + Kamehameha trail) |
| **5** | **The 0/80 Idle-Sprite Trap** | Relying on 80% particle rings over a 0%-motion static sprite fails the Effects-Off and Commitment tests. | **Origin §6 (80/20 Rule)** | **GREEN** | **VERIFIED** (5-part procedural joint rig + Effects-Off & Silhouette modes) |
| **6** | **Conservation & State-Change Breaks** | Charging energy, flashing, and spawning an unrelated object while the source stays whole destroys world physics. | **P5, P6, Rules 14–15** | **GREEN** | **VERIFIED** (Moonhowl negative-space gap, Pyre blade load, Frost crown-spike) |
| **7** | **Unidirectional Lighting (No Caster Relight)** | A white-hot spell that fails to illuminate the hand and torso that cast it looks pasted onto a separate layer. | **Origin Link 4 & 5** | **GREEN** | **VERIFIED** (3-frame bidirectional Lina cell relight on active socket) |
| **8** | **Invisible "Proc" Syndrome on Shields/Items** | Executing shield or auto-weapon spells before the item visibly reacts, loads, and aims turns instruments into math procs. | **P7, Item Constitution** | **GREEN** | **VERIFIED** (9-stage `ItemActivation` lifecycle for shields & dual weapons) |
| **9** | **Sparkle Saturation & O(N×M) Draw Churn** | At 300+ bullets, cosmetic hit sparks starve boss release telegraphs and unbatched draw calls drop FPS below 60. | **P12, Handoff §4.3** | **BLUE/GREEN** | **VERIFIED** (3-tier priority particle reserve + 32px spatial hash + color batching) |
| **10** | **`sigHash` Collision & Manifest Drift** | Duplicate global `sigHash` contracts and base/runtime overrides corrupt deterministic casts and codex truth. | **P2, P3, P5, P11** | **GREEN** | **VERIFIED** (`hashSpellId` / `hashUnitFloat` split + unified `CAST_REGISTRY`) |

## PART 4: CANONICAL 23 BOSSES (WAVES 1–31, ENDING WITH PIP & POP AT WAVE 31) + 3 SPECIAL CODE DEFINITIONS

Per Kyle's authoritative boss-rotation and post-completion Start Screen architecture (`KIZUNA-GEMINI-FULL-TECHNICAL-HANDOFF.docx` §1, §9, §10, §11, §12 & `KIZUNA-FRIEND-VISION-AND-DEVELOPMENT-HANDOFF.docx` §3), the codebase contains **26 total boss definitions** governed by the following progression law:
1. **21 Solo Normal-Rotation Pool Bosses (`NORMAL_POOL_21`, Bosses 1–21) & `15/21 + 15/21` No-Repeat Halves:**
   - **Waves 1–15 (First Half — Pre-Veteran Reduced Attack Pool):** Samples **15 out of the 21 normal-rotation bosses (`15/21`) with ZERO repeats** inside Waves 1–15 (`6/21` bosses held out so no single half-run exhausts the roster).
   - **Waves 16–30 (Second Half — Veteran Threshold Full Attack Pool):** Re-opens the 21-boss pool and samples **15 out of the 21 normal-rotation bosses (`15/21`) with ZERO repeats** inside Waves 16–30 (`6/21` held out). Bosses unlock their **Full Veteran Attack List** (Pyre Angular Royal-Fire Seal lances, Moonhowl Pounce Sync arrival crescents, Brinebeard Boarding Spear vs. Dredge Anchor separation, and veteran secondary volleys).
2. **Wave 31 (The Finale — Bosses #22 & #23: Pip and Pop Coupled 3-Phase Encounter):** `15 waves + 15 waves + Wave 31 = 31 waves` (`21 pool bosses + Pip & Pop = 23 canonical bosses`).
3. **Post-Wave-31 Start Screen Unlock (`Replay Same Mode`, `Try NG+ Mode`, & Standalone `Space Invaders Secret Level` Button):** Defeating Pip & Pop at Wave 31 routes to the **Start Screen Modal (`#startScreenModal`)**, where the player can choose **Replay in Same Mode** or **Try NG+ Mode** (Full Veteran Attack Pools from Wave 1), and unlocks a **standalone `Space Invaders Secret Level` button right on the Start Screen** that is **not tied into the main 31-wave playthrough**.
4. **3 Non-Normal-Rotation Definitions in Code (`S1–S3`):** Classified in §10 as **Secret (`Pork King`)**, **Summoned/Secret (`Hollow Warden`, 10×8 thin grid)**, and **Compatibility/Dormant (`Crystal Warden`)**.

### Batch 1: The First Five Foundation Bosses (Bosses 1–5 • Waves 1–6)

| # | Wave | Boss Name & Canonical ID | Primary Verb | Checkpoint & Handoff Hardpoint (`KIZUNA-GEMINI-FULL-TECHNICAL-HANDOFF.docx`) | `SOURCE → MECHANISM → INSTRUMENT → RELEASE SOCKET` | Conservation & State-Change Law |
| :---: | :---: | :--- | :---: | :--- | :--- | :--- |
| **1** | **W1** | **Pyre, The Solar Blade** (`pyre`) | **FLARE** | **Protected Repair 11 Fire Slash (§4)** + **Fictional Angular Royal-Fire Seal (§9)** (replaces generic circle/heart language) | Royal-Fire Angular Seal → 30f Root→Tip Blade Permeate → Continuous Arm→Grip→Blade → **Sword Tip Socket (`tip`)** | One arm and one sword (zero duplicate weapon overlays); fire travels from body into blade root→tip and drains to dark iron on tip release. |
| **2** | **W2** | **Frost Warden** (`frost`) | **PRESERVE** | **Crystal Formation Checkpoint (§9):** Crystals converge, bridge, lock, and grow a lead shard beside the release hand | Converging Cryo Shards → Converge → Bridge → Lock → Lead Crown-Shard → **Release Hand Lead Shard Socket** | Three crystal facets bridge and lock beside the release hand; the central locked lead shard detaches as the projectile. |
| **3** | **W4** | **Moonhowl, Astral Carver** (`moonhowl`) | **DIVIDE** | **Pounce Sync + Full Moon Conservation + Pack Hunt + Moonlight/Lunar Howl Load (§9)** | Whole Astral Moon Body → Negative-Space Fracture & Arrival Sync → Severed Crescent Plate → **Upper Crescent Fracture Notch** | Whole moon opens a `14×10px` dark negative-space fracture notch at native scale; crescent danger triggers on physical pounce arrival. |
| **4** | **W5** | **The Court Jester** (`jester`) | **DECEIVE** | **Repair 12 Jester Card Ownership (§11):** Masks 1 baked orbiting card when runtime card separates to hand | 4-Card Orbiting Deck → Single Baked-Card Mask & Hand Transfer → Departing Runtime Trick Card → **Lead Hand Fingertips Socket** | Masks Card #0 from the 4-card orbit during windup/load so baked and runtime cards never double-draw; card charges crimson (`\|@@@\|`) in hand before aligning to trajectory. |
| **5** | **W6** | **Captain Brinebeard** (`brinebeard`) | **HEAVE ANCHOR** | **Spear & Anchor Separation (§12):** Distinct ownership chain for Anchor Drop vs. Sea Shanty | Abyssal Chain Tension → Two-Handed Anchor Haul & Weight Commit → Tethered Dredge Anchor → **Lead Hand Shackle Socket** | Anchor disappears from Brinebeard's shoulder on release without overlapping a baked spear, remaining linked by taut ASCII chain links (`o`). |

### Batch 2: Canonical Bosses 6–10 (Waves 7–13 • Cut, Tempo, Sticky, Clarity Gate #9 & Elastic Gel)

| # | Wave | Boss Name & Canonical ID | Primary Verb | Checkpoint & Handoff Hardpoint | `SOURCE → MECHANISM → INSTRUMENT → RELEASE SOCKET` | Conservation & State-Change Law |
| :---: | :---: | :--- | :---: | :--- | :--- | :--- |
| **6** | **W7** | **Ronin of the Severed Horizon** (`ronin`) | **CUT** | **Believable Cut Checkpoint (§9):** Narrow steel pressure cut aligned to trajectory; duplicate labels suppressed | Sheath Iaijutsu Tension → Crouch → Draw → Narrow Steel Cut → Sheathed Katana → **Scabbard Mouth Cut-Point** | Katana stays inside scabbard during `LOAD`, flashes out on `RELEASE` as a narrow steel pressure cut (`///`) leaving an empty sheath, and resheathes in `RECOVERY`. |
| **7** | **W9** | **The Grand Conductor** (`conductor`) | **ORCHESTRATE** | **Canonical Roster (§10):** Tempo baton downbeat gathers arc-sparks at tip and discharges chord wave | Harmonic Metronome Charge → 3-Beat Upbeat Gather → Downbeat Snap → Brass Tempo Baton → **Baton Tip Socket** | Baton tip gathers golden spark-notes on beats 1–3 (`*@@*`) and drains dark on the downbeat chord release. |
| **8** | **W10** | **Honeybear, Amber Sovereign** (`honeybear`) | **BIND (`STICKY`)** | **Canonical Roster (§10 & §14):** Uses meaningful owner label `STICKY` in offset world-label lane | Hive Cask Amber Drip → Viscous Claw Pull & Stretch → Amber Honey Strand → **Extended Claw Tip Socket** | Cask tilts to coat claws in golden `#@@@#` amber during `LOAD`, leaving dripping empty claws after snapping sticky globules. |
| **9** | **W12** | **Vespa, Hornet Matriarch** (`vespa`) | **STING (`R6 GATE`)** | **Roadmap R6 Clarity Gate Benchmark (#9 Vespa):** 1-bit silhouette test + `<=3` shades + `selout` outlines | Abdominal Venom Sac → Abdomen Coil & Base→Tip Venom Permeate → Chitin Barbed Stinger → **Stinger Apex Tip Socket** | Venom sac illuminates green-gold from base to stinger tip (`<<@@@@#===`) during `LOAD` and hollows dark on stinger release. |
| **10** | **W13** | **Wobble, Gelatinous Mass** (`wobble`) | **REBOUND** | **Roadmap R7 Motion Primitive Benchmark:** Volume-preserving squash (`1.15×0.85`) with Penner easing | Pressurized Hydro-Gel Body → Volume Squash (`1.15×0.85`) & Lobe Pinch → Pinched Gel Lobe → **Extended Membrane Pseudopod** | Wobble body squashes on `easeOutCubic` anticipation and loses one side-lobe while the pinched gel globule is in flight. |

### Batch 3: Canonical Bosses 11–15 (Waves 14–20 • Grimoire, Colossus, 16-Angle Turret, Star-Loom & Heritage)

| # | Wave | Boss Name & Canonical ID | Primary Verb | Checkpoint & Handoff Hardpoint | `SOURCE → MECHANISM → INSTRUMENT → RELEASE SOCKET` | Conservation & State-Change Law |
| :---: | :---: | :--- | :---: | :--- | :--- | :--- |
| **11** | **W14** | **The Silent Librarian** (`librarian`) | **INSCRIBE (`DACERD`)** | **Canonical Roster (§10 & §14):** Uses meaningful owner label `DACERD` in offset world-label lane | Inked Grimoire Pages → Page Flutter & Glyph Extraction → Open Astral Grimoire → **Floating Page Margin Socket** | Open tome pages glow with `@DACERD@` script during `LOAD`, then turn blank (`|......|`) the frame the rune-cards lift off the book. |
| **12** | **W16** | **Gargantua, Titan Colossus** (`gargantua`) | **CLEAVE** | **Canonical Roster (§10):** Two-handed overhead tremor slam fissuring a ground shockwave | Tectonic Body Mass → Two-Handed Overhead Lift & Ground Slam → Monolithic Pillar-Club → **Ground Slam Impact Locus** | Pillar-Club rises overhead during `LOAD` and embeds into the floor on `RELEASE` as tectonic stone blocks radiate outward. |
| **13** | **W17** | **Iron Dreadnought** (`dreadnought`) | **BROADSIDE (`R8 BAKE`)** | **Roadmap R8 Offline Rotation Benchmark:** 16 pre-rendered turret angles (`RotSprite`/`CleanEdge` at 4×) | Pressurized Breech Charge → 16-Angle Turret Lock & Breech Ram → Broadside Turret Cannon → **Turret Muzzle Socket** | Breech glows white-hot (`(@@@)===#`) during `LOAD`; barrel recoils `-8px` on `RELEASE` with muzzle flash and cools to dark iron. |
| **14** | **W19** | **Starweaver Celestia** (`starweaver`) | **WEAVE** | **Canonical Roster (§10) & Research §1:** Constellation-line anticipation reused in star-lance mesh | Orbital Astral Nodes → Constellation Line Threading → Celestial Star-Loom → **Constellation Focal Apex** | Constellation nodes connect with bright lines (`*--@--*`) during `LOAD/AIM` and collapse into the launched star-lance on release. |
| **15** | **W20** | **The Banana King** (`bananaking`) | **UNPEEL** | **Canonical Roster (§10 — Banana Blaster Heritage):** Unpeels golden crown-blade into boomerang arc | Golden Sovereign Crest → Crown Peel & Boomerang Snap → Golden Crescent Peel-Blade → **Royal Throwing Hand Socket** | Central golden crescent (`((@@@@))`) detaches from the Banana King's crown during flight and regrows during `RECOVERY`. |

### Batch 4: Canonical Bosses 16–20 (Waves 21–28 • Astrolabe, Confections, Briar Thicket, Abyssal Tide & Cartridge)

| # | Wave | Boss Name & Canonical ID | Primary Verb | Checkpoint & Handoff Hardpoint | `SOURCE → MECHANISM → INSTRUMENT → RELEASE SOCKET` | Conservation & State-Change Law |
| :---: | :---: | :--- | :---: | :--- | :--- | :--- |
| **16** | **W21** | **The Blind Oracle** (`oracle`) | **FORESEE** | **Canonical Roster (§10):** Aligns three brass astrolabe rings into a locked focal lens | Astral Sightlines → 3-Ring Astrolabe Alignment → Locked Prism Lens → **Prism Focal Aperture** | Three misaligned rings (`( ) ( )`) rotate into a single locked `((@))` focal lens on `AIM`, dimming to dark brass after discharge. |
| **17** | **W23** | **Sugar Witch Confectioner** (`sugarwitch`) | **CRYSTALLIZE** | **Canonical Roster (§10):** Swirls spun-glass candy staff to crystallize jagged sugar shards | Boiling Spun-Sugar Cauldron → Syrup Swirl & Glass Crystallization → Spun-Glass Confection Staff → **Candy Staff Crozier Tip** | Molten syrup gathers on the staff crozier and hardens into faceted `*#@@@#*` sugar-glass before detaching into a 5-shard fan. |
| **18** | **W25** | **Thorn Regent** (`thornregent`) | **LASH (`THORN PETAL`)** | **Canonical Roster (§10 & §14):** Uses meaningful owner label `THORN PETAL` | Royal Briar Sap Surge → Vine Extension & Thorn Lock → Royal Briar Vine Whip → **Vine Lash Tip Socket** | Briar whip grows from short bud (`~`) to full thorny (`~*#@@@#*~`) along the arm during `LOAD`, retracting on petal-barb release. |
| **19** | **W27** | **Abyssal Leviathan** (`leviathan`) | **SURGE** | **Canonical Roster (§10):** Swells abyssal water from base pool into a cresting wave wall | Abyssal Base Pool → Upward Tidal Swell & Crest → Cresting Wave Wall → **Tidal Jaw & Crest Apex** | Water pool at Leviathan's base drains upward into a tall cresting wall (`.~@@~.`) during `LOAD`, then collapses flat on surge. |
| **20** | **W28** | **Indie, Cartridge Architect** (`indie`) | **COMPILE** | **Canonical Roster (§10):** Assembles raw pixel-grid glyphs into retro hand-cannon | Raw Cartridge Glyph Grid → Frame-Buffer Assembly & Lock → Retro Cartridge Hand-Cannon → **Pixel Barrel Socket** | Floating ASCII glyph blocks (`[#@@@#]==`) condense into the hand-cannon breech before discharging an integer-locked 8-bit beam. |

### Batch 5: Canonical Bosses 21–23 (Wave 29 Gatekeeper + Wave 31 Finale: Pip & Pop Coupled Encounter!)

| # | Wave | Boss Name & Canonical ID | Primary Verb | Checkpoint & Handoff Hardpoint | `SOURCE → MECHANISM → INSTRUMENT → RELEASE SOCKET` | Conservation & State-Change Law |
| :---: | :---: | :--- | :---: | :--- | :--- | :--- |
| **21** | **W29** | **The Gatekeeper** (`gatekeeper`) | **CONSUME** | **Premortem #4 (`10×8` Thin Grid) & §10:** Never rotated at runtime; flip + smear only | Consumed Arena Matter → Inward Ring Collapse (Zero Runtime Rotate) → Void Ring Aperture → **Aperture Singularity Center** | Outer void torus shrinks into a dense white-hot core (`(@@@@)`) during `LOAD`, then hollows out (`(....)`) when the 8-ring fires. |
| **22** | **W31** | **Pip (Wave 31 Finale — Coupled Twin 1)** (`pip`) | **COUPLE & VOLLEY** | **Wave 31 Coupled Finale (§1 & §10):** Fights simultaneously with **Pop (#23)** across 3 coupled phases at Wave 31 | Shared Twin Kinetic Tether → 3-Phase Coupled Twin Relay (`Pip <-> Pop`) → Twin Solar-Paddle & Tether Core → **Pip & Pop Synchronized Dual Sockets** | Pip (`#@@PIP@@#`, top) and Pop (`#@@POP@@#`, bottom) spawn together at Wave 31 linked by a live kinetic tether; charge shuttles along the tether before synchronized twin release. |
| **23** | **W31** | **Pop (Wave 31 Finale — Coupled Twin 2)** (`pop`) | **RESONATE & LUNGE** | **Wave 31 Coupled Finale (§1 & §10):** Last bosses of the 23-boss progression at Wave 31; defeat unlocks **Wave 32 Space Invaders Tribute** | Coupled Twin Resonance Link → 3-Phase Coupled Twin Relay (`Pop <-> Pip`) → Twin Cryo-Paddle & Tether Core → **Pop & Pip Synchronized Dual Sockets** | Selecting either Pip (#22) or Pop (#23) spawns the full coupled pair at Wave 31; defeating them triggers the concise **Space Invaders Post-Completion Secret Tribute** (`[/MM\] [\@@/]`). |

### Batch 6: The 3 Non-Normal-Rotation Definitions in Code (§10: Secret / Summoned / Compatibility)

| Code ID | Classification (`§10`) | Boss Name & Canonical ID | Primary Verb | Handoff Hardpoint (`KIZUNA-GEMINI-FULL-TECHNICAL-HANDOFF.docx`) | `SOURCE → MECHANISM → INSTRUMENT → RELEASE SOCKET` | Conservation & State-Change Law |
| :---: | :---: | :--- | :---: | :--- | :--- | :--- |
| **S1** *(Def #24)* | **Secret Boss** *(Post-W31)* | **The Pork King ("OINK!")** (`porkking`) | **STAMPEDE** | **§7 & §10 Secret Boss:** Bespoke capture & test path verified; Cow-King homage | Royal Boar Fury (`sfxOink`) → Hoof Scrape & Tusk Lower → Gilded Boar Halberd → **Halberd Polearm Tip** | Crowned boar bellows `"OINK!"`, lowers gilded tusks, and hurls his royal halberd; polearm vanishes from his grip during flight. |
| **S2** *(Def #25)* | **Summoned / Secret** *(10×8 Thin Grid)* | **Hollow Warden** (`hollowwarden`) | **LANTERN WARD** | **Premortem #4 & §10:** `10×8` thin-grid art; never rotated at runtime (flip + smear only) | Hollow Soul-Lantern → Inward Wisp Condensation → Chained Iron Soul-Lantern → **Lantern Cage Core Socket** | `10×8` thin grid stays strictly axis-aligned (zero runtime rotation); lantern cage fills with `@@@` soul-fire before hollowing out on release. |
| **S3** *(Def #26)* | **Compatibility / Dormant** *(§10)* | **Crystal Warden** (`crystalwarden`) | **REFRACT** | **§10 Compatibility Status:** Completes the 26 raw definitions in code alongside the 23 normal-rotation bosses | Dormant Prism Lattice → Facet Refraction Alignment → Crystalline Monolith Core → **Central Prism Facet Socket** | Preserved in engine for compatibility inspection; prism facets shift from dormant (`\|:::\|`) to active glare (`\|@@@\|`) during `LOAD`. |

## PART 5: GOVERNANCE TOOLKIT VERIFICATION (`KYLE-MASTER-AI-HANDOFF v2026-10-23.6`) & CLAIM-TO-EVIDENCE LEDGER

### 5A. Filled Toolkit Verification Manifest (Section C5 / AE5)

- **Statement Grammar Classification:**
  - **ACCEPTED FACT `[verified]`:** Companion archive `KYLE-AI-GOVERNANCE-TOOLKIT-v2026-10-23.6.zip` (`ced789a48a4a3909a40d36127efa17bd683fe5ef6d2ca83bc3137e02a0826897`), its `.sha256` manifest, and canonical handoff `KYLE-MASTER-AI-HANDOFF-ACTIVE-v2026-10-23.6.md` (`0c8a4b67a0a476f19447a1c78e1245bb3a1cd1bf642606fb9404571d4a35f5ca`) were directly unpacked, verified against their `.sha256` files, and executed in this session.
  - **ACCEPTED FACT `[verified]`:** Technical handoff `KIZUNA-GEMINI-FULL-TECHNICAL-HANDOFF.docx` (`36dab7238c80d9bfdea0d23a8e4662b5dd3f4a74b26048fbdae3f18f9b77ef9d`), `sprite-consistency-roadmap-20261023 (1).pdf` (`7eefb5b1cba0a6b691a5372ae650bfd0cabcf66ec265c4529620465059683e8d`), and `Sprite Consistency, Attack Causality & Canvas2D — Research.html` (`79600f37950e81e7cb4a419f3bd359d4b0854378cbbb3daef5cac4864d27619c`) were hashed, inspected in full, and integrated into the engine and roadmap.
  - **CURRENT COMPLIANCE `[verified]`:** All 22 entries in `MANIFEST.json` match their exact SHA-256 and byte counts (`0 mismatches`), and all 17 unit tests in `tests/test_toolkit.py` pass (`Ran 17 tests in 0.032s — OK`).
  - **UNKNOWN `[unknown]`:** Host-level external scheduler (`~/workspace/token-efficiency-toolkit` cron/systemd definition) and live external provider billing meter state outside this sandbox remain `[recorded-implementation]` / `[unknown]` until host-level telemetry is attached; per Rule C2.2, live meter gate defaults to fail-closed `STOP` unless explicitly authorized by Kyle's active instruction.

```yaml
toolkit:
  source_path: project-tools/governance-toolkit/KYLE-AI-GOVERNANCE-TOOLKIT-v2026-10-23.6/toolkit/toolkit.py
  premortem_path: project-tools/governance-toolkit/KYLE-AI-GOVERNANCE-TOOLKIT-v2026-10-23.6/PREMORTEM.md
  version: 2026-10-23.6
  sha256: b634310da07657dd565c65a825bbe5f0ec436493a962dfd4502fbc859ea3b31d
  premortem_sha256: ebfbe0e99352b063566cdc1708569677568e60f90c2ed1d3a9c9b9bbf0fe74ed
  manifest_sha256: 3bffe088515b6521f86943d7046d9d825c6d147df2a20002ffdaf8a16f8f9491
  python_version: 3.11.2
  dependency_lock: Python standard library only (0 external packages)
  test_command: python3 -m unittest discover -s tests -v
  expected_exit_code: 0
  actual_exit_code: 0 (17/17 tests passed in 0.032s)
  fixtures_path: project-tools/governance-toolkit/KYLE-AI-GOVERNANCE-TOOLKIT-v2026-10-23.6/examples/
  output_schema_path: project-tools/governance-toolkit/KYLE-AI-GOVERNANCE-TOOLKIT-v2026-10-23.6/schemas/
  project_local_adapter: provider_adapters/kizuna_google_gemini.json (sha256: 055679274c35f3b8872be8fa2ffd7c0f3c2fe4fc01561da69bd269fe0b2db551)
  scheduler_definition: UNKNOWN_IN_SANDBOX (host cron/scheduler not mounted)
  latest_output_path: artifacts/file_generation/ttl=63d/intermediate/KIZUNA-GOVERNANCE-AUDIT-REPORT.json
  latest_verified_at: 2026-10-23T20:25:00-04:00
```

### 5B. Statistical & Mathematical Model Card Results on KIZUNA (Section 10 & C3)

| Model / Check | Input & Scope | Measured Output (`toolkit.py`) | Interpretation & Governance Rule |
| :--- | :--- | :--- | :--- |
| **Stratified Wilson 95% Interval & Rule-of-Three** (`stratified_audit`, `wilson_interval`) | 31 total casts in `CAST_REGISTRY` (5 Player/Item/Shield + **23 Canonical Bosses ending at Wave 31 Pip & Pop** + 3 Special Code Definitions), `31/31` structural passes | **All 31 Casts Wilson 95%:** `[0.8897, 1.0000]`<br>**31-Cast Rule-of-Three Upper Bound:** `0.096774` (`9.68%`)<br>**23-Canonical-Boss Rule-of-Three Upper Bound:** `0.130435` (`13.04%`) | Per Rule C2.8, zero observed failures in `n=23` canonical bosses (`n=31` total casts) is **never** reported as "zero defects"; its 95% Rule-of-Three upper defect bound is `3/23 = 13.04%` (`3/31 = 9.68%`) pending Kyle's cold visual playtest. |
| **Bayesian Multi-Prior Stopping** (`bayesian_certify`) | Recorded `9-pass / 1-fail` fixture vs. `23-pass / 0-fail` canonical boss structural pass (`threshold=0.95, confidence=0.95`) | **9-pass / 1-fail:** `certified: False` (`skeptical: 0.0031, neutral: 0.1019, trusting: 0.1354`)<br>**23-pass / 0-fail:** `certified: False` (`skeptical: 0.1386, neutral: 0.7080, trusting: 0.7365`) | Confirms `bayesian_certify` refuses certification under the skeptical `Beta(1,3)` prior until sufficient runtime playtest trials (`n >= 88` zero-failure trials) are logged. |
| **Entropy & Redundancy Analysis** (`entropy_report`) | `KIZUNA_Complete_Edition.html` (`14681` tokens) | **HTML:** `10.1950` bits/token, redundancy `0.7692` (`3389` unique tokens) | Advisory only (Rule C2.5); high bit-density confirms zero duplicate sprite-frame sequences were stored. |
| **Intent Coverage & Constraint Check** (`intent_coverage`, `constraint_compare`) | 10 requested Kizuna deliverables & 10 golden conformance cases (`en`, `ja`, `zh`, `fr`) | **Intent Coverage:** `1.0` (`10/10`, `0 missing`)<br>**Golden Conformance:** `10/10 PASS` across `en`, `ja`, `zh`, `fr` | Preserves modal strength (`必須`), negation (`不得删除`), exact IDs, and `UNKNOWN` propagation. |

### 5C. Master Claim-to-Evidence Ledger (Appendix 1 §8 / Appendix 2 §4)

| # | Claim | Evidence Class | Artifact Path | SHA-256 | Method / Command | Kyle's 2-Minute Check | Status |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **1** | Active Master Handoff `v2026-10-23.6` and Governance Toolkit ZIP (`v2026-10-23.6`) match their supplied `.sha256` manifest files byte-for-byte, and all 17 unit tests pass. | **E1 / E2** `[verified]` | `KYLE-MASTER-AI-HANDOFF-ACTIVE-v2026-10-23.6.md` & `KYLE-AI-GOVERNANCE-TOOLKIT-v2026-10-23.6.zip` | Handoff: `0c8a4b67a0a476f19447a1c78e1245bb3a1cd1bf642606fb9404571d4a35f5ca`<br>ZIP: `ced789a48a4a3909a40d36127efa17bd683fe5ef6d2ca83bc3137e02a0826897` | `python3 -m unittest discover -s tests -v` | Compare `.sha256` files and run unittest inside unpacked toolkit directory (`Ran 17 tests ... OK`). | **VERIFIED** |
| **2** | Newly supplied Kizuna technical & research files hashed, inspected, and integrated (`KIZUNA-GEMINI-FULL-TECHNICAL-HANDOFF.docx`, `sprite-consistency-roadmap-20261023 (1).pdf`, `Sprite Consistency, Attack Causality & Canvas2D — Research.html`). | **E1** `[verified]` | `KIZUNA-GEMINI-FULL-TECHNICAL-HANDOFF.docx` & `sprite-consistency-roadmap-20261023 (1).pdf` | DOCX: `36dab7238c80d9bfdea0d23a8e4662b5dd3f4a74b26048fbdae3f18f9b77ef9d`<br>PDF: `7eefb5b1cba0a6b691a5372ae650bfd0cabcf66ec265c4529620465059683e8d`<br>HTML: `79600f37950e81e7cb4a419f3bd359d4b0854378cbbb3daef5cac4864d27619c` | `sha256sum user_uploaded_files/ttl=63d/user_uploaded/*` | Verify SHA-256 digests and confirm R1–R10, V1–V6, Jester §11, and 23-boss Wave 31 rules in Part 1C & Part 4. | **VERIFIED** |
| **3** | Previous HTML builds preserved as rollback snapshots (`5-boss .prev` and `28-boss .v28.snapshot`) prior to the Canonical 23-Boss Wave 31 Pip & Pop update. | **E1** `[verified]` | `KIZUNA_Complete_Edition.html.prev` & `KIZUNA_Complete_Edition.html.v28.snapshot` | `.prev`: `6e63b1a59f9f3cd9958a1f1d7b920743cc73bda7ce366a7d93149b14ea6636aa`<br>`.v28`: `96088360502d71a0ea0b4810335595f6bed078ea8b0ff888e4a6002163bc7f3e` | `sha256sum artifacts/file_generation/ttl=63d/intermediate/KIZUNA_Complete_Edition.html*` | Diff or restore `.prev` / `.v28.snapshot` against current output HTML. | **VERIFIED** |
| **4** | Canonical 23-Boss (Waves 1–31 ending with Coupled Pip & Pop at Wave 31 + 3 Special + R1–R10 SAT OBB Hitboxes `[H]` & Two-Point Ribbon Trails) Playable HTML5 build passes `check_web_app.py --previous` with `0 errors, 0 warnings` (`170,043` bytes). | **E1 / E2 / E3** `[verified]` | `KIZUNA_Complete_Edition.html` | `49e5bcae556112bfe1247b818a372018f43d738ea30ac2f957825c1e16844a55` | `python3 skills/web-app-generation/scripts/check_web_app.py KIZUNA_Complete_Edition.html --previous KIZUNA_Complete_Edition.html.prev` | Open `KIZUNA_Complete_Edition.html`, click `W31:21-23` -> `22.PIP(W31)` or `23.POP(W31)` to see Pip & Pop fight together with their coupled tether, and press `[H]` for V2 SAT OBB hitboxes. | **VERIFIED** *(Visual feel awaits E5 cold playtest)* |
| **5** | Master Roadmap, R1–R10 / V1–V6 Suite, 10-Gap Premortem, Canonical 23-Boss Wave 31 Manifest & Governance Ledger compiled in both Markdown (`KIZUNA_Master_Roadmap_and_Premortem.md`) and print-ready PDF (`KIZUNA_Master_Roadmap_and_Premortem.pdf`). | **E1 / E2** `[verified]` | `KIZUNA_Master_Roadmap_and_Premortem.md` & `KIZUNA_Master_Roadmap_and_Premortem.pdf` | Pre-update `.v28`: `65401c75a5208cef4fce21c9a05812af7818b61d506aae03f1c6d285d916e9c7` | `python3 skills/pdf-processing/scripts/compile_and_render.py document.html KIZUNA_Master_Roadmap_and_Premortem.pdf` | Open the PDF and Markdown deliverables to verify all 23 Canonical Bosses ending with Pip & Pop at Wave 31, R1–R10, and the C5/C6 Governance Ledger. | **VERIFIED** |
