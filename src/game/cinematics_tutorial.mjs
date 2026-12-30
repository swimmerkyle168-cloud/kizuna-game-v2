/**
 * KIZUNA Canonical Directed Cinematics, Action Tutorial & Boss Entrance/Exit Director
 *
 * Replaces static "Beat" story cards with a real shot-based directed cinematic engine:
 *   1. Explicit Finite State Machine (IDLE -> PREWARM_BAKE -> START -> PLAY -> PAUSE -> SKIP -> COMPLETE -> HANDOFF -> RECOVERY)
 *   2. Persisted one-shot trigger ledger so openings & milestone reveals never repeat unexpectedly
 *   3. Dynamic cast binding via refreshCinematicCast(): pulls the player's LIVE customized Happi sprite
 *      (sex/frame, body, hair, eyes, outfit, cloak, form, equipped gear) and incoming floor's real boss rig
 *   4. Continuous camera pan/zoom, widescreen letterbox framing, source-driven lighting & directional shadows
 *      via lighting_shadow_engine.mjs (ZERO canvas filter passes, ZERO blurred drop halos, ZERO per-frame gradients)
 *   5. Opening canon preserved: SAHRA MISSING -> HAPPI SEARCHES -> FALL -> CITADEL ARRIVAL
 *
 * Note: OPENING_4_BEATS and OPENING_3_BEATS remain exported solely as silent compatibility aliases
 * for legacy automated tests; all visible UI titles use directed shot captions with ZERO "BEAT" labels.
 */

import { bakeLiveHeroAsciiSprite } from './live_hero_ascii_baker.mjs';
import { renderHeroAvatarRig, blitGroundAnchoredSprite, HERO_DEFAULT_SCALE } from './hero_avatar_rig.mjs';
import { BOSS_MOTIFS_30, BANANA_MOTIF_ID } from './audio_engine.mjs';
import { UNIVERSAL_ANIM_STATES } from './universal_animation_controller.mjs';
import { FLOOR_SQUASH } from '../shared/projection_38deg.mjs';
import { renderCinematicShot3D } from '../shared/three_world_scenes.mjs';
import {
  LOCKED_SACRED_VICTORY_LINE,
  BITTERSWEET_TRUE_ENDING_LINE,
  resolveEndingDialogue,
} from './contracts.mjs';

export { resolveEndingDialogue };

import {
  createTimelineRunner,
  loadTimelineClip,
  stepTimeline,
  skipTimelineToHandoff,
  evalEasing,
  sampleNumericTrack,
  sampleDiscreteTrack,
  TIMELINE_EASINGS,
} from '../engine/timeline_sequencer.mjs';
import {
  CINEMA_BRIDGE_TYPES,
  CINEMA_SLOT_STATUSES,
  resolveCinemaSlot,
} from '../engine/cinema_video_player.mjs';
import {
  LIGHT_TYPES,
  LIGHT_MOBILITY,
  SHADOW_POLICIES,
  createLightSource,
  computeProjectedShadow25D,
  drawEntityContactAndCastShadow,
} from './lighting_shadow_engine.mjs';

export const SCENE_BLOCK_SLOTS = Object.freeze([
  'floor_arrival',
  'boss_intro',
  'boss_outro',
  'floor_descent',
]);

export const CINEMATIC_STATES = Object.freeze({
  IDLE: 'IDLE',
  PREWARM_BAKE: 'PREWARM_BAKE',
  START: 'START',
  PLAY: 'PLAY',
  PAUSE: 'PAUSE',
  SKIP: 'SKIP',
  COMPLETE: 'COMPLETE',
  HANDOFF: 'HANDOFF',
  RECOVERY: 'RECOVERY',
});

const VALID_CINEMATIC_TRANSITIONS = Object.freeze({
  IDLE: ['PREWARM_BAKE', 'START', 'RECOVERY'],
  PREWARM_BAKE: ['START', 'SKIP', 'RECOVERY'],
  START: ['PLAY', 'PAUSE', 'SKIP', 'RECOVERY'],
  PLAY: ['PAUSE', 'SKIP', 'COMPLETE', 'RECOVERY'],
  PAUSE: ['PLAY', 'SKIP', 'RECOVERY'],
  SKIP: ['HANDOFF', 'IDLE', 'RECOVERY'],
  COMPLETE: ['HANDOFF', 'IDLE', 'RECOVERY'],
  HANDOFF: ['IDLE', 'PREWARM_BAKE', 'RECOVERY'],
  RECOVERY: ['IDLE', 'HANDOFF'],
});

export function createCinematicStateMachine(initialState = CINEMATIC_STATES.IDLE) {
  return {
    state: CINEMATIC_STATES[initialState] ? initialState : CINEMATIC_STATES.IDLE,
    previousState: null,
    activeSceneId: null,
    activeShotIndex: 0,
    elapsedFrames: 0,
    lastTransitionAtMs: Date.now(),
    lastError: null,
    history: [initialState],
  };
}

export function transitionCinematicState(fsm, nextState, meta = null) {
  if (!fsm || !CINEMATIC_STATES[nextState]) {
    if (fsm) {
      fsm.lastError = `Invalid cinematic state: ${String(nextState)}`;
      fsm.previousState = fsm.state;
      fsm.state = CINEMATIC_STATES.RECOVERY;
    }
    return { ok: false, state: fsm?.state || CINEMATIC_STATES.RECOVERY };
  }
  if (fsm.state === nextState) return { ok: true, state: fsm.state, unchanged: true };
  const allowed = VALID_CINEMATIC_TRANSITIONS[fsm.state] || [];
  if (!allowed.includes(nextState) && nextState !== CINEMATIC_STATES.RECOVERY) {
    fsm.lastError = `Blocked transition ${fsm.state} -> ${nextState}`;
    return { ok: false, state: fsm.state, error: fsm.lastError };
  }
  fsm.previousState = fsm.state;
  fsm.state = nextState;
  fsm.lastTransitionAtMs = Date.now();
  if (meta?.sceneId) fsm.activeSceneId = meta.sceneId;
  if (Number.isFinite(meta?.shotIndex)) fsm.activeShotIndex = meta.shotIndex;
  if (meta?.error) fsm.lastError = String(meta.error);
  fsm.history.push(nextState);
  if (fsm.history.length > 24) fsm.history.shift();
  return { ok: true, state: fsm.state, previousState: fsm.previousState };
}

export function createTriggerLedger(initialKeys = []) {
  const seen = new Set(Array.isArray(initialKeys) ? initialKeys : []);
  return {
    seenKeys: seen,
    serialize() { return Array.from(seen); },
  };
}

export function hasTriggerPlayed(ledger, triggerKey) {
  if (!ledger || !triggerKey) return false;
  if (ledger.seenKeys instanceof Set) return ledger.seenKeys.has(String(triggerKey));
  if (Array.isArray(ledger)) return ledger.includes(String(triggerKey));
  return false;
}

export function markTriggerPlayed(ledger, triggerKey) {
  if (!ledger || !triggerKey) return false;
  const k = String(triggerKey);
  if (ledger.seenKeys instanceof Set) {
    if (ledger.seenKeys.has(k)) return false;
    ledger.seenKeys.add(k);
    return true;
  }
  if (Array.isArray(ledger)) {
    if (ledger.includes(k)) return false;
    ledger.push(k);
    return true;
  }
  return false;
}

export const OPENING_SHOT_LIST = Object.freeze([
  {
    id: 'shot_1_sahra_missing',
    startFrame: 0,
    endFrame: 210,
    title: "SAHRA'S VANISHING",
    speaker: 'Dacer (The Archivist)',
    line: 'Before the sinkhole split our sunlit terrace, morning lanterns swung warm over orchard mist—then Sahra vanished, leaving one torn crimson ribbon on the cobblestone.',
    accentHex: '#f6d365',
    cameraFocus: 'sahra_missing',
    zoomFrom: 1.0,
    zoomTo: 1.14,
    panX: -28,
    panY: -8,
    letterboxRatio: 0.085,
  },
  {
    id: 'shot_2_happi_searches',
    startFrame: 210,
    endFrame: 420,
    title: 'THE SEARCH PAST THE THRESHOLD',
    speaker: 'Happi',
    line: 'I left the warm hearth-smoke behind, following Sahra’s boot-prints past the village lanterns until daylight cooled into ozone and the paving stones breathed hollow.',
    accentHex: '#7dd3fc',
    cameraFocus: 'happi_search',
    zoomFrom: 1.02,
    zoomTo: 1.10,
    panX: 34,
    panY: 4,
    letterboxRatio: 0.085,
  },
  {
    id: 'shot_3_fall_into_hole',
    startFrame: 420,
    endFrame: 600,
    title: 'INTO THE ABYSSAL FISSURE',
    speaker: 'Dacer (The Archivist)',
    line: 'Flagstone sheared away. Sky shrank to a knife-slit of pale ash as Happi fell through silence into buried architecture.',
    accentHex: '#f59e0b',
    cameraFocus: 'chasm_fall',
    zoomFrom: 1.18,
    zoomTo: 0.94,
    panX: 0,
    panY: 62,
    letterboxRatio: 0.10,
  },
  {
    id: 'shot_4_citadel_arrival',
    startFrame: 600,
    endFrame: 840,
    title: 'BEFORE THE CITADEL GATE',
    speaker: 'Happi',
    line: 'At the bottom of the hole looms the obsidian Citadel. Five Signs lock the mirror gate—and Sahra’s trail leads inside.',
    accentHex: '#f87171',
    cameraFocus: 'citadel_gate',
    zoomFrom: 1.10,
    zoomTo: 1.0,
    panX: 0,
    panY: -18,
    letterboxRatio: 0.07,
  },
]);

// Silent backwards-compat aliases for legacy test suites
export const OPENING_4_BEATS = OPENING_SHOT_LIST;
export const OPENING_3_BEATS = OPENING_SHOT_LIST;
export const OPENING_TOTAL_FRAMES = 840;
export const FROST_ENTRANCE_FRAMES = 126;

/**
 * Monotonic Stage 0 -> Citadel emotional lighting progression verified by automated tests.
 * Shot 1 opens in a warm, bright, colourful sunlit village morning before gradually descending into dread.
 */
export const OPENING_SHOT_PALETTE_PROGRESSION = Object.freeze([
  Object.freeze({ shotId: 'shot_1_sahra_missing', stage: 0, targetLuminance: 0.64, warmthKelvin: 5200, skyTopHex: '#4a90c8', skyHorizonHex: '#ffe6b8', mood: 'sunlit_living_morning' }),
  Object.freeze({ shotId: 'shot_2_happi_searches', stage: 1, targetLuminance: 0.39, warmthKelvin: 3600, skyTopHex: '#2c3d5e', skyHorizonHex: '#d98a4a', mood: 'dusk_to_ozone_twilight' }),
  Object.freeze({ shotId: 'shot_3_fall_into_hole', stage: 2, targetLuminance: 0.25, warmthKelvin: 2700, skyTopHex: '#101624', skyHorizonHex: '#f97316', mood: 'abyssal_descent_to_braziers' }),
  Object.freeze({ shotId: 'shot_4_citadel_arrival', stage: 3, targetLuminance: 0.20, warmthKelvin: 3100, skyTopHex: '#070b14', skyHorizonHex: '#1e2c44', mood: 'mythic_citadel_threshold' }),
]);

/**
 * Wave 3 Directed Cinematic & Classic Combat Presentation Craft Principles.
 * Grounded in mounted Diablo II: Resurrected & Secret of Mana PS4 Remake clips on disk,
 * with NOT_MOUNTED_ON_DISK references explicitly marked as documented design analysis (zero invented timestamps).
 */
export const CINEMATIC_CRAFT_PRINCIPLES = Object.freeze({
  mountedFootageSources: Object.freeze([
    'Diablo II: Resurrected Cinematics (RIW5LguE49Y part2 & part6 — mounted on disk, frame-verified)',
    'Secret of Mana PS4 Remake (xSgi9f6nWqU part14-1, part14-2, part15 — mounted on disk, frame-verified)',
  ]),
  notMountedDocumentedAnalysis: Object.freeze([
    'Diablo II (2000) Cinematics — NOT_MOUNTED_ON_DISK (documented craft analysis only)',
    'Warcraft III Cinematics — NOT_MOUNTED_ON_DISK (documented craft analysis only)',
    'StarCraft II Cinematics — NOT_MOUNTED_ON_DISK (documented craft analysis only)',
    'Secret of Mana (1993 SNES) — NOT_MOUNTED_ON_DISK (documented historical hardware craft analysis vs modern telegraphs)',
  ]),
  pillars: Object.freeze({
    shotComposition: 'Rule-of-thirds foreground framing with clear focal silhouette separation (D2R Act II tomb approach & LoD Worldstone arch); zero clutter behind hero focal head/shoulders.',
    cameraBlocking: 'Purposeful dolly/pan/crane trajectories tied to emotional beats (gentle morning track -> tense push-in to fissure -> vertical plunge -> majestic crane settle onto Citadel Gate).',
    characterActing: 'Visible motivation and posture shifts per shot (Happi strides, pauses at Sahra’s crimson ribbon, inspects boot-prints, braces during the fall, squares shoulders before the Five-Sign Gate).',
    animation: 'Continuous 60Hz environmental wind, drifting orchard petals, flame flicker, walking cadence bob, tumbling rubble, and cloth/ribbon waves — never static story slides.',
    lighting: 'Emotional colour script moving from Stage 0 sunlit golden cerulean morning (5200K) through amber-to-ozone dusk into dark high-contrast brazier-lit Citadel stone.',
    editing: 'Four clean narrative beats (210/210/180/240 frames) establishing normalcy -> mystery -> rupture -> mythic call to action without exposition overload.',
    pacing: 'Hold 1.5s on tranquil morning life before introducing the crimson ribbon and cobblestone crack; accelerate tempo sharply during the abyssal fall; breathe on Citadel arrival.',
    sound: 'Source-anchored diegetic audio cues: morning breeze & distant chime -> hollow stone creak & ozone hum -> wind rush & shearing rubble -> deep iron bell & brazier crackle.',
    music: 'Warm pastoral pentatonic motif fracturing into low brass/bowed-string tension on the fissure reveal, resolving into the Citadel Sanctuary ostinato.',
    environmentalStorytelling: 'Sunlit orchard pergola, cerulean ceramic terrace runner, Sahra’s knotted crimson ribbon, petal-lined boot-prints, and hairline floor crack tell the story before text is read.',
    transitions: 'Smooth shot-to-shot cross-dissolves (8% lead-in / 8% tail-out) and hard impact cut into the chasm fall; persisted one-shot trigger ledger guarantees zero unwanted replays.',
  }),
});

function buildBossCueEntry(bossId, accentHex, entranceLabel, defeatLabel, durationFrames, introActingState, outroActingState, introLine, outroLine, motifOverride = null) {
  const motifId = motifOverride || BOSS_MOTIFS_30[bossId]?.id || 'iron_citadel';
  return Object.freeze({
    bossId,
    motifId,
    accentHex,
    entranceLabel,
    defeatLabel,
    durationFrames,
    introActingState,
    outroActingState,
    cameraZoom: 1.16,
    letterboxRatio: 0.085,
    introLine,
    outroLine,
  });
}

export const MILESTONE_BOSS_CUES = Object.freeze({
  frost: buildBossCueEntry('frost', '#38bdf8', 'FROST TITAN · GLACIAL SOVEREIGN', 'GLACIAL CROWN SHATTERED', 126, UNIVERSAL_ANIM_STATES.POSE_DESCEND, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'Step softly across the rime shelf—only unbroken poise leaves this sanctuary.', 'The glacial crown cracks, revealing the mirror shard beneath.'),
  ronin: buildBossCueEntry('ronin', '#f43f5e', 'RONIN · CRIMSON WANDERER', 'SCABBARD SHEATHED', 96, UNIVERSAL_ANIM_STATES.POSE_READY, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'One oath kept in steel outweighs a thousand whispered at the gate.', 'Carry my edge deeper than my resolve held.'),
  isoka: buildBossCueEntry('isoka', '#c084fc', 'ISOKA · SHADOW KITSUNE', 'MIRROR VEIL LIFTED', 96, UNIVERSAL_ANIM_STATES.POSE_TAUNT, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'Three tails cast nine reflections—strike the one that breathes.', 'The foxfire gutters out; Sahra’s crimson ribbon lies knotted deliberately as a farewell.'),
  moonhowl: buildBossCueEntry('moonhowl', '#94a3b8', 'MOONHOWL · LUNAR LYCAN', 'PACK ALPHA SILENCED', 96, UNIVERSAL_ANIM_STATES.POSE_TAUNT, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'Predators read scent in snow long after an echo fades.', 'The silver howl falls quiet across the courtyard.'),
  lina_reverse: buildBossCueEntry('lina_reverse', '#fb923c', 'LINA REVERSE · TWIN-DRAGON PYROMANCER', 'TWIN HEARTH QUENCHED', 102, UNIVERSAL_ANIM_STATES.POSE_CHANNEL, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'Cinders carried in bare palms still burn at the bottom of the well.', 'Her twin flames bow before the iron stairwell—warming the crimson ribbon knotted deliberately in farewell.'),
  wobble: buildBossCueEntry('wobble', '#4ade80', 'WOBBLE · GELATINOUS CALAMITY', 'VAT CORE STABILIZED', 90, UNIVERSAL_ANIM_STATES.POSE_SUMMON, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'Stone and synthetic reagent surge as a single hungry tide.', 'The alchemical ooze settles back into cold glass.'),
  forge_crimson_hornet: buildBossCueEntry('forge_crimson_hornet', '#ef4444', 'CRIMSON HORNET · STINGER VANGUARD', 'VANGUARD WING CLIPPED', 90, UNIVERSAL_ANIM_STATES.POSE_DESCEND, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'A venom needle hums faster than the eye can follow.', 'The crimson carapace hits the flagstones still.'),
  forge_broodmother_widow: buildBossCueEntry('forge_broodmother_widow', '#a855f7', 'BROODMOTHER WIDOW · SILK MATRIARCH', 'SILK WEB SEVERED', 96, UNIVERSAL_ANIM_STATES.POSE_SUMMON, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'Every strand in this catacomb remembers the footsteps of intruders.', 'The brood loom unravels into quiet dust.'),
  forge_scarab_juggernaut: buildBossCueEntry('forge_scarab_juggernaut', '#eab308', 'SCARAB JUGGERNAUT · CARAPACE COLOSSUS', 'ANVIL SHELL CRACKED', 96, UNIVERSAL_ANIM_STATES.POSE_TAUNT, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'Brace against gilded chitin built to shatter siege rams.', 'The heavy carapace splits down its central seam.'),
  honeybear: buildBossCueEntry('honeybear', '#f59e0b', 'HONEYBEAR · AMBER TYRANT', 'PANTRY VAULT CLAIMED', 96, UNIVERSAL_ANIM_STATES.POSE_TAUNT, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'Do not mistake golden resin for mercy in the hive vaults.', 'The amber juggernaut slumps beside its broken casks.'),
  vespa: buildBossCueEntry('vespa', '#fbbf24', 'VESPA · HIVE EMPRESS', 'ROYAL STING BROKEN', 102, UNIVERSAL_ANIM_STATES.POSE_DESCEND, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'Watch the thorax coil—her royal needle leaves zero fog behind.', 'The hive court falls silent as its sovereign descends.'),
  porkking: buildBossCueEntry('porkking', '#facc15', 'PORK KING · GILDED BANQUET WARDEN', 'BANQUET VAULT UNSEALED', 96, UNIVERSAL_ANIM_STATES.POSE_TAUNT, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'Feast hall gates are barred! Pay in iron or become the roast!', 'The gilded cauldron cools; the pantry vault stands unsealed.'),
  gargantua: buildBossCueEntry('gargantua', '#78716c', 'GARGANTUA · SENTIENT MONOLITH', 'QUARRY MONOLITH FELLED', 102, UNIVERSAL_ANIM_STATES.POSE_READY, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'Ancient quarry blocks shift into a living bastion.', 'The monolith kneels, leaving a single dried petal intact.'),
  conductor: buildBossCueEntry('conductor', '#eab308', 'THE CONDUCTOR · VOLTAIC MAESTRO', 'SOLENOID FINALE CUT', 102, UNIVERSAL_ANIM_STATES.POSE_CHANNEL, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'Count to the fourth bar—the brass solenoid discharges down center.', 'Sparks die across the baton as the pit powers down.'),
  dreadnot: buildBossCueEntry('dreadnot', '#ef4444', 'DREADNOUGHT · TAINTED RELIC ENGINE', 'RELIC BOILER EXTINGUISHED', 102, UNIVERSAL_ANIM_STATES.POSE_SUMMON, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'Riveted hull-plating bound in dark sinew rolls into firing line.', 'Steam vents from the hull; the relic engine halts.'),
  indie: buildBossCueEntry('indie', '#2dd4bf', 'INDIE · ARCANE ARTIFICER', 'BLUEPRINT ARCHIVE CLOSED', 96, UNIVERSAL_ANIM_STATES.POSE_READY, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'Blueprints stained with tea and lightning crackle to life.', 'The artificer folds his drafting whip with a wry nod.'),
  librarian: buildBossCueEntry('librarian', '#60a5fa', 'THE LIBRARIAN · SILENT ARCHIVIST', 'BANNED LEDGER UNSEALED', 96, UNIVERSAL_ANIM_STATES.POSE_CHANNEL, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'Silence in the stacks—every unreturned page demands a toll.', 'The |DACERD| rune pulses along the banned ledger—an echo speaking in Dacer’s voice beside Sahra’s inked margin.'),
  brinebeard: buildBossCueEntry('brinebeard', '#0ea5e9', 'CAPTAIN BRINEBEARD · DROWNED CORSAIR', 'ANCHOR CHAIN PARTED', 96, UNIVERSAL_ANIM_STATES.POSE_TAUNT, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'Barnacles choke the anchor chain, yet his broadside still rings true.', 'The drowned captain salutes as the sunken quay stills.'),
  leviathan: buildBossCueEntry('leviathan', '#10b981', 'LEVIATHAN · TRENCH SERPENT', 'BLACK WATER CALMED', 102, UNIVERSAL_ANIM_STATES.POSE_DESCEND, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'Cold current warns two beats before the trench jaw breaches.', 'The serpent coils sink beneath glassy dark water.'),
  thorndjinn: buildBossCueEntry('thorndjinn', '#22c55e', 'THORN DJINN · BRIAR GENIE', 'BRIAR LAMP EXTINGUISHED', 96, UNIVERSAL_ANIM_STATES.POSE_SUMMON, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'Every bramble remembers the hand that pruned it.', 'The briar crown wilts back into the brass lamp.'),
  bananqueen: buildBossCueEntry('bananqueen', '#fde047', 'BANAN QUEEN · CANOPY SOVEREIGN', 'CANOPY SCEPTRE LOWERED', 96, UNIVERSAL_ANIM_STATES.POSE_TAUNT, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'Golden canopy light masks a storm of royal voltaic arcs.', 'The gilded sceptre clatters cleanly across the tiles.'),
  sugarplum: buildBossCueEntry('sugarplum', '#f472b6', 'SUGARPLUM · FROSTBOUND ENCHANTRESS', 'FROSTED LACE UNTIED', 96, UNIVERSAL_ANIM_STATES.POSE_CHANNEL, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'Frosted lace turns sharp as spun glass when the music-box winds.', 'The chime slows and stops, freeing the crimson ribbon.'),
  hollowwarden: buildBossCueEntry('hollowwarden', '#94a3b8', 'HOLLOW WARDEN · BELL OF ASH', 'OATH VESSEL SILENCED', 108, UNIVERSAL_ANIM_STATES.POSE_SUMMON, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'All three Summoning Stones ring together. Face the oath-keeper.', 'The Bell of Ash falls silent; the chamber’s true master awaits.'),
  sora: buildBossCueEntry('sora', '#38bdf8', 'SORA · SKYBOUND SERAPH', 'SERAPH WING GROUNDED', 108, UNIVERSAL_ANIM_STATES.POSE_DESCEND, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'I barred this Citadel so you would understand what waits past the glass.', 'The seraph lowers her lance—the mirror truth stands bare.'),
  starweaver: buildBossCueEntry('starweaver', '#a78bfa', 'STARWEAVER · CONSTELLATION ARCHITECT', 'ASTRAL LOOM UNSPUN', 108, UNIVERSAL_ANIM_STATES.POSE_CHANNEL, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'Threads of scorched gold draw orbital vectors across the sanctum.', 'Constellation lines dissolve into harmless sparks.'),
  timeoracle: buildBossCueEntry('timeoracle', '#e879f9', 'TIME ORACLE · CHRONOS ARBITER', 'SANDLESS GLASS PAUSED', 108, UNIVERSAL_ANIM_STATES.POSE_CHANNEL, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'Escapement teeth grind past midnight—what we call time is a lock cylinder.', 'The pendulum halts; the twin gate swings wide.'),
  pip: buildBossCueEntry('pip', '#fb923c', 'PIP · SOLAR TWIN', 'SOLAR ACT BROKEN', 108, UNIVERSAL_ANIM_STATES.POSE_TAUNT, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'Curtain up on the solar half—try keeping pace with the starfield!', 'Solar tempo falters as the stage lights dim.'),
  pop: buildBossCueEntry('pop', '#818cf8', 'POP · LUNAR TWIN', 'LUNAR ACT BROKEN', 108, UNIVERSAL_ANIM_STATES.POSE_TAUNT, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'Eclipse inversion! Step wrong and the mirror steals your footing!', 'The lunar encore shatters in twin silence.'),
  gatekeeper: buildBossCueEntry('gatekeeper', '#a855f7', 'SANCTUM GATEKEEPER · THRESHOLD SEAL', 'SANCTUM MIRROR UNLOCKED', 114, UNIVERSAL_ANIM_STATES.POSE_READY, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'Five Signs gathered. Prove you are ready for what lies behind the mirror.', 'The Sanctum Seal parts. Sahra’s trail lies clear ahead.'),
  storm: buildBossCueEntry('storm', '#38bdf8', 'STORM SOVEREIGN · TEMPEST CROWN', 'THUNDERSTONE PACIFIED', 114, UNIVERSAL_ANIM_STATES.POSE_DESCEND, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'Three thunderstones crack the sky above the peaks. Stand inside the eye.', 'The tempest kneels; the horizon steadies beneath your boots.'),
  pip_pop: buildBossCueEntry('pip_pop', '#fde047', 'PIP & POP · TWIN STARFIELD BETRAYAL', 'CITADEL ASCENSION COMPLETE', 120, UNIVERSAL_ANIM_STATES.POSE_TAUNT, UNIVERSAL_ANIM_STATES.POSE_KNEEL, 'Curtain up, twin act begins! Dodge the peel and catch our starfield tempo!', 'Encore denied! The Citadel’s upper seal gives way to Ascension.', BANANA_MOTIF_ID),
  ng_plus_crown: buildBossCueEntry('ng_plus_crown', '#f97316', 'NEW GAME+ · CITADEL RESETS IN IRON', 'ASCENDED CROWN CLAIMED', 90, UNIVERSAL_ANIM_STATES.POSE_CHANNEL, UNIVERSAL_ANIM_STATES.POSE_READY, 'The sandless glass flips again—every secret stone, sign, and feather wakes anew.', 'Ascended Crown claimed. The archives bow to a second reckoning.', 'chronos_chime'),
});

export const TUTORIAL_STEPS = Object.freeze([
  {
    id: 'move',
    shortLabel: 'STEP 1/6 · MOVE',
    prompt: 'Move with WASD or Arrow Keys across the Obsidian Courtyard flagstones.',
    veteranSkipAllowed: true,
  },
  {
    id: 'dash',
    shortLabel: 'STEP 2/6 · DASH I-FRAMES',
    prompt: 'Press Space or Right-Click to Dash through attacks (outer 15% of Happi is forgiving grace).',
    veteranSkipAllowed: true,
  },
  {
    id: 'read_telegraph',
    shortLabel: 'STEP 3/6 · READ TELEGRAPHS',
    prompt: 'Dashed rings track your movement; solid borders lock position right before impact.',
    veteranSkipAllowed: true,
  },
  {
    id: 'attack_loot',
    shortLabel: 'STEP 4/6 · STRIKE & RELICS',
    prompt: 'Aim & strike the vanguard — press [F] to pick up Relics or [G] to salvage for gold.',
    veteranSkipAllowed: true,
  },
  {
    id: 'loadout_fusion',
    shortLabel: 'STEP 5/6 · LOADOUT & FUSION',
    prompt: 'Press [Tab] to inspect gear stats, socket runes, or fuse elemental Drop Skills.',
    veteranSkipAllowed: true,
  },
  {
    id: 'boss_gate',
    shortLabel: 'STEP 6/6 · FIRST BOSS GATE',
    prompt: 'Step into the northern portal to challenge Wave 1 — or enable Veteran Skip in Settings.',
    veteranSkipAllowed: true,
  },
]);

function normalizeCutsceneEquipment(rawEq = null) {
  if (!rawEq || typeof rawEq !== 'object') return { leftHand: null, rightHand: null, neck: null, armor: null, helm: null };
  return {
    leftHand: rawEq.leftHand || rawEq.leftArm || rawEq.weapon || null,
    rightHand: rawEq.rightHand || rawEq.rightArm || rawEq.shield || null,
    neck: rawEq.neck || (Array.isArray(rawEq.charms) ? rawEq.charms[0] : null) || null,
    armor: rawEq.armor || rawEq.chest || null,
    helm: rawEq.helm || rawEq.head || null,
  };
}

/**
 * Refreshes the cinematic actor roster from the live game state so every cutscene
 * renders the player's actual current Happi appearance, equipped form/weapon, and
 * the incoming floor's real boss entity rather than any generic stand-in.
 */
export function refreshCinematicCast({
  heroState = null,
  bossId = null,
  bossName = null,
  bossAccentHex = null,
  bossCanvas = null,
  bossPackedFrame = null,
  biome = null,
  mainLevelIndex = 1,
  ngPlusLevel = 0,
} = {}) {
  const heroBase = heroState?.heroBase || 'sev';
  const appearance = heroState?.appearance ? { ...heroState.appearance } : null;
  const formId = heroState?.formId || heroState?.heroForm || heroState?.activeSetForm || 'base';
  const equipped = normalizeCutsceneEquipment(heroState?.equipped || heroState?.equipment);
  const weaponType = heroState?.weaponType || equipped.rightHand?.type || equipped.leftHand?.type || 'Sword';
  const weaponName = heroState?.weaponName || heroState?.equippedWeapon || equipped.rightHand?.name || equipped.leftHand?.name || null;
  const bladeFinish = heroState?.bladeFinish || appearance?.bladeFinish || 'citadel_steel';
  const element = heroState?.element || equipped.rightHand?.element || equipped.leftHand?.element || 'physical';
  const weaponSockets = heroState?.weaponSockets || null;
  const actingState = heroState?.actingState || UNIVERSAL_ANIM_STATES.POSE_READY;
  const dir = heroState?.dir || 'NE';
  const castKey = `${heroBase}|${appearance?.paletteId || appearance?.outfitPalette || 'default'}|${appearance?.hairStyle || 'default'}|${appearance?.cloak || 'none'}|${formId}|${weaponType}|${weaponName || 'bare'}|${bladeFinish}|${bossId || 'none'}|L${mainLevelIndex}|NG${ngPlusLevel}`;
  return {
    refreshedAtMs: Date.now(),
    castKey,
    mainLevelIndex: Number(mainLevelIndex) || 1,
    ngPlusLevel: Number(ngPlusLevel) || 0,
    biomeName: biome?.name || 'Obsidian Citadel',
    hero: {
      name: heroState?.characterName || heroState?.name || 'Happi',
      heroBase,
      appearance: appearance ? { ...appearance, bladeFinish } : { bladeFinish },
      formId,
      equipped,
      weaponType,
      weaponName,
      bladeFinish,
      element,
      weaponSockets,
      actingState,
      streamer: heroState?.streamer || null,
      heroBmp: heroState?.heroBmp || null,
      dir,
      customCanvas: heroState?.customCanvas || null,
      accentHex: heroState?.accentHex || '#38bdf8',
    },
    boss: bossId
      ? {
          bossId: String(bossId),
          name: bossName || MILESTONE_BOSS_CUES[bossId]?.entranceLabel || String(bossId).toUpperCase(),
          accentHex: bossAccentHex || MILESTONE_BOSS_CUES[bossId]?.accentHex || '#f87171',
          motifId: MILESTONE_BOSS_CUES[bossId]?.motifId || BOSS_MOTIFS_30[bossId]?.id || 'iron_citadel',
          canvas: bossCanvas || null,
          packedFrame: bossPackedFrame || null,
        }
      : null,
  };
}

const _PACKED_BOSS_TILE_CACHE = new Map();
const _MAX_PACKED_BOSS_TILES = 16;

function getOrBakePackedBossAtlasTile(packed, targetH) {
  if (!packed || !packed.cols || !packed.rows) return null;
  const key = `${packed.cols}x${packed.rows}:${Math.round(targetH)}:${packed.g?.length || 0}:${packed.p?.[0] || ''}`;
  if (_PACKED_BOSS_TILE_CACHE.has(key)) {
    const hit = _PACKED_BOSS_TILE_CACHE.get(key);
    _PACKED_BOSS_TILE_CACHE.delete(key);
    _PACKED_BOSS_TILE_CACHE.set(key, hit);
    return hit;
  }
  if (typeof document === 'undefined' || !document.createElement) return null;
  const cw = Math.max(1.5, (targetH / packed.rows) * 0.62);
  const ch = targetH / packed.rows;
  const w = Math.max(16, Math.ceil(packed.cols * cw));
  const h = Math.max(16, Math.ceil(packed.rows * ch));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const gctx = canvas.getContext('2d');
  if (!gctx) return null;
  if ('imageSmoothingEnabled' in gctx) gctx.imageSmoothingEnabled = false;
  gctx.font = `700 ${Math.max(4, Math.floor(ch * 1.06))}px "JetBrains Mono", Consolas, monospace`;
  gctx.textBaseline = 'top';
  gctx.textAlign = 'left';
  let ciPtr = 0;
  for (let r = 0; r < packed.rows; r++) {
    const off = r * packed.cols;
    for (let c = 0; c < packed.cols; c++) {
      const glyph = packed.g[off + c];
      if (glyph === ' ') continue;
      const colHex = packed.p[packed.ci[ciPtr++]] || '#f8fafc';
      const px = c * cw;
      const py = r * ch;
      // Dark-tinted sculptural cell under-fill for crisp readability against portals/fire
      gctx.fillStyle = 'rgba(4, 6, 12, 0.72)';
      gctx.fillRect(px, py, cw + 0.5, ch + 0.5);
      gctx.fillStyle = colHex;
      gctx.fillText(glyph, px, py);
    }
  }
  const gaCell = packed.sockets?.GROUND_ANCHOR?.cell;
  const feetCol = Array.isArray(gaCell) ? gaCell[0] : packed.cols * 0.5;
  const feetRow = Array.isArray(gaCell) ? gaCell[1] : packed.rows * 0.88;
  const entry = {
    canvas,
    width: w,
    height: h,
    logicalW: w,
    logicalH: h,
    cols: packed.cols,
    rows: packed.rows,
    feetCol,
    feetRow,
    groundAnchorPx: [feetCol * cw, feetRow * ch],
  };
  if (_PACKED_BOSS_TILE_CACHE.size >= _MAX_PACKED_BOSS_TILES) {
    _PACKED_BOSS_TILE_CACHE.delete(_PACKED_BOSS_TILE_CACHE.keys().next().value);
  }
  _PACKED_BOSS_TILE_CACHE.set(key, entry);
  return entry;
}

function drawPackedBossFrame(ctx, packed, x, y, targetH) {
  if (!ctx || !packed || !packed.cols || !packed.rows) return false;
  const tile = getOrBakePackedBossAtlasTile(packed, targetH);
  if (tile && tile.canvas && typeof ctx.drawImage === 'function') {
    return blitGroundAnchoredSprite(ctx, tile, x, y, 1, false, null, 0, null);
  }
  const cw = Math.max(1.5, (targetH / packed.rows) * 0.62);
  const ch = targetH / packed.rows;
  const sx0 = x - (packed.cols * cw) * 0.5;
  const sy0 = y - targetH;
  ctx.save();
  ctx.font = `700 ${Math.max(4, Math.floor(ch * 1.04))}px "JetBrains Mono", Consolas, monospace`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  let ciPtr = 0;
  for (let r = 0; r < packed.rows; r++) {
    const off = r * packed.cols;
    for (let c = 0; c < packed.cols; c++) {
      const glyph = packed.g[off + c];
      if (glyph === ' ') continue;
      ctx.fillStyle = 'rgba(4, 6, 12, 0.72)';
      ctx.fillRect(sx0 + c * cw, sy0 + r * ch, cw + 0.4, ch + 0.4);
      ctx.fillStyle = packed.p[packed.ci[ciPtr++]] || '#f8fafc';
      ctx.fillText(glyph, sx0 + c * cw, sy0 + r * ch);
    }
  }
  ctx.restore();
  return true;
}

// Zero-allocation reusable proxies for live-rig cutscene rendering
const _cutsceneHeroProxy = {
  x: 0,
  y: 0,
  hp: 100,
  maxHp: 100,
  isDead: false,
  heroBase: 'sev',
  heroForm: 'base',
  facingDir: 'NE',
  aimAngle: -0.45,
  pose: 'idle',
  poseFrames: 0,
  attackAnimDuration: 12,
  attackHand: 'right',
  lastAttackWeaponType: 'Sword',
  forceAnimState: null,
  actingProgress: 0,
  hitFlashFrames: 0,
  invulnFrames: 0,
  animTime: 0,
  appearance: null,
  equipment: { leftHand: null, rightHand: null, neck: null, armor: null, helm: null },
  stats: { weaponType: 'Sword', element: 'physical' },
  weaponSockets: null,
};

const _cutsceneStateProxy = {
  tick: 0,
  player: _cutsceneHeroProxy,
};

const _cutsceneEquipVisScratch = {
  armorId: 'none',
  helmId: 'none',
  formId: 'base',
  weaponId: 'none',
  bladeFinish: 'citadel_steel',
};

const _cutsceneRigHelpersScratch = {
  scaleOverride: HERO_DEFAULT_SCALE,
  showWeaponGlint: true,
};

let _cutsceneSilCanvas = null;
let _cutsceneSilCtx = null;

function drawHeroOpaqueSilhouetteBacking(ctx, baked, x, y, scaleOverride, alpha) {
  if (!baked?.canvas || alpha <= 0.01) return;
  if (typeof document === 'undefined' || !document.createElement) return;
  const srcW = baked.canvas.width || baked.width || 64;
  const srcH = baked.canvas.height || baked.height || 80;
  if (srcW < 4 || srcH < 4) return;
  if (!_cutsceneSilCanvas) {
    _cutsceneSilCanvas = document.createElement('canvas');
    _cutsceneSilCtx = _cutsceneSilCanvas.getContext('2d');
  }
  if (!_cutsceneSilCtx) return;
  if (_cutsceneSilCanvas.width !== srcW || _cutsceneSilCanvas.height !== srcH) {
    _cutsceneSilCanvas.width = srcW;
    _cutsceneSilCanvas.height = srcH;
  }
  _cutsceneSilCtx.globalCompositeOperation = 'source-over';
  _cutsceneSilCtx.clearRect(0, 0, srcW, srcH);
  _cutsceneSilCtx.drawImage(baked.canvas, 0, 0);
  _cutsceneSilCtx.globalCompositeOperation = 'source-in';
  _cutsceneSilCtx.fillStyle = '#03060a';
  _cutsceneSilCtx.fillRect(0, 0, srcW, srcH);
  _cutsceneSilCtx.globalCompositeOperation = 'source-over';
  const prevAlpha = ctx.globalAlpha;
  ctx.globalAlpha = prevAlpha * alpha;
  // Mirror renderHeroAvatarRig exact body scale so silhouette underlay is 1:1 pixel-locked (zero oversized/offset blob)
  const usingLiveBaked = Boolean(baked.isLiveBakedHero);
  const cellScaleComp = (!usingLiveBaked && Number(baked._cellW) > 2.8)
    ? (2.6 / Number(baked._cellW))
    : 1.0;
  const silScale = usingLiveBaked
    ? (98 / Math.max(1, baked.height || srcH)) * (scaleOverride / HERO_DEFAULT_SCALE)
    : (scaleOverride * cellScaleComp);
  blitGroundAnchoredSprite(ctx, { ...baked, canvas: _cutsceneSilCanvas }, x, y, silScale, false, null, 0, null);
  ctx.globalAlpha = prevAlpha;
}

export function drawLiveHeroActor(ctx, hero, x, y, heightPx, dirOverride, activeLight, shadowAlpha = 0.44, tick = 0, opaqueBackdropAlpha = 0) {
  if (!ctx) return false;
  const dir = dirOverride || hero?.dir || 'NE';
  const heroBase = hero?.heroBase || 'sev';
  const formId = hero?.formId || hero?.heroForm || 'base';
  const eq = normalizeCutsceneEquipment(hero?.equipped || hero?.equipment);
  const bladeFinish = hero?.bladeFinish || hero?.appearance?.bladeFinish || 'citadel_steel';
  const weaponType = hero?.weaponType || eq.rightHand?.type || eq.leftHand?.type || 'Sword';
  const element = hero?.element || eq.rightHand?.element || eq.leftHand?.element || 'physical';

  // Source-driven contact + cast shadow
  if (shadowAlpha > 0.01) {
    const rawLights = Array.isArray(activeLight) ? activeLight : (activeLight ? [activeLight] : []);
    const lights = rawLights.filter((l) => l && (l.sourcePosition || l.direction));
    const shadow = computeProjectedShadow25D({ x, y, radius: heightPx * 0.24, heightPx }, lights, tick, 1);
    shadow.castAlpha = Math.min(shadow.castAlpha, shadowAlpha);
    drawEntityContactAndCastShadow(ctx, shadow);
  }

  _cutsceneEquipVisScratch.armorId = eq.armor?.id || hero?.appearance?.equippedArmor || 'none';
  _cutsceneEquipVisScratch.helmId = eq.helm?.id || hero?.appearance?.equippedHelm || 'none';
  _cutsceneEquipVisScratch.formId = formId;
  _cutsceneEquipVisScratch.weaponId = eq.rightHand?.id || eq.leftHand?.id || weaponType || 'none';
  _cutsceneEquipVisScratch.bladeFinish = bladeFinish;

  let kpackHeroBmp = hero?.heroBmp || null;
  if (!kpackHeroBmp && !hero?.customCanvas && hero?.streamer?.rawPacks?.get) {
    const cPack = hero.streamer.rawPacks.get('core_heroes');
    const baseKey = heroBase === 'sevf' ? 'hero_sevf' : 'hero_sev';
    const ent = cPack?.entities?.[`${baseKey}_${formId}`] || cPack?.entities?.[`${baseKey}_base`];
    if (ent && cPack?.palette && typeof hero.streamer.getFrameBitmap === 'function') {
      const safeDir = (ent.poses?.idle?.[dir] || ent.dirs?.[dir]) ? dir : 'S';
      const rle = ent.poses?.idle?.[safeDir] || ent.dirs?.[safeDir] || ent.dirs?.S;
      if (rle) {
        kpackHeroBmp = hero.streamer.getFrameBitmap('core_heroes', `${ent.id}:idle:${safeDir}:cutscene`, rle, cPack.palette, 2.6, 4.05, {
          bodyOcclusion: 'silhouette_opaque',
          foregroundMinLuma: 72,
          dpr: 2,
        });
      }
    }
  }

  const baked = hero?.customCanvas
    ? { canvas: hero.customCanvas, width: hero.customCanvas.width || 64, height: hero.customCanvas.height || 80, weaponSockets: hero.weaponSockets || null }
    : (kpackHeroBmp || bakeLiveHeroAsciiSprite(heroBase, hero?.appearance || null, dir, _cutsceneEquipVisScratch));

  _cutsceneHeroProxy.x = x;
  _cutsceneHeroProxy.y = y / FLOOR_SQUASH;
  _cutsceneHeroProxy.heroBase = heroBase;
  _cutsceneHeroProxy.heroForm = formId;
  _cutsceneHeroProxy.facingDir = dir;
  _cutsceneHeroProxy.aimAngle = (dir === 'W' || dir === 'NW' || dir === 'SW') ? Math.PI : -0.35;
  _cutsceneHeroProxy.lastAttackWeaponType = weaponType;
  _cutsceneHeroProxy.forceAnimState = hero?.actingState || UNIVERSAL_ANIM_STATES.IDLE;
  _cutsceneHeroProxy.actingProgress = hero?.actingProgress || 0;
  _cutsceneHeroProxy.animTime = tick;
  _cutsceneHeroProxy.appearance = hero?.appearance
    ? (hero.appearance.bladeFinish === bladeFinish ? hero.appearance : { ...hero.appearance, bladeFinish })
    : { bladeFinish };
  _cutsceneHeroProxy.equipment.leftHand = eq.leftHand;
  _cutsceneHeroProxy.equipment.rightHand = eq.rightHand;
  _cutsceneHeroProxy.equipment.neck = eq.neck;
  _cutsceneHeroProxy.equipment.armor = eq.armor;
  _cutsceneHeroProxy.equipment.helm = eq.helm;
  _cutsceneHeroProxy.stats.weaponType = weaponType;
  _cutsceneHeroProxy.stats.element = element;
  _cutsceneHeroProxy.weaponSockets = hero?.weaponSockets || baked?.weaponSockets || null;
  _cutsceneStateProxy.tick = tick;

  const isKpack = Boolean(kpackHeroBmp && baked === kpackHeroBmp && !baked.isLiveBakedHero);
  const refH = isKpack
    ? Math.max(96, Number(baked.height) || 256)
    : (baked?.isLiveBakedHero ? 98 : Math.max(48, Number(baked?.height) || 98));
  const scaleOut = Math.max(0.28, (heightPx / refH) * (isKpack ? 0.90 : HERO_DEFAULT_SCALE));
  _cutsceneRigHelpersScratch.scaleOverride = scaleOut;
  _cutsceneRigHelpersScratch.scaleOverridePreCompensated = isKpack;
  _cutsceneRigHelpersScratch.showWeaponGlint = false;
  _cutsceneRigHelpersScratch.noRim = false;
  _cutsceneRigHelpersScratch.rimColor = '#03060a';
  _cutsceneRigHelpersScratch.rimWidth = 1.25;
  _cutsceneRigHelpersScratch.rimAlpha = 0.88;

  if (opaqueBackdropAlpha > 0.01) {
    drawHeroOpaqueSilhouetteBacking(ctx, baked, x, y, scaleOut, opaqueBackdropAlpha);
  }

  return renderHeroAvatarRig(
    ctx,
    _cutsceneStateProxy,
    _cutsceneHeroProxy,
    hero?.streamer || null,
    baked,
    _cutsceneRigHelpersScratch
  );
}

/**
 * Headless / no-WebGL ASCII-quantized fallback for Tier-1 Opening shots.
 * Uses strictly cell-quantized ASCII glyphs (ZERO smooth linear/radial gradients or flat cartoon vectors).
 */
function renderAsciiQuantizedCinematicFallback(ctx, W, H, focus, p, tick) {
  const cellW = 10;
  const cellH = 14;
  const cols = Math.ceil(W / cellW);
  const rows = Math.ceil(H / cellH);
  const horizonRow = Math.floor(rows * (focus === 'chasm_fall' ? 0.16 : 0.56));
  const palettes = {
    sahra_missing: { bg: '#4a90c8', sky: '#ffe6b8', ground: '#6b655c', accent: '#f3d08b' },
    happi_search: { bg: '#090e1c', sky: '#495b7d', ground: '#374151', accent: '#38bdf8' },
    chasm_fall: { bg: '#05070e', sky: '#1e3a5f', ground: '#1b1d26', accent: '#fb923c' },
    citadel_gate: { bg: '#081224', sky: '#24416b', ground: '#4a4e57', accent: '#f59e0b' },
  };
  const pal = palettes[focus] || palettes.citadel_gate;
  const skyGlyphs = ['.', ':', '~', '-'];
  const stoneGlyphs = ['#', '=', '+', ':', '%'];

  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  const shift = Math.floor(p * 8 + tick * 0.06);
  for (let r = 0; r < rows; r += 2) {
    const isSky = r < horizonRow;
    const isAccentBand = Math.abs(r - horizonRow) <= 2;
    ctx.fillStyle = isAccentBand ? pal.accent : (isSky ? pal.sky : pal.ground);
    for (let c = 0; c < cols; c += 2) {
      const h = (c * 31 + r * 17 + shift) & 7;
      const ch = isSky ? skyGlyphs[h & 3] : stoneGlyphs[h % stoneGlyphs.length];
      ctx.fillText(ch, c * cellW, r * cellH);
    }
  }
}

/**
 * Renders a single directed Tier-1 cinematic frame through the unified 3D-to-ASCII
 * Sanctuary shader (`renderCinematicShot3D`) with the live Happi rig, live floor boss,
 * source-driven directional cast shadows, Kojima handoff camera glide, and 2.39:1 letterbox.
 */
export function renderDirectedCinematicFrame(ctx, width, height, cast, shot, progress = 0, tick = 0, opts = {}) {
  if (!ctx || !width || !height) return false;
  const W = width;
  const H = height;
  const p = Math.max(0, Math.min(1, Number(progress) || 0));
  const reducedMotion = Boolean(opts.reducedMotion);
  const envAnim = opts.envAnimIntensity === undefined ? 1 : Math.max(0, Math.min(1, Number(opts.envAnimIntensity)));
  const decorativeVfx = opts.decorativeVfx !== false;
  const anim = reducedMotion ? 0.12 : envAnim;
  const effectiveTick = tick * anim;
  const focus = shot?.cameraFocus || 'citadel_gate';
  const shotStartF = Number.isFinite(shot?.startFrame) ? shot.startFrame : (
    focus === 'sahra_missing' ? 0 : focus === 'happi_search' ? 210 : focus === 'chasm_fall' ? 420 : 630
  );
  const shotEndF = Number.isFinite(shot?.endFrame) ? shot.endFrame : (shotStartF + 210);
  const globalFrame = shotStartF + p * Math.max(1, shotEndF - shotStartF);
  const directedSample = evaluateTier1DirectorFrame(OPENING_DIRECTOR_SCENE, globalFrame, {
    viewW: W,
    viewH: H,
    liveCamTargetX: Number.isFinite(opts.liveCamTargetX) ? opts.liveCamTargetX : W * 0.5,
    liveCamTargetY: Number.isFinite(opts.liveCamTargetY) ? opts.liveCamTargetY : H * 0.5,
    reducedMotion,
  });

  // Kojima-style continuous glide on final beat (citadel_gate p >= 0.78 -> zoom 1.0, pan 0, letterbox slides out)
  const handoffEase = focus === 'citadel_gate' && p >= 0.78
    ? evalDirectorEase('easeInOutCubic', Math.min(1, (p - 0.78) / 0.22))
    : 0;
  const baseZoom = (shot?.zoomFrom || 1) + ((shot?.zoomTo || 1) - (shot?.zoomFrom || 1)) * p * (reducedMotion ? 0.25 : 1);
  const zoom = baseZoom + (1.0 - baseZoom) * handoffEase;
  const basePanX = (shot?.panX || 0) * p * (reducedMotion ? 0.2 : 1);
  const basePanY = (shot?.panY || 0) * p * (reducedMotion ? 0.2 : 1);
  const panX = basePanX * (1 - handoffEase);
  const panY = basePanY * (1 - handoffEase);

  const happiTrack = directedSample.actors.happi;
  const heroStateFor3D = cast?.hero
    ? {
        ...cast.hero,
        actingState: happiTrack?.pose || UNIVERSAL_ANIM_STATES.POSE_READY,
        actingProgress: p,
        dir: happiTrack?.dir || 'N',
      }
    : null;

  ctx.save();
  if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#05070c';
  ctx.fillRect(0, 0, W, H);

  // 1. Unified 3D-to-ASCII World Backdrop (shared _titleSceneBundle + _titleAscii, ZERO flat Canvas2D cartoons!)
  const rendered3D = renderCinematicShot3D(ctx, W, H, focus, p, effectiveTick, {
    heroState: heroStateFor3D,
    reducedMotion,
    envAnimIntensity: anim,
    passMode: opts.passMode,
  });
  if (!rendered3D) {
    renderAsciiQuantizedCinematicFallback(ctx, W, H, focus, p, effectiveTick);
  }

  // 2. Subtle pixel-crisp framing transform for live ASCII actors (camera rail is already driven in 3D)
  ctx.save();
  if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
  const actorZoom = 1 + (zoom - 1) * 0.25;
  ctx.translate(W * 0.5 - panX * 0.16, H * 0.5 - panY * 0.16);
  ctx.scale(actorZoom, actorZoom);
  ctx.translate(-W * 0.5, -H * 0.5);

  if (focus === 'citadel_gate') {
    // Incoming floor's live boss sprite standing beyond the threshold (unified ASCII sprite only — never a vector circle!)
    if (cast?.boss && (cast.boss.canvas || cast.boss.packedFrame)) {
      const bossX = W * 0.56;
      const bossY = H * 0.49;
      ctx.save();
      ctx.globalAlpha = 0.28 + p * 0.52;
      if (cast.boss.canvas) {
        const bh = Math.min(H * 0.32, 220);
        const targetScale = bh / Math.max(1, cast.boss.canvas.height || 96);
        blitGroundAnchoredSprite(
          ctx,
          { canvas: cast.boss.canvas, width: cast.boss.canvas.width || 96, height: cast.boss.canvas.height || 96 },
          bossX,
          bossY,
          targetScale,
          false,
          null,
          0,
          { alpha: 1 }
        );
      } else if (cast.boss.packedFrame) {
        drawPackedBossFrame(ctx, cast.boss.packedFrame, bossX, bossY, Math.min(H * 0.32, 200));
      }
      ctx.restore();
    }

    // Live equipped, opaque dark-rimmed Happi actor advancing across the 3D Citadel threshold
    if (happiTrack && happiTrack.visible !== false) {
      const brazierCharge = p < 0.08 ? 0 : (p < 0.34 ? Math.min(1, (p - 0.08) / 0.24) : 1);
      const cyanPulse = directedSample.lighting.cyanBrazierCharge;
      const hx4 = W * happiTrack.x;
      const hy4 = H * happiTrack.y;
      const heroH4 = Math.min(168, H * 0.24 * (happiTrack.scale || 1));
      const torchL = createLightSource({
        lightId: 'shot4_torch_left', sourceEntity: 'brazier_l', sourcePosition: { x: W * 0.36, y: H * 0.58 },
        heightZ: 68, lightType: LIGHT_TYPES.FIRE, mobility: LIGHT_MOBILITY.STATIONARY,
        color: '#fb923c', intensity: 1.05 + brazierCharge * 0.35, radius: W * 0.48,
        shadowPolicy: SHADOW_POLICIES.PROJECTED_25D, phaseSeed: 1.1,
      });
      const cyanR = createLightSource({
        lightId: 'shot4_cyan_right', sourceEntity: 'brazier_r', sourcePosition: { x: W * 0.64, y: H * 0.58 },
        heightZ: 64, lightType: LIGHT_TYPES.RUNE, mobility: LIGHT_MOBILITY.STATIONARY,
        color: '#38bdf8', intensity: 0.72 + cyanPulse * 0.75, radius: W * 0.44,
        shadowPolicy: SHADOW_POLICIES.PROJECTED_25D, phaseSeed: 2.3,
      });
      const heroShot4 = cast?.hero
        ? { ...cast.hero, actingState: happiTrack.pose || UNIVERSAL_ANIM_STATES.POSE_READY, actingProgress: p }
        : null;
      const bannerSpecs = [
        { x: W * 0.27, y: H * 0.24, sway: Math.sin(effectiveTick * 0.06) * 3.5 },
        { x: W * 0.73, y: H * 0.24, sway: Math.sin(effectiveTick * 0.06 + 1.4) * 3.5 },
      ];
      ctx.save();
      ctx.globalAlpha = 0.34 * (1 - handoffEase);
      ctx.fillStyle = '#7f1d1d';
      for (let b = 0; b < bannerSpecs.length; b++) {
        const bs = bannerSpecs[b];
        ctx.fillRect(bs.x - 5 + bs.sway * 0.35, bs.y, 10, H * 0.14);
      }
      ctx.restore();
      drawLiveHeroActor(ctx, heroShot4, hx4, hy4, heroH4, happiTrack.dir || 'N', [torchL, cyanR], 0.42, effectiveTick, 0.96);
    }
  } else if (focus === 'sahra_missing') {
    const sunKeyLight = createLightSource({
      lightId: 'shot1_morning_sun', sourceEntity: 'sun', sourcePosition: { x: W * 0.16, y: H * 0.18 },
      heightZ: 420, lightType: LIGHT_TYPES.MOON, mobility: LIGHT_MOBILITY.STATIC,
      color: '#ffe6b8', intensity: 1.05, radius: W * 0.95, shadowPolicy: SHADOW_POLICIES.PROJECTED_25D,
    });
    const walkFrac = Math.min(1, p / 0.62);
    const strideBob = walkFrac < 1 ? Math.abs(Math.sin(effectiveTick * 0.24)) * 3.5 * anim : Math.sin(effectiveTick * 0.08) * 1.0;
    const hx1 = happiTrack ? W * happiTrack.x : W * (0.24 + walkFrac * 0.16);
    const hy1 = (happiTrack ? H * happiTrack.y : H * 0.72) - strideBob;
    const heroH1 = Math.min(148, H * 0.24 * (happiTrack?.scale || 1));
    const heroShot1 = cast?.hero
      ? { ...cast.hero, actingState: happiTrack?.pose || (walkFrac < 0.98 ? UNIVERSAL_ANIM_STATES.WALK : UNIVERSAL_ANIM_STATES.POSE_READY), actingProgress: p }
      : null;
    drawLiveHeroActor(ctx, heroShot1, hx1, hy1, heroH1, happiTrack?.dir || 'E', sunKeyLight, 0.36, effectiveTick, 0.95);
  } else if (focus === 'happi_search') {
    if (p > 0.72 && !reducedMotion) {
      const quake = (p - 0.72) * 6;
      ctx.translate(Math.sin(effectiveTick * 1.9) * quake, Math.cos(effectiveTick * 2.3) * quake * 0.5);
    }
    const warmBackLight = createLightSource({
      lightId: 'shot2_village_lantern', sourceEntity: 'lantern', sourcePosition: { x: W * 0.16, y: H * 0.54 },
      heightZ: 44, lightType: LIGHT_TYPES.FIRE, mobility: LIGHT_MOBILITY.STATIONARY,
      color: '#fb923c', intensity: 1.12, radius: Math.min(W, H) * 0.36, sourceRadius: 16,
      flickerProfile: 'irregular_ember', shadowPolicy: SHADOW_POLICIES.NONE, phaseSeed: 1.4,
    });
    const fissureLight = createLightSource({
      lightId: 'shot2_fissure', sourceEntity: 'abyss_fissure', sourcePosition: { x: W * 0.62, y: H * 0.68 },
      heightZ: 12, lightType: LIGHT_TYPES.RUNE, mobility: LIGHT_MOBILITY.STATIONARY,
      color: '#38bdf8', intensity: 1.18 + p * 0.25, radius: Math.min(W, H) * 0.42, sourceRadius: 30,
      flickerProfile: 'harmonic_rune', shadowPolicy: SHADOW_POLICIES.PROJECTED_25D, phaseSeed: 0.7,
    });
    const strideBob2 = Math.abs(Math.sin(effectiveTick * 0.28)) * 4.0 * anim;
    const hx2 = happiTrack ? W * happiTrack.x : W * (0.24 + p * 0.30);
    const hy2 = (happiTrack ? H * happiTrack.y : H * 0.72) - strideBob2;
    const heroH2 = Math.min(144, H * 0.23 * (happiTrack?.scale || 1));
    const heroShot2 = cast?.hero
      ? { ...cast.hero, actingState: happiTrack?.pose || UNIVERSAL_ANIM_STATES.WALK, actingProgress: p }
      : null;
    drawLiveHeroActor(ctx, heroShot2, hx2, hy2, heroH2, happiTrack?.dir || 'E', [warmBackLight, fissureLight], 0.48, effectiveTick, 0.95);
  } else {
    // SHOT 3: chasm_fall — Live Happi plunging down the 3D Citadel stonework shaft toward glowing braziers below
    const fallCharge = p < 0.58 ? 0 : Math.min(1, (p - 0.58) / 0.26);
    const overheadPoolX = W * 0.5 + Math.sin(effectiveTick * 0.04) * 10;
    const shaftLightAlpha = Math.max(0.06, 0.26 * (1 - p * 0.75));
    ctx.fillStyle = `rgba(186, 230, 253, ${shaftLightAlpha.toFixed(3)})`;
    ctx.fillRect(Math.round(overheadPoolX - 38), 0, 76, Math.round(H * (0.28 + (1 - p) * 0.22)));
    const bottomGlow = createLightSource({
      lightId: 'shot3_citadel_depth', sourceEntity: 'citadel_depth', sourcePosition: { x: W * 0.5, y: H * 0.96 },
      heightZ: 60, lightType: LIGHT_TYPES.FIRE, mobility: LIGHT_MOBILITY.STATIC,
      color: fallCharge > 0.45 ? '#fde047' : '#f97316',
      intensity: 0.58 + p * 0.85 + fallCharge * 0.95, radius: H * (0.60 + fallCharge * 0.14),
      flickerProfile: 'irregular_ember', shadowPolicy: SHADOW_POLICIES.NONE, phaseSeed: 3.3,
    });
    const fallX = (happiTrack ? W * happiTrack.x : W * 0.5) + Math.sin(effectiveTick * 0.11) * 14 * (1 - p * 0.4);
    const fallY = happiTrack ? H * happiTrack.y : H * (0.28 + p * 0.36);
    ctx.save();
    ctx.translate(fallX, fallY);
    ctx.rotate(Math.sin(p * Math.PI * 1.4) * 0.20);
    const heroShot3 = cast?.hero
      ? { ...cast.hero, actingState: happiTrack?.pose || UNIVERSAL_ANIM_STATES.POSE_DESCEND, actingProgress: p }
      : null;
    drawLiveHeroActor(ctx, heroShot3, 0, 44, Math.min(126, H * 0.21 * (happiTrack?.scale || 1)), 'S', bottomGlow, 0.0, effectiveTick, 0.95);
    ctx.restore();

    // Crisp quantized ASCII rushing wind & rising brazier ember flecks (zero gradients, zero vector ribbons)
    if (decorativeVfx && !reducedMotion) {
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let di = 0; di < 12; di++) {
        const dx = W * (0.24 + ((di * 53) % 52) * 0.01);
        const dy = H - ((di * 97 + effectiveTick * 14) % H);
        ctx.fillStyle = di % 3 === 0 ? 'rgba(251, 146, 60, 0.72)' : 'rgba(186, 230, 253, 0.52)';
        ctx.fillText(di % 3 === 0 ? '*' : (di % 2 === 0 ? '|' : ':'), Math.round(dx), Math.round(dy));
      }
    }
  }

  ctx.restore(); // exit actor framing transform

  // D2R part6 @ 01:55–02:00: Crisp 1–2 frame impact flash -> black cuts entering/exiting the chasm fall,
  // smooth short dissolves elsewhere.
  if (focus === 'chasm_fall') {
    if (p < 0.024) {
      ctx.fillStyle = `rgba(224, 242, 254, ${(0.82 * (1 - p / 0.024)).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    } else if (p >= 0.935 && p < 0.962) {
      ctx.fillStyle = 'rgba(255, 247, 237, 0.88)';
      ctx.fillRect(0, 0, W, H);
    } else if (p >= 0.962) {
      ctx.fillStyle = '#030408';
      ctx.fillRect(0, 0, W, H);
    }
  } else if (focus === 'citadel_gate' && p < 0.028) {
    ctx.fillStyle = `rgba(255, 237, 213, ${(0.62 * (1 - p / 0.028)).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  } else {
    let dissolveAlpha = 0;
    if (p < 0.07) {
      dissolveAlpha = (1 - p / 0.07) * 0.78;
    } else if (p > 0.92 && focus !== 'citadel_gate') {
      dissolveAlpha = ((p - 0.92) / 0.08) * 0.72;
    }
    if (dissolveAlpha > 0.01) {
      ctx.fillStyle = `rgba(3, 4, 8, ${dissolveAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  // Crisp 2.39:1 widescreen letterbox slide-in/out (retracts smoothly during Kojima handoff!)
  const targetRatio = Number.isFinite(directedSample?.dialogue?.letterboxRatio)
    ? directedSample.dialogue.letterboxRatio
    : (shot?.letterboxRatio || 0.095);
  const barH = Math.round(H * targetRatio * (1 - handoffEase));
  if (barH > 0) {
    ctx.fillStyle = '#030408';
    ctx.fillRect(0, 0, W, barH);
    ctx.fillRect(0, H - barH, W, barH);
    ctx.fillStyle = `rgba(212, 169, 56, ${(0.35 * (1 - handoffEase)).toFixed(3)})`;
    ctx.fillRect(0, barH, W, 1);
    ctx.fillRect(0, H - barH - 1, W, 1);
  }

  ctx.restore();
  return true;
}

export function createPresentationState(options = {}) {
  const skipOpening = Boolean(options.skipOpening);
  const skipTutorial = Boolean(options.skipTutorial);
  const reducedMotion = Boolean(options.reducedMotion);
  const fsm = createCinematicStateMachine(skipOpening ? CINEMATIC_STATES.IDLE : CINEMATIC_STATES.PLAY);
  return {
    fsm,
    triggerLedger: createTriggerLedger(options.seenTriggers || []),
    cast: options.cast || refreshCinematicCast({}),
    opening: {
      active: !skipOpening,
      paused: false,
      completed: skipOpening,
      skipped: false,
      frame: skipOpening ? OPENING_TOTAL_FRAMES : 0,
      beatIndex: skipOpening ? OPENING_SHOT_LIST.length - 1 : 0,
      shotIndex: skipOpening ? OPENING_SHOT_LIST.length - 1 : 0,
      reducedMotion,
    },
    tutorial: {
      enabled: !skipTutorial,
      completed: skipTutorial,
      stepIndex: 0,
      moveAccumPx: 0,
      sawDash: false,
      sawAttackOrLoot: false,
      lastPlayerX: null,
      lastPlayerY: null,
      initialKills: 0,
    },
    bossCue: {
      active: false,
      slot: null,
      kind: null,
      bossId: null,
      motifId: null,
      triggerId: null,
      frame: 0,
      totalFrames: 0,
      fastForwardMult: 1,
      controlsLocked: false,
      x: 640,
      y: 210,
      targetY: 210,
      cameraZoom: 1,
      cameraTargetX: 640,
      cameraTargetY: 210,
      letterboxRatio: 0,
      heroActingState: null,
      bossActingState: null,
      speaker: '',
      subtitle: '',
      accentHex: '#38bdf8',
      label: '',
    },
  };
}

export function getActiveOpeningBeat(pres) {
  if (!pres?.opening?.active) return null;
  const f = pres.opening.frame;
  for (let i = 0; i < OPENING_SHOT_LIST.length; i++) {
    const b = OPENING_SHOT_LIST[i];
    if (f >= b.startFrame && f < b.endFrame) {
      return {
        ...b,
        index: i,
        totalBeats: OPENING_SHOT_LIST.length,
        totalShots: OPENING_SHOT_LIST.length,
        progress: (f - b.startFrame) / Math.max(1, b.endFrame - b.startFrame),
        overallProgress: f / Math.max(1, OPENING_TOTAL_FRAMES),
      };
    }
  }
  return null;
}

export function pauseOpeningCinematic(pres) {
  if (!pres?.opening?.active) return false;
  pres.opening.paused = true;
  if (pres.fsm) transitionCinematicState(pres.fsm, CINEMATIC_STATES.PAUSE);
  return true;
}

export function resumeOpeningCinematic(pres) {
  if (!pres?.opening?.active) return false;
  pres.opening.paused = false;
  if (pres.fsm) transitionCinematicState(pres.fsm, CINEMATIC_STATES.PLAY);
  return true;
}

export function stepOpeningBeat(pres, advanceFrames = 1) {
  if (!pres?.opening?.active) return { active: false, justCompleted: false, beat: null };
  if (pres.opening.paused) return { active: true, paused: true, justCompleted: false, beat: getActiveOpeningBeat(pres) };
  const step = pres.opening.reducedMotion ? advanceFrames * 2 : advanceFrames;
  pres.opening.frame += step;
  if (pres.opening.frame >= OPENING_TOTAL_FRAMES) {
    pres.opening.frame = OPENING_TOTAL_FRAMES;
    pres.opening.active = false;
    pres.opening.paused = false;
    pres.opening.completed = true;
    pres.opening.beatIndex = OPENING_SHOT_LIST.length - 1;
    pres.opening.shotIndex = OPENING_SHOT_LIST.length - 1;
    if (pres.triggerLedger) markTriggerPlayed(pres.triggerLedger, 'opening_citadel_descent');
    if (pres.fsm) {
      transitionCinematicState(pres.fsm, CINEMATIC_STATES.COMPLETE);
      transitionCinematicState(pres.fsm, CINEMATIC_STATES.HANDOFF);
    }
    return { active: false, justCompleted: true, beat: null };
  }
  const beat = getActiveOpeningBeat(pres);
  if (beat) {
    pres.opening.beatIndex = beat.index;
    pres.opening.shotIndex = beat.index;
  }
  return { active: true, paused: false, justCompleted: false, beat };
}

export function skipCitadelOpening(pres) {
  if (!pres?.opening) return false;
  if (!pres.opening.active && pres.opening.completed) return false;
  pres.opening.active = false;
  pres.opening.paused = false;
  pres.opening.completed = true;
  pres.opening.skipped = true;
  pres.opening.frame = OPENING_TOTAL_FRAMES;
  if (pres.triggerLedger) markTriggerPlayed(pres.triggerLedger, 'opening_citadel_descent');
  if (pres.fsm) {
    transitionCinematicState(pres.fsm, CINEMATIC_STATES.SKIP);
    transitionCinematicState(pres.fsm, CINEMATIC_STATES.HANDOFF);
  }
  return true;
}

export function buildArenaSceneBlock(slot = 'boss_intro', context = {}) {
  const safeSlot = SCENE_BLOCK_SLOTS.includes(slot) ? slot : 'boss_intro';
  const bossId = String(context.bossId || 'frost');
  const spec = MILESTONE_BOSS_CUES[bossId] || buildBossCueEntry(
    bossId,
    context.accentHex || '#d4a24c',
    `${bossId.toUpperCase()} · ASCENSION DUEL`,
    `${bossId.toUpperCase()} · SEAL BROKEN`,
    90,
    UNIVERSAL_ANIM_STATES.POSE_READY,
    UNIVERSAL_ANIM_STATES.POSE_KNEEL,
    'Stand ready—the chamber warden steps into the ring.',
    'The warden falls and the deeper seal turns.'
  );
  const posX = Number(context.x ?? context.pos?.x ?? context.bossEntity?.x) || 640;
  const posY = Number(context.y ?? context.pos?.y ?? context.bossEntity?.y) || 210;
  const floor = Math.max(1, Math.floor(Number(context.floor || context.mainLevelIndex || 1)));
  const rotationTier = context.rotationTier === 2 || floor > 15 ? 2 : 1;

  if (safeSlot === 'floor_arrival') {
    return {
      slot: 'floor_arrival',
      kind: 'floor_arrival',
      bossId,
      motifId: spec.motifId,
      triggerId: context.triggerId || `floor_arrival_L${floor}_R${rotationTier}`,
      totalFrames: context.durationFrames || 72,
      controlsLocked: context.controlsLocked !== false,
      x: posX,
      y: posY,
      targetY: posY,
      cameraZoom: context.cameraZoom || 1.12,
      cameraTargetX: posX,
      cameraTargetY: posY,
      letterboxRatio: 0.075,
      heroActingState: UNIVERSAL_ANIM_STATES.POSE_DESCEND,
      bossActingState: UNIVERSAL_ANIM_STATES.POSE_READY,
      speaker: context.speaker || 'Dacer',
      subtitle: context.subtitle || `Floor ${floor} · Rotation ${rotationTier} Chamber`,
      accentHex: context.accentHex || spec.accentHex,
      label: context.label || `FLOOR ${floor} · ${String(context.biomeName || 'CITADEL').toUpperCase()}`,
    };
  }
  if (safeSlot === 'boss_outro') {
    return {
      slot: 'boss_outro',
      kind: bossId === 'frost' ? 'frost_shatter' : 'boss_outro',
      bossId,
      motifId: spec.motifId,
      triggerId: context.triggerId || `boss_outro_${bossId}_L${floor}_R${rotationTier}`,
      totalFrames: context.durationFrames || 66,
      controlsLocked: Boolean(context.controlsLocked),
      x: posX,
      y: posY,
      targetY: posY,
      cameraZoom: context.cameraZoom || 1.14,
      cameraTargetX: posX,
      cameraTargetY: posY,
      letterboxRatio: 0.07,
      heroActingState: UNIVERSAL_ANIM_STATES.POSE_READY,
      bossActingState: spec.outroActingState || UNIVERSAL_ANIM_STATES.POSE_KNEEL,
      speaker: context.speaker || spec.entranceLabel.split(' · ')[0],
      subtitle: context.subtitle || spec.outroLine,
      accentHex: context.accentHex || spec.accentHex,
      label: context.label || spec.defeatLabel,
    };
  }
  if (safeSlot === 'floor_descent') {
    return {
      slot: 'floor_descent',
      kind: 'floor_descent',
      bossId,
      motifId: spec.motifId,
      triggerId: context.triggerId || `floor_descent_L${floor}_R${rotationTier}`,
      totalFrames: context.durationFrames || 64,
      controlsLocked: context.controlsLocked !== false,
      x: posX,
      y: posY,
      targetY: posY,
      cameraZoom: context.cameraZoom || 1.10,
      cameraTargetX: posX,
      cameraTargetY: posY,
      letterboxRatio: 0.08,
      heroActingState: UNIVERSAL_ANIM_STATES.POSE_CHANNEL,
      bossActingState: null,
      speaker: context.speaker || 'Dacer',
      subtitle: context.subtitle || `Descending past Floor ${floor} toward the deeper seal.`,
      accentHex: context.accentHex || '#d4a938',
      label: context.label || `DESCENT · FLOOR ${floor + 1}`,
    };
  }
  return {
    slot: 'boss_intro',
    kind: bossId === 'frost' ? 'frost_entrance' : 'boss_intro',
    bossId,
    motifId: spec.motifId,
    triggerId: context.triggerId || `boss_intro_${bossId}_L${floor}_R${rotationTier}`,
    totalFrames: context.durationFrames || spec.durationFrames || 96,
    controlsLocked: context.controlsLocked !== false,
    x: posX,
    y: posY,
    targetY: Number.isFinite(context.targetY) ? context.targetY : posY,
    cameraZoom: context.cameraZoom || spec.cameraZoom || 1.16,
    cameraTargetX: posX,
    cameraTargetY: Number.isFinite(context.targetY) ? context.targetY : posY,
    letterboxRatio: spec.letterboxRatio || 0.085,
    heroActingState: UNIVERSAL_ANIM_STATES.POSE_READY,
    bossActingState: spec.introActingState || UNIVERSAL_ANIM_STATES.POSE_TAUNT,
    speaker: context.speaker || spec.entranceLabel.split(' · ')[0],
    subtitle: context.line || context.subtitle || spec.introLine,
    accentHex: context.accentHex || spec.accentHex,
    label: context.label || spec.entranceLabel,
  };
}

export function startArenaSceneBlock(pres, slot = 'boss_intro', context = {}) {
  if (!pres?.bossCue) return null;
  const block = buildArenaSceneBlock(slot, context);
  const reduced = Boolean(pres.opening?.reducedMotion);
  const totalFrames = reduced ? Math.min(36, block.totalFrames) : block.totalFrames;
  const cue = pres.bossCue;
  cue.active = true;
  cue.slot = block.slot;
  cue.kind = block.kind;
  cue.bossId = block.bossId;
  cue.motifId = block.motifId;
  cue.triggerId = block.triggerId;
  cue.frame = 0;
  cue.totalFrames = totalFrames;
  cue.fastForwardMult = 1;
  cue.controlsLocked = block.controlsLocked;
  cue.x = block.x;
  cue.y = block.y;
  cue.targetY = block.targetY;
  cue.cameraZoom = block.cameraZoom;
  cue.cameraBlend = 0;
  cue.cameraTargetX = block.cameraTargetX;
  cue.cameraTargetY = block.cameraTargetY;
  cue.letterboxRatio = block.letterboxRatio;
  cue.heroActingState = block.heroActingState;
  cue.bossActingState = block.bossActingState;
  cue.speaker = block.speaker;
  cue.subtitle = block.subtitle;
  cue.subtitleLine = block.subtitle;
  cue.accentHex = block.accentHex;
  cue.label = block.label;
  // Back bossCue with the pure Anvil2D TimelineSequencer for smooth HANDOFF -> RECOVERY release
  if (!cue._timelineRunner) cue._timelineRunner = createTimelineRunner();
  loadTimelineClip(cue._timelineRunner, {
    totalFrames,
    handoffFrames: reduced ? 0 : 8,
    controlsLocked: block.controlsLocked,
    cameraZoom: block.cameraZoom,
    cameraX: block.cameraTargetX,
    cameraY: block.cameraTargetY,
    letterbox: block.letterboxRatio,
    heroPose: block.heroActingState,
    actorPose: block.bossActingState,
    tracks: {
      cameraZoom: [
        { frame: 0, value: 1 },
        { frame: Math.round(totalFrames * 0.18), value: block.cameraZoom, easing: TIMELINE_EASINGS.EASE_OUT_CUBIC },
        { frame: Math.round(totalFrames * 0.82), value: block.cameraZoom },
        { frame: totalFrames, value: 1, easing: TIMELINE_EASINGS.EASE_IN_OUT_CUBIC },
      ],
      letterbox: [
        { frame: 0, value: 0 },
        { frame: Math.round(totalFrames * 0.15), value: block.letterboxRatio, easing: TIMELINE_EASINGS.EASE_OUT_CUBIC },
        { frame: Math.round(totalFrames * 0.85), value: block.letterboxRatio },
        { frame: totalFrames, value: 0, easing: TIMELINE_EASINGS.EASE_IN_OUT_CUBIC },
      ],
    },
  }, true);
  if (block.kind === 'frost_entrance' && context.bossEntity) {
    context.bossEntity.y = -32;
  }
  if (context.bossEntity && block.bossActingState) {
    context.bossEntity.actingState = block.bossActingState;
    context.bossEntity.actingProgress = 0;
  }
  const heroEnt = context.player || context.heroEntity || null;
  if (heroEnt && block.heroActingState) {
    heroEnt.forceAnimState = block.heroActingState;
    heroEnt.actingState = block.heroActingState;
    heroEnt.actingProgress = 0;
  }
  return cue;
}

export function startFrostEntranceCue(pres, bossEntity) {
  if (!pres?.bossCue || !bossEntity) return null;
  return startArenaSceneBlock(pres, 'boss_intro', {
    bossId: bossEntity.bossId || 'frost',
    bossEntity,
    x: bossEntity.x,
    y: 210,
    targetY: 210,
    accentHex: bossEntity.accentHex || '#38bdf8',
    durationFrames: FROST_ENTRANCE_FRAMES,
    controlsLocked: true,
  });
}

export function startFrostShatterCue(pres, x, y) {
  if (!pres?.bossCue) return null;
  return startArenaSceneBlock(pres, 'boss_outro', {
    bossId: 'frost',
    x,
    y,
    durationFrames: 54,
    controlsLocked: false,
  });
}

export function startMilestoneBossCue(pres, bossId, phase = 'entrance', pos = { x: 640, y: 210 }, extra = {}) {
  if (!pres?.bossCue) return null;
  const isDefeat = phase === 'defeat';
  const slot = isDefeat ? 'boss_outro' : 'boss_intro';
  const cue = startArenaSceneBlock(pres, slot, {
    bossId,
    pos,
    controlsLocked: extra.controlsLocked ?? false,
    ...extra,
  });
  if (cue) {
    cue.kind = isDefeat ? 'milestone_defeat' : 'milestone_entrance';
  }
  return cue;
}

export function startRotationTransitionCue(pres, rotationTier = 2, ngPlus = 0) {
  if (!pres?.bossCue) return null;
  const total = pres.opening?.reducedMotion ? 30 : 84;
  const label = ngPlus > 0
    ? `NG+${ngPlus} · ROTATION ${rotationTier} ESCALATION`
    : `ROTATION ${rotationTier} · DEEPER CITADEL SEAL`;
  const cue = pres.bossCue;
  cue.active = true;
  cue.slot = 'floor_descent';
  cue.kind = 'rotation_transition';
  cue.bossId = `rotation_${rotationTier}`;
  cue.motifId = 'chronos_chime';
  cue.triggerId = `rotation_transition_R${rotationTier}_NG${ngPlus}`;
  cue.frame = 0;
  cue.totalFrames = total;
  cue.fastForwardMult = 1;
  cue.controlsLocked = false;
  cue.x = 640;
  cue.y = 210;
  cue.targetY = 210;
  cue.cameraZoom = 1.06;
  cue.cameraTargetX = 640;
  cue.cameraTargetY = 210;
  cue.letterboxRatio = 0.06;
  cue.heroActingState = null;
  cue.bossActingState = null;
  cue.speaker = 'Dacer';
  cue.subtitle = label;
  cue.accentHex = rotationTier >= 2 ? '#f97316' : '#d4a24c';
  cue.label = label;
  return cue;
}

export function fastForwardBossCue(pres, multiplier = 3) {
  if (!pres?.bossCue?.active) return false;
  pres.bossCue.fastForwardMult = Math.max(1, Math.min(6, Math.round(Number(multiplier) || 3)));
  return true;
}

function releaseCueActingOverrides(cue, enemies = [], player = null) {
  if (player) {
    if (player.forceAnimState === cue.heroActingState) player.forceAnimState = null;
    if (player.actingState === cue.heroActingState) player.actingState = null;
    player.actingProgress = 0;
  }
  for (let i = 0; i < enemies.length; i++) {
    const en = enemies[i];
    if (en && en.isBoss) {
      en.actingState = null;
      en.actingProgress = 0;
    }
  }
}

export function skipBossCue(pres, enemies = [], player = null) {
  if (!pres?.bossCue?.active) return false;
  const cue = pres.bossCue;
  if (cue.kind === 'frost_entrance') {
    const frost = enemies.find((e) => e.isBoss && (e.bossId === 'frost' || e.entityId === 'frost'));
    if (frost) frost.y = cue.targetY || 210;
  }
  releaseCueActingOverrides(cue, enemies, player);
  if (cue._timelineRunner) skipTimelineToHandoff(cue._timelineRunner);
  if (pres.triggerLedger && cue.triggerId) markTriggerPlayed(pres.triggerLedger, cue.triggerId);
  cue.active = false;
  cue.controlsLocked = false;
  cue.fastForwardMult = 1;
  cue.frame = cue.totalFrames;
  return true;
}

const _cueStepResultScratch = {
  active: false,
  controlsLocked: false,
  justCompleted: false,
  remainingSec: 0,
  progress: 0,
  slot: null,
  bossId: null,
  motifId: null,
  cameraZoom: 1,
  cameraTargetX: 640,
  cameraTargetY: 210,
  letterboxRatio: 0,
};

const _tlStepScratch = {
  state: 'IDLE',
  frame: 0,
  totalFrames: 1,
  progress: 0,
  controlsLocked: false,
  cameraZoom: 1,
  cameraX: 0,
  cameraY: 0,
  letterbox: 0,
  heroPose: null,
  actorPose: null,
  justEnteredHandoff: false,
  justCompleted: false,
};

export function stepBossCueFrame(pres, enemies = [], player = null) {
  const cue = pres?.bossCue;
  if (!cue?.active) {
    _cueStepResultScratch.active = false;
    _cueStepResultScratch.controlsLocked = false;
    _cueStepResultScratch.justCompleted = false;
    _cueStepResultScratch.remainingSec = 0;
    _cueStepResultScratch.progress = 0;
    _cueStepResultScratch.slot = null;
    _cueStepResultScratch.bossId = null;
    _cueStepResultScratch.motifId = null;
    _cueStepResultScratch.cameraZoom = 1;
    _cueStepResultScratch.letterboxRatio = 0;
    return _cueStepResultScratch;
  }

  const stepInc = Math.max(1, Number(cue.fastForwardMult) || 1);
  cue.frame += stepInc;
  const tlStep = cue._timelineRunner ? stepTimeline(cue._timelineRunner, stepInc, _tlStepScratch) : null;
  const t = Math.min(1, cue.frame / Math.max(1, cue.totalFrames));
  const rampIn = Math.min(1, t / 0.18);
  const rampOut = Math.min(1, (1 - t) / 0.2);
  cue.cameraBlend = Math.max(0, Math.min(1, Math.min(rampIn, rampOut)));

  if (player && cue.heroActingState) {
    player.forceAnimState = cue.heroActingState;
    player.actingState = cue.heroActingState;
    player.actingProgress = t;
  }

  let focusBoss = null;
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (e && e.isBoss && (!cue.bossId || e.bossId === cue.bossId || e.entityId === cue.bossId)) {
      focusBoss = e;
      break;
    }
  }
  if (focusBoss && cue.bossActingState) {
    focusBoss.actingState = cue.bossActingState;
    focusBoss.actingProgress = t;
  }

  if (cue.kind === 'frost_entrance' && focusBoss) {
    const eased = 1 - Math.pow(1 - t, 3);
    const destY = cue.targetY || 210;
    focusBoss.y = -32 + (destY + 32) * eased;
    cue.x = focusBoss.x;
    cue.y = focusBoss.y;
    cue.cameraTargetX = focusBoss.x;
    cue.cameraTargetY = focusBoss.y;
  } else if (focusBoss) {
    cue.x = focusBoss.x;
    cue.y = focusBoss.y;
    cue.cameraTargetX = focusBoss.x;
    cue.cameraTargetY = focusBoss.y;
  }

  if (cue.frame >= cue.totalFrames || (tlStep && tlStep.justCompleted)) {
    releaseCueActingOverrides(cue, enemies, player);
    if (pres.triggerLedger && cue.triggerId) markTriggerPlayed(pres.triggerLedger, cue.triggerId);
    cue.active = false;
    cue.controlsLocked = false;
    cue.fastForwardMult = 1;
    _cueStepResultScratch.active = false;
    _cueStepResultScratch.controlsLocked = false;
    _cueStepResultScratch.justCompleted = true;
    _cueStepResultScratch.remainingSec = 0;
    _cueStepResultScratch.progress = 1;
    _cueStepResultScratch.slot = cue.slot;
    _cueStepResultScratch.bossId = cue.bossId;
    _cueStepResultScratch.motifId = cue.motifId;
    _cueStepResultScratch.cameraZoom = 1;
    _cueStepResultScratch.letterboxRatio = 0;
    return _cueStepResultScratch;
  }

  const remainingFrames = Math.max(0, cue.totalFrames - cue.frame);
  const envIn = t < 0.15 ? (t / 0.15) : (t > 0.85 ? ((1 - t) / 0.15) : 1);
  const effectiveLock = tlStep ? Boolean(cue.controlsLocked && tlStep.controlsLocked) : Boolean(cue.controlsLocked);
  _cueStepResultScratch.active = true;
  _cueStepResultScratch.controlsLocked = effectiveLock;
  _cueStepResultScratch.justCompleted = false;
  _cueStepResultScratch.remainingSec = Number((remainingFrames / 60).toFixed(1));
  _cueStepResultScratch.progress = t;
  _cueStepResultScratch.slot = cue.slot;
  _cueStepResultScratch.bossId = cue.bossId;
  _cueStepResultScratch.motifId = cue.motifId;
  _cueStepResultScratch.cameraZoom = tlStep ? tlStep.cameraZoom : (1 + ((cue.cameraZoom || 1) - 1) * envIn);
  _cueStepResultScratch.cameraTargetX = cue.cameraTargetX || cue.x;
  _cueStepResultScratch.cameraTargetY = cue.cameraTargetY || cue.y;
  _cueStepResultScratch.letterboxRatio = tlStep ? tlStep.letterbox : ((cue.letterboxRatio || 0) * envIn);
  return _cueStepResultScratch;
}

export function resetTutorialForRun(pres, combat, waveNum = 1) {
  if (!pres?.tutorial) return;
  if (waveNum !== 1 || !pres.tutorial.enabled) {
    pres.tutorial.completed = true;
    return;
  }
  pres.tutorial.completed = false;
  pres.tutorial.stepIndex = 0;
  pres.tutorial.moveAccumPx = 0;
  pres.tutorial.sawDash = false;
  pres.tutorial.sawAttackOrLoot = false;
  pres.tutorial.lastPlayerX = combat?.player?.x ?? null;
  pres.tutorial.lastPlayerY = combat?.player?.y ?? null;
  pres.tutorial.initialKills = combat?.player?.kills || 0;
}

export function stepActionTutorial(pres, combat, director, backpackCount = 0) {
  const tut = pres?.tutorial;
  if (!tut || !tut.enabled || tut.completed || !combat) return null;
  if ((director?.wave || 1) > 2) {
    tut.completed = true;
    return null;
  }

  const p = combat.player;
  if (tut.lastPlayerX !== null && tut.lastPlayerY !== null) {
    tut.moveAccumPx += Math.hypot(p.x - tut.lastPlayerX, p.y - tut.lastPlayerY);
  }
  tut.lastPlayerX = p.x;
  tut.lastPlayerY = p.y;

  if (p.dashActiveFrames > 0) {
    tut.sawDash = true;
  }
  if (p.kills > tut.initialKills || (combat.groundDrops && combat.groundDrops.length === 0 && backpackCount > 0)) {
    tut.sawAttackOrLoot = true;
  }

  if (tut.stepIndex === 0 && tut.moveAccumPx >= 90) {
    tut.stepIndex = 1;
  } else if (tut.stepIndex === 1 && tut.sawDash) {
    tut.stepIndex = (combat.telegraphs && combat.telegraphs.length > 0) ? 2 : 3;
  } else if (tut.stepIndex === 2 && (!combat.telegraphs || combat.telegraphs.length === 0)) {
    tut.stepIndex = 3;
  }

  if (tut.stepIndex >= 2 && (tut.sawAttackOrLoot || ((director?.wave || 1) >= 2 && p.kills > tut.initialKills))) {
    tut.completed = true;
    return null;
  }

  return TUTORIAL_STEPS[tut.stepIndex] || null;
}

// ---------------------------------------------------------------------------
// TIER 1 IN-ENGINE TIMELINE DIRECTOR (4-Track Data-Driven Cutscene Architecture)
// ---------------------------------------------------------------------------
// Tracks per scene:
//   - cameraTrack:         smooth ease-in/out pan, zoom, and Kojima continuous glide into live camera
//   - actorTrack:          explicit facing, walk/stop, cast/emote poses, foot-locked opaque dark-rimmed actors
//   - lightingAndVfxTrack: diegetic warm torch pools, charging cyan braziers (0.35–0.55s anticipation), shadow shifts, ASCII cues
//   - dialogueTrack:       restrained, non-expository captions synced to visual beats + 2.39:1 letterbox slide-in/out

function clamp01(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

function evalDirectorEase(easeName, uRaw) {
  const u = clamp01(uRaw);
  if (easeName === 'easeInCubic') return u * u * u;
  return evalEasing(easeName || TIMELINE_EASINGS.EASE_IN_OUT_CUBIC, u);
}

function sampleNormalizedNumericTrack(track, tNorm, fallback = 0) {
  if (!Array.isArray(track) || track.length === 0) return fallback;
  // Support legacy { frame, value } tracks via engine sampleNumericTrack
  if (Object.prototype.hasOwnProperty.call(track[0], 'frame')) {
    return sampleNumericTrack(track, tNorm, fallback);
  }
  const t = clamp01(tNorm);
  if (t <= track[0].t) return Number(track[0].v);
  const last = track[track.length - 1];
  if (t >= last.t) return Number(last.v);
  for (let i = 0; i < track.length - 1; i++) {
    const a = track[i];
    const b = track[i + 1];
    if (t >= a.t && t <= b.t) {
      const span = b.t - a.t;
      if (span <= 1e-6) return Number(b.v);
      const u = evalDirectorEase(b.ease || a.ease || TIMELINE_EASINGS.EASE_IN_OUT_CUBIC, (t - a.t) / span);
      return Number(a.v) + (Number(b.v) - Number(a.v)) * u;
    }
  }
  return Number(last.v);
}

function sampleNormalizedDiscreteTrack(track, tNorm, fallback = null) {
  if (!Array.isArray(track) || track.length === 0) return fallback;
  if (Object.prototype.hasOwnProperty.call(track[0], 'frame')) {
    return sampleDiscreteTrack(track, tNorm, fallback);
  }
  const t = clamp01(tNorm);
  let chosen = fallback;
  for (let i = 0; i < track.length; i++) {
    if (track[i].t <= t) chosen = track[i].v;
    else break;
  }
  return chosen;
}

function interpolateActorTrack(keyframes, tNorm) {
  if (!Array.isArray(keyframes) || keyframes.length === 0) return null;
  const t = clamp01(tNorm);
  if (t <= keyframes[0].t) {
    return {
      ...keyframes[0],
      visible: keyframes[0].visible !== false,
      footLocked: true,
      opaqueBacking: true,
      rimColor: keyframes[0].rimColor || '#fde68a',
    };
  }
  const last = keyframes[keyframes.length - 1];
  if (t >= last.t) {
    return {
      ...last,
      visible: last.visible !== false,
      footLocked: true,
      opaqueBacking: true,
      rimColor: last.rimColor || '#fde68a',
    };
  }
  for (let i = 0; i < keyframes.length - 1; i++) {
    const a = keyframes[i];
    const b = keyframes[i + 1];
    if (t >= a.t && t <= b.t) {
      const span = Math.max(1e-6, b.t - a.t);
      const u = evalDirectorEase(b.ease || a.ease || TIMELINE_EASINGS.EASE_IN_OUT_CUBIC, (t - a.t) / span);
      return {
        id: a.id || b.id,
        x: a.x + (b.x - a.x) * u,
        y: a.y + (b.y - a.y) * u,
        scale: (a.scale ?? 1) + ((b.scale ?? 1) - (a.scale ?? 1)) * u,
        dir: u < 0.92 ? a.dir : b.dir,
        pose: u < 0.92 ? a.pose : b.pose,
        visible: u < 0.98 ? (a.visible !== false) : (b.visible !== false),
        footLocked: true,
        opaqueBacking: true,
        rimColor: b.rimColor || a.rimColor || '#fde68a',
      };
    }
  }
  return { ...last, visible: last.visible !== false, footLocked: true, opaqueBacking: true };
}

export const OPENING_DIRECTOR_SCENE = Object.freeze({
  sceneId: 'opening_citadel_descent',
  cinematicId: 'opening_citadel_descent',
  tier: 1,
  totalFrames: OPENING_TOTAL_FRAMES,
  fps: 60,
  letterboxAspect: '2.39:1',
  cameraTrack: Object.freeze({
    x: [
      { t: 0.00, v: -28, ease: 'easeInOutCubic' },
      { t: 0.25, v: 28, ease: 'easeInOutCubic' },
      { t: 0.50, v: 56, ease: 'easeInOutCubic' },
      { t: 0.75, v: 0, ease: 'easeOutCubic' },
      { t: 0.92, v: 0, ease: 'easeInOutCubic' },
      { t: 1.00, v: 0, ease: 'easeOutCubic' },
    ],
    y: [
      { t: 0.00, v: -8, ease: 'easeInOutCubic' },
      { t: 0.25, v: 0, ease: 'easeInOutCubic' },
      { t: 0.50, v: 18, ease: 'easeInOutCubic' },
      { t: 0.75, v: -20, ease: 'easeOutCubic' },
      { t: 0.92, v: -6, ease: 'easeInOutCubic' },
      { t: 1.00, v: 0, ease: 'easeOutCubic' },
    ],
    zoom: [
      { t: 0.00, v: 1.02, ease: 'easeInOutCubic' },
      { t: 0.25, v: 1.12, ease: 'easeInOutCubic' },
      { t: 0.50, v: 1.18, ease: 'easeInOutCubic' },
      { t: 0.75, v: 1.24, ease: 'easeOutCubic' },
      { t: 0.92, v: 1.08, ease: 'easeInOutCubic' },
      { t: 1.00, v: 1.00, ease: 'easeOutCubic' },
    ],
    handoffToLiveCam: [
      { t: 0.00, v: 0.0, ease: 'linear' },
      { t: 0.91, v: 0.0, ease: 'linear' },
      { t: 1.00, v: 1.0, ease: 'easeInOutCubic' },
    ],
  }),
  actorTrack: Object.freeze({
    happi: Object.freeze([
      { t: 0.00, id: 'happi', x: 0.24, y: 0.68, scale: 1.00, dir: 'E', pose: UNIVERSAL_ANIM_STATES.WALK, visible: true, rimColor: '#fef3c7', ease: 'easeOutCubic' },
      { t: 0.16, id: 'happi', x: 0.40, y: 0.68, scale: 1.00, dir: 'E', pose: UNIVERSAL_ANIM_STATES.POSE_READY, visible: true, rimColor: '#fef3c7', ease: 'easeInOutCubic' },
      { t: 0.26, id: 'happi', x: 0.24, y: 0.67, scale: 0.96, dir: 'E', pose: UNIVERSAL_ANIM_STATES.WALK, visible: true, rimColor: '#fb923c', ease: 'easeInOutCubic' },
      { t: 0.49, id: 'happi', x: 0.54, y: 0.67, scale: 0.96, dir: 'E', pose: UNIVERSAL_ANIM_STATES.WALK, visible: true, rimColor: '#38bdf8', ease: 'easeInCubic' },
      { t: 0.50, id: 'happi', x: 0.50, y: 0.28, scale: 0.92, dir: 'S', pose: UNIVERSAL_ANIM_STATES.POSE_DESCEND, visible: true, rimColor: '#bae6fd', ease: 'linear' },
      { t: 0.74, id: 'happi', x: 0.50, y: 0.62, scale: 0.94, dir: 'S', pose: UNIVERSAL_ANIM_STATES.POSE_DESCEND, visible: true, rimColor: '#fb923c', ease: 'easeOutCubic' },
      { t: 0.76, id: 'happi', x: 0.50, y: 0.80, scale: 1.06, dir: 'N', pose: UNIVERSAL_ANIM_STATES.WALK, visible: true, rimColor: '#fb923c', ease: 'easeOutCubic' },
      { t: 0.90, id: 'happi', x: 0.50, y: 0.73, scale: 1.02, dir: 'N', pose: UNIVERSAL_ANIM_STATES.POSE_READY, visible: true, rimColor: '#38bdf8', ease: 'easeInOutCubic' },
      { t: 1.00, id: 'happi', x: 0.50, y: 0.70, scale: 1.00, dir: 'N', pose: UNIVERSAL_ANIM_STATES.IDLE, visible: true, rimColor: '#fde68a', ease: 'easeOutCubic' },
    ]),
    sahra_ribbon: Object.freeze([
      { t: 0.00, id: 'sahra_ribbon', x: 0.47, y: 0.63, scale: 1.0, dir: 'E', pose: 'flutter', visible: true, rimColor: '#fb7185' },
      { t: 0.25, id: 'sahra_ribbon', x: 0.47, y: 0.63, scale: 1.0, dir: 'E', pose: 'flutter', visible: false, rimColor: '#fb7185' },
    ]),
    boss_guardian: Object.freeze([
      { t: 0.00, id: 'boss_guardian', x: 0.56, y: 0.49, scale: 1.0, dir: 'S', pose: UNIVERSAL_ANIM_STATES.IDLE, visible: false, rimColor: '#38bdf8' },
      { t: 0.75, id: 'boss_guardian', x: 0.56, y: 0.49, scale: 1.0, dir: 'S', pose: UNIVERSAL_ANIM_STATES.POSE_READY, visible: true, rimColor: '#38bdf8' },
      { t: 1.00, id: 'boss_guardian', x: 0.56, y: 0.49, scale: 1.0, dir: 'S', pose: UNIVERSAL_ANIM_STATES.POSE_READY, visible: true, rimColor: '#38bdf8' },
    ]),
  }),
  lightingAndVfxTrack: Object.freeze({
    sunLuminance: [
      { t: 0.00, v: 0.92, ease: 'linear' },
      { t: 0.24, v: 0.82, ease: 'easeInOutCubic' },
      { t: 0.48, v: 0.34, ease: 'easeInOutCubic' },
      { t: 0.74, v: 0.14, ease: 'easeOutCubic' },
      { t: 1.00, v: 0.24, ease: 'easeOutCubic' },
    ],
    shadowDepth: [
      { t: 0.00, v: 0.18, ease: 'linear' },
      { t: 0.25, v: 0.42, ease: 'easeInOutCubic' },
      { t: 0.55, v: 0.86, ease: 'easeInCubic' },
      { t: 0.82, v: 0.74, ease: 'easeOutCubic' },
      { t: 1.00, v: 0.58, ease: 'easeOutCubic' },
    ],
    torchPoolIntensity: [
      { t: 0.00, v: 0.25, ease: 'linear' },
      { t: 0.30, v: 0.88, ease: 'easeInOutCubic' },
      { t: 0.65, v: 0.65, ease: 'easeInOutCubic' },
      { t: 0.80, v: 1.15, ease: 'easeOutCubic' },
      { t: 1.00, v: 1.05, ease: 'easeOutCubic' },
    ],
    // Charging cyan braziers with 0.45s anticipation (27 frames at 60fps = 0.032 normalized span)
    cyanBrazierCharge: [
      { t: 0.00, v: 0.0, ease: 'linear' },
      { t: 0.76, v: 0.0, ease: 'linear' },
      { t: 0.792, v: 1.0, ease: 'easeInCubic' },
      { t: 0.86, v: 0.78, ease: 'easeOutCubic' },
      { t: 1.00, v: 0.52, ease: 'easeOutCubic' },
    ],
    brazierAnticipationSec: 0.45,
    asciiAtmosphere: [
      { t: 0.00, v: 'sunlit_blossom_pollen' },
      { t: 0.25, v: 'twilight_rift_mist' },
      { t: 0.50, v: 'chasm_airflow_rubble' },
      { t: 0.75, v: 'citadel_ember_glyphs' },
    ],
  }),
  dialogueTrack: Object.freeze({
    letterboxRatio: [
      { t: 0.00, v: 0.0, ease: 'easeOutCubic' },
      { t: 0.04, v: 0.105, ease: 'easeOutCubic' },
      { t: 0.91, v: 0.105, ease: 'linear' },
      { t: 1.00, v: 0.0, ease: 'easeInOutCubic' },
    ],
    cues: Object.freeze(OPENING_SHOT_LIST.map((shot) => ({
      id: shot.id,
      t: shot.startFrame / OPENING_TOTAL_FRAMES,
      endT: shot.endFrame / OPENING_TOTAL_FRAMES,
      speaker: shot.speaker,
      title: shot.title,
      line: shot.line,
      accentHex: shot.accentHex,
    }))),
  }),
});

export const TIER1_DIRECTOR_SCENES = Object.freeze({
  opening_citadel_descent: OPENING_DIRECTOR_SCENE,
  act2_rotation_escalation: Object.freeze({
    sceneId: 'act2_rotation_escalation',
    cinematicId: 'tier1_act2_rotation_escalation',
    tier: 1,
    totalFrames: 240,
    fps: 60,
    letterboxAspect: '2.39:1',
    cameraTrack: Object.freeze({
      x: [{ t: 0, v: -36 }, { t: 0.7, v: 12 }, { t: 1, v: 0 }],
      y: [{ t: 0, v: -24 }, { t: 0.7, v: -8 }, { t: 1, v: 0 }],
      zoom: [{ t: 0, v: 1.18 }, { t: 0.75, v: 1.10 }, { t: 1, v: 1.0 }],
      handoffToLiveCam: [{ t: 0, v: 0 }, { t: 0.76, v: 0 }, { t: 1, v: 1 }],
    }),
    actorTrack: Object.freeze({
      happi: Object.freeze([
        { t: 0, id: 'happi', x: 0.48, y: 0.72, scale: 1.0, dir: 'N', pose: UNIVERSAL_ANIM_STATES.POSE_READY, visible: true, rimColor: '#fb923c' },
        { t: 1, id: 'happi', x: 0.50, y: 0.70, scale: 1.0, dir: 'N', pose: UNIVERSAL_ANIM_STATES.IDLE, visible: true, rimColor: '#fde68a' },
      ]),
    }),
    lightingAndVfxTrack: Object.freeze({
      sunLuminance: [{ t: 0, v: 0.22 }, { t: 1, v: 0.26 }],
      shadowDepth: [{ t: 0, v: 0.72 }, { t: 1, v: 0.56 }],
      torchPoolIntensity: [{ t: 0, v: 1.1 }, { t: 1, v: 1.0 }],
      cyanBrazierCharge: [{ t: 0, v: 0 }, { t: 0.18, v: 1.0 }, { t: 1, v: 0.45 }],
      brazierAnticipationSec: 0.45,
      asciiAtmosphere: [{ t: 0, v: 'foundry_ember_shift' }],
    }),
    dialogueTrack: Object.freeze({
      letterboxRatio: [{ t: 0, v: 0 }, { t: 0.08, v: 0.105 }, { t: 0.80, v: 0.105 }, { t: 1, v: 0 }],
      cues: Object.freeze([
        { id: 'act2_turn', t: 0.05, endT: 0.85, speaker: 'Dacer', title: 'THE MIRROR TURNS', line: 'Rotation II opens. Every warden remembers your footsteps.', accentHex: '#f59e0b' },
      ]),
    }),
  }),
  act3_sanctum_threshold: Object.freeze({
    sceneId: 'act3_sanctum_threshold',
    cinematicId: 'tier1_act3_sanctum_threshold',
    tier: 1,
    totalFrames: 240,
    fps: 60,
    letterboxAspect: '2.39:1',
    cameraTrack: Object.freeze({
      x: [{ t: 0, v: 24 }, { t: 0.75, v: 0 }, { t: 1, v: 0 }],
      y: [{ t: 0, v: -30 }, { t: 0.75, v: -8 }, { t: 1, v: 0 }],
      zoom: [{ t: 0, v: 1.22 }, { t: 0.78, v: 1.08 }, { t: 1, v: 1.0 }],
      handoffToLiveCam: [{ t: 0, v: 0 }, { t: 0.78, v: 0 }, { t: 1, v: 1 }],
    }),
    actorTrack: Object.freeze({
      happi: Object.freeze([
        { t: 0, id: 'happi', x: 0.50, y: 0.78, scale: 1.02, dir: 'N', pose: UNIVERSAL_ANIM_STATES.WALK, visible: true, rimColor: '#a78bfa' },
        { t: 1, id: 'happi', x: 0.50, y: 0.70, scale: 1.0, dir: 'N', pose: UNIVERSAL_ANIM_STATES.POSE_READY, visible: true, rimColor: '#38bdf8' },
      ]),
    }),
    lightingAndVfxTrack: Object.freeze({
      sunLuminance: [{ t: 0, v: 0.16 }, { t: 1, v: 0.24 }],
      shadowDepth: [{ t: 0, v: 0.82 }, { t: 1, v: 0.58 }],
      torchPoolIntensity: [{ t: 0, v: 0.85 }, { t: 1, v: 0.95 }],
      cyanBrazierCharge: [{ t: 0, v: 0 }, { t: 0.18, v: 1.0 }, { t: 1, v: 0.70 }],
      brazierAnticipationSec: 0.45,
      asciiAtmosphere: [{ t: 0, v: 'astral_rift_glyphs' }],
    }),
    dialogueTrack: Object.freeze({
      letterboxRatio: [{ t: 0, v: 0 }, { t: 0.08, v: 0.105 }, { t: 0.80, v: 0.105 }, { t: 1, v: 0 }],
      cues: Object.freeze([
        { id: 'act3_breach', t: 0.05, endT: 0.85, speaker: 'Dacer', title: 'THE ASTRAL SANCTUM', line: 'Beyond this seal wait Pip and Pop—and the glass behind them.', accentHex: '#a78bfa' },
      ]),
    }),
  }),
  finale_citadel_dawn: Object.freeze({
    sceneId: 'finale_citadel_dawn',
    cinematicId: 'tier1_finale_citadel_dawn',
    tier: 1,
    totalFrames: 240,
    fps: 60,
    letterboxAspect: '2.39:1',
    cameraTrack: Object.freeze({
      x: [{ t: 0, v: 0 }, { t: 1, v: 0 }],
      y: [{ t: 0, v: 12 }, { t: 0.8, v: -18 }, { t: 1, v: 0 }],
      zoom: [{ t: 0, v: 1.14 }, { t: 0.8, v: 1.04 }, { t: 1, v: 1.0 }],
      handoffToLiveCam: [{ t: 0, v: 0 }, { t: 0.80, v: 0 }, { t: 1, v: 1 }],
    }),
    actorTrack: Object.freeze({
      happi: Object.freeze([
        { t: 0, id: 'happi', x: 0.46, y: 0.72, scale: 1.0, dir: 'E', pose: UNIVERSAL_ANIM_STATES.POSE_READY, visible: true, rimColor: '#fef3c7' },
        { t: 1, id: 'happi', x: 0.50, y: 0.70, scale: 1.0, dir: 'N', pose: UNIVERSAL_ANIM_STATES.IDLE, visible: true, rimColor: '#fef3c7' },
      ]),
    }),
    lightingAndVfxTrack: Object.freeze({
      sunLuminance: [{ t: 0, v: 0.28 }, { t: 1, v: 0.86 }],
      shadowDepth: [{ t: 0, v: 0.64 }, { t: 1, v: 0.20 }],
      torchPoolIntensity: [{ t: 0, v: 0.9 }, { t: 1, v: 0.3 }],
      cyanBrazierCharge: [{ t: 0, v: 0.5 }, { t: 1, v: 0.0 }],
      brazierAnticipationSec: 0.45,
      asciiAtmosphere: [{ t: 0, v: 'citadel_dawn_petals' }],
    }),
    dialogueTrack: Object.freeze({
      letterboxRatio: [{ t: 0, v: 0 }, { t: 0.08, v: 0.105 }, { t: 0.82, v: 0.105 }, { t: 1, v: 0 }],
      cues: Object.freeze([
        {
          id: 'finale_dawn',
          t: 0.05,
          endT: 0.85,
          speaker: 'Dacer',
          title: 'CITADEL DAWN',
          line: LOCKED_SACRED_VICTORY_LINE,
          trueEndingSpeaker: 'Sahra',
          trueEndingTitle: 'BEYOND THE MIRROR',
          trueEndingLine: BITTERSWEET_TRUE_ENDING_LINE,
          accentHex: '#f6e08e',
        },
      ]),
    }),
  }),
});

/**
 * Deterministically evaluates all 4 keyframe tracks (cameraTrack, actorTrack, lightingAndVfxTrack, dialogueTrack)
 * for any Tier 1 Director scene at a given frame index.
 */
export function evaluateTier1DirectorFrame(sceneOrId, frame = 0, opts = {}) {
  const scene = typeof sceneOrId === 'string'
    ? (TIER1_DIRECTOR_SCENES[sceneOrId] || OPENING_DIRECTOR_SCENE)
    : (sceneOrId || OPENING_DIRECTOR_SCENE);
  const totalFrames = Math.max(1, Number(scene.totalFrames) || OPENING_TOTAL_FRAMES);
  const clampedFrame = Math.max(0, Math.min(totalFrames, Number(frame) || 0));
  const t = clampedFrame / totalFrames;
  const reducedMotion = Boolean(opts.reducedMotion);
  const viewW = Number(opts.viewW) || 1280;
  const viewH = Number(opts.viewH) || 760;
  const liveCamTargetX = Number.isFinite(opts.liveCamTargetX) ? opts.liveCamTargetX : viewW * 0.5;
  const liveCamTargetY = Number.isFinite(opts.liveCamTargetY) ? opts.liveCamTargetY : viewH * 0.5;

  const cam = scene.cameraTrack || {};
  const handoffBlend = sampleNormalizedNumericTrack(cam.handoffToLiveCam, t, 0);
  const motionScale = reducedMotion ? 0.25 : 1;
  const rawPanX = sampleNormalizedNumericTrack(cam.x, t, 0) * motionScale;
  const rawPanY = sampleNormalizedNumericTrack(cam.y, t, 0) * motionScale;
  const rawZoom = 1 + (sampleNormalizedNumericTrack(cam.zoom, t, 1) - 1) * motionScale;

  // Kojima continuous glide: smoothly converges to liveCamTargetX/Y and zoom 1.0 as handoffBlend -> 1
  const camera = {
    x: (viewW * 0.5 + rawPanX) * (1 - handoffBlend) + liveCamTargetX * handoffBlend,
    y: (viewH * 0.5 + rawPanY) * (1 - handoffBlend) + liveCamTargetY * handoffBlend,
    panX: rawPanX * (1 - handoffBlend),
    panY: rawPanY * (1 - handoffBlend),
    zoom: rawZoom + (1.0 - rawZoom) * handoffBlend,
    handoffBlend,
    controlsReady: handoffBlend >= 0.995 || clampedFrame >= totalFrames,
  };

  const actors = {};
  if (scene.actorTrack && typeof scene.actorTrack === 'object') {
    for (const [actorKey, keyframes] of Object.entries(scene.actorTrack)) {
      actors[actorKey] = interpolateActorTrack(keyframes, t);
    }
  }

  const lv = scene.lightingAndVfxTrack || {};
  const lighting = {
    sunLuminance: sampleNormalizedNumericTrack(lv.sunLuminance, t, 0.4),
    shadowDepth: sampleNormalizedNumericTrack(lv.shadowDepth, t, 0.5),
    torchPoolIntensity: sampleNormalizedNumericTrack(lv.torchPoolIntensity, t, 0.8),
    cyanBrazierCharge: sampleNormalizedNumericTrack(lv.cyanBrazierCharge, t, 0),
    brazierAnticipationSec: Number(lv.brazierAnticipationSec) || 0.45,
    asciiAtmosphere: sampleNormalizedDiscreteTrack(lv.asciiAtmosphere, t, 'citadel_ember_glyphs'),
  };

  const dl = scene.dialogueTrack || {};
  const letterboxRatio = sampleNormalizedNumericTrack(dl.letterboxRatio, t, 0.105) * (1 - handoffBlend);
  const cues = Array.isArray(dl.cues) ? dl.cues : [];
  let activeCue = null;
  for (let i = 0; i < cues.length; i++) {
    if (t >= cues[i].t && t <= cues[i].endT) {
      activeCue = cues[i];
      break;
    }
  }

  return {
    sceneId: scene.sceneId,
    cinematicId: scene.cinematicId,
    frame: clampedFrame,
    totalFrames,
    progress: t,
    camera,
    actors,
    lighting,
    dialogue: {
      letterboxRatio,
      cue: activeCue,
    },
  };
}

export function createTier1DirectorState(sceneOrId = 'opening_citadel_descent', opts = {}) {
  const scene = typeof sceneOrId === 'string'
    ? (TIER1_DIRECTOR_SCENES[sceneOrId] || OPENING_DIRECTOR_SCENE)
    : (sceneOrId || OPENING_DIRECTOR_SCENE);
  return {
    scene,
    sceneId: scene.sceneId,
    cinematicId: scene.cinematicId,
    frame: 0,
    totalFrames: scene.totalFrames,
    active: true,
    paused: false,
    completed: false,
    skipped: false,
    reducedMotion: Boolean(opts.reducedMotion),
    lastSample: evaluateTier1DirectorFrame(scene, 0, opts),
  };
}

export function stepTier1Director(directorState, advanceFrames = 1, opts = {}) {
  if (!directorState || !directorState.active) {
    return { active: false, justCompleted: false, sample: directorState?.lastSample || null };
  }
  if (directorState.paused) {
    return { active: true, paused: true, justCompleted: false, sample: directorState.lastSample };
  }
  const mult = directorState.reducedMotion ? 2 : 1;
  directorState.frame = Math.min(directorState.totalFrames, directorState.frame + Math.max(0, advanceFrames) * mult);
  const sample = evaluateTier1DirectorFrame(directorState.scene, directorState.frame, {
    ...opts,
    reducedMotion: directorState.reducedMotion,
  });
  directorState.lastSample = sample;
  if (directorState.frame >= directorState.totalFrames) {
    directorState.active = false;
    directorState.completed = true;
    return { active: false, justCompleted: true, sample };
  }
  return { active: true, paused: false, justCompleted: false, sample };
}

export function skipTier1Director(directorState, opts = {}) {
  if (!directorState) return null;
  directorState.frame = directorState.totalFrames;
  directorState.active = false;
  directorState.paused = false;
  directorState.completed = true;
  directorState.skipped = true;
  directorState.lastSample = evaluateTier1DirectorFrame(directorState.scene, directorState.totalFrames, opts);
  return directorState.lastSample;
}

// ---------------------------------------------------------------------------
// TWO-TIER CINEMA ORCHESTRATOR & GALLERY REGISTRY
// ---------------------------------------------------------------------------

export const TWO_TIER_TRIGGER_REGISTRY = Object.freeze({
  opening_citadel_descent: Object.freeze({
    triggerId: 'opening_citadel_descent',
    tier2SlotId: 'opening_myth',
    tier1SceneId: 'opening_citadel_descent',
    tier2CinematicId: 'tier2_opening_myth',
    tier1CinematicId: 'opening_citadel_descent',
    bridgeOutType: CINEMA_BRIDGE_TYPES.ASCII_DISSOLVE,
  }),
  act1_citadel_descent: Object.freeze({
    triggerId: 'act1_citadel_descent',
    tier2SlotId: 'act1_citadel_descent',
    tier1SceneId: 'opening_citadel_descent',
    tier2CinematicId: 'tier2_act1_citadel_descent',
    tier1CinematicId: 'opening_citadel_descent',
    bridgeOutType: CINEMA_BRIDGE_TYPES.FLASH_CUT,
  }),
  act2_turning_point: Object.freeze({
    triggerId: 'act2_turning_point',
    tier2SlotId: 'act2_turning_point',
    tier1SceneId: 'act2_rotation_escalation',
    tier2CinematicId: 'tier2_act2_turning_point',
    tier1CinematicId: 'tier1_act2_rotation_escalation',
    bridgeOutType: CINEMA_BRIDGE_TYPES.ASCII_DISSOLVE,
  }),
  act3_abyss_breach: Object.freeze({
    triggerId: 'act3_abyss_breach',
    tier2SlotId: 'act3_abyss_breach',
    tier1SceneId: 'act3_sanctum_threshold',
    tier2CinematicId: 'tier2_act3_abyss_breach',
    tier1CinematicId: 'tier1_act3_sanctum_threshold',
    bridgeOutType: CINEMA_BRIDGE_TYPES.FLASH_CUT,
  }),
  finale_twins_outro: Object.freeze({
    triggerId: 'finale_twins_outro',
    tier2SlotId: 'finale_twins_outro',
    tier1SceneId: 'finale_citadel_dawn',
    tier2CinematicId: 'tier2_finale_twins_outro',
    tier1CinematicId: 'tier1_finale_citadel_dawn',
    bridgeOutType: CINEMA_BRIDGE_TYPES.BLACK_FADE,
  }),
});

/**
 * Resolves the exact two-tier execution plan for a story trigger:
 * - Suppresses repeat auto-play if already recorded in save-ledger (`seenCinematics`), unless `forceReplay: true`
 * - Prefers Tier 2 fullscreen movie -> bridgeOut -> Tier 1 when manifest slot status is READY
 * - Cleanly falls back to Tier 1 in-engine sequence when slot is PENDING_RENDER or unavailable
 */
export function resolveTwoTierCinematicPlan(triggerId, opts = {}) {
  const entry = TWO_TIER_TRIGGER_REGISTRY[triggerId] || null;
  const manifest = opts.manifest || null;
  const seenList = Array.isArray(opts.seenCinematics) ? opts.seenCinematics : [];
  const forceReplay = Boolean(opts.forceReplay);

  if (!entry) {
    const directSlot = resolveCinemaSlot(manifest, triggerId);
    if (!directSlot) {
      return {
        shouldPlay: false,
        mode: 'none',
        reason: 'unknown_trigger',
        tier2Slot: null,
        tier1SceneId: null,
        cinematicIdsToPersist: [],
      };
    }
    const alreadySeen = seenList.includes(directSlot.cinematicId);
    if (alreadySeen && !forceReplay) {
      return {
        shouldPlay: false,
        mode: 'skip_already_seen',
        reason: 'already_seen',
        tier2Slot: directSlot,
        tier1SceneId: directSlot.fallbackTier1SceneId || null,
        cinematicIdsToPersist: [],
      };
    }
    const canPlayTier2 = directSlot.status === CINEMA_SLOT_STATUSES.READY && Boolean(directSlot.videoSrc || directSlot.videoSrcWebm);
    return {
      shouldPlay: true,
      mode: canPlayTier2 ? 'tier2_then_tier1' : 'tier1_fallback',
      reason: canPlayTier2 ? 'tier2_ready' : 'pending_render',
      tier2Slot: directSlot,
      tier1SceneId: directSlot.fallbackTier1SceneId || 'opening_citadel_descent',
      cinematicIdsToPersist: [directSlot.cinematicId, directSlot.fallbackTier1SceneId].filter(Boolean),
    };
  }

  const alreadySeen = seenList.includes(entry.tier1CinematicId) || seenList.includes(entry.tier2CinematicId);
  if (alreadySeen && !forceReplay) {
    return {
      shouldPlay: false,
      mode: 'skip_already_seen',
      reason: 'already_seen',
      tier2Slot: resolveCinemaSlot(manifest, entry.tier2SlotId),
      tier1SceneId: entry.tier1SceneId,
      cinematicIdsToPersist: [],
    };
  }

  const slot = resolveCinemaSlot(manifest, entry.tier2SlotId);
  const canPlayTier2 = Boolean(slot && slot.status === CINEMA_SLOT_STATUSES.READY && (slot.videoSrc || slot.videoSrcWebm));

  return {
    shouldPlay: true,
    mode: canPlayTier2 ? 'tier2_then_tier1' : 'tier1_fallback',
    reason: canPlayTier2 ? 'tier2_ready' : 'pending_render',
    tier2Slot: slot,
    tier1SceneId: entry.tier1SceneId,
    cinematicIdsToPersist: [entry.tier1CinematicId, entry.tier2CinematicId],
  };
}

/**
 * Determines whether a manifest slot is unlocked in the Cinema Gallery / Replay screen.
 * Launch Trailer is always unlocked; story movies unlock once viewed (either Tier 2 or linked Tier 1).
 */
export function isCinematicUnlockedInGallery(slot, seenCinematics = []) {
  if (!slot || typeof slot !== 'object') return false;
  if (slot.galleryUnlockMode === 'always' || slot.slotId === 'launch_trailer') return true;
  const seen = Array.isArray(seenCinematics) ? seenCinematics : [];
  if (seen.includes(slot.cinematicId) || seen.includes(slot.slotId)) return true;
  if (slot.fallbackTier1SceneId && seen.includes(slot.fallbackTier1SceneId)) return true;
  return false;
}

/**
 * Builds the Cinema Gallery card list for the Start Screen & Codex.
 */
export function listCinemaGalleryEntries(manifest, seenCinematics = []) {
  const slots = Array.isArray(manifest?.slots) ? manifest.slots : [];
  return slots.map((slot) => {
    const unlocked = isCinematicUnlockedInGallery(slot, seenCinematics);
    const isPlatesReady = slot.status === CINEMA_SLOT_STATUSES.READY
      && slot.playbackType === 'storyboard_plates'
      && Array.isArray(slot.plates) && slot.plates.length > 0;
    const isVideoReady = slot.status === CINEMA_SLOT_STATUSES.READY
      && (isPlatesReady || Boolean(slot.videoSrc || slot.videoSrcWebm));
    return {
      slotId: slot.slotId,
      cinematicId: slot.cinematicId,
      title: slot.title,
      actLabel: slot.actLabel || 'CINEMA',
      description: slot.description || '',
      durationSec: slot.durationSec || 60,
      aspectRatio: slot.aspectRatio || '2.39:1',
      playbackType: slot.playbackType || 'video',
      bridgeOutType: slot.bridgeOutType || CINEMA_BRIDGE_TYPES.BLACK_FADE,
      status: slot.status,
      isVideoReady,
      isPlatesReady,
      playbackLabel: isPlatesReady
        ? 'DIABLO II STORYBOARD PLATES (TIER 2)'
        : (isVideoReady ? 'THEATRICAL MOVIE (TIER 2)' : 'IN-ENGINE DIRECTED CUTSCENE (TIER 1 FALLBACK)'),
      fallbackTier1SceneId: slot.fallbackTier1SceneId || 'opening_citadel_descent',
      unlocked,
    };
  });
}

