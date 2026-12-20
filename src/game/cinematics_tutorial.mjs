/**
 * KIZUNA Canonical Cinematics, Action Tutorial & Boss Entrance/Exit Director
 *
 * Single authoritative owner for:
 * 1. Brief skippable 4-beat Citadel Opening (~12s total, reduced-motion safe):
 *    Beat 1: Sahra is missing
 *    Beat 2: Happi goes looking for her
 *    Beat 3: Happi falls into a hole
 *    Beat 4: Arrival before the Citadel
 * 2. Play-through-action contextual Wave 1 tutorial (Move -> Dash -> Strike & Loot)
 * 3. Wave 2 Frost kinetic ice-shelf entrance & crystalline shatter defeat sequence
 */

export const OPENING_4_BEATS = Object.freeze([
  {
    id: 'beat_1_sahra_missing',
    startFrame: 0,
    endFrame: 180,
    title: 'BEAT I · SAHRA IS MISSING',
    speaker: 'Dacer (The Archivist)',
    line: 'Before the sinkhole opened past the lantern-line, Sahra vanished—leaving only a torn crimson ribbon pressed into the frost.',
    accentHex: '#d4a938',
    cameraFocus: 'sahra_missing',
  },
  {
    id: 'beat_2_happi_searches',
    startFrame: 180,
    endFrame: 360,
    title: 'BEAT II · HAPPI GOES SEARCHING',
    speaker: 'Happi',
    line: 'I tracked Sahra’s boot-prints past the ash threshold through mist that smelled of ozone and old stone—until the ground breathed hollow.',
    accentHex: '#38bdf8',
    cameraFocus: 'happi_search',
  },
  {
    id: 'beat_3_fall_into_hole',
    startFrame: 360,
    endFrame: 540,
    title: 'BEAT III · INTO THE ABYSSAL FISSURE',
    speaker: 'Dacer (The Archivist)',
    line: 'Flagstone sheared away. Sky shrank to a knife-slit of pale ash as Happi fell through silence into buried architecture.',
    accentHex: '#f59e0b',
    cameraFocus: 'chasm_fall',
  },
  {
    id: 'beat_4_citadel_arrival',
    startFrame: 540,
    endFrame: 720,
    title: 'BEAT IV · BEFORE THE CITADEL GATE',
    speaker: 'Happi',
    line: 'At the bottom of the hole looms the obsidian Citadel. Five Signs lock the mirror gate—and Sahra’s trail leads inside.',
    accentHex: '#f87171',
    cameraFocus: 'citadel_gate',
  },
]);

export const OPENING_3_BEATS = OPENING_4_BEATS;
export const OPENING_TOTAL_FRAMES = 720;
export const FROST_ENTRANCE_FRAMES = 126;

export const MILESTONE_BOSS_CUES = Object.freeze({
  frost: {
    bossId: 'frost',
    accentHex: '#38bdf8',
    entranceLabel: 'FROST TITAN · GLACIAL SOVEREIGN',
    defeatLabel: 'GLACIAL CROWN SHATTERED',
    durationFrames: 126,
  },
  porkking: {
    bossId: 'porkking',
    accentHex: '#f59e0b',
    entranceLabel: 'PORK KING · GILDED BANQUET WARDEN',
    defeatLabel: 'BANQUET VAULT UNSEALED',
    durationFrames: 96,
  },
  hollowwarden: {
    bossId: 'hollowwarden',
    accentHex: '#94a3b8',
    entranceLabel: 'HOLLOW WARDEN · BELL OF ASH',
    defeatLabel: 'OATH VESSEL SILENCED',
    durationFrames: 108,
  },
  gatekeeper: {
    bossId: 'gatekeeper',
    accentHex: '#a855f7',
    entranceLabel: 'SORA GATEGUARD · THRESHOLD SEAL',
    defeatLabel: 'SANCTUM MIRROR UNLOCKED',
    durationFrames: 114,
  },
  storm: {
    bossId: 'storm',
    accentHex: '#38bdf8',
    entranceLabel: 'STORM SOVEREIGN · TEMPEST CROWN',
    defeatLabel: 'THUNDERSTONE PACIFIED',
    durationFrames: 114,
  },
  pip_pop: {
    bossId: 'pip_pop',
    accentHex: '#fde047',
    entranceLabel: 'PIP & POP · TWIN STARFIELD BETRAYAL',
    defeatLabel: 'CITADEL ASCENSION COMPLETE',
    durationFrames: 120,
  },
  ng_plus_crown: {
    bossId: 'ng_plus_crown',
    accentHex: '#f97316',
    entranceLabel: 'NEW GAME+ · CITADEL RESETS IN IRON',
    defeatLabel: 'ASCENDED CROWN CLAIMED',
    durationFrames: 90,
  },
});

export const TUTORIAL_STEPS = Object.freeze([
  {
    id: 'move',
    shortLabel: 'STEP 1/3 · MOVE',
    prompt: 'Move with WASD or Arrow Keys to reposition across the flagstones.',
  },
  {
    id: 'dash',
    shortLabel: 'STEP 2/3 · DASH',
    prompt: 'Press Space or Right-Click to Dash with brief invulnerability frames (outer 15% of your sprite is forgiving grace).',
  },
  {
    id: 'attack_loot',
    shortLabel: 'STEP 3/3 · STRIKE & RELICS',
    prompt: 'Aim & strike the vanguard — press [F] to pick up Relics or [Tab] for Loadout.',
  },
]);

export function createPresentationState(options = {}) {
  const skipOpening = Boolean(options.skipOpening);
  const skipTutorial = Boolean(options.skipTutorial);
  const reducedMotion = Boolean(options.reducedMotion);
  return {
    opening: {
      active: !skipOpening,
      completed: skipOpening,
      skipped: false,
      frame: skipOpening ? OPENING_TOTAL_FRAMES : 0,
      beatIndex: skipOpening ? OPENING_4_BEATS.length - 1 : 0,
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
      kind: null, // 'frost_entrance' | 'frost_shatter'
      bossId: null,
      frame: 0,
      totalFrames: 0,
      controlsLocked: false,
      x: 640,
      y: 210,
      accentHex: '#38bdf8',
      label: '',
    },
  };
}

export function getActiveOpeningBeat(pres) {
  if (!pres?.opening?.active) return null;
  const f = pres.opening.frame;
  for (let i = 0; i < OPENING_4_BEATS.length; i++) {
    const b = OPENING_4_BEATS[i];
    if (f >= b.startFrame && f < b.endFrame) {
      return { ...b, index: i, totalBeats: OPENING_4_BEATS.length, progress: (f - b.startFrame) / Math.max(1, b.endFrame - b.startFrame) };
    }
  }
  return null;
}

export function stepOpeningBeat(pres, advanceFrames = 1) {
  if (!pres?.opening?.active) return { active: false, justCompleted: false, beat: null };
  const step = pres.opening.reducedMotion ? advanceFrames * 2 : advanceFrames;
  pres.opening.frame += step;
  if (pres.opening.frame >= OPENING_TOTAL_FRAMES) {
    pres.opening.frame = OPENING_TOTAL_FRAMES;
    pres.opening.active = false;
    pres.opening.completed = true;
    pres.opening.beatIndex = OPENING_4_BEATS.length - 1;
    return { active: false, justCompleted: true, beat: null };
  }
  const beat = getActiveOpeningBeat(pres);
  if (beat) pres.opening.beatIndex = beat.index;
  return { active: true, justCompleted: false, beat };
}

export function skipCitadelOpening(pres) {
  if (!pres?.opening) return false;
  if (!pres.opening.active && pres.opening.completed) return false;
  pres.opening.active = false;
  pres.opening.completed = true;
  pres.opening.skipped = true;
  pres.opening.frame = OPENING_TOTAL_FRAMES;
  return true;
}

export function startFrostEntranceCue(pres, bossEntity) {
  if (!pres?.bossCue || !bossEntity) return;
  const total = pres.opening?.reducedMotion ? 36 : FROST_ENTRANCE_FRAMES;
  pres.bossCue = {
    active: true,
    kind: 'frost_entrance',
    bossId: bossEntity.bossId || 'frost',
    frame: 0,
    totalFrames: total,
    controlsLocked: true,
    x: bossEntity.x,
    y: bossEntity.y,
    accentHex: bossEntity.accentHex || '#38bdf8',
    label: 'FROST TITAN · GLACIAL SOVEREIGN',
  };
  bossEntity.y = -32;
}

export function startFrostShatterCue(pres, x, y) {
  if (!pres?.bossCue) return;
  pres.bossCue = {
    active: true,
    kind: 'frost_shatter',
    bossId: 'frost',
    frame: 0,
    totalFrames: 54,
    controlsLocked: false,
    x,
    y,
    accentHex: '#38bdf8',
    label: 'GLACIAL CROWN SHATTERED',
  };
}

export function startMilestoneBossCue(pres, bossId, phase = 'entrance', pos = { x: 640, y: 210 }) {
  if (!pres?.bossCue) return null;
  const spec = MILESTONE_BOSS_CUES[bossId] || {
    bossId: String(bossId || 'milestone'),
    accentHex: '#d4a24c',
    entranceLabel: `${String(bossId || 'BOSS').toUpperCase()} · ASCENSION DUEL`,
    defeatLabel: `${String(bossId || 'BOSS').toUpperCase()} · SEAL BROKEN`,
    durationFrames: 90,
  };
  const isDefeat = phase === 'defeat';
  const total = pres.opening?.reducedMotion
    ? Math.min(36, spec.durationFrames)
    : (isDefeat ? 60 : spec.durationFrames);
  pres.bossCue = {
    active: true,
    kind: isDefeat ? 'milestone_defeat' : 'milestone_entrance',
    bossId: spec.bossId,
    frame: 0,
    totalFrames: total,
    controlsLocked: false,
    x: Number(pos?.x) || 640,
    y: Number(pos?.y) || 210,
    accentHex: spec.accentHex,
    label: isDefeat ? spec.defeatLabel : spec.entranceLabel,
  };
  return pres.bossCue;
}

export function startRotationTransitionCue(pres, rotationTier = 2, ngPlus = 0) {
  if (!pres?.bossCue) return null;
  const total = pres.opening?.reducedMotion ? 30 : 84;
  const label = ngPlus > 0
    ? `NG+${ngPlus} · ROTATION ${rotationTier} ESCALATION`
    : `ROTATION ${rotationTier} · DEEPER CITADEL SEAL`;
  pres.bossCue = {
    active: true,
    kind: 'rotation_transition',
    bossId: `rotation_${rotationTier}`,
    frame: 0,
    totalFrames: total,
    controlsLocked: false,
    x: 640,
    y: 210,
    accentHex: rotationTier >= 2 ? '#f97316' : '#d4a24c',
    label,
  };
  return pres.bossCue;
}

export function skipBossCue(pres, enemies = []) {
  if (!pres?.bossCue?.active) return false;
  if (pres.bossCue.kind === 'frost_entrance') {
    const frost = enemies.find((e) => e.isBoss && (e.bossId === 'frost' || e.entityId === 'frost'));
    if (frost) frost.y = 210;
  }
  pres.bossCue.active = false;
  pres.bossCue.controlsLocked = false;
  pres.bossCue.frame = pres.bossCue.totalFrames;
  return true;
}

export function stepBossCueFrame(pres, enemies = []) {
  const cue = pres?.bossCue;
  if (!cue?.active) return { active: false, controlsLocked: false, justCompleted: false, remainingSec: 0 };

  cue.frame++;
  if (cue.kind === 'frost_entrance') {
    const t = Math.min(1, cue.frame / Math.max(1, cue.totalFrames));
    const eased = 1 - Math.pow(1 - t, 3);
    const frost = enemies.find((e) => e.isBoss && (e.bossId === 'frost' || e.entityId === 'frost'));
    if (frost) {
      frost.y = -32 + (210 + 32) * eased;
      cue.x = frost.x;
      cue.y = frost.y;
    }
  }

  if (cue.frame >= cue.totalFrames) {
    cue.active = false;
    cue.controlsLocked = false;
    return { active: false, controlsLocked: false, justCompleted: true, remainingSec: 0 };
  }

  const remainingFrames = Math.max(0, cue.totalFrames - cue.frame);
  return {
    active: true,
    controlsLocked: cue.controlsLocked,
    justCompleted: false,
    remainingSec: Number((remainingFrames / 60).toFixed(1)),
  };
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
    tut.stepIndex = 2;
  } else if (tut.stepIndex === 2 && (tut.sawAttackOrLoot || (director?.wave || 1) >= 2 && p.kills > tut.initialKills)) {
    tut.completed = true;
    return null;
  }

  return TUTORIAL_STEPS[tut.stepIndex] || null;
}
