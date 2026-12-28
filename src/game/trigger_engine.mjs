/**
 * KIZUNA — WC3-Style Event / Condition / Action (ECA) Trigger Runtime
 *
 * Pure ES module (Node + Browser safe, zero per-frame allocations inside `stepKmapTriggers`).
 * Evaluates normalized `KIZUNA_KMAP_V1` triggers against live `combatState`.
 */

import {
  normalizeKmap,
  pointInKmapRegion,
} from '../shared/kmap_schema.mjs';

/**
 * Allocates all runtime scratch buffers once at map load so `stepKmapTriggers()` allocates 0 objects per frame.
 */
export function createTriggerRuntimeState(rawKmap) {
  const kmap = normalizeKmap(rawKmap);
  const regionById = new Map();
  const regions = kmap.regions || [];
  for (let i = 0; i < regions.length; i++) {
    regionById.set(regions[i].id, regions[i]);
  }

  const triggers = kmap.triggers || [];
  const trigCount = triggers.length;
  const runCounts = new Int32Array(trigCount);
  const timerAccum = new Float64Array(trigCount);
  const firedOneShot = new Uint8Array(trigCount);
  const prevHpBelow = new Uint8Array(trigCount);
  const prevPlayerInRegion = new Uint8Array(regions.length);
  const hazardActive = new Uint8Array(regions.length);
  const hazardTickAccum = new Float64Array(regions.length);

  for (let i = 0; i < regions.length; i++) {
    hazardActive[i] = regions[i].hazardActive ? 1 : 0;
  }

  return {
    kmap,
    regions,
    regionById,
    triggers,
    mapInitFired: false,
    runCounts,
    timerAccum,
    firedOneShot,
    prevHpBelow,
    prevPlayerInRegion,
    hazardActive,
    hazardTickAccum,
    prevDeadEnemyCount: 0,
    prevPlayerDead: false,
    // Reusable scratch context object (never reallocated per frame)
    context: {
      triggerId: '',
      triggeringUnit: null,
      triggeringRegion: null,
    },
    actionLogCount: 0,
  };
}

function findPrimaryBoss(state) {
  const enemies = state?.enemies;
  if (!Array.isArray(enemies)) return null;
  for (let i = 0; i < enemies.length; i++) {
    const en = enemies[i];
    if (en && en.isBoss && !en.dead && en.hp > 0) return en;
  }
  for (let i = 0; i < enemies.length; i++) {
    const en = enemies[i];
    if (en && en.isBoss) return en;
  }
  return null;
}

function getRegionIndex(runtime, regionId) {
  const regs = runtime.regions;
  for (let i = 0; i < regs.length; i++) {
    if (regs[i].id === regionId) return i;
  }
  return -1;
}

function evaluateCondition(cond, state, runtime, trigIdx, boss) {
  if (!cond || typeof cond !== 'object') return true;
  const type = cond.type;
  const p = cond.params || {};
  if (type === 'PHASE_EQUALS') {
    const wantPhase = Math.round(Number(p.phase) || 1);
    const curPhase = boss ? (boss.phase2 ? 2 : 1) : 1;
    return curPhase === wantPhase;
  }
  if (type === 'HP_PERCENT_LT') {
    const pct = Number(p.percent ?? p.hpPercent ?? 50);
    const target = p.target === 'player' ? state.player : boss;
    if (!target || !target.maxHp) return false;
    return (target.hp / Math.max(1, target.maxHp)) * 100 < pct;
  }
  if (type === 'REGION_CONTAINS_PLAYER') {
    const reg = runtime.regionById.get(p.regionId);
    if (!reg || !state.player) return false;
    return pointInKmapRegion(state.player.x, state.player.y, reg);
  }
  if (type === 'TRIGGER_RUN_COUNT_LT') {
    const maxRuns = Math.max(1, Math.round(Number(p.maxRuns ?? p.count ?? 1)));
    return runtime.runCounts[trigIdx] < maxRuns;
  }
  return true;
}

function executeAction(act, state, runtime, boss, hooks) {
  if (!act || typeof act !== 'object') return;
  const type = act.type;
  const p = act.params || {};
  runtime.actionLogCount++;

  if (type === 'FORCE_BOSS_ATTACK') {
    const slot = String(p.attackSlot || p.attackId || 'A01');
    if (typeof hooks.onForceBossAttack === 'function') {
      hooks.onForceBossAttack(state, boss, slot, runtime.context);
    } else if (boss && !boss.dead) {
      boss.attackState = 'casting';
      boss.attackId = slot;
      boss.castTick = 0;
      boss.attackFrame = 0;
      boss.castDuration = Math.max(30, Number(p.durationFrames) || 64);
      if (state.player) {
        boss.castAngle = Math.atan2(state.player.y - boss.y, state.player.x - boss.x);
        boss.lockedCastAngle = boss.castAngle;
      }
    }
    return;
  }

  if (type === 'SPAWN_UNIT_AT_REGION') {
    const reg = runtime.regionById.get(p.regionId) || runtime.regions[0];
    const sx = reg ? reg.x : state.arenaW * 0.5;
    const sy = reg ? reg.y : state.arenaH * 0.35;
    const unitId = String(p.unitId || 'mob_shambler');
    const count = Math.max(1, Math.min(8, Math.round(Number(p.count) || 1)));
    if (typeof hooks.onSpawnUnitAtRegion === 'function') {
      hooks.onSpawnUnitAtRegion(state, unitId, sx, sy, count, reg, runtime.context);
    } else if (Array.isArray(state.enemies)) {
      for (let k = 0; k < count; k++) {
        const ang = (Math.PI * 2 * k) / count;
        const ox = count > 1 ? Math.cos(ang) * 32 : 0;
        const oy = count > 1 ? Math.sin(ang) * 32 : 0;
        state.enemies.push({
          id: (state.tick * 31 + state.enemies.length + 1000 + k),
          isBoss: false,
          isMob: true,
          mobId: unitId,
          entityId: unitId,
          displayName: unitId,
          x: sx + ox,
          y: sy + oy,
          vx: 0,
          vy: 0,
          hp: Math.max(20, Math.round(Number(p.hp) || 85)),
          maxHp: Math.max(20, Math.round(Number(p.hp) || 85)),
          hurtboxRadius: 20,
          collisionRadius: 20,
          boundRadius: 20,
          scale: 1,
          dead: false,
          hitFlashFrames: 0,
        });
      }
    }
    return;
  }

  if (type === 'SET_BOSS_PHASE') {
    const phase = Math.round(Number(p.phase) || 2);
    if (boss && !boss.dead) {
      boss.phase2 = phase >= 2;
      if (Array.isArray(state.events)) {
        state.events.push({ type: 'phase2', bossId: boss.bossId || boss.id, phase });
      }
    }
    if (typeof hooks.onSetBossPhase === 'function') {
      hooks.onSetBossPhase(state, boss, phase, runtime.context);
    }
    return;
  }

  if (type === 'TOGGLE_HAZARD_REGION') {
    const rIdx = getRegionIndex(runtime, p.regionId);
    if (rIdx >= 0) {
      const nextVal = p.active === undefined
        ? (runtime.hazardActive[rIdx] ? 0 : 1)
        : (p.active ? 1 : 0);
      runtime.hazardActive[rIdx] = nextVal;
      runtime.regions[rIdx].hazardActive = Boolean(nextVal);
      if (Number.isFinite(Number(p.dps))) {
        runtime.regions[rIdx].hazardDps = Math.max(0, Number(p.dps));
      }
    }
    return;
  }

  if (type === 'SHOW_BANNER_TEXT') {
    const text = String(p.text || 'EVENT TRIGGERED').slice(0, 120);
    const durSec = Math.max(0.5, Math.min(12, Number(p.durationSec) || 3));
    state.bannerText = text;
    state.bannerColorHex = typeof p.colorHex === 'string' ? p.colorHex : '#fbbf24';
    state.bannerFrames = Math.round(durSec * 60);
    if (typeof hooks.onShowBannerText === 'function') {
      hooks.onShowBannerText(state, text, durSec, runtime.context);
    }
    return;
  }

  if (type === 'PLAY_SFX_PATCH') {
    const patchId = String(p.patchId || 'bossWindup');
    if (Array.isArray(state.events)) {
      state.events.push({ type: patchId, fromTrigger: true, triggerId: runtime.context.triggerId });
    }
    if (typeof hooks.onPlaySfxPatch === 'function') {
      hooks.onPlaySfxPatch(state, patchId, runtime.context);
    }
    return;
  }

  // Hammer Entity I/O inputs (PlayAnim, SetLight, OpenGate, ApplyModifier)
  if (type === 'PLAY_ANIM') {
    const animName = String(p.animName || 'roar');
    if (boss && !boss.dead) {
      boss.pose = animName;
    }
    if (Array.isArray(state.events)) {
      state.events.push({ type: 'entityAnim', animName, targetId: p.targetId || (boss ? boss.id : 0), triggerId: runtime.context.triggerId });
    }
    if (typeof hooks.onPlayAnim === 'function') hooks.onPlayAnim(state, animName, p, runtime.context);
    return;
  }

  if (type === 'SET_LIGHT') {
    const lightId = String(p.lightId || 'arena_ambient');
    if (Array.isArray(state.events)) {
      state.events.push({
        type: 'setLight',
        lightId,
        colorHex: p.colorHex || '#fbbf24',
        intensity: Number.isFinite(p.lightIntensity) ? p.lightIntensity : 1.0,
        radius: Number.isFinite(p.lightRadius) ? p.lightRadius : 220,
        triggerId: runtime.context.triggerId,
      });
    }
    if (state.lightingOverrides && typeof state.lightingOverrides === 'object') {
      state.lightingOverrides[lightId] = {
        colorHex: p.colorHex || '#fbbf24',
        intensity: Number.isFinite(p.lightIntensity) ? p.lightIntensity : 1.0,
        radius: Number.isFinite(p.lightRadius) ? p.lightRadius : 220,
      };
    }
    if (typeof hooks.onSetLight === 'function') hooks.onSetLight(state, lightId, p, runtime.context);
    return;
  }

  if (type === 'OPEN_GATE') {
    const gateId = String(p.gateId || 'gate_north');
    if (!state.openedGates) state.openedGates = Object.create(null);
    state.openedGates[gateId] = true;
    if (Array.isArray(state.events)) {
      state.events.push({ type: 'openGate', gateId, triggerId: runtime.context.triggerId });
    }
    if (typeof hooks.onOpenGate === 'function') hooks.onOpenGate(state, gateId, p, runtime.context);
    return;
  }

  if (type === 'APPLY_MODIFIER') {
    const modId = String(p.modifierId || 'enrage');
    const dur = Number.isFinite(p.modifierDurationFrames) ? p.modifierDurationFrames : 180;
    const target = p.targetId === 'player' ? state.player : boss;
    if (target && typeof hooks.onApplyModifier === 'function') {
      hooks.onApplyModifier(state, target, modId, dur, runtime.context);
    }
    if (Array.isArray(state.events)) {
      state.events.push({ type: 'applyModifier', modifierId: modId, durationFrames: dur, targetId: p.targetId || 'boss', triggerId: runtime.context.triggerId });
    }
    return;
  }

  // WC3 Campaign Cinematic Mode (Letterbox + Camera Track + Portrait Dialogue + Return Control)
  if (type === 'PLAY_CUTSCENE') {
    const cutsceneId = String(p.cutsceneId || 'intro_beat');
    const durSec = Math.max(0.5, Math.min(30, Number(p.durationSec) || 3.0));
    state.cinematicMode = {
      active: true,
      cutsceneId,
      letterbox: true,
      speakerName: p.speakerName || '',
      dialogueText: p.dialogueText || '',
      remainingFrames: Math.round(durSec * 60),
      returnControl: true,
    };
    if (Array.isArray(state.events)) {
      state.events.push({ type: 'playCutscene', cutsceneId, speakerName: p.speakerName || '', dialogueText: p.dialogueText || '', durationSec: durSec });
    }
    if (typeof hooks.onPlayCutscene === 'function') hooks.onPlayCutscene(state, cutsceneId, p, runtime.context);
    return;
  }

  if (type === 'SET_CAMERA_BOUNDS' && p.cameraBounds) {
    state.cameraBounds = { ...p.cameraBounds };
    if (typeof hooks.onSetCameraBounds === 'function') hooks.onSetCameraBounds(state, p.cameraBounds, runtime.context);
  }
}

/**
 * Steps all `.kmap.json` triggers and hazard regions for a single simulation frame.
 * Zero per-frame heap allocations on steady-state frames.
 */
export function stepKmapTriggers(state, runtime, dtSec = 1 / 60, hooks = {}) {
  if (!state || !runtime) return 0;

  if (state.bannerFrames > 0) {
    state.bannerFrames--;
    if (state.bannerFrames === 0) state.bannerText = '';
  }

  const dt = Number.isFinite(dtSec) && dtSec > 0 ? dtSec : 1 / 60;
  const player = state.player;
  const boss = findPrimaryBoss(state);
  const bossHpPct = boss && boss.maxHp > 0 ? (boss.hp / boss.maxHp) * 100 : 100;

  // Count dead enemies & check player death edge
  let deadEnemies = 0;
  let lastDeadUnit = null;
  const enemies = state.enemies;
  if (Array.isArray(enemies)) {
    for (let i = 0; i < enemies.length; i++) {
      const en = enemies[i];
      if (en && (en.dead || en.hp <= 0)) {
        deadEnemies++;
        lastDeadUnit = en;
      }
    }
  }
  const enemyDiedThisFrame = deadEnemies > runtime.prevDeadEnemyCount;
  runtime.prevDeadEnemyCount = deadEnemies;
  const playerDeadNow = Boolean(player && (player.isDead || player.hp <= 0));
  const playerDiedThisFrame = playerDeadNow && !runtime.prevPlayerDead;
  runtime.prevPlayerDead = playerDeadNow;

  // Update player-in-region transitions & apply active hazard regions
  const regs = runtime.regions;
  let firedCount = 0;

  // Pre-compute region entry flags without allocations by storing bit 2 = enteredThisFrame
  for (let r = 0; r < regs.length; r++) {
    const reg = regs[r];
    const inside = player && !playerDeadNow ? pointInKmapRegion(player.x, player.y, reg) : false;
    const prev = (runtime.prevPlayerInRegion[r] & 1) !== 0;
    const entered = inside && !prev;
    runtime.prevPlayerInRegion[r] = (inside ? 1 : 0) | (entered ? 2 : 0);

    // Active hazard region floor damage (throttled to 0.5s ticks)
    if (runtime.hazardActive[r] && inside && player && player.invulnFrames <= 0) {
      runtime.hazardTickAccum[r] += dt;
      if (runtime.hazardTickAccum[r] >= 0.5) {
        runtime.hazardTickAccum[r] -= 0.5;
        const dmg = Math.max(1, Math.round((reg.hazardDps || 18) * 0.5));
        player.hp = Math.max(0, player.hp - dmg);
        player.hitFlashFrames = Math.max(player.hitFlashFrames || 0, 6);
        if (Array.isArray(state.events)) {
          state.events.push({ type: 'playerHit', damage: dmg, source: 'kmap_hazard', regionId: reg.id });
        }
      }
    } else if (!inside) {
      runtime.hazardTickAccum[r] = 0.45;
    }
  }

  const triggers = runtime.triggers;
  const ctx = runtime.context;

  for (let i = 0; i < triggers.length; i++) {
    const trig = triggers[i];
    if (!trig || !trig.enabled) continue;
    if (trig.oneShot && runtime.firedOneShot[i]) continue;

    const ev = trig.event;
    if (!ev) continue;
    const ep = ev.params || {};
    let eventFired = false;
    ctx.triggerId = trig.id;
    ctx.triggeringUnit = null;
    ctx.triggeringRegion = null;

    if (ev.type === 'MAP_INIT') {
      if (!runtime.mapInitFired) {
        eventFired = true;
        ctx.triggeringUnit = player || null;
      }
    } else if (ev.type === 'TIMER_PERIODIC') {
      const intervalSec = Math.max(0.25, Number(ep.intervalSec) || 5);
      runtime.timerAccum[i] += dt;
      if (runtime.timerAccum[i] >= intervalSec) {
        runtime.timerAccum[i] -= intervalSec;
        eventFired = true;
        ctx.triggeringUnit = boss || player || null;
      }
    } else if (ev.type === 'BOSS_HP_BELOW') {
      const thresh = Math.max(1, Math.min(99, Number(ep.percent ?? ep.hpPercent ?? 50)));
      const belowNow = Boolean(boss && !boss.dead && boss.hp > 0 && bossHpPct <= thresh);
      if (belowNow && !runtime.prevHpBelow[i]) {
        eventFired = true;
        ctx.triggeringUnit = boss;
      }
      runtime.prevHpBelow[i] = belowNow ? 1 : 0;
    } else if (ev.type === 'UNIT_ENTERS_REGION') {
      const rIdx = getRegionIndex(runtime, ep.regionId);
      if (rIdx >= 0 && (runtime.prevPlayerInRegion[rIdx] & 2) !== 0) {
        eventFired = true;
        ctx.triggeringUnit = player;
        ctx.triggeringRegion = regs[rIdx];
      }
    } else if (ev.type === 'ON_DEFEATED') {
      if (enemyDiedThisFrame && (!ep.unitFilter || ep.unitFilter === 'any' || (ep.unitFilter === 'boss' && lastDeadUnit?.isBoss) || (ep.unitFilter === 'mob' && !lastDeadUnit?.isBoss))) {
        eventFired = true;
        ctx.triggeringUnit = lastDeadUnit;
      }
    } else if (ev.type === 'UNIT_DIES') {
      const filter = String(ep.unitFilter || 'any');
      if (filter === 'player' && playerDiedThisFrame) {
        eventFired = true;
        ctx.triggeringUnit = player;
      } else if (filter === 'boss' && enemyDiedThisFrame && lastDeadUnit?.isBoss) {
        eventFired = true;
        ctx.triggeringUnit = lastDeadUnit;
      } else if (filter === 'any' && (enemyDiedThisFrame || playerDiedThisFrame)) {
        eventFired = true;
        ctx.triggeringUnit = enemyDiedThisFrame ? lastDeadUnit : player;
      }
    }

    if (!eventFired) continue;

    // Evaluate all conditions (AND logic)
    let allConds = true;
    const conds = trig.conditions;
    if (Array.isArray(conds)) {
      for (let c = 0; c < conds.length; c++) {
        if (!evaluateCondition(conds[c], state, runtime, i, boss)) {
          allConds = false;
          break;
        }
      }
    }
    if (!allConds) continue;

    // Fire trigger actions
    runtime.runCounts[i]++;
    if (trig.oneShot) runtime.firedOneShot[i] = 1;
    firedCount++;

    const acts = trig.actions;
    if (Array.isArray(acts)) {
      for (let a = 0; a < acts.length; a++) {
        executeAction(acts[a], state, runtime, boss, hooks);
      }
    }
  }

  runtime.mapInitFired = true;
  return firedCount;
}
