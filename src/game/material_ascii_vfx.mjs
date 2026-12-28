/**
 * KIZUNA — Real-World Material ASCII VFX Renderer (Wave 3 Calibration)
 *
 * Distinct physical ASCII silhouettes, tethers, chains, arcs, anticipation cues,
 * and impact dissipations for every canonical material grammar:
 *   FIRE, METEOR, ICE, LIGHTNING, ELASTIC (Bungee Gum), METAL (Katana/Anchor Chain),
 *   STONE (Mallet/Boulder), WATER (Tidal/Brine), VOID, HOLY, WIND, POISON.
 *
 * Zero canvas filter passes, zero blur glows, zero per-frame gradient allocations.
 */

import {
  drawHdAsciiProjectile,
  drawFireballImpactDissipation,
  drawLegacyBalloonFireballPreview,
} from './hd_ascii_vfx_engine.mjs';
import { MATERIAL_GRAMMARS } from './attack_execution_record.mjs';
import { FLOOR_SQUASH } from '../shared/projection_38deg.mjs';

function clamp01(v) {
  return v < 0 ? 0 : (v > 1 ? 1 : v);
}

const PALETTES = Object.freeze({
  FIRE: ['#991b1b', '#ea580c', '#facc15', '#fff7d6'],
  METEOR: ['#451a03', '#b91c1c', '#f97316', '#fde047'],
  ICE: ['#0369a1', '#38bdf8', '#bae6fd', '#f0f9ff'],
  LIGHTNING: ['#4338ca', '#60a5fa', '#bae6fd', '#f8fafc'],
  ELASTIC: ['#831843', '#db2777', '#f472b6', '#fce7f3'],
  METAL: ['#334155', '#94a3b8', '#e2e8f0', '#fef9c3'],
  STONE: ['#292524', '#57534e', '#a8a29e', '#fde68a'],
  WATER: ['#0c4a6e', '#0284c7', '#38bdf8', '#e0f2fe'],
  VOID: ['#3b0764', '#7e22ce', '#c084fc', '#faf5ff'],
  HOLY: ['#a16207', '#eab308', '#fef08a', '#fffbeb'],
  WIND: ['#0f766e', '#2dd4bf', '#99f6e4', '#ecfdf5'],
  POISON: ['#14532d', '#16a34a', '#84cc16', '#ecfccb'],
});

/**
 * Draws material-authentic tethers, linked chains, or branching lightning between two world points.
 *  - ELASTIC: Multi-strand stretched Bungee Gum rubber ribbons (Isoka)
 *  - METAL: Interlocking forged iron chain links (Brinebeard anchor)
 *  - LIGHTNING: Deterministic jagged branching electric arc
 */
export function drawMaterialTetherArc(ctx, x1, y1, x2, y2, materialId = 'ELASTIC', tick = 0, opts = {}) {
  if (!ctx) return false;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return false;
  const nx = -dy / dist;
  const ny = dx / dist;
  const pal = PALETTES[materialId] || PALETTES.METAL;
  const segs = Math.max(6, Math.min(28, Math.round(dist / 16)));

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (materialId === 'ELASTIC') {
    // Multi-strand vibrating Bungee Gum tether (zero flat line!)
    const strands = opts.strands || 3;
    ctx.font = '700 9px "JetBrains Mono", monospace';
    for (let s = 0; s < strands; s++) {
      const spread = (s - (strands - 1) * 0.5) * 4.5;
      ctx.strokeStyle = pal[s === 1 ? 2 : 1];
      ctx.lineWidth = s === 1 ? 2.0 : 1.1;
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const env = Math.sin(u * Math.PI);
        const wave = Math.sin(u * 12 + tick * 0.35 + s * 2.1) * (3.5 + env * 5.0);
        const px = x1 + dx * u + nx * (spread * env + wave * 0.5);
        const py = y1 + dy * u + ny * (spread * env + wave * 0.5);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    for (let i = 1; i < segs; i += 2) {
      const u = i / segs;
      const env = Math.sin(u * Math.PI);
      const px = x1 + dx * u + nx * Math.sin(u * 12 + tick * 0.35) * 2.6 * env;
      const py = y1 + dy * u + ny * Math.sin(u * 12 + tick * 0.35) * 2.6 * env;
      ctx.fillStyle = pal[3];
      ctx.fillText(i % 4 === 1 ? '~' : '=', px, py);
    }
    ctx.restore();
    return true;
  }

  if (materialId === 'LIGHTNING') {
    ctx.strokeStyle = pal[2];
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const env = Math.sin(u * Math.PI);
      const jitter = Math.sin(i * 7.3 + tick * 0.9) * 14 * env;
      const px = x1 + dx * u + nx * jitter;
      const py = y1 + dy * u + ny * jitter;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.strokeStyle = pal[3];
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.fillStyle = pal[3];
    for (let i = 2; i < segs - 1; i += 3) {
      const u = i / segs;
      const env = Math.sin(u * Math.PI);
      const jitter = Math.sin(i * 7.3 + tick * 0.9) * 14 * env;
      ctx.fillText(i % 2 === 0 ? 'z' : 'N', x1 + dx * u + nx * jitter, y1 + dy * u + ny * jitter);
    }
    ctx.restore();
    return true;
  }

  // METAL / Anchor Chain: alternating oval iron links (`O` / `=`)
  ctx.font = '700 9px "JetBrains Mono", monospace';
  const ang = Math.atan2(dy, dx);
  for (let i = 1; i < segs; i++) {
    const u = i / segs;
    const px = x1 + dx * u;
    const py = y1 + dy * u + Math.sin(u * Math.PI) * (opts.sagPx || 6);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(ang);
    ctx.fillStyle = i % 2 === 0 ? pal[1] : pal[2];
    ctx.fillText(i % 2 === 0 ? 'O' : '=', 0, 0);
    ctx.restore();
  }
  ctx.restore();
  return true;
}

/**
 * Draws material-authentic anticipation telegraph cue anchored at the spawn socket.
 */
export function drawMaterialAnticipationCue(ctx, x, y, materialId = 'FIRE', progress = 0.5, tick = 0, radius = 24) {
  if (!ctx) return false;
  const p = clamp01(progress);
  const pal = PALETTES[materialId] || PALETTES.METAL;
  const gram = MATERIAL_GRAMMARS[materialId] || MATERIAL_GRAMMARS.METAL;
  ctx.save();
  ctx.font = '700 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const count = materialId === 'LIGHTNING' ? 6 : 8;
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + tick * 0.09;
    const r = radius * (1.25 - p * 0.82);
    const gx = x + Math.cos(ang) * r;
    const gy = y + Math.sin(ang) * r * FLOOR_SQUASH;
    ctx.fillStyle = i % 2 === 0 ? pal[2] : pal[3];
    ctx.globalAlpha = 0.25 + p * 0.7;
    ctx.fillText(gram.glyphs[i % gram.glyphs.length], gx, gy);
  }
  if (materialId === 'METAL') {
    // Ronin Iaijutsu glint crossflash at hilt/socket
    const len = radius * (0.4 + p * 0.9);
    ctx.globalAlpha = 0.35 + p * 0.65;
    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - len, y); ctx.lineTo(x + len, y);
    ctx.moveTo(x, y - len * FLOOR_SQUASH); ctx.lineTo(x, y + len * FLOOR_SQUASH);
    ctx.stroke();
  }
  ctx.restore();
  return true;
}

/**
 * Draws material-authentic impact burst & dissipation on contact/detonation.
 */
export function drawMaterialImpactBurst(ctx, x, y, materialId = 'FIRE', progress = 0.5, tick = 0, radius = 28) {
  if (!ctx) return false;
  if (materialId === 'FIRE' || materialId === 'METEOR') {
    return drawFireballImpactDissipation(ctx, x, y, progress, tick, materialId === 'METEOR' ? radius * 1.4 : radius);
  }
  const p = clamp01(progress);
  const fade = 1 - p;
  if (fade <= 0.02) return false;
  const pal = PALETTES[materialId] || PALETTES.METAL;
  const gram = MATERIAL_GRAMMARS[materialId] || MATERIAL_GRAMMARS.METAL;

  ctx.save();
  ctx.strokeStyle = pal[1];
  ctx.globalAlpha = fade * 0.75;
  ctx.lineWidth = Math.max(1, 2.6 * fade);
  const ringRx = radius * (0.35 + p * 0.95);
  ctx.beginPath();
  ctx.ellipse(x, y + 3, ringRx, ringRx * FLOOR_SQUASH, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.font = '700 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const count = materialId === 'ICE' || materialId === 'STONE' ? 12 : 9;
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + (materialId === 'LIGHTNING' ? tick * 0.1 : i * 0.18);
    const d = radius * (0.2 + p * 1.15) * (0.7 + (i % 3) * 0.18);
    const px = x + Math.cos(ang) * d;
    const py = y + Math.sin(ang) * d * FLOOR_SQUASH - (materialId === 'WATER' || materialId === 'STONE' ? Math.sin(p * Math.PI) * 18 : p * 8);
    ctx.globalAlpha = fade * (0.55 + (i % 2) * 0.35);
    ctx.fillStyle = i % 2 === 0 ? pal[2] : pal[3];
    ctx.fillText(gram.glyphs[i % gram.glyphs.length], px, py);
  }
  ctx.restore();
  return true;
}

/**
 * Rising octagonal icicle cage enclosure (Frost A05 / ice barriers).
 * Strictly projected with FLOOR_SQUASH and zero per-frame allocations.
 */
export function drawIceCageEnclosure(ctx, x, y, radius = 64, progress = 0.5, tick = 0) {
  if (!ctx) return false;
  const p = clamp01(progress);
  const pal = PALETTES.ICE;
  const rise = Math.min(1, p * 2.2) * (1 - Math.max(0, (p - 0.85) / 0.15));
  const spireH = 18 + rise * 56;
  ctx.save();
  ctx.font = '700 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.strokeStyle = pal[1];
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 0.35 + rise * 0.55;
  ctx.beginPath();
  ctx.ellipse(x, y, radius, radius * FLOOR_SQUASH, 0, 0, Math.PI * 2);
  ctx.stroke();

  const pillars = 8;
  for (let i = 0; i < pillars; i++) {
    const ang = (Math.PI * 2 * i) / pillars + tick * 0.008;
    const px = x + Math.cos(ang) * radius;
    const py = y + Math.sin(ang) * radius * FLOOR_SQUASH;
    const h = spireH * (0.82 + (i & 1) * 0.24);
    ctx.strokeStyle = i % 2 === 0 ? pal[2] : pal[3];
    ctx.lineWidth = i % 2 === 0 ? 2.4 : 1.8;
    ctx.beginPath();
    ctx.moveTo(px - 4, py);
    ctx.lineTo(px, py - h);
    ctx.lineTo(px + 4, py);
    ctx.stroke();
    ctx.fillStyle = pal[3];
    ctx.globalAlpha = 0.55 + rise * 0.4;
    ctx.fillText('^', px, py - h + 4);
    if (h > 28) {
      ctx.fillStyle = pal[2];
      ctx.fillText('|', px, py - h * 0.48);
    }
  }
  ctx.restore();
  return true;
}

/**
 * Angled falling blizzard ice shards and wind shafts (Frost A04 / storms).
 */
export function drawBlizzardFallingShafts(ctx, x, y, radius = 120, progress = 0.5, tick = 0) {
  if (!ctx) return false;
  const pal = PALETTES.ICE;
  ctx.save();
  ctx.font = '700 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const count = 10;
  for (let i = 0; i < count; i++) {
    const cycle = ((i * 0.13 + tick * 0.025 + progress * 0.4) % 1);
    const lane = ((i / count) * 2 - 1) * radius * 0.85;
    const fallY = y - 140 * (1 - cycle) + Math.sin(i * 2.1) * radius * FLOOR_SQUASH * 0.35;
    const fallX = x + lane - cycle * 26;
    ctx.globalAlpha = Math.sin(cycle * Math.PI) * 0.78;
    ctx.strokeStyle = i % 2 === 0 ? pal[2] : pal[3];
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(fallX + 5, fallY - 16);
    ctx.lineTo(fallX, fallY);
    ctx.stroke();
    ctx.fillStyle = pal[3];
    ctx.fillText(i % 2 === 0 ? '✦' : 'v', fallX, fallY);
  }
  ctx.restore();
  return true;
}

/**
 * Vertical star-meteor descent streak + scorched crater impact ring (Starweaver / sky-drops).
 */
export function drawStarMeteorDescent(ctx, x, y, radius = 58, progress = 0.5, tick = 0) {
  if (!ctx) return false;
  const p = clamp01(progress);
  const pal = p < 0.78 ? PALETTES.METEOR : PALETTES.HOLY;
  ctx.save();
  if (p < 0.82) {
    const fallT = p / 0.82;
    const dropY = y - (1 - fallT * fallT) * 220;
    const dropX = x + (1 - fallT) * 44;
    ctx.strokeStyle = pal[2];
    ctx.lineWidth = 2.6;
    ctx.globalAlpha = 0.35 + fallT * 0.6;
    ctx.beginPath();
    ctx.moveTo(dropX + 18, dropY - 56);
    ctx.lineTo(dropX, dropY);
    ctx.stroke();
    ctx.font = '800 14px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = pal[3];
    ctx.fillText('★', dropX, dropY);
    ctx.strokeStyle = pal[1];
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x, y, radius * (0.35 + fallT * 0.65), radius * FLOOR_SQUASH * (0.35 + fallT * 0.65), 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    const burstP = (p - 0.82) / 0.18;
    drawFireballImpactDissipation(ctx, x, y, burstP, tick, radius * 1.15);
  }
  ctx.restore();
  return true;
}

/**
 * Ukiyo-e sweeping tidal crest wave with crisp foam ASCII caps (Brinebeard / Leviathan).
 */
export function drawUkiyoTidalCrest(ctx, x, y, radius = 72, progress = 0.5, tick = 0, angle = 0) {
  if (!ctx) return false;
  const p = clamp01(progress);
  const fade = Math.sin(p * Math.PI);
  if (fade <= 0.02) return false;
  const pal = PALETTES.WATER;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, FLOOR_SQUASH);
  ctx.rotate(angle);
  ctx.strokeStyle = pal[2];
  ctx.lineWidth = 3.2;
  ctx.globalAlpha = fade * 0.82;
  const arcR = radius * (0.55 + p * 0.55);
  ctx.beginPath();
  ctx.arc(0, 0, arcR, -0.9, 0.9);
  ctx.stroke();
  ctx.strokeStyle = pal[3];
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, arcR + 4, -0.75, 0.75);
  ctx.stroke();
  ctx.font = '700 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = pal[3];
  for (let i = 0; i < 6; i++) {
    const a = -0.8 + (i / 5) * 1.6 + Math.sin(tick * 0.1 + i) * 0.04;
    ctx.fillText(i % 2 === 0 ? '≈' : '~', Math.cos(a) * (arcR + 7), Math.sin(a) * (arcR + 7));
  }
  ctx.restore();
  return true;
}

/**
 * Renders a single frame of an AttackExecutionRecord trace inside the Sandbox Video Lab canvas,
 * supporting Normal view, Diagnostic Overlays (Trajectory, Telegraph, Swept Hitbox/Hurtbox,
 * Damage Events), and side-by-side Before/After comparison.
 */
export function renderVideoLabTraceFrame(ctx, W, H, trace, frameIndex = 0, opts = {}) {
  if (!ctx || !trace || !trace.record) return false;
  const rec = trace.record;
  const frames = trace.frames || [];
  const fIdx = Math.max(0, Math.min(Math.max(0, frames.length - 1), Math.floor(frameIndex)));
  const frame = frames[fIdx] || {
    x: rec.TRAJECTORY.sourceWorldPos.x,
    y: rec.TRAJECTORY.sourceWorldPos.y,
    z: rec.TRAJECTORY.sourceWorldPos.z,
    angle: rec.TRAJECTORY.aimAngle,
    targetX: rec.TARGET_SNAPSHOT.x,
    targetY: rec.TARGET_SNAPSHOT.y,
    radius: rec.COLLISION_GEOMETRY.radius,
    tick: rec.LAUNCH_TICK,
    offset: 0,
    stage: 'T2',
    hit: false,
  };

  // Compute clean camera fit transforming world coords into canvas viewport
  let minX = Math.min(rec.TRAJECTORY.sourceWorldPos.x, rec.TARGET_SNAPSHOT.x, frame.x) - 80;
  let maxX = Math.max(rec.TRAJECTORY.sourceWorldPos.x, rec.TARGET_SNAPSHOT.x, frame.x) + 80;
  let minY = Math.min(rec.TRAJECTORY.sourceWorldPos.y, rec.TARGET_SNAPSHOT.y, frame.y) - 80;
  let maxY = Math.max(rec.TRAJECTORY.sourceWorldPos.y, rec.TARGET_SNAPSHOT.y, frame.y) + 80;
  for (const pt of trace.predicted || []) {
    if (pt.x - 50 < minX) minX = pt.x - 50;
    if (pt.x + 50 > maxX) maxX = pt.x + 50;
    if (pt.y - 50 < minY) minY = pt.y - 50;
    if (pt.y + 50 > maxY) maxY = pt.y + 50;
  }
  const spanX = Math.max(220, maxX - minX);
  const spanY = Math.max(160, maxY - minY);
  const scale = Math.min((W - 44) / spanX, (H - 54) / spanY);
  const ox = W * 0.5 - ((minX + maxX) * 0.5) * scale;
  const oy = H * 0.52 - ((minY + maxY) * 0.5) * scale;
  const toSX = (wx) => wx * scale + ox;
  const toSY = (wy) => wy * scale + oy;

  // Arena flagstone grid backdrop
  ctx.fillStyle = '#090d14';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1;
  const gridStep = Math.max(24, Math.round(48 * scale));
  for (let gx = (ox % gridStep); gx < W; gx += gridStep) {
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
  }
  for (let gy = (oy % gridStep); gy < H; gy += gridStep) {
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
  }

  // Diagnostic 1: Telegraph Envelope
  if (opts.showTelegraph !== false) {
    const sem = rec.TELEGRAPH_SEMANTICS;
    ctx.save();
    ctx.strokeStyle = sem?.hardBorder ? 'rgba(244, 63, 94, 0.72)' : 'rgba(250, 204, 21, 0.62)';
    ctx.fillStyle = 'rgba(244, 63, 94, 0.09)';
    ctx.lineWidth = sem?.hardBorder ? 1.8 : 1.2;
    if (rec.TARGETING_POLICY === 'DESCENDING' || rec.TARGETING_POLICY === 'PERSISTENT_ZONE' || rec.AOE_CAUSALITY === 'GROUND_ERUPTION') {
      const rr = Math.max(16, (rec.COLLISION_GEOMETRY.aoeR || 46) * 0.55 * scale);
      ctx.beginPath();
      ctx.ellipse(toSX(rec.TARGET_SNAPSHOT.x), toSY(rec.TARGET_SNAPSHOT.y), rr, rr * FLOOR_SQUASH, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if ((trace.predicted || []).length > 1) {
      const first = trace.predicted[0];
      const last = trace.predicted[trace.predicted.length - 1];
      const halfW = Math.max(8, rec.COLLISION_GEOMETRY.radius * scale);
      ctx.lineWidth = halfW * 2;
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.14)';
      ctx.beginPath();
      ctx.moveTo(toSX(first.x), toSY(first.y));
      for (const pt of trace.predicted) ctx.lineTo(toSX(pt.x), toSY(pt.y));
      ctx.stroke();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = sem?.hardBorder ? 'rgba(244, 63, 94, 0.78)' : 'rgba(250, 204, 21, 0.68)';
      ctx.beginPath();
      ctx.moveTo(toSX(first.x), toSY(first.y));
      ctx.lineTo(toSX(last.x), toSY(last.y));
      ctx.stroke();
    }
    ctx.restore();
  }

  // Diagnostic 2: Predicted Trajectory Path
  if (opts.showTrajectory !== false && (trace.predicted || []).length > 1) {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(toSX(trace.predicted[0].x), toSY(trace.predicted[0].y));
    for (let i = 1; i < trace.predicted.length; i++) {
      ctx.lineTo(toSX(trace.predicted[i].x), toSY(trace.predicted[i].y));
    }
    ctx.stroke();
    ctx.restore();
  }

  // Source Boss Anchor & Socket
  const sx = toSX(rec.TRAJECTORY.sourceWorldPos.x);
  const sy = toSY(rec.TRAJECTORY.sourceWorldPos.y);
  ctx.save();
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#d4a938';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(sx, sy, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f3e5b5';
  ctx.font = '700 9px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(rec.BOSS_ID.toUpperCase(), sx, sy - 16);
  ctx.restore();

  // Target Hurtbox Anchor (Happi)
  const tx = toSX(frame.targetX);
  const ty = toSY(frame.targetY);
  if (opts.showHitboxes !== false) {
    ctx.save();
    ctx.strokeStyle = '#22c55e';
    ctx.fillStyle = 'rgba(34, 197, 94, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(tx, ty, Math.max(8, 15 * scale), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#86efac';
    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('HURTBOX', tx, ty + Math.max(18, 22 * scale));
    ctx.restore();
  }

  // Tether / Chain / Arc for ELASTIC, Brinebeard hook/anchor, or LIGHTNING
  const fx = toSX(frame.x);
  const fy = toSY(frame.y);
  if (rec.MATERIAL_GRAMMAR === 'ELASTIC' || rec.EFFECT_KIND.includes('hook') || rec.EFFECT_KIND.includes('anchor') || rec.MATERIAL_GRAMMAR === 'LIGHTNING') {
    drawMaterialTetherArc(ctx, sx, sy, fx, fy, rec.MATERIAL_GRAMMAR, frame.tick);
  }

  // Anticipation Cue during early ticks
  if (frame.offset < 10) {
    drawMaterialAnticipationCue(ctx, sx, sy, rec.MATERIAL_GRAMMAR, frame.offset / 10, frame.tick, 22);
  }

  // Live Calibrated HD-ASCII Projectile (vs Legacy Balloon when Before/After Compare is toggled)
  const gram = MATERIAL_GRAMMARS[rec.MATERIAL_GRAMMAR] || MATERIAL_GRAMMARS.METAL;
  if (opts.compareLegacy) {
    drawLegacyBalloonFireballPreview(ctx, fx, fy - 24, 62, 54);
    ctx.fillStyle = '#fda4af';
    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('BEFORE (BALLOON)', fx, fy - 58);
  }
  drawHdAsciiProjectile(ctx, {
    x: fx,
    y: fy,
    angle: frame.angle,
    radius: Math.max(10, Math.min(24, rec.COLLISION_GEOMETRY.radius * scale)),
    owner: 'boss',
    element: gram.element,
    dropComboKey: rec.MATERIAL_GRAMMAR === 'FIRE' || rec.MATERIAL_GRAMMAR === 'METEOR' ? 'FIRE'
      : rec.MATERIAL_GRAMMAR === 'ICE' ? 'ICE'
      : rec.MATERIAL_GRAMMAR === 'LIGHTNING' ? 'LIGHTNING'
      : rec.MATERIAL_GRAMMAR === 'POISON' ? 'POISON'
      : rec.MATERIAL_GRAMMAR === 'VOID' ? 'VOID'
      : rec.MATERIAL_GRAMMAR === 'WIND' ? 'WIND'
      : null,
    lifeFrames: frame.offset,
  }, frame.tick);

  // Swept Hitbox Circle Overlay
  if (opts.showHitboxes !== false) {
    ctx.save();
    ctx.strokeStyle = frame.hit ? '#facc15' : '#38bdf8';
    ctx.lineWidth = frame.hit ? 2.2 : 1.4;
    ctx.beginPath(); ctx.arc(fx, fy, Math.max(8, frame.radius * scale), 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // Impact & Damage Events Overlay
  if (opts.showDamage !== false) {
    for (const ev of rec.IMPACT_EVENTS || []) {
      if (frame.tick >= ev.tick && frame.tick <= ev.tick + 24) {
        drawMaterialImpactBurst(ctx, toSX(ev.x), toSY(ev.y), rec.MATERIAL_GRAMMAR, (frame.tick - ev.tick) / 24, frame.tick, Math.max(18, 28 * scale));
      }
    }
    for (const d of rec.DAMAGE_EVENTS || []) {
      if (frame.tick >= d.tick && frame.tick <= d.tick + 30) {
        const rise = (frame.tick - d.tick) * 0.6;
        ctx.save();
        ctx.fillStyle = d.ohk ? '#fb7185' : '#fde047';
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`HIT ${d.ohk ? 'OHK' : `${d.damageMult.toFixed(2)}x`}`, toSX(frame.x), toSY(frame.y) - 22 - rise);
        ctx.restore();
      }
    }
  }

  // Minimal corner frame telemetry
  ctx.save();
  ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
  ctx.font = '600 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`${rec.ATTACK_ID} · ${rec.MATERIAL_GRAMMAR} · ${frame.stage} · F${fIdx}/${Math.max(0, frames.length - 1)}`, 12, 16);
  ctx.textAlign = 'right';
  ctx.fillStyle = trace.metrics?.gatesPassed ? '#4ade80' : '#fb7185';
  ctx.fillText(`ERR ${trace.metrics?.trajectoryErrorPx ?? 0}px · COV ${trace.metrics?.telegraphCoveragePct ?? 0}%`, W - 12, 16);
  ctx.restore();
  return true;
}
