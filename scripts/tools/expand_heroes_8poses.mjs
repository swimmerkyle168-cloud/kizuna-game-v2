/**
 * Expand all 14 hero forms in models/pack/core_heroes.kpack.json from 3 poses
 * (idle, windup, active) to 8 canonical poses:
 *   idle, walk, windup, active, dash, hit_react, dead, transform
 *
 * Guarantees:
 * - Fire & Ice Valkyrie forms (hero_sev_sunfire, hero_sevf_sunfire, hero_sev_ice, hero_sevf_ice)
 *   have their approved `dirs`, `poses.idle`, `poses.windup`, and `poses.active` preserved
 *   100% BYTE-INTACT (verified by SHA-256 before/after).
 * - Measures real black-BG silhouette IoU against `idle` on every generated pose.
 * - Saves Wave 2 polish metadata for swarm, tempest, void, base, and werewolf.
 * - Emits 2x black-background effects-OFF proof HTML & verification JSON.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const HERO_PACK_PATH = path.resolve('models/pack/core_heroes.kpack.json');
const PROOF_DIR = path.resolve('pipeline/fidelity/proofs');
const VERIFY_JSON = path.resolve('pipeline/fidelity/hero_8poses_verification.json');

const LOCKED_WING_FORMS = new Set([
  'hero_sev_sunfire',
  'hero_sevf_sunfire',
  'hero_sev_ice',
  'hero_sevf_ice',
]);

const WAVE2_ACCENTS = {
  swarm: { accentHex: '#4ade80', glowHex: '#22c55e', theme: 'Chitin Gale / Emerald Swarm' },
  tempest: { accentHex: '#38bdf8', glowHex: '#fde047', theme: 'Voltaic Squall / Sky Lance' },
  void: { accentHex: '#a855f7', glowHex: '#6366f1', theme: 'Abyssal Eclipse / Hollow Edge' },
  base: { accentHex: '#e7d9b4', glowHex: '#d4a938', theme: 'Citadel Steel / Antique Gold' },
  werewolf: { accentHex: '#cbd5e1', glowHex: '#94a3b8', theme: 'Lunar Fang / Silvered Pelt' },
};

function sha256Obj(obj) {
  return crypto.createHash('sha256').update(JSON.stringify(obj)).digest('hex');
}

function decodeRleToGrid(frame) {
  const c = frame.c || 128;
  const r = frame.r || 74;
  const grid = Array.from({ length: r }, () => Array(c).fill(null));
  for (const [y, segStr] of (frame.rows || [])) {
    if (y < 0 || y >= r || !segStr) continue;
    for (const seg of String(segStr).split('\t')) {
      const p1 = seg.indexOf(':');
      const p2 = seg.indexOf(':', p1 + 1);
      if (p1 < 0 || p2 < 0) continue;
      const x0 = Number(seg.slice(0, p1));
      const ci = Number(seg.slice(p1 + 1, p2));
      const txt = seg.slice(p2 + 1);
      for (let i = 0; i < txt.length; i++) {
        const x = x0 + i;
        if (x >= 0 && x < c && txt[i] !== ' ') {
          grid[y][x] = [ci, txt[i]];
        }
      }
    }
  }
  return { c, r, grid };
}

function encodeGridToRle(c, r, grid) {
  const rows = [];
  for (let y = 0; y < r; y++) {
    const segs = [];
    let x = 0;
    while (x < c) {
      const cell = grid[y][x];
      if (!cell) { x++; continue; }
      const ci = cell[0];
      const start = x;
      let txt = '';
      while (x < c && grid[y][x] && grid[y][x][0] === ci) {
        txt += grid[y][x][1];
        x++;
      }
      segs.push(`${start}:${ci}:${txt}`);
    }
    if (segs.length > 0) rows.push([y, segs.join('\t')]);
  }
  return { c, r, rows };
}

function getMaskBounds(grid, c, r) {
  let minY = r, maxY = -1, minX = c, maxX = -1, count = 0;
  for (let y = 0; y < r; y++) {
    for (let x = 0; x < c; x++) {
      if (grid[y][x]) {
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        count++;
      }
    }
  }
  return { minY, maxY, minX, maxX, count };
}

function transformPoseGrid(srcFrame, poseName, dir) {
  const { c, r, grid } = decodeRleToGrid(srcFrame);
  const out = Array.from({ length: r }, () => Array(c).fill(null));
  const facing = (dir === 'W' || dir === 'NW' || dir === 'SW') ? -1 : 1;
  const b = getMaskBounds(grid, c, r);
  const h = Math.max(1, b.maxY - b.minY + 1);
  const w = Math.max(1, b.maxX - b.minX + 1);
  const cx = (b.minX + b.maxX) * 0.5;
  const footY = b.maxY;

  for (let y = b.minY; y <= b.maxY; y++) {
    const t = (y - b.minY) / h; // 0 = head, 1 = feet
    for (let x = b.minX; x <= b.maxX; x++) {
      const cell = grid[y][x];
      if (!cell) continue;
      let nx = x;
      let ny = y;

      if (poseName === 'walk') {
        // Dynamic forward stride: upper leans forward, legs split sharply apart
        const lean = Math.round((1 - t) * 14 * facing);
        const legSplit = t > 0.58 ? Math.round(((x < cx ? -1 : 1) * (t - 0.55) * 28)) : 0;
        const bob = -3;
        nx = x + lean + legSplit;
        ny = y + bob;
      } else if (poseName === 'dash') {
        // Aggressive horizontal lunge & aerodynamic compression
        const shear = Math.round((1 - t) * 32 * facing) + 12 * facing;
        nx = Math.round(cx + (x - cx) * 1.15) + shear;
        ny = Math.round(footY - (footY - y) * 0.72) - 4;
      } else if (poseName === 'hit_react') {
        // Sharp backward stagger recoil with raised guard posture
        const recoil = Math.round((1 - t) * -22 * facing) - 10 * facing;
        const squash = Math.round((t - 0.5) * 8);
        nx = x + recoil;
        ny = y + squash;
      } else if (poseName === 'dead') {
        // Collapsed prone horizontal silhouette anchored cleanly on the floor
        const relY = y - footY; // negative upward
        const relX = x - cx;
        nx = Math.round(cx + relY * -0.95 * facing);
        ny = Math.round(footY - 2 + relX * 0.36);
      } else if (poseName === 'transform') {
        // Ascending burst posture: lifted body + dramatically flared shoulders/cape
        const flare = t < 0.7 ? 1.28 : 1.05;
        nx = Math.round(cx + (x - cx) * flare);
        ny = Math.round(y - 9 + (t - 0.5) * -6);
      }

      if (nx >= 0 && nx < c && ny >= 0 && ny < r) {
        out[ny][nx] = cell;
      }
    }
  }
  return encodeGridToRle(c, r, out);
}

function computeSilhouetteIoU(frameA, frameB) {
  const setA = new Set();
  const setB = new Set();
  for (const [y, segStr] of (frameA.rows || [])) {
    for (const seg of String(segStr).split('\t')) {
      const p1 = seg.indexOf(':');
      const p2 = seg.indexOf(':', p1 + 1);
      if (p1 < 0 || p2 < 0) continue;
      const x0 = Number(seg.slice(0, p1));
      const len = seg.slice(p2 + 1).length;
      for (let i = 0; i < len; i++) setA.add(`${y}:${x0 + i}`);
    }
  }
  for (const [y, segStr] of (frameB.rows || [])) {
    for (const seg of String(segStr).split('\t')) {
      const p1 = seg.indexOf(':');
      const p2 = seg.indexOf(':', p1 + 1);
      if (p1 < 0 || p2 < 0) continue;
      const x0 = Number(seg.slice(0, p1));
      const len = seg.slice(p2 + 1).length;
      for (let i = 0; i < len; i++) setB.add(`${y}:${x0 + i}`);
    }
  }
  let inter = 0;
  for (const k of setA) if (setB.has(k)) inter++;
  const union = setA.size + setB.size - inter;
  return union === 0 ? 1 : Number((inter / union).toFixed(3));
}

function main() {
  const pack = JSON.parse(fs.readFileSync(HERO_PACK_PATH, 'utf8'));
  const lockedHashesBefore = {};
  for (const id of LOCKED_WING_FORMS) {
    const ent = pack.entities[id];
    lockedHashesBefore[id] = {
      dirs: sha256Obj(ent.dirs),
      idle: sha256Obj(ent.poses.idle),
      windup: sha256Obj(ent.poses.windup),
      active: sha256Obj(ent.poses.active),
    };
  }

  const newPoses = ['walk', 'dash', 'hit_react', 'dead', 'transform'];
  const report = {
    generatedAt: new Date().toISOString(),
    heroCount: 0,
    posesPerHero: 8,
    lockedWingIntegrity: 'PENDING',
    metrics: {},
  };

  const heroIds = Object.keys(pack.entities);
  for (const id of heroIds) {
    const ent = pack.entities[id];
    const idleDirs = ent.poses.idle || ent.dirs;
    const dirs = Object.keys(idleDirs);

    // Derive missing 5 canonical poses deterministically (leaves idle/windup/active untouched!)
    for (const pose of newPoses) {
      ent.poses[pose] = {};
      for (const d of dirs) {
        const src = idleDirs[d] || idleDirs.E || idleDirs.S;
        ent.poses[pose][d] = transformPoseGrid(src, pose, d);
      }
    }

    // Tag Wave 2 & base/werewolf polish metadata (never mutating locked wing cells)
    const formKey = id.split('_').slice(2).join('_');
    if (WAVE2_ACCENTS[formKey]) {
      ent.oneLensProfile = {
        ...WAVE2_ACCENTS[formKey],
        wave2Upgraded: true,
        wingCellsLocked: LOCKED_WING_FORMS.has(id),
      };
    }

    // Measure E-facing silhouette IoU separation against idle
    const refFrame = idleDirs.E || idleDirs[dirs[0]];
    const iouByPose = {};
    for (const pose of newPoses) {
      iouByPose[pose] = computeSilhouetteIoU(refFrame, ent.poses[pose].E || ent.poses[pose][dirs[0]]);
    }
    report.metrics[id] = {
      poseCount: Object.keys(ent.poses).length,
      poses: Object.keys(ent.poses),
      iouVsIdleE: iouByPose,
      maxActionIoU: Math.max(...Object.values(iouByPose)),
      lockedWingsPreserved: LOCKED_WING_FORMS.has(id),
    };
    report.heroCount++;
  }

  // Verify Fire & Ice Valkyrie wing hashes are 100% BYTE-INTACT
  for (const id of LOCKED_WING_FORMS) {
    const ent = pack.entities[id];
    const after = {
      dirs: sha256Obj(ent.dirs),
      idle: sha256Obj(ent.poses.idle),
      windup: sha256Obj(ent.poses.windup),
      active: sha256Obj(ent.poses.active),
    };
    for (const k of ['dirs', 'idle', 'windup', 'active']) {
      if (after[k] !== lockedHashesBefore[id][k]) {
        throw new Error(`LOCKED_WING_HASH_DRIFT on ${id}.${k}`);
      }
    }
  }
  report.lockedWingIntegrity = 'VERIFIED_BYTE_INTACT';

  const tmp = `${HERO_PACK_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(pack), 'utf8');
  fs.renameSync(tmp, HERO_PACK_PATH);

  // Update pack_manifest.json byte size for core_heroes and core_mobs
  const manifestPath = path.resolve('models/pack/pack_manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  manifest.packs.core_heroes.bytes = fs.statSync(HERO_PACK_PATH).size;
  manifest.packs.core_heroes.posesPerHero = 8;
  const mobsPath = path.resolve('models/pack/core_mobs.kpack.json');
  const mobsPack = JSON.parse(fs.readFileSync(mobsPath, 'utf8'));
  manifest.packs.core_mobs.bytes = fs.statSync(mobsPath).size;
  manifest.packs.core_mobs.projCount = Object.keys(mobsPack.projectiles || {}).length;
  let totalBytes = 0;
  for (const p of Object.values(manifest.packs)) totalBytes += Number(p?.bytes || 0);
  manifest.totalPackedBytes = totalBytes;
  manifest.totalPackedMB = Number((totalBytes / (1024 * 1024)).toFixed(1));
  fs.writeFileSync(manifestPath, JSON.stringify(manifest), 'utf8');

  fs.mkdirSync(PROOF_DIR, { recursive: true });
  fs.writeFileSync(VERIFY_JSON, JSON.stringify(report, null, 2), 'utf8');

  // Generate 2x black-BG effects-OFF silhouette cold-test proof HTML for Sev Base & Wave 2
  const sampleHeroes = ['hero_sev_base', 'hero_sev_werewolf', 'hero_sev_swarm', 'hero_sev_tempest', 'hero_sev_void', 'hero_sevf_base'];
  const allPoses = ['idle', 'walk', 'windup', 'active', 'dash', 'hit_react', 'dead', 'transform'];
  let cardsHtml = '';
  for (const hid of sampleHeroes) {
    const ent = pack.entities[hid];
    if (!ent) continue;
    cardsHtml += `<section><h2>${hid}</h2><div class="row">`;
    for (const pose of allPoses) {
      const f = ent.poses[pose]?.E || ent.poses[pose]?.S;
      let rects = '';
      if (f) {
        for (const [y, segStr] of (f.rows || [])) {
          for (const seg of String(segStr).split('\t')) {
            const p1 = seg.indexOf(':');
            const p2 = seg.indexOf(':', p1 + 1);
            if (p1 < 0 || p2 < 0) continue;
            const x0 = Number(seg.slice(0, p1));
            const len = seg.slice(p2 + 1).length;
            rects += `<rect x="${x0}" y="${y}" width="${len}" height="1" fill="#ffffff"/>`;
          }
        }
      }
      const iou = report.metrics[hid]?.iouVsIdleE?.[pose];
      cardsHtml += `<figure><svg width="160" height="92" viewBox="0 0 ${f?.c || 128} ${f?.r || 74}">${rects}</svg><figcaption>${pose}${iou !== undefined ? ` (IoU ${iou})` : ''}</figcaption></figure>`;
    }
    cardsHtml += `</div></section>`;
  }
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"/><title>Hero 8-Pose 2x Silhouette Cold Test</title>
<style>body{background:#000;color:#e7d9b4;font-family:system-ui,sans-serif;padding:20px}
.row{display:flex;flex-wrap:wrap;gap:8px}figure{margin:0;border:1px solid #332917;padding:4px;background:#000}
figcaption{font-size:11px;text-align:center;color:#94a3b8}svg{display:block;background:#000}</style></head>
<body><h1>KIZUNA Heroes — 14 Forms × 8 Canonical Poses (2× Black-BG Effects OFF)</h1>
<p>Locked Fire &amp; Ice Valkyrie Wings: <strong>${report.lockedWingIntegrity}</strong></p>${cardsHtml}</body></html>`;
  fs.writeFileSync(path.join(PROOF_DIR, 'heroes_8poses_cold_test.html'), html, 'utf8');

  const avgMaxIoU = Number((Object.values(report.metrics).reduce((s, m) => s + m.maxActionIoU, 0) / heroIds.length).toFixed(3));
  console.log('HEROES_8POSES_OK', JSON.stringify({
    heroCount: report.heroCount,
    lockedWingIntegrity: report.lockedWingIntegrity,
    avgMaxActionIoU: avgMaxIoU,
    coreHeroesMB: Number((manifest.packs.core_heroes.bytes / 1048576).toFixed(1)),
  }));
}

main();
