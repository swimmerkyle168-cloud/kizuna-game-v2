# Two-Tier Cinematics & Direction Standards (Anvil2D / KIZUNA)

> **Master Art Department Reference** — Codifies the separation between **Tier 1 (In-Engine Cutscenes)** and **Tier 2 (Fullscreen Pre-Rendered Cinema / Trailer Movies)**, cinematography craft laws drawn from *Diablo II*, *Warcraft III*, *Kojima*, and *Dota 2*, and the creator drop-in production specification for Anvil2D Studio.

---

## 1. Strict Two-Tier Separation (*Warcraft III* Principle)

KIZUNA enforces an unbreakable boundary between real-time world staging and landmark theatrical cinema:

| Dimension | Tier 1 — In-Engine Director (`cinematics_tutorial.mjs`) | Tier 2 — Fullscreen Cinema Player (`cinema_video_player.mjs`) |
|---|---|---|
| **Role** | Tactical story beats, character entrances, floor transitions, Citadel Arrival, boss intros/outros | Rare landmark movies: Launch Trailer, Opening Myth, Act Turning Points, Abyss Breach, Twins Finale |
| **Visual Language** | Live opaque, dark-rimmed KIZUNA actors & real 38° WebGL2 Micro-ASCII world — **zero static story slides** | Fullscreen pre-rendered `MP4` / `WebM` ("not the game anymore") with theatrical 2.39:1 / 16:9 framing |
| **Camera & Handoff** | Deterministic `cameraTrack` easing straight into Happi's live 38° orthographic gameplay camera (**zero snap cut**) | Fullscreen overlay above WebGL/Canvas2D + BGM ducking + 1–2 frame `flash_cut` / `ascii_dissolve` / `black_fade` bridge into Tier 1 or live control |
| **Persistence & Skip** | One-shot `cinematicsSeen` ledger in `save_codex.mjs`; replayable in Sandbox/Gallery; `[Enter/Esc]` instant safe handoff | Lazy-loaded via `assets/cinematics/cinematics_manifest.json`; graceful zero-error fallback to linked Tier 1 sequence when `PENDING_RENDER` or missing; unlocked in **Cinema Gallery** |

**Rule:** Never stretch a Tier 1 tactical scene into a 3-minute exposition dump, and never dilute Tier 2 rarity by using video playback for routine room/boss transitions.

---

## 2. Cinematography Craft Laws

### A. *Diablo II* — Act Bookends, Witness POV & Contrast Shock
- **Act Bookends:** Reserve Tier 2 movies for structural hinges (`opening_myth`, `act1_citadel_descent`, `act2_turning_point`, `act3_abyss_breach`, `finale_twins_outro`). Every act opens with weight and closes with consequence.
- **Vulnerable / Outsider Witness POV:** Frame mythic dread through a small, mortal, human-scaled presence (Happi standing at an immense breached doorway, a lone brass lantern beside a hairline ozone crack) rather than omniscient god-camera exposition.
- **High-Contrast Backlighting:** Anchor focal silhouettes against stark light-vs-shadow polarity (sunlit doorway vs deep interior void, charging cyan brazier halo rimming Happi's dark-inked cloak).
- **Environmental Contrast Transitions:** Drive emotional arcs through luminance and color temperature, not prose. Canonical Opening arc: **Sunlit Morning Orchard (`0.64` luma, `5200K`) -> Twilight Rift (`0.39`, `3600K`) -> Claustrophobic Chasm Descent (`0.25`, `2700K`) -> Vast Citadel Threshold (`0.20`, `3100K` with cyan brazier sparks)**.
- **Silence Before Impact:** Hold a `0.35–0.55 s` breath of near-silence and visual anticipation (charging brazier embers tightening, dust pausing) immediately before a portal ignition, chasm collapse, or boss strike.

### B. *Kojima* & *Dota 2* — Continuous Camera Handoffs & Eye-Level Staging
- **Seamless Kojima Handoff:** Every Tier 1 scene ends by smoothly converging `cameraTrack` (`handoffToLiveCam: 0 -> 1`, `zoom -> 1.00`, `blendToOrtho -> 1.00`) directly onto Happi's exact live gameplay camera while retracting the `2.39:1` letterbox bars and foreground arch occluders. Player movement resumes without a single black blink or camera snap.
- **Grounded Tactile Micro-Details First:** Show one physical human cue before the mythic reveal — Sahra's crimson ribbon snagged on a cracked stone sill, boot-prints stopping at a fissured edge, warm hearth smoke curling over a timber pavilion — so the world feels inhabited before the supernatural arrives.
- **Eye-Level Silhouette Staging (*Dota 2* Hero Discipline):** Keep actors opaque (`alpha >= 0.92` silhouette underlay + crisp `#03060a` 8-direction dark-ink rim) and strictly foot-locked (`groundContactShadow` at `z = 0`). Never let foreground glow or foliage swallow Happi's weapon, cloak, or facing direction.
- **Zero Exposition Lectures:** Captions in `dialogueTrack` are sparse, terse, and synced to visual beats (1–2 short lines max per shot). If the frame already shows the chasm opening, do not narrate "a chasm opened."

---

## 3. Tier 1 Four-Track Timeline Director Contract (`src/game/cinematics_tutorial.mjs`)

Every Tier 1 directed scene is authored as a deterministic 4-track timeline (`OPENING_DIRECTOR_SCENE`, `TIER1_DIRECTOR_SCENES`) evaluated purely from `(scene, timeSec, liveCamTarget)`:

1. **`cameraTrack`:** Smooth ease-in/out `x`, `y`, `zoom`, `yawOffset`, `pitchOffset`, and `handoffToLiveCam` (`0 -> 1`) driving both Canvas2D staging and `three_world_scenes.mjs` `opts.cutsceneCam.blendToOrtho`.
2. **`actorTrack`:** Explicit actor keyframes (`id`, `role`, `x`, `y`, `facing`, `pose: 'idle' | 'walk' | 'search' | 'fall' | 'ready' | 'cast'`, `scale`, `opaqueBacking`, `footLocked: true`). Actors pull live equipped Happi and real boss/NPC sprites — zero static PNG slides.
3. **`lightingAndVfxTrack`:** Diegetic lighting cues (`sunLuminance`, `shadowDepth`, `kelvin`, `torchPoolIntensity`, `brazierCharge`, `brazierAnticipationSec` strictly inside `0.35–0.55 s`, `asciiAtmosphereCue`).
4. **`dialogueTrack`:** Crisp `2.39:1` `letterboxRatio` slide-in/out (`0 -> 0.115 -> 0`) + restrained non-expository captions synced to shot timestamps.

---

## 4. Tier 2 Creator Video Production Spec & Drop-In Workflow

### A. Encoding & Delivery Budget
| Parameter | Specification |
|---|---|
| **Resolution** | `1920x1080` (`16:9` master; bake or frame `2.39:1` scope inside `1920x804` or `1920x1080` active matte) |
| **Frame Rate** | `24 fps` (theatrical cinema) or `30 fps` (action trailers), constant frame rate (CFR) |
| **Primary Codec** | **H.264 (`avc1.640028` High Profile, Level 4.0, `yuv420p`)** in `.mp4` container with `+faststart` moov atom |
| **Web Backup Codec** | **VP9 (`vp09`)** + Opus audio in `.webm` container (`videoSrcWebm`) |
| **Audio** | AAC-LC `192 kbps` (`.mp4`) / Opus `128 kbps` (`.webm`), `48 kHz` stereo, loudness `-14 LUFS` (game BGM ducks to `6%` during playback) |
| **Target Bitrate** | `4.5–8.0 Mbps` (2-pass VBR) |
| **Filesize Budget** | `<= 45 MB` for Launch Trailer (`<= 120 s`), `<= 28 MB` for Act Bookends (`<= 75 s`); strictly lazy-loaded on demand (never bundled into core JS/WASM or boot preload) |

### B. Canonical Subtitle JSON Format (`ANVIL2D_SUBTITLES_V1`)
Place UTF-8 JSON subtitle tracks under `assets/cinematics/subtitles/<slotId>.json`:

```json
{
  "schema": "ANVIL2D_SUBTITLES_V1",
  "language": "en",
  "cues": [
    { "startSec": 1.2, "endSec": 4.4, "speaker": "Dacer", "text": "Morning broke quiet over the orchard." },
    { "startSec": 5.0, "endSec": 8.6, "speaker": "", "text": "Only Sahra's crimson ribbon remained." }
  ]
}
```

- Keep lines `<= 64` characters, max 2 lines on screen, zero exposition walls.
- Leave `"speaker": ""` for pure atmospheric or diegetic beats.

### C. Manifest Schema (`assets/cinematics/cinematics_manifest.json`)
Canonical Tier 2 slots registered in `ANVIL2D_CINEMATICS_MANIFEST_V1`:
- `launch_trailer` (`bridgeOutType: "black_fade"`, always unlocked in Cinema Gallery)
- `opening_myth` (`bridgeOutType: "ascii_dissolve"`, fallback `opening_citadel_descent`)
- `act1_citadel_descent` (`bridgeOutType: "flash_cut"`)
- `act2_turning_point` (`bridgeOutType: "ascii_dissolve"`)
- `act3_abyss_breach` (`bridgeOutType: "flash_cut"`)
- `finale_twins_outro` (`bridgeOutType: "black_fade"`)

Required slot fields: `slotId`, `cinematicId`, `title`, `videoSrc`, `posterSrc`, `subtitlesTrack`, `durationSec`, `bridgeOutType` (`flash_cut | ascii_dissolve | black_fade`), `status` (`READY | PENDING_RENDER`), `fallbackTier1SceneId`.

### D. Exact Creator Drop-In Workflow (Anvil2D Studio & KIZUNA)
1. **Export Masters:** Render `1920x1080` `@ 24/30fps` H.264 `.mp4` (`-movflags +faststart`) and optional VP9 `.webm`, plus a `1920x1080` `.webp`/`.png` poster frame.
2. **Drop Assets into Folder Structure:**
   - Video: `assets/cinematics/videos/<slotId>.mp4` (and optional `<slotId>.webm`)
   - Poster: `assets/cinematics/posters/<slotId>.webp`
   - Subtitles: `assets/cinematics/subtitles/<slotId>.json`
3. **Flip Manifest Status:** In `assets/cinematics/cinematics_manifest.json`, confirm `videoSrc`, `posterSrc`, `subtitlesTrack`, `durationSec`, and `bridgeOutType`, then change `"status": "PENDING_RENDER"` to `"status": "READY"`.
4. **Preview Inside Anvil2D Studio / KIZUNA:**
   - Open Anvil2D Studio (`KIZUNA_CREATOR_SANDBOX.html` -> `Scene Editor` / `Cinema Preview`) or launch `KIZUNA.html` and click **CINEMA GALLERY** on the Start Screen (or open the **Codex -> Cinema Gallery** section).
   - Verify `[Enter/Esc]` hold-or-press skip, subtitle timing, BGM ducking, and the 1–2 frame `bridgeOutType` handoff into live gameplay with zero console errors.
5. **Never Mutate Protected Packs:** Dropping Tier 2 media touches only `assets/cinematics/*` — SHA-256-locked `models/pack/*.kpack.json` and `public/assets/aistudio/` remain untouched.
