#!/usr/bin/env node
/**
 * KIZUNA CLI Tool: Batch .kpack.json Socket Completeness & Alias Validator
 * Streams each .kpack.json individually so memory stays bounded.
 *
 * Usage:
 *   node scripts/tools/validate_pack_sockets.mjs [--json] [--strict]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const PACK_DIR = path.join(ROOT, 'models', 'pack');

function printHelp() {
  console.log(`Usage: node scripts/tools/validate_pack_sockets.mjs [options]
  --json     Output JSON audit report
  --strict   Exit with code 1 if any pack lacks expected sockets
  --help     Show this help message`);
}

function collectFrameSockets(frame, outCounts, fallbackSockets = null) {
  const s = frame?.s || frame?.sockets || frame?.sk || fallbackSockets;
  if (!s || typeof s !== 'object') return false;
  let foundAny = false;
  for (const key of Object.keys(s)) {
    foundAny = true;
    outCounts[key] = (outCounts[key] || 0) + 1;
  }
  return foundAny;
}

const WEAPON_GRIP_ALIASES = ['WEAPON_GRIP_R', 'WEAPON_SOCKET_R', 'KATANA_HILT', 'RIGHT_HAND', 'BOW_GRIP', 'THROW_HAND', 'HAND_R'];
const WEAPON_TIP_ALIASES = ['WEAPON_TIP_R', 'KATANA_TIP', 'HAMMER_HEAD', 'HAND_CAST_L'];

export function validateAllPackSockets() {
  const files = fs.existsSync(PACK_DIR)
    ? fs.readdirSync(PACK_DIR).filter((f) => f.endsWith('.kpack.json')).sort()
    : [];

  const reports = [];
  for (const file of files) {
    const abs = path.join(PACK_DIR, file);
    const data = JSON.parse(fs.readFileSync(abs, 'utf8'));
    const socketCounts = {};
    let totalFrames = 0;
    let framesWithSockets = 0;

    const inspectContainer = (container) => {
      if (container.neutral && typeof container.neutral === 'object') {
        for (const [dir, frame] of Object.entries(container.neutral)) {
          if (frame && typeof frame === 'object') {
            totalFrames++;
            const fallback = container.neutralSockets?.[dir] || null;
            if (collectFrameSockets(frame, socketCounts, fallback)) framesWithSockets++;
          }
        }
      }
      if (container.attacks && typeof container.attacks === 'object') {
        for (const dirMap of Object.values(container.attacks)) {
          if (!dirMap || typeof dirMap !== 'object') continue;
          for (const atkFrames of Object.values(dirMap)) {
            if (!Array.isArray(atkFrames)) continue;
            for (const f of atkFrames) {
              totalFrames++;
              if (collectFrameSockets(f, socketCounts)) framesWithSockets++;
            }
          }
        }
      }
    };

    if (data.entities && typeof data.entities === 'object') {
      for (const ent of Object.values(data.entities)) {
        if (ent?.dirs) {
          for (const [dir, frame] of Object.entries(ent.dirs)) {
            if (frame && typeof frame === 'object') {
              totalFrames++;
              const fallback = ent.neutralSockets?.[dir] || null;
              if (collectFrameSockets(frame, socketCounts, fallback)) framesWithSockets++;
            }
          }
        }
        if (ent?.poses && typeof ent.poses === 'object') {
          for (const poseObj of Object.values(ent.poses)) {
            const pDirs = poseObj?.dirs || poseObj;
            if (pDirs && typeof pDirs === 'object') {
              for (const [dir, frame] of Object.entries(pDirs)) {
                if (frame && typeof frame === 'object' && ('rows' in frame || 's' in frame)) {
                  totalFrames++;
                  const fallback = ent.neutralSockets?.[dir] || null;
                  if (collectFrameSockets(frame, socketCounts, fallback)) framesWithSockets++;
                }
              }
            }
          }
        }
        if (ent?.neutral || ent?.attacks) {
          inspectContainer(ent);
        }
      }
    } else {
      inspectContainer(data);
    }

    const keys = Object.keys(socketCounts).sort();
    const hasGroundAnchor = Boolean(socketCounts.GROUND_ANCHOR);
    const hasWeaponGrip = WEAPON_GRIP_ALIASES.some((k) => socketCounts[k] > 0);
    const hasWeaponTip = WEAPON_TIP_ALIASES.some((k) => socketCounts[k] > 0);
    const missingRequired = hasGroundAnchor ? [] : ['GROUND_ANCHOR'];
    const missingRecommended = [];
    if (!hasWeaponGrip) missingRecommended.push('WEAPON_GRIP_R');
    if (!hasWeaponTip) missingRecommended.push('WEAPON_TIP_R');

    reports.push({
      file,
      id: data.bossId || data.packId || file.replace('.kpack.json', ''),
      totalFrames,
      framesWithSockets,
      socketKeys: keys,
      socketCounts,
      hasCanonicalWeaponGrip: Boolean(socketCounts.WEAPON_GRIP_R),
      hasCanonicalWeaponTip: Boolean(socketCounts.WEAPON_TIP_R),
      missingRequired,
      missingRecommended,
      complete: totalFrames > 0 && framesWithSockets > 0 && missingRequired.length === 0,
    });
  }

  return {
    scannedPacks: reports.length,
    completePacks: reports.filter((r) => r.complete).length,
    incompletePacks: reports.filter((r) => !r.complete).map((r) => r.file),
    reports,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    printHelp();
    process.exit(0);
  }
  const summary = validateAllPackSockets();
  if (args.includes('--json')) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    console.log(`Scanned ${summary.scannedPacks} .kpack.json packs (${summary.completePacks} fully socketed):`);
    for (const r of summary.reports) {
      console.log(`  ${r.file.padEnd(28)} frames=${String(r.framesWithSockets).padStart(3)}/${String(r.totalFrames).padStart(3)} keys=[${r.socketKeys.join(', ')}]`);
    }
  }
  if (args.includes('--strict') && summary.incompletePacks.length > 0) {
    process.exit(1);
  }
}
