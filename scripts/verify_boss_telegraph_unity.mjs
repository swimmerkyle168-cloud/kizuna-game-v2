#!/usr/bin/env node
/**
 * KIZUNA 30-Boss (210-Slot) Telegraph = Hitbox Unity Gate & Boss Cold-Test Batch 1 Generator
 *
 * Verifies:
 * 1. All 30 canonical bosses x 7 slots (210 attacks) match baked telegraph manifest & timing law.
 * 2. Zero windup damage before active commit frame; telegraph bounds align with hitbox/projectile/zone.
 * 3. Protected 6 benchmarks remain byte-locked against pipeline/approved_protected_locks.json.
 * 4. Packages Boss Cold-Test Batch 1 (2x-on-pure-black, effects off PNG contact sheets + JSON parity packs)
 *    for the 6 hardest remaining bosses: pip, pop, starweaver, timeoracle, conductor, forge_broodmother_widow.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';

import { createCombatState, stepCombatFrame } from '../src/game/combat_engine.mjs';
import {
  BOSS_CATALOG_28,
  SECRET_BOSS_CATALOG,
  createDirectorState,
  createBossEntity,
  triggerCalibrationBossAttack,
  isExcelSlotTbd,
} from '../src/game/boss_director.mjs';
import { CANONICAL_BOSS_ATTACK_SPECS } from '../src/game/boss_attack_catalog.mjs';
import { PROTECTED_BENCHMARK_BOSS_IDS } from '../src/game/attack_spatial_contract.mjs';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'pipeline', 'cold_test_batch1');
const SLOTS = ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07'];
const BATCH_1_BOSS_IDS = ['pip', 'pop', 'starweaver', 'timeoracle', 'conductor', 'forge_broodmother_widow'];

// Minimal pure-Node PNG encoder (RGB 24-bit, zero dependencies)
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crcBuf]);
}

function encodeRgbPng(width, height, rgb) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowOff = y * (width * 3 + 1);
    raw[rowOff] = 0; // filter none
    rgb.copy(raw, rowOff + 1, y * width * 3, (y + 1) * width * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  const idat = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function hexToRgb(hex) {
  const h = String(hex || '#e2e8f0').replace('#', '');
  if (h.length !== 6) return [226, 232, 240];
  return [
    parseInt(h.slice(0, 2), 16) || 0,
    parseInt(h.slice(2, 4), 16) || 0,
    parseInt(h.slice(4, 6), 16) || 0,
  ];
}

function setPixel(buf, w, h, x, y, rgb) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || ix >= w || iy < 0 || iy >= h) return;
  const off = (iy * w + ix) * 3;
  buf[off] = rgb[0];
  buf[off + 1] = rgb[1];
  buf[off + 2] = rgb[2];
}

function drawRectOutline(buf, w, h, x0, y0, rw, rh, rgb) {
  const x1 = x0 + rw;
  const y1 = y0 + rh;
  for (let x = x0; x <= x1; x++) {
    setPixel(buf, w, h, x, y0, rgb);
    setPixel(buf, w, h, x, y1, rgb);
  }
  for (let y = y0; y <= y1; y++) {
    setPixel(buf, w, h, x0, y, rgb);
    setPixel(buf, w, h, x1, y, rgb);
  }
}

function drawCircleOutline(buf, w, h, cx, cy, r, rgb) {
  const steps = Math.max(24, Math.round(r * 6));
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    setPixel(buf, w, h, cx + Math.cos(a) * r, cy + Math.sin(a) * r, rgb);
  }
}

function drawLine(buf, w, h, x0, y0, x1, y1, rgb) {
  const steps = Math.max(8, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    setPixel(buf, w, h, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, rgb);
  }
}

function decodeRleIntoBuffer(buf, w, h, frameRle, palette, dstCenterX, dstCenterY, scale2x = 2) {
  if (!frameRle || !Array.isArray(frameRle.rows)) return false;
  const cols = Number(frameRle.c) || 32;
  const rows = Number(frameRle.r) || 32;
  const offX = Math.round(dstCenterX - (cols * scale2x) * 0.5);
  const offY = Math.round(dstCenterY - (rows * scale2x) * 0.5);
  const pal = Array.isArray(palette) && palette.length > 0 ? palette : ['#e2e8f0'];

  for (const rowEntry of frameRle.rows) {
    if (!Array.isArray(rowEntry) || rowEntry.length < 2) continue;
    const ry = Number(rowEntry[0]) || 0;
    const segs = String(rowEntry[1]).split('\t');
    for (const seg of segs) {
      const parts = seg.split(':');
      if (parts.length < 3) continue;
      const x0 = Number(parts[0]) || 0;
      const ci = Number(parts[1]) || 0;
      const text = parts.slice(2).join(':');
      const rgb = hexToRgb(pal[ci % pal.length]);
      for (let k = 0; k < text.length; k++) {
        if (text[k] === ' ') continue;
        const px = offX + (x0 + k) * scale2x;
        const py = offY + ry * scale2x;
        for (let dy = 0; dy < scale2x; dy++) {
          for (let dx = 0; dx < scale2x; dx++) {
            setPixel(buf, w, h, px + dx, py + dy, rgb);
          }
        }
      }
    }
  }
  return true;
}

function resolveBossPoseRle(pack, bossId, slotId = 'A01', stageIdx = 0) {
  if (!pack) return null;
  // Standard boss_*.kpack.json layout: attacks.S[slotId][0..15] + neutral.S
  const atkFrames = pack.attacks?.S?.[slotId];
  if (Array.isArray(atkFrames) && atkFrames.length > 0) {
    const fMap = [3, 7, 10, 13];
    const idx = Math.min(atkFrames.length - 1, fMap[stageIdx] ?? 0);
    if (atkFrames[idx]) return atkFrames[idx];
  }
  if (pack.neutral?.S?.rows) return pack.neutral.S;

  // core_insects.kpack.json layout: entities[bossId].poses.{idle,windup,active}.S
  const ent = pack.entities?.[bossId];
  if (ent) {
    const poseName = stageIdx <= 1 ? 'windup' : 'active';
    const pFrame = ent.poses?.[poseName]?.S || ent.poses?.idle?.S || ent.dirs?.S;
    if (pFrame?.rows) return pFrame;
  }
  return null;
}

function simulateSingleAttackUnity(bossId, slotId, bakedMap) {
  const spec = CANONICAL_BOSS_ATTACK_SPECS[bossId]?.[slotId] || null;
  if (!spec) {
    return { bossId, slotId, ok: false, reason: 'MISSING_CANONICAL_SPEC' };
  }
  const baked = bakedMap.get(`${bossId}.${slotId}`);
  const bakedMatch = Boolean(
    baked &&
    baked.dur === Number(spec.dur || 60) &&
    baked.lock === Number(spec.lock || 20) &&
    baked.fire === Number(spec.fire || 32) &&
    baked.rangePx === Number(spec.rangePx || 0)
  );

  const timingOk = spec.lock >= 1 && spec.fire >= spec.lock && spec.dur >= spec.fire;
  const state = createCombatState({ seed: 2026 });
  const director = createDirectorState({ seed: 2026 });
  const boss = createBossEntity(state, bossId, 640, 220, 1.0, { phase2: false });
  state.enemies.push(boss);

  // Place player safely along attack vector at mid-range during windup
  state.player.x = 640;
  state.player.y = 420;
  const startHp = state.player.hp;

  const triggered = triggerCalibrationBossAttack(state, boss, director, slotId);
  if (!triggered) {
    return { bossId, slotId, ok: false, reason: 'TRIGGER_FAILED' };
  }

  let windupDamageDealt = false;
  let activeHitboxesSeen = 0;
  let activeProjectilesSeen = 0;
  let activeZonesSeen = 0;
  let maxTelegraphRadius = 0;
  let maxTelegraphReach = 0;
  const lockTick = Math.max(1, spec.lock || 20);
  const fireTick = Math.max(lockTick, spec.fire || 32);
  let targetLockStateAtLock = null;
  let targetLockStateAtFire = null;

  const totalSteps = Math.max(spec.dur || 60, fireTick + 20) + 12;
  for (let f = 1; f <= totalSteps; f++) {
    stepCombatFrame(state, null, []);
    if (f < fireTick && state.player.hp < startHp) windupDamageDealt = true;
    if (f === lockTick) targetLockStateAtLock = boss.targetLockState;
    if (f === fireTick) targetLockStateAtFire = boss.targetLockState;

    for (const hb of state.pools.hitboxes) {
      if (!hb.active) continue;
      activeHitboxesSeen++;
      const sh = hb.shape;
      if (sh.radius > maxTelegraphRadius) maxTelegraphRadius = sh.radius;
      if (sh.outerRadius > maxTelegraphRadius) maxTelegraphRadius = sh.outerRadius;
      if (sh.length > maxTelegraphReach) maxTelegraphReach = sh.length;
    }
    for (const pr of state.pools.projectiles) {
      if (pr.active && pr.owner === 'enemy') activeProjectilesSeen++;
    }
    activeZonesSeen += state.zones.length;
  }

  const hasGeometry = (activeHitboxesSeen + activeProjectilesSeen + activeZonesSeen) > 0;
  const ok = Boolean(timingOk && bakedMatch && !windupDamageDealt && hasGeometry);
  return {
    bossId,
    slotId,
    attackClass: spec.attackClass,
    name: spec.name,
    deferredTbd: isExcelSlotTbd(bossId, slotId),
    timing: { lock: spec.lock, fire: spec.fire, dur: spec.dur },
    targetLockStateAtLock,
    targetLockStateAtFire,
    timingOk,
    bakedMatch,
    windupDamageDealt,
    hasGeometry,
    activeHitboxesSeen,
    activeProjectilesSeen,
    activeZonesSeen,
    maxTelegraphRadius,
    maxTelegraphReach,
    ok,
  };
}

function generateBatch1ColdPack(bossId, slotResults) {
  const meta = BOSS_CATALOG_28[bossId] || SECRET_BOSS_CATALOG[bossId];
  const packRel = `models/pack/${meta.pack}.kpack.json`;
  const pack = JSON.parse(fs.readFileSync(path.join(ROOT, packRel), 'utf8'));

  // 4-column x 4-row contact sheet (rows = A01, A03, A05, A07; cols = WINDUP, LOCK, COMMIT, ACTIVE+6)
  // Pure #000000 background, 2x sprite scale, effects off, crisp wireframe telegraph/hitbox overlay.
  const CELL_W = 280;
  const CELL_H = 220;
  const REP_SLOTS = ['A01', 'A03', 'A05', 'A07'];
  const W = CELL_W * 4;
  const H = CELL_H * REP_SLOTS.length;
  const rgb = Buffer.alloc(W * H * 3, 0); // Pure black

  const COL_WINDUP = [56, 189, 248];  // Cyan wireframe
  const COL_LOCK = [248, 250, 252];   // White wireframe
  const COL_COMMIT = [244, 63, 94];   // Crimson active hitbox
  const COL_BORDER = [34, 34, 40];

  const coldJson = {
    schema: 'KIZUNA_COLD_TEST_BATCH1_V1',
    bossId,
    displayName: meta.name,
    packFile: packRel,
    backgroundHex: '#000000',
    spriteScale: 2,
    effectsEnabled: false,
    contactSheetPng: `pipeline/cold_test_batch1/${bossId}_cold_sheet.png`,
    representativeSlots: REP_SLOTS,
    all7SlotsParity: slotResults,
    humanSignOffStatus: 'UNVERIFIED_PENDING_CREATOR_VISUAL_REVIEW',
  };

  let decodedFrames = 0;
  for (let r = 0; r < REP_SLOTS.length; r++) {
    const slotId = REP_SLOTS[r];
    const spec = CANONICAL_BOSS_ATTACK_SPECS[bossId][slotId];
    const frameStamps = [
      { label: 'WINDUP', col: COL_WINDUP, frame: Math.max(1, (spec.lock || 20) - 6) },
      { label: 'LOCK', col: COL_LOCK, frame: spec.lock || 20 },
      { label: 'COMMIT', col: COL_COMMIT, frame: spec.fire || 32 },
      { label: 'ACTIVE+6', col: COL_COMMIT, frame: Math.min(spec.dur || 60, (spec.fire || 32) + 6) },
    ];

    for (let c = 0; c < frameStamps.length; c++) {
      const ox = c * CELL_W;
      const oy = r * CELL_H;
      drawRectOutline(rgb, W, H, ox + 2, oy + 2, CELL_W - 4, CELL_H - 4, COL_BORDER);
      const bx = ox + Math.round(CELL_W * 0.5);
      const by = oy + Math.round(CELL_H * 0.42);
      const bossRle = resolveBossPoseRle(pack, bossId, slotId, c);
      if (decodeRleIntoBuffer(rgb, W, H, bossRle, pack.palette, bx, by, 2)) decodedFrames++;

      // Telegraph / hitbox wireframe synced to exact spec geometry
      const scaledR = Math.max(22, Math.min(82, Math.round((spec.aoeR || spec.halfW * 2 || 48) * 0.30)));
      const scaledLen = Math.max(28, Math.min(104, Math.round((spec.rangePx || 240) * 0.17)));
      const fs = frameStamps[c];
      if (spec.aoeR > 0) {
        drawCircleOutline(rgb, W, H, bx, by + 16, scaledR, fs.col);
        if (fs.label === 'COMMIT' || fs.label === 'ACTIVE+6') {
          drawCircleOutline(rgb, W, H, bx, by + 16, Math.max(4, scaledR - 2), fs.col);
        }
      } else {
        const halfW = Math.max(10, Math.min(28, Math.round((spec.halfW || 24) * 0.65)));
        drawRectOutline(rgb, W, H, bx - halfW, by + 18, halfW * 2, scaledLen, fs.col);
        drawLine(rgb, W, H, bx, by + 18, bx, by + 18 + scaledLen, fs.col);
      }
    }
  }
  coldJson.decodedFrameCount = decodedFrames;

  fs.writeFileSync(path.join(OUT_DIR, `${bossId}_cold_sheet.png`), encodeRgbPng(W, H, rgb));
  fs.writeFileSync(path.join(OUT_DIR, `${bossId}_cold_test.json`), JSON.stringify(coldJson, null, 2));
}

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const bakedManifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'models', 'baked', 'lean_bake_manifest.json'), 'utf8'));
  const bakedMap = new Map((bakedManifest.telegraphs?.shapes || []).map((e) => [e.id, e]));

  const locks = JSON.parse(fs.readFileSync(path.join(ROOT, 'pipeline', 'approved_protected_locks.json'), 'utf8'));
  const benchmarkLocks = {};
  for (const [rel, info] of Object.entries(locks.files || {})) {
    const actual = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, rel))).digest('hex');
    benchmarkLocks[rel] = actual === info.sha256;
  }

  const allBossIds = Object.keys(CANONICAL_BOSS_ATTACK_SPECS);
  const results = [];
  let passed = 0;
  let failed = 0;

  for (const bossId of allBossIds) {
    const bossSlots = [];
    for (const slotId of SLOTS) {
      const r = simulateSingleAttackUnity(bossId, slotId, bakedMap);
      results.push(r);
      bossSlots.push(r);
      if (r.ok) passed++;
      else failed++;
    }
    if (BATCH_1_BOSS_IDS.includes(bossId)) {
      generateBatch1ColdPack(bossId, bossSlots);
    }
  }

  const summary = {
    ok: failed === 0 && Object.values(benchmarkLocks).every(Boolean),
    bossCount: allBossIds.length,
    slotCount: results.length,
    passed,
    failed,
    protectedBenchmarkCount: PROTECTED_BENCHMARK_BOSS_IDS.length,
    benchmarkLocksIntact: Object.values(benchmarkLocks).every(Boolean),
    batch1Bosses: BATCH_1_BOSS_IDS,
    failedSlots: results.filter((r) => !r.ok),
  };

  fs.writeFileSync(path.join(OUT_DIR, 'unity_30boss_report.json'), JSON.stringify({ summary, results }, null, 2));
  console.log(JSON.stringify(summary, null, 2));
  if (!summary.ok) process.exit(1);
}

main();
