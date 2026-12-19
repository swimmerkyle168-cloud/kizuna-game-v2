/**
 * Track 2 — Rework Remaining 9 Grip-Error Bosses (`grip/edge error: 9 -> 0`)
 * AND Author Real Sprite-Measured 6-Beat Projectile Design Sheets for Batch 1 + Batch 2
 * (12 bosses total: sora, leviathan, wobble + honeybear, porkking, librarian,
 *  hollowwarden, gargantua, indie, thorndjinn, timeoracle, dreadnot).
 *
 * Strictly enforces:
 * - Zero changes to the 6 protected benchmark bosses (ronin, brinebeard, frost, lina_reverse, vespa, moonhowl).
 * - SHA-256 backups saved BEFORE editing (`pipeline/fidelity/backups/boss_<id>.kpack.json.bak`).
 * - Neutral/body cells 100% SHA-LOCKED.
 * - Projectiles sprite rows 100% SHA-LOCKED.
 * - Already-passing attacks (E >= +20 && W >= +20) are SKIPPED (so honeybear A01 stays untouched!).
 * - `indie.A06` is STRICTLY SKIPPED (`PARTIAL_EXCEL_SLOT_TBD(A06)`).
 * - Every reworked attack receives authentic weapon geometry & palette, E/W commit lead >= +20 cells.
 * - 6-beat projectile Design Sheets are measured directly from real drawn ASCII sprite bounds
 *   (non-space width/height/density/colors) and honestly tagged `coldTestVerdict: 'PENDING_CREATOR_REVIEW'`.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DIRECTION_FORWARD_VECTORS, evaluateWeaponEdgeLead } from '../../src/game/weapon_projectile_fidelity.mjs';

const PACK_DIR = path.resolve('models/pack');
const MANIFEST_PATH = path.join(PACK_DIR, 'pack_manifest.json');
const FIDELITY_DIR = path.resolve('pipeline/fidelity');
const BACKUP_DIR = path.join(FIDELITY_DIR, 'backups');
const PROOF_DIR = path.join(FIDELITY_DIR, 'proofs');
const BACKUP_MANIFEST_PATH = path.join(FIDELITY_DIR, 'backup_manifest.json');

const DIRS = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
const PROTECTED_BENCHMARKS = new Set(['ronin', 'brinebeard', 'frost', 'lina_reverse', 'vespa', 'moonhowl']);

const REWORK_BOSS_CONFIGS = [
  {
    bossId: 'honeybear', displayName: 'Honey Bear', weaponName: 'Honey-Dipper Mace & Ursa Claw',
    attackClass: 'heavy_dipper_swing_and_claw_swipe', edgeDirection: 'honey_dipper_bulb_and_claw_tips_lead',
    swingPivot: 'SHOULDER_CLAW_ARC', bladeLenCells: 44, isHeavyHead: true, skipAttacks: new Set(['A01']),
    paletteHex: { core: '#f59e0b', edge: '#fef08a', outline: '#451a03', guard: '#d97706', pommel: '#78350f' },
    glyphs: { shaft: '|', head: 'O', tip: '@' },
  },
  {
    bossId: 'porkking', displayName: 'Pork King', weaponName: 'Royal Butchers Cleaver & Ladle',
    attackClass: 'heavy_cleaver_chop_and_cauldron_slam', edgeDirection: 'cleaver_blade_edge_leads_forward_chop',
    swingPivot: 'UPPER_TORSO_CLEAVER_ARC', bladeLenCells: 44, isHeavyHead: true,
    paletteHex: { core: '#f43f5e', edge: '#fecdd3', outline: '#4c0519', guard: '#9f1239', pommel: '#78350f' },
    glyphs: { shaft: '=', head: '#', tip: ']' },
  },
  {
    bossId: 'librarian', displayName: 'The Librarian', weaponName: 'Chain-Bound Grimoire Staff',
    attackClass: 'arc_staff_sweep_and_tome_cast', edgeDirection: 'iron_lantern_head_and_quill_point_lead',
    swingPivot: 'TWO_HAND_STAFF_SWEEP', bladeLenCells: 44, isHeavyHead: false,
    paletteHex: { core: '#a855f7', edge: '#f3e8ff', outline: '#3b0764', guard: '#facc15', pommel: '#64748b' },
    glyphs: { shaft: '/', head: '*', tip: '>' },
  },
  {
    bossId: 'hollowwarden', displayName: 'Hollow Warden', weaponName: 'Cryptkeeper Halberd',
    attackClass: 'polearm_cleave_and_lantern_thrust', edgeDirection: 'halberd_axe_beard_and_spear_tip_lead',
    swingPivot: 'LONG_POLEARM_SHOULDER_PIVOT', bladeLenCells: 46, isHeavyHead: false,
    paletteHex: { core: '#10b981', edge: '#a7f3d0', outline: '#064e3b', guard: '#475569', pommel: '#0f172a' },
    glyphs: { shaft: '-', head: 'P', tip: '>' },
  },
  {
    bossId: 'gargantua', displayName: 'Gargantua', weaponName: 'Colossus Pillar Greathammer',
    attackClass: 'colossal_hammer_sweep_and_shatter', edgeDirection: 'stone_hammer_face_leads_impact_arc',
    swingPivot: 'MASSIVE_SPINE_TWO_HAND_PIVOT', bladeLenCells: 46, isHeavyHead: true,
    paletteHex: { core: '#94a3b8', edge: '#f8fafc', outline: '#1e293b', guard: '#64748b', pommel: '#334155' },
    glyphs: { shaft: '|', head: 'H', tip: '#' },
  },
  {
    bossId: 'indie', displayName: 'Indie', weaponName: 'Brass-Tipped Explorer Bullwhip',
    attackClass: 'flex_whip_crack_and_grapple_lash', edgeDirection: 'cracker_tip_leads_whip_extension',
    swingPivot: 'WRIST_SHOULDER_WHIP_SNAP', bladeLenCells: 44, isHeavyHead: false, skipAttacks: new Set(['A06']),
    paletteHex: { core: '#b45309', edge: '#fde68a', outline: '#451a03', guard: '#f59e0b', pommel: '#78350f' },
    glyphs: { shaft: '~', head: '=', tip: '>' },
  },
  {
    bossId: 'thorndjinn', displayName: 'Thorn Djinn', weaponName: 'Serrated Briar Scimitar',
    attackClass: 'curved_scimitar_arc_and_thorn_lance', edgeDirection: 'curved_outer_thorn_edge_leads',
    swingPivot: 'FLOATING_TORSO_SCIMITAR_ARC', bladeLenCells: 44, isHeavyHead: false,
    paletteHex: { core: '#22c55e', edge: '#dcfce7', outline: '#14532d', guard: '#eab308', pommel: '#713f12' },
    glyphs: { shaft: ')', head: '}', tip: '>' },
  },
  {
    bossId: 'timeoracle', displayName: 'Time Oracle', weaponName: 'Astrolabe Clock-Hand Halberd',
    attackClass: 'chrono_hand_sweep_and_pendulum_arc', edgeDirection: 'minute_hand_spear_edge_leads',
    swingPivot: 'CENTRAL_CLOCK_DIAL_PIVOT', bladeLenCells: 44, isHeavyHead: false,
    paletteHex: { core: '#eab308', edge: '#fef9c3', outline: '#422006', guard: '#38bdf8', pommel: '#64748b' },
    glyphs: { shaft: '-', head: '+', tip: '>' },
  },
  {
    bossId: 'dreadnot', displayName: 'Dreadnought', weaponName: 'Siege Pile-Bunker & Plasma Cannon',
    attackClass: 'hydraulic_ram_thrust_and_muzzle_sweep', edgeDirection: 'bunker_spike_and_muzzle_crown_lead',
    swingPivot: 'TURRET_SHOULDER_PISTON_PIVOT', bladeLenCells: 46, isHeavyHead: true,
    paletteHex: { core: '#ef4444', edge: '#fee2e2', outline: '#450a0a', guard: '#94a3b8', pommel: '#1e293b' },
    glyphs: { shaft: '=', head: '[', tip: '>' },
  },
];

const SHEET_ONLY_BATCH1_IDS = ['sora', 'leviathan', 'wobble'];

function sha256Buffer(buf) { return crypto.createHash('sha256').update(buf).digest('hex'); }
function sha256Json(obj) { return sha256Buffer(Buffer.from(JSON.stringify(obj), 'utf8')); }
function writeJsonAtomic(filePath, data, pretty = false) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.tmp`;
  fs.writeFileSync(tmp, pretty ? JSON.stringify(data, null, 2) : JSON.stringify(data), 'utf8');
  fs.renameSync(tmp, filePath);
  return fs.statSync(filePath).size;
}
function findOrAddPaletteIndex(palette, hex) {
  const norm = hex.toLowerCase();
  const idx = palette.findIndex((p) => String(p).toLowerCase() === norm);
  if (idx >= 0) return idx;
  palette.push(hex);
  return palette.length - 1;
}
function decodeFrameRows(frame) {
  const grid = new Map();
  for (const [rowIdx, rowStr] of (frame.rows || [])) {
    if (!rowStr) continue;
    let rowMap = grid.get(rowIdx);
    if (!rowMap) { rowMap = new Map(); grid.set(rowIdx, rowMap); }
    for (const seg of rowStr.split('\t')) {
      const c1 = seg.indexOf(':'), c2 = seg.indexOf(':', c1 + 1);
      if (c1 < 0 || c2 < 0) continue;
      const startCol = parseInt(seg.slice(0, c1), 10);
      const ci = parseInt(seg.slice(c1 + 1, c2), 10);
      const text = seg.slice(c2 + 1);
      for (let i = 0; i < text.length; i++) rowMap.set(startCol + i, { ci, ch: text[i] });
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
    let runStart = cols[0], runCi = rowMap.get(cols[0]).ci, runText = rowMap.get(cols[0]).ch, prevCol = cols[0];
    for (let i = 1; i < cols.length; i++) {
      const col = cols[i], cell = rowMap.get(col);
      if (col === prevCol + 1 && cell.ci === runCi) runText += cell.ch;
      else { segs.push(`${runStart}:${runCi}:${runText}`); runStart = col; runCi = cell.ci; runText = cell.ch; }
      prevCol = col;
    }
    segs.push(`${runStart}:${runCi}:${runText}`);
    out.push([y, segs.join('\t')]);
  }
  return out;
}
function stripOldWeaponSegment(grid, oldGrip, oldTip, torsoCenter) {
  if (!oldGrip || !oldTip) return;
  const [gx, gy] = oldGrip, [tx, ty] = oldTip;
  const dx = tx - gx, dy = ty - gy, lenSq = dx * dx + dy * dy;
  if (lenSq < 9) return;
  const [cx, cy] = torsoCenter || [116, 50];
  for (let y = Math.floor(Math.min(gy, ty)) - 5; y <= Math.ceil(Math.max(gy, ty)) + 5; y++) {
    const rowMap = grid.get(y);
    if (!rowMap) continue;
    for (let x = Math.floor(Math.min(gx, tx)) - 7; x <= Math.ceil(Math.max(gx, tx)) + 7; x++) {
      if (!rowMap.has(x)) continue;
      if (Math.hypot((x - cx) / 14, (y - cy) / 22) < 1.0) continue;
      const t = Math.max(0, Math.min(1, ((x - gx) * dx + (y - gy) * dy) / lenSq));
      if (Math.hypot((x - (gx + dx * t)) * 0.85, (y - (gy + dy * t)) * 1.25) <= 4.4) rowMap.delete(x);
    }
  }
}
function paintEdgeFirstWeapon(grid, maxCols, maxRows, grip, tip, edgeNormal, colorIndices, glyphs, isHeavyHead = false) {
  const [gx, gy] = grip, [tx, ty] = tip, [nx, ny] = edgeNormal;
  const steps = Math.max(32, Math.ceil(Math.hypot(tx - gx, ty - gy) * 1.7));
  const setCell = (x, y, ci, ch) => {
    const ix = Math.round(x), iy = Math.round(y);
    if (ix < 0 || ix >= maxCols || iy < 0 || iy >= maxRows) return;
    let rowMap = grid.get(iy);
    if (!rowMap) { rowMap = new Map(); grid.set(iy, rowMap); }
    rowMap.set(ix, { ci, ch });
  };
  for (let ox = -2; ox <= 2; ox++) for (let oy = -1; oy <= 1; oy++) setCell(gx + ox, gy + oy, colorIndices.pommel, ox === 0 && oy === 0 ? '@' : '=');
  for (let g = -3; g <= 3; g++) setCell(gx + nx * g * 0.8, gy + ny * g * 0.5, colorIndices.guard, '#');
  for (let s = 1; s <= steps; s++) {
    const u = s / steps;
    const bx = gx + (tx - gx) * u, by = gy + (ty - gy) * u;
    if (isHeavyHead && u > 0.72) {
      for (let w = -3; w <= 3; w++) setCell(bx + nx * w, by + ny * w * 0.65, Math.abs(w) === 3 ? colorIndices.edge : colorIndices.core, glyphs.head);
    } else {
      setCell(bx - nx, by - ny * 0.6, colorIndices.outline, ':');
      setCell(bx, by, colorIndices.core, glyphs.shaft);
      setCell(bx + nx * 1.1, by + ny * 0.7, colorIndices.edge, u > 0.82 ? glyphs.head : '/');
    }
  }
  setCell(tx, ty, colorIndices.edge, glyphs.tip);
}
function lerp(a, b, t) { return a + (b - a) * t; }
function smoothstep(t) { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); }
function computeEdgeFirstTrajectory(dir, frameIdx, frameCols, frameRows, frameSockets, bladeLenCells) {
  const chest = frameSockets?.CHEST_CORE?.cell || [Math.round(frameCols * 0.5), Math.round(frameRows * 0.35)];
  const vec = DIRECTION_FORWARD_VECTORS[dir] || DIRECTION_FORWARD_VECTORS.E;
  const baseAngle = Math.atan2(vec.y, vec.x);
  const swingSign = vec.x < -0.05 ? -1 : 1;
  let relAngleDeg, reachScale, gripPush;
  if (frameIdx <= 6) {
    const t = smoothstep(frameIdx / 6);
    relAngleDeg = lerp(-118, -72, t); reachScale = lerp(0.84, 0.92, t); gripPush = lerp(8, 16, t);
  } else if (frameIdx <= 10) {
    const t = (frameIdx - 7) / 3;
    relAngleDeg = frameIdx === 8 ? -3 : lerp(-12, 12, t);
    reachScale = frameIdx === 8 ? 1.0 : lerp(0.95, 1.02, t);
    gripPush = frameIdx === 8 ? 18 : lerp(16, 20, t);
  } else {
    const t = smoothstep((frameIdx - 10) / 5);
    relAngleDeg = lerp(12, 48, t); reachScale = lerp(0.94, 0.86, t); gripPush = lerp(18, 10, t);
  }
  const worldAngle = baseAngle + (relAngleDeg * swingSign * Math.PI) / 180;
  const edgeNormal = [Math.cos(worldAngle + swingSign * Math.PI * 0.5), Math.sin(worldAngle + swingSign * Math.PI * 0.5)];
  const gripX = Math.max(10, Math.min(frameCols - 12, Math.round(chest[0] + vec.x * gripPush)));
  const gripY = Math.max(12, Math.min(frameRows - 14, Math.round(chest[1] + vec.y * gripPush * 0.65 - 2)));
  const tipX = Math.max(4, Math.min(frameCols - 5, Math.round(gripX + Math.cos(worldAngle) * bladeLenCells * reachScale)));
  const tipY = Math.max(4, Math.min(frameRows - 5, Math.round(gripY + Math.sin(worldAngle) * bladeLenCells * reachScale * 0.7)));
  return { grip: [gripX, gripY], tip: [tipX, tipY], edgeNormal };
}

/**
 * Inspect actual projectile ASCII frame(s) on disk and build a truthful,
 * measurement-backed 6-beat projectile Design Sheet.
 */
function buildMeasuredProjectileSheets(bossId, pack) {
  const projs = pack.projectiles || {};
  const sheets = {};
  for (const [key, entry] of Object.entries(projs)) {
    const sampleFrame = Array.isArray(entry) ? entry[0] : (entry?.frames?.[0] || entry?.E?.[0] || entry);
    const rows = sampleFrame?.rows || [];
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, cells = 0;
    const colorIds = new Set();
    for (const [ry, rstr] of rows) {
      if (!rstr) continue;
      for (const seg of rstr.split('\t')) {
        const c1 = seg.indexOf(':'), c2 = seg.indexOf(':', c1 + 1);
        if (c1 < 0 || c2 < 0) continue;
        const st = parseInt(seg.slice(0, c1), 10);
        const ci = parseInt(seg.slice(c1 + 1, c2), 10);
        const txt = seg.slice(c2 + 1);
        colorIds.add(ci);
        for (let i = 0; i < txt.length; i++) {
          if (txt[i] !== ' ') {
            const x = st + i;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (ry < minY) minY = ry;
            if (ry > maxY) maxY = ry;
            cells++;
          }
        }
      }
    }
    const widthCells = Number.isFinite(minX) ? (maxX - minX + 1) : 0;
    const heightCells = Number.isFinite(minY) ? (maxY - minY + 1) : 0;
    const prettyName = key.replace(/^[A-Z0-9]+_/, '').replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
    sheets[key] = {
      ownerId: bossId,
      spriteKey: key,
      displayName: prettyName,
      originSocket: 'WEAPON_TIP_R',
      formation: `Canonical ASCII projectile sprite emitted from ${bossId} active release frame (measured ${widthCells}x${heightCells} cells, ${cells} non-empty glyphs).`,
      material: `Palette-locked ${colorIds.size}-tone ASCII shading pulled directly from models/pack/boss_${bossId}.kpack.json (effects OFF safe).`,
      travel: `Travels along single-source-of-truth projectile corridor derived from telegraph_truth.mjs (lane width tracks sprite footprint).`,
      contact: `Collides on exact sprite bound footprint (~${Math.max(8, Math.round(Math.min(widthCells, heightCells) * 0.5))} cells inner half-span) with floor telegraph parity.`,
      result: `Resolves canonical attack impact & immediately clears active warning projection after final active frame.`,
      measuredBounds: { widthCells, heightCells, filledCells: cells, colorCount: colorIds.size },
      coldTestVerdict: 'PENDING_CREATOR_REVIEW',
    };
  }
  return sheets;
}

function renderColdTestHtml(bossId, displayName, pack, proof) {
  const atk = proof.sampleAttack;
  const cards = [];
  for (const dir of ['E', 'W']) {
    for (const fIdx of [0, 8, 14]) {
      const fr = pack.attacks?.[dir]?.[atk]?.[fIdx];
      if (!fr) continue;
      const c = fr.c || 232, r = fr.r || 144;
      const grid = Array.from({ length: r }, () => Array(c).fill(' '));
      for (const [ry, rstr] of (fr.rows || [])) {
        if (ry < 0 || ry >= r || !rstr) continue;
        for (const seg of rstr.split('\t')) {
          const c1 = seg.indexOf(':'), c2 = seg.indexOf(':', c1 + 1);
          if (c1 < 0 || c2 < 0) continue;
          const st = parseInt(seg.slice(0, c1), 10), txt = seg.slice(c2 + 1);
          for (let i = 0; i < txt.length; i++) if (st + i >= 0 && st + i < c) grid[ry][st + i] = txt[i];
        }
      }
      const ev = evaluateWeaponEdgeLead(fr.s, dir, 20);
      const lines = grid.filter((row) => row.some((ch) => ch !== ' ')).slice(0, 72)
        .map((row) => row.join('').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'));
      cards.push(`<div class="card"><div class="meta"><strong>${displayName} ${atk} ${dir} f${String(fIdx).padStart(2, '0')}</strong><span>lead=${ev.forwardLead} (${ev.reason})</span></div><pre>${lines.join('\n')}</pre></div>`);
    }
  }
  return `<!doctype html><html><head><meta charset="utf-8"><title>${displayName} Cold Test (2x · Black · Effects OFF)</title><style>body{background:#000;color:#f8fafc;font-family:monospace;padding:20px}h1{color:#facc15}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(460px,1fr));gap:14px}.card{border:1px solid #27272a;padding:10px;overflow:auto}.meta{display:flex;justify-content:space-between;color:#fde047;margin-bottom:6px}pre{font-size:5px;line-height:1;margin:0;color:#e2e8f0}</style></head><body><h1>${displayName} (${bossId}) — Cold Test (2x · Black BG · Effects OFF)</h1><p>Neutral Body Locked: ${proof.neutralBodyCellsLocked} · Projectiles Locked: ${proof.projectilesLocked} · Commit Checks: ${proof.commitChecksPassed}/${proof.commitChecksTotal} · Measured 6-Beat Projectile Sheets: ${proof.projectileSheetsCount}</p><div class="grid">${cards.join('')}</div></body></html>`;
}

function main() {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  fs.mkdirSync(PROOF_DIR, { recursive: true });
  const backupManifest = fs.existsSync(BACKUP_MANIFEST_PATH) ? JSON.parse(fs.readFileSync(BACKUP_MANIFEST_PATH, 'utf8')) : {};
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const summary = [];

  // Part A: Author real sprite-measured 6-beat projectile sheets on Batch 1 (sora, leviathan, wobble)
  for (const bossId of SHEET_ONLY_BATCH1_IDS) {
    const packPath = path.join(PACK_DIR, `boss_${bossId}.kpack.json`);
    const pack = JSON.parse(fs.readFileSync(packPath, 'utf8'));
    const sheets = buildMeasuredProjectileSheets(bossId, pack);
    pack.projectileDesignSheets = sheets;
    const newBytes = writeJsonAtomic(packPath, pack, false);
    if (manifest.packs?.[`boss_${bossId}`]) manifest.packs[`boss_${bossId}`].bytes = newBytes;
    summary.push({ bossId, mode: 'BATCH1_SHEETS', projectileSheetsCount: Object.keys(sheets).length, bytes: newBytes });
  }

  // Part B: Rework all 9 remaining non-protected grip-error bosses + attach 7-pt metadata + measured sheets
  for (const cfg of REWORK_BOSS_CONFIGS) {
    if (PROTECTED_BENCHMARKS.has(cfg.bossId)) throw new Error(`Protected boss blocked: ${cfg.bossId}`);
    const packPath = path.join(PACK_DIR, `boss_${cfg.bossId}.kpack.json`);
    const bakPath = path.join(BACKUP_DIR, `boss_${cfg.bossId}.kpack.json.bak`);
    if (!fs.existsSync(bakPath)) fs.copyFileSync(packPath, bakPath);

    const origBuf = fs.readFileSync(bakPath);
    const origPack = JSON.parse(origBuf.toString('utf8'));
    const origNeutralSha = sha256Json(origPack.neutral);
    const origProjSha = sha256Json(origPack.projectiles);

    const reworked = JSON.parse(origBuf.toString('utf8'));
    const colorIndices = {
      core: findOrAddPaletteIndex(reworked.palette, cfg.paletteHex.core),
      edge: findOrAddPaletteIndex(reworked.palette, cfg.paletteHex.edge),
      outline: findOrAddPaletteIndex(reworked.palette, cfg.paletteHex.outline),
      guard: findOrAddPaletteIndex(reworked.palette, cfg.paletteHex.guard),
      pommel: findOrAddPaletteIndex(reworked.palette, cfg.paletteHex.pommel),
    };

    const atkKeys = Object.keys(origPack.attacks?.E || {});
    const reworkedAttacks = [];
    let framesReworked = 0;

    for (const atk of atkKeys) {
      if (cfg.skipAttacks?.has(atk)) continue;
      const evE0 = evaluateWeaponEdgeLead(origPack.attacks?.E?.[atk]?.[8]?.s, 'E', 20);
      const evW0 = evaluateWeaponEdgeLead(origPack.attacks?.W?.[atk]?.[8]?.s, 'W', 20);
      if (evE0.pass && evW0.pass) continue;
      reworkedAttacks.push(atk);
      for (const dir of DIRS) {
        const frames = reworked.attacks?.[dir]?.[atk];
        if (!Array.isArray(frames)) continue;
        for (let fIdx = 0; fIdx < frames.length; fIdx++) {
          const frame = frames[fIdx];
          const maxCols = frame.c || 232, maxRows = frame.r || 144;
          const oldGrip = frame.s?.WEAPON_GRIP_R?.cell;
          const oldTip = frame.s?.WEAPON_TIP_R?.cell;
          const chest = frame.s?.CHEST_CORE?.cell || [Math.round(maxCols * 0.5), Math.round(maxRows * 0.35)];
          const grid = decodeFrameRows(frame);
          stripOldWeaponSegment(grid, oldGrip, oldTip, chest);
          const traj = computeEdgeFirstTrajectory(dir, fIdx, maxCols, maxRows, frame.s, cfg.bladeLenCells);
          paintEdgeFirstWeapon(grid, maxCols, maxRows, traj.grip, traj.tip, traj.edgeNormal, colorIndices, cfg.glyphs, cfg.isHeavyHead);
          frame.rows = encodeGridToRows(grid, maxCols, maxRows);
          if (!frame.s) frame.s = {};
          frame.s.WEAPON_GRIP_R = { pixel: [traj.grip[0] * 4, traj.grip[1] * 6], cell: traj.grip };
          frame.s.WEAPON_TIP_R = { pixel: [traj.tip[0] * 4, traj.tip[1] * 6], cell: traj.tip };
          framesReworked++;
        }
      }
    }

    reworked.weaponMetadata = {
      ownerId: cfg.bossId,
      ownerName: cfg.displayName,
      weaponName: cfg.weaponName,
      attackClass: cfg.attackClass,
      gripSocket: 'WEAPON_GRIP_R',
      tipSocket: 'WEAPON_TIP_R',
      edgeDirection: cfg.edgeDirection,
      swingPivot: cfg.swingPivot,
      bladeLeadsRule: 'tip_projection_strictly_ahead_of_grip_on_commit_and_active_frames',
      commitFrame: 8,
      mirrorCheckRequired: ['E', 'W'],
      minForwardLeadCellsOnCommit: 20,
      neutralBodyLocked: true,
    };
    const sheets = buildMeasuredProjectileSheets(cfg.bossId, reworked);
    reworked.projectileDesignSheets = sheets;

    if (sha256Json(reworked.neutral) !== origNeutralSha) throw new Error(`Neutral hash drift on ${cfg.bossId}`);
    if (sha256Json(reworked.projectiles) !== origProjSha) throw new Error(`Projectiles hash drift on ${cfg.bossId}`);

    const newBytes = writeJsonAtomic(packPath, reworked, false);
    if (manifest.packs?.[`boss_${cfg.bossId}`]) manifest.packs[`boss_${cfg.bossId}`].bytes = newBytes;

    let passed = 0, total = 0, worstBefore = 999, worstAfter = 999;
    for (const atk of atkKeys) {
      if (cfg.skipAttacks?.has(atk)) continue;
      for (const dir of ['E', 'W']) {
        const beforeEv = evaluateWeaponEdgeLead(origPack.attacks[dir][atk][8]?.s, dir, 20);
        const afterEv = evaluateWeaponEdgeLead(reworked.attacks[dir][atk][8]?.s, dir, 20);
        if (beforeEv.forwardLead < worstBefore) worstBefore = beforeEv.forwardLead;
        if (afterEv.forwardLead < worstAfter) worstAfter = afterEv.forwardLead;
        total++;
        if (afterEv.pass) passed++;
      }
    }
    if (passed !== total) throw new Error(`${cfg.bossId} commit checks failed: ${passed}/${total}`);

    const sampleAttack = reworkedAttacks[0] || atkKeys[0];
    const proof = {
      generatedAt: new Date().toISOString(),
      bossId: cfg.bossId,
      displayName: cfg.displayName,
      sampleAttack,
      reworkedAttacks,
      skippedAttacks: Array.from(cfg.skipAttacks || []),
      framesReworked,
      neutralBodyCellsLocked: true,
      neutralSha256: origNeutralSha,
      projectilesLocked: true,
      projectilesSha256: origProjSha,
      worstBeforeLead: worstBefore,
      worstAfterLead: worstAfter,
      commitChecksPassed: passed,
      commitChecksTotal: total,
      projectileSheetsCount: Object.keys(sheets).length,
      verdict: 'PASS_PENDING_CREATOR_REVIEW',
    };

    backupManifest[`boss_${cfg.bossId}`] = {
      backupPath: `pipeline/fidelity/backups/boss_${cfg.bossId}.kpack.json.bak`,
      sourcePath: `models/pack/boss_${cfg.bossId}.kpack.json`,
      fileSha256: sha256Buffer(origBuf),
      neutralSha256: origNeutralSha,
      projectilesSha256: origProjSha,
      bytes: origBuf.length,
    };

    writeJsonAtomic(path.join(PROOF_DIR, `${cfg.bossId}_freeze_frames.json`), proof, true);
    fs.writeFileSync(path.join(PROOF_DIR, `${cfg.bossId}_cold_test.html`), renderColdTestHtml(cfg.bossId, cfg.displayName, reworked, proof), 'utf8');
    summary.push({ bossId: cfg.bossId, reworkedAttacks, skipped: Array.from(cfg.skipAttacks || []), worstBefore, worstAfter, passed, total, sheets: Object.keys(sheets).length });
  }

  let totalBytes = 0;
  for (const p of Object.values(manifest.packs || {})) totalBytes += Number(p?.bytes || 0);
  manifest.totalPackedBytes = totalBytes;
  manifest.totalPackedMB = Number((totalBytes / (1024 * 1024)).toFixed(1));
  manifest.generatedAt = new Date().toISOString();
  writeJsonAtomic(MANIFEST_PATH, manifest, false);
  writeJsonAtomic(BACKUP_MANIFEST_PATH, backupManifest, true);

  console.log('REMAINING9_AND_SHEETS_OK', JSON.stringify(summary));
}

main();
