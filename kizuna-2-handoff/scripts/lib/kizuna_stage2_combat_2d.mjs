/**
 * KIZUNA STAGE-2 17-BOSS COMBAT CHOREOGRAPHER (2D CANVAS + ASCII PROJECTILES & TELEGRAPHS)
 *
 * Pure ES module loaded by KIZUNA_CREATOR_SANDBOX.html for all 17 Stage-2 bosses:
 *   hollowwarden, honeybear, wobble, librarian, gargantua, dreadnot, starweaver,
 *   bananqueen, timeoracle, sugarplum, thorndjinn, leviathan, indie, sora, pip, pop, porkking
 *
 * Strictly enforces Pipeline v4 Z-Order & Combat Clarity Rules:
 *   - Layer 2 (FLOOR_TELEGRAPH): drawn strictly UNDER boss body (Layer 6) and @ PLAYER (Layer 15)
 *   - Layer 4 (REAR) & Layer 9 (FRONT): thematic ambient aura/companions without cluttering silhouette
 *   - Layer 12 (ACTIVE_PROJECTILES_AND_EFFECTS): authentic Excel projectiles, summons, trails, shadows
 *   - Explicit EXCEL_SLOT_TBD stub handling for Hollow Warden (A01-A07), Pork King (A01-A07), and Indie Jones (A06)
 */

export const STAGE2_BOSS_THEMES = {
  hollowwarden: { primary: '#94a3b8', glow: '#38bdf8', accent: '#f1f5f9', dark: '#1e293b', stubAll: true },
  honeybear:    { primary: '#f59e0b', glow: '#facc15', accent: '#dc2626', dark: '#78350f' },
  wobble:       { primary: '#38bdf8', glow: '#facc15', accent: '#a855f7', dark: '#1e3a5f' },
  librarian:    { primary: '#818cf8', glow: '#38bdf8', accent: '#fef3c7', dark: '#312e81' },
  gargantua:    { primary: '#94a3b8', glow: '#f97316', accent: '#fde047', dark: '#334155' },
  dreadnot:     { primary: '#38bdf8', glow: '#ef4444', accent: '#f59e0b', dark: '#1e293b' },
  starweaver:   { primary: '#fde047', glow: '#a855f7', accent: '#ffffff', dark: '#1e1b4b' },
  bananqueen:   { primary: '#eab308', glow: '#facc15', accent: '#fef08a', dark: '#5a1e2e' },
  timeoracle:   { primary: '#f59e0b', glow: '#38bdf8', accent: '#fef3c7', dark: '#1e1b4b' },
  sugarplum:    { primary: '#c084fc', glow: '#f5d0fe', accent: '#fbcfe8', dark: '#3b244e' },
  thorndjinn:   { primary: '#4ade80', glow: '#fde047', accent: '#8fa382', dark: '#1b221c' },
  leviathan:    { primary: '#06b6d4', glow: '#67e8f9', accent: '#be123c', dark: '#0c2834' },
  indie:        { primary: '#d97706', glow: '#facc15', accent: '#a855f7', dark: '#451a03', stubSet: new Set(['A06']) },
  sora:         { primary: '#3b82f6', glow: '#facc15', accent: '#ef4444', dark: '#1e1b4b' },
  pip:          { primary: '#fde68a', glow: '#fef08a', accent: '#ffffff', dark: '#78582c' },
  pop:          { primary: '#c084fc', glow: '#9333ea', accent: '#f5d0fe', dark: '#150d1e' },
  porkking:     { primary: '#ef4444', glow: '#facc15', accent: '#fda4af', dark: '#450a0a', stubAll: true }
};

export function isStage2BossId(id) {
  return Boolean(id && Object.prototype.hasOwnProperty.call(STAGE2_BOSS_THEMES, id));
}

export function isStage2StubAttack(bossId, atkId) {
  const th = STAGE2_BOSS_THEMES[bossId];
  if (!th) return false;
  if (th.stubAll) return true;
  return Boolean(th.stubSet && th.stubSet.has(atkId));
}

export function getStage2TickIntervalMs(bossId, atkId, fi) {
  if (isStage2StubAttack(bossId, atkId)) return 240;
  if (atkId === 'A07') {
    if (fi >= 1 && fi <= 9) return 520; // ~4.7s fair OHK windup telegraph
    if (fi >= 10 && fi <= 13) return 115;
    return 180;
  }
  if (bossId === 'honeybear') {
    if (atkId === 'A01' && fi >= 6 && fi <= 14) return 145;
    if (atkId === 'A02' && fi >= 7 && fi <= 15) return 135;
    if (atkId === 'A03' && fi >= 1 && fi <= 6) return 195;
    if ((atkId === 'A04' || atkId === 'A05') && fi >= 1 && fi <= 7) return 210;
    if (atkId === 'A06' && fi >= 3 && fi <= 13) return 210;
  }
  if (bossId === 'dreadnot' && (atkId === 'A02' || atkId === 'A04') && fi >= 1 && fi <= 7) return 520;
  if (bossId === 'wobble' && atkId === 'A06' && fi >= 2 && fi <= 13) return 260;
  if (bossId === 'leviathan' && (atkId === 'A05' || atkId === 'A06') && fi >= 2 && fi <= 12) return 280;
  if (bossId === 'starweaver' && atkId === 'A05' && fi >= 4 && fi <= 13) return 300;
  if (bossId === 'timeoracle' && atkId === 'A06' && fi >= 4 && fi <= 13) return 280;
  if (fi >= 1 && fi <= 6) return 185;
  return 155;
}

function getAim(g) {
  const dx = (g.playerX - g.groundOriginX);
  const dy = (g.playerY - g.groundOriginY);
  const len = Math.max(40, Math.hypot(dx, dy));
  const ux = dx / len;
  const uy = dy / len;
  return { dx, dy, len, ux, uy, nx: -uy, ny: ux, ang: Math.atan2(dy, dx) };
}

function drawFloorRing(ctx, x, y, r, color, fillAlpha = 0.14, progress = 1, dashed = false) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.56, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.globalAlpha = fillAlpha;
  ctx.fill();
  ctx.globalAlpha = 0.78;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.0;
  if (dashed) ctx.setLineDash([7, 5]);
  ctx.stroke();
  ctx.setLineDash([]);
  if (progress > 0 && progress < 1) {
    ctx.beginPath();
    ctx.ellipse(x, y, r * progress, r * 0.56 * progress, 0, 0, Math.PI * 2);
    ctx.globalAlpha = 0.24;
    ctx.fill();
  }
  ctx.restore();
}

function drawFloorLane(ctx, x0, y0, ang, len, halfW, color, progress = 0.5, isOhk = false) {
  ctx.save();
  ctx.translate(x0, y0);
  ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.globalAlpha = isOhk ? 0.16 : 0.12;
  ctx.fillRect(0, -halfW, len, halfW * 2);
  ctx.globalAlpha = isOhk ? 0.34 : 0.26;
  ctx.fillRect(0, -halfW * progress, len, halfW * 2 * progress);
  ctx.globalAlpha = 0.86;
  ctx.strokeStyle = color;
  ctx.lineWidth = isOhk ? 2.4 : 1.8;
  ctx.setLineDash(isOhk ? [10, 5] : [6, 5]);
  ctx.strokeRect(0, -halfW, len, halfW * 2);
  ctx.setLineDash([]);
  ctx.restore();
}

function drawAsciiToken(ctx, x, y, glyph, color, coreColor, sizePx, rot = 0, glowOn = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  if (glowOn) {
    ctx.shadowColor = color;
    ctx.shadowBlur = Math.max(6, sizePx * 0.55);
  }
  ctx.font = `900 ${Math.round(sizePx)}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(glyph, 0, 0);
  ctx.shadowBlur = 0;
  ctx.fillStyle = coreColor || '#ffffff';
  ctx.font = `700 ${Math.round(sizePx * 0.62)}px "JetBrains Mono", monospace`;
  ctx.fillText(glyph, 0, 0);
  ctx.restore();
}

function drawGroundShadow(ctx, x, y, rx, ry, color = '#020617') {
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.42;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function seededRand(seed) {
  let s = (Math.floor(seed) || 1) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function getHoneyDrumCircles(ox, oy, scaleMul, canvasW, canvasH, seed) {
  const s = scaleMul || 1;
  const rnd = seededRand(1337 + (seed || 0) * 97);
  const w = Math.max(400, canvasW || 1100);
  const h = Math.max(300, canvasH || 620);
  const padX = 110 * s;
  const padY = 95 * s;
  const circles = [{ x: ox, y: oy, r: 112 * s, isSelf: true }];
  for (let i = 0; i < 3; i++) {
    let bestX = ox + (i - 1) * 185 * s;
    let bestY = oy + (i === 1 ? -95 : 85) * s;
    for (let attempt = 0; attempt < 18; attempt++) {
      const cx = padX + rnd() * Math.max(80, w - padX * 2);
      const cy = padY + rnd() * Math.max(80, h - padY * 2);
      const tooClose = circles.some((c) => Math.hypot(cx - c.x, cy - c.y) < (c.r + 74 * s) * 0.92);
      if (!tooClose) {
        bestX = cx;
        bestY = cy;
        break;
      }
    }
    circles.push({ x: bestX, y: bestY, r: 74 * s, isSelf: false });
  }
  return circles;
}

function spawnHoneyBeeTriangleSwarm(sbState, originX, originY, nowMs, sourceTag) {
  if (!sbState) return null;
  if (!Array.isArray(sbState.honeyBeeSwarms)) sbState.honeyBeeSwarms = [];
  const activeCount = sbState.honeyBeeSwarms.filter((sw) => sw.expiresAt > nowMs && sw.bees.some((b) => b.alive)).length;
  if (activeCount >= 3) return null;
  const swarm = {
    id: `swarm_${Math.round(nowMs)}_${Math.random().toString(36).slice(2, 6)}`,
    source: sourceTag || 'HONEY',
    cx: originX,
    cy: originY,
    spawnedAt: nowMs,
    lastTickAt: nowMs,
    expiresAt: nowMs + 5000,
    lastStingAt: 0,
    rotPhase: Math.random() * Math.PI * 2,
    bees: [0, 1, 2].map((idx) => ({
      id: `bee_${idx}`,
      slot: idx,
      alive: true,
      hp: 1,
      x: originX,
      y: originY
    }))
  };
  sbState.honeyBeeSwarms.push(swarm);
  return swarm;
}

export function swatHoneyBeeAtPoint(sbState, px, py, scaleMul = 1, nowMs = performance.now()) {
  if (!sbState || !Array.isArray(sbState.honeyBeeSwarms)) return false;
  const hitR = 26 * (scaleMul || 1);
  let hitBee = null;
  let bestDist = hitR;
  for (const sw of sbState.honeyBeeSwarms) {
    if (sw.expiresAt <= nowMs) continue;
    for (const bee of sw.bees) {
      if (!bee.alive) continue;
      const d = Math.hypot(px - bee.x, py - bee.y);
      if (d <= bestDist) {
        bestDist = d;
        hitBee = bee;
      }
    }
  }
  if (!hitBee) return false;
  hitBee.alive = false;
  if (!Array.isArray(sbState.honeySwatFX)) sbState.honeySwatFX = [];
  sbState.honeySwatFX.push({ x: hitBee.x, y: hitBee.y, createdAt: nowMs, expiresAt: nowMs + 650, label: 'SWAT! -1 BEE' });
  sbState.honeyBeeSwarms = sbState.honeyBeeSwarms.filter((sw) => sw.expiresAt > nowMs && sw.bees.some((b) => b.alive));
  return true;
}

export function swatNearestHoneyBee(sbState, playerX, playerY, scaleMul = 1, nowMs = performance.now()) {
  if (!sbState || !Array.isArray(sbState.honeyBeeSwarms)) return false;
  const reachR = 115 * (scaleMul || 1);
  let hitBee = null;
  let bestDist = reachR;
  for (const sw of sbState.honeyBeeSwarms) {
    if (sw.expiresAt <= nowMs) continue;
    for (const bee of sw.bees) {
      if (!bee.alive) continue;
      const d = Math.hypot(playerX - bee.x, playerY - bee.y);
      if (d <= bestDist) {
        bestDist = d;
        hitBee = bee;
      }
    }
  }
  if (!hitBee) return false;
  hitBee.alive = false;
  if (!Array.isArray(sbState.honeySwatFX)) sbState.honeySwatFX = [];
  sbState.honeySwatFX.push({ x: hitBee.x, y: hitBee.y, createdAt: nowMs, expiresAt: nowMs + 650, label: 'SWAT! -1 BEE' });
  sbState.honeyBeeSwarms = sbState.honeyBeeSwarms.filter((sw) => sw.expiresAt > nowMs && sw.bees.some((b) => b.alive));
  return true;
}

function updateHoneyBearState(atkId, fi, g, sbState) {
  if (!sbState) return;
  const nowMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  const s = g.scaleMul || 1;
  const ox = g.groundOriginX;
  const oy = g.groundOriginY;
  const px = g.walkPlayerX ?? g.playerX;
  const py = g.walkPlayerY ?? g.playerY;
  const aim = getAim(g);
  const castSeed = sbState.honeyBearCastSeed || 0;

  if (!Array.isArray(sbState.honeyPuddles)) sbState.honeyPuddles = [];
  if (!Array.isArray(sbState.honeyBeeSwarms)) sbState.honeyBeeSwarms = [];
  if (!Array.isArray(sbState.honeySwatFX)) sbState.honeySwatFX = [];
  if (!Array.isArray(sbState.honeyDrumZones)) sbState.honeyDrumZones = [];

  sbState.honeyPuddles = sbState.honeyPuddles.filter((p) => p.expiresAt > nowMs);
  sbState.honeyBeeSwarms = sbState.honeyBeeSwarms.filter((sw) => sw.expiresAt > nowMs && sw.bees.some((b) => b.alive));
  sbState.honeySwatFX = sbState.honeySwatFX.filter((fx) => fx.expiresAt > nowMs);
  sbState.honeyDrumZones = sbState.honeyDrumZones.filter((dz) => dz.expiresAt > nowMs);

  // Attack-specific cast triggers (debounced per castSeed + attack)
  if (atkId === 'A03' && fi >= 7 && fi <= 11) {
    const dx = px - ox;
    const dy = py - oy;
    const dist = Math.hypot(dx, dy);
    const dot = dist > 1 ? ((dx / dist) * aim.ux + (dy / dist) * aim.uy) : 1;
    if (dist <= 168 * s && dot >= 0.42) {
      if ((sbState.playerHoneyedUntilMs || 0) <= nowMs) {
        sbState.playerHoneyedTotalDmg = 0;
      }
      sbState.playerHoneyedUntilMs = nowMs + 2000;
      sbState.playerHoneySlowUntilMs = Math.max(sbState.playerHoneySlowUntilMs || 0, nowMs + 2000);
      sbState.playerHoneyedTotalDmg = 25;
      sbState.playerHoneyMsg = 'HONEYED! (-25% OVER 2.0s + SLOW)';
      sbState.playerHoneyMsgUntilMs = nowMs + 2000;
    }
  } else if (atkId === 'A04' && fi >= 8) {
    const key = `A04_${castSeed}`;
    if (sbState.honeyBearLastCastKey !== key) {
      sbState.honeyBearLastCastKey = key;
      const puddle = {
        id: key,
        source: 'A04',
        x: ox,
        y: oy,
        r: 124 * s,
        spawnedAt: nowMs,
        expiresAt: nowMs + 5000,
        swarmCooldownUntil: 0
      };
      sbState.honeyPuddles.push(puddle);
    }
  } else if (atkId === 'A05' && fi >= 10) {
    const key = `A05_${castSeed}`;
    if (sbState.honeyBearLastCastKey !== key) {
      sbState.honeyBearLastCastKey = key;
      const tx = g.playerX;
      const ty = g.playerY;
      const puddle = {
        id: key,
        source: 'A05',
        x: tx,
        y: ty,
        r: 84 * s,
        spawnedAt: nowMs,
        expiresAt: nowMs + 5000,
        swarmCooldownUntil: nowMs + 1500
      };
      sbState.honeyPuddles.push(puddle);
      if (Math.hypot(px - tx, py - ty) <= 92 * s) {
        sbState.playerHoneySlowUntilMs = Math.max(sbState.playerHoneySlowUntilMs || 0, nowMs + 2200);
        sbState.playerHoneyMsg = 'HONEYED POT HIT! 3 BEES SPAWNED';
        sbState.playerHoneyMsgUntilMs = nowMs + 2200;
        spawnHoneyBeeTriangleSwarm(sbState, tx + 24 * s, ty - 22 * s, nowMs, 'A05');
      }
    }
  } else if (atkId === 'A06' && fi >= 7) {
    const key = `A06_${castSeed}`;
    if (sbState.honeyBearLastCastKey !== key) {
      sbState.honeyBearLastCastKey = key;
      const circles = getHoneyDrumCircles(ox, oy, s, g.canvasW, g.canvasH, castSeed);
      sbState.honeyDrumZones = circles.map((c, idx) => ({
        ...c,
        id: `${key}_${idx}`,
        spawnedAt: nowMs,
        expiresAt: nowMs + 1650
      }));
      const inDrum = circles.some((c) => Math.hypot(px - c.x, py - c.y) <= c.r);
      if (inDrum) {
        sbState.playerHoneySlowUntilMs = Math.max(sbState.playerHoneySlowUntilMs || 0, nowMs + 1800);
        sbState.playerHoneyMsg = 'TUMMY DRUM SLOW (-4 LOW DMG)';
        sbState.playerHoneyMsgUntilMs = nowMs + 1800;
      }
    }
  }

  // Persistent puddle walk-in slow + Bee Swarm trigger (consistent between A04 & A05!)
  for (const puddle of sbState.honeyPuddles) {
    const inPuddle = Math.hypot(px - puddle.x, py - puddle.y) <= puddle.r;
    if (inPuddle) {
      sbState.playerHoneySlowUntilMs = Math.max(sbState.playerHoneySlowUntilMs || 0, nowMs + 900);
      if (nowMs >= (puddle.swarmCooldownUntil || 0)) {
        puddle.swarmCooldownUntil = nowMs + 3200;
        spawnHoneyBeeTriangleSwarm(sbState, puddle.x + 28 * s, puddle.y - 26 * s, nowMs, puddle.source);
      }
    }
  }

  // Update interactive 3-bee triangle swarms (slow chase + collision damage + triangle formation)
  for (const sw of sbState.honeyBeeSwarms) {
    const dtSec = Math.min(0.18, Math.max(0.016, (nowMs - (sw.lastTickAt || nowMs)) / 1000));
    sw.lastTickAt = nowMs;
    const dx = px - sw.cx;
    const dy = (py - 16 * s) - sw.cy;
    const dist = Math.hypot(dx, dy);
    if (dist > 4 * s) {
      const chaseSpd = 66 * s; // Slow, fair bee chase speed
      const step = Math.min(dist, chaseSpd * dtSec);
      sw.cx += (dx / dist) * step;
      sw.cy += (dy / dist) * step;
    }
    sw.rotPhase = (sw.rotPhase || 0) + dtSec * 2.1;
    const triR = 20 * s;
    let touched = false;
    for (const bee of sw.bees) {
      if (!bee.alive) continue;
      const ba = sw.rotPhase + (bee.slot * Math.PI * 2) / 3;
      bee.x = sw.cx + Math.cos(ba) * triR;
      bee.y = sw.cy + Math.sin(ba) * triR * 0.72;
      if (Math.hypot(px - bee.x, (py - 16 * s) - bee.y) <= 22 * s) {
        touched = true;
      }
    }
    if (touched && nowMs - (sw.lastStingAt || 0) >= 850) {
      sw.lastStingAt = nowMs;
      sbState.playerHoneyMsg = 'BEE STING! (CLICK BEE FOR 1-HIT KILL)';
      sbState.playerHoneyMsgUntilMs = nowMs + 1400;
    }
  }
}

/* ============================================================================
 * 1. LAYER 2 — FLOOR TELEGRAPHS & AMBIENT FLOOR GLOW (STRICTLY UNDER BOSS/PLAYER)
 * ============================================================================ */
export function drawStage2FloorLayer(ctx, bossId, atkId, fi, g, opts = {}) {
  const th = STAGE2_BOSS_THEMES[bossId];
  if (!th) return;
  const s = g.scaleMul || 1;
  const ox = g.groundOriginX;
  const oy = g.groundOriginY;
  const aim = getAim(g);
  const wProg = Math.min(1, Math.max(0.08, fi / 7));

  // Subtle ambient ground aura beneath feet
  ctx.save();
  const grd = ctx.createRadialGradient(ox, oy, 8 * s, ox, oy, 74 * s);
  grd.addColorStop(0, `${th.glow}38`);
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grd;
  ctx.beginPath();
  ctx.ellipse(ox, oy, 76 * s, 38 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (isStage2StubAttack(bossId, atkId)) {
    drawFloorRing(ctx, ox, oy, 64 * s, '#64748b', 0.08, 1, true);
    return;
  }

  if (fi === 0) return;

  // OHK A07 telegraphs (F01-F09 clear long warning, tailored per boss!)
  if (atkId === 'A07') {
    const ohkP = Math.min(1, fi / 9);
    if (bossId === 'timeoracle') {
      // Giant Floor Clock Face with Black Minute & Hour Hands!
      const R = 175 * s;
      drawFloorRing(ctx, ox, oy, R, '#f59e0b', 0.14, ohkP, false);
      ctx.save();
      ctx.strokeStyle = 'rgba(254, 243, 199, 0.55)';
      ctx.lineWidth = 1.5 * s;
      for (let h = 0; h < 12; h++) {
        const a = (h / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(ox + Math.cos(a) * R * 0.86, oy + Math.sin(a) * R * 0.56 * 0.86);
        ctx.lineTo(ox + Math.cos(a) * R * 0.98, oy + Math.sin(a) * R * 0.56 * 0.98);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }
    if (bossId === 'starweaver' || bossId === 'pip' || bossId === 'pop') {
      drawFloorRing(ctx, ox, oy, (bossId === 'starweaver' ? 145 : 130) * s, '#ef4444', 0.18, ohkP, false);
      return;
    }
    if (bossId === 'leviathan') {
      // Chasing Jaws Water Pool under player
      drawFloorRing(ctx, g.playerX, g.playerY, 74 * s, '#06b6d4', 0.24, ohkP, false);
      drawFloorRing(ctx, g.playerX, g.playerY, 78 * s, '#ef4444', 0.08, ohkP, true);
      return;
    }
    if (bossId === 'dreadnot') {
      // Proximity Mine Drop Circle (10s hazard)
      const mx = ox + aim.ux * Math.min(210 * s, aim.len * 0.85);
      const my = oy + aim.uy * Math.min(210 * s, aim.len * 0.85);
      drawFloorRing(ctx, mx, my, 52 * s, '#ef4444', 0.18, ohkP, true);
      return;
    }
    if (fi <= 10) {
      const ohkLen = Math.max(300 * s, aim.len + 70 * s);
      drawFloorLane(ctx, ox, oy, aim.ang, ohkLen, 18 * s, '#ef4444', ohkP, true);
    }
    return;
  }

  const sbState = opts?.sandboxState || g.sandboxState || null;
  if (bossId === 'honeybear') {
    updateHoneyBearState(atkId, fi, g, sbState);
  }

  // Boss-specific authentic Excel Layer-2 floor telegraphs (A01-A06)
  if (bossId === 'honeybear') {
    const nowMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    // Persistent 5.0s Honey Puddles (A04 wide nova + A05 overhead throw splatter) strictly on Layer 2!
    if (sbState && Array.isArray(sbState.honeyPuddles)) {
      for (const puddle of sbState.honeyPuddles) {
        const remSec = Math.max(0, (puddle.expiresAt - nowMs) / 1000);
        drawFloorRing(ctx, puddle.x, puddle.y, puddle.r, '#f59e0b', 0.24, 1, false);
        ctx.save();
        ctx.font = `800 ${Math.round(10.5 * s)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.fillText(`HONEY PUDDLE (SLOW + BEES) · ${remSec.toFixed(1)}s`, puddle.x, puddle.y + puddle.r * 0.44);
        ctx.restore();
      }
    }
    if (atkId === 'A01') {
      // Ursa Fury Swipes: forward dash lane + 3 staggered hammer swipe arc guides
      drawFloorLane(ctx, ox, oy, aim.ang, 235 * s, 40 * s, '#f59e0b', wProg);
      for (let sw = 0; sw < 3; sw++) {
        const dDist = (72 + sw * 66) * s;
        drawFloorRing(ctx, ox + aim.ux * dDist, oy + aim.uy * dDist, 36 * s, '#fde047', 0.14, wProg, true);
      }
    } else if (atkId === 'A02') {
      // Rolling Honey Jar: straight bowling lane + end scatter ring
      drawFloorLane(ctx, ox, oy, aim.ang, 310 * s, 26 * s, '#facc15', wProg);
      drawFloorRing(ctx, ox + aim.ux * 310 * s, oy + aim.uy * 310 * s, 42 * s, '#f59e0b', 0.16, wProg);
    } else if (atkId === 'A03') {
      // Honeypot Slowswipe: wide golden melee cleave warning
      drawFloorLane(ctx, ox, oy, aim.ang, 168 * s, 44 * s, '#fde047', wProg);
    } else if (atkId === 'A04') {
      // Honey Nova + Bee Swarm: smaller wide nova puddle (124*s, 5s slow + triggers 3-bee triangle swarm)
      drawFloorRing(ctx, ox, oy, 124 * s, '#f59e0b', 0.20, wProg, false);
    } else if (atkId === 'A05') {
      // Overhead Honey Pot Throw: telegraphed AoE circle at target -> 5s puddle + 3-bee swarm
      drawFloorRing(ctx, g.playerX, g.playerY, 84 * s, '#f59e0b', 0.22, wProg, false);
    } else if (atkId === 'A06') {
      // Tummy Drum Shockwave: Bear self-circle + 3 randomized arena shockwave circles
      const seed = sbState ? (sbState.honeyBearCastSeed || 0) : 0;
      const circles = getHoneyDrumCircles(ox, oy, s, g.canvasW, g.canvasH, seed);
      for (const c of circles) {
        drawFloorRing(ctx, c.x, c.y, c.r, c.isSelf ? '#facc15' : '#f59e0b', c.isSelf ? 0.18 : 0.14, wProg, !c.isSelf);
      }
    }
  } else if (bossId === 'wobble') {
    if (atkId === 'A01' || atkId === 'A03') drawFloorLane(ctx, ox, oy, aim.ang, atkId === 'A03' ? 270 * s : 145 * s, 32 * s, '#38bdf8', wProg);
    else if (atkId === 'A02' || atkId === 'A04') drawFloorRing(ctx, ox, oy, 140 * s, '#38bdf8', 0.18, wProg);
    else if (atkId === 'A05') drawFloorRing(ctx, g.playerX, g.playerY, 44 * s, '#a855f7', 0.20, wProg, true);
    else if (atkId === 'A06') {
      const pairs = fi < 6 ? 2 : (fi < 10 ? 4 : 6);
      for (let i = 0; i < pairs; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        drawFloorRing(ctx, ox + Math.cos(a) * 128 * s, oy + Math.sin(a) * 76 * s, 52 * s, '#60a5fa', 0.18, wProg);
      }
    }
  } else if (bossId === 'librarian') {
    if (atkId === 'A01' || atkId === 'A06') drawFloorLane(ctx, ox, oy, aim.ang, atkId === 'A06' ? 170 * s : 280 * s, 26 * s, '#818cf8', wProg);
    else if (atkId === 'A02' || atkId === 'A03') drawFloorRing(ctx, g.playerX, g.playerY, 96 * s, atkId === 'A03' ? '#38bdf8' : '#fef3c7', 0.16, wProg);
    else if (atkId === 'A04') drawFloorRing(ctx, g.playerX, g.playerY, 76 * s, '#f59e0b', 0.18, wProg);
    else if (atkId === 'A05') {
      // SHHH! Giant Silence Zone
      drawFloorRing(ctx, g.playerX, g.playerY, 132 * s, '#a855f7', 0.22, wProg, true);
      ctx.save();
      ctx.font = `800 ${Math.round(13 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#e9d5ff';
      ctx.textAlign = 'center';
      ctx.fillText('SHHH! SILENCED (DROP-SKILLS ONLY)', g.playerX, g.playerY + 4 * s);
      ctx.restore();
    }
  } else if (bossId === 'gargantua') {
    if (atkId === 'A01') drawFloorLane(ctx, ox, oy, aim.ang, 340 * s, 32 * s, '#f97316', wProg);
    else if (atkId === 'A02') {
      drawFloorRing(ctx, g.playerX, g.playerY, 58 * s, '#f97316', 0.20, wProg);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        drawFloorRing(ctx, g.playerX + Math.cos(a) * 74 * s, g.playerY + Math.sin(a) * 44 * s, 32 * s, '#fde047', 0.14, wProg);
      }
    } else if (atkId === 'A03' || atkId === 'A04' || atkId === 'A05') {
      drawFloorLane(ctx, ox, oy, aim.ang, atkId === 'A05' ? 250 * s : 165 * s, 38 * s, '#f97316', wProg);
    } else if (atkId === 'A06') drawFloorRing(ctx, ox, oy, 165 * s, '#ef4444', 0.18, wProg);
  } else if (bossId === 'dreadnot') {
    if (atkId === 'A01' || atkId === 'A02') drawFloorLane(ctx, ox, oy, aim.ang, 320 * s, atkId === 'A02' ? 36 * s : 18 * s, '#38bdf8', wProg);
    else if (atkId === 'A03' || atkId === 'A04') drawFloorLane(ctx, ox, oy, aim.ang, 350 * s, atkId === 'A04' ? 32 * s : 12 * s, '#ef4444', wProg);
    else if (atkId === 'A05') {
      [-1, 0, 1].forEach((k) => {
        drawFloorRing(ctx, g.playerX + k * 84 * s, g.playerY + (k === 0 ? -18 : 22) * s, 54 * s, '#f59e0b', 0.20, wProg);
      });
    } else if (atkId === 'A06') drawFloorRing(ctx, g.playerX, g.playerY, 92 * s, '#ef4444', 0.14, wProg, true);
  } else if (bossId === 'starweaver') {
    if (atkId === 'A01' || atkId === 'A03') drawFloorLane(ctx, ox, oy, aim.ang, 320 * s, 22 * s, '#fde047', wProg);
    else if (atkId === 'A02') drawFloorRing(ctx, g.playerX, g.playerY, 94 * s, '#fde047', 0.14, wProg);
    else if (atkId === 'A04') {
      // Constellation floor hazard lines
      const pts = [
        [ox + aim.ux * 95 * s - aim.nx * 70 * s, oy + aim.uy * 95 * s - aim.ny * 70 * s],
        [ox + aim.ux * 190 * s + aim.nx * 65 * s, oy + aim.uy * 190 * s + aim.ny * 65 * s],
        [ox + aim.ux * 255 * s - aim.nx * 55 * s, oy + aim.uy * 255 * s - aim.ny * 55 * s],
        [ox + aim.ux * 145 * s + aim.nx * 95 * s, oy + aim.uy * 145 * s + aim.ny * 95 * s]
      ];
      ctx.save();
      ctx.strokeStyle = fi >= 7 ? '#fde047' : 'rgba(253, 224, 71, 0.45)';
      ctx.lineWidth = (fi >= 7 ? 3.2 : 1.6) * s;
      ctx.beginPath();
      pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    } else if (atkId === 'A05') {
      drawFloorRing(ctx, ox, oy, 170 * s, '#fde047', 0.12, wProg, true);
      const rotBase = (fi / 16) * Math.PI * 2;
      for (let i = 0; i < 3; i++) drawFloorLane(ctx, ox, oy, rotBase + (i * Math.PI * 2) / 3, 210 * s, 14 * s, '#fde047', wProg);
    } else if (atkId === 'A06') drawFloorRing(ctx, g.playerX, g.playerY, 118 * s, '#a855f7', 0.22, wProg);
  } else if (bossId === 'bananqueen') {
    if (atkId === 'A01' || atkId === 'A03') drawFloorLane(ctx, ox, oy, aim.ang, atkId === 'A03' ? 175 * s : 270 * s, 24 * s, '#facc15', wProg);
    else if (atkId === 'A02') drawFloorRing(ctx, g.playerX, g.playerY, 82 * s, '#facc15', 0.18, wProg);
    else if (atkId === 'A04') drawFloorRing(ctx, ox, oy, 88 * s, '#4ade80', 0.16, wProg, true);
    else if (atkId === 'A05') drawFloorRing(ctx, ox, oy, 155 * s, '#facc15', 0.16, wProg);
    else if (atkId === 'A06') {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.5;
        drawFloorRing(ctx, g.playerX + Math.cos(a) * 66 * s, g.playerY + Math.sin(a) * 40 * s, 36 * s, '#facc15', 0.18, wProg);
      }
    }
  } else if (bossId === 'timeoracle') {
    if (atkId === 'A01' || atkId === 'A02' || atkId === 'A05') drawFloorLane(ctx, ox, oy, aim.ang, 255 * s, 28 * s, '#f59e0b', wProg);
    else if (atkId === 'A03') drawFloorRing(ctx, g.playerX, g.playerY, 104 * s, '#38bdf8', 0.22, wProg);
    else if (atkId === 'A04') drawFloorRing(ctx, ox, oy, 116 * s, '#f59e0b', 0.14, wProg, true);
    else if (atkId === 'A06') {
      const dxPos = ox + aim.nx * 88 * s;
      const dyPos = oy + aim.ny * 54 * s;
      drawFloorLane(ctx, dxPos, dyPos, Math.atan2(g.playerY - dyPos, g.playerX - dxPos), 230 * s, 26 * s, '#f97316', wProg);
    }
  } else if (bossId === 'sugarplum') {
    if (atkId === 'A01' || atkId === 'A03' || atkId === 'A04') drawFloorLane(ctx, ox, oy, aim.ang, atkId === 'A04' ? 165 * s : 285 * s, atkId === 'A03' ? 30 * s : 20 * s, '#f43f5e', wProg);
    else if (atkId === 'A02') drawFloorRing(ctx, g.playerX, g.playerY, 92 * s, '#e879f9', 0.18, wProg);
    else if (atkId === 'A05') {
      [-1, 0, 1].forEach((k) => {
        const nx0 = ox + aim.nx * k * 68 * s;
        const ny0 = oy + aim.ny * k * 46 * s;
        drawFloorLane(ctx, nx0, ny0, aim.ang, 260 * s, 14 * s, '#f43f5e', wProg);
      });
    } else if (atkId === 'A06') drawFloorRing(ctx, ox, oy, 148 * s, '#fbcfe8', 0.20, wProg, true);
  } else if (bossId === 'thorndjinn') {
    if (atkId === 'A01' || atkId === 'A02') drawFloorLane(ctx, ox, oy, aim.ang, 270 * s, 24 * s, '#22c55e', wProg);
    else if (atkId === 'A03') {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.25;
        drawFloorRing(ctx, ox + Math.cos(a) * 124 * s, oy + Math.sin(a) * 74 * s, 34 * s, '#22c55e', 0.20, wProg);
      }
    } else if (atkId === 'A04') {
      // Bramble Maze with 3 clear escape gaps!
      ctx.save();
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 4 * s;
      for (let seg = 0; seg < 3; seg++) {
        const a0 = seg * ((Math.PI * 2) / 3) + 0.32;
        const a1 = a0 + ((Math.PI * 2) / 3) - 0.62;
        ctx.beginPath();
        ctx.ellipse(g.playerX, g.playerY, 96 * s, 56 * s, 0, a0, a1);
        ctx.stroke();
      }
      ctx.restore();
    } else if (atkId === 'A05') drawFloorRing(ctx, ox, oy, 160 * s, '#22c55e', 0.18, wProg);
    else if (atkId === 'A06') drawFloorRing(ctx, g.playerX, g.playerY, 92 * s, '#84cc16', 0.20, wProg);
  } else if (bossId === 'leviathan') {
    if (atkId === 'A01' || atkId === 'A05') drawFloorLane(ctx, ox, oy, aim.ang, 310 * s, 28 * s, '#06b6d4', wProg);
    else if (atkId === 'A02') {
      [-1, 0, 1].forEach((k) => {
        drawFloorRing(ctx, g.playerX + k * 74 * s, g.playerY + (k === 0 ? -24 : 24) * s, 44 * s, '#06b6d4', 0.20, wProg);
      });
    } else if (atkId === 'A03' || atkId === 'A04') drawFloorRing(ctx, ox, oy, 145 * s, '#22d3ee', 0.18, wProg);
    else if (atkId === 'A06') drawFloorRing(ctx, g.playerX, g.playerY, 64 * s, '#06b6d4', 0.24, wProg);
  } else if (bossId === 'indie') {
    if (atkId === 'A01') {
      // Saturn-Ring outer whip band (only hits the narrow outer ring!)
      drawFloorRing(ctx, ox, oy, 175 * s, '#facc15', 0.14, wProg);
      drawFloorRing(ctx, ox, oy, 130 * s, '#04070d', 0.45, 1, true);
    } else if (atkId === 'A02') drawFloorLane(ctx, ox, oy, aim.ang, 250 * s, 20 * s, '#ef4444', wProg);
    else if (atkId === 'A03') drawFloorRing(ctx, ox + aim.ux * 135 * s, oy + aim.uy * 135 * s, 82 * s, '#a855f7', 0.20, wProg);
    else if (atkId === 'A04') drawFloorRing(ctx, g.playerX, g.playerY, 54 * s, '#78350f', 0.34, wProg, true);
    else if (atkId === 'A05') drawFloorRing(ctx, g.playerX, g.playerY, 66 * s, '#22c55e', 0.18, wProg);
  } else if (bossId === 'sora') {
    if (atkId === 'A01' || atkId === 'A02' || atkId === 'A04') drawFloorLane(ctx, ox, oy, aim.ang, atkId === 'A02' ? 280 * s : 210 * s, 28 * s, '#3b82f6', wProg);
    else if (atkId === 'A03') {
      [-0.24, 0, 0.24].forEach((da) => drawFloorLane(ctx, ox, oy, aim.ang + da, 275 * s, 14 * s, '#60a5fa', wProg));
    } else if (atkId === 'A05') drawFloorRing(ctx, g.playerX, g.playerY, 82 * s, '#ef4444', 0.22, wProg);
    else if (atkId === 'A06') drawFloorRing(ctx, g.playerX, g.playerY, 96 * s, '#facc15', 0.20, wProg, true);
  } else if (bossId === 'pip' || bossId === 'pop') {
    if (atkId === 'A01' || atkId === 'A03') drawFloorRing(ctx, ox, oy, (atkId === 'A03' ? 168 : 96) * s, th.primary, 0.14, wProg, true);
    else if (atkId === 'A02') drawFloorLane(ctx, ox, oy, aim.ang, 240 * s, 34 * s, th.primary, wProg);
    else if (atkId === 'A04' || atkId === 'A05' || atkId === 'A06') drawFloorRing(ctx, ox, oy, 124 * s, th.glow, 0.14, wProg, true);
  }
  void opts;
}

/* ============================================================================
 * 2. LAYER 4 (REAR) & LAYER 9 (FRONT) — THEMATIC AMBIENT ORBITING PROPS/AURAS
 * ============================================================================ */
export function drawStage2AmbientPass(ctx, bossId, atkId, fi, g, pass, glowOn = true) {
  const th = STAGE2_BOSS_THEMES[bossId];
  if (!th) return;
  const s = g.scaleMul || 1;
  const t = performance.now() * 0.0018 + fi * 0.22;
  const cx = g.bodyCenterX;
  const cy = g.bodyCoreY;
  const isRear = pass === 'REAR';

  // Orbiting Tomes / Gears / Stars / Twin Orbs with real front/back depth sorting
  let count = 0;
  let glyph = '*';
  let radX = 76 * s;
  let radY = 26 * s;
  if (bossId === 'librarian') { count = 4; glyph = '[~]'; radX = 84 * s; }
  else if (bossId === 'starweaver') { count = 5; glyph = '✦'; radX = 90 * s; }
  else if (bossId === 'timeoracle') { count = 4; glyph = '⚙'; radX = 88 * s; }
  else if (bossId === 'pip') { count = 4; glyph = '✧'; radX = (atkId === 'A03' && fi >= 6 ? 156 : 74) * s; }
  else if (bossId === 'pop') { count = 4; glyph = '◆'; radX = (atkId === 'A03' && fi >= 6 ? 128 : 74) * s; }
  else if (bossId === 'sugarplum') { count = 4; glyph = '✧'; radX = 72 * s; }
  else if (bossId === 'hollowwarden') { count = 3; glyph = '~'; radX = 62 * s; }

  for (let i = 0; i < count; i++) {
    const a = t + (i / count) * Math.PI * 2;
    const depth = Math.sin(a);
    if ((isRear && depth >= 0) || (!isRear && depth < 0)) continue;
    const px = cx + Math.cos(a) * radX;
    const py = cy + depth * radY + Math.sin(a * 2) * 10 * s;
    drawAsciiToken(ctx, px, py, glyph, th.glow, '#ffffff', 14 * s, a * 0.5, glowOn);
  }
}

/* ============================================================================
 * 3. LAYER 12 — ACTIVE PROJECTILES, SUMMONS & EXCEL MOVE VISUALS
 * ============================================================================ */
export function drawStage2ActiveEffects(ctx, bossId, atkId, fi, g, glowOn = true) {
  const th = STAGE2_BOSS_THEMES[bossId];
  if (!th) return;
  const s = g.scaleMul || 1;
  const ox = g.groundOriginX;
  const oy = g.groundOriginY;
  // Left-handed main weapon/caster bosses emit from sockB (HAND_CAST_L); right-handed emit from sockA (WEAPON_TIP_R)
  const useLeftEmitter = bossId === 'dreadnot' || bossId === 'starweaver' || (bossId === 'librarian' && atkId !== 'A06');
  const sx = (useLeftEmitter ? g.sockB_X : g.sockA_X) ?? g.sockA_X ?? g.bodyCenterX;
  const sy = (useLeftEmitter ? g.sockB_Y : g.sockA_Y) ?? g.sockA_Y ?? g.bodyCoreY;
  const aim = getAim(g);

  // Explicit placeholder stub notice for blank Excel rows (Hollow Warden, Pork King, Indie A06)
  if (isStage2StubAttack(bossId, atkId)) {
    ctx.save();
    const bw = 310 * s;
    const bh = 38 * s;
    const bx = g.bodyCenterX - bw * 0.5;
    const by = oy + 18 * s;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.4;
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeRect(bx, by, bw, bh);
    ctx.font = `700 ${Math.round(11 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#cbd5e1';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`EXCEL_SLOT_TBD · ${bossId.toUpperCase()} ${atkId} PLACEHOLDER STUB`, g.bodyCenterX, by + bh * 0.5);
    ctx.restore();
    return;
  }

  if (fi < 6) return;
  const t = Math.min(1, Math.max(0, (fi - 6) / 7));

  const fireLinear = (glyph, color, dist, sz = 18, spin = 0, angleOff = 0, startX = sx, startY = sy) => {
    const a = aim.ang + angleOff;
    const gx = ox + Math.cos(a) * dist * t;
    const gy = oy + Math.sin(a) * dist * t;
    const px = startX + (gx - startX) * t;
    const py = startY + (gy - startY) * t - Math.sin(t * Math.PI) * 14 * s;
    drawGroundShadow(ctx, gx, gy, 11 * s, 5 * s);
    drawAsciiToken(ctx, px, py, glyph, color, '#ffffff', sz * s, a + t * spin, glowOn);
    return { px, py, gx, gy };
  };

  if (bossId === 'honeybear') {
    const sbState = g.sandboxState || null;
    const nowMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();

    const drawHoneyBearLiveHammerHitbox = (isActive, trailColor = '#facc15') => {
      if (!isActive) return;
      const headX = g.sockA_X;
      const headY = g.sockA_Y;
      const coreX = g.sockD_X ?? g.bodyCenterX;
      const coreY = g.sockD_Y ?? g.bodyCoreY;
      const gripX = typeof g.gripSockX === 'number' ? g.gripSockX : (coreX * 0.65 + headX * 0.35);
      const gripY = typeof g.gripSockY === 'number' ? g.gripSockY : (coreY * 0.65 + headY * 0.35);
      if (typeof headX !== 'number' || typeof headY !== 'number') return;

      // Outer 32% hammer-head band ONLY (keeps the handle/grip completely clean so only the heavy hammer head swipes!)
      const neckX = gripX + (headX - gripX) * 0.68;
      const neckY = gripY + (headY - gripY) * 0.68;
      const headDx = headX - gripX;
      const headDy = headY - gripY;
      const reachLen = Math.hypot(headDx, headDy);
      if (reachLen < 8 * s) return;

      const isRed = trailColor === '#ef4444';
      ctx.save();
      if (typeof g.prevSockA_X === 'number' && typeof g.prevSockA_Y === 'number') {
        const prevGripX = typeof g.prevGripSockX === 'number' ? g.prevGripSockX : gripX;
        const prevGripY = typeof g.prevGripSockY === 'number' ? g.prevGripSockY : gripY;
        const prevNeckX = prevGripX + (g.prevSockA_X - prevGripX) * 0.68;
        const prevNeckY = prevGripY + (g.prevSockA_Y - prevGripY) * 0.68;
        const delta = Math.hypot(headX - g.prevSockA_X, headY - g.prevSockA_Y);
        if (delta > 5 * s && delta < 340 * s) {
          // Outer hammer-head sweep ribbon strictly between neck and tip (never dragging back to the handle!)
          const grad = ctx.createLinearGradient(g.prevSockA_X, g.prevSockA_Y, headX, headY);
          grad.addColorStop(0.0, 'rgba(254, 240, 138, 0.05)');
          grad.addColorStop(0.55, isRed ? 'rgba(239, 68, 68, 0.34)' : 'rgba(250, 204, 21, 0.34)');
          grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.62)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(prevNeckX, prevNeckY);
          ctx.lineTo(g.prevSockA_X, g.prevSockA_Y);
          ctx.lineTo(headX, headY);
          ctx.lineTo(neckX, neckY);
          ctx.closePath();
          ctx.fill();

          // Leading curved outer hammer-tip slash streak (using 2-frame curve when available)
          if (glowOn) { ctx.shadowColor = isRed ? '#ef4444' : '#facc15'; ctx.shadowBlur = 12 * s; }
          ctx.strokeStyle = isRed ? 'rgba(254, 202, 202, 0.94)' : 'rgba(254, 249, 195, 0.95)';
          ctx.lineWidth = 4.2 * s;
          ctx.lineCap = 'round';
          ctx.beginPath();
          if (typeof g.prev2SockA_X === 'number' && typeof g.prev2SockA_Y === 'number'
            && Math.hypot(g.prevSockA_X - g.prev2SockA_X, g.prevSockA_Y - g.prev2SockA_Y) < 320 * s) {
            ctx.moveTo(g.prev2SockA_X, g.prev2SockA_Y);
            ctx.quadraticCurveTo(g.prevSockA_X, g.prevSockA_Y, headX, headY);
          } else {
            ctx.moveTo(g.prevSockA_X, g.prevSockA_Y);
            ctx.lineTo(headX, headY);
          }
          ctx.stroke();
        }
      }

      // Grounded HAMMER-HEAD-ONLY impact hitbox directly beneath the swinging outer WEAPON_TIP_R!
      const gndY = g.groundOriginY ?? (headY + 42 * s);
      const impactX = headX;
      const impactY = gndY + (headY - gripY) * 0.36;
      const headRadX = 28 * s;
      const headRadY = 16 * s;

      // Vertical drop plumb-line from the live swinging hammer head down to its floor impact ellipse
      ctx.shadowBlur = 0;
      ctx.strokeStyle = isRed ? 'rgba(248, 113, 113, 0.55)' : 'rgba(250, 204, 21, 0.55)';
      ctx.lineWidth = 1.4 * s;
      ctx.setLineDash([3 * s, 3 * s]);
      ctx.beginPath();
      ctx.moveTo(headX, headY);
      ctx.lineTo(impactX, impactY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Grounded Hammer-Head Impact Zone (strictly at the outer hammer head, never on the handle!)
      ctx.beginPath();
      ctx.ellipse(impactX, impactY, headRadX, headRadY, 0, 0, Math.PI * 2);
      ctx.fillStyle = isRed ? 'rgba(239, 68, 68, 0.24)' : 'rgba(250, 204, 21, 0.24)';
      ctx.fill();
      ctx.strokeStyle = isRed ? '#f87171' : '#facc15';
      ctx.lineWidth = 2.4 * s;
      ctx.stroke();

      // Bright strike ring right on the swinging hammer head tip itself
      ctx.beginPath();
      ctx.arc(headX, headY, 13 * s, 0, Math.PI * 2);
      ctx.strokeStyle = isRed ? 'rgba(254, 202, 202, 0.85)' : 'rgba(254, 249, 195, 0.85)';
      ctx.lineWidth = 2.0 * s;
      ctx.stroke();
      ctx.restore();
    };

    // Always draw active interactive 3-bee triangle swarms + 1-hit swat FX on Layer 12!
    if (sbState && Array.isArray(sbState.honeyBeeSwarms)) {
      for (const sw of sbState.honeyBeeSwarms) {
        if (sw.expiresAt <= nowMs) continue;
        const aliveBees = sw.bees.filter((b) => b.alive);
        if (aliveBees.length === 0) continue;
        if (aliveBees.length >= 2) {
          ctx.save();
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
          ctx.lineWidth = 1.4 * s;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          aliveBees.forEach((b, idx) => (idx === 0 ? ctx.moveTo(b.x, b.y) : ctx.lineTo(b.x, b.y)));
          if (aliveBees.length === 3) ctx.closePath();
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
        const remSec = Math.max(0, (sw.expiresAt - nowMs) / 1000);
        for (const bee of aliveBees) {
          const flutter = Math.sin(nowMs * 0.025 + bee.slot * 2.1) * 3.5 * s;
          drawGroundShadow(ctx, bee.x, bee.y + 16 * s, 9 * s, 4 * s);
          drawAsciiToken(ctx, bee.x, bee.y + flutter, '>B>', '#facc15', '#18181b', 16 * s, Math.atan2((g.walkPlayerY ?? g.playerY) - bee.y, (g.walkPlayerX ?? g.playerX) - bee.x), glowOn);
          ctx.save();
          ctx.fillStyle = '#fde047';
          ctx.font = `800 ${Math.round(8.5 * s)}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.fillText('1HP', bee.x, bee.y + flutter - 13 * s);
          ctx.restore();
        }
        ctx.save();
        ctx.fillStyle = '#fef08a';
        ctx.font = `700 ${Math.round(9.5 * s)}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(`BEE TRIANGLE (${aliveBees.length}/3 · CLICK OR [E] TO 1-HIT KILL · ${remSec.toFixed(1)}s)`, sw.cx, sw.cy - 28 * s);
        ctx.restore();
      }
    }
    if (sbState && Array.isArray(sbState.honeySwatFX)) {
      for (const fx of sbState.honeySwatFX) {
        if (fx.expiresAt <= nowMs) continue;
        const u = Math.min(1, (nowMs - fx.createdAt) / 650);
        ctx.save();
        ctx.globalAlpha = 1 - u;
        ctx.font = `900 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.fillText(fx.label || 'SWAT!', fx.x, fx.y - u * 26 * s);
        ctx.restore();
      }
    }

    // Glowing yellow honey hammer aura visible during A03 windup & active frames!
    if (atkId === 'A03' && fi >= 1 && fi <= 12) {
      ctx.save();
      const pulse = 0.72 + Math.sin(fi * 1.1) * 0.28;
      if (glowOn) { ctx.shadowColor = '#facc15'; ctx.shadowBlur = 18 * s; }
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3.0 * s;
      ctx.globalAlpha = 0.85 * pulse;
      ctx.beginPath();
      ctx.arc(sx, sy, (20 + (fi <= 6 ? fi * 2 : 12)) * s, 0, Math.PI * 2);
      ctx.stroke();
      drawAsciiToken(ctx, sx, sy, '✦HONEY✦', '#facc15', '#ffffff', 14 * s, fi * 0.25, glowOn);
      ctx.restore();
    }

    // OHK Callout Banner visible from F02..F13 ("THIS IS FOR CHRISTOPHER ROBIN!")
    if (atkId === 'A07' && fi >= 2 && fi <= 13) {
      ctx.save();
      const txt = 'THIS IS FOR CHRISTOPHER ROBIN!';
      const bx = g.bodyCenterX;
      const by = Math.max(34 * s, (g.bodyCoreY || oy) - 82 * s);
      const bw = 278 * s;
      const bh = 28 * s;
      ctx.fillStyle = 'rgba(127, 29, 29, 0.92)';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.8 * s;
      ctx.fillRect(bx - bw * 0.5, by - bh * 0.5, bw, bh);
      ctx.strokeRect(bx - bw * 0.5, by - bh * 0.5, bw, bh);
      ctx.font = `900 ${Math.round(11.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#fef08a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, bx, by);
      ctx.restore();
    }

    // Weapon-driven live Honeypot Hammer hitboxes strictly during downswing frames (matching Ronin!)
    drawHoneyBearLiveHammerHitbox(atkId === 'A01' && fi >= 4 && fi <= 12, '#facc15');
    drawHoneyBearLiveHammerHitbox(atkId === 'A03' && fi >= 7 && fi <= 12, '#ef4444');

    if (fi < 6) return;

    if (atkId === 'A01') {
      // Ursa Fury Swipes: Bear lunges forward & whips the outer Honeypot Hammer Head through 3 sweeping arcs!
      const swIdx = fi < 8 ? 0 : (fi < 11 ? 1 : 2);
      const tipX = typeof g.sockA_X === 'number' ? g.sockA_X : (ox + aim.ux * 92 * s);
      const tipY = typeof g.sockA_Y === 'number' ? g.sockA_Y : (oy + aim.uy * 92 * s - 22 * s);
      const sweepDir = (typeof g.prevSockA_X === 'number' && typeof g.prevSockA_Y === 'number')
        ? Math.atan2(tipY - g.prevSockA_Y, tipX - g.prevSockA_X)
        : aim.ang;
      const pivotX = g.gripSockX ?? g.bodyCenterX ?? ox;
      const pivotY = g.gripSockY ?? g.bodyCoreY ?? (oy - 26 * s);
      const outerR = Math.max(46 * s, Math.hypot(tipX - pivotX, tipY - pivotY));
      const tipAng = Math.atan2(tipY - pivotY, tipX - pivotX);
      const sweepSide = swIdx % 2 === 0 ? 1 : -1;

      // Active outer-radius hammerhead arc anchored directly at the live swinging hammer tip!
      ctx.save();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 6.0 * s;
      ctx.lineCap = 'round';
      if (glowOn) { ctx.shadowColor = '#facc15'; ctx.shadowBlur = 14 * s; }
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, outerR, tipAng - 0.55 * sweepSide, tipAng + 0.25 * sweepSide, sweepSide < 0);
      ctx.stroke();
      ctx.restore();
      drawAsciiToken(ctx, tipX, tipY, swIdx === 2 ? '///HAMMER///' : ')))✦', '#fef08a', '#ffffff', (swIdx === 2 ? 21 : 17) * s, sweepDir, glowOn);
    } else if (atkId === 'A02') {
      // Rolling Honey Jar: F06 windup in hand, F07-F15 bowls 3D-baked Spare Honey Pot along straight floor lane!
      if (fi >= 7) {
        const rollT = Math.min(1, (fi - 7) / 8);
        const dist = 310 * s * rollT;
        const gx = ox + aim.ux * dist;
        const gy = oy + aim.uy * dist;
        // Golden honey slick streak behind bowling jar
        ctx.save();
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.60)';
        ctx.lineWidth = 10 * s;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(gx, gy);
        ctx.stroke();
        ctx.restore();
        drawGroundShadow(ctx, gx, gy, 16 * s, 7 * s);
        const famKey = `A02_ROLLING_POT_${(fi - 7) % 4}`;
        const drew = g.drawProjSprite?.(ctx, famKey, gx, gy - 12 * s, aim.ang * 0.25, 2.3 * s, 3.6 * s, 1.0, '#facc15');
        if (!drew) {
          drawAsciiToken(ctx, gx, gy - 10 * s, '(O)', '#d97706', '#fef08a', 24 * s, rollT * 12, glowOn);
        }
      }
    } else if (atkId === 'A03') {
      // Honeypot Slowswipe: heavy glowing yellow-honey cleave arc riding strictly on the outer swinging hammer head!
      if (fi >= 6 && fi <= 12) {
        const tipX = typeof g.sockA_X === 'number' ? g.sockA_X : (ox + aim.ux * 108 * s);
        const tipY = typeof g.sockA_Y === 'number' ? g.sockA_Y : (oy + aim.uy * 108 * s - 22 * s);
        const pivotX = g.gripSockX ?? g.bodyCenterX ?? ox;
        const pivotY = g.gripSockY ?? g.bodyCoreY ?? (oy - 24 * s);
        const outerR = Math.max(58 * s, Math.hypot(tipX - pivotX, tipY - pivotY));
        const tipAng = Math.atan2(tipY - pivotY, tipX - pivotX);
        const sweepDir = (typeof g.prevSockA_X === 'number' && typeof g.prevSockA_Y === 'number')
          ? Math.atan2(tipY - g.prevSockA_Y, tipX - g.prevSockA_X)
          : aim.ang;
        ctx.save();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 7.5 * s;
        ctx.lineCap = 'round';
        if (glowOn) { ctx.shadowColor = '#facc15'; ctx.shadowBlur = 16 * s; }
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, outerR, tipAng - 0.85, tipAng + 0.22);
        ctx.stroke();
        ctx.restore();
        drawAsciiToken(ctx, tipX, tipY, ')))✦HONEY', '#fde047', '#ffffff', 22 * s, sweepDir, glowOn);
      }
    } else if (atkId === 'A04') {
      // Honey Nova + Bee Swarm: splashes 3D-baked honey pots outward into the 5s puddle
      if (fi >= 6 && fi <= 11) {
        const splashT = Math.min(1, (fi - 6) / 5);
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2 + 0.2;
          const r = 114 * s * splashT;
          const px = ox + Math.cos(a) * r;
          const py = oy + Math.sin(a) * r * 0.56 - (1 - splashT) * 26 * s;
          const drew = g.drawProjSprite?.(ctx, 'A04_SPLAT_POT', px, py, a, 1.8 * s, 2.8 * s, 0.96, '#f59e0b');
          if (!drew) {
            drawAsciiToken(ctx, px, py, 'o@o', '#facc15', '#ffffff', 16 * s, a, glowOn);
          }
        }
      }
    } else if (atkId === 'A05') {
      // Overhead Honey Pot Throw: high lobbed 3D-baked Spare Honey Pot landing onto target -> consistent 5s puddle + 3-bee triangle swarm
      if (fi >= 8 && fi <= 11) {
        const lobT = Math.min(1, (fi - 8) / 3);
        const startX = g.sockB_X ?? sx;
        const startY = g.sockB_Y ?? sy;
        const gx = ox + (g.playerX - ox) * lobT;
        const gy = oy + (g.playerY - oy) * lobT;
        const pyAir = (startY + (g.playerY - startY) * lobT) - Math.sin(lobT * Math.PI) * 115 * s;
        drawGroundShadow(ctx, gx, gy, 15 * s, 7 * s);
        const famKey = `A05_THROWN_POT_${(fi - 8) % 4}`;
        const drew = g.drawProjSprite?.(ctx, famKey, gx, pyAir, lobT * 1.8, 2.3 * s, 3.6 * s, 1.0, '#f59e0b');
        if (!drew) {
          drawAsciiToken(ctx, gx, pyAir, '[H]', '#d97706', '#fef08a', 24 * s, lobT * 8, glowOn);
        }
      } else if (fi >= 12) {
        drawAsciiToken(ctx, g.playerX, g.playerY - 8 * s, '*SPLASH!*', '#facc15', '#ffffff', 15 * s, 0, glowOn);
      }
    } else if (atkId === 'A06') {
      // Tummy Drum Shockwave: Bear circle + 3 random arena shockwaves pulsing with golden-amber ripples
      const seed = sbState ? (sbState.honeyBearCastSeed || 0) : 0;
      const circles = getHoneyDrumCircles(ox, oy, s, g.canvasW, g.canvasH, seed);
      const pulse = 0.45 + Math.min(1, (fi - 6) / 6) * 0.55;
      for (const c of circles) {
        drawFloorRing(ctx, c.x, c.y, c.r * pulse, '#facc15', 0.20, 1);
        drawAsciiToken(ctx, c.x, c.y - 12 * s, c.isSelf ? 'BOOM! SLOW' : 'DRUM SLOW', '#fde047', '#ffffff', (c.isSelf ? 14 : 11.5) * s, 0, glowOn);
      }
    } else if (atkId === 'A07' && fi >= 10) {
      const startX = g.sockB_X ?? sx;
      const startY = g.sockB_Y ?? sy;
      const lt = Math.min(1, (fi - 10) / 5);
      const dist = 360 * s * lt;
      const gx = ox + aim.ux * dist;
      const gy = oy + aim.uy * dist;
      const px = startX + (gx - startX) * lt;
      const py = startY + (gy - startY) * lt - Math.sin(lt * Math.PI) * 14 * s;
      drawGroundShadow(ctx, gx, gy, 13 * s, 5.5 * s);
      const drew = g.drawProjSprite?.(ctx, 'A07_CHRISTOPHER_ROBIN_LETTER', px, py, aim.ang, 2.3 * s, 3.6 * s, 1.0, '#ef4444');
      if (!drew) {
        drawAsciiToken(ctx, px, py, '[✉]', '#fef08a', '#ffffff', 26 * s, aim.ang, glowOn);
      }
    }
  } else if (bossId === 'wobble') {
    if (atkId === 'A01') drawAsciiToken(ctx, ox + aim.ux * 100 * s, oy + aim.uy * 100 * s - 24 * s, '===)', '#38bdf8', '#ffffff', 26 * s, aim.ang, glowOn);
    else if (atkId === 'A02') {
      const a = fi * 1.25;
      drawAsciiToken(ctx, ox + Math.cos(a) * 95 * s, oy + Math.sin(a) * 58 * s - 24 * s, '[==]', '#facc15', '#ffffff', 22 * s, a, glowOn);
    } else if (atkId === 'A03') fireLinear('[==]', '#d97706', 265 * s, 24, 12);
    else if (atkId === 'A04') drawFloorRing(ctx, ox, oy, (44 + t * 110) * s, '#38bdf8', 0.28, 1);
    else if (atkId === 'A05') fireLinear('(X)', '#a855f7', aim.len, 20, 4);
    else if (atkId === 'A06') {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        drawAsciiToken(ctx, ox + Math.cos(a) * 128 * s, oy + Math.sin(a) * 76 * s - 12 * s, '###', '#60a5fa', '#ffffff', 16 * s, 0, glowOn);
      }
    } else if (atkId === 'A07' && fi >= 10) fireLinear('((*))', '#c084fc', 350 * s, 26, 14);
  } else if (bossId === 'librarian') {
    if (atkId === 'A01') [-0.14, 0, 0.14].forEach((da) => fireLinear('[=]', '#fef3c7', 280 * s, 16, 4, da));
    else if (atkId === 'A02' || atkId === 'A03') {
      const isBlue = atkId === 'A03';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + (isBlue ? t * 2.4 : 0);
        const r = (24 + t * 88) * s;
        drawAsciiToken(ctx, g.playerX + Math.cos(a) * r, g.playerY + Math.sin(a) * r * 0.62 - 14 * s, '[~]', isBlue ? '#38bdf8' : '#fef3c7', '#ffffff', 15 * s, a, glowOn);
      }
    } else if (atkId === 'A04') {
      for (let i = 0; i < 6; i++) {
        const drop = Math.max(0, Math.min(1, t * 1.4 - i * 0.1));
        const bx = g.playerX + Math.cos(i * 1.3) * 44 * s;
        const by = g.playerY + Math.sin(i * 1.3) * 26 * s - (1 - drop) * 120 * s;
        drawAsciiToken(ctx, bx, by, '[B]', '#f43f5e', '#fef3c7', 16 * s, drop * 3, glowOn);
      }
    } else if (atkId === 'A05') drawAsciiToken(ctx, g.playerX, g.playerY - 30 * s, 'S H H H !', '#e879f9', '#ffffff', 16 * s, 0, glowOn);
    else if (atkId === 'A06') drawAsciiToken(ctx, ox + aim.ux * 110 * s, oy + aim.uy * 110 * s - 28 * s, '[[#]]', '#f59e0b', '#ffffff', 24 * s, aim.ang, glowOn);
    else if (atkId === 'A07' && fi >= 10) fireLinear('[LATE!]', '#ef4444', 360 * s, 18, 0);
  } else if (bossId === 'gargantua') {
    if (atkId === 'A01') fireLinear('(@)', '#94a3b8', 340 * s, 26, 10);
    else if (atkId === 'A02') {
      fireLinear('(#)', '#f97316', aim.len, 24, 6);
      if (fi >= 10) {
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + 0.4;
          drawAsciiToken(ctx, g.playerX + Math.cos(a) * 74 * s, g.playerY + Math.sin(a) * 44 * s - 12 * s, '<#>', '#fde047', '#ffffff', 16 * s, a, glowOn);
        }
      }
    } else if (atkId === 'A03' || atkId === 'A04') drawAsciiToken(ctx, ox + aim.ux * 115 * s, oy + aim.uy * 115 * s - 26 * s, atkId === 'A03' ? '>>>@' : '>>>/', '#f97316', '#fef08a', 26 * s, aim.ang, glowOn);
    else if (atkId === 'A05') drawAsciiToken(ctx, ox + aim.ux * 145 * s * t, oy + aim.uy * 145 * s * t - 20 * s, '((@))', '#f97316', '#ffffff', 24 * s, fi * 1.4, glowOn);
    else if (atkId === 'A06') drawFloorRing(ctx, ox, oy, 165 * s, '#f97316', 0.22, 1);
    else if (atkId === 'A07' && fi >= 10) {
      const pt = fireLinear('(o)', '#fde047', 320 * s, 20, 12);
      drawGroundShadow(ctx, pt.gx, pt.gy, 14 * s, 6 * s, '#f97316');
    }
  } else if (bossId === 'dreadnot') {
    if (atkId === 'A01') {
      const pt = fireLinear('((●))', '#38bdf8', 320 * s, 20, 0);
      drawAsciiToken(ctx, sx, sy, '✦', '#e0f2fe', '#ffffff', 18 * s, fi * 0.6, glowOn);
      void pt;
    } else if (atkId === 'A02') {
      const pt = fireLinear('(((◎)))', '#38bdf8', 320 * s, 32, 3);
      drawFloorRing(ctx, pt.gx, pt.gy, 22 * s, '#38bdf8', 0.22, 1);
    } else if (atkId === 'A03' || atkId === 'A04') {
      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = (atkId === 'A04' ? 20 : 7) * s;
      if (glowOn) { ctx.shadowColor = '#ef4444'; ctx.shadowBlur = 18 * s; }
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ox + aim.ux * 360 * s, oy + aim.uy * 360 * s - 18 * s);
      ctx.stroke();
      ctx.strokeStyle = '#fef2f2';
      ctx.lineWidth = (atkId === 'A04' ? 7 : 2.5) * s;
      ctx.stroke();
      ctx.restore();
    } else if (atkId === 'A05') {
      [-1, 0, 1].forEach((k) => {
        const tx = g.playerX + k * 84 * s;
        const ty = g.playerY + (k === 0 ? -18 : 22) * s;
        const yAir = ty - (1 - t) * 145 * s;
        drawGroundShadow(ctx, tx, ty, 16 * s, 8 * s, '#f59e0b');
        drawAsciiToken(ctx, tx, yAir, 'v#v', '#f59e0b', '#fef08a', 22 * s, 0, glowOn);
      });
    } else if (atkId === 'A06') {
      [-0.36, -0.12, 0.12, 0.36].forEach((da) => fireLinear('=>*', '#ef4444', 280 * s, 18, 0, da));
    } else if (atkId === 'A07' && fi >= 9) {
      const mx = ox + aim.ux * Math.min(210 * s, aim.len * 0.85);
      const my = oy + aim.uy * Math.min(210 * s, aim.len * 0.85);
      drawFloorRing(ctx, mx, my, 48 * s, '#ef4444', 0.25, 1, true);
      drawAsciiToken(ctx, mx, my - 6 * s, '[◈]', '#ef4444', '#fef08a', 20 * s, 0, glowOn);
    }
  } else if (bossId === 'starweaver') {
    if (atkId === 'A01') fireLinear('★===', '#fde047', 320 * s, 22, 0);
    else if (atkId === 'A02') {
      for (let i = 0; i < 5; i++) {
        const pt = fireLinear('✦', '#fde047', 190 * s, 18, 4, (i - 2) * 0.26);
        if (fi >= 10) {
          for (let j = 0; j < 4; j++) {
            const sa = (j / 4) * Math.PI * 2;
            drawAsciiToken(ctx, pt.px + Math.cos(sa) * 34 * s, pt.py + Math.sin(sa) * 20 * s, '*', '#f5d0fe', '#ffffff', 13 * s, sa, glowOn);
          }
        }
      }
    } else if (atkId === 'A03') {
      ctx.save();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 11 * s;
      if (glowOn) { ctx.shadowColor = '#fde047'; ctx.shadowBlur = 14 * s; }
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ox + aim.ux * 320 * s, oy + aim.uy * 320 * s - 16 * s);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3 * s;
      ctx.stroke();
      ctx.restore();
    } else if (atkId === 'A04') {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.3;
        drawAsciiToken(ctx, ox + aim.ux * 165 * s + Math.cos(a) * 68 * s, oy + aim.uy * 165 * s + Math.sin(a) * 42 * s - 12 * s, '✦', '#fde047', '#ffffff', 20 * s, fi * 0.4, glowOn);
      }
    } else if (atkId === 'A05') {
      const rotBase = (fi / 16) * Math.PI * 2;
      for (let i = 0; i < 3; i++) {
        const a = rotBase + (i * Math.PI * 2) / 3;
        ctx.save();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 6 * s;
        if (glowOn) { ctx.shadowColor = '#fde047'; ctx.shadowBlur = 12 * s; }
        ctx.beginPath();
        ctx.moveTo(ox + Math.cos(a) * 36 * s, oy + Math.sin(a) * 24 * s - 24 * s);
        ctx.lineTo(ox + Math.cos(a) * 210 * s, oy + Math.sin(a) * 124 * s - 12 * s);
        ctx.stroke();
        ctx.restore();
      }
    } else if (atkId === 'A06') drawAsciiToken(ctx, g.playerX, g.playerY - 12 * s, '((✦))', '#a855f7', '#ffffff', 26 * s, -fi * 0.6, glowOn);
    else if (atkId === 'A07' && fi >= 10) {
      drawFloorRing(ctx, ox, oy, (52 + (fi - 9) * 26) * s, '#fde047', 0.34, 1);
      drawAsciiToken(ctx, ox, oy - 36 * s, '✧SUPERNOVA✧', '#fef08a', '#ffffff', 16 * s, 0, glowOn);
    }
  } else if (bossId === 'bananqueen') {
    if (atkId === 'A01') fireLinear(')', '#facc15', 265 * s, 22, 8);
    else if (atkId === 'A02') {
      fireLinear(')))', '#facc15', aim.len, 24, 6);
      if (fi >= 10) for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        drawAsciiToken(ctx, g.playerX + Math.cos(a) * 58 * s, g.playerY + Math.sin(a) * 36 * s - 12 * s, ')', '#fef08a', '#ffffff', 18 * s, a, glowOn);
      }
    } else if (atkId === 'A03') drawAsciiToken(ctx, ox + aim.ux * 115 * s, oy + aim.uy * 115 * s - 22 * s, ')))>', '#facc15', '#ffffff', 26 * s, aim.ang, glowOn);
    else if (atkId === 'A04') drawAsciiToken(ctx, ox - aim.ux * 54 * s, oy - aim.uy * 34 * s, ') )', '#facc15', '#4ade80', 18 * s, 0, glowOn);
    else if (atkId === 'A05' || atkId === 'A06') {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.5;
        const tx = (atkId === 'A05' ? ox : g.playerX) + Math.cos(a) * 68 * s;
        const ty = (atkId === 'A05' ? oy : g.playerY) + Math.sin(a) * 40 * s - (1 - t) * 115 * s;
        drawAsciiToken(ctx, tx, ty, ')', '#facc15', '#ffffff', 20 * s, fi, glowOn);
      }
    } else if (atkId === 'A07' && fi >= 10) fireLinear('♛', '#fde047', 340 * s, 30, 10);
  } else if (bossId === 'timeoracle') {
    if (atkId === 'A01' || atkId === 'A02') fireLinear(atkId === 'A02' ? '(⚙)' : '═⚙═', '#f59e0b', 255 * s, atkId === 'A02' ? 30 : 22, 6);
    else if (atkId === 'A03') drawAsciiToken(ctx, g.playerX, g.playerY - 14 * s, '⌛ SLOW', '#38bdf8', '#ffffff', 16 * s, 0, glowOn);
    else if (atkId === 'A04') {
      for (let i = 0; i < 6; i++) {
        const a = fi * 0.5 + (i / 6) * Math.PI * 2;
        drawAsciiToken(ctx, ox + Math.cos(a) * 112 * s, oy + Math.sin(a) * 64 * s - 22 * s, '⚙', '#fbbf24', '#ffffff', 20 * s, a, glowOn);
      }
    } else if (atkId === 'A05') drawAsciiToken(ctx, ox + aim.ux * 120 * s, oy + aim.uy * 120 * s - 24 * s, '⚙>>', '#f59e0b', '#ffffff', 26 * s, aim.ang, glowOn);
    else if (atkId === 'A06') {
      const dxPos = ox + aim.nx * 88 * s;
      const dyPos = oy + aim.ny * 54 * s - 24 * s;
      const dAng = Math.atan2(g.playerY - dyPos, g.playerX - dxPos);
      drawAsciiToken(ctx, dxPos, dyPos, '<^M^>', '#fb923c', '#fef08a', 20 * s, 0, glowOn);
      for (let k = 1; k <= 5; k++) {
        drawAsciiToken(ctx, dxPos + Math.cos(dAng) * k * 38 * s, dyPos + Math.sin(dAng) * k * 38 * s, '~^*', '#ff7620', '#fffcd0', (12 + k * 2) * s, dAng, glowOn);
      }
    } else if (atkId === 'A07' && fi >= 6) {
      const sweep = ((fi - 6) / 10) * Math.PI * 2;
      const R = 175 * s;
      ctx.save();
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 8 * s;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + Math.cos(sweep) * R, oy + Math.sin(sweep) * R * 0.56);
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + Math.cos(sweep * 0.5 + 1.2) * R * 0.62, oy + Math.sin(sweep * 0.5 + 1.2) * R * 0.56 * 0.62);
      ctx.stroke();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.4 * s;
      ctx.stroke();
      ctx.restore();
    }
  } else if (bossId === 'sugarplum') {
    if (atkId === 'A01') fireLinear('(●)', '#d97706', 280 * s, 18, 6);
    else if (atkId === 'A02') {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + t * 2.5;
        const r = (22 + t * 76) * s;
        drawAsciiToken(ctx, g.playerX + Math.cos(a) * r, g.playerY + Math.sin(a) * r * 0.6 - 12 * s, '<◆>', i % 2 ? '#e879f9' : '#f43f5e', '#ffffff', 16 * s, a, glowOn);
      }
    } else if (atkId === 'A03') fireLinear('==J>', '#f43f5e', 285 * s, 20 + t * 14, 0);
    else if (atkId === 'A04') drawAsciiToken(ctx, ox + aim.ux * 115 * s, oy + aim.uy * 115 * s - 22 * s, '✦>>', '#e879f9', '#ffffff', 26 * s, aim.ang, glowOn);
    else if (atkId === 'A05') {
      [-1, 0, 1].forEach((k) => {
        const nx0 = ox + aim.nx * k * 68 * s;
        const ny0 = oy + aim.ny * k * 46 * s - 22 * s;
        drawAsciiToken(ctx, nx0, ny0, '[N]', '#dc2626', '#fde047', 19 * s, 0, glowOn);
        fireLinear('(o)', '#facc15', 250 * s, 15, 4, 0, nx0, ny0);
      });
    } else if (atkId === 'A06') drawFloorRing(ctx, ox, oy, 148 * s, '#fbcfe8', 0.24, 1);
    else if (atkId === 'A07' && fi >= 10) fireLinear('(@)', '#e879f9', 310 * s, 18 + t * 24, 9);
  } else if (bossId === 'thorndjinn') {
    if (atkId === 'A01' || atkId === 'A02') {
      const reach = 250 * s * Math.sin(t * Math.PI);
      ctx.save();
      ctx.strokeStyle = atkId === 'A02' ? '#22c55e' : '#a16207';
      ctx.lineWidth = 7 * s;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ox + aim.ux * reach, oy + aim.uy * reach - 20 * s);
      ctx.stroke();
      ctx.restore();
      drawAsciiToken(ctx, ox + aim.ux * reach, oy + aim.uy * reach - 20 * s, atkId === 'A02' ? '<<<*' : '>>>#', '#4ade80', '#fef08a', 24 * s, aim.ang, glowOn);
    } else if (atkId === 'A03') {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.25;
        drawAsciiToken(ctx, ox + Math.cos(a) * 124 * s, oy + Math.sin(a) * 74 * s - 16 * s, '/|\\', '#22c55e', '#fb7185', 22 * s, 0, glowOn);
      }
    } else if (atkId === 'A04') drawAsciiToken(ctx, g.playerX, g.playerY - 14 * s, 'BRIAR MAZE (3 GAPS)', '#4ade80', '#ffffff', 12 * s, 0, glowOn);
    else if (atkId === 'A05') {
      const a = fi * 1.1;
      ctx.save();
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 7 * s;
      ctx.beginPath();
      ctx.moveTo(ox, oy - 24 * s);
      ctx.lineTo(ox + Math.cos(a) * 155 * s, oy + Math.sin(a) * 92 * s - 18 * s);
      ctx.stroke();
      ctx.restore();
    } else if (atkId === 'A06') drawAsciiToken(ctx, g.playerX, g.playerY - 12 * s, '~~~ROOTS~~~', '#84cc16', '#ffffff', 18 * s, 0, glowOn);
    else if (atkId === 'A07' && fi >= 10) fireLinear('===>>>', '#fb7185', 330 * s, 26, 0);
  } else if (bossId === 'leviathan') {
    if (atkId === 'A01') fireLinear('~~~O', '#22d3ee', 310 * s, 24, 0);
    else if (atkId === 'A02') {
      [-1, 0, 1].forEach((k) => {
        drawAsciiToken(ctx, g.playerX + k * 74 * s, g.playerY + (k === 0 ? -24 : 24) * s - 18 * s, '~S~', '#06b6d4', '#ecfeff', 22 * s, fi * 0.4, glowOn);
      });
    } else if (atkId === 'A03') drawFloorRing(ctx, ox, oy, (42 + t * 110) * s, '#22d3ee', 0.28, 1);
    else if (atkId === 'A04') drawAsciiToken(ctx, ox, oy - 72 * s, 'ENRAGE +SIZE / +DMG', '#67e8f9', '#ffffff', 12 * s, 0, glowOn);
    else if (atkId === 'A05') fireLinear('/▲\\', '#38bdf8', 300 * s, 26, 0);
    else if (atkId === 'A06') drawAsciiToken(ctx, g.playerX, g.playerY - 22 * s, '<JAWS>', '#67e8f9', '#ffffff', 24 * s, 0, glowOn);
    else if (atkId === 'A07' && fi >= 10) drawAsciiToken(ctx, g.playerX, g.playerY - 34 * s, '/▲JAWS▲\\', '#ef4444', '#ecfeff', 28 * s, 0, glowOn);
  } else if (bossId === 'indie') {
    if (atkId === 'A01') {
      const a = aim.ang + (t - 0.5) * 1.8;
      drawAsciiToken(ctx, ox + Math.cos(a) * 155 * s, oy + Math.sin(a) * 90 * s - 14 * s, '~~~*', '#facc15', '#ffffff', 22 * s, a, glowOn);
    } else if (atkId === 'A02') {
      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 4.5 * s;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ox + aim.ux * 240 * s * t, oy + aim.uy * 240 * s * t - 14 * s);
      ctx.stroke();
      ctx.restore();
    } else if (atkId === 'A03') drawAsciiToken(ctx, ox + aim.ux * 135 * s, oy + aim.uy * 135 * s - 16 * s, '~~~✦~~~', '#a855f7', '#ffffff', 22 * s, fi * 0.8, glowOn);
    else if (atkId === 'A04') drawAsciiToken(ctx, g.playerX, g.playerY - 4 * s, '(PIT 30s)', '#d97706', '#fef3c7', 15 * s, 0, glowOn);
    else if (atkId === 'A05') {
      fireLinear('[J]', '#22c55e', aim.len, 20, 6);
      if (fi >= 10) drawAsciiToken(ctx, g.playerX + 26 * s, g.playerY - 8 * s, '~S> ~S>', '#4ade80', '#ffffff', 15 * s, 0, glowOn);
    } else if (atkId === 'A07' && fi >= 10) fireLinear('===•', '#fde047', 380 * s, 22, 0);
  } else if (bossId === 'sora') {
    if (atkId === 'A01' || atkId === 'A04') drawAsciiToken(ctx, ox + aim.ux * 125 * s, oy + aim.uy * 125 * s - 22 * s, '═══╦>', '#facc15', '#ffffff', 26 * s, aim.ang, glowOn);
    else if (atkId === 'A02') {
      const boomT = t <= 0.5 ? t * 2 : (1 - t) * 2;
      const gx = ox + aim.ux * 270 * s * boomT;
      const gy = oy + aim.uy * 270 * s * boomT;
      drawAsciiToken(ctx, gx, gy - 20 * s, '══╦', '#facc15', '#ffffff', 26 * s, fi * 1.4, glowOn);
    } else if (atkId === 'A03') [-0.24, 0, 0.24].forEach((da) => fireLinear('✦>', '#60a5fa', 275 * s, 19, 0, da));
    else if (atkId === 'A05') {
      const yAir = g.playerY - (1 - t) * 150 * s;
      drawAsciiToken(ctx, g.playerX, yAir, '((★))', '#ef4444', '#fef08a', 28 * s, fi * 0.5, glowOn);
    } else if (atkId === 'A06') drawAsciiToken(ctx, g.playerX, g.playerY - 12 * s, '⚡⚡⚡', '#facc15', '#ffffff', 22 * s, 0, glowOn);
    else if (atkId === 'A07' && fi >= 10) fireLinear('♥', '#18181b', 340 * s, 32, 0);
  } else if (bossId === 'pip' || bossId === 'pop') {
    if (atkId === 'A01' || atkId === 'A03') {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + fi * 0.35;
        const r = (atkId === 'A03' ? 140 : 88) * s + t * 85 * s;
        drawAsciiToken(ctx, ox + Math.cos(a) * r, oy + Math.sin(a) * r * 0.62 - 18 * s, bossId === 'pop' ? '◆' : '✧', th.primary, '#ffffff', 18 * s, a, glowOn);
      }
    } else if (atkId === 'A02' || atkId === 'A05') {
      const partnerX = ox + aim.ux * 120 * s + Math.cos(fi * 0.7) * 42 * s;
      const partnerY = oy + aim.uy * 82 * s + Math.sin(fi * 0.7) * 28 * s - 22 * s;
      ctx.save();
      ctx.strokeStyle = bossId === 'pip' ? '#fde68a' : '#c084fc';
      ctx.lineWidth = 3.2 * s;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(partnerX, partnerY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      drawAsciiToken(ctx, partnerX, partnerY, bossId === 'pip' ? '[POP]' : '[PIP]', bossId === 'pip' ? '#c084fc' : '#fde68a', '#ffffff', 18 * s, 0, glowOn);
    } else if (atkId === 'A04') {
      [-1, 1].forEach((sgn) => drawAsciiToken(ctx, ox + sgn * 92 * s, oy - 24 * s, '[MIRROR]', th.glow, '#ffffff', 14 * s, 0, glowOn));
    } else if (atkId === 'A06') drawAsciiToken(ctx, ox + aim.ux * 96 * s, oy - 36 * s, '[BOSS ECHO 6s]', '#e879f9', '#ffffff', 14 * s, 0, glowOn);
    else if (atkId === 'A07' && fi >= 10) drawFloorRing(ctx, ox, oy, (42 + (fi - 9) * 24) * s, '#ef4444', 0.34, 1);
  }
}
