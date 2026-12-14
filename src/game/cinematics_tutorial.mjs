/**
 * KIZUNA Canonical Cinematics, Action Tutorial & Boss Entrance/Exit Director
 *
 * Single authoritative owner for:
 * 1. Brief skippable 3-beat Citadel Opening (~10s total, reduced-motion safe)
 * 2. Play-through-action contextual Wave 1 tutorial (Move -> Dash/Graze -> Strike & Loot)
 * 3. Wave 2 Frost kinetic ice-shelf entrance & crystalline shatter defeat sequence
 */

export const OPENING_3_BEATS = Object.freeze([
  {
    id: 'beat_1_threshold',
    startFrame: 0,
    endFrame: 180,
    title: 'BEAT I · THE SEALED THRESHOLD',
    speaker: 'Dacer (The Archivist)',
    line: 'Five Signs keep the deeper lock shut. No soul enters without reckoning.',
    accentHex: '#d4a938',
    cameraFocus: 'threshold_seal',
  },
  {
    id: 'beat_2_ribbon',
    startFrame: 180,
    endFrame: 400,
    title: 'BEAT II · MIRROR & RIBBON ECHO',
    speaker: 'Sev',
    line: 'Jamina crossed these flagstones wearing a tattered ribbon... find her beyond the Rime Sanctuary.',
    accentHex: '#38bdf8',
    cameraFocus: 'mirror_echo',
  },
  {
    id: 'beat_3_courtyard',
    startFrame: 400,
    endFrame: 600,
    title: 'BEAT III · COURTYARD VANGUARD',
    speaker: 'Citadel Watch',
    line: 'Draw blade, weave inside the outer rim, and break the first seal.',
    accentHex: '#f87171',
    cameraFocus: 'arena_center',
  },
]);

export const OPENING_TOTAL_FRAMES = 600;
export const FROST_ENTRANCE_FRAMES = 126;

export const TUTORIAL_STEPS = Object.freeze([
  {
    id: 'move',
    shortLabel: 'STEP 1/3 · MOVE',
    prompt: 'Move with WASD or Arrow Keys to reposition across the flagstones.',
  },
  {
    id: 'dash_graze',
    shortLabel: 'STEP 2/3 · DASH & GRAZE',
    prompt: 'Press Shift or Right-Click to Dash (i-frames) — Graze rims to shave 0.25s off Dash.',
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
      beatIndex: skipOpening ? 2 : 0,
      reducedMotion,
    },
    tutorial: {
      enabled: !skipTutorial,
      completed: skipTutorial,
      stepIndex: 0,
      moveAccumPx: 0,
      sawDashOrGraze: false,
      sawAttackOrLoot: false,
      lastPlayerX: null,
      lastPlayerY: null,
      initialKills: 0,
      initialGraze: 0,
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
  for (let i = 0; i < OPENING_3_BEATS.length; i++) {
    const b = OPENING_3_BEATS[i];
    if (f >= b.startFrame && f < b.endFrame) {
      return { ...b, index: i, totalBeats: OPENING_3_BEATS.length, progress: (f - b.startFrame) / Math.max(1, b.endFrame - b.startFrame) };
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
    pres.opening.beatIndex = OPENING_3_BEATS.length - 1;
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
  pres.tutorial.sawDashOrGraze = false;
  pres.tutorial.sawAttackOrLoot = false;
  pres.tutorial.lastPlayerX = combat?.player?.x ?? null;
  pres.tutorial.lastPlayerY = combat?.player?.y ?? null;
  pres.tutorial.initialKills = combat?.player?.kills || 0;
  pres.tutorial.initialGraze = combat?.player?.grazeCount || 0;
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

  if (p.dashActiveFrames > 0 || p.grazeCount > tut.initialGraze) {
    tut.sawDashOrGraze = true;
  }
  if (p.kills > tut.initialKills || (combat.groundDrops && combat.groundDrops.length === 0 && backpackCount > 0)) {
    tut.sawAttackOrLoot = true;
  }

  if (tut.stepIndex === 0 && tut.moveAccumPx >= 90) {
    tut.stepIndex = 1;
  } else if (tut.stepIndex === 1 && tut.sawDashOrGraze) {
    tut.stepIndex = 2;
  } else if (tut.stepIndex === 2 && (tut.sawAttackOrLoot || (director?.wave || 1) >= 2 && p.kills > tut.initialKills)) {
    tut.completed = true;
    return null;
  }

  return TUTORIAL_STEPS[tut.stepIndex] || null;
}
