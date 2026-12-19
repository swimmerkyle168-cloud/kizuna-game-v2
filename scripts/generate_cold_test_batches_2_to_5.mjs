#!/usr/bin/env node
/**
 * KIZUNA Boss Cold-Test Batches 2 to 5 Evidence Pack Generator
 *
 * Generates 2x-on-pure-black (#000000), effects-off 4x4 PNG contact sheets + JSON parity packs
 * for all 24 remaining bosses not in Batch 1 (pip, pop, starweaver, timeoracle, conductor, forge_broodmother_widow).
 *
 * Standing Constraints:
 * - Protected 6 benchmark packs (frost, ronin, moonhowl, lina_reverse, vespa, brinebeard) are READ-ONLY.
 * - EXCEL_SLOT_TBD slots (storm, porkking, hollowwarden, indie.A06) are explicitly flagged in JSON and never invented.
 * - Every batch summary marks humanSignOffStatus: 'UNVERIFIED_PENDING_CREATOR_VISUAL_REVIEW'.
 */

import fs from 'node:fs';
import path from 'node:path';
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
const SLOTS = ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07'];

export const BOSS_COLD_TEST_BATCHES = Object.freeze({
  cold_test_batch2: ['frost', 'ronin', 'isoka', 'moonhowl', 'lina_reverse', 'wobble'],
  cold_test_batch3: ['forge_crimson_hornet', 'forge_scarab_juggernaut', 'honeybear', 'vespa', 'gargantua', 'dreadnot'],
  cold_test_batch4: ['indie', 'librarian', 'brinebeard', 'leviathan', 'thorndjinn', 'bananqueen'],
  cold_test_batch5: ['sugarplum', 'sora', 'porkking', 'hollowwarden', 'gatekeeper', 'storm'],
});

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
    raw[rowOff] = 0;
    rgb.copy(raw, rowOff + 1, y * width * 3, (y + 1) * width * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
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
  const atkFrames = pack.attacks?.S?.[slotId];
  if (Array.isArray(atkFrames) && atkFrames.length > 0) {
    const fMap = [3, 7, 10, 13];
    const idx = Math.min(atkFrames.length - 1, fMap[stageIdx] ?? 0);
    if (atkFrames[idx]) return atkFrames[idx];
  }
  if (pack.neutral?.S?.rows) return pack.neutral.S;

  const ent = pack.entities?.[bossId];
  if (ent) {
    const poseName = stageIdx <= 1 ? 'windup' : 'active';
    const pFrame = ent.poses?.[poseName]?.S || ent.poses?.idle?.S || ent.dirs?.S;
    if (pFrame?.rows) return pFrame;
  }
  // Secret boss pack fallback if keyed by pack id
  const firstEntKey = pack.entities ? Object.keys(pack.entities)[0] : null;
  if (firstEntKey) {
    const fe = pack.entities[firstEntKey];
    const pFrame = fe?.poses?.active?.S || fe?.poses?.idle?.S || fe?.dirs?.S;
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
  const fireTick = Math.max(Math.max(1, spec.lock || 20), spec.fire || 32);

  const totalSteps = Math.max(spec.dur || 60, fireTick + 20) + 12;
  for (let f = 1; f <= totalSteps; f++) {
    stepCombatFrame(state, null, []);
    if (f < fireTick && state.player.hp < startHp) windupDamageDealt = true;
    for (const hb of state.pools.hitboxes) {
      if (hb.active) activeHitboxesSeen++;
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
    excelSlotTbd: isExcelSlotTbd(bossId, slotId),
    timing: { lock: spec.lock, fire: spec.fire, dur: spec.dur },
    timingOk,
    bakedMatch,
    windupDamageDealt,
    hasGeometry,
    activeHitboxesSeen,
    activeProjectilesSeen,
    activeZonesSeen,
    ok,
  };
}

function generateBossColdSheet(outDir, batchName, bossId, slotResults) {
  const meta = BOSS_CATALOG_28[bossId] || SECRET_BOSS_CATALOG[bossId];
  const packRel = `models/pack/${meta.pack}.kpack.json`;
  const packAbs = path.join(ROOT, packRel);
  const pack = fs.existsSync(packAbs) ? JSON.parse(fs.readFileSync(packAbs, 'utf8')) : null;

  const CELL_W = 280;
  const CELL_H = 220;
  const REP_SLOTS = ['A01', 'A03', 'A05', 'A07'];
  const W = CELL_W * 4;
  const H = CELL_H * REP_SLOTS.length;
  const rgb = Buffer.alloc(W * H * 3, 0);

  const COL_WINDUP = [56, 189, 248];
  const COL_LOCK = [248, 250, 252];
  const COL_COMMIT = [244, 63, 94];
  const COL_BORDER = [34, 34, 40];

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
      if (decodeRleIntoBuffer(rgb, W, H, bossRle, pack?.palette, bx, by, 2)) decodedFrames++;

      const scaledR = Math.max(22, Math.min(82, Math.round((spec.aoeR || spec.halfW * 2 || 48) * 0.30)));
      const scaledLen = Math.max(28, Math.min(104, Math.round((spec.rangePx || 240) * 0.17)));
      const fSt = frameStamps[c];
      if (spec.aoeR > 0) {
        drawCircleOutline(rgb, W, H, bx, by + 16, scaledR, fSt.col);
        if (fSt.label === 'COMMIT' || fSt.label === 'ACTIVE+6') {
          drawCircleOutline(rgb, W, H, bx, by + 16, Math.max(4, scaledR - 2), fSt.col);
        }
      } else {
        const halfW = Math.max(10, Math.min(28, Math.round((spec.halfW || 24) * 0.65)));
        drawRectOutline(rgb, W, H, bx - halfW, by + 18, halfW * 2, scaledLen, fSt.col);
        drawLine(rgb, W, H, bx, by + 18, bx, by + 18 + scaledLen, fSt.col);
      }
    }
  }

  const tbdSlots = slotResults.filter((s) => s.excelSlotTbd).map((s) => `${bossId}.${s.slotId}`);
  const coldJson = {
    schema: 'KIZUNA_COLD_TEST_BATCH_V1',
    batch: batchName,
    bossId,
    displayName: meta.name,
    protectedBenchmark: PROTECTED_BENCHMARK_BOSS_IDS.includes(bossId),
    packFile: packRel,
    backgroundHex: '#000000',
    spriteScale: 2,
    effectsEnabled: false,
    contactSheetPng: `pipeline/${batchName}/${bossId}_cold_sheet.png`,
    representativeSlots: REP_SLOTS,
    decodedFrameCount: decodedFrames,
    excelSlotTbdFlags: tbdSlots,
    all7SlotsParity: slotResults,
    humanSignOffStatus: 'UNVERIFIED_PENDING_CREATOR_VISUAL_REVIEW',
  };

  fs.writeFileSync(path.join(outDir, `${bossId}_cold_sheet.png`), encodeRgbPng(W, H, rgb));
  fs.writeFileSync(path.join(outDir, `${bossId}_cold_test.json`), JSON.stringify(coldJson, null, 2));
  return coldJson;
}

function main() {
  const bakedManifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'models', 'baked', 'lean_bake_manifest.json'), 'utf8'));
  const bakedMap = new Map((bakedManifest.telegraphs?.shapes || []).map((e) => [e.id, e]));

  const overall = {
    ok: true,
    generatedBatches: {},
    totalBossesPackaged: 0,
    totalSlotsPassed: 0,
    totalSlotsFailed: 0,
    excelSlotTbdDetected: [],
    humanSignOffStatus: 'UNVERIFIED_PENDING_CREATOR_VISUAL_REVIEW',
  };

  for (const [batchName, bossIds] of Object.entries(BOSS_COLD_TEST_BATCHES)) {
    const outDir = path.join(ROOT, 'pipeline', batchName);
    fs.mkdirSync(outDir, { recursive: true });

    const bossReports = [];
    let batchPassed = 0;
    let batchFailed = 0;
    const batchTbd = [];

    for (const bossId of bossIds) {
      const slotResults = SLOTS.map((slotId) => simulateSingleAttackUnity(bossId, slotId, bakedMap));
      for (const r of slotResults) {
        if (r.ok) batchPassed++;
        else batchFailed++;
        if (r.excelSlotTbd) batchTbd.push(`${bossId}.${r.slotId}`);
      }
      const rep = generateBossColdSheet(outDir, batchName, bossId, slotResults);
      bossReports.push({
        bossId,
        displayName: rep.displayName,
        protectedBenchmark: rep.protectedBenchmark,
        decodedFrameCount: rep.decodedFrameCount,
        slotsPassed: slotResults.filter((s) => s.ok).length,
        slotsTotal: slotResults.length,
        excelSlotTbdFlags: rep.excelSlotTbdFlags,
        contactSheetPng: rep.contactSheetPng,
      });
    }

    const batchSummary = {
      schema: 'KIZUNA_COLD_TEST_BATCH_SUMMARY_V1',
      batch: batchName,
      ok: batchFailed === 0,
      bossCount: bossIds.length,
      slotsPassed: batchPassed,
      slotsFailed: batchFailed,
      excelSlotTbdFlags: batchTbd,
      humanSignOffStatus: 'UNVERIFIED_PENDING_CREATOR_VISUAL_REVIEW',
      bosses: bossReports,
    };

    fs.writeFileSync(path.join(outDir, 'batch_summary.json'), JSON.stringify(batchSummary, null, 2));
    overall.generatedBatches[batchName] = batchSummary;
    overall.totalBossesPackaged += bossIds.length;
    overall.totalSlotsPassed += batchPassed;
    overall.totalSlotsFailed += batchFailed;
    overall.excelSlotTbdDetected.push(...batchTbd);
    if (batchFailed > 0) overall.ok = false;
  }

  console.log(JSON.stringify({
    ok: overall.ok,
    totalBossesPackaged: overall.totalBossesPackaged,
    totalSlotsPassed: overall.totalSlotsPassed,
    totalSlotsFailed: overall.totalSlotsFailed,
    excelSlotTbdCount: overall.excelSlotTbdDetected.length,
    humanSignOffStatus: overall.humanSignOffStatus,
    batches: Object.fromEntries(
      Object.entries(overall.generatedBatches).map(([k, v]) => [k, { bosses: v.bossCount, passed: v.slotsPassed, failed: v.slotsFailed, tbd: v.excelSlotTbdFlags.length }])
    ),
  }, null, 2));

  if (!overall.ok) process.exit(1);
}

main();
