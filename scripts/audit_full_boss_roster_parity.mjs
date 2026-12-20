#!/usr/bin/env node
/**
 * KIZUNA COMPLETE EDITION — Full 30-Boss (210 Attack Slots) Combat Readability & Parity Audit
 *
 * Memory-safe single-pack streaming architecture (loads one .kpack.json at a time so peak heap stays < 150 MB).
 * Audits all 30 canonical bosses (24 regular + Pip/Pop + 4 secret/excluded = 210 attack slots)
 * across Production (boss_director + combat_engine + boss_attack_catalog + attack_spatial_contract)
 * and Sandbox (STAGE2_RANGE_SPECS + BOSS_ATTACK_RANGE_AUDIT + .kpack.json assets).
 *
 * Usage:
 *   node scripts/audit_full_boss_roster_parity.mjs [--phase=before|after]
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

import { createCombatState, stepCombatFrame, pointTestCombatShape } from '../src/game/combat_engine.mjs';
import {
  BOSS_CATALOG_28,
  SECRET_BOSS_CATALOG,
  REGULAR_24_BOSS_IDS,
  createDirectorState,
  createBossEntity,
  stepBossDirector,
  triggerCalibrationBossAttack,
  isExcelSlotTbd,
} from '../src/game/boss_director.mjs';
import {
  CANONICAL_BOSS_ATTACK_SPECS,
  resolveCanonicalAttackFrame,
} from '../src/game/boss_attack_catalog.mjs';
import {
  ATTACK_RESOLUTION,
  PROTECTED_BENCHMARK_BOSS_IDS,
  CALIBRATED_ATTACK_PROFILES,
  isPointInsideSpatialShape,
  resolveAttackContractDescriptor,
} from '../src/game/attack_spatial_contract.mjs';
import { STAGE2_RANGE_SPECS } from '../kizuna-2-handoff/scripts/lib/kizuna_stage2_combat_2d.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const phaseArg = process.argv.find((a) => a.startsWith('--phase='));
const PHASE = phaseArg ? phaseArg.split('=')[1] : 'snapshot';

const ATTACK_SLOTS = ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07'];

const CANONICAL_ALIAS_MAP = Object.freeze({
  lina: 'lina_reverse',
  jester: 'isoka',
  king_wobble: 'wobble',
  honey_bear: 'honeybear',
  dreadnought: 'dreadnot',
  banana_queen: 'bananqueen',
  thorn_djinn: 'thorndjinn',
  time_oracle: 'timeoracle',
  hollow_warden: 'hollowwarden',
  hollowknight: 'hollowwarden',
  pork_king: 'porkking',
  crystalwarden: 'frost',
  captain_brinebeard: 'brinebeard',
  the_librarian: 'librarian',
  the_conductor: 'conductor',
  condutor: 'conductor',
  crimson_hornet: 'forge_crimson_hornet',
  broodmother_widow: 'forge_broodmother_widow',
  scarab_juggernaut: 'forge_scarab_juggernaut',
  sora_gateguard: 'gatekeeper',
  storm_sovereign: 'storm',
});

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function loadJsonSafe(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) return null;
  return JSON.parse(fs.readFileSync(full, 'utf8'));
}

function extractSandboxAuditSpecs() {
  const html = fs.readFileSync(path.join(ROOT, 'KIZUNA_CREATOR_SANDBOX.html'), 'utf8');
  const start = html.indexOf('const BOSS_ATTACK_RANGE_AUDIT = {');
  const end = html.indexOf('function getBossAttackRangeSpec', start);
  if (start < 0 || end < 0) return {};
  const block = html.slice(start, end).replace('const BOSS_ATTACK_RANGE_AUDIT =', 'return ');
  try {
    return (new Function(block.replace(/;\s*$/, ';')))();
  } catch {
    return {};
  }
}

function checkProtectedBenchmarks() {
  const baselines = loadJsonSafe('pipeline/approved_boss_baselines.json') || {};
  const results = {};
  for (const bId of PROTECTED_BENCHMARK_BOSS_IDS) {
    const expected = baselines[bId]?.fileSha256 || null;
    const packRel = `models/pack/boss_${bId}.kpack.json`;
    const actual = fs.existsSync(path.join(ROOT, packRel)) ? sha256File(path.join(ROOT, packRel)) : null;
    results[bId] = {
      packPath: packRel,
      expectedSha256: expected,
      actualSha256: actual,
      intact: Boolean(expected && actual && expected === actual),
    };
  }
  return results;
}

function mapPromptAttackTaxonomy(spec, genericFallback) {
  if (genericFallback || !spec) return 'OTHER_CANONICAL_CLASS';
  const ac = spec.attackClass;
  const ek = spec.effectKind || '';
  if (ac === 'MELEE_SWEEP') {
    if (ek.includes('double') || ek.includes('flurry') || ek.includes('fury')) return 'MULTI_STRIKE';
    return 'PHYSICAL_MELEE_SWEEP';
  }
  if (ac === 'MELEE_LUNGE') {
    if (ek.includes('triple') || ek.includes('omnislash') || ek.includes('double')) return 'MULTI_STRIKE';
    if (ek.includes('arm') || ek.includes('stinger') || ek.includes('punch') || ek.includes('kick')) return 'PHYSICAL_MELEE_THRUST';
    return 'BODY_LUNGE';
  }
  if (ac === 'LEAP_SLAM') return 'OVERHEAD_SLAM';
  if (ac === 'THROW_RETRIEVE') return 'THROWN_PHYSICAL_WEAPON';
  if (ac === 'LINEAR_PROJECTILE' || ac === 'SPREAD_FAN' || ac === 'BEAM_CORRIDOR' || ac === 'OHK_CORRIDOR') return 'MAGICAL_PROJECTILE';
  if (ac === 'TARGETED_ZONE') return ek.includes('blizzard') || ek.includes('meteor') || ek.includes('starfall') || ek.includes('rocket') || ek.includes('book') ? 'OVERHEAD_AOE' : 'GROUND_AOE';
  if (ac === 'RADIAL_AOE') return 'RADIAL_AOE';
  if (ac === 'ORBIT_SWARM') return 'SUMMONED_ENTITY';
  if (ac === 'SELF_BUFF') return ek.includes('growth') || ek.includes('titan') ? 'TRANSFORMATION' : 'PERSISTENT_FIELD';
  return 'OTHER_CANONICAL_CLASS';
}

function isPointInShape(px, py, shape, pad = 0) {
  if (!shape) return false;
  if (shape.kind === 'sector' || shape.kind === 'swept_sector' || shape.kind === 'arc_sector') {
    return isPointInsideSpatialShape(px, py, shape, pad);
  }
  return pointTestCombatShape(px, py, pad, shape);
}

function getShapeAabb(shape, pad = 6) {
  if (!shape) return [0, 0, -1, -1];
  if (shape.kind === 'circle') {
    const r = (shape.radius || 0) + pad;
    return [shape.x - r, shape.y - r, shape.x + r, shape.y + r];
  }
  if (shape.kind === 'ellipse') {
    const rx = (shape.rx || shape.radius || 0) + pad;
    const ry = (shape.ry || shape.radius || 0) + pad;
    return [shape.x - rx, shape.y - ry, shape.x + rx, shape.y + ry];
  }
  if (shape.kind === 'ring' || shape.kind === 'sector' || shape.kind === 'ring_arc' || shape.kind === 'swept_sector' || shape.kind === 'arc_sector') {
    const cx = shape.cx ?? shape.x ?? 0;
    const cy = shape.cy ?? shape.y ?? 0;
    const r = (shape.rOuter ?? shape.outerRadius ?? shape.radius ?? 280) + pad;
    return [cx - r, cy - r, cx + r, cy + r];
  }
  if (shape.kind === 'capsule') {
    const r = (shape.radius || 18) + pad;
    const x2 = shape.x2 ?? shape.x;
    const y2 = shape.y2 ?? shape.y;
    return [Math.min(shape.x, x2) - r, Math.min(shape.y, y2) - r, Math.max(shape.x, x2) + r, Math.max(shape.y, y2) + r];
  }
  if (shape.kind === 'line' || shape.kind === 'rect') {
    const len = shape.length || shape.len || 0;
    const hw = shape.halfWidth || shape.halfW || 0;
    const cx = shape.x ?? 0;
    const cy = shape.y ?? 0;
    const ang = shape.angle ?? shape.ang ?? 0;
    const ex = cx + Math.cos(ang) * len;
    const ey = cy + Math.sin(ang) * len;
    return [Math.min(cx, ex) - hw - pad, Math.min(cy, ey) - hw - pad, Math.max(cx, ex) + hw + pad, Math.max(cy, ey) + hw + pad];
  }
  return [-1e6, -1e6, 1e6, 1e6];
}

function computePolygonMetrics(teleShapes, dmgShapes, bounds) {
  const step = 18;
  let telePts = 0;
  let dmgPts = 0;
  let bothPts = 0;
  let unwarnedPts = 0;
  let unusedPts = 0;
  let teleMaxReach = 0;
  let dmgMaxReach = 0;

  const tWrap = teleShapes.map((s) => ({ s, bb: getShapeAabb(s, 4) }));
  const dWrap = dmgShapes.map((s) => ({ s, bb: getShapeAabb(s, 4) }));

  const { ox, oy, xMin, xMax, yMin, yMax } = bounds;
  for (let gx = xMin; gx <= xMax; gx += step) {
    for (let gy = yMin; gy <= yMax; gy += step) {
      let inTele = false;
      for (let i = 0; i < tWrap.length; i++) {
        const bb = tWrap[i].bb;
        if (gx < bb[0] || gx > bb[2] || gy < bb[1] || gy > bb[3]) continue;
        if (isPointInShape(gx, gy, tWrap[i].s, 2)) {
          inTele = true;
          break;
        }
      }
      let inDmg = false;
      for (let i = 0; i < dWrap.length; i++) {
        const bb = dWrap[i].bb;
        if (gx < bb[0] || gx > bb[2] || gy < bb[1] || gy > bb[3]) continue;
        if (isPointInShape(gx, gy, dWrap[i].s, 2)) {
          inDmg = true;
          break;
        }
      }
      if (!inTele && !inDmg) continue;
      const d = Math.hypot(gx - ox, gy - oy);
      if (inTele) {
        telePts++;
        if (d > teleMaxReach) teleMaxReach = d;
      }
      if (inDmg) {
        dmgPts++;
        if (d > dmgMaxReach) dmgMaxReach = d;
      }
      if (inTele && inDmg) bothPts++;
      else if (inDmg && !inTele) unwarnedPts++;
      else if (inTele && !inDmg) unusedPts++;
    }
  }

  const unionPts = telePts + dmgPts - bothPts;
  const iou = unionPts > 0 ? +(bothPts / unionPts).toFixed(3) : (dmgPts === 0 && telePts === 0 ? 1 : 0);
  const precision = telePts > 0 ? +(bothPts / telePts).toFixed(3) : 0;
  const coverage = dmgPts > 0 ? +(bothPts / dmgPts).toFixed(3) : 0;
  const unwarnedPct = dmgPts > 0 ? +((unwarnedPts / dmgPts) * 100).toFixed(2) : 0;
  const unusedPct = telePts > 0 ? +((unusedPts / telePts) * 100).toFixed(2) : 0;

  return {
    telePts,
    dmgPts,
    bothPts,
    unwarnedPts,
    unusedPts,
    iou,
    precision,
    coverage,
    unwarnedPct,
    unusedPct,
    teleMaxReachPx: Math.round(teleMaxReach),
    dmgMaxReachPx: Math.round(dmgMaxReach),
  };
}

function simulateProductionAttack(bossId, attackId, tier = 1) {
  const sim = createCombatState({ arenaW: 1440, arenaH: 900 });
  const director = createDirectorState({ seed: 2026, wave: tier >= 2 ? 20 : 1 });
  director.mainLevelIndex = tier >= 2 ? 20 : 16;
  director.ngPlusLevel = 1;
  director.bossRotationIndex = tier >= 2 ? 2 : 1;
  const ox = 420;
  const oy = 450;
  sim.player.x = 720;
  sim.player.y = 450;
  sim.player.hp = 99999;
  sim.player.maxHp = 99999;
  sim.player.attackCooldownFrames = 99999;
  if (sim.input) sim.input.autoFire = false;
  const boss = createBossEntity(sim, bossId, ox, oy, 1);
  boss.rotationTier = tier;
  sim.enemies.push(boss);

  const triggered = triggerCalibrationBossAttack(sim, boss, director, attackId);
  if (!triggered) return { triggered: false };

  const teleShapes = [];
  const dmgShapes = [];
  let windupTeleFrames = 0;
  let recoveryTeleFrames = 0;
  let recoveryDmgFrames = 0;
  let castEndTick = null;
  const fireTickObserved = boss.castFireTick || 30;
  const lockTickObserved = boss.castLockTick || 18;
  const durObserved = boss.castDuration || 60;
  let firstDmgTick = null;
  let totalProjSpawned = 0;
  let totalZonesSpawned = 0;
  let totalShardsSpawned = 0;
  let totalMinionsSpawned = 0;
  const bossStartPos = { x: boss.x, y: boss.y };
  let bossMaxDisp = 0;
  const seenProjIds = new Set();
  const seenZoneIds = new Set();
  const seenEnemyIds = new Set(sim.enemies.map((e) => e.id));
  const observedResolutions = new Set();
  const observedTargetSockets = new Set();
  const observedElevations = [];
  let observed25DEntities = 0;

  const maxSteps = 240;
  let castCompleted = false;
  for (let f = 0; f < maxSteps; f++) {
    sim.player.invulnTicks = 0;
    sim.player.attackCooldownFrames = 99999;
    // After aim-lock, sidestep the dummy target out of projectile path so non-piercing projectiles
    // travel their true unobstructed range instead of terminating early at 272px on a stationary dummy.
    if (f === lockTickObserved + 1) {
      sim.player.x = 1380;
      sim.player.y = 860;
    }
    stepCombatFrame(sim, (st) => stepBossDirector(st, director));

    const disp = Math.hypot(boss.x - bossStartPos.x, boss.y - bossStartPos.y);
    if (disp > bossMaxDisp) bossMaxDisp = disp;

    const inRecovery = boss.attackState === 'casting' && boss.castTick >= Math.max(boss.castFireTick + 14, Math.floor(boss.castDuration * 0.78));
    if (boss.attackState !== 'casting' && castEndTick === null) {
      castEndTick = f;
      castCompleted = true;
    }
    if (castCompleted) {
      boss.aiCooldown = 999;
    }

    for (const hb of sim.pools.hitboxes) {
      if (!hb.active || hb.owner !== 'enemy') continue;
      if (hb.resolution && ATTACK_RESOLUTION[hb.resolution]) {
        observedResolutions.add(hb.resolution);
        if (hb.targetSocket) observedTargetSockets.add(hb.targetSocket);
        if (typeof hb.shape?.elevationZ === 'number') {
          observedElevations.push(hb.shape.elevationZ);
          observed25DEntities++;
        }
      }
      if (hb.isWobbleA01 && hb.wobbleA01) {
        if (hb.wobbleA01.phase === 'WINDUP') {
          windupTeleFrames++;
          teleShapes.push({ ...hb.wobbleA01.sweptSector });
        } else if (hb.wobbleA01.phase === 'ACTIVE' && hb.wobbleA01.activeSlice) {
          if (firstDmgTick === null) firstDmgTick = f;
          dmgShapes.push({ ...hb.wobbleA01.activeSlice });
        }
        continue;
      }
      if (hb.isHoneyBearA01 && hb.honeybearA01) {
        if (hb.honeybearA01.phase === 'WINDUP') {
          windupTeleFrames++;
          for (const bs of hb.honeybearA01.beatSectors) {
            teleShapes.push({ ...bs });
          }
        } else if (hb.honeybearA01.phase === 'ACTIVE' && hb.honeybearA01.activeSlice) {
          if (firstDmgTick === null) firstDmgTick = f;
          dmgShapes.push({ ...hb.honeybearA01.activeSlice });
        }
        continue;
      }

      const shCopy = { ...hb.shape };
      if (hb.phase === 'windup_lock' || (hb.phase === 'windup_track' && hb.elapsedFrames >= Math.max(1, hb.lockFrame - 2))) {
        windupTeleFrames++;
        teleShapes.push(shCopy);
      } else if (hb.phase === 'active') {
        if (!hb.visualOnly && hb.damage > 0) {
          if (firstDmgTick === null) firstDmgTick = f;
          dmgShapes.push(shCopy);
        }
        if (inRecovery) recoveryDmgFrames++;
      } else if (hb.phase === 'linger') {
        if (boss.attackState === 'casting') recoveryTeleFrames++;
      }
    }

    for (const pr of sim.pools.projectiles) {
      if (!pr.active || pr.owner !== 'enemy') continue;
      if (pr.resolution && ATTACK_RESOLUTION[pr.resolution]) {
        observedResolutions.add(pr.resolution);
        if (pr.targetSocket) observedTargetSockets.add(pr.targetSocket);
        if (typeof pr.elevationZ === 'number') {
          observedElevations.push(pr.elevationZ);
          observed25DEntities++;
        }
      }
      if (!seenProjIds.has(pr.id)) {
        seenProjIds.add(pr.id);
        totalProjSpawned++;
        if (pr.kind === 'boss_shard') totalShardsSpawned++;
      }
      if (firstDmgTick === null) firstDmgTick = f;
      if ((pr.lifeFrames & 1) === 0 || pr.lifeFrames <= 2) {
        dmgShapes.push({ kind: 'circle', x: pr.x, y: pr.y, radius: Math.max(8, pr.radius || 12) });
      }
    }

    for (let zi = 0; zi < sim.zones.length; zi++) {
      const z = sim.zones[zi];
      if (z.resolution && ATTACK_RESOLUTION[z.resolution]) {
        observedResolutions.add(z.resolution);
        if (z.targetSocket) observedTargetSockets.add(z.targetSocket);
        if (typeof z.elevationZ === 'number') {
          observedElevations.push(z.elevationZ);
          observed25DEntities++;
        }
      }
      const zTag = `${z.kind}:${Math.round(z.x)}:${Math.round(z.y)}:${z.maxLifeFrames}`;
      if (!seenZoneIds.has(zTag)) {
        seenZoneIds.add(zTag);
        totalZonesSpawned++;
      }
      if (z.visualOnly) continue;
      if (z.lifeFrames < (z.warmupFrames || 0)) {
        teleShapes.push({ kind: 'circle', x: z.x, y: z.y, radius: z.radius });
      } else {
        if (firstDmgTick === null) firstDmgTick = f;
        if (z.kind === 'frost_barrier_cage') {
          for (let g = 0; g < 3; g++) {
            const gapA = (z.rotOffset || 0) + (Math.PI * 2 * g) / 3;
            dmgShapes.push({
              kind: 'ring_arc',
              x: z.x,
              y: z.y,
              innerRadius: Math.max(2, (z.radius || 224) - 18),
              outerRadius: (z.radius || 224) + 18,
              angle: gapA + Math.PI / 3,
              halfAngle: Math.PI / 3 - 0.34,
            });
          }
        } else if (z.kind === 'isoka_bungee_wall') {
          dmgShapes.push({ kind: 'capsule', x: z.x, y: z.y, x2: z.x2, y2: z.y2, radius: 14 });
        } else {
          dmgShapes.push({ kind: 'circle', x: z.x, y: z.y, radius: z.radius });
        }
      }
    }

    for (const en of sim.enemies) {
      if (!seenEnemyIds.has(en.id)) {
        seenEnemyIds.add(en.id);
        totalMinionsSpawned++;
        dmgShapes.push({ kind: 'circle', x: en.x, y: en.y, radius: en.hurtboxRadius || 22 });
      }
    }

    if (castCompleted && sim.pools.projectiles.every((p) => !p.active) && f > (castEndTick + 20)) {
      break;
    }
  }

  const dedupShapes = (arr) => {
    const out = [];
    const seen = new Set();
    for (const s of arr) {
      const qx = Math.round((s.x ?? s.cx ?? 0) / 14);
      const qy = Math.round((s.y ?? s.cy ?? 0) / 14);
      const q2 = Math.round((s.x2 ?? s.rOuter ?? s.outerRadius ?? s.radius ?? 0) / 8);
      const qa = Math.round((s.angle ?? s.angCenter ?? 0) * 30);
      const k = `${s.kind}:${qx}:${qy}:${q2}:${qa}`;
      if (!seen.has(k)) {
        seen.add(k);
        out.push(s);
      }
    }
    return out;
  };

  const tShapes = dedupShapes(teleShapes);
  const dShapes = dedupShapes(dmgShapes);

  const metrics = computePolygonMetrics(tShapes, dShapes, {
    ox,
    oy,
    xMin: ox - 520,
    xMax: ox + 1020,
    yMin: oy - 480,
    yMax: oy + 480,
  });

  const sevContact = dShapes.some((s) => isPointInShape(720, 450, s, 14));
  const sevfContact = dShapes.some((s) => isPointInShape(720, 450, s, 13));

  return {
    triggered: true,
    teleShapeCount: tShapes.length,
    dmgShapeCount: dShapes.length,
    totalProjSpawned,
    totalZonesSpawned,
    totalShardsSpawned,
    totalMinionsSpawned,
    bossMaxDispPx: Math.round(bossMaxDisp),
    timeline: { lock: lockTickObserved, fire: fireTickObserved, dur: durObserved, firstDmgTick },
    timingOffsetFrames: firstDmgTick !== null ? firstDmgTick - fireTickObserved : 0,
    recoveryTeleFrames,
    recoveryDmgFrames,
    sevTargetContact: sevContact,
    sevfTargetContact: sevfContact,
    observedResolutions: [...observedResolutions],
    observedTargetSockets: [...observedTargetSockets],
    observedElevationZ: observedElevations.length > 0 ? Number((observedElevations.reduce((s, v) => s + v, 0) / observedElevations.length).toFixed(1)) : null,
    observed25DEntities,
    migratedToUniversal25D: observed25DEntities > 0 && observedResolutions.size > 0 && observedTargetSockets.size > 0,
    ...metrics,
  };
}

function inspectAssetCoverageForPack(bossEntry, atkId, pack) {
  const spec = CANONICAL_BOSS_ATTACK_SPECS[bossEntry.id]?.[atkId] || null;
  if (!pack) {
    return { packFound: false, hasBodyFrames: false, hasProjSprite: false, assetMissing: true, socketCount: 0, tipReachPx: null, maxAirHeightPx: null };
  }

  let hasBodyFrames = false;
  let socketCount = 0;
  let tipReachPx = null;
  let maxAirHeightPx = null;

  if (bossEntry.isInsect) {
    const entId = bossEntry.id.replace('forge_', 'insect_');
    const ent = pack.entities?.[entId] || pack.entities?.[bossEntry.id];
    hasBodyFrames = Boolean(ent?.poses?.active?.E || ent?.dirs?.E);
    socketCount = Object.keys(ent?.neutral_sockets || ent?.direction_sockets?.E || {}).length;
  } else if (bossEntry.pack === 'core_secrets') {
    const ent = pack.entities?.[bossEntry.id];
    hasBodyFrames = Boolean(ent?.rle || ent?.poses?.idle?.E || ent?.dirs?.E);
  } else {
    const frames = pack.attacks?.E?.[atkId];
    hasBodyFrames = Array.isArray(frames) && frames.length >= 8;
    if (Array.isArray(frames)) {
      let maxFwd = -Infinity;
      let maxAir = -Infinity;
      for (const fr of frames) {
        if (!fr?.s) continue;
        socketCount = Math.max(socketCount, Object.keys(fr.s).length);
        const anchor = fr.s.GROUND_ANCHOR?.pixel || [464, 580];
        const tip = fr.s.WEAPON_TIP_R?.pixel || fr.s.STAFF_TIP?.pixel || fr.s.HAND_CAST_L?.pixel;
        if (tip) {
          const fwd = (tip[0] - anchor[0]) * 0.65;
          const air = (anchor[1] - tip[1]) * 0.675;
          if (fwd > maxFwd) maxFwd = fwd;
          if (air > maxAir) maxAir = air;
        }
      }
      if (maxFwd > -Infinity) tipReachPx = Math.round(maxFwd);
      if (maxAir > -Infinity) maxAirHeightPx = Math.round(maxAir);
    }
  }

  let hasProjSprite = true;
  if (spec && !spec.sandboxProcedural && spec.spriteKey) {
    const res = resolveCanonicalAttackFrame(pack, { spriteKey: spec.spriteKey, lifeFrames: 6 });
    hasProjSprite = Boolean(res?.ok);
  } else if (!spec && bossEntry.pack !== 'core_secrets') {
    const pk = bossEntry.projKeys?.[0];
    hasProjSprite = pk ? Boolean(pack.projectiles?.[pk] || pack.projectileStages?.[pk]) : false;
  }

  return {
    packFound: true,
    hasBodyFrames,
    hasProjSprite,
    assetMissing: !hasBodyFrames || !hasProjSprite,
    socketCount,
    tipReachPx,
    maxAirHeightPx,
  };
}

function classifyAndScoreSlot(bossId, atkId, spec, prod, s2Spec, auditSpec, assetInfo) {
  const rootCauses = [];
  let severityScore = 0;
  const isProtected = PROTECTED_BENCHMARK_BOSS_IDS.includes(bossId);
  const genericFallback = !spec;

  if (genericFallback) {
    rootCauses.push('RC_A:GENERIC_FALLBACK_NO_CANONICAL_SPEC');
    severityScore += 35;
    if (atkId === 'A03') {
      rootCauses.push('RC_A:DROPPED_A03_RELEASE_HANDLER');
      severityScore += 45;
    }
  }

  if (prod.triggered) {
    if (prod.dmgPts === 0 && prod.telePts > 0 && spec?.attackClass !== 'ORBIT_SWARM') {
      rootCauses.push('RC_A:ZERO_DAMAGE_TELEGRAPH_GHOST');
      severityScore += 40;
    }
    if (prod.unwarnedPct > 5) {
      rootCauses.push(`RC_B:UNWARNED_DAMAGE_${prod.unwarnedPct}%`);
      severityScore += Math.min(45, Math.round(prod.unwarnedPct * 0.9));
    }
    if (prod.totalShardsSpawned > 0 && spec?.effectKind !== 'frost_orb_shatter') {
      rootCauses.push('RC_D:UNWARNED_SHATTER_OR_AURA_SHARDS');
      severityScore += 28;
    }
    if (spec?.attackClass === 'SPREAD_FAN' && !isProtected && prod.unusedPct > 35) {
      rootCauses.push('RC_C:OVERSIZED_SOLID_FAN_WEDGE');
      severityScore += 24;
    }
    if (prod.telePts > 0 && prod.precision < 0.72 && prod.unusedPct > 28) {
      rootCauses.push(`RC_G:OVERSIZED_TELEGRAPH_LOW_PRECISION_${Math.round(prod.precision * 100)}%`);
      severityScore += Math.min(34, Math.round((1 - prod.precision) * 38));
    }
    if (prod.recoveryTeleFrames > 0) {
      rootCauses.push(`RC_H:LINGERING_RECOVERY_TELEGRAPH_${prod.recoveryTeleFrames}f`);
      severityScore += 18;
    }
    if (prod.recoveryDmgFrames > 0) {
      rootCauses.push(`RC_H:RECOVERY_DAMAGE_LEAK_${prod.recoveryDmgFrames}f`);
      severityScore += 28;
    }
    if (Math.abs(prod.teleMaxReachPx - prod.dmgMaxReachPx) > 75 && prod.dmgMaxReachPx > 0) {
      rootCauses.push(`RC_G:REACH_MISMATCH_${prod.teleMaxReachPx}_VS_${prod.dmgMaxReachPx}px`);
      severityScore += 20;
    }
  } else {
    rootCauses.push('RC_A:TRIGGER_FAILED');
    severityScore += 50;
  }

  if (s2Spec && spec) {
    if (Math.abs((s2Spec.rangePx || 0) - (spec.rangePx || 0)) > 20 || Math.abs((s2Spec.halfW || 0) - (spec.halfW || 0)) > 8) {
      rootCauses.push(`RC_I:STAGE2_VS_CATALOG_DIVERGENCE(${s2Spec.rangePx}/${s2Spec.halfW}_vs_${spec.rangePx}/${spec.halfW})`);
      severityScore += 16;
    }
    if (auditSpec && (Math.abs((s2Spec.rangePx || 0) - (auditSpec.rangePx || 0)) > 20 || Math.abs((s2Spec.aoeR || 0) - (auditSpec.aoeR || 0)) > 20)) {
      rootCauses.push('RC_I:SANDBOX_STAGE2_VS_AUDIT_DIVERGENCE');
      severityScore += 14;
    }
  }

  if (bossId === 'indie' && atkId === 'A01' && prod.precision < 0.72) {
    rootCauses.push('RC_F:SATURN_RING_INNER_EYE_FILLED');
    severityScore += 18;
  }

  if (assetInfo.assetMissing && !spec?.sandboxProcedural) {
    rootCauses.push('RC_J:MISSING_KPACK_ASSET');
    severityScore += 12;
  }

  if (isExcelSlotTbd(bossId, atkId)) {
    rootCauses.push('RC_J:EXCEL_SLOT_TBD_FLAGGED');
    severityScore += 4;
  }

  let severity = 'P3_PASS';
  if (isProtected) {
    severity = rootCauses.some((c) => c.startsWith('RC_B') || c.startsWith('RC_A')) ? 'P1_BENCHMARK_PARITY' : 'P3_PROTECTED_PASS';
  } else if (severityScore >= 40) {
    severity = 'P0_CRITICAL';
  } else if (severityScore >= 20) {
    severity = 'P1_HIGH';
  } else if (severityScore >= 8) {
    severity = 'P2_MEDIUM';
  }

  return { severity, severityScore, rootCauses };
}

function buildCanonicalRoster() {
  const list = [];
  for (const id of REGULAR_24_BOSS_IDS) list.push({ ...BOSS_CATALOG_28[id], group: 'REGULAR_24' });
  for (const id of ['pip', 'pop']) list.push({ ...BOSS_CATALOG_28[id], group: 'TWIN_FINALE' });
  list.push({ ...BOSS_CATALOG_28.porkking, group: 'SECRET_OR_EXCLUDED' });
  list.push({ ...BOSS_CATALOG_28.hollowwarden, group: 'SECRET_OR_EXCLUDED' });
  list.push({ ...SECRET_BOSS_CATALOG.gatekeeper, group: 'SECRET_OR_EXCLUDED' });
  list.push({ ...SECRET_BOSS_CATALOG.storm, group: 'SECRET_OR_EXCLUDED' });
  return list;
}

function runAudit() {
  const roster = buildCanonicalRoster();
  const sandboxAuditSpecs = extractSandboxAuditSpecs();
  const protectedStatus = checkProtectedBenchmarks();

  const bossResults = [];
  const allAttacks = [];

  let cachedPackKey = null;
  let cachedPackData = null;
  const getPackSingle = (packKey) => {
    if (packKey === cachedPackKey) return cachedPackData;
    cachedPackKey = packKey;
    const p = path.join(ROOT, 'models/pack', `${packKey}.kpack.json`);
    cachedPackData = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
    return cachedPackData;
  };

  for (const boss of roster) {
    const pack = getPackSingle(boss.pack);
    const bossAttacks = [];
    for (const atkId of ATTACK_SLOTS) {
      const spec = CANONICAL_BOSS_ATTACK_SPECS[boss.id]?.[atkId] || null;
      const s2Spec = STAGE2_RANGE_SPECS[boss.id]?.[atkId] || null;
      const auditSpec = sandboxAuditSpecs[boss.id]?.[atkId] || null;
      const assetInfo = inspectAssetCoverageForPack(boss, atkId, pack);
      const prodT1 = simulateProductionAttack(boss.id, atkId, 1);
      const prodT2 = spec?.tier2 ? simulateProductionAttack(boss.id, atkId, 2) : null;
      const hasProfile = Boolean(CALIBRATED_ATTACK_PROFILES[`${boss.id}_${atkId}`] || CALIBRATED_ATTACK_PROFILES[boss.id]?.[atkId]);

      const worstProd = (prodT2 && prodT2.unwarnedPct > prodT1.unwarnedPct) ? prodT2 : prodT1;
      const classification = classifyAndScoreSlot(boss.id, atkId, spec, worstProd, s2Spec, auditSpec, assetInfo);
      const genericFallback = !spec;
      const contractDesc = resolveAttackContractDescriptor(boss.id, atkId, spec);
      const migratedToUniversal25D = Boolean(
        prodT1.migratedToUniversal25D &&
        prodT1.observedResolutions.includes(contractDesc.resolution)
      );

      const entry = {
        bossId: boss.id,
        bossName: boss.name,
        group: boss.group,
        isProtected: PROTECTED_BENCHMARK_BOSS_IDS.includes(boss.id),
        attackId: atkId,
        attackName: spec?.name || `Generic_${atkId}`,
        attackClass: mapPromptAttackTaxonomy(spec, genericFallback),
        rawAttackClass: spec?.attackClass || 'GENERIC_FALLBACK',
        resolutionModel: contractDesc.resolution,
        targetSocket: contractDesc.targetSocket,
        contactSource: contractDesc.contactSource,
        observedResolutions: prodT1.observedResolutions || [],
        observedElevationZ: prodT1.observedElevationZ,
        migratedToUniversal25D,
        animationId: `${boss.pack}:${atkId}`,
        visualAssetId: spec?.spriteKey || (genericFallback ? 'GENERIC_FALLBACK' : (spec.sandboxProcedural ? 'PROCEDURAL_RING_OR_ZONE' : null)),
        effectKind: spec?.effectKind || 'generic_fallback',
        telegraphGenerator: hasProfile ? 'attack_spatial_contract' : 'boss_director:spawnAttackTelegraph',
        collisionGenerator: genericFallback ? 'boss_director:genericDeck' : 'boss_director:executeAttackRelease',
        projectileGenerator: spec?.spriteKey ? `resolveCanonicalAttackFrame(${spec.spriteKey})` : 'none',
        impactGenerator: spec?.status ? `status:${spec.status}` : 'damage_pop',
        timeline: prodT1.timeline || null,
        approvalStatus: PROTECTED_BENCHMARK_BOSS_IDS.includes(boss.id)
          ? 'APPROVED_BENCHMARK'
          : (classification.severity === 'P3_PASS' ? 'PASS_READY_FOR_COLD_REVIEW' : 'REQUIRES_REPAIR_PENDING_COLD_REVIEW'),
        hasCalibratedProfile: hasProfile,
        weaponReach: assetInfo.tipReachPx,
        telegraphReach: worstProd.teleMaxReachPx ?? null,
        collisionReach: worstProd.dmgMaxReachPx ?? null,
        collisionCoverage: worstProd.coverage ?? null,
        telegraphPrecision: worstProd.precision ?? null,
        impactDisplacement: null,
        timingOffset: worstProd.timingOffsetFrames ?? null,
        genericFallback,
        rootCause: classification.rootCauses.join('; ') || 'NONE',
        recommendedRepair: classification.rootCauses.length ? classification.rootCauses[0] : 'NONE',
        affectedFiles: genericFallback
          ? ['src/game/boss_attack_catalog.mjs', 'src/game/boss_director.mjs']
          : (classification.rootCauses.length ? ['src/game/boss_director.mjs', 'src/game/attack_spatial_contract.mjs', 'kizuna-2-handoff/scripts/lib/kizuna_stage2_combat_2d.mjs'] : []),
        prodT1,
        prodT2,
        stage2Spec: s2Spec,
        sandboxAuditSpec: auditSpec,
        assetInfo,
        ...classification,
      };
      bossAttacks.push(entry);
      allAttacks.push(entry);
    }

    const p0Count = bossAttacks.filter((a) => a.severity === 'P0_CRITICAL').length;
    const p1Count = bossAttacks.filter((a) => a.severity === 'P1_HIGH' || a.severity === 'P1_BENCHMARK_PARITY').length;
    const p2Count = bossAttacks.filter((a) => a.severity === 'P2_MEDIUM').length;
    const avgIoU = +(bossAttacks.reduce((s, a) => s + (a.prodT1.iou || 0), 0) / bossAttacks.length).toFixed(3);
    const avgPrecision = +(bossAttacks.reduce((s, a) => s + (a.prodT1.precision || 0), 0) / bossAttacks.length).toFixed(3);
    const maxUnwarned = Math.max(...bossAttacks.map((a) => Math.max(a.prodT1.unwarnedPct || 0, a.prodT2?.unwarnedPct || 0)));
    const maxScore = Math.max(...bossAttacks.map((a) => a.severityScore));

    bossResults.push({
      bossId: boss.id,
      bossName: boss.name,
      group: boss.group,
      isProtected: PROTECTED_BENCHMARK_BOSS_IDS.includes(boss.id),
      p0Count,
      p1Count,
      p2Count,
      avgIoU,
      avgPrecision,
      maxUnwarnedPct: +maxUnwarned.toFixed(2),
      maxSeverityScore: maxScore,
      attacks: bossAttacks,
    });
  }

  cachedPackData = null;

  const rankedFailures = allAttacks
    .filter((a) => a.severity !== 'P3_PASS' && a.severity !== 'P3_PROTECTED_PASS')
    .sort((a, b) => b.severityScore - a.severityScore || a.bossId.localeCompare(b.bossId));

  const rootCauseCounts = {};
  for (const a of allAttacks) {
    for (const rc of a.rootCauses) {
      const parts = rc.split(':');
      const tag = `${parts[0]}:${parts[1].replace(/_\d+.*$/, '').replace(/\(.*\)$/, '')}`;
      rootCauseCounts[tag] = (rootCauseCounts[tag] || 0) + 1;
    }
  }

  const resolutionBreakdown = {
    [ATTACK_RESOLUTION.TARGETED_MELEE]: allAttacks.filter((a) => a.resolutionModel === ATTACK_RESOLUTION.TARGETED_MELEE).length,
    [ATTACK_RESOLUTION.SWEPT_MELEE]: allAttacks.filter((a) => a.resolutionModel === ATTACK_RESOLUTION.SWEPT_MELEE).length,
    [ATTACK_RESOLUTION.PROJECTILE]: allAttacks.filter((a) => a.resolutionModel === ATTACK_RESOLUTION.PROJECTILE).length,
    [ATTACK_RESOLUTION.GROUND_AOE]: allAttacks.filter((a) => a.resolutionModel === ATTACK_RESOLUTION.GROUND_AOE).length,
    [ATTACK_RESOLUTION.PERSISTENT_FIELD]: allAttacks.filter((a) => a.resolutionModel === ATTACK_RESOLUTION.PERSISTENT_FIELD).length,
  };
  const migratedAttackCount = allAttacks.filter((a) => a.migratedToUniversal25D).length;
  const unmigratedAttackCount = allAttacks.length - migratedAttackCount;

  const summary = {
    generatedAt: new Date().toISOString(),
    phase: PHASE,
    canonicalBossCount: roster.length,
    totalAttackSlots: allAttacks.length,
    migratedAttackCount,
    unmigratedAttackCount,
    resolutionBreakdown,
    aliasesResolved: CANONICAL_ALIAS_MAP,
    counts: {
      P0_CRITICAL: allAttacks.filter((a) => a.severity === 'P0_CRITICAL').length,
      P1_HIGH: allAttacks.filter((a) => a.severity === 'P1_HIGH' || a.severity === 'P1_BENCHMARK_PARITY').length,
      P2_MEDIUM: allAttacks.filter((a) => a.severity === 'P2_MEDIUM').length,
      P3_PASS: allAttacks.filter((a) => a.severity === 'P3_PASS' || a.severity === 'P3_PROTECTED_PASS').length,
    },
    avgRosterIoU: +(allAttacks.reduce((s, a) => s + (a.prodT1.iou || 0), 0) / allAttacks.length).toFixed(3),
    avgRosterPrecision: +(allAttacks.reduce((s, a) => s + (a.prodT1.precision || 0), 0) / allAttacks.length).toFixed(3),
    unwarnedHazardSlots: allAttacks.filter((a) => (a.prodT1.unwarnedPct || 0) > 5 || (a.prodT2?.unwarnedPct || 0) > 5).length,
    oversizedWarningSlots: allAttacks.filter((a) => a.rootCauses.some((c) => c.includes('OVERSIZED'))).length,
    undersizedWarningSlots: allAttacks.filter((a) => (a.prodT1.coverage ?? 1) < 0.90 && (a.prodT1.dmgPts || 0) > 0).length,
    timingErrorSlots: allAttacks.filter((a) => a.rootCauses.some((c) => c.startsWith('RC_H:'))).length,
    missingVisualAssetSlots: allAttacks.filter((a) => a.rootCauses.some((c) => c.includes('MISSING_KPACK_ASSET'))).length,
    rootCauseCounts,
    protectedBenchmarks: protectedStatus,
  };

  const outJson = { summary, bossResults, rankedFailures };
  const pipelineDir = path.join(ROOT, 'pipeline');
  fs.mkdirSync(pipelineDir, { recursive: true });
  fs.writeFileSync(path.join(pipelineDir, 'KIZUNA_BOSS_ATTACK_PARITY_AUDIT.json'), JSON.stringify(outJson, null, 2));
  if (PHASE === 'before') {
    fs.writeFileSync(path.join(pipelineDir, 'KIZUNA_BOSS_ATTACK_PARITY_AUDIT_BEFORE.json'), JSON.stringify(outJson, null, 2));
  }

  const lines = [
    `# KIZUNA Full Boss Roster Combat Readability & Parity Audit (${PHASE.toUpperCase()})`,
    '',
    `- Generated: ${summary.generatedAt}`,
    `- Canonical Bosses: ${summary.canonicalBossCount} (${REGULAR_24_BOSS_IDS.length} Regular + 2 Twin Finale + 4 Secret/Excluded) — 0 Alias Double-Counting`,
    `- Total Attack Slots Audited: ${summary.totalAttackSlots}`,
    `- Universal 2.5D Engine Migration: **${summary.migratedAttackCount}/${summary.totalAttackSlots} migrated** (${summary.unmigratedAttackCount} unmigrated)`,
    `- Resolution Breakdown: SWEPT_MELEE=${resolutionBreakdown.SWEPT_MELEE}, PROJECTILE=${resolutionBreakdown.PROJECTILE}, GROUND_AOE=${resolutionBreakdown.GROUND_AOE}, PERSISTENT_FIELD=${resolutionBreakdown.PERSISTENT_FIELD}, TARGETED_MELEE=${resolutionBreakdown.TARGETED_MELEE} (+ all ordinary mobs/elites/summons)`,
    `- Severity Distribution: P0=${summary.counts.P0_CRITICAL}, P1=${summary.counts.P1_HIGH}, P2=${summary.counts.P2_MEDIUM}, P3/PASS=${summary.counts.P3_PASS}`,
    `- Roster Mean Telegraph/Collision IoU: ${(summary.avgRosterIoU * 100).toFixed(1)}% | Mean Precision: ${(summary.avgRosterPrecision * 100).toFixed(1)}%`,
    `- Slots with Unwarned Damage (>5%): ${summary.unwarnedHazardSlots} | Oversized Warnings: ${summary.oversizedWarningSlots} | Undersized Warnings: ${summary.undersizedWarningSlots} | Timing Errors: ${summary.timingErrorSlots} | Missing Visual Assets: ${summary.missingVisualAssetSlots}`,
    '',
    '## Shared Root-Cause Breakdown',
    ...Object.entries(rootCauseCounts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `- **${k}**: ${v} slots`),
    '',
    '## Protected Benchmark SHA-256 Verification',
    ...Object.entries(protectedStatus).map(([id, st]) => `- **${id}**: ${st.intact ? 'INTACT' : 'CHANGED'} (\`${st.actualSha256}\`)`),
    '',
    '## Boss-by-Boss Summary',
    '| Boss | Group | Protected | P0 | P1 | P2 | Mean IoU | Mean Prec | Max Unwarned% |',
    '|---|---|---:|---:|---:|---:|---:|---:|---:|',
    ...bossResults.map((b) => `| ${b.bossId} (${b.bossName}) | ${b.group} | ${b.isProtected ? 'YES' : 'NO'} | ${b.p0Count} | ${b.p1Count} | ${b.p2Count} | ${(b.avgIoU * 100).toFixed(1)}% | ${(b.avgPrecision * 100).toFixed(1)}% | ${b.maxUnwarnedPct}% |`),
    '',
    '## Top 40 Severity-Ranked Failures',
    '| Rank | Boss | Attack | Severity | Score | IoU | Prec | Unwarned% | Root Causes |',
    '|---:|---|---|---|---:|---:|---:|---:|---|',
    ...rankedFailures.slice(0, 40).map((f, idx) => `| ${idx + 1} | ${f.bossId} | ${f.attackId} (${f.attackName}) | ${f.severity} | ${f.severityScore} | ${(f.prodT1.iou * 100).toFixed(1)}% | ${(f.prodT1.precision * 100).toFixed(1)}% | ${Math.max(f.prodT1.unwarnedPct, f.prodT2?.unwarnedPct || 0)}% | ${f.rootCauses.join('; ')} |`),
    '',
  ];
  fs.writeFileSync(path.join(pipelineDir, 'KIZUNA_BOSS_ATTACK_PARITY_AUDIT.md'), lines.join('\n'));
  console.log(JSON.stringify(summary, null, 2));
}

runAudit();
process.exit(0);
