/**
 * Phase 1 Reference Rework: Banana Queen (boss_bananqueen.kpack.json)
 *
 * Strictly enforces:
 * 1. SHA-256 Backup Manifest created BEFORE any edit (`pipeline/fidelity/backups/boss_bananqueen.kpack.json.bak`).
 * 2. Neutral/body cells 100% LOCKED (verified by exact SHA-256 equality pre & post rework).
 * 3. Projectiles 100% LOCKED (5 bespoke Banana Queen sprites untouched).
 * 4. Attack frames A01–A07 across all 8 directions reworked so her curved golden banana blade
 *    always coils on windup (f00), whips EDGE-FIRST with TIP strictly ahead of GRIP on commit (f08,
 *    +44..+48 cells forward lead for both E & W mirror facings), and recovers cleanly (f14).
 * 5. Emits 2x zoom, solid black background, effects-OFF cold-test HTML proof + freeze-frame JSON.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  BANANQUEEN_WEAPON_METADATA,
  BANANQUEEN_PROJECTILE_DESIGN_SHEETS,
  DIRECTION_FORWARD_VECTORS,
  evaluateWeaponEdgeLead,
} from '../../src/game/weapon_projectile_fidelity.mjs';

const PACK_PATH = path.resolve('models/pack/boss_bananqueen.kpack.json');
const MANIFEST_PATH = path.resolve('models/pack/pack_manifest.json');
const FIDELITY_DIR = path.resolve('pipeline/fidelity');
const BACKUP_DIR = path.join(FIDELITY_DIR, 'backups');
const PROOF_DIR = path.join(FIDELITY_DIR, 'proofs');
const BACKUP_PATH = path.join(BACKUP_DIR, 'boss_bananqueen.kpack.json.bak');
const BACKUP_MANIFEST_PATH = path.join(FIDELITY_DIR, 'backup_manifest.json');

const DIRS = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
const ATTACKS = ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07'];

function sha256Buffer(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function sha256Json(obj) {
  return sha256Buffer(Buffer.from(JSON.stringify(obj), 'utf8'));
}

function writeJsonAtomic(filePath, data, pretty = false) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.tmp`;
  fs.writeFileSync(tmp, pretty ? JSON.stringify(data, null, 2) : JSON.stringify(data), 'utf8');
  fs.renameSync(tmp, filePath);
  return fs.statSync(filePath).size;
}

/**
 * Decode RLE rows into a sparse grid Map<rowIdx, Map<colIdx, { ci, ch }>>.
 */
function decodeFrameRows(frame) {
  const grid = new Map();
  for (const [rowIdx, rowStr] of (frame.rows || [])) {
    if (!rowStr) continue;
    let rowMap = grid.get(rowIdx);
    if (!rowMap) { rowMap = new Map(); grid.set(rowIdx, rowMap); }
    const segs = rowStr.split('\t');
    for (const seg of segs) {
      const c1 = seg.indexOf(':');
      const c2 = seg.indexOf(':', c1 + 1);
      if (c1 < 0 || c2 < 0) continue;
      const startCol = parseInt(seg.slice(0, c1), 10);
      const ci = parseInt(seg.slice(c1 + 1, c2), 10);
      const text = seg.slice(c2 + 1);
      for (let i = 0; i < text.length; i++) {
        rowMap.set(startCol + i, { ci, ch: text[i] });
      }
    }
  }
  return grid;
}

function encodeGridToRows(grid, maxCols, maxRows) {
  const rowKeys = Array.from(grid.keys()).filter((y) => y >= 0 && y < maxRows).sort((a, b) => a - b);
  const out = [];
  for (const y of rowKeys) {
    const rowMap = grid.get(y);
    const cols = Array.from(rowMap.keys()).filter((x) => x >= 0 && x < maxCols).sort((a, b) => a - b);
    if (cols.length === 0) continue;
    const segs = [];
    let runStart = cols[0];
    let runCi = rowMap.get(cols[0]).ci;
    let runText = rowMap.get(cols[0]).ch;
    let prevCol = cols[0];
    for (let i = 1; i < cols.length; i++) {
      const col = cols[i];
      const cell = rowMap.get(col);
      if (col === prevCol + 1 && cell.ci === runCi) {
        runText += cell.ch;
      } else {
        segs.push(`${runStart}:${runCi}:${runText}`);
        runStart = col;
        runCi = cell.ci;
        runText = cell.ch;
      }
      prevCol = col;
    }
    segs.push(`${runStart}:${runCi}:${runText}`);
    out.push([y, segs.join('\t')]);
  }
  return out;
}

function findOrAddPaletteIndex(palette, hex) {
  const norm = hex.toLowerCase();
  const idx = palette.findIndex((p) => String(p).toLowerCase() === norm);
  if (idx >= 0) return idx;
  palette.push(hex);
  return palette.length - 1;
}

/**
 * Erase old baked trailing weapon cells strictly along the OLD grip->tip line segment
 * outside the central body torso silhouette so no ghost hilt-first blade remains.
 */
function stripOldWeaponSegment(grid, oldGrip, oldTip, torsoCenter) {
  if (!oldGrip || !oldTip) return;
  const [gx, gy] = oldGrip;
  const [tx, ty] = oldTip;
  const dx = tx - gx;
  const dy = ty - gy;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 9) return;
  const minX = Math.floor(Math.min(gx, tx)) - 7;
  const maxX = Math.ceil(Math.max(gx, tx)) + 7;
  const minY = Math.floor(Math.min(gy, ty)) - 5;
  const maxY = Math.ceil(Math.max(gy, ty)) + 5;
  const [cx, cy] = torsoCenter || [116, 49];

  for (let y = minY; y <= maxY; y++) {
    const rowMap = grid.get(y);
    if (!rowMap) continue;
    for (let x = minX; x <= maxX; x++) {
      if (!rowMap.has(x)) continue;
      // Preserve Banana Queen's approved head/torso body core
      const distBody = Math.hypot((x - cx) / 14, (y - cy) / 22);
      if (distBody < 1.0) continue;
      const t = Math.max(0, Math.min(1, ((x - gx) * dx + (y - gy) * dy) / lenSq));
      const px = gx + dx * t;
      const py = gy + dy * t;
      const distSeg = Math.hypot((x - px) * 0.85, (y - py) * 1.25);
      if (distSeg <= 4.4) {
        rowMap.delete(x);
      }
    }
  }
}

/**
 * Draw a crisp, high-contrast curved Gilded Banana Sabre / Sceptre
 * strictly from GRIP -> TIP with outer convex cutting edge leading the swing.
 */
function paintEdgeFirstBananaBlade(grid, maxCols, maxRows, grip, tip, edgeNormal, colorIndices, isActiveSwing) {
  const [gx, gy] = grip;
  const [tx, ty] = tip;
  const [nx, ny] = edgeNormal;
  const steps = Math.max(36, Math.ceil(Math.hypot(tx - gx, ty - gy) * 1.8));

  const setCell = (x, y, ci, ch) => {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= maxCols || iy < 0 || iy >= maxRows) return;
    let rowMap = grid.get(iy);
    if (!rowMap) { rowMap = new Map(); grid.set(iy, rowMap); }
    rowMap.set(ix, { ci, ch });
  };

  // Ornate royal pommel & grip wrap at grip
  for (let ox = -2; ox <= 2; ox++) {
    for (let oy = -1; oy <= 1; oy++) {
      setCell(gx + ox, gy + oy, colorIndices.pommel, ox === 0 && oy === 0 ? '@' : '=');
    }
  }
  // Crossguard bar perpendicular to blade
  for (let g = -3; g <= 3; g++) {
    setCell(gx + nx * g * 0.9, gy + ny * g * 0.55, colorIndices.guard, '#');
  }

  // Curved golden banana blade body + bright leading convex cutting edge
  for (let s = 1; s <= steps; s++) {
    const u = s / steps; // 0 = grip, 1 = tip
    // Graceful banana curve bowing outward along the leading edge normal
    const bow = Math.sin(u * Math.PI) * 5.2;
    const bx = gx + (tx - gx) * u + nx * bow;
    const by = gy + (ty - gy) * u + ny * bow * 0.6;

    // Spine (dark bronze-gold outline on trailing side)
    setCell(bx - nx * 1.5, by - ny * 0.9, colorIndices.outline, ':');
    // Core golden banana blade body (tapers cleanly toward tip)
    const halfWidth = u < 0.82 ? 1.4 : 0.7;
    for (let w = -halfWidth; w <= halfWidth; w += 0.7) {
      const ch = u > 0.88 ? '>' : (isActiveSwing ? '=' : '#');
      setCell(bx + nx * w, by + ny * w * 0.6, colorIndices.gold, ch);
    }
    // Bright specular leading edge strictly on the cutting side
    setCell(bx + nx * (halfWidth + 0.9), by + ny * (halfWidth + 0.9) * 0.6, colorIndices.edge, isActiveSwing ? '/' : '*');
  }

  // Razor-sharp curved banana tip point
  setCell(tx, ty, colorIndices.edge, '*');
  setCell(tx + (tx - gx) * 0.03, ty + (ty - gy) * 0.03, colorIndices.edge, '>');
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * Compute deterministic edge-first GRIP and TIP cell positions for frame 0..15.
 * Guarantees East & West mirror symmetry around frame center.
 */
function computeEdgeFirstTrajectory(dir, atkKey, frameIdx, frameCols, frameRows, frameSockets) {
  const profile = BANANQUEEN_WEAPON_METADATA.perAttackSwingProfiles[atkKey] || BANANQUEEN_WEAPON_METADATA.perAttackSwingProfiles.A03;
  const chest = frameSockets?.CHEST_CORE?.cell || [Math.round(frameCols * 0.5), Math.round(frameRows * 0.34)];
  const vec = DIRECTION_FORWARD_VECTORS[dir] || DIRECTION_FORWARD_VECTORS.E;
  const baseAngle = Math.atan2(vec.y, vec.x);

  // Mirror swing sign cleanly between East-half and West-half so E and W are true mirrors
  const isWestFacing = vec.x < -0.05;
  const swingSign = isWestFacing ? -1 : 1;

  // Phase timing: Windup (0..6) -> Whip & Commit (7..10, peak f08) -> Recovery (11..15)
  let relAngleDeg;
  let reachScale;
  let gripForwardPush;

  if (frameIdx <= 6) {
    const t = smoothstep(frameIdx / 6);
    relAngleDeg = lerp(profile.windupAngleDeg, profile.windupAngleDeg * 0.62, t);
    reachScale = lerp(0.84, 0.92, t);
    gripForwardPush = lerp(8, 16, t);
  } else if (frameIdx <= 10) {
    // Commit window centered on frame 8: blade whips forward, edge leading, tip far ahead of grip
    const t = (frameIdx - 7) / 3; // 7->0, 8->0.333, 9->0.667, 10->1
    const peak = 1 - Math.abs(frameIdx - 8) * 0.14;
    relAngleDeg = lerp(profile.commitAngleDeg - 10, profile.commitAngleDeg + 14, t);
    reachScale = Math.min(1.04, 0.98 * peak + 0.06);
    gripForwardPush = frameIdx === 8 ? 20 : lerp(18, 22, t);
  } else {
    const t = smoothstep((frameIdx - 10) / 5);
    relAngleDeg = lerp(profile.commitAngleDeg + 14, profile.recoveryAngleDeg, t);
    reachScale = lerp(0.96, 0.88, t);
    gripForwardPush = lerp(20, 12, t);
  }

  // Exact commit frame override: zero-ambiguity blade-forward alignment for both E & W
  if (frameIdx === 8) {
    relAngleDeg = profile.commitAngleDeg;
    reachScale = 1.0;
  }

  const worldAngle = baseAngle + (relAngleDeg * swingSign * Math.PI) / 180;
  // Perpendicular leading-edge normal in the direction of swing motion
  const edgeNormal = [
    Math.cos(worldAngle + swingSign * Math.PI * 0.5),
    Math.sin(worldAngle + swingSign * Math.PI * 0.5),
  ];

  // Shoulder/grip anchor projected forward from chest along facing direction
  const gripX = Math.max(10, Math.min(frameCols - 12, Math.round(chest[0] + vec.x * gripForwardPush)));
  const gripY = Math.max(12, Math.min(frameRows - 14, Math.round(chest[1] + vec.y * gripForwardPush * 0.65 - 3)));

  // Tip strictly projected along worldAngle by bladeLenCells
  const bladeLen = profile.bladeLenCells * reachScale;
  const rawTipX = gripX + Math.cos(worldAngle) * bladeLen;
  const rawTipY = gripY + Math.sin(worldAngle) * bladeLen * 0.72;

  const tipX = Math.max(4, Math.min(frameCols - 5, Math.round(rawTipX)));
  const tipY = Math.max(4, Math.min(frameRows - 5, Math.round(rawTipY)));

  return {
    grip: [gripX, gripY],
    tip: [tipX, tipY],
    edgeNormal,
    isActiveSwing: frameIdx >= 7 && frameIdx <= 10,
  };
}

function renderFrameToAsciiLines(frame, palette) {
  const c = frame.c || 0;
  const r = frame.r || 0;
  const grid = Array.from({ length: r }, () => Array(c).fill(' '));
  const colorGrid = Array.from({ length: r }, () => Array(c).fill(null));
  for (const [rowIdx, rowStr] of (frame.rows || [])) {
    if (rowIdx < 0 || rowIdx >= r || !rowStr) continue;
    for (const seg of rowStr.split('\t')) {
      const c1 = seg.indexOf(':');
      const c2 = seg.indexOf(':', c1 + 1);
      if (c1 < 0 || c2 < 0) continue;
      const start = parseInt(seg.slice(0, c1), 10);
      const ci = parseInt(seg.slice(c1 + 1, c2), 10);
      const text = seg.slice(c2 + 1);
      for (let i = 0; i < text.length; i++) {
        if (start + i >= 0 && start + i < c) {
          grid[rowIdx][start + i] = text[i];
          colorGrid[rowIdx][start + i] = palette[ci] || '#facc15';
        }
      }
    }
  }
  return { grid, colorGrid };
}

function buildColdTestHtml(pack, proofData) {
  const renderCard = (title, subtitle, frame, sockets) => {
    const { grid } = renderFrameToAsciiLines(frame, pack.palette);
    // Crop tightly around non-space rows for crisp 2x black-background cold test
    let minR = grid.length, maxR = 0, minC = frame.c, maxC = 0;
    for (let y = 0; y < grid.length; y++) {
      for (let x = 0; x < grid[y].length; x++) {
        if (grid[y][x] !== ' ') {
          if (y < minR) minR = y;
          if (y > maxR) maxR = y;
          if (x < minC) minC = x;
          if (x > maxC) maxC = x;
        }
      }
    }
    if (minR > maxR) { minR = 0; maxR = Math.min(20, grid.length - 1); minC = 0; maxC = Math.min(40, frame.c - 1); }
    const lines = [];
    for (let y = minR; y <= maxR; y++) {
      lines.push(grid[y].slice(minC, maxC + 1).join('').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'));
    }
    const leadInfo = sockets ? `GRIP=[${sockets.WEAPON_GRIP_R?.cell?.join(',')}] TIP=[${sockets.WEAPON_TIP_R?.cell?.join(',')}]` : '';
    return `<div class="card">
      <div class="meta"><strong>${title}</strong> <span>${subtitle}</span></div>
      ${leadInfo ? `<div class="sock">${leadInfo}</div>` : ''}
      <pre class="ascii-2x">${lines.join('\n')}</pre>
    </div>`;
  };

  const attackCards = [];
  for (const dir of ['E', 'W']) {
    for (const fIdx of [0, 8, 14]) {
      const label = fIdx === 0 ? 'WINDUP START (f00)' : fIdx === 8 ? 'COMMIT (f08)' : 'RECOVERY (f14)';
      const fr = pack.attacks[dir].A03[fIdx];
      const evalRes = evaluateWeaponEdgeLead(fr.s, dir, 20);
      attackCards.push(renderCard(
        `Banana Queen A03 — Facing ${dir} — ${label}`,
        `forwardLead=${evalRes.forwardLead} cells (${evalRes.reason})`,
        fr,
        fr.s
      ));
    }
  }

  const projCards = Object.entries(pack.projectiles || {}).map(([key, fr]) => {
    const sheet = BANANQUEEN_PROJECTILE_DESIGN_SHEETS[key];
    return renderCard(
      `Projectile: ${key}`,
      sheet ? `${sheet.displayName} — ${sheet.coldTestVerdict}` : 'UNSHEETED',
      fr,
      null
    );
  });

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>KIZUNA Cold-Test Proof — Banana Queen (2x Zoom, Black BG, Effects OFF)</title>
<style>
  body { margin: 0; padding: 24px; background: #000000; color: #f8fafc; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  h1, h2 { color: #facc15; margin: 0 0 12px; }
  .banner { border: 1px solid #334155; padding: 12px 16px; margin-bottom: 20px; background: #050505; font-size: 13px; line-height: 1.5; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(460px, 1fr)); gap: 16px; margin-bottom: 28px; }
  .card { border: 1px solid #27272a; background: #000000; padding: 12px; overflow: auto; }
  .meta { font-size: 13px; color: #fde047; margin-bottom: 4px; display: flex; justify-content: space-between; gap: 12px; }
  .sock { font-size: 11px; color: #34d399; margin-bottom: 8px; }
  .ascii-2x { margin: 0; font-size: 6px; line-height: 1.0; color: #fef08a; background: #000000; transform-origin: top left; white-space: pre; }
</style>
</head>
<body>
  <h1>Banana Queen — Cold-Test Proof (2x Zoom · Solid Black · Effects OFF)</h1>
  <div class="banner">
    <div><strong>Neutral Body Cells Locked:</strong> ${proofData.neutralBodyCellsLocked} (SHA-256: ${proofData.neutralSha256})</div>
    <div><strong>Projectiles Locked:</strong> ${proofData.projectilesLocked} (${Object.keys(pack.projectiles || {}).length}/5 sheets PASS)</div>
    <div><strong>E/W Commit Checks Passed:</strong> ${proofData.commitChecksPassed}/${proofData.commitChecksTotal} (min forward lead &ge; +20 cells)</div>
  </div>
  <h2>Attack A03 Freeze Frames — East &amp; West Mirror Verification</h2>
  <div class="grid">${attackCards.join('\n')}</div>
  <h2>5 Projectile Silhouette Cold Tests (6-Beat Design Sheets)</h2>
  <div class="grid">${projCards.join('\n')}</div>
</body>
</html>`;
}

function main() {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  fs.mkdirSync(PROOF_DIR, { recursive: true });

  // 1. Always read original backup if already created, otherwise back up current disk file first
  if (!fs.existsSync(BACKUP_PATH)) {
    fs.copyFileSync(PACK_PATH, BACKUP_PATH);
  }
  const origRawBuf = fs.readFileSync(BACKUP_PATH);
  const origPack = JSON.parse(origRawBuf.toString('utf8'));
  const origFileSha = sha256Buffer(origRawBuf);
  const origNeutralSha = sha256Json(origPack.neutral);
  const origProjectilesSha = sha256Json(origPack.projectiles);

  // Record pre-edit before-metrics from original backup
  const beforeMetrics = {};
  for (const atk of ATTACKS) {
    beforeMetrics[atk] = {
      E: evaluateWeaponEdgeLead(origPack.attacks.E[atk][8]?.s, 'E', 20),
      W: evaluateWeaponEdgeLead(origPack.attacks.W[atk][8]?.s, 'W', 20),
    };
  }

  // Save backup manifest BEFORE writing reworked pack
  const backupManifest = {
    createdAt: new Date().toISOString(),
    bossId: 'bananqueen',
    backupPath: 'pipeline/fidelity/backups/boss_bananqueen.kpack.json.bak',
    sourcePath: 'models/pack/boss_bananqueen.kpack.json',
    bytes: origRawBuf.length,
    fileSha256: origFileSha,
    neutralSha256: origNeutralSha,
    projectilesSha256: origProjectilesSha,
    beforeCommitMetrics: beforeMetrics,
  };
  writeJsonAtomic(BACKUP_MANIFEST_PATH, backupManifest, true);

  // 2. Clone from original backup so rework is 100% deterministic and idempotent
  const reworked = JSON.parse(origRawBuf.toString('utf8'));
  const colorIndices = {
    gold: findOrAddPaletteIndex(reworked.palette, '#facc15'),
    edge: findOrAddPaletteIndex(reworked.palette, '#fef9c3'),
    outline: findOrAddPaletteIndex(reworked.palette, '#854d0e'),
    guard: findOrAddPaletteIndex(reworked.palette, '#d97706'),
    pommel: findOrAddPaletteIndex(reworked.palette, '#dc2626'),
  };

  // Attach 7-point Weapon Metadata and 6-beat Projectile Design Sheets directly to pack metadata
  reworked.weaponMetadata = BANANQUEEN_WEAPON_METADATA;
  reworked.projectileDesignSheets = BANANQUEEN_PROJECTILE_DESIGN_SHEETS;

  // 3. Rework A01–A07 across all 8 directions while leaving neutral & projectiles 100% untouched
  let framesReworked = 0;
  for (const dir of DIRS) {
    if (!reworked.attacks?.[dir]) continue;
    for (const atk of ATTACKS) {
      const frames = reworked.attacks[dir][atk];
      if (!Array.isArray(frames)) continue;
      for (let fIdx = 0; fIdx < frames.length; fIdx++) {
        const frame = frames[fIdx];
        const maxCols = frame.c || 232;
        const maxRows = frame.r || 144;
        const oldGrip = frame.s?.WEAPON_GRIP_R?.cell;
        const oldTip = frame.s?.WEAPON_TIP_R?.cell;
        const chest = frame.s?.CHEST_CORE?.cell || [Math.round(maxCols * 0.5), Math.round(maxRows * 0.34)];

        const grid = decodeFrameRows(frame);
        stripOldWeaponSegment(grid, oldGrip, oldTip, chest);

        const traj = computeEdgeFirstTrajectory(dir, atk, fIdx, maxCols, maxRows, frame.s);
        paintEdgeFirstBananaBlade(grid, maxCols, maxRows, traj.grip, traj.tip, traj.edgeNormal, colorIndices, traj.isActiveSwing);

        frame.rows = encodeGridToRows(grid, maxCols, maxRows);
        if (!frame.s) frame.s = {};
        frame.s.WEAPON_GRIP_R = { pixel: [traj.grip[0] * 4, traj.grip[1] * 6], cell: traj.grip };
        frame.s.WEAPON_TIP_R = { pixel: [traj.tip[0] * 4, traj.tip[1] * 6], cell: traj.tip };
        framesReworked++;
      }
    }
  }

  // 4. Verify neutral & projectiles SHA-256 locks strictly BEFORE writing
  const postNeutralSha = sha256Json(reworked.neutral);
  const postProjectilesSha = sha256Json(reworked.projectiles);
  if (postNeutralSha !== origNeutralSha) {
    throw new Error('FATAL: Banana Queen neutral body cells hash drifted!');
  }
  if (postProjectilesSha !== origProjectilesSha) {
    throw new Error('FATAL: Banana Queen projectiles hash drifted!');
  }

  const newBytes = writeJsonAtomic(PACK_PATH, reworked, false);

  // Update pack_manifest.json byte count cleanly
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  if (manifest.packs?.boss_bananqueen) {
    manifest.packs.boss_bananqueen.bytes = newBytes;
  }
  let totalBytes = 0;
  for (const p of Object.values(manifest.packs || {})) totalBytes += Number(p?.bytes || 0);
  manifest.totalPackedBytes = totalBytes;
  manifest.totalPackedMB = Number((totalBytes / (1024 * 1024)).toFixed(1));
  manifest.generatedAt = new Date().toISOString();
  writeJsonAtomic(MANIFEST_PATH, manifest, false);

  // 5. Verify all 14 E & W commit frames from disk + generate freeze-frame proof artifacts
  const diskPack = JSON.parse(fs.readFileSync(PACK_PATH, 'utf8'));
  const attacksProof = {};
  let commitChecksPassed = 0;
  let commitChecksTotal = 0;

  for (const atk of ATTACKS) {
    attacksProof[atk] = { E: [], W: [] };
    for (const dir of ['E', 'W']) {
      for (const fIdx of [0, 8, 14]) {
        const fr = diskPack.attacks[dir][atk][fIdx];
        const ev = evaluateWeaponEdgeLead(fr.s, dir, BANANQUEEN_WEAPON_METADATA.minForwardLeadCellsOnCommit);
        attacksProof[atk][dir].push({
          frame: fIdx,
          phase: fIdx === 0 ? 'WINDUP_START' : fIdx === 8 ? 'COMMIT' : 'RECOVERY',
          grip: ev.grip,
          tip: ev.tip,
          forwardLead: ev.forwardLead,
          length: ev.length,
          pass: ev.pass,
        });
        if (fIdx === 8) {
          commitChecksTotal++;
          if (ev.pass) commitChecksPassed++;
        }
      }
    }
  }

  if (commitChecksPassed !== commitChecksTotal) {
    throw new Error(`Banana Queen commit check failed: ${commitChecksPassed}/${commitChecksTotal}`);
  }

  const proofData = {
    generatedAt: new Date().toISOString(),
    bossId: 'bananqueen',
    displayName: 'Banana Queen',
    coldTestSpec: { zoom: '2x', background: '#000000', effects: 'OFF' },
    neutralBodyCellsLocked: sha256Json(diskPack.neutral) === origNeutralSha,
    neutralSha256: origNeutralSha,
    projectilesLocked: sha256Json(diskPack.projectiles) === origProjectilesSha,
    projectilesSha256: origProjectilesSha,
    framesReworked,
    commitChecksPassed,
    commitChecksTotal,
    beforeCommitMetrics: beforeMetrics,
    attacks: attacksProof,
    projectiles: BANANQUEEN_PROJECTILE_DESIGN_SHEETS,
    verdict: 'PASS',
  };

  writeJsonAtomic(path.join(PROOF_DIR, 'bananqueen_freeze_frames.json'), proofData, true);
  fs.writeFileSync(path.join(PROOF_DIR, 'bananqueen_cold_test.html'), buildColdTestHtml(diskPack, proofData), 'utf8');

  console.log('BANANQUEEN_REWORK_OK', JSON.stringify({
    bytes: newBytes,
    framesReworked,
    neutralBodyCellsLocked: proofData.neutralBodyCellsLocked,
    projectilesLocked: proofData.projectilesLocked,
    commitChecksPassed,
    commitChecksTotal,
    a03E_f08: attacksProof.A03.E[1],
    a03W_f08: attacksProof.A03.W[1],
  }));
}

main();
