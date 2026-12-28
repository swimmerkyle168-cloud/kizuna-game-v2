#!/usr/bin/env node
/**
 * KIZUNA / Anvil2D — Automated Boss .kpack.json Orientation & Pose Coverage Audit
 *
 * Read-only audit of all boss_*.kpack.json packs in models/pack/ (NEVER mutates SHA-256 packs).
 * Checks:
 *  1. Available neutral/dirs keys (S, SE, E, NE, N, NW, W, SW)
 *  2. Available attacks/poses direction keys & frame counts (flags < 8 dirs)
 *  3. Duplicate-across-directions detection (flags hardcoded single-direction E/S frames)
 *  4. Socket forward-vector sign verification across S/E/N/W (proves baked yaw mathematically!)
 *  5. Effective BOSS_PACK_FACING_DIR_OFFSET[bossId]
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DIR8_ORDER, BOSS_PACK_FACING_DIR_OFFSET, resolveBossPackFacingDir } from '../src/game/contracts.mjs';

const PACK_DIR = path.join(process.cwd(), 'models', 'pack');
const SKIP_FILES = new Set([
  'boss_30_neutrals.kpack.json',
  'boss_projectiles_hd_ascii.kpack.json',
]);

function orderedDirs(obj) {
  if (!obj || typeof obj !== 'object') return [];
  const keys = Object.keys(obj);
  return DIR8_ORDER.filter((d) => keys.includes(d));
}

function frameHash(frame) {
  if (!frame) return '';
  return crypto.createHash('sha1').update(JSON.stringify(frame)).digest('hex').slice(0, 10);
}

function extractSocketVec(sockObj) {
  if (!sockObj || typeof sockObj !== 'object') return null;
  // Prefer floorOffset / muzzleOffset / worldPos
  const primary = sockObj.muzzle || sockObj.weaponTip || sockObj.tip || sockObj.rightHand || sockObj.handR || sockObj[Object.keys(sockObj)[0]];
  if (!primary) return null;
  if (primary.floorOffset && Number.isFinite(primary.floorOffset.dx ?? primary.floorOffset.x)) {
    return { x: Number(primary.floorOffset.dx ?? primary.floorOffset.x), y: Number(primary.floorOffset.dy ?? primary.floorOffset.y) };
  }
  if (primary.muzzleOffset && Number.isFinite(primary.muzzleOffset.dx ?? primary.muzzleOffset.x)) {
    return { x: Number(primary.muzzleOffset.dx ?? primary.muzzleOffset.x), y: Number(primary.muzzleOffset.dy ?? primary.muzzleOffset.y) };
  }
  if (primary.worldPos && Number.isFinite(primary.worldPos.x)) {
    return { x: Number(primary.worldPos.x), y: Number(primary.worldPos.z ?? primary.worldPos.y) };
  }
  return null;
}

function measurePackForwardOffset(pack) {
  const ns = pack.neutralSockets;
  if (!ns || typeof ns !== 'object') return null;
  const sObj = ns.S || ns[Object.keys(ns)[0]];
  if (!sObj || typeof sObj !== 'object') return null;
  const lowerMap = Object.fromEntries(Object.keys(sObj).map((k) => [k.toLowerCase(), k]));
  const preferred = ['maw_mouth', 'snout', 'muzzle', 'eyes_brow', 'eyes_center', 'eyes', 'head', 'chest_core'];
  const chosenKey = preferred.map((k) => lowerMap[k]).find(Boolean);
  if (!chosenKey) return null;

  const expected = {
    S: { x: 0, y: 1 },
    SE: { x: Math.SQRT1_2, y: Math.SQRT1_2 },
    E: { x: 1, y: 0 },
    NE: { x: Math.SQRT1_2, y: -Math.SQRT1_2 },
    N: { x: 0, y: -1 },
    NW: { x: -Math.SQRT1_2, y: -Math.SQRT1_2 },
    W: { x: -1, y: 0 },
    SW: { x: -Math.SQRT1_2, y: Math.SQRT1_2 },
  };
  const samples = [];
  let sinSum = 0;
  let cosSum = 0;
  let count = 0;

  for (const d of DIR8_ORDER) {
    const wp = ns[d]?.[chosenKey]?.worldPos;
    if (!Array.isArray(wp) || wp.length < 3) continue;
    const vx = Number(wp[0]) || 0;
    const vz = Number(wp[2]) || 0;
    if (Math.hypot(vx, vz) < 0.02) continue;
    const exp = expected[d];
    const diffRad = Math.atan2(vz, vx) - Math.atan2(exp.y, exp.x);
    sinSum += Math.sin(diffRad);
    cosSum += Math.cos(diffRad);
    count++;
    samples.push({ d, vx: Number(vx.toFixed(2)), vy: Number(vz.toFixed(2)) });
  }
  if (count < 4) return null;
  const meanDeg = Math.round((Math.atan2(sinSum, cosSum) * 180) / Math.PI);
  return {
    chosenKey,
    meanDeg,
    eVec: samples.find((s) => s.d === 'E'),
    wVec: samples.find((s) => s.d === 'W'),
    sVec: samples.find((s) => s.d === 'S'),
  };
}

function getBossAttackCoverage(pack) {
  const flagged = [];
  let totalPoses = 0;

  // Schema 1: pack.attacks[dir][attackId] = [frame0, frame1, ...]
  if (pack.attacks && typeof pack.attacks === 'object') {
    const attackIds = new Set();
    for (const d of orderedDirs(pack.attacks)) {
      const dirMap = pack.attacks[d];
      if (dirMap && typeof dirMap === 'object') {
        for (const aId of Object.keys(dirMap)) attackIds.add(aId);
      }
    }
    for (const aId of [...attackIds].sort()) {
      totalPoses++;
      const presentDirs = [];
      const frameHashes = new Map();
      let minFrames = Infinity;
      let maxFrames = 0;
      for (const d of DIR8_ORDER) {
        const frames = pack.attacks[d]?.[aId];
        if (Array.isArray(frames) && frames.length > 0) {
          presentDirs.push(d);
          minFrames = Math.min(minFrames, frames.length);
          maxFrames = Math.max(maxFrames, frames.length);
          frameHashes.set(d, frameHash(frames[Math.min(1, frames.length - 1)]));
        }
      }
      const uniqueHashes = new Set(frameHashes.values()).size;
      if (presentDirs.length < 8 || uniqueHashes <= 2) {
        flagged.push({
          poseName: aId,
          dirs: presentDirs,
          count: presentDirs.length,
          uniqueHashes,
          minFrames: minFrames === Infinity ? 0 : minFrames,
          maxFrames,
        });
      }
    }
  }

  // Schema 2: pack.poses[poseName][dir]
  if (pack.poses && typeof pack.poses === 'object') {
    for (const [poseName, val] of Object.entries(pack.poses)) {
      if (!val || typeof val !== 'object') continue;
      totalPoses++;
      const presentDirs = orderedDirs(val);
      const hashes = new Set(presentDirs.map((d) => frameHash(val[d])));
      if (presentDirs.length < 8 || hashes.size <= 2) {
        flagged.push({ poseName: `pose:${poseName}`, dirs: presentDirs, count: presentDirs.length, uniqueHashes: hashes.size });
      }
    }
  }
  return { totalPoses, flagged };
}

function main() {
  const files = fs.readdirSync(PACK_DIR)
    .filter((f) => f.startsWith('boss_') && f.endsWith('.kpack.json') && !SKIP_FILES.has(f))
    .sort();

  console.log(`=== KIZUNA / ANVIL2D BOSS ORIENTATION & POSE COVERAGE AUDIT (${files.length} packs) ===`);
  console.log('STATUS | BOSS           | OFFSET | E->   W->   | NEUT  | ATKS | FLAGGED | SOCKET_FWD_MEAN_DEG (E / W / S)');
  console.log('-------+----------------+--------+-------------+-------+------+---------+---------------------------------');

  const rows = [];
  for (const file of files) {
    const pack = JSON.parse(fs.readFileSync(path.join(PACK_DIR, file), 'utf8'));
    const bossId = pack.bossId || file.replace(/^boss_/, '').replace(/\.kpack\.json$/, '');
    const neutralObj = pack.neutral || pack.dirs || {};
    const neutralDirs = orderedDirs(neutralObj);
    const neutralHashes = new Set(neutralDirs.map((d) => frameHash(neutralObj[d]))).size;
    const offset = BOSS_PACK_FACING_DIR_OFFSET[bossId] || 0;
    const eMapsTo = resolveBossPackFacingDir(bossId, 'E');
    const wMapsTo = resolveBossPackFacingDir(bossId, 'W');
    const { totalPoses, flagged } = getBossAttackCoverage(pack);
    const sockInfo = measurePackForwardOffset(pack);

    const status = (neutralDirs.length === 8 && neutralHashes > 2 && flagged.length === 0 && offset === 0) ? 'OK    ' : 'ATTN  ';
    const sockStr = sockInfo
      ? `${sockInfo.chosenKey}:${sockInfo.meanDeg >= 0 ? '+' : ''}${sockInfo.meanDeg}° (E=${sockInfo.eVec ? `${sockInfo.eVec.vx},${sockInfo.eVec.vy}` : '-'} W=${sockInfo.wVec ? `${sockInfo.wVec.vx},${sockInfo.wVec.vy}` : '-'} S=${sockInfo.sVec ? `${sockInfo.sVec.vx},${sockInfo.sVec.vy}` : '-'})`
      : 'n/a';

    console.log(
      `${status} | ${bossId.padEnd(14)} | ${String(offset >= 0 ? `+${offset}` : offset).padStart(6)} | E->${eMapsTo.padEnd(2)} W->${wMapsTo.padEnd(2)} | ${neutralDirs.length}/8(${neutralHashes}) | ${String(totalPoses).padStart(4)} | ${String(flagged.length).padStart(7)} | ${sockStr}`
    );
    if (flagged.length > 0) {
      for (const fp of flagged) {
        console.log(`       ! ${fp.poseName}: ${fp.count}/8 dirs, ${fp.uniqueHashes} unique frames [${fp.dirs.join(',')}]`);
      }
    }
    rows.push({ bossId, offset, neutralDirs: neutralDirs.length, neutralHashes, totalPoses, flaggedCount: flagged.length, sockInfo, neutralCam: pack.neutralCam, attackCam: pack.attackCam });
  }

  console.log('\n=== SUMMARY ===');
  console.log(`Total boss packs: ${rows.length}`);
  console.log(`Non-zero offsets: ${rows.filter((r) => r.offset !== 0).map((r) => `${r.bossId}(${r.offset >= 0 ? `+${r.offset}` : r.offset})`).join(', ') || 'none'}`);
  console.log(`Neutral < 8 dirs: ${rows.filter((r) => r.neutralDirs < 8).map((r) => r.bossId).join(', ') || 'none'}`);
  console.log(`Neutral duplicated (<=2 unique): ${rows.filter((r) => r.neutralHashes <= 2).map((r) => r.bossId).join(', ') || 'none'}`);
  console.log(`Flagged attack poses (<8 dirs or <=2 unique frames): ${rows.reduce((a, r) => a + r.flaggedCount, 0)} across ${rows.filter((r) => r.flaggedCount > 0).length} bosses`);
  console.log(`Unusual socket meanDeg (|mean| > 60°): ${rows.filter((r) => r.sockInfo && Math.abs(r.sockInfo.meanDeg) > 60).map((r) => `${r.bossId}(${r.sockInfo.meanDeg}°)`).join(', ') || 'none'}`);
}

main();
