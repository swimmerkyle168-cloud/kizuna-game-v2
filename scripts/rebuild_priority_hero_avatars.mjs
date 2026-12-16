import fs from 'node:fs';
import path from 'node:path';

const PACK_PATH = path.resolve('models/pack/core_heroes.kpack.json');
const COLS = 128;
const ROWS = 74;
const DIRS = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];
const POSES = ['idle', 'windup', 'active'];

const DIR_VEC = {
  S:  { fx:  0.00, fy:  1.00, side:  0.00, facingFront:  1.0 },
  SE: { fx:  0.71, fy:  0.71, side:  0.72, facingFront:  0.65 },
  E:  { fx:  1.00, fy:  0.00, side:  1.00, facingFront:  0.0 },
  NE: { fx:  0.71, fy: -0.71, side:  0.72, facingFront: -0.65 },
  N:  { fx:  0.00, fy: -1.00, side:  0.00, facingFront: -1.0 },
  NW: { fx: -0.71, fy: -0.71, side: -0.72, facingFront: -0.65 },
  W:  { fx: -1.00, fy:  0.00, side: -1.00, facingFront:  0.0 },
  SW: { fx: -0.71, fy:  0.71, side: -0.72, facingFront:  0.65 },
};

function createPaletteManager(paletteArr) {
  const map = new Map();
  paletteArr.forEach((hex, idx) => map.set(hex.toLowerCase(), idx));
  return {
    get(hex) {
      const k = hex.toLowerCase();
      if (map.has(k)) return map.get(k);
      const idx = paletteArr.length;
      paletteArr.push(k);
      map.set(k, idx);
      return idx;
    },
  };
}

class AsciiCanvas {
  constructor(pal) {
    this.pal = pal;
    this.cells = new Map(); // key = r*COLS+c -> { ch, palIdx, z }
  }

  plot(c, r, ch, hex, z = 0) {
    const ci = Math.round(c);
    const ri = Math.round(r);
    if (ci < 0 || ci >= COLS || ri < 0 || ri >= ROWS) return;
    const key = ri * COLS + ci;
    const prev = this.cells.get(key);
    if (prev && prev.z > z) return;
    this.cells.set(key, { ch, palIdx: this.pal.get(hex), z });
  }

  ellipse(cx, cy, rx, ry, toneFn, z = 0, rot = 0) {
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    const pad = Math.ceil(Math.max(rx, ry)) + 2;
    const r0 = Math.max(0, Math.floor(cy - pad));
    const r1 = Math.min(ROWS - 1, Math.ceil(cy + pad));
    const c0 = Math.max(0, Math.floor(cx - pad));
    const c1 = Math.min(COLS - 1, Math.ceil(cx + pad));
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const dx = c - cx;
        const dy = r - cy;
        const lx = dx * cos + dy * sin;
        const ly = -dx * sin + dy * cos;
        const nx = lx / Math.max(0.5, rx);
        const ny = ly / Math.max(0.5, ry);
        const d2 = nx * nx + ny * ny;
        if (d2 <= 1.0) {
          const out = toneFn(nx, ny, Math.sqrt(d2), c, r);
          if (out) this.plot(c, r, out.ch, out.hex, z);
        }
      }
    }
  }

  capsule(x1, y1, x2, y2, rad1, rad2, toneFn, z = 0) {
    const vx = x2 - x1;
    const vy = y2 - y1;
    const len2 = Math.max(0.001, vx * vx + vy * vy);
    const maxR = Math.max(rad1, rad2) + 2;
    const c0 = Math.max(0, Math.floor(Math.min(x1, x2) - maxR));
    const c1 = Math.min(COLS - 1, Math.ceil(Math.max(x1, x2) + maxR));
    const r0 = Math.max(0, Math.floor(Math.min(y1, y2) - maxR));
    const r1 = Math.min(ROWS - 1, Math.ceil(Math.max(y1, y2) + maxR));
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const t = Math.max(0, Math.min(1, ((c - x1) * vx + (r - y1) * vy) / len2));
        const px = x1 + vx * t;
        const py = y1 + vy * t;
        const rad = rad1 + (rad2 - rad1) * t;
        const dx = c - px;
        const dy = r - py;
        const d = Math.hypot(dx, dy);
        if (d <= rad) {
          const out = toneFn(dx / Math.max(0.5, rad), dy / Math.max(0.5, rad), d / Math.max(0.5, rad), t, c, r);
          if (out) this.plot(c, r, out.ch, out.hex, z);
        }
      }
    }
  }

  trapezoid(cx, yTop, yBot, wTop, wBot, toneFn, z = 0, skewTop = 0, skewBot = 0) {
    const r0 = Math.max(0, Math.floor(yTop));
    const r1 = Math.min(ROWS - 1, Math.ceil(yBot));
    const spanY = Math.max(1, yBot - yTop);
    for (let r = r0; r <= r1; r++) {
      const t = (r - yTop) / spanY;
      const halfW = (wTop + (wBot - wTop) * t) * 0.5;
      const center = cx + skewTop + (skewBot - skewTop) * t;
      const c0 = Math.max(0, Math.floor(center - halfW));
      const c1 = Math.min(COLS - 1, Math.ceil(center + halfW));
      for (let c = c0; c <= c1; c++) {
        const nx = (c - center) / Math.max(0.5, halfW);
        if (Math.abs(nx) <= 1.0) {
          const out = toneFn(nx, t, c, r);
          if (out) this.plot(c, r, out.ch, out.hex, z);
        }
      }
    }
  }

  toRleFrame() {
    const byRow = new Map();
    for (const [key, val] of this.cells.entries()) {
      const r = Math.floor(key / COLS);
      const c = key % COLS;
      if (!byRow.has(r)) byRow.set(r, []);
      byRow.get(r).push({ c, ...val });
    }
    const rows = [];
    const sortedRows = [...byRow.keys()].sort((a, b) => a - b);
    for (const r of sortedRows) {
      const arr = byRow.get(r).sort((a, b) => a.c - b.c);
      const encoded = arr.map((x) => `${x.c}:${x.palIdx}:${x.ch}`).join('\t');
      rows.push([r, encoded]);
    }
    return { c: COLS, r: ROWS, rows };
  }
}

function shadeRamp(ramp, nx, ny) {
  // Light from upper-left (-0.45, -0.65)
  const light = Math.max(0, Math.min(1, 0.52 - nx * 0.36 - ny * 0.28));
  if (light > 0.78) return { ch: '@', hex: ramp[0] };
  if (light > 0.58) return { ch: '#', hex: ramp[1] };
  if (light > 0.38) return { ch: '%', hex: ramp[2] };
  if (light > 0.20) return { ch: '=', hex: ramp[3] };
  return { ch: ':', hex: ramp[4] || ramp[3] };
}

function makeSocket(col, row) {
  const c = Math.max(2, Math.min(COLS - 3, Math.round(col)));
  const r = Math.max(2, Math.min(ROWS - 3, Math.round(row)));
  return { pixel: [c * 4, r * 6], cell: [c, r] };
}

/**
 * 1. NORMAL SEV (Male Vanguard — broad pauldrons, V-taper armored cuirass, swept cape/scarf, unarmed hands)
 */
function buildSevBaseFrame(pal, dir, pose) {
  const cv = new AsciiCanvas(pal);
  const dv = DIR_VEC[dir];
  const side = dv.side;
  const front = dv.facingFront;
  const cx = 64;

  const isWindup = pose === 'windup';
  const isActive = pose === 'active';
  const leanX = isWindup ? -side * 3 - 2 : isActive ? side * 4 + 3 : 0;
  const torsoDrop = isActive ? 2 : isWindup ? 1 : 0;

  const skin = ['#f6d4b8', '#e5b38d', '#c78c65', '#8c573c', '#5e3522'];
  const hair = ['#52392b', '#3d281d', '#2b1b13', '#1c110c', '#120b08'];
  const armor = ['#94b4d8', '#5c7ea8', '#39557a', '#233652', '#142033'];
  const gold = ['#fde68a', '#eab308', '#b45309', '#78350f', '#451a03'];
  const scarf = ['#f87171', '#dc2626', '#991b1b', '#661111', '#3b0808'];
  const boot = ['#64748b', '#475569', '#334155', '#1e293b', '#0f172a'];

  const widthScale = 1 - Math.abs(side) * 0.24;
  const hipY = 44 + torsoDrop;
  const shoulderY = 23 + torsoDrop;
  const headY = 14 + torsoDrop;
  const headX = cx + leanX + side * 2;

  // Flowing Rear Scarf/Half-Cape (behind body on S/SE/SW, over back on N/NE/NW)
  const capeZ = front >= 0 ? -4 : 6;
  const capeShift = -side * 7 + (isActive ? -4 : 0);
  cv.trapezoid(cx + leanX * 0.6 + capeShift, shoulderY + 1, 56, 16 * widthScale, 26 * widthScale, (nx, t) => {
    const wave = Math.sin(t * 7 + nx * 3) * 0.12;
    const out = shadeRamp(scarf, nx + wave, t - 0.5);
    if (Math.abs(nx) > 0.86) return { ch: '|', hex: gold[1] };
    return out;
  }, capeZ, 0, -side * 6);

  // Planted Strong Legs & Armored Greaves (grounded strictly at row 67)
  const stanceW = 8 * (1 - Math.abs(side) * 0.35);
  const legSwing = isActive ? 3 : isWindup ? -2 : 0;
  const lFootX = cx - stanceW + (side * 3) - legSwing;
  const rFootX = cx + stanceW + (side * 3) + legSwing;

  cv.capsule(cx - stanceW * 0.8 + leanX * 0.5, hipY, lFootX, 64, 4.4, 3.2, (nx, ny, d, t) =>
    shadeRamp(t > 0.55 ? boot : armor, nx, ny), side > 0 ? 1 : 3);
  cv.capsule(cx + stanceW * 0.8 + leanX * 0.5, hipY, rFootX, 64, 4.4, 3.2, (nx, ny, d, t) =>
    shadeRamp(t > 0.55 ? boot : armor, nx, ny), side > 0 ? 3 : 1);
  // Boots soles anchored at row 67
  cv.ellipse(lFootX + side * 1.5, 66, 4.6, 2.2, (nx, ny) => shadeRamp(boot, nx, ny), 3);
  cv.ellipse(rFootX + side * 1.5, 66, 4.6, 2.2, (nx, ny) => shadeRamp(boot, nx, ny), 3);

  // Broad V-Taper Male Armored Cuirass + Tabard
  cv.trapezoid(cx + leanX, shoulderY, hipY + 3, 24 * widthScale, 15 * widthScale, (nx, t) => {
    if (t > 0.72 && t < 0.86) return shadeRamp(gold, nx, 0);
    if (Math.abs(nx) < 0.16 && t > 0.15 && t < 0.72) return shadeRamp(gold, nx, t - 0.5);
    return shadeRamp(armor, nx, t - 0.5);
  }, 4);
  // Short square war-tasset below belt
  cv.trapezoid(cx + leanX * 0.8, hipY + 1, 52, 16 * widthScale, 19 * widthScale, (nx, t) => {
    if (Math.abs(nx) < 0.25) return shadeRamp(scarf, nx, t - 0.5);
    return shadeRamp(armor, nx, t - 0.5);
  }, 4);

  // Broad Layered Pauldrons (defining heroic male shoulder silhouette)
  const shSpan = 12 * widthScale;
  cv.ellipse(cx + leanX - shSpan, shoulderY + 2, 6.2, 4.6, (nx, ny) =>
    ny < -0.45 ? shadeRamp(gold, nx, ny) : shadeRamp(armor, nx, ny), side > 0 ? 2 : 6, -0.2);
  cv.ellipse(cx + leanX + shSpan, shoulderY + 2, 6.2, 4.6, (nx, ny) =>
    ny < -0.45 ? shadeRamp(gold, nx, ny) : shadeRamp(armor, nx, ny), side > 0 ? 6 : 2, 0.2);

  // High Crimson Collar / Scarf Wrap at Neck
  cv.ellipse(cx + leanX, shoulderY - 1, 8.5 * widthScale, 3.0, (nx, ny) => shadeRamp(scarf, nx, ny), 7);

  // Unarmed Articulated Arms (clean hands for dynamic equipment sockets)
  const lHandX = cx + leanX - (15 * widthScale) + (isWindup ? -4 : isActive ? 5 : 0);
  const lHandY = 40 + torsoDrop + (isWindup ? -5 : isActive ? -3 : 0);
  const rHandX = cx + leanX + (15 * widthScale) + (isWindup ? 6 : isActive ? 9 : 0);
  const rHandY = 39 + torsoDrop + (isWindup ? -10 : isActive ? -4 : 0);

  const lArmZ = side > 0.3 ? -1 : 5;
  const rArmZ = side < -0.3 ? -1 : 5;
  cv.capsule(cx + leanX - shSpan, shoulderY + 4, lHandX, lHandY, 3.6, 2.8, (nx, ny, d, t) =>
    shadeRamp(t > 0.68 ? boot : armor, nx, ny), lArmZ);
  cv.ellipse(lHandX, lHandY, 3.0, 2.6, (nx, ny) => shadeRamp(skin, nx, ny), lArmZ + 1);

  cv.capsule(cx + leanX + shSpan, shoulderY + 4, rHandX, rHandY, 3.6, 2.8, (nx, ny, d, t) =>
    shadeRamp(t > 0.68 ? boot : armor, nx, ny), rArmZ);
  cv.ellipse(rHandX, rHandY, 3.0, 2.6, (nx, ny) => shadeRamp(skin, nx, ny), rArmZ + 1);

  // Head & Swept Spiked Hair + Golden Browband
  cv.ellipse(headX, headY, 6.4, 6.6, (nx, ny) => shadeRamp(front < -0.3 ? hair : skin, nx, ny), 8);
  // Swept hair crown & side locks
  cv.ellipse(headX - side * 1.2, headY - 3.6, 7.6, 4.4, (nx, ny) => shadeRamp(hair, nx, ny), 9);
  cv.capsule(headX - 6, headY - 4, headX - 9 - side * 2, headY - 8, 2.2, 1.0, (nx, ny) => shadeRamp(hair, nx, ny), 9);
  cv.capsule(headX + 5, headY - 4, headX + 8 - side * 2, headY - 8, 2.2, 1.0, (nx, ny) => shadeRamp(hair, nx, ny), 9);
  // Golden browband
  cv.capsule(headX - 6, headY - 2, headX + 6, headY - 2, 1.0, 1.0, (nx, ny) => shadeRamp(gold, nx, ny), 10);
  // Eyes when facing front/side
  if (front >= -0.1) {
    const eyeOff = side * 2.2;
    cv.plot(headX - 2.3 + eyeOff, headY + 0.5, 'o', '#38bdf8', 11);
    cv.plot(headX + 2.3 + eyeOff, headY + 0.5, 'o', '#38bdf8', 11);
  }

  return {
    frame: cv.toRleFrame(),
    sockets: {
      GROUND_ANCHOR: makeSocket(cx, 67),
      CHEST_CORE: makeSocket(cx + leanX, 32 + torsoDrop),
      NECK: makeSocket(cx + leanX, shoulderY - 1),
      LEFT_HAND: makeSocket(lHandX, lHandY),
      RIGHT_HAND: makeSocket(rHandX, rHandY),
      WEAPON_TIP_R: makeSocket(rHandX + side * 4, rHandY - 4),
      HAND_CAST_L: makeSocket(lHandX, lHandY),
      CROWN_APEX: makeSocket(headX, headY - 7),
      BACK_WING_L: makeSocket(cx + leanX + 16, shoulderY),
      BACK_WING_R: makeSocket(cx + leanX - 16, shoulderY),
    },
  };
}

/**
 * 2. NORMAL SEVF (Female Blade-Dancer — slender sloped shoulders, cinched waist, flared pleated battle-skirt,
 *    long flowing twin-ribbon hair plumes, ivory/sapphire/gold cuirass, distinct female silhouette!)
 */
function buildSevFBaseFrame(pal, dir, pose) {
  const cv = new AsciiCanvas(pal);
  const dv = DIR_VEC[dir];
  const side = dv.side;
  const front = dv.facingFront;
  const cx = 64;

  const isWindup = pose === 'windup';
  const isActive = pose === 'active';
  const leanX = isWindup ? -side * 3 - 2 : isActive ? side * 4 + 3 : 0;
  const torsoDrop = isActive ? 2 : isWindup ? 1 : 0;

  const skin = ['#fde0cc', '#f0bfa0', '#d19874', '#9e6849', '#6e422b'];
  const hair = ['#fef3c7', '#e2e8f0', '#94a3b8', '#64748b', '#334155']; // silver-ivory flowing hair
  const ribbon = ['#fda4af', '#f43f5e', '#be123c', '#881337', '#4c0519']; // rose-crimson ribbons
  const cuirass = ['#f1f5f9', '#cbd5e1', '#64748b', '#334155', '#1e293b'];
  const skirt = ['#93c5fd', '#3b82f6', '#1d4ed8', '#1e3a8a', '#172554'];
  const gold = ['#fef08a', '#f59e0b', '#b45309', '#78350f', '#451a03'];

  const widthScale = 1 - Math.abs(side) * 0.22;
  const waistY = 36 + torsoDrop;
  const shoulderY = 23 + torsoDrop;
  const headY = 14 + torsoDrop;
  const headX = cx + leanX + side * 1.5;

  // Dramatic Flowing Twin Hair Plumes + Rose Ribbons (sweeping out wide to create unmistakable female silhouette!)
  const hairZ = front >= 0 ? -3 : 9;
  const sweepDir = side === 0 ? 1 : -Math.sign(side);
  cv.capsule(headX - 5, headY + 1, headX - 18 + sweepDir * 3, 39 + torsoDrop, 3.8, 2.2, (nx, ny) => shadeRamp(hair, nx, ny), hairZ);
  cv.capsule(headX + 5, headY + 1, headX + 18 + sweepDir * 3, 38 + torsoDrop, 3.8, 2.2, (nx, ny) => shadeRamp(hair, nx, ny), hairZ);
  // Flowing crimson ribbon tails fluttering outward
  cv.capsule(headX - 8, headY + 4, headX - 24, 46 + torsoDrop, 2.0, 1.2, (nx, ny) => shadeRamp(ribbon, nx, ny), hairZ - 1);
  cv.capsule(headX + 8, headY + 4, headX + 24, 45 + torsoDrop, 2.0, 1.2, (nx, ny) => shadeRamp(ribbon, nx, ny), hairZ - 1);

  // Graceful Slender Boots (grounded strictly at row 67)
  const stanceW = 6.2 * (1 - Math.abs(side) * 0.3);
  const legSwing = isActive ? 3.5 : isWindup ? -2 : 0;
  const lFootX = cx - stanceW + side * 2 - legSwing;
  const rFootX = cx + stanceW + side * 2 + legSwing;

  cv.capsule(cx - stanceW * 0.7 + leanX * 0.4, 48, lFootX, 65, 3.2, 2.4, (nx, ny, d, t) =>
    shadeRamp(t > 0.3 ? cuirass : skin, nx, ny), 2);
  cv.capsule(cx + stanceW * 0.7 + leanX * 0.4, 48, rFootX, 65, 3.2, 2.4, (nx, ny, d, t) =>
    shadeRamp(t > 0.3 ? cuirass : skin, nx, ny), 2);
  cv.ellipse(lFootX + side * 1.2, 66.2, 3.6, 1.8, (nx, ny) => shadeRamp(gold, nx, ny), 3);
  cv.ellipse(rFootX + side * 1.2, 66.2, 3.6, 1.8, (nx, ny) => shadeRamp(gold, nx, ny), 3);

  // Dramatic Flared Pleated Battle-Skirt / Coat-Tails (cinched waist -> wide 34-col flared hem!)
  cv.trapezoid(cx + leanX * 0.75, waistY, 56, 10.5 * widthScale, 34 * (1 - Math.abs(side) * 0.14), (nx, t) => {
    const pleat = Math.sin(nx * 14) * 0.25;
    if (t > 0.86) return shadeRamp(gold, nx, 0);
    if (Math.abs(nx) < 0.14) return shadeRamp(ribbon, nx, t - 0.5);
    return shadeRamp(skirt, nx + pleat, t - 0.5);
  }, 4, 0, -side * 3);

  // Hourglass Cinched Corseted Cuirass (slender shoulders -> narrow 9-col waist!)
  cv.trapezoid(cx + leanX, shoulderY, waistY + 1, 16.5 * widthScale, 9.5 * widthScale, (nx, t) => {
    if (t > 0.80) return shadeRamp(gold, nx, 0);
    if (Math.abs(nx) < 0.18 && t < 0.55) return shadeRamp(ribbon, nx, t - 0.4);
    return shadeRamp(cuirass, nx, t - 0.5);
  }, 5);

  // Sculpted Delicate Wing-Tip Shoulder Mantles (smaller & sleeker than Sev's heavy pauldrons)
  const shSpan = 8.8 * widthScale;
  cv.ellipse(cx + leanX - shSpan, shoulderY + 1, 4.2, 2.6, (nx, ny) => shadeRamp(gold, nx, ny), 6, -0.35);
  cv.ellipse(cx + leanX + shSpan, shoulderY + 1, 4.2, 2.6, (nx, ny) => shadeRamp(gold, nx, ny), 6, 0.35);

  // Jeweled Collar Choker (NECK socket anchor)
  cv.ellipse(cx + leanX, shoulderY - 1.5, 5.5 * widthScale, 2.0, (nx, ny) => shadeRamp(ribbon, nx, ny), 7);

  // Slender Unarmed Arms (poised dancer stance, clean hands for sockets)
  const lHandX = cx + leanX - (13.5 * widthScale) + (isWindup ? -4 : isActive ? 5 : 0);
  const lHandY = 37 + torsoDrop + (isWindup ? -6 : isActive ? -4 : 0);
  const rHandX = cx + leanX + (14.5 * widthScale) + (isWindup ? 5 : isActive ? 8 : 0);
  const rHandY = 36 + torsoDrop + (isWindup ? -9 : isActive ? -5 : 0);

  const lArmZ = side > 0.3 ? -1 : 6;
  const rArmZ = side < -0.3 ? -1 : 6;
  cv.capsule(cx + leanX - shSpan, shoulderY + 3, lHandX, lHandY, 2.4, 1.9, (nx, ny, d, t) =>
    shadeRamp(t > 0.55 ? cuirass : skin, nx, ny), lArmZ);
  cv.ellipse(lHandX, lHandY, 2.3, 2.1, (nx, ny) => shadeRamp(skin, nx, ny), lArmZ + 1);

  cv.capsule(cx + leanX + shSpan, shoulderY + 3, rHandX, rHandY, 2.4, 1.9, (nx, ny, d, t) =>
    shadeRamp(t > 0.55 ? cuirass : skin, nx, ny), rArmZ);
  cv.ellipse(rHandX, rHandY, 2.3, 2.1, (nx, ny) => shadeRamp(skin, nx, ny), rArmZ + 1);

  // Head + Silver Tiara + Expressive Face
  cv.ellipse(headX, headY, 5.6, 5.8, (nx, ny) => shadeRamp(front < -0.3 ? hair : skin, nx, ny), 8);
  cv.ellipse(headX, headY - 3.2, 6.8, 3.8, (nx, ny) => shadeRamp(hair, nx, ny), 9);
  // Valkyrie Tiara Crest
  cv.capsule(headX - 5.5, headY - 3.5, headX, headY - 6.8, 1.2, 1.4, (nx, ny) => shadeRamp(gold, nx, ny), 10);
  cv.capsule(headX + 5.5, headY - 3.5, headX, headY - 6.8, 1.2, 1.4, (nx, ny) => shadeRamp(gold, nx, ny), 10);
  if (front >= -0.1) {
    const eyeOff = side * 2.0;
    cv.plot(headX - 2.0 + eyeOff, headY + 0.5, '*', '#f43f5e', 11);
    cv.plot(headX + 2.0 + eyeOff, headY + 0.5, '*', '#f43f5e', 11);
  }

  return {
    frame: cv.toRleFrame(),
    sockets: {
      GROUND_ANCHOR: makeSocket(cx, 67),
      CHEST_CORE: makeSocket(cx + leanX, 30 + torsoDrop),
      NECK: makeSocket(cx + leanX, shoulderY - 1.5),
      LEFT_HAND: makeSocket(lHandX, lHandY),
      RIGHT_HAND: makeSocket(rHandX, rHandY),
      WEAPON_TIP_R: makeSocket(rHandX + side * 4, rHandY - 4),
      HAND_CAST_L: makeSocket(lHandX, lHandY),
      CROWN_APEX: makeSocket(headX, headY - 7),
      BACK_WING_L: makeSocket(cx + leanX + 15, shoulderY),
      BACK_WING_R: makeSocket(cx + leanX - 15, shoulderY),
    },
  };
}

/**
 * 3. HUNCHED DIGITIGRADE WEREWOLF (Locked Body Plan: hunched forward spine, heavy shaggy mane,
 *    long muscular clawed forelimbs, bent digitigrade hind legs & ankles, lupine muzzle, swept tail)
 */
function buildWerewolfFrame(pal, dir, pose, isFemaleAlpha = false) {
  const cv = new AsciiCanvas(pal);
  const dv = DIR_VEC[dir];
  const side = dv.side;
  const front = dv.facingFront;
  const cx = 64;

  const isWindup = pose === 'windup';
  const isActive = pose === 'active';
  const facingSign = side === 0 ? 1 : Math.sign(side);
  const profileWeight = Math.abs(side);

  // Palette: Moonlit charcoal/obsidian wolf for Sev, Silver-Ash huntress wolf with crimson wraps for SevF
  const fur = isFemaleAlpha
    ? ['#e2e8f0', '#94a3b8', '#64748b', '#334155', '#1e293b']
    : ['#94a3b8', '#64748b', '#475569', '#27303f', '#141923'];
  const mane = isFemaleAlpha
    ? ['#f8fafc', '#cbd5e1', '#94a3b8', '#475569', '#1e293b']
    : ['#cbd5e1', '#7c8ba1', '#4b5563', '#2d3748', '#111827'];
  const claw = ['#fef9c3', '#f1f5f9', '#94a3b8', '#475569', '#1e293b'];
  const accent = isFemaleAlpha
    ? ['#fda4af', '#e11d48', '#9f1239', '#660b26', '#3b0515']
    : ['#fbbf24', '#d97706', '#92400e', '#5c280a', '#361505'];

  // Key hunched beast anatomical landmarks (head sits LOW & FORWARD relative to massive hunched back!)
  const hipX = cx - side * 12;
  const hipY = 44;
  const humpX = cx + side * 2 + (isActive ? side * 4 : 0);
  const humpY = isWindup ? 23 : isActive ? 27 : 25;
  const chestX = cx + side * 10 + (isActive ? side * 5 : 0);
  const chestY = 34 + (isActive ? 2 : 0);
  const headX = cx + side * 18 + (isActive ? side * 5 : isWindup ? -side * 3 : 0);
  const headY = isWindup ? 21 : isActive ? 28 : 25; // Hunched low forward head!

  // 1. Bushy Swept Lupine Tail (extending back behind haunches — unmistakable wolf silhouette!)
  const tailBaseX = hipX - side * 6;
  const tailTipX = hipX - (profileWeight > 0.2 ? facingSign * 26 : 20);
  const tailTipY = hipY - 12 + (isActive ? -4 : 0);
  cv.capsule(tailBaseX, hipY, (tailBaseX + tailTipX) * 0.5, hipY - 4, 4.8, 5.6, (nx, ny) => shadeRamp(mane, nx, ny), -3);
  cv.capsule((tailBaseX + tailTipX) * 0.5, hipY - 4, tailTipX, tailTipY, 5.2, 2.2, (nx, ny) => shadeRamp(mane, nx, ny), -3);

  // 2. BENT DIGITIGRADE HIND LEGS (femur forward -> knee -> backward-thrust hock/ankle -> high clawed paw at row 67)
  const legSpread = profileWeight > 0.6 ? 6 : 12;
  const drawDigitigradeLeg = (sideOff, zBase, strideOff) => {
    const lxHip = hipX + sideOff * (1 - profileWeight * 0.55);
    const kneeX = lxHip + side * 9 + sideOff * 0.3 + strideOff;
    const kneeY = 50;
    const hockX = lxHip - side * 8 + sideOff * 0.35 - strideOff * 0.4; // Classic digitigrade backward-bent ankle!
    const hockY = 58;
    const pawX = lxHip + side * 3 + sideOff * 0.35 + strideOff * 0.5;
    const pawY = 66;
    cv.capsule(lxHip, hipY, kneeX, kneeY, 6.0, 4.8, (nx, ny) => shadeRamp(fur, nx, ny), zBase);
    cv.capsule(kneeX, kneeY, hockX, hockY, 4.4, 3.4, (nx, ny) => shadeRamp(fur, nx, ny), zBase);
    cv.capsule(hockX, hockY, pawX, pawY, 3.2, 2.8, (nx, ny) => shadeRamp(fur, nx, ny), zBase + 1);
    // Spread clawed beast foot anchored at row 67
    cv.ellipse(pawX + side * 2, 66.3, 5.2, 2.3, (nx, ny) => shadeRamp(fur, nx, ny), zBase + 1);
    cv.plot(pawX + side * 4 + 3, 67, '/', claw[0], zBase + 2);
    cv.plot(pawX + side * 4, 67, '|', claw[0], zBase + 2);
    cv.plot(pawX + side * 4 - 3, 67, '\\', claw[0], zBase + 2);
  };
  drawDigitigradeLeg(-legSpread, side > 0 ? 0 : 2, isActive ? -3 : 0);
  drawDigitigradeLeg(legSpread, side > 0 ? 2 : 0, isActive ? 3 : 0);

  // 3. Hunched Lupine Spine & Tapered Ribcage (massive hunched dorsal arch -> lean wolf waist)
  cv.capsule(hipX, hipY, humpX, humpY + 5, 9.5, 13.5, (nx, ny) => shadeRamp(fur, nx, ny), 3);
  cv.ellipse(chestX, chestY, isFemaleAlpha ? 12.5 : 14.5, 11.5, (nx, ny) => shadeRamp(fur, nx, ny), 4);
  // Tattered crimson/amber war-sash around narrow wolf waist
  cv.capsule(hipX - 4, hipY - 3, hipX + 6, hipY + 2, 3.2, 3.2, (nx, ny) => shadeRamp(accent, nx, ny), 5);

  // 4. HEAVY SHAGGY SHOULDER MANE (jagged layered fur spikes framing hunched dorsal back & neck!)
  const maneW = isFemaleAlpha ? 16 : 19;
  cv.ellipse(humpX + side * 3, humpY + 2, maneW, 12.5, (nx, ny, d) => {
    const spike = Math.sin(Math.atan2(ny, nx) * 10) * 0.15;
    if (d + spike > 1.05) return null;
    return shadeRamp(mane, nx, ny);
  }, 6);
  // Dramatic dorsal mane tufts projecting off the hunched back
  for (let i = -3; i <= 3; i++) {
    const tx = humpX + i * 4.2 - side * 2;
    const ty = humpY - 7 + Math.abs(i) * 1.4;
    cv.capsule(tx, ty + 6, tx - side * 4 + i * 1.4, ty - 4, 2.8, 1.0, (nx, ny) => shadeRamp(mane, nx, ny), 6);
  }

  // 5. ELONGATED MUSCULAR FORELIMBS + MASSIVE CLAWED PAWS (hanging low past knees!)
  const shW = profileWeight > 0.6 ? 7 : (isFemaleAlpha ? 15 : 18);
  const lElbowX = chestX - shW - (isWindup ? 5 : 2);
  const lElbowY = 44 + (isWindup ? -6 : isActive ? -2 : 0);
  const lHandX = lElbowX - (isWindup ? 6 : -3) + side * 6;
  const lHandY = isWindup ? 34 : isActive ? 45 : 56; // Long hanging gorilla/werewolf forelimbs!

  const rElbowX = chestX + shW + (isWindup ? 4 : 3);
  const rElbowY = 43 + (isWindup ? -10 : isActive ? -4 : 0);
  const rHandX = rElbowX + (isWindup ? 7 : isActive ? 11 : 2) + side * 6;
  const rHandY = isWindup ? 28 : isActive ? 42 : 55;

  const lArmZ = side > 0.35 ? 1 : 7;
  const rArmZ = side < -0.35 ? 1 : 7;

  const drawForelimb = (sx, sy, ex, ey, hx, hy, z) => {
    cv.capsule(sx, sy, ex, ey, 5.2, 4.4, (nx, ny) => shadeRamp(fur, nx, ny), z);
    cv.capsule(ex, ey, hx, hy, 4.5, 4.0, (nx, ny, d, t) =>
      shadeRamp(t > 0.72 ? accent : fur, nx, ny), z + 1);
    // Broad clawed beast hand + 3 distinct crescent claws
    cv.ellipse(hx, hy, 4.2, 3.6, (nx, ny) => shadeRamp(fur, nx, ny), z + 1);
    for (let k = -1; k <= 1; k++) {
      cv.capsule(hx + k * 2.2, hy + 1.5, hx + k * 3.4 + side * 2, hy + 6.5, 1.1, 0.5,
        () => ({ ch: k === 0 ? '|' : k < 0 ? '/' : '\\', hex: claw[0] }), z + 2);
    }
  };
  drawForelimb(chestX - shW * 0.75, chestY - 2, lElbowX, lElbowY, lHandX, lHandY, lArmZ);
  drawForelimb(chestX + shW * 0.75, chestY - 2, rElbowX, rElbowY, rHandX, rHandY, rArmZ);

  // 6. LUPINE HEAD, PROJECTING MUZZLE, POINTED WOLF EARS & GLOWING EYES
  cv.ellipse(headX, headY, 7.2, 6.4, (nx, ny) => shadeRamp(mane, nx, ny), 8);
  // Pointed tall swept wolf ears
  cv.capsule(headX - 4, headY - 4, headX - 8 - side * 3, headY - 14, 2.6, 0.9, (nx, ny) => shadeRamp(fur, nx, ny), 9);
  cv.capsule(headX + 4, headY - 4, headX + 8 - side * 3, headY - 14, 2.6, 0.9, (nx, ny) => shadeRamp(fur, nx, ny), 9);
  // Snout / Muzzle projecting outward in facing direction
  const snoutX = headX + side * 8.5;
  const snoutY = headY + (front > 0 ? 3.5 : 1.5);
  if (front >= -0.35) {
    cv.capsule(headX, headY + 1, snoutX, snoutY, 4.6, 2.6, (nx, ny) => shadeRamp(fur, nx, ny), 9);
    // Fang highlights under muzzle
    cv.plot(snoutX - 1.5, snoutY + 2.5, 'v', claw[0], 10);
    cv.plot(snoutX + 1.5, snoutY + 2.5, 'v', claw[0], 10);
    // Glowing fierce wolf eyes
    const eyeHex = isFemaleAlpha ? '#38bdf8' : '#f59e0b';
    cv.plot(headX - 2.4 + side * 3, headY - 1.2, '@', eyeHex, 11);
    cv.plot(headX + 2.4 + side * 3, headY - 1.2, '@', eyeHex, 11);
  }

  return {
    frame: cv.toRleFrame(),
    sockets: {
      GROUND_ANCHOR: makeSocket(cx, 67),
      CHEST_CORE: makeSocket(chestX, chestY),
      NECK: makeSocket(humpX + side * 6, humpY + 5),
      LEFT_HAND: makeSocket(lHandX, lHandY),
      RIGHT_HAND: makeSocket(rHandX, rHandY),
      WEAPON_TIP_R: makeSocket(rHandX + side * 5, rHandY + 4),
      HAND_CAST_L: makeSocket(lHandX, lHandY),
      CROWN_APEX: makeSocket(headX, headY - 12),
      BACK_WING_L: makeSocket(humpX + 14, humpY),
      BACK_WING_R: makeSocket(humpX - 14, humpY),
    },
  };
}

function main() {
  const pack = JSON.parse(fs.readFileSync(PACK_PATH, 'utf8'));
  const pal = createPaletteManager(pack.palette);

  const rebuildSpecs = [
    {
      id: 'hero_sev_base',
      displayName: 'Sev (Vanguard — Reconstructed)',
      archetype: 'humanoid_vanguard_male',
      builder: (dir, pose) => buildSevBaseFrame(pal, dir, pose),
    },
    {
      id: 'hero_sevf_base',
      displayName: 'SevF (Blade-Dancer — Reconstructed)',
      archetype: 'humanoid_bladedancer_female',
      builder: (dir, pose) => buildSevFBaseFrame(pal, dir, pose),
    },
    {
      id: 'hero_sev_werewolf',
      displayName: 'Sev Werewolf (Hunched Digitigrade Beast)',
      archetype: 'hunched_digitigrade_beast',
      builder: (dir, pose) => buildWerewolfFrame(pal, dir, pose, false),
    },
    {
      id: 'hero_sevf_werewolf',
      displayName: 'SevF Werewolf (Hunched Digitigrade Huntress)',
      archetype: 'hunched_digitigrade_beast',
      builder: (dir, pose) => buildWerewolfFrame(pal, dir, pose, true),
    },
  ];

  for (const spec of rebuildSpecs) {
    const ent = pack.entities[spec.id];
    if (!ent) throw new Error(`Missing entity ${spec.id}`);
    ent.displayName = spec.displayName;
    ent.archetype = spec.archetype;
    ent.reconstructedWave = 'wave1_calibration_v1';
    ent.poses = { idle: {}, windup: {}, active: {} };
    ent.dirs = {};
    ent.neutralSockets = {};
    for (const dir of DIRS) {
      for (const pose of POSES) {
        const res = spec.builder(dir, pose);
        ent.poses[pose][dir] = res.frame;
        if (pose === 'idle') {
          ent.dirs[dir] = res.frame;
          ent.neutralSockets[dir] = res.sockets;
        }
      }
    }
  }

  // PRESERVE Fire/Ice Valkyrie wing frames 100% untouched; ONLY ensure NECK/LEFT_HAND/RIGHT_HAND socket aliases exist
  for (const valkId of ['hero_sev_sunfire', 'hero_sevf_sunfire', 'hero_sev_ice', 'hero_sevf_ice']) {
    const ent = pack.entities[valkId];
    if (!ent) continue;
    ent.valkyrieWingsPreserved = true;
    for (const dir of DIRS) {
      const sock = ent.neutralSockets?.[dir];
      if (!sock) continue;
      if (!sock.NECK && sock.CHEST_CORE) {
        sock.NECK = makeSocket(sock.CHEST_CORE.cell[0], sock.CHEST_CORE.cell[1] - 4);
      }
      if (!sock.LEFT_HAND && sock.HAND_CAST_L) {
        sock.LEFT_HAND = sock.HAND_CAST_L;
      }
      if (!sock.RIGHT_HAND && sock.WEAPON_TIP_R) {
        sock.RIGHT_HAND = makeSocket(Math.round((sock.CHEST_CORE.cell[0] + sock.WEAPON_TIP_R.cell[0]) * 0.5), sock.CHEST_CORE.cell[1] + 5);
      }
    }
  }

  fs.writeFileSync(PACK_PATH, JSON.stringify(pack));
  console.log('Reconstructed 4 priority heroes (Sev, SevF, Sev Werewolf, SevF Werewolf) & preserved Valkyrie Fire/Ice wings.');
  console.log('Palette size:', pack.palette.length);
}

main();
