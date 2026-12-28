/**
 * KIZUNA STAGE-2 17-BOSS COMBAT CHOREOGRAPHER — PIPELINE v5 (2D CANVAS + 3D-BAKED ASCII PROJECTILES + 1:1 HITBOXES)
 *
 * Pure ES module loaded by KIZUNA_CREATOR_SANDBOX.html for all 17 Stage-2 bosses:
 *   honeybear, wobble, librarian, gargantua, dreadnot, starweaver, bananqueen,
 *   timeoracle, sugarplum, thorndjinn, leviathan, indie, sora, pip, pop, hollowwarden, porkking
 *
 * Pipeline v5 Guarantees:
 *   - ZERO TBD stubs across all 17 Stage-2 bosses (119/119 active attacks!)
 *   - Unified 1:1 Hitbox Registration (g.registerHitbox) locked to STAGE2_RANGE_SPECS
 *     with 85% inner hurtbox / 85-100% GRAZE / FAIR_OHK support on both Layer 2 & Layer 12
 *   - Canon Law 1: Muted ASCII restraint (crisp zero-blur tokens, pure ASCII glyphs + 3D-baked sprites)
 *   - Strict Z-Order: Layer 2 telegraphs under boss/player, Layer 4/9 ambient depth-sorted, Layer 12 active effects
 *   - Interactive 1-HP Minion Swat support across Honey Bear bees, Sugar Plum Nutcrackers,
 *     Indie Snakes, Pip/Pop Mirror Decoys, Hollow Warden Wisps, and Pork King Hoglets
 */

import {
  buildAuthoritativeAttackEnvelope,
  getWobbleA01RunDisplacement,
} from '../game/attack_spatial_contract.mjs';
import { getCanonicalBossAttackSpec } from '../game/boss_attack_catalog.mjs';
import { FLOOR_SQUASH } from './projection_38deg.mjs';

export const STAGE2_BOSS_THEMES = {
  hollowwarden: { primary: '#94a3b8', glow: '#f59e0b', accent: '#f1f5f9', dark: '#1e293b' },
  honeybear:    { primary: '#f59e0b', glow: '#facc15', accent: '#dc2626', dark: '#78350f' },
  wobble:       { primary: '#38bdf8', glow: '#facc15', accent: '#a855f7', dark: '#1e3a5f' },
  librarian:    { primary: '#818cf8', glow: '#38bdf8', accent: '#fef3c7', dark: '#312e81' },
  gargantua:    { primary: '#d2aa86', glow: '#ff6b1a', accent: '#67e8f9', dark: '#3d3028' },
  dreadnot:     { primary: '#d4af37', glow: '#f43f5e', accent: '#38bdf8', dark: '#111622' },
  starweaver:   { primary: '#fde047', glow: '#a855f7', accent: '#ffffff', dark: '#1e1b4b' },
  bananqueen:   { primary: '#eab308', glow: '#facc15', accent: '#fef08a', dark: '#5a1e2e' },
  timeoracle:   { primary: '#e2a93b', glow: '#fde047', accent: '#7ef3ff', dark: '#1f2533' },
  sugarplum:    { primary: '#f472b6', glow: '#fde0ff', accent: '#b89fb8', dark: '#331d38' },
  thorndjinn:   { primary: '#7a9470', glow: '#fef08a', accent: '#4b5944', dark: '#20261f' },
  leviathan:    { primary: '#06b6d4', glow: '#67e8f9', accent: '#be123c', dark: '#0c2834' },
  indie:        { primary: '#d97706', glow: '#facc15', accent: '#a855f7', dark: '#451a03' },
  sora:         { primary: '#3b82f6', glow: '#facc15', accent: '#ef4444', dark: '#1e1b4b' },
  pip:          { primary: '#fde68a', glow: '#fef08a', accent: '#ffffff', dark: '#78582c' },
  pop:          { primary: '#c084fc', glow: '#9333ea', accent: '#f5d0fe', dark: '#150d1e' },
  porkking:     { primary: '#ef4444', glow: '#facc15', accent: '#fda4af', dark: '#450a0a' }
};

/* ============================================================================
 * LOCKED 1:1 RANGE & THREAT SPECS (SINGLE SOURCE OF TRUTH WITH PIPELINE v5)
 * ============================================================================ */
export const STAGE2_RANGE_SPECS = {
  honeybear: {
    A01: { threat: 'DODGE_ONLY',             rangePx: 350, halfW: 46 },
    A02: { threat: 'DODGE_ONLY',             rangePx: 460, halfW: 34 },
    A03: { threat: 'DODGE_ONLY',             rangePx: 220, halfW: 48 },
    A04: { threat: 'INTERACTIVE_1HP_MINION', rangePx: 145, aoeR: 138 },
    A05: { threat: 'INTERACTIVE_1HP_MINION', rangePx: 270, aoeR: 102 },
    A06: { threat: 'ZONING_AOE',             rangePx: 260, aoeR: 96 },
    A07: { threat: 'FAIR_OHK',               rangePx: 520, halfW: 26 }
  },
  wobble: {
    A01: { threat: 'DODGE_ONLY',             rangePx: 290, halfW: 54 },
    A02: { threat: 'DODGE_ONLY',             rangePx: 146, aoeR: 146 },
    A03: { threat: 'DODGE_ONLY',             rangePx: 390, halfW: 36 },
    A04: { threat: 'ZONING_AOE',             rangePx: 195, aoeR: 184 },
    A05: { threat: 'ZONING_AOE',             rangePx: 280, aoeR: 94 },
    A06: { threat: 'ZONING_AOE',             rangePx: 295, aoeR: 62 },
    A07: { threat: 'FAIR_OHK',               rangePx: 510, halfW: 30 }
  },
  librarian: {
    A01: { threat: 'DODGE_ONLY',             rangePx: 420, halfW: 32 },
    A02: { threat: 'DODGE_ONLY',             rangePx: 255, aoeR: 235 },
    A03: { threat: 'DODGE_ONLY',             rangePx: 265, aoeR: 245 },
    A04: { threat: 'ZONING_AOE',             rangePx: 300, aoeR: 56 },
    A05: { threat: 'ZONING_AOE',             rangePx: 220, aoeR: 158 },
    A06: { threat: 'DODGE_ONLY',             rangePx: 215, halfW: 52 },
    A07: { threat: 'FAIR_OHK',               rangePx: 500, halfW: 28 }
  },
  gargantua: {
    A01: { threat: 'DODGE_ONLY',             rangePx: 440, halfW: 36 },
    A02: { threat: 'ZONING_AOE',             rangePx: 320, aoeR: 88 },
    A03: { threat: 'DODGE_ONLY',             rangePx: 225, halfW: 48 },
    A04: { threat: 'DODGE_ONLY',             rangePx: 245, halfW: 44 },
    A05: { threat: 'DODGE_ONLY',             rangePx: 170, aoeR: 154 },
    A06: { threat: 'SELF_BUFF',              rangePx: 160, aoeR: 146 },
    A07: { threat: 'FAIR_OHK',               rangePx: 520, halfW: 32 }
  },
  dreadnot: {
    A01: { threat: 'DODGE_ONLY',             rangePx: 430, halfW: 28 },
    A02: { threat: 'DODGE_ONLY',             rangePx: 460, halfW: 46 },
    A03: { threat: 'DODGE_ONLY',             rangePx: 520, halfW: 16 },
    A04: { threat: 'DODGE_ONLY',             rangePx: 520, halfW: 42 },
    A05: { threat: 'ZONING_AOE',             rangePx: 320, aoeR: 72 },
    A06: { threat: 'DODGE_ONLY',             rangePx: 410, halfW: 36 },
    A07: { threat: 'FAIR_OHK',               rangePx: 240, aoeR: 136 }
  },
  starweaver: {
    A01: { threat: 'DODGE_ONLY',             rangePx: 440, halfW: 28 },
    A02: { threat: 'DODGE_ONLY',             rangePx: 360, aoeR: 92 },
    A03: { threat: 'DODGE_ONLY',             rangePx: 480, halfW: 30 },
    A04: { threat: 'ZONING_AOE',             rangePx: 340, halfW: 22 },
    A05: { threat: 'ZONING_AOE',             rangePx: 320, halfW: 24 },
    A06: { threat: 'ZONING_AOE',             rangePx: 240, aoeR: 175 },
    A07: { threat: 'FAIR_OHK',               rangePx: 265, aoeR: 210 }
  },
  bananqueen: {
    A01: { threat: 'ZONING_AOE',             rangePx: 260, aoeR: 62 },
    A02: { threat: 'ZONING_AOE',             rangePx: 330, aoeR: 86 },
    A03: { threat: 'DODGE_ONLY',             rangePx: 205, halfW: 52 },
    A04: { threat: 'SELF_BUFF',              rangePx: 210, halfW: 44 },
    A05: { threat: 'ZONING_AOE',             rangePx: 310, aoeR: 68 },
    A06: { threat: 'ZONING_AOE',             rangePx: 320, aoeR: 62 },
    A07: { threat: 'FAIR_OHK',               rangePx: 480, halfW: 38 }
  },
  timeoracle: {
    A01: { threat: 'DODGE_ONLY',             rangePx: 420, halfW: 34 },
    A02: { threat: 'ZONING_AOE',             rangePx: 235, halfW: 38 },
    A03: { threat: 'ZONING_AOE',             rangePx: 260, aoeR: 126 },
    A04: { threat: 'SELF_BUFF',              rangePx: 148, aoeR: 138 },
    A05: { threat: 'DODGE_ONLY',             rangePx: 235, halfW: 50 },
    A06: { threat: 'ZONING_AOE',             rangePx: 340, halfW: 36 },
    A07: { threat: 'FAIR_OHK',               rangePx: 315, aoeR: 295 }
  },
  sugarplum: {
    A01: { threat: 'DODGE_ONLY',             rangePx: 420, halfW: 24 },
    A02: { threat: 'DODGE_ONLY',             rangePx: 280, aoeR: 255 },
    A03: { threat: 'DODGE_ONLY',             rangePx: 340, halfW: 44 },
    A04: { threat: 'DODGE_ONLY',             rangePx: 195, halfW: 48 },
    A05: { threat: 'INTERACTIVE_1HP_MINION', rangePx: 320, halfW: 32 },
    A06: { threat: 'ZONING_AOE',             rangePx: 225, aoeR: 162 },
    A07: { threat: 'FAIR_OHK',               rangePx: 490, halfW: 52 }
  },
  thorndjinn: {
    A01: { threat: 'DODGE_ONLY',             rangePx: 320, halfW: 38 },
    A02: { threat: 'DODGE_ONLY',             rangePx: 370, halfW: 30 },
    A03: { threat: 'ZONING_AOE',             rangePx: 300, aoeR: 54 },
    A04: { threat: 'ZONING_AOE',             rangePx: 245, aoeR: 185 },
    A05: { threat: 'DODGE_ONLY',             rangePx: 178, aoeR: 168 },
    A06: { threat: 'ZONING_AOE',             rangePx: 285, aoeR: 108 },
    A07: { threat: 'FAIR_OHK',               rangePx: 520, halfW: 34 }
  },
  leviathan: {
    A01: { threat: 'DODGE_ONLY',             rangePx: 450, halfW: 34 },
    A02: { threat: 'ZONING_AOE',             rangePx: 295, aoeR: 72 },
    A03: { threat: 'ZONING_AOE',             rangePx: 225, aoeR: 205 },
    A04: { threat: 'SELF_BUFF',              rangePx: 168, aoeR: 155 },
    A05: { threat: 'DODGE_ONLY',             rangePx: 410, halfW: 42 },
    A06: { threat: 'ZONING_AOE',             rangePx: 280, aoeR: 88 },
    A07: { threat: 'FAIR_OHK',               rangePx: 260, aoeR: 154 }
  },
  indie: {
    A01: { threat: 'DODGE_ONLY',             rangePx: 215, aoeR: 186 },
    A02: { threat: 'DODGE_ONLY',             rangePx: 370, halfW: 26 },
    A03: { threat: 'ZONING_AOE',             rangePx: 240, aoeR: 112 },
    A04: { threat: 'ZONING_AOE',             rangePx: 255, aoeR: 76 },
    A05: { threat: 'INTERACTIVE_1HP_MINION', rangePx: 285, aoeR: 88 },
    A06: { threat: 'DODGE_ONLY',             rangePx: 480, halfW: 50 },
    A07: { threat: 'FAIR_OHK',               rangePx: 540, halfW: 18 }
  },
  sora: {
    A01: { threat: 'DODGE_ONLY',             rangePx: 280, halfW: 44 },
    A02: { threat: 'DODGE_ONLY',             rangePx: 410, halfW: 36 },
    A03: { threat: 'DODGE_ONLY',             rangePx: 420, halfW: 34 },
    A04: { threat: 'DODGE_ONLY',             rangePx: 195, halfW: 54 },
    A05: { threat: 'ZONING_AOE',             rangePx: 295, aoeR: 96 },
    A06: { threat: 'ZONING_AOE',             rangePx: 255, aoeR: 108 },
    A07: { threat: 'FAIR_OHK',               rangePx: 260, aoeR: 198 }
  },
  pip: {
    A01: { threat: 'DODGE_ONLY',             rangePx: 225, aoeR: 150 },
    A02: { threat: 'DUO_TETHER',             rangePx: 330, halfW: 44 },
    A03: { threat: 'DODGE_ONLY',             rangePx: 225, aoeR: 204 },
    A04: { threat: 'INTERACTIVE_1HP_MINION', rangePx: 250, aoeR: 72 },
    A05: { threat: 'DUO_TETHER',             rangePx: 340, halfW: 28 },
    A06: { threat: 'INTERACTIVE_1HP_MINION', rangePx: 280, aoeR: 92 },
    A07: { threat: 'FAIR_OHK',               rangePx: 265, aoeR: 222 }
  },
  pop: {
    A01: { threat: 'DODGE_ONLY',             rangePx: 235, aoeR: 144 },
    A02: { threat: 'DUO_TETHER',             rangePx: 285, aoeR: 196 },
    A03: { threat: 'DODGE_ONLY',             rangePx: 215, aoeR: 146 },
    A04: { threat: 'INTERACTIVE_1HP_MINION', rangePx: 250, aoeR: 72 },
    A05: { threat: 'DUO_TETHER',             rangePx: 340, halfW: 28 },
    A06: { threat: 'INTERACTIVE_1HP_MINION', rangePx: 280, aoeR: 92 },
    A07: { threat: 'FAIR_OHK',               rangePx: 265, aoeR: 222 }
  },
  hollowwarden: {
    A01: { threat: 'DODGE_ONLY',             rangePx: 205, halfW: 54 },
    A02: { threat: 'DODGE_ONLY',             rangePx: 420, halfW: 32 },
    A03: { threat: 'DODGE_ONLY',             rangePx: 195, halfW: 56 },
    A04: { threat: 'ZONING_AOE',             rangePx: 250, aoeR: 132 },
    A05: { threat: 'INTERACTIVE_1HP_MINION', rangePx: 270, aoeR: 96 },
    A06: { threat: 'DODGE_ONLY',             rangePx: 340, halfW: 42 },
    A07: { threat: 'FAIR_OHK',               rangePx: 500, halfW: 36 }
  },
  porkking: {
    A01: { threat: 'DODGE_ONLY',             rangePx: 210, halfW: 58 },
    A02: { threat: 'DODGE_ONLY',             rangePx: 360, halfW: 48 },
    A03: { threat: 'ZONING_AOE',             rangePx: 280, aoeR: 106 },
    A04: { threat: 'DODGE_ONLY',             rangePx: 365, halfW: 28 },
    A05: { threat: 'INTERACTIVE_1HP_MINION', rangePx: 275, aoeR: 96 },
    A06: { threat: 'ZONING_AOE',             rangePx: 235, aoeR: 196 },
    A07: { threat: 'FAIR_OHK',               rangePx: 490, halfW: 44 }
  }
};

export function isStage2BossId(id) {
  return Boolean(id && Object.prototype.hasOwnProperty.call(STAGE2_BOSS_THEMES, id));
}

export function isStage2StubAttack(_bossId, _atkId) {
  // Pipeline v5: ZERO TBD stubs across all 17 Stage-2 bosses (119/119 active attacks)
  return false;
}

export function getStage2RangeSpec(bossId, atkId) {
  const local = STAGE2_RANGE_SPECS[bossId]?.[atkId];
  const canon = getCanonicalBossAttackSpec(bossId, atkId);
  if (canon) {
    return {
      threat: local?.threat || (canon.ohk ? 'FAIR_OHK' : 'DODGE_ONLY'),
      rangePx: canon.rangePx ?? local?.rangePx ?? 280,
      ...(canon.halfW != null ? { halfW: canon.halfW } : (local?.halfW != null ? { halfW: local.halfW } : {})),
      ...(canon.aoeR != null ? { aoeR: canon.aoeR } : (local?.aoeR != null ? { aoeR: local.aoeR } : {})),
      ...(canon.speed != null ? { speed: canon.speed } : {}),
    };
  }
  return local || { threat: 'DODGE_ONLY', rangePx: 280, halfW: 32, aoeR: 90 };
}

/**
 * Computes physical melee dash / bullrush / leap displacement for Stage-2 bosses
 * (excluding Honey Bear, whose bespoke Sandbox displacement stays untouched).
 */
export function getStage2ArenaDisplacement(bossId, atkId, fi, scaleMul = 1, aim = null) {
  if (!aim || bossId === 'honeybear') return { dx: 0, dy: 0, liftY: 0 };
  const s = scaleMul || 1;
  const spec = getStage2RangeSpec(bossId, atkId);
  const ux = aim.ux || 1;
  const uy = aim.uy || 0;
  let fwd = 0;
  let liftY = 0;

  // High-speed dashes & charges
  if (
    (bossId === 'hollowwarden' && atkId === 'A06') ||
    (bossId === 'porkking' && atkId === 'A02') ||
    (bossId === 'sora' && atkId === 'A01') ||
    (bossId === 'pip' && atkId === 'A02')
  ) {
    if (fi >= 6 && fi <= 12) {
      const u = Math.min(1, (fi - 5) / 6);
      fwd = Math.min(spec.rangePx * 0.55, 165) * s * u;
    } else if (fi >= 13) {
      const u = Math.max(0, 1 - (fi - 12) / 3);
      fwd = Math.min(spec.rangePx * 0.55, 165) * s * u;
    }
  } else if (bossId === 'wobble' && atkId === 'A01') {
    // Reconciled Royal Mallet Swipe forward stride synced 1:1 to attack_spatial_contract
    const d = getWobbleA01RunDisplacement(fi, aim.ang ?? Math.atan2(uy, ux), s);
    return { dx: d.dx, dy: d.dy, liftY: 0 };
  } else if (bossId === 'wobble' && atkId === 'A03') {
    // Mallet throw out (F6-F8), then Wobble charges forward to retrieve mallet (F8-F12)
    if (fi >= 8 && fi <= 12) {
      const u = Math.min(1, (fi - 7) / 4);
      fwd = spec.rangePx * 0.72 * s * u;
    } else if (fi > 12) {
      const ret = Math.max(0, 1 - (fi - 12) / 3);
      fwd = spec.rangePx * 0.72 * s * ret;
    }
  } else if (bossId === 'wobble' && atkId === 'A04') {
    // Airborne during windup (F3-F6), lands solidly on ground at F7 when hammer smash strikes!
    if (fi >= 3 && fi <= 6.5) {
      liftY = Math.sin(((fi - 2.5) / 4.5) * Math.PI) * 58 * s;
    }
  } else if (
    (bossId === 'porkking' && atkId === 'A06') ||
    (bossId === 'bananqueen' && atkId === 'A05')
  ) {
    // Leap-and-slam belly quake / meteor jump
    if (fi >= 4 && fi <= 9) {
      liftY = Math.sin(((fi - 3) / 6) * Math.PI) * 58 * s;
    }
  } else if (
    (bossId === 'porkking' && atkId === 'A01') ||
    (bossId === 'hollowwarden' && (atkId === 'A01' || atkId === 'A03')) ||
    (bossId === 'librarian' && atkId === 'A06') ||
    (bossId === 'bananqueen' && atkId === 'A03') ||
    (bossId === 'timeoracle' && atkId === 'A05') ||
    (bossId === 'sugarplum' && atkId === 'A04') ||
    (bossId === 'sora' && atkId === 'A04') ||
    (bossId === 'gargantua' && (atkId === 'A03' || atkId === 'A04' || atkId === 'A05'))
  ) {
    // Short committed melee lunge step directly along locked telegraph vector
    if (fi >= 6 && fi <= 11) {
      const u = Math.sin(((fi - 5) / 6) * Math.PI);
      fwd = (bossId === 'gargantua' && atkId === 'A05' ? 68 : 54) * s * u;
    }
  } else if (bossId === 'dreadnot' && (atkId === 'A03' || atkId === 'A04')) {
    // Ancient relic beam cannon brace + recoil kickback strictly along beam axis
    if (fi >= 7 && fi <= 11) {
      const kick = Math.sin(((fi - 6) / 5) * Math.PI);
      fwd = -20 * s * kick;
    }
  }

  return { dx: ux * fwd, dy: uy * fwd, liftY };
}

export function getStage2TickIntervalMs(bossId, atkId, fi) {
  if (atkId === 'A07') {
    if (fi >= 1 && fi <= 9) return 520; // ~4.7s fair OHK windup telegraph
    if (fi >= 10 && fi <= 13) return 115;
    return 180;
  }
  if (bossId === 'honeybear') {
    if (atkId === 'A01' && fi >= 3 && fi <= 13) return 118;
    if (atkId === 'A02' && fi >= 7 && fi <= 15) return 135;
    if (atkId === 'A03') {
      if (fi >= 1 && fi <= 4) return 210;
      if (fi >= 5 && fi <= 6) return 130;
      if (fi >= 7 && fi <= 12) return 235;
      return 185;
    }
    if ((atkId === 'A04' || atkId === 'A05') && fi >= 1 && fi <= 7) return 210;
    if (atkId === 'A06' && fi >= 3 && fi <= 13) return 210;
  }
  if (bossId === 'dreadnot' && (atkId === 'A02' || atkId === 'A04') && fi >= 1 && fi <= 7) return 520;
  if (bossId === 'wobble' && atkId === 'A06' && fi >= 2 && fi <= 13) return 260;
  if (bossId === 'leviathan' && (atkId === 'A05' || atkId === 'A06') && fi >= 2 && fi <= 12) return 280;
  if (bossId === 'starweaver' && atkId === 'A05' && fi >= 4 && fi <= 13) return 300;
  if (bossId === 'timeoracle' && atkId === 'A06' && fi >= 4 && fi <= 13) return 280;
  if ((bossId === 'hollowwarden' || bossId === 'porkking') && atkId === 'A05' && fi >= 3 && fi <= 12) return 210;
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

function getHoneyBearA01GroundAim(g) {
  const ox = Number.isFinite(g.baseGroundOriginX) ? g.baseGroundOriginX : g.groundOriginX;
  const oy = Number.isFinite(g.baseGroundOriginY) ? g.baseGroundOriginY : g.groundOriginY;
  const px = Number.isFinite(g.playerGroundX) ? g.playerGroundX : g.playerX;
  const py = Number.isFinite(g.playerGroundY) ? g.playerGroundY : g.playerY;
  const dx = px - ox;
  const dy = py - oy;
  const len = Math.max(40, Math.hypot(dx, dy));
  const ux = dx / len;
  const uy = dy / len;
  return { ox, oy, dx, dy, len, ux, uy, nx: -uy, ny: ux, ang: Math.atan2(dy, dx) };
}

function getClampedTarget(ox, oy, aim, maxRangePx, s) {
  const maxD = maxRangePx * s;
  const d = Math.min(aim.len, maxD);
  return { x: ox + aim.ux * d, y: oy + aim.uy * d, dist: d };
}

function reg(g, shape) {
  if (g && typeof g.registerHitbox === 'function' && shape) {
    g.registerHitbox(shape);
  }
}

function drawFloorRing(ctx, x, y, r, color, fillAlpha = 0.14, progress = 1, dashed = false) {
  const p = Math.max(0, Math.min(1, progress));
  const locked = p >= 0.82 && p < 1;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * FLOOR_SQUASH, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.globalAlpha = fillAlpha;
  ctx.fill();
  // Crisp outer 100% visual perimeter (WoW/D2 exact safe-edge boundary)
  ctx.globalAlpha = locked ? 0.96 : 0.82;
  ctx.strokeStyle = locked ? '#fef08a' : color;
  ctx.lineWidth = locked ? 2.6 : 2.0;
  if (dashed && !locked) ctx.setLineDash([7, 5]);
  ctx.stroke();
  ctx.setLineDash([]);
  // Advancing fill-wave ring reaching 100% right at active impact
  if (p > 0 && p < 1) {
    ctx.beginPath();
    ctx.ellipse(x, y, r * p, r * FLOOR_SQUASH * p, 0, 0, Math.PI * 2);
    ctx.globalAlpha = locked ? 0.34 : 0.24;
    ctx.fillStyle = color;
    ctx.fill();
    ctx.globalAlpha = 0.72;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.25;
    ctx.stroke();
  }
  ctx.restore();
}

function drawFloorLane(ctx, x0, y0, ang, len, halfW, color, progress = 0.5, isOhk = false) {
  const p = Math.max(0, Math.min(1, progress));
  const locked = p >= 0.82;
  ctx.save();
  ctx.translate(x0, y0);
  ctx.rotate(ang);
  // Base 100% corridor footprint
  ctx.fillStyle = color;
  ctx.globalAlpha = isOhk ? 0.16 : 0.11;
  ctx.fillRect(0, -halfW, len, halfW * 2);
  // Advancing WoW/D2 length-fill wave showing imminent sweep direction
  ctx.globalAlpha = isOhk ? 0.28 : 0.22;
  ctx.fillRect(0, -halfW, len * p, halfW * 2);
  // Inner rising intensity core
  ctx.globalAlpha = isOhk ? 0.24 : 0.18;
  ctx.fillRect(0, -halfW * p, len, halfW * 2 * p);
  // Directional motion chevrons (>>>) proving exact projectile/weapon travel path
  const step = Math.max(36, Math.min(72, len / 4));
  ctx.strokeStyle = locked ? '#fef08a' : color;
  ctx.globalAlpha = locked ? 0.76 : 0.48;
  ctx.lineWidth = 1.6;
  const chevH = Math.min(halfW * 0.62, 18);
  for (let cx = step * 0.5; cx < len - 14; cx += step) {
    ctx.beginPath();
    ctx.moveTo(cx - 8, -chevH);
    ctx.lineTo(cx + 6, 0);
    ctx.lineTo(cx - 8, chevH);
    ctx.stroke();
  }
  // Crisp outer 100% boundary (locks solid bright when aim is committed)
  ctx.globalAlpha = locked ? 0.96 : 0.84;
  ctx.strokeStyle = locked ? (isOhk ? '#fca5a5' : '#fef08a') : color;
  ctx.lineWidth = isOhk ? 2.6 : (locked ? 2.2 : 1.8);
  ctx.setLineDash(locked ? [] : (isOhk ? [10, 5] : [6, 5]));
  ctx.strokeRect(0, -halfW, len, halfW * 2);
  ctx.setLineDash([]);
  ctx.restore();
}

function drawFloorSweptSector(ctx, sec, fillStyle, strokeStyle, lineWidth = 1.8, dashed = false, sweepDir = 0, s = 1) {
  if (!sec || sec.rOuter <= sec.rInner) return;
  const a0 = sec.angCenter - sec.halfSpan;
  const a1 = sec.angCenter + sec.halfSpan;
  ctx.save();
  ctx.beginPath();
  ctx.arc(sec.cx, sec.cy, sec.rOuter, a0, a1, false);
  ctx.arc(sec.cx, sec.cy, sec.rInner, a1, a0, true);
  ctx.closePath();
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle && lineWidth > 0) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    if (dashed) ctx.setLineDash([6 * s, 5 * s]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Curved directional sweep chevron along the sector midline showing true arc travel
  if (sweepDir !== 0 && sec.halfSpan >= 0.14) {
    const rMid = (sec.rInner + sec.rOuter) * 0.5;
    const stepCount = sec.halfSpan >= 0.45 ? 3 : 2;
    ctx.strokeStyle = strokeStyle || 'rgba(254, 240, 138, 0.75)';
    ctx.lineWidth = Math.max(1.2 * s, lineWidth * 0.78);
    ctx.lineCap = 'round';
    for (let k = 0; k < stepCount; k++) {
      const frac = stepCount === 1 ? 0 : ((k / (stepCount - 1)) - 0.5) * 1.15;
      const a = sec.angCenter + frac * sec.halfSpan;
      const px = sec.cx + Math.cos(a) * rMid;
      const py = sec.cy + Math.sin(a) * rMid;
      const tx = -Math.sin(a) * sweepDir;
      const ty = Math.cos(a) * sweepDir;
      const rx = Math.cos(a);
      const ry = Math.sin(a);
      const tipX = px + tx * 6 * s;
      const tipY = py + ty * 6 * s;
      const wing = 6.5 * s;
      ctx.beginPath();
      ctx.moveTo(px - tx * 4 * s + rx * wing, py - ty * 4 * s + ry * wing);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(px - tx * 4 * s - rx * wing, py - ty * 4 * s - ry * wing);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Canon Law 1 — Muted ASCII restraint:
 * Pure ASCII glyphs rendered crisp without per-frame Gaussian blur passes.
 */
const STAGE2_AURA_STAMP_LRU = new Map();
const MAX_STAGE2_AURA_STAMPS = 32;

function getStage2GroundAuraStamp(hexColor) {
  const key = String(hexColor || '#38bdf8');
  if (STAGE2_AURA_STAMP_LRU.has(key)) {
    const hit = STAGE2_AURA_STAMP_LRU.get(key);
    STAGE2_AURA_STAMP_LRU.delete(key);
    STAGE2_AURA_STAMP_LRU.set(key, hit);
    return hit;
  }
  if (typeof document === 'undefined') return null;
  const size = 64;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (octx && typeof octx.createImageData === 'function' && typeof octx.putImageData === 'function') {
    const h = key.replace('#', '');
    const r = h.length >= 6 ? parseInt(h.slice(0, 2), 16) : 56;
    const g = h.length >= 6 ? parseInt(h.slice(2, 4), 16) : 189;
    const b = h.length >= 6 ? parseInt(h.slice(4, 6), 16) : 248;
    try {
      const img = octx.createImageData(size, size);
      const d = img.data;
      if (d && d.length >= size * size * 4) {
        const half = (size - 1) * 0.5;
        for (let y = 0; y < size; y++) {
          const dy = (y - half) / half;
          for (let x = 0; x < size; x++) {
            const dx = (x - half) / half;
            const dist = Math.hypot(dx, dy);
            if (dist > 1.0) continue;
            const t = Math.max(0, Math.min(1, (dist - 0.11) / 0.89));
            const idx = (y * size + x) * 4;
            d[idx] = r; d[idx + 1] = g; d[idx + 2] = b;
            d[idx + 3] = Math.round((1 - t) * 52);
          }
        }
        octx.putImageData(img, 0, 0);
      }
    } catch {}
  }
  if (STAGE2_AURA_STAMP_LRU.size >= MAX_STAGE2_AURA_STAMPS) {
    const oldestKey = STAGE2_AURA_STAMP_LRU.keys().next().value;
    if (oldestKey !== undefined) {
      const old = STAGE2_AURA_STAMP_LRU.get(oldestKey);
      if (old) { old.width = 0; old.height = 0; }
      STAGE2_AURA_STAMP_LRU.delete(oldestKey);
    }
  }
  STAGE2_AURA_STAMP_LRU.set(key, off);
  return off;
}

function drawAsciiToken(ctx, x, y, glyph, color, coreColor, sizePx, rot = 0, glowOn = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.font = `900 ${Math.round(sizePx)}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(glyph, 0, 0);
  ctx.fillStyle = coreColor || '#f8fafc';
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

function drawSpriteOrAscii(
  ctx, g, famKey, px, py, rot, cw, ch,
  fallbackGlyph, color, coreColor, sz, glowOn,
  stretchX = 1, stretchY = 1, anchorXFrac = 0.5, flipYOnLeft = true
) {
  const drew = g.drawProjSprite?.(ctx, famKey, px, py, rot, cw, ch, 1.0, color, stretchX, stretchY, anchorXFrac, flipYOnLeft);
  if (!drew) {
    drawAsciiToken(ctx, px, py, fallbackGlyph, color, coreColor, sz, rot, glowOn);
  }
  return drew;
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

/* ============================================================================
 * INTERACTIVE 1-HP MINION / DECOY SWAT SYSTEM (HONEY BEES + STAGE-2 MINIONS)
 * ============================================================================ */
function spawnHoneyBeeTriangleSwarm(sbState, originX, originY, nowMs, sourceTag) {
  if (!sbState) return null;
  if (!Array.isArray(sbState.honeyBeeSwarms)) sbState.honeyBeeSwarms = [];
  const activeCount = sbState.honeyBeeSwarms.filter((sw) => sw.expiresAt > nowMs && sw.bees.some((b) => b.alive)).length;
  if (activeCount >= 3) return null;
  const seq = (sbState._swarmSeq = (sbState._swarmSeq || 0) + 1);
  const swarm = {
    id: `swarm_${Math.round(nowMs)}_${seq.toString(36)}`,
    source: sourceTag || 'HONEY',
    cx: originX,
    cy: originY,
    spawnedAt: nowMs,
    lastTickAt: nowMs,
    expiresAt: nowMs + 5000,
    lastStingAt: 0,
    // Deterministic phase spread (golden angle) avoids Math.random desync
    rotPhase: ((seq * 2.3999632297) % (Math.PI * 2)),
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
  if (!sbState) return false;
  const hitR = 28 * (scaleMul || 1);
  // Check generic Stage-2 1-HP minions first if present
  if (Array.isArray(sbState.stage2Minions) && sbState.stage2Minions.length > 0) {
    let hitM = null;
    let bestD = hitR;
    for (const m of sbState.stage2Minions) {
      if (!m.alive || m.expiresAt <= nowMs) continue;
      const d = Math.hypot(px - m.x, py - m.y);
      if (d <= bestD) { bestD = d; hitM = m; }
    }
    if (hitM) {
      hitM.alive = false;
      if (!Array.isArray(sbState.honeySwatFX)) sbState.honeySwatFX = [];
      sbState.honeySwatFX.push({ x: hitM.x, y: hitM.y, createdAt: nowMs, expiresAt: nowMs + 650, label: `SWAT! -1 ${hitM.label || 'MINION'}` });
      sbState.stage2Minions = sbState.stage2Minions.filter((m) => m.alive && m.expiresAt > nowMs);
      return true;
    }
  }
  if (!Array.isArray(sbState.honeyBeeSwarms)) return false;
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
  if (!sbState) return false;
  const reachR = 120 * (scaleMul || 1);
  if (Array.isArray(sbState.stage2Minions) && sbState.stage2Minions.length > 0) {
    let hitM = null;
    let bestD = reachR;
    for (const m of sbState.stage2Minions) {
      if (!m.alive || m.expiresAt <= nowMs) continue;
      const d = Math.hypot(playerX - m.x, playerY - m.y);
      if (d <= bestD) { bestD = d; hitM = m; }
    }
    if (hitM) {
      hitM.alive = false;
      if (!Array.isArray(sbState.honeySwatFX)) sbState.honeySwatFX = [];
      sbState.honeySwatFX.push({ x: hitM.x, y: hitM.y, createdAt: nowMs, expiresAt: nowMs + 650, label: `SWAT! -1 ${hitM.label || 'MINION'}` });
      sbState.stage2Minions = sbState.stage2Minions.filter((m) => m.alive && m.expiresAt > nowMs);
      return true;
    }
  }
  if (!Array.isArray(sbState.honeyBeeSwarms)) return false;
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

export const swatStage2MinionAtPoint = swatHoneyBeeAtPoint;
export const swatNearestStage2Minion = swatNearestHoneyBee;

function syncTransientMinions(sbState, bossId, atkId, positions, label) {
  if (!sbState) return;
  const nowMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : ((sbState.simTick || 0) * (1000 / 60));
  if (!Array.isArray(sbState.stage2Minions)) sbState.stage2Minions = [];
  const key = `${bossId}_${atkId}_${sbState.honeyBearCastSeed || 0}`;
  const existing = sbState.stage2Minions.filter((m) => m.castKey === key);
  if (existing.length === 0) {
    sbState.stage2Minions = sbState.stage2Minions.filter((m) => m.alive && m.expiresAt > nowMs && m.bossId === bossId);
    positions.forEach((pos, idx) => {
      sbState.stage2Minions.push({
        id: `${key}_${idx}`,
        castKey: key,
        bossId,
        slot: idx,
        label,
        alive: true,
        hp: 1,
        x: pos.x,
        y: pos.y,
        expiresAt: nowMs + 4500
      });
    });
  } else {
    existing.forEach((m) => {
      const p = positions[m.slot];
      if (p && m.alive) { m.x = p.x; m.y = p.y; }
    });
  }
}

function isMinionAlive(sbState, bossId, atkId, slot) {
  if (!sbState || !Array.isArray(sbState.stage2Minions)) return true;
  const key = `${bossId}_${atkId}_${sbState.honeyBearCastSeed || 0}`;
  const found = sbState.stage2Minions.find((m) => m.castKey === key && m.slot === slot);
  return found ? found.alive : true;
}

function updateHoneyBearState(atkId, fi, g, sbState) {
  if (!sbState) return;
  const nowMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : ((sbState.simTick || 0) * (1000 / 60));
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

  if (atkId === 'A03' && fi >= 7 && fi <= 12) {
    const a03Key = `A03_PUDDLE_${castSeed}`;
    if (fi === 8 && sbState.lastHoneyA03Key !== a03Key) {
      sbState.lastHoneyA03Key = a03Key;
      sbState.honeyPuddles.push({
        x: ox + aim.ux * 102 * s,
        y: oy + aim.uy * 102 * s,
        r: 72 * s,
        createdAt: nowMs,
        expiresAt: nowMs + 5000,
        source: 'A03'
      });
    }
    const dx = px - ox;
    const dy = py - oy;
    const dist = Math.hypot(dx, dy);
    const dot = dist > 1 ? ((dx / dist) * aim.ux + (dy / dist) * aim.uy) : 1;
    if (dist <= 168 * s && dot >= 0.42) {
      if ((sbState.playerHoneyedUntilMs || 0) <= nowMs) sbState.playerHoneyedTotalDmg = 0;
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
      sbState.honeyPuddles.push({
        id: key,
        source: 'A04',
        x: ox,
        y: oy,
        r: 138 * s,
        spawnedAt: nowMs,
        expiresAt: nowMs + 5000,
        swarmCooldownUntil: 0
      });
    }
  } else if (atkId === 'A05' && fi >= 10) {
    const key = `A05_${castSeed}`;
    if (sbState.honeyBearLastCastKey !== key) {
      sbState.honeyBearLastCastKey = key;
      const tPos = getClampedTarget(ox, oy, aim, 270, s);
      sbState.honeyPuddles.push({
        id: key,
        source: 'A05',
        x: tPos.x,
        y: tPos.y,
        r: 102 * s,
        spawnedAt: nowMs,
        expiresAt: nowMs + 5000,
        swarmCooldownUntil: nowMs + 1500
      });
      if (Math.hypot(px - tPos.x, py - tPos.y) <= 102 * s) {
        sbState.playerHoneySlowUntilMs = Math.max(sbState.playerHoneySlowUntilMs || 0, nowMs + 2200);
        sbState.playerHoneyMsg = 'HONEYED POT HIT! 3 BEES SPAWNED';
        sbState.playerHoneyMsgUntilMs = nowMs + 2200;
        spawnHoneyBeeTriangleSwarm(sbState, tPos.x + 24 * s, tPos.y - 22 * s, nowMs, 'A05');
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

  for (const sw of sbState.honeyBeeSwarms) {
    const dtSec = Math.min(0.18, Math.max(0.016, (nowMs - (sw.lastTickAt || nowMs)) / 1000));
    sw.lastTickAt = nowMs;
    const dx = px - sw.cx;
    const dy = (py - 16 * s) - sw.cy;
    const dist = Math.hypot(dx, dy);
    if (dist > 4 * s) {
      const step = Math.min(dist, 66 * s * dtSec);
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
      if (Math.hypot(px - bee.x, (py - 16 * s) - bee.y) <= 22 * s) touched = true;
    }
    if (touched && nowMs - (sw.lastStingAt || 0) >= 850) {
      sw.lastStingAt = nowMs;
      sbState.playerHoneyMsg = 'BEE STING! (CLICK BEE FOR 1-HIT KILL)';
      sbState.playerHoneyMsgUntilMs = nowMs + 1400;
    }
  }
}

/* ============================================================================
 * 1. LAYER 2 — FLOOR TELEGRAPHS & 1:1 TELEGRAPH HITBOX REGISTRATION
 * ============================================================================ */
export function drawStage2FloorLayer(ctx, bossId, atkId, fi, g, opts = {}) {
  const th = STAGE2_BOSS_THEMES[bossId];
  if (!th) return;
  const s = g.scaleMul || 1;
  const ox = g.groundOriginX;
  const oy = g.groundOriginY;
  const aim = getAim(g);
  const spec = getStage2RangeSpec(bossId, atkId);
  const wProg = Math.min(1, Math.max(0.08, fi / 7));

  // Subtle ambient ground aura beneath feet (LRU-cached offscreen stamp)
  const auraStamp = getStage2GroundAuraStamp(th.glow);
  if (auraStamp) {
    ctx.drawImage(auraStamp, ox - 74 * s, oy - 36 * s, 148 * s, 72 * s);
  }

  const sbState = opts?.sandboxState || g.sandboxState || null;
  if (bossId === 'honeybear') {
    updateHoneyBearState(atkId, fi, g, sbState);
  }

  if (fi === 0 && !((bossId === 'honeybear' || bossId === 'wobble') && atkId === 'A01')) return;

  // FAIR OHK A07 TELEGRAPHS (F01-F09 long warning, locked 1:1 to STAGE2_RANGE_SPECS)
  if (atkId === 'A07') {
    const ohkP = Math.min(1, fi / 9);
    if (bossId === 'timeoracle') {
      const R = spec.aoeR * s;
      drawFloorRing(ctx, ox, oy, R, '#f59e0b', 0.14, ohkP, false);
      reg(g, { type: 'ellipse', x: ox, y: oy, rx: R, ry: R * FLOOR_SQUASH, active: false, isOhk: true, tag: 'A07' });
      ctx.save();
      ctx.strokeStyle = 'rgba(254, 243, 199, 0.55)';
      ctx.lineWidth = 1.5 * s;
      for (let h = 0; h < 12; h++) {
        const a = (h / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(ox + Math.cos(a) * R * 0.86, oy + Math.sin(a) * R * FLOOR_SQUASH * 0.86);
        ctx.lineTo(ox + Math.cos(a) * R * 0.98, oy + Math.sin(a) * R * FLOOR_SQUASH * 0.98);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }
    if (bossId === 'starweaver' || bossId === 'pip' || bossId === 'pop' || bossId === 'sora') {
      const R = spec.aoeR * s;
      drawFloorRing(ctx, ox, oy, R, '#ef4444', 0.18, ohkP, false);
      reg(g, { type: 'ellipse', x: ox, y: oy, rx: R, ry: R * FLOOR_SQUASH, active: false, isOhk: true, tag: 'A07' });
      return;
    }
    if (bossId === 'leviathan') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const R = spec.aoeR * s;
      drawFloorRing(ctx, tPos.x, tPos.y, R, '#06b6d4', 0.22, ohkP, false);
      drawFloorRing(ctx, tPos.x, tPos.y, R * 1.03, '#ef4444', 0.08, ohkP, true);
      reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: R, ry: R * FLOOR_SQUASH, active: false, isOhk: true, tag: 'A07' });
      return;
    }
    if (bossId === 'dreadnot') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const R = spec.aoeR * s;
      drawFloorRing(ctx, tPos.x, tPos.y, R, '#ef4444', 0.18, ohkP, true);
      reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: R, ry: R * FLOOR_SQUASH, active: false, isOhk: true, tag: 'A07' });
      return;
    }
    // Linear OHK corridor (honeybear, wobble, librarian, gargantua, bananqueen, sugarplum, thorndjinn, indie, hollowwarden, porkking)
    const ohkLen = spec.rangePx * s;
    const ohkHw = (spec.halfW || 28) * s;
    if (fi <= 10) {
      drawFloorLane(ctx, ox, oy, aim.ang, ohkLen, ohkHw, '#ef4444', ohkP, true);
    }
    reg(g, { type: 'obb', x0: ox, y0: oy, ang: aim.ang, len: ohkLen, halfW: ohkHw, active: false, isOhk: true, tag: 'A07' });
    return;
  }

  /* ---- HONEY BEAR (PRESERVED BESPOKE COMBAT + 1:1 HITBOX TELEGRAPH PARITY) ---- */
  if (bossId === 'honeybear') {
    const nowMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    if (sbState && Array.isArray(sbState.honeyPuddles)) {
      for (const puddle of sbState.honeyPuddles) {
        const remSec = Math.max(0, (puddle.expiresAt - nowMs) / 1000);
        drawFloorRing(ctx, puddle.x, puddle.y, puddle.r, '#f59e0b', 0.24, 1, false);
        reg(g, { type: 'ellipse', x: puddle.x, y: puddle.y, rx: puddle.r, ry: puddle.r * FLOOR_SQUASH, active: true, tag: puddle.source || 'PUDDLE', statusFx: 'SLOW' });
        ctx.save();
        ctx.font = `800 ${Math.round(10.5 * s)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.fillText(`HONEY PUDDLE (SLOW + BEES) · ${remSec.toFixed(1)}s`, puddle.x, puddle.y + puddle.r * 0.44);
        ctx.restore();
      }
    }
    if (atkId === 'A01') {
      const gAim = getHoneyBearA01GroundAim(g);
      const env = buildAuthoritativeAttackEnvelope({
        bossId: 'honeybear',
        attackId: 'A01',
        originX: gAim.ox,
        originY: gAim.oy,
        aimAngle: gAim.ang,
        frameIdx: fi,
        totalFrames: 16,
        scale: s,
        spec,
      });
      const hb = env.honeybearA01;
      const isWindup = hb.phase === 'WINDUP';
      const isActive = hb.phase === 'ACTIVE';
      const isRecovery = hb.phase === 'RECOVERY';

      // RECOVERY (F13-F15): ZERO danger telegraph, ZERO active collision — only faint dissipating scuffs
      if (isRecovery) {
        const fade = fi === 13 ? 0.14 : (fi === 14 ? 0.08 : 0.03);
        ctx.save();
        for (const bs of hb.beatSectors) {
          drawFloorSweptSector(ctx, bs, `rgba(120, 53, 15, ${fade.toFixed(3)})`, null, 0, false, 0, s);
        }
        ctx.restore();
        return;
      }

      // WINDUP (F00-F03) & ACTIVE (F04-F12):
      // Three distinct advancing curved crescent beat sectors (ZERO static rectangular box!)
      for (const bs of hb.beatSectors) {
        const isClaw = bs.striker === 'BEAR_CLAW_L';
        if (bs.state === 'COMPLETED') {
          // Past beat: faint dim floor scuff only (clearly safe!)
          drawFloorSweptSector(ctx, bs, 'rgba(120, 53, 15, 0.10)', 'rgba(180, 83, 9, 0.22)', 1.0 * s, false, 0, s);
        } else if (bs.state === 'UPCOMING') {
          const fillA = isWindup ? (0.07 + (fi / 3) * 0.05) : 0.05;
          const strokeA = isWindup ? (0.45 + (fi / 3) * 0.35) : 0.32;
          const fillStr = isClaw
            ? `rgba(254, 240, 138, ${fillA.toFixed(3)})`
            : `rgba(245, 158, 11, ${fillA.toFixed(3)})`;
          const strokeStr = isClaw
            ? `rgba(254, 240, 138, ${strokeA.toFixed(3)})`
            : `rgba(251, 191, 36, ${strokeA.toFixed(3)})`;
          drawFloorSweptSector(ctx, bs, fillStr, strokeStr, (isWindup ? 1.7 : 1.2) * s, true, isWindup ? bs.sweepDir : 0, s);
        } else if (bs.state === 'ACTIVE') {
          // Active beat outer curved arc guide
          const fillStr = isClaw ? 'rgba(254, 240, 138, 0.11)' : 'rgba(245, 158, 11, 0.13)';
          const strokeStr = isClaw ? 'rgba(255, 255, 255, 0.68)' : 'rgba(251, 191, 36, 0.72)';
          drawFloorSweptSector(ctx, bs, fillStr, strokeStr, 1.8 * s, false, bs.sweepDir, s);
        }
        // Register exact telegraph sector (inactive warning envelope)
        reg(g, {
          type: 'sector',
          cx: bs.cx,
          cy: bs.cy,
          rInner: bs.rInner,
          rOuter: bs.rOuter,
          angCenter: bs.angCenter,
          halfSpan: bs.halfSpan,
          active: false,
          beat: bs.beat,
          striker: bs.striker,
          tag: 'A01',
        });
      }

      if (isActive && hb.activeSlice) {
        const sl = hb.activeSlice;
        const isClaw = hb.strikerType === 'BEAR_CLAW_L';

        // Grounded weapon/claw shadow directly under the sweeping weapon head
        const sh = hb.shadowEllipse;
        ctx.save();
        ctx.fillStyle = `rgba(12, 8, 4, ${sh.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(sh.x, sh.y + 3 * s, sh.rx, sh.ry, gAim.ang, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Moving per-frame active swept slice right along the weapon's real curved sweep!
        drawFloorSweptSector(
          ctx,
          sl,
          isClaw ? 'rgba(254, 240, 138, 0.30)' : 'rgba(245, 158, 11, 0.34)',
          isClaw ? '#ffffff' : '#fde047',
          2.4 * s,
          false,
          sl.sweepDir || 0,
          s
        );

        // Register exact per-frame active swept slice for 1:1 Sandbox Sev/SevF hit detection
        reg(g, {
          type: 'sector',
          cx: sl.cx,
          cy: sl.cy,
          rInner: sl.rInner,
          rOuter: sl.rOuter,
          angCenter: sl.angCenter,
          halfSpan: sl.halfSpan,
          active: true,
          beat: hb.beatIndex,
          striker: hb.strikerType,
          tag: 'A01',
        });
      }
    } else if (atkId === 'A02') {
      const len = spec.rangePx * s;
      const hw = spec.halfW * s;
      drawFloorLane(ctx, ox, oy, aim.ang, len, hw, '#facc15', wProg);
      drawFloorRing(ctx, ox + aim.ux * len, oy + aim.uy * len, 42 * s, '#f59e0b', 0.16, wProg);
      reg(g, { type: 'obb', x0: ox, y0: oy, ang: aim.ang, len, halfW: hw, active: false, tag: 'A02' });
    } else if (atkId === 'A03') {
      const lx = typeof g.baseBossX === 'number' ? g.baseBossX : ox;
      const ly = typeof g.baseBossY === 'number' ? g.baseBossY : oy;
      const ldx = g.playerX - lx;
      const ldy = g.playerY - ly;
      const llen = Math.max(40, Math.hypot(ldx, ldy));
      const lux = ldx / llen;
      const luy = ldy / llen;
      const lang = Math.atan2(ldy, ldx);
      const env = buildAuthoritativeAttackEnvelope({
        bossId: 'honeybear', attackId: 'A03', originX: lx, originY: ly, aimAngle: lang, frameIdx: fi, totalFrames: 16, scale: s, spec,
      });
      const lane = env.telegraphShapes[0];
      const laneX0 = lane ? lane.x0 : lx;
      const laneY0 = lane ? lane.y0 : ly;
      const len = lane ? lane.len : spec.rangePx * s;
      const hw = lane ? lane.halfW : spec.halfW * s;
      drawFloorLane(ctx, laneX0, laneY0, lang, len, hw, '#fde047', wProg);
      drawFloorRing(ctx, lx + lux * Math.min(len - 46 * s, 150 * s), ly + luy * Math.min(len - 46 * s, 150 * s), 48 * s, '#f59e0b', 0.16, wProg, true);
      reg(g, { type: 'obb', x0: laneX0, y0: laneY0, ang: lang, len, halfW: hw, active: false, tag: 'A03' });
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(lang);
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.82)';
      ctx.lineWidth = 2.6 * s;
      for (let ch = 0; ch < 3; ch++) {
        const cx = (38 + ch * 34) * s;
        ctx.beginPath();
        ctx.moveTo(cx - 10 * s, -12 * s);
        ctx.lineTo(cx, 0);
        ctx.lineTo(cx - 10 * s, 12 * s);
        ctx.stroke();
      }
      ctx.restore();
    } else if (atkId === 'A04') {
      const R = spec.aoeR * s;
      drawFloorRing(ctx, ox, oy, R, '#f59e0b', 0.22, wProg, false);
      drawFloorRing(ctx, ox, oy, R * 0.68, '#fde047', 0.10, wProg, true);
      reg(g, { type: 'ellipse', x: ox, y: oy, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A04' });
    } else if (atkId === 'A05') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const R = spec.aoeR * s;
      drawFloorRing(ctx, tPos.x, tPos.y, R, '#f59e0b', 0.22, wProg, false);
      reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A05' });
    } else if (atkId === 'A06') {
      const seed = sbState ? (sbState.honeyBearCastSeed || 0) : 0;
      const circles = getHoneyDrumCircles(ox, oy, s, g.canvasW, g.canvasH, seed);
      for (const c of circles) {
        drawFloorRing(ctx, c.x, c.y, c.r, c.isSelf ? '#facc15' : '#f59e0b', c.isSelf ? 0.18 : 0.14, wProg, !c.isSelf);
        reg(g, { type: 'ellipse', x: c.x, y: c.y, rx: c.r, ry: c.r * FLOOR_SQUASH, active: false, tag: 'A06' });
      }
    }
    return;
  }

  /* ---- HOLLOW WARDEN (A01-A06 — FULL DARK-FOLKLORE KIT, ZERO STUBS) ---- */
  if (bossId === 'hollowwarden') {
    if (atkId === 'A01' || atkId === 'A03' || atkId === 'A06') {
      const len = spec.rangePx * s;
      const hw = spec.halfW * s;
      drawFloorLane(ctx, ox, oy, aim.ang, len, hw, atkId === 'A06' ? '#f59e0b' : '#94a3b8', wProg);
      reg(g, { type: 'obb', x0: ox, y0: oy, ang: aim.ang, len, halfW: hw, active: false, tag: atkId });
    } else if (atkId === 'A02') {
      const len = spec.rangePx * s;
      const hw = spec.halfW * s * 0.52;
      [-0.22, 0, 0.22].forEach((da) => {
        drawFloorLane(ctx, ox, oy, aim.ang + da, len, hw, '#f59e0b', wProg);
        reg(g, { type: 'obb', x0: ox, y0: oy, ang: aim.ang + da, len, halfW: hw, active: false, tag: 'A02' });
      });
    } else if (atkId === 'A04') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const R = spec.aoeR * s;
      drawFloorRing(ctx, tPos.x, tPos.y, R, '#94a3b8', 0.22, wProg, true);
      reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A04' });
    } else if (atkId === 'A05') {
      const R = spec.aoeR * s;
      drawFloorRing(ctx, ox, oy, R, '#f59e0b', 0.16, wProg, true);
      reg(g, { type: 'ellipse', x: ox, y: oy, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A05' });
    }
    return;
  }

  /* ---- PORK KING (A01-A06 — FULL DARK-FOLKLORE KIT, ZERO STUBS) ---- */
  if (bossId === 'porkking') {
    if (atkId === 'A01' || atkId === 'A02' || atkId === 'A04') {
      const len = spec.rangePx * s;
      const hw = spec.halfW * s;
      const col = atkId === 'A04' ? '#facc15' : '#ef4444';
      drawFloorLane(ctx, ox, oy, aim.ang, len, hw, col, wProg);
      reg(g, { type: 'obb', x0: ox, y0: oy, ang: aim.ang, len, halfW: hw, active: false, tag: atkId });
    } else if (atkId === 'A03') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const R = spec.aoeR * s;
      drawFloorRing(ctx, tPos.x, tPos.y, R, '#f97316', 0.22, wProg, false);
      reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A03' });
    } else if (atkId === 'A05') {
      const R = spec.aoeR * s;
      drawFloorRing(ctx, ox, oy, R, '#ef4444', 0.16, wProg, true);
      reg(g, { type: 'ellipse', x: ox, y: oy, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A05' });
    } else if (atkId === 'A06') {
      const R = spec.aoeR * s;
      drawFloorRing(ctx, ox, oy, R, '#ef4444', 0.18, wProg, false);
      drawFloorRing(ctx, ox, oy, R * 0.55, '#facc15', 0.12, wProg, true);
      reg(g, { type: 'ellipse', x: ox, y: oy, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A06' });
    }
    return;
  }

  /* ---- WOBBLE ---- */
  if (bossId === 'wobble') {
    const baseOx = typeof g.baseGroundOriginX === 'number' ? g.baseGroundOriginX : (typeof g.baseBossX === 'number' ? g.baseBossX : ox);
    const baseOy = typeof g.baseGroundOriginY === 'number' ? g.baseGroundOriginY : oy;
    if (atkId === 'A01') {
      const gAim = getHoneyBearA01GroundAim(g);
      const env = buildAuthoritativeAttackEnvelope({
        bossId: 'wobble',
        attackId: 'A01',
        originX: gAim.ox,
        originY: gAim.oy,
        aimAngle: gAim.ang,
        frameIdx: fi,
        totalFrames: 16,
        scale: s,
        spec,
      });
      const wb = env.wobbleA01;
      const sec = wb.sweptSector;
      const isWindup = wb.phase === 'WINDUP';
      const isActive = wb.phase === 'ACTIVE';
      const isRecovery = wb.phase === 'RECOVERY';

      // RECOVERY (F10-F15): ZERO danger telegraph, ZERO active collision — only soft dissipating scuff
      if (isRecovery) {
        const fade = fi === 10 ? 0.12 : (fi === 11 ? 0.07 : 0.02);
        if (fade > 0.025) {
          drawFloorSweptSector(ctx, sec, `rgba(30, 58, 95, ${fade.toFixed(3)})`, null, 0, false, 0, s);
        }
        return;
      }

      // WINDUP (F00-F05) & ACTIVE (F06-F09):
      // True curved swept mallet sector directly under the waist-height horizontal mallet arc (ZERO static box!)
      const wp = Math.min(1, fi / 5);
      const fillStr = isWindup
        ? `rgba(56, 189, 248, ${(0.08 + wp * 0.08).toFixed(3)})`
        : 'rgba(56, 189, 248, 0.11)';
      const strokeStr = isWindup
        ? (fi >= 4 ? 'rgba(254, 240, 138, 0.90)' : `rgba(56, 189, 248, ${(0.52 + wp * 0.36).toFixed(3)})`)
        : 'rgba(125, 211, 252, 0.72)';
      drawFloorSweptSector(
        ctx,
        sec,
        fillStr,
        strokeStr,
        (isWindup ? 1.9 : 1.6) * s,
        isWindup && fi < 4,
        sec.sweepDir || -1,
        s
      );

      // Register exact swept telegraph sector (inactive warning)
      reg(g, {
        type: 'sector',
        cx: sec.cx,
        cy: sec.cy,
        rInner: sec.rInner,
        rOuter: sec.rOuter,
        angCenter: sec.angCenter,
        halfSpan: sec.halfSpan,
        active: false,
        tag: 'A01',
      });

      if (isActive && wb.activeSlice) {
        const sl = wb.activeSlice;
        // Grounded mallet-head shadow directly under the sweeping mallet head
        const sh = wb.shadowEllipse;
        ctx.save();
        ctx.fillStyle = `rgba(12, 18, 32, ${sh.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(sh.x, sh.y + 3 * s, sh.rx, sh.ry, gAim.ang, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Active per-frame moving swept slice matching King Wobble's mallet swing arc 1:1
        drawFloorSweptSector(
          ctx,
          sl,
          'rgba(56, 189, 248, 0.34)',
          '#fef08a',
          2.4 * s,
          false,
          sl.sweepDir || -1,
          s
        );

        // Register exact moving active swept slice for 1:1 Sandbox Sev/SevF hit detection
        reg(g, {
          type: 'sector',
          cx: sl.cx,
          cy: sl.cy,
          rInner: sl.rInner,
          rOuter: sl.rOuter,
          angCenter: sl.angCenter,
          halfSpan: sl.halfSpan,
          active: true,
          tag: 'A01',
        });
      }
    } else if (atkId === 'A03') {
      const len = spec.rangePx * s, hw = spec.halfW * s;
      drawFloorLane(ctx, baseOx, baseOy, aim.ang, len, hw, '#38bdf8', wProg);
      reg(g, { type: 'obb', x0: baseOx, y0: baseOy, ang: aim.ang, len, halfW: hw, active: false, tag: 'A03' });
    } else if (atkId === 'A02') {
      const R = spec.aoeR * s;
      drawFloorRing(ctx, ox, oy, R, '#38bdf8', 0.18, wProg);
      reg(g, { type: 'ellipse', x: ox, y: oy, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A02' });
    } else if (atkId === 'A04') {
      const env = buildAuthoritativeAttackEnvelope({
        bossId: 'wobble', attackId: 'A04', originX: baseOx, originY: baseOy, aimAngle: aim.ang, frameIdx: fi, totalFrames: 16, scale: s, spec,
      });
      const sh = env.telegraphShapes[0] || { x: baseOx + aim.ux * 118 * s, y: baseOy + aim.uy * 118 * s, rx: spec.aoeR * s };
      const impP = Math.min(1, fi / 7);
      drawFloorRing(ctx, sh.x, sh.y, sh.rx, '#38bdf8', 0.22, impP);
      reg(g, { type: 'ellipse', x: sh.x, y: sh.y, rx: sh.rx, ry: sh.rx * FLOOR_SQUASH, active: false, tag: 'A04' });
    } else if (atkId === 'A05') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const R = spec.aoeR * s;
      drawFloorRing(ctx, tPos.x, tPos.y, R, '#a855f7', 0.20, wProg, true);
      reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A05' });
    } else if (atkId === 'A06') {
      const R = spec.aoeR * s;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        const cx = ox + Math.cos(a) * 145 * s;
        const cy = oy + Math.sin(a) * 86 * s;
        const unlockFi = i < 2 ? 6 : (i < 4 ? 8 : 10);
        const pairProg = Math.min(1, Math.max(0.15, fi / unlockFi));
        drawFloorRing(ctx, cx, cy, R, '#60a5fa', 0.18, pairProg, fi < unlockFi);
        reg(g, { type: 'ellipse', x: cx, y: cy, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A06' });
      }
    }
    return;
  }

  /* ---- LIBRARIAN ---- */
  if (bossId === 'librarian') {
    if (atkId === 'A01' || atkId === 'A06') {
      const len = spec.rangePx * s, hw = spec.halfW * s;
      drawFloorLane(ctx, ox, oy, aim.ang, len, hw, '#818cf8', wProg);
      reg(g, { type: 'obb', x0: ox, y0: oy, ang: aim.ang, len, halfW: hw, active: false, tag: atkId });
    } else if (atkId === 'A02' || atkId === 'A03') {
      const R = spec.aoeR * s;
      drawFloorRing(ctx, ox, oy, R, atkId === 'A03' ? '#38bdf8' : '#fef3c7', 0.15, wProg);
      reg(g, { type: 'ellipse', x: ox, y: oy, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: atkId });
    } else if (atkId === 'A04') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const R = spec.aoeR * s;
      drawFloorRing(ctx, tPos.x, tPos.y, R, '#f59e0b', 0.18, wProg);
      reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A04' });
    } else if (atkId === 'A05') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const R = spec.aoeR * s;
      drawFloorRing(ctx, tPos.x, tPos.y, R, '#a855f7', 0.22, wProg, true);
      reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A05' });
      ctx.save();
      ctx.font = `800 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#e9d5ff';
      ctx.textAlign = 'center';
      ctx.fillText('SHHH! SILENCED (DROP-SKILLS ONLY)', tPos.x, tPos.y + 4 * s);
      ctx.restore();
    }
    return;
  }

  /* ---- GARGANTUA (SENTIENT GATHERING-ROCK FORMATIONS) ---- */
  if (bossId === 'gargantua') {
    // Tiny sentient rock pebbles magnetically pulling inward into Gargantua during windup!
    if (fi >= 1 && fi <= 6) {
      const pull = 1 - Math.min(1, fi / 6);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + fi * 0.42;
        const rad = (34 + 62 * pull) * s;
        const rx = ox + Math.cos(a) * rad;
        const ry = oy + Math.sin(a) * rad * 0.52 - (12 + (1 - pull) * 26) * s;
        drawAsciiToken(ctx, rx, ry, i % 2 === 0 ? '<#>' : 'o', i % 3 === 0 ? '#f97316' : '#d2aa86', '#fef3c7', (10 + (i % 2) * 2) * s, a, true);
      }
    }
    if (atkId === 'A01' || atkId === 'A03' || atkId === 'A04') {
      const len = spec.rangePx * s, hw = spec.halfW * s;
      drawFloorLane(ctx, ox, oy, aim.ang, len, hw, '#f97316', wProg);
      reg(g, { type: 'obb', x0: ox, y0: oy, ang: aim.ang, len, halfW: hw, active: false, tag: atkId });
    } else if (atkId === 'A02') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const R = spec.aoeR * s;
      drawFloorRing(ctx, tPos.x, tPos.y, R, '#f97316', 0.20, wProg);
      reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A02' });
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const sx0 = tPos.x + Math.cos(a) * R * 0.88;
        const sy0 = tPos.y + Math.sin(a) * R * 0.52;
        drawFloorRing(ctx, sx0, sy0, 32 * s, '#fde047', 0.14, wProg);
        reg(g, { type: 'ellipse', x: sx0, y: sy0, rx: 32 * s, ry: 32 * FLOOR_SQUASH * s, active: false, tag: 'A02' });
      }
    } else if (atkId === 'A05' || atkId === 'A06') {
      const R = spec.aoeR * s;
      drawFloorRing(ctx, ox, oy, R, atkId === 'A06' ? '#ef4444' : '#f97316', 0.18, wProg);
      reg(g, { type: 'ellipse', x: ox, y: oy, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: atkId });
    }
    return;
  }

  /* ---- DREADNOT (ANCIENT CIVILIZATION RELIC TECH TAINTED BY EVIL) ---- */
  if (bossId === 'dreadnot') {
    // Rotating ancient golden astrolabe charge ring + crimson-violet corruption glyphs during windup
    if (fi >= 1 && fi <= 7 && (atkId === 'A01' || atkId === 'A02' || atkId === 'A03' || atkId === 'A04')) {
      const haloR = (44 - fi * 3.5) * s;
      drawFloorRing(ctx, ox, oy, Math.max(18 * s, haloR), '#d4af37', 0.10, wProg, true);
      const sxM = g.sockA_X ?? ox;
      const syM = g.sockA_Y ?? (oy - 48 * s);
      ctx.save();
      ctx.translate(sxM, syM);
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 1.6 * s;
      ctx.globalAlpha = 0.82;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(8 * s, (22 - fi * 2) * s), 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#a855f7';
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(5 * s, (15 - fi * 1.4) * s), fi * 0.7, fi * 0.7 + Math.PI * 1.3);
      ctx.stroke();
      ctx.restore();
    }
    if (atkId === 'A01' || atkId === 'A02' || atkId === 'A03' || atkId === 'A04') {
      const len = spec.rangePx * s, hw = spec.halfW * s;
      const col = (atkId === 'A03' || atkId === 'A04') ? '#f43f5e' : '#38bdf8';
      drawFloorLane(ctx, ox, oy, aim.ang, len, hw, col, wProg);
      reg(g, { type: 'obb', x0: ox, y0: oy, ang: aim.ang, len, halfW: hw, active: false, tag: atkId });
    } else if (atkId === 'A05') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const R = spec.aoeR * s;
      [-1, 0, 1].forEach((k) => {
        const zx = tPos.x + k * 84 * s;
        const zy = tPos.y + (k === 0 ? -18 : 22) * s;
        drawFloorRing(ctx, zx, zy, R, '#d4af37', 0.20, wProg);
        reg(g, { type: 'ellipse', x: zx, y: zy, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A05' });
      });
    } else if (atkId === 'A06') {
      const len = spec.rangePx * s, hw = spec.halfW * s * 0.55;
      [-0.36, -0.12, 0.12, 0.36].forEach((da) => {
        drawFloorLane(ctx, ox, oy, aim.ang + da, len, hw, '#f43f5e', wProg);
        reg(g, { type: 'obb', x0: ox, y0: oy, ang: aim.ang + da, len, halfW: hw, active: false, tag: 'A06' });
      });
    }
    return;
  }

  /* ---- STARWEAVER ---- */
  if (bossId === 'starweaver') {
    if (atkId === 'A01' || atkId === 'A03') {
      const len = spec.rangePx * s, hw = spec.halfW * s;
      drawFloorLane(ctx, ox, oy, aim.ang, len, hw, '#fde047', wProg);
      reg(g, { type: 'obb', x0: ox, y0: oy, ang: aim.ang, len, halfW: hw, active: false, tag: atkId });
    } else if (atkId === 'A02') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const R = spec.aoeR * s;
      drawFloorRing(ctx, tPos.x, tPos.y, R, '#fde047', 0.14, wProg);
      reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A02' });
    } else if (atkId === 'A04') {
      const pts = [
        [ox + aim.ux * 95 * s - aim.nx * 70 * s, oy + aim.uy * 95 * s - aim.ny * 70 * s],
        [ox + aim.ux * 190 * s + aim.nx * 65 * s, oy + aim.uy * 190 * s + aim.ny * 65 * s],
        [ox + aim.ux * 265 * s - aim.nx * 55 * s, oy + aim.uy * 265 * s - aim.ny * 55 * s],
        [ox + aim.ux * 145 * s + aim.nx * 95 * s, oy + aim.uy * 145 * s + aim.ny * 95 * s]
      ];
      ctx.save();
      ctx.strokeStyle = fi >= 7 ? '#fde047' : 'rgba(253, 224, 71, 0.52)';
      ctx.lineWidth = (fi >= 7 ? 3.2 : 1.8) * s;
      ctx.beginPath();
      pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        reg(g, { type: 'capsule', x0: a[0], y0: a[1], x1: b[0], y1: b[1], r: spec.halfW * s * 0.72, active: false, tag: 'A04' });
      }
    } else if (atkId === 'A05') {
      const len = spec.rangePx * s, hw = spec.halfW * s;
      drawFloorRing(ctx, ox, oy, len * 0.55, '#fde047', 0.10, wProg, true);
      const rotBase = (fi / 16) * Math.PI * 2;
      for (let i = 0; i < 3; i++) {
        const ba = rotBase + (i * Math.PI * 2) / 3;
        drawFloorLane(ctx, ox, oy, ba, len, hw, '#fde047', wProg);
        reg(g, { type: 'obb', x0: ox, y0: oy, ang: ba, len, halfW: hw, active: false, tag: 'A05' });
      }
    } else if (atkId === 'A06') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const R = spec.aoeR * s;
      drawFloorRing(ctx, tPos.x, tPos.y, R, '#a855f7', 0.22, wProg);
      reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A06' });
    }
    return;
  }

  /* ---- BANANQUEEN ---- */
  if (bossId === 'bananqueen') {
    if (atkId === 'A03' || atkId === 'A04') {
      const len = spec.rangePx * s, hw = spec.halfW * s;
      drawFloorLane(ctx, ox, oy, aim.ang, len, hw, atkId === 'A04' ? '#4ade80' : '#facc15', wProg);
      reg(g, { type: 'obb', x0: ox, y0: oy, ang: aim.ang, len, halfW: hw, active: false, tag: atkId });
    } else if (atkId === 'A01' || atkId === 'A02') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const R = spec.aoeR * s;
      drawFloorRing(ctx, tPos.x, tPos.y, R, '#facc15', 0.18, wProg);
      reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: atkId });
    } else if (atkId === 'A05' || atkId === 'A06') {
      const base = atkId === 'A05' ? { x: ox, y: oy } : getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const R = spec.aoeR * s;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.5;
        const cx = base.x + Math.cos(a) * 82 * s;
        const cy = base.y + Math.sin(a) * 48 * s;
        drawFloorRing(ctx, cx, cy, R, '#facc15', 0.18, wProg);
        reg(g, { type: 'ellipse', x: cx, y: cy, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: atkId });
      }
    }
    return;
  }

  /* ---- TIME ORACLE ---- */
  if (bossId === 'timeoracle') {
    if (atkId === 'A01' || atkId === 'A02' || atkId === 'A05') {
      const len = spec.rangePx * s, hw = spec.halfW * s;
      drawFloorLane(ctx, ox, oy, aim.ang, len, hw, '#f59e0b', wProg);
      reg(g, { type: 'obb', x0: ox, y0: oy, ang: aim.ang, len, halfW: hw, active: false, tag: atkId });
    } else if (atkId === 'A03') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const R = spec.aoeR * s;
      drawFloorRing(ctx, tPos.x, tPos.y, R, '#38bdf8', 0.22, wProg);
      reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A03' });
    } else if (atkId === 'A04') {
      const R = spec.aoeR * s;
      drawFloorRing(ctx, ox, oy, R, '#f59e0b', 0.14, wProg, true);
      reg(g, { type: 'ellipse', x: ox, y: oy, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A04' });
    } else if (atkId === 'A06') {
      const dxPos = ox + aim.nx * 88 * s;
      const dyPos = oy + aim.ny * 54 * s;
      const dAng = Math.atan2(g.playerY - dyPos, g.playerX - dxPos);
      const len = spec.rangePx * s, hw = spec.halfW * s;
      drawFloorLane(ctx, dxPos, dyPos, dAng, len, hw, '#f97316', wProg);
      reg(g, { type: 'obb', x0: dxPos, y0: dyPos, ang: dAng, len, halfW: hw, active: false, tag: 'A06' });
    }
    return;
  }

  /* ---- SUGAR PLUM ---- */
  if (bossId === 'sugarplum') {
    if (atkId === 'A01' || atkId === 'A03' || atkId === 'A04') {
      const len = spec.rangePx * s, hw = spec.halfW * s;
      drawFloorLane(ctx, ox, oy, aim.ang, len, hw, '#f43f5e', wProg);
      reg(g, { type: 'obb', x0: ox, y0: oy, ang: aim.ang, len, halfW: hw, active: false, tag: atkId });
    } else if (atkId === 'A02') {
      const R = spec.aoeR * s;
      drawFloorRing(ctx, ox, oy, R, '#e879f9', 0.16, wProg);
      reg(g, { type: 'ellipse', x: ox, y: oy, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A02' });
    } else if (atkId === 'A05') {
      const len = spec.rangePx * s, hw = spec.halfW * s * FLOOR_SQUASH;
      [-1, 0, 1].forEach((k) => {
        const nx0 = ox + aim.nx * k * 68 * s;
        const ny0 = oy + aim.ny * k * 46 * s;
        drawFloorLane(ctx, nx0, ny0, aim.ang, len, hw, '#f43f5e', wProg);
        reg(g, { type: 'obb', x0: nx0, y0: ny0, ang: aim.ang, len, halfW: hw, active: false, tag: 'A05' });
      });
    } else if (atkId === 'A06') {
      const R = spec.aoeR * s;
      drawFloorRing(ctx, ox, oy, R, '#fbcfe8', 0.20, wProg, true);
      reg(g, { type: 'ellipse', x: ox, y: oy, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A06' });
    }
    return;
  }

  /* ---- THORN DJINN ---- */
  if (bossId === 'thorndjinn') {
    if (atkId === 'A01' || atkId === 'A02') {
      const len = spec.rangePx * s, hw = spec.halfW * s;
      drawFloorLane(ctx, ox, oy, aim.ang, len, hw, '#22c55e', wProg);
      reg(g, { type: 'obb', x0: ox, y0: oy, ang: aim.ang, len, halfW: hw, active: false, tag: atkId });
    } else if (atkId === 'A03') {
      const R = spec.aoeR * s;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.25;
        const cx = ox + Math.cos(a) * 140 * s;
        const cy = oy + Math.sin(a) * 84 * s;
        drawFloorRing(ctx, cx, cy, R, '#22c55e', 0.20, wProg);
        reg(g, { type: 'ellipse', x: cx, y: cy, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A03' });
      }
    } else if (atkId === 'A04') {
      // Bramble Maze with 3 explicit safe escape gaps (exact ring_arc 1:1 parity!)
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const rx = spec.aoeR * s;
      const ry = rx * FLOOR_SQUASH;
      const arcsDeg = [[18, 102], [138, 222], [258, 342]];
      ctx.save();
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 10 * s;
      arcsDeg.forEach(([d0, d1]) => {
        ctx.beginPath();
        ctx.ellipse(tPos.x, tPos.y, rx, ry, 0, (d0 * Math.PI) / 180, (d1 * Math.PI) / 180);
        ctx.stroke();
      });
      ctx.restore();
      reg(g, { type: 'ring_arc', x: tPos.x, y: tPos.y, rx, ry, thickness: 22 * s, arcsDeg, active: false, tag: 'A04' });
    } else if (atkId === 'A05') {
      const R = spec.aoeR * s;
      drawFloorRing(ctx, ox, oy, R, '#22c55e', 0.18, wProg);
      reg(g, { type: 'ellipse', x: ox, y: oy, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A05' });
    } else if (atkId === 'A06') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const R = spec.aoeR * s;
      drawFloorRing(ctx, tPos.x, tPos.y, R, '#84cc16', 0.20, wProg);
      reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A06' });
    }
    return;
  }

  /* ---- LEVIATHAN ---- */
  if (bossId === 'leviathan') {
    if (atkId === 'A01' || atkId === 'A05') {
      const len = spec.rangePx * s, hw = spec.halfW * s;
      drawFloorLane(ctx, ox, oy, aim.ang, len, hw, '#06b6d4', wProg);
      reg(g, { type: 'obb', x0: ox, y0: oy, ang: aim.ang, len, halfW: hw, active: false, tag: atkId });
    } else if (atkId === 'A02') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const R = spec.aoeR * s;
      [-1, 0, 1].forEach((k) => {
        const cx = tPos.x + k * 78 * s;
        const cy = tPos.y + (k === 0 ? -24 : 24) * s;
        drawFloorRing(ctx, cx, cy, R, '#06b6d4', 0.20, wProg);
        reg(g, { type: 'ellipse', x: cx, y: cy, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A02' });
      });
    } else if (atkId === 'A03' || atkId === 'A04') {
      const R = spec.aoeR * s;
      drawFloorRing(ctx, ox, oy, R, '#22d3ee', 0.18, wProg);
      reg(g, { type: 'ellipse', x: ox, y: oy, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: atkId });
    } else if (atkId === 'A06') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const R = spec.aoeR * s;
      drawFloorRing(ctx, tPos.x, tPos.y, R, '#06b6d4', 0.24, wProg);
      reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A06' });
    }
    return;
  }

  /* ---- INDIE JONES (ALL 7 ATTACKS INCLUDING NEW A06 ROLLING TEMPLE BOULDER) ---- */
  if (bossId === 'indie') {
    if (atkId === 'A01') {
      // Saturn-Ring outer whip band: safe inner eye + outer ring_arc 1:1 hitbox!
      const outerR = spec.aoeR * s;
      const innerR = outerR * 0.72;
      const midR = (outerR + innerR) * 0.5;
      drawFloorRing(ctx, ox, oy, outerR, '#facc15', 0.16, wProg);
      drawFloorRing(ctx, ox, oy, innerR, '#04070d', 0.48, 1, true);
      reg(g, { type: 'ring_arc', x: ox, y: oy, rx: midR, ry: midR * FLOOR_SQUASH, thickness: (outerR - innerR), active: false, tag: 'A01' });
    } else if (atkId === 'A02' || atkId === 'A06') {
      const len = spec.rangePx * s, hw = spec.halfW * s;
      drawFloorLane(ctx, ox, oy, aim.ang, len, hw, atkId === 'A06' ? '#d97706' : '#ef4444', wProg);
      reg(g, { type: 'obb', x0: ox, y0: oy, ang: aim.ang, len, halfW: hw, active: false, tag: atkId });
    } else if (atkId === 'A03') {
      const cx = ox + aim.ux * 135 * s;
      const cy = oy + aim.uy * 135 * s;
      const R = spec.aoeR * s;
      drawFloorRing(ctx, cx, cy, R, '#a855f7', 0.20, wProg);
      reg(g, { type: 'ellipse', x: cx, y: cy, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A03' });
    } else if (atkId === 'A04' || atkId === 'A05') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const R = spec.aoeR * s;
      drawFloorRing(ctx, tPos.x, tPos.y, R, atkId === 'A04' ? '#78350f' : '#22c55e', atkId === 'A04' ? 0.34 : 0.18, wProg, atkId === 'A04');
      reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: atkId });
    }
    return;
  }

  /* ---- SORA ---- */
  if (bossId === 'sora') {
    if (atkId === 'A01' || atkId === 'A02' || atkId === 'A04') {
      const len = spec.rangePx * s, hw = spec.halfW * s;
      drawFloorLane(ctx, ox, oy, aim.ang, len, hw, '#3b82f6', wProg);
      reg(g, { type: 'obb', x0: ox, y0: oy, ang: aim.ang, len, halfW: hw, active: false, tag: atkId });
    } else if (atkId === 'A03') {
      const len = spec.rangePx * s, hw = spec.halfW * s * 0.48;
      [-0.24, 0, 0.24].forEach((da) => {
        drawFloorLane(ctx, ox, oy, aim.ang + da, len, hw, '#60a5fa', wProg);
        reg(g, { type: 'obb', x0: ox, y0: oy, ang: aim.ang + da, len, halfW: hw, active: false, tag: 'A03' });
      });
    } else if (atkId === 'A05' || atkId === 'A06') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const R = spec.aoeR * s;
      drawFloorRing(ctx, tPos.x, tPos.y, R, atkId === 'A05' ? '#ef4444' : '#facc15', 0.22, wProg, atkId === 'A06');
      reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: atkId });
    }
    return;
  }

  /* ---- PIP & POP (NATIVE CELESTIAL ORB DUO CHOREOGRAPHY) ---- */
  if (bossId === 'pip' || bossId === 'pop') {
    if (atkId === 'A01' || atkId === 'A03') {
      const R = spec.aoeR * s;
      drawFloorRing(ctx, ox, oy, R, th.primary, 0.15, wProg, true);
      reg(g, { type: 'ellipse', x: ox, y: oy, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: atkId });
    } else if (atkId === 'A02') {
      if (bossId === 'pip') {
        const len = spec.rangePx * s, hw = spec.halfW * s;
        drawFloorLane(ctx, ox, oy, aim.ang, len, hw, th.primary, wProg);
        reg(g, { type: 'obb', x0: ox, y0: oy, ang: aim.ang, len, halfW: hw, active: false, tag: 'A02' });
      } else {
        // Pop's Chain-Swing Pip Flail sweeps a full orbital ring
        const R = spec.aoeR * s;
        drawFloorRing(ctx, ox, oy, R, th.primary, 0.16, wProg, false);
        reg(g, { type: 'ellipse', x: ox, y: oy, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A02' });
      }
    } else if (atkId === 'A04') {
      const R = spec.aoeR * s;
      [-1, 1].forEach((sgn) => {
        const mx = ox + sgn * 102 * s;
        const my = oy;
        drawFloorRing(ctx, mx, my, R, th.glow, 0.16, wProg, true);
        reg(g, { type: 'ellipse', x: mx, y: my, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A04' });
      });
    } else if (atkId === 'A05') {
      const len = spec.rangePx * s, hw = spec.halfW * s;
      drawFloorLane(ctx, ox, oy, aim.ang, len, hw, th.glow, wProg);
      reg(g, { type: 'obb', x0: ox, y0: oy, ang: aim.ang, len, halfW: hw, active: false, tag: 'A05' });
    } else if (atkId === 'A06') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx * 0.55, s);
      const R = spec.aoeR * s;
      drawFloorRing(ctx, tPos.x, tPos.y, R, th.glow, 0.18, wProg, true);
      reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: R, ry: R * FLOOR_SQUASH, active: false, tag: 'A06' });
    }
  }
}

/* ============================================================================
 * 2. LAYER 4 (REAR) & LAYER 9 (FRONT) — THEMATIC AMBIENT DEPTH-SORTED ORBITS
 * ============================================================================ */
export function drawStage2AmbientPass(ctx, bossId, atkId, fi, g, pass, glowOn = true) {
  const th = STAGE2_BOSS_THEMES[bossId];
  if (!th) return;
  const s = g.scaleMul || 1;
  const nowMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : (fi * (1000 / 60));
  const t = nowMs * 0.0018 + fi * 0.22;
  const cx = g.bodyCenterX;
  const cy = g.bodyCoreY;
  const isRear = pass === 'REAR';

  let count = 0;
  let famKey = '';
  let glyph = '*';
  let radX = 76 * s;
  const radY = 26 * s;
  if (bossId === 'librarian') { count = 4; famKey = 'A01_PAGE_WHITE'; glyph = '[~]'; radX = 84 * s; }
  else if (bossId === 'starweaver') { count = 5; famKey = 'A00_ORB_STAR'; glyph = '*'; radX = 90 * s; }
  else if (bossId === 'timeoracle') { count = 4; famKey = 'A01_GEAR'; glyph = '[O]'; radX = 92 * s; }
  else if (bossId === 'pip') { count = 4; famKey = 'A01_SOLAR_ORB'; glyph = '<*>'; radX = (atkId === 'A03' && fi >= 6 ? 156 : 74) * s; }
  else if (bossId === 'pop') { count = 4; famKey = 'A01_ECLIPSE_ORB'; glyph = '<>'; radX = (atkId === 'A03' && fi >= 6 ? 128 : 74) * s; }
  else if (bossId === 'sugarplum') { count = 4; famKey = 'A06_SUGAR_DUST'; glyph = '*'; radX = 76 * s; }
  else if (bossId === 'hollowwarden') { count = 3; famKey = 'A00_SPECTRAL_ORB'; glyph = '~o~'; radX = 64 * s; }

  for (let i = 0; i < count; i++) {
    const a = t + (i / count) * Math.PI * 2;
    const depth = Math.sin(a);
    if ((isRear && depth >= 0) || (!isRear && depth < 0)) continue;
    const px = cx + Math.cos(a) * radX;
    const py = cy + depth * radY + Math.sin(a * 2) * 10 * s;
    drawSpriteOrAscii(ctx, g, famKey, px, py, a * 0.45, 1.35 * s, 2.05 * s, glyph, th.glow, '#f8fafc', 13 * s, glowOn);
  }
}

/* ============================================================================
 * 3. BENCHMARK LIVE WEAPON HITBOXES, TETHER RINGS & MULTI-SHEATH BEAMS
 * ============================================================================ */
function drawStage2LiveWeaponHitbox(ctx, g, opts) {
  const s = g.scaleMul || 1;
  const ox = g.groundOriginX;
  const oy = g.groundOriginY;
  const aim = opts.aim;
  const fallbackLen = opts.fallbackLen || 115 * s;
  const halfW = opts.halfW || 34 * s;
  const isOhk = !!opts.isOhk;
  const trailColor = opts.trailColor || '#facc15';
  const glowOn = opts.glowOn !== false;

  const hasLiveSockets = typeof opts.gripX === 'number' && typeof opts.gripY === 'number'
    && typeof opts.tipX === 'number' && typeof opts.tipY === 'number'
    && Math.hypot(opts.tipX - opts.gripX, opts.tipY - opts.gripY) >= 18 * s;

  const hx = hasLiveSockets ? opts.gripX : ox;
  const hy = hasLiveSockets ? opts.gripY : (oy - 22 * s);
  const tx = hasLiveSockets ? opts.tipX : (hx + aim.ux * fallbackLen);
  const ty = hasLiveSockets ? opts.tipY : (hy + aim.uy * fallbackLen);
  const bDx = tx - hx;
  const bDy = ty - hy;
  const bladeLen = Math.max(24 * s, Math.hypot(bDx, bDy));
  const bladeAng = Math.atan2(bDy, bDx);

  ctx.save();
  // 1. Tapered weapon sweep motion trail during active frames
  if (opts.active && hasLiveSockets && typeof opts.prevTipX === 'number' && typeof opts.prevTipY === 'number') {
    const pHx = typeof opts.prevGripX === 'number' ? opts.prevGripX : hx;
    const pHy = typeof opts.prevGripY === 'number' ? opts.prevGripY : hy;
    const tipDelta = Math.hypot(tx - opts.prevTipX, ty - opts.prevTipY);
    if (tipDelta > 8 * s && tipDelta < 280 * s) {
      const grad = ctx.createLinearGradient(opts.prevTipX, opts.prevTipY, tx, ty);
      grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.04)');
      grad.addColorStop(0.55, isOhk || trailColor === '#ef4444' ? 'rgba(239, 68, 68, 0.28)' : `${trailColor}44`);
      grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.50)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(pHx, pHy);
      ctx.lineTo(opts.prevTipX, opts.prevTipY);
      ctx.lineTo(tx, ty);
      ctx.lineTo(hx, hy);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = trailColor;
      ctx.lineWidth = 2.4 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(opts.prevTipX, opts.prevTipY);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 2. Render 3D-baked weapon/limb sprite locked directly from grip to live tip
  const stretchX = Math.max(0.92, Math.min(1.65, bladeLen / (68 * s)));
  if (opts.famKey) {
    drawSpriteOrAscii(
      ctx, g, opts.famKey, hx, hy, bladeAng,
      opts.cw || 2.3 * s, opts.ch || 3.5 * s,
      opts.fallbackGlyph || '==>', trailColor, '#ffffff',
      18 * s, glowOn, stretchX, opts.stretchY || 1.0, opts.anchorXFrac ?? 0.14, true
    );
  }

  if (!opts.active) return;

  // 3. Ronin-pattern ground-projected live weapon collision OBB + vertical dashed drop-tether
  const gndY = g.groundOriginY ?? (hy + 40 * s);
  let ghx = hasLiveSockets ? hx : ox;
  let ghy = hasLiveSockets ? (gndY - Math.max(0, gndY - hy) * 0.18) : oy;
  let gtx = tx;
  let gty = hasLiveSockets ? (gndY + (ty - hy) * 0.42) : (oy + aim.uy * fallbackLen);
  let gDx = gtx - ghx;
  let gDy = gty - ghy;
  let gLen = Math.hypot(gDx, gDy);
  if (gLen < Math.max(54 * s, fallbackLen * 0.45)) {
    ghx = ox;
    ghy = oy;
    gLen = Math.max(64 * s, fallbackLen * 0.78);
    gtx = ox + aim.ux * gLen;
    gty = oy + aim.uy * gLen;
    gDx = gtx - ghx;
    gDy = gty - ghy;
  }
  const gAng = Math.atan2(gDy, gDx);

  ctx.save();
  ctx.strokeStyle = 'rgba(248, 113, 113, 0.44)';
  ctx.lineWidth = 1.3 * s;
  ctx.setLineDash([3.5 * s, 3 * s]);
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(gtx, gty);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.translate(ghx, ghy);
  ctx.rotate(gAng);
  ctx.fillStyle = isOhk ? 'rgba(239, 68, 68, 0.28)' : 'rgba(239, 68, 68, 0.18)';
  ctx.fillRect(0, -halfW, gLen, halfW * 2);
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 2.2 * s;
  ctx.strokeRect(0, -halfW, gLen, halfW * 2);
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
  ctx.lineWidth = 1.15 * s;
  ctx.strokeRect(1.5 * s, -(halfW - 2 * s), Math.max(4, gLen - 3 * s), Math.max(4, (halfW - 2 * s) * 2));
  ctx.restore();

  reg(g, {
    type: 'obb', x0: ghx, y0: ghy, ang: gAng, len: gLen, halfW,
    active: true, isOhk, tag: opts.tag || 'WEAPON', statusFx: opts.statusFx || ''
  });
}

function drawStage2GroundRingWithTether(ctx, g, px, py, gx, gy, rx, ry, strokeHex, tag, statusFx = '', isOhk = false) {
  const s = g.scaleMul || 1;
  ctx.save();
  if (Math.hypot(px - gx, py - gy) > 6 * s) {
    ctx.strokeStyle = isOhk ? 'rgba(239, 68, 68, 0.55)' : 'rgba(254, 240, 138, 0.45)';
    ctx.lineWidth = 1.4 * s;
    ctx.setLineDash([4 * s, 3 * s]);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(gx, gy);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.fillStyle = isOhk ? 'rgba(239, 68, 68, 0.24)' : `${strokeHex}33`;
  ctx.beginPath();
  ctx.ellipse(gx, gy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = isOhk ? '#ef4444' : strokeHex;
  ctx.lineWidth = 2.4 * s;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
  ctx.lineWidth = 1.3 * s;
  ctx.beginPath();
  ctx.ellipse(gx, gy, rx * 0.85, ry * 0.85, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  reg(g, { type: 'ellipse', x: gx, y: gy, rx, ry, active: true, isOhk, tag, statusFx });
}

function drawCrispMultiSheathBeam(ctx, sx, sy, ox, oy, ang, len, halfW, outerCol, midCol, coreCol, s, g, famMuzzle, tag, glowOn = true) {
  const ux = Math.cos(ang);
  const uy = Math.sin(ang);
  const ex = ox + ux * len;
  const ey = oy + uy * len;
  const beamEndY = ey - 18 * s;

  // 1. Ground scorch lane directly underneath beam (1:1 OBB hitbox parity)
  ctx.save();
  ctx.translate(ox, oy);
  ctx.rotate(ang);
  ctx.fillStyle = `${outerCol}2c`;
  ctx.fillRect(0, -halfW, len, halfW * 2);
  ctx.strokeStyle = outerCol;
  ctx.lineWidth = 1.8 * s;
  ctx.strokeRect(0, -halfW, len, halfW * 2);
  // Luminous ground-plane scorch spine connecting directly to the 1:1 lethal lane
  ctx.strokeStyle = midCol;
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = Math.max(2.4 * s, halfW * 0.24);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(len, 0);
  ctx.stroke();
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.82)';
  ctx.lineWidth = 1.0 * s;
  ctx.strokeRect(1.5 * s, -(halfW - 2 * s), Math.max(4, len - 3 * s), Math.max(4, (halfW - 2 * s) * 2));
  ctx.restore();

  // 2. Three-sheath crisp laser beam from barrel/staff
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(ex, beamEndY);
  ctx.globalAlpha = 0.36;
  ctx.strokeStyle = outerCol;
  ctx.lineWidth = Math.max(12 * s, halfW * 1.15);
  ctx.stroke();

  ctx.globalAlpha = 0.88;
  ctx.strokeStyle = midCol;
  ctx.lineWidth = Math.max(6 * s, halfW * FLOOR_SQUASH);
  ctx.stroke();

  ctx.globalAlpha = 0.98;
  ctx.strokeStyle = coreCol || '#ffffff';
  ctx.lineWidth = Math.max(2.6 * s, halfW * 0.22);
  ctx.stroke();
  ctx.restore();

  if (famMuzzle) {
    drawSpriteOrAscii(ctx, g, famMuzzle, sx, sy, ang, 2.0 * s, 3.0 * s, '*', midCol, '#ffffff', 16 * s, glowOn, 1.0, 1.0, 0.24, true);
  }
  reg(g, { type: 'obb', x0: ox, y0: oy, ang, len, halfW, active: true, tag });
}

/* ============================================================================
 * 4. LAYER 12 — ACTIVE PROJECTILES, 3D-BAKED SPRITES & 1:1 ACTIVE HITBOXES
 * ============================================================================ */
export function drawStage2ActiveEffects(ctx, bossId, atkId, fi, g, glowOn = true) {
  const th = STAGE2_BOSS_THEMES[bossId];
  if (!th) return;
  const s = g.scaleMul || 1;
  const ox = g.groundOriginX;
  const oy = g.groundOriginY;
  const spec = getStage2RangeSpec(bossId, atkId);
  const useLeftEmitter = bossId === 'dreadnot' || bossId === 'starweaver' || bossId === 'sugarplum' || (bossId === 'librarian' && atkId !== 'A06');
  const sx = (useLeftEmitter ? g.sockB_X : g.sockA_X) ?? g.sockA_X ?? g.bodyCenterX;
  const sy = (useLeftEmitter ? g.sockB_Y : g.sockA_Y) ?? g.sockA_Y ?? g.bodyCoreY;
  const aim = getAim(g);
  const sbState = g.sandboxState || null;
  const nowMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : (fi * (1000 / 60));

  // Draw floating 1-HP swat FX if any exist across any Stage-2 boss
  if (sbState && Array.isArray(sbState.honeySwatFX) && bossId !== 'honeybear') {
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

  /* ---- HONEY BEAR (PRESERVED BESPOKE COMBAT + LIVE HAMMER & 3D SPRITE HITBOXES) ---- */
  if (bossId === 'honeybear') {
    const drawHoneyBearLiveHammerHitbox = (isActive, trailColor = '#facc15', tag = atkId, statusFx = '') => {
      if (!isActive) return;
      const headX = typeof g.sockA_X === 'number' ? g.sockA_X : (ox + aim.ux * 84 * s);
      const headY = typeof g.sockA_Y === 'number' ? g.sockA_Y : (oy + aim.uy * 84 * s - 22 * s);
      const coreX = g.sockD_X ?? g.bodyCenterX;
      const coreY = g.sockD_Y ?? g.bodyCoreY;
      const gripX = typeof g.gripSockX === 'number' ? g.gripSockX : (coreX * 0.65 + headX * 0.35);
      const gripY = typeof g.gripSockY === 'number' ? g.gripSockY : (coreY * 0.65 + headY * 0.35);

      const neckX = gripX + (headX - gripX) * 0.68;
      const neckY = gripY + (headY - gripY) * 0.68;
      const reachLen = Math.hypot(headX - gripX, headY - gripY);
      const foreshortened = reachLen < 12 * s;
      const isRed = trailColor === '#ef4444';

      ctx.save();
      if (!foreshortened && typeof g.prevSockA_X === 'number' && typeof g.prevSockA_Y === 'number') {
        const prevGripX = typeof g.prevGripSockX === 'number' ? g.prevGripSockX : gripX;
        const prevGripY = typeof g.prevGripSockY === 'number' ? g.prevGripSockY : gripY;
        const prevNeckX = prevGripX + (g.prevSockA_X - prevGripX) * 0.68;
        const prevNeckY = prevGripY + (g.prevSockA_Y - prevGripY) * 0.68;
        const delta = Math.hypot(headX - g.prevSockA_X, headY - g.prevSockA_Y);
        if (delta > 5 * s && delta < 340 * s) {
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

      const envAtkId = tag === 'A03' ? 'A03' : 'A01';
      const env = buildAuthoritativeAttackEnvelope({
        bossId: 'honeybear', attackId: envAtkId,
        originX: typeof g.baseBossX === 'number' && envAtkId === 'A03' ? g.baseBossX : ox,
        originY: typeof g.baseBossY === 'number' && envAtkId === 'A03' ? g.baseBossY : oy,
        aimAngle: aim.ang, frameIdx: fi, totalFrames: 16, scale: s, spec,
      });
      const lane = env.telegraphShapes[0];
      const gndY = g.groundOriginY ?? (headY + 42 * s);
      let impactX = foreshortened ? (ox + aim.ux * 84 * s) : headX;
      let impactY = foreshortened ? (oy + aim.uy * 84 * s) : (gndY + (headY - gripY) * 0.36);
      const headRadX = 32 * s;
      const headRadY = 18 * s;

      // Clamp hammer-head ground ellipse center strictly inside calibrated telegraph corridor so zero hitbox leaks outside telegraph
      if (lane) {
        const ldx = impactX - lane.x0;
        const ldy = impactY - lane.y0;
        const uxL = Math.cos(lane.ang);
        const uyL = Math.sin(lane.ang);
        const nxL = -uyL;
        const nyL = uxL;
        const fwd = Math.max(headRadX, Math.min(lane.len - headRadX, ldx * uxL + ldy * uyL));
        const maxLat = Math.max(4 * s, lane.halfW - headRadX * 0.85);
        const lat = Math.max(-maxLat, Math.min(maxLat, ldx * nxL + ldy * nyL));
        impactX = lane.x0 + uxL * fwd + nxL * lat;
        impactY = lane.y0 + uyL * fwd + nyL * lat;
      }

      // Register live hammer-head ground ellipse for 1:1 Sandbox hit check!
      reg(g, { type: 'ellipse', x: impactX, y: impactY, rx: headRadX, ry: headRadY, active: true, tag, statusFx });

      ctx.strokeStyle = isRed ? 'rgba(248, 113, 113, 0.55)' : 'rgba(250, 204, 21, 0.55)';
      ctx.lineWidth = 1.4 * s;
      ctx.setLineDash([3 * s, 3 * s]);
      ctx.beginPath();
      ctx.moveTo(headX, headY);
      ctx.lineTo(impactX, impactY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.ellipse(impactX, impactY, headRadX, headRadY, 0, 0, Math.PI * 2);
      ctx.fillStyle = isRed ? 'rgba(239, 68, 68, 0.24)' : 'rgba(250, 204, 21, 0.24)';
      ctx.fill();
      ctx.strokeStyle = isRed ? '#f87171' : '#facc15';
      ctx.lineWidth = 2.4 * s;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.ellipse(impactX, impactY, headRadX * 0.85, headRadY * 0.85, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(headX, headY, 13 * s, 0, Math.PI * 2);
      ctx.strokeStyle = isRed ? 'rgba(254, 202, 202, 0.85)' : 'rgba(254, 249, 195, 0.85)';
      ctx.lineWidth = 2.0 * s;
      ctx.stroke();
      ctx.restore();
    };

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
          const beeAng = Math.atan2((g.walkPlayerY ?? g.playerY) - bee.y, (g.walkPlayerX ?? g.playerX) - bee.x);
          drawGroundShadow(ctx, bee.x, bee.y + 16 * s, 9 * s, 4 * s);
          drawSpriteOrAscii(ctx, g, 'A04_APIARY_BEE', bee.x, bee.y + flutter, beeAng, 1.65 * s, 2.55 * s, '>B>', '#facc15', '#18181b', 16 * s, glowOn);
          reg(g, { type: 'circle', x: bee.x, y: bee.y + 12 * s, r: 18 * s, active: true, tag: 'BEE_1HP' });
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

    if (atkId === 'A03' && fi >= 1 && fi <= 13) {
      ctx.save();
      const pulse = 0.72 + Math.sin(fi * 1.1) * 0.28;
      if (fi <= 4) {
        const potX = typeof g.sockB_X === 'number' ? g.sockB_X : (sx - 12 * s);
        const potY = typeof g.sockB_Y === 'number' ? g.sockB_Y : (sy + 10 * s);
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
        ctx.lineWidth = 4.2 * s;
        ctx.beginPath();
        ctx.moveTo(potX, potY);
        ctx.quadraticCurveTo((potX + sx) * 0.5, Math.min(potY, sy) - 10 * s, sx, sy);
        ctx.stroke();
        drawSpriteOrAscii(ctx, g, 'A04_SPLAT_POT', potX, potY - 8 * s, -0.3, 1.45 * s, 2.2 * s, '(H)', '#fde047', '#ffffff', 12 * s, glowOn);
      } else if (fi <= 7) {
        const dashOriginX = g.bodyCenterX ?? ox;
        const dashOriginY = g.groundOriginY ?? oy;
        for (let k = -2; k <= 2; k++) {
          const offLat = k * 15 * s;
          const tailLen = (66 + (2 - Math.abs(k)) * 22) * s;
          const x1 = dashOriginX + aim.nx * offLat - aim.ux * 10 * s;
          const y1 = dashOriginY - 26 * s + aim.ny * offLat - aim.uy * 10 * s;
          ctx.strokeStyle = k % 2 === 0 ? 'rgba(253, 224, 71, 0.88)' : 'rgba(245, 158, 11, 0.72)';
          ctx.lineWidth = (3.4 - Math.abs(k) * 0.4) * s;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x1 - aim.ux * tailLen, y1 - aim.uy * tailLen);
          ctx.lineTo(x1, y1);
          ctx.stroke();
        }
      } else {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3.2 * s;
        ctx.globalAlpha = 0.86 * pulse;
        ctx.beginPath();
        ctx.arc(sx, sy, (22 + (fi <= 10 ? (fi - 7) * 3 : 10)) * s, 0, Math.PI * 2);
        ctx.stroke();
        for (let d = 0; d < 4; d++) {
          const dropY = sy + (12 + ((fi * 7 + d * 9) % 28)) * s;
          const dropX = sx + (d - 1.5) * 11 * s;
          ctx.fillStyle = d % 2 === 0 ? '#facc15' : '#d97706';
          ctx.beginPath();
          ctx.ellipse(dropX, dropY, 3.4 * s, 5.6 * s, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    if (atkId === 'A07' && fi >= 2 && fi <= 13) {
      ctx.save();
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
      ctx.fillText('THIS IS FOR CHRISTOPHER ROBIN!', bx, by);
      ctx.restore();
    }

    // A01 Active natural waist-height weapon motion trail + floor dust ONLY (F04-F12; ZERO sky-to-floor ribbon, ZERO Recovery draw!)
    if (atkId === 'A01') {
      if (fi >= 4 && fi <= 12) {
        const gAim = getHoneyBearA01GroundAim(g);
        const isClawBeat = fi >= 7 && fi <= 9;
        const tipX = isClawBeat
          ? (typeof g.sockB_X === 'number' ? g.sockB_X : undefined)
          : (typeof g.sockA_X === 'number' ? g.sockA_X : undefined);
        const tipY = isClawBeat
          ? (typeof g.sockB_Y === 'number' ? g.sockB_Y : undefined)
          : (typeof g.sockA_Y === 'number' ? g.sockA_Y : undefined);
        const prevTipX = isClawBeat ? g.prevSockB_X : g.prevSockA_X;
        const prevTipY = isClawBeat ? g.prevSockB_Y : g.prevSockA_Y;
        const prev2TipX = isClawBeat ? undefined : g.prev2SockA_X;
        const prev2TipY = isClawBeat ? undefined : g.prev2SockA_Y;

        const env = buildAuthoritativeAttackEnvelope({
          bossId: 'honeybear',
          attackId: 'A01',
          originX: gAim.ox,
          originY: gAim.oy,
          aimAngle: gAim.ang,
          frameIdx: fi,
          totalFrames: 16,
          scale: s,
          spec,
        });
        const hb = env.honeybearA01;
        const gp = hb.groundProjection;

        ctx.save();
        // Subtle natural motion arc directly behind the waist-level moving mace/claw head (NO vertical curtain/ribbon!)
        if (typeof tipX === 'number' && typeof tipY === 'number' && typeof prevTipX === 'number' && typeof prevTipY === 'number') {
          const delta = Math.hypot(tipX - prevTipX, tipY - prevTipY);
          if (delta > 5 * s && delta < 260 * s) {
            const grad = ctx.createLinearGradient(prevTipX, prevTipY, tipX, tipY);
            if (isClawBeat) {
              grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.04)');
              grad.addColorStop(0.65, 'rgba(254, 240, 138, 0.45)');
              grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.85)');
            } else {
              grad.addColorStop(0.0, 'rgba(245, 158, 11, 0.04)');
              grad.addColorStop(0.60, 'rgba(250, 204, 21, 0.48)');
              grad.addColorStop(1.0, 'rgba(254, 249, 195, 0.88)');
            }
            ctx.strokeStyle = grad;
            ctx.lineWidth = (isClawBeat ? 4.2 : 6.0) * s;
            ctx.lineCap = 'round';
            ctx.beginPath();
            if (typeof prev2TipX === 'number' && typeof prev2TipY === 'number'
              && Math.hypot(prevTipX - prev2TipX, prevTipY - prev2TipY) < 240 * s) {
              ctx.moveTo(prev2TipX, prev2TipY);
              ctx.quadraticCurveTo(prevTipX, prevTipY, tipX, tipY);
            } else {
              ctx.moveTo(prevTipX, prevTipY);
              ctx.lineTo(tipX, tipY);
            }
            ctx.stroke();
          }
        }

        // Crisp subtle honey-dust sparks right on the floor sweep apex on peak beat frames
        const isPeakBeat = fi === 5 || fi === 8 || fi === 11;
        if (isPeakBeat) {
          const dropCount = isClawBeat ? 4 : 5;
          for (let d = 0; d < dropCount; d++) {
            const frac = (d / (dropCount - 1)) - 0.5;
            const burstAng = gAim.ang + frac * 1.4;
            const burstDist = (14 + ((d * 11 + fi * 5) % 18)) * s;
            const bx = gp.x + Math.cos(burstAng) * burstDist;
            const by = gp.y + Math.sin(burstAng) * burstDist * 0.55 - (5 + (d % 3) * 4) * s;
            ctx.fillStyle = d % 2 === 0 ? '#fde047' : '#f59e0b';
            ctx.beginPath();
            ctx.arc(bx, by, (isClawBeat ? 2.0 : 2.6) * s, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }
      return;
    }

    drawHoneyBearLiveHammerHitbox(atkId === 'A03' && fi >= 8 && fi <= 13, '#ef4444', 'A03', 'HONEYED');

    if (fi < 6) return;

    if (false) {
    } else if (atkId === 'A02' && fi >= 7) {
      const rollT = Math.min(1, (fi - 7) / 8);
      const dist = spec.rangePx * s * rollT;
      const gx = ox + aim.ux * dist;
      const gy = oy + aim.uy * dist;
      ctx.save();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.56)';
      ctx.lineWidth = 10 * s;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(gx, gy);
      ctx.stroke();
      ctx.restore();
      drawGroundShadow(ctx, gx, gy, 16 * s, 7 * s);
      const famKey = `A02_ROLLING_POT_${(fi - 7) % 4}`;
      drawSpriteOrAscii(ctx, g, famKey, gx, gy - 12 * s, aim.ang * 0.25, 2.3 * s, 3.6 * s, '(O)', '#d97706', '#fef08a', 24 * s, glowOn);
      reg(g, { type: 'circle', x: gx, y: gy, r: spec.halfW * s, active: true, tag: 'A02' });
    } else if (atkId === 'A03' && fi >= 7 && fi <= 13) {
      const tipX = typeof g.sockA_X === 'number' ? g.sockA_X : (ox + aim.ux * 108 * s);
      const tipY = typeof g.sockA_Y === 'number' ? g.sockA_Y : (oy + aim.uy * 108 * s - 28 * s);
      const lowX = ox + aim.ux * 54 * s;
      const lowY = oy + aim.uy * 54 * s + 6 * s;
      const midX = (lowX + tipX) * 0.5 + aim.ux * 34 * s;
      const midY = (lowY + tipY) * 0.5 + 18 * s;
      const upperAng = Math.atan2(tipY - lowY, tipX - lowX);
      ctx.save();
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.78)';
      ctx.lineWidth = 14 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lowX, lowY);
      ctx.quadraticCurveTo(midX, midY, tipX, tipY);
      ctx.stroke();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 6.5 * s;
      ctx.stroke();
      ctx.restore();
      drawSpriteOrAscii(ctx, g, 'A03_HONEY_UPPERCUT', tipX, tipY, upperAng, 2.2 * s, 3.4 * s, '^^^', '#fde047', '#ffffff', 16 * s, glowOn, 1.05, 1.0, 0.5, true);
      if (fi >= 7 && fi <= 10) {
        const baseX = typeof g.baseBossX === 'number' ? g.baseBossX : ox;
        const baseY = typeof g.baseBossY === 'number' ? g.baseBossY : oy;
        const lungeLen = Math.max(64 * s, Math.hypot(tipX - baseX, tipY - baseY));
        reg(g, { type: 'obb', x0: baseX, y0: baseY, ang: aim.ang, len: Math.min(spec.rangePx * s, lungeLen), halfW: spec.halfW * 0.78 * s, active: true, tag: 'A03', statusFx: 'HONEYED' });
      }
    } else if (atkId === 'A04' && fi >= 6 && fi <= 12) {
      const splashT = Math.min(1, (fi - 6) / 5);
      const R = spec.aoeR * s * splashT;
      ctx.save();
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
      ctx.lineWidth = 4.0 * s;
      ctx.beginPath();
      ctx.ellipse(ox, oy, R, R * FLOOR_SQUASH, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2 + 0.18;
        const px = ox + Math.cos(a) * R * 0.92;
        const py = oy + Math.sin(a) * R * FLOOR_SQUASH * 0.92 - (1 - splashT) * 30 * s;
        drawSpriteOrAscii(ctx, g, 'A04_SPLAT_POT', px, py, a, 2.0 * s, 3.1 * s, 'o@o', '#facc15', '#ffffff', 17 * s, glowOn);
      }
      reg(g, { type: 'ellipse', x: ox, y: oy, rx: Math.max(24 * s, R), ry: Math.max(14 * s, R * FLOOR_SQUASH), active: true, tag: 'A04', statusFx: 'SLOW' });
    } else if (atkId === 'A05') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      if (fi >= 8 && fi <= 11) {
        const lobT = Math.min(1, (fi - 8) / 3);
        const startY = g.sockB_Y ?? sy;
        const gx = ox + (tPos.x - ox) * lobT;
        const gy = oy + (tPos.y - oy) * lobT;
        const pyAir = (startY + (tPos.y - startY) * lobT) - Math.sin(lobT * Math.PI) * 115 * s;
        drawGroundShadow(ctx, gx, gy, 15 * s, 7 * s);
        const famKey = `A05_THROWN_POT_${(fi - 8) % 4}`;
        drawSpriteOrAscii(ctx, g, famKey, gx, pyAir, lobT * 1.8, 2.3 * s, 3.6 * s, '[H]', '#d97706', '#fef08a', 24 * s, glowOn);
        if (fi >= 10) {
          drawStage2GroundRingWithTether(ctx, g, gx, pyAir, tPos.x, tPos.y, spec.aoeR * s, spec.aoeR * FLOOR_SQUASH * s, '#f59e0b', 'A05', 'SLOW');
        }
      } else if (fi >= 12) {
        drawSpriteOrAscii(ctx, g, 'A05_SPLASH_RING', tPos.x, tPos.y - 10 * s, 0, 2.35 * s, 3.55 * s, '*~*', '#facc15', '#ffffff', 16 * s, glowOn);
        drawStage2GroundRingWithTether(ctx, g, tPos.x, tPos.y - 10 * s, tPos.x, tPos.y, spec.aoeR * s, spec.aoeR * FLOOR_SQUASH * s, '#facc15', 'A05', 'SLOW');
      }
    } else if (atkId === 'A06') {
      const seed = sbState ? (sbState.honeyBearCastSeed || 0) : 0;
      const circles = getHoneyDrumCircles(ox, oy, s, g.canvasW, g.canvasH, seed);
      const pulse = 0.45 + Math.min(1, (fi - 6) / 6) * 0.55;
      for (const c of circles) {
        drawFloorRing(ctx, c.x, c.y, c.r * pulse, '#facc15', 0.20, 1);
        drawSpriteOrAscii(ctx, g, 'A06_DRUM_WAVE', c.x, c.y - 10 * s, 0, (c.isSelf ? 2.45 : 1.95) * s, (c.isSelf ? 3.7 : 2.95) * s, '((o))', '#fde047', '#ffffff', 14 * s, glowOn);
        reg(g, { type: 'ellipse', x: c.x, y: c.y, rx: c.r * pulse, ry: c.r * FLOOR_SQUASH * pulse, active: true, tag: 'A06', statusFx: 'SLOW' });
      }
    } else if (atkId === 'A07' && fi >= 10) {
      const startX = g.sockB_X ?? sx;
      const startY = g.sockB_Y ?? sy;
      const lt = Math.min(1, (fi - 10) / 5);
      const dist = spec.rangePx * s * lt;
      const gx = ox + aim.ux * dist;
      const gy = oy + aim.uy * dist;
      const px = startX + (gx - startX) * lt;
      const py = startY + (gy - startY) * lt - Math.sin(lt * Math.PI) * 14 * s;
      drawGroundShadow(ctx, gx, gy, 13 * s, 5.5 * s);
      drawSpriteOrAscii(ctx, g, 'A07_CHRISTOPHER_ROBIN_LETTER', px, py, aim.ang, 2.3 * s, 3.6 * s, '[LETTER]', '#fef08a', '#ffffff', 20 * s, glowOn);
      reg(g, { type: 'capsule', x0: ox + aim.ux * Math.max(0, dist - 90 * s), y0: oy + aim.uy * Math.max(0, dist - 90 * s), x1: gx, y1: gy, r: spec.halfW * s, active: true, isOhk: true, tag: 'A07' });
    }
    return;
  }

  if (fi < 6) return;
  const t = Math.min(1, Math.max(0, (fi - 6) / 7));
  const ohkT = Math.min(1, Math.max(0, (fi - 10) / 5));

  const fireLinear = (famKey, glyph, color, distPx, sz = 18, spin = 0, angleOff = 0, startX = sx, startY = sy, hitR = 24, isOhk = false, statusFx = '') => {
    const a = aim.ang + angleOff;
    const prog = isOhk ? ohkT : t;
    const d = distPx * s * prog;
    const gx = ox + Math.cos(a) * d;
    const gy = oy + Math.sin(a) * d;
    const px = startX + (gx - startX) * prog;
    const py = startY + (gy - startY) * prog - Math.sin(prog * Math.PI) * 12 * s;
    drawGroundShadow(ctx, gx, gy, 12 * s, 5.5 * s);
    if (famKey) {
      drawSpriteOrAscii(ctx, g, famKey, px, py, a + prog * spin, 2.1 * s, 3.25 * s, glyph, color, '#ffffff', sz * s, glowOn);
    } else {
      drawAsciiToken(ctx, px, py, glyph, color, '#ffffff', sz * s, a + prog * spin, glowOn);
    }
    reg(g, { type: 'circle', x: gx, y: gy, r: hitR * s, active: true, isOhk, tag: atkId, statusFx });
    return { px, py, gx, gy };
  };

  /* ---- HOLLOW WARDEN (A01-A07 — LIVE BROADSWORD SPRITE HITBOXES & MOURNING MIST) ---- */
  if (bossId === 'hollowwarden') {
    if (atkId === 'A01' || atkId === 'A03') {
      drawStage2LiveWeaponHitbox(ctx, g, {
        aim, ox, oy, s, glowOn,
        gripX: g.gripSockX, gripY: g.gripSockY,
        tipX: g.sockA_X, tipY: g.sockA_Y,
        prevGripX: g.prevGripSockX, prevGripY: g.prevGripSockY,
        prevTipX: g.prevSockA_X, prevTipY: g.prevSockA_Y,
        active: fi >= 7 && fi <= 12,
        halfW: spec.halfW * s,
        fallbackLen: spec.rangePx * s * 0.88,
        trailColor: atkId === 'A03' ? '#38bdf8' : '#f59e0b',
        famKey: 'A01_RUST_BROADSWORD',
        cw: 2.35 * s, ch: 3.55 * s, anchorXFrac: 0.16,
        fallbackGlyph: '==|==>', tag: atkId,
        statusFx: atkId === 'A03' ? 'SLOW' : ''
      });
    } else if (atkId === 'A02') {
      [-0.22, 0, 0.22].forEach((da) => fireLinear('A02_WISP_ORB', '(~o~)', '#f59e0b', spec.rangePx, 17, 2.5, da, g.sockB_X ?? sx, g.sockB_Y ?? sy, spec.halfW * FLOOR_SQUASH));
    } else if (atkId === 'A04') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const R = spec.aoeR * s;
      for (let m = 0; m < 3; m++) {
        const ma = fi * 0.32 + (m * Math.PI * 2) / 3;
        drawSpriteOrAscii(ctx, g, 'A04_MOURNING_MIST', tPos.x + Math.cos(ma) * R * 0.42, tPos.y + Math.sin(ma) * R * 0.22 - 14 * s, ma * 0.2, 2.1 * s, 3.2 * s, '(~)', '#cbd5e1', '#f8fafc', 16 * s, glowOn);
      }
      drawStage2GroundRingWithTether(ctx, g, tPos.x, tPos.y - 14 * s, tPos.x, tPos.y, R, R * FLOOR_SQUASH, '#94a3b8', 'A04', 'SLOW');
    } else if (atkId === 'A05') {
      const positions = [0, 1, 2].map((i) => {
        const a = fi * 0.48 + (i * Math.PI * 2) / 3;
        const r = (48 + t * 88) * s;
        return { x: ox + Math.cos(a) * r, y: oy + Math.sin(a) * r * 0.58 };
      });
      syncTransientMinions(sbState, bossId, atkId, positions, 'WISP');
      positions.forEach((pos, idx) => {
        if (!isMinionAlive(sbState, bossId, atkId, idx)) return;
        drawGroundShadow(ctx, pos.x, pos.y + 8 * s, 10 * s, 4.5 * s);
        drawSpriteOrAscii(ctx, g, 'A05_SWARM_WISP', pos.x, pos.y - 14 * s, 0, 1.9 * s, 2.9 * s, '(o)', '#f59e0b', '#fef3c7', 16 * s, glowOn);
        drawAsciiToken(ctx, pos.x, pos.y - 28 * s, '1HP', '#fef08a', '#ffffff', 9 * s, 0, false);
        reg(g, { type: 'circle', x: pos.x, y: pos.y, r: 22 * s, active: true, tag: 'A05_1HP' });
      });
    } else if (atkId === 'A06') {
      const dashLen = Math.max(64 * s, spec.rangePx * s * Math.min(1, t * 1.2));
      drawStage2LiveWeaponHitbox(ctx, g, {
        aim, ox, oy, s, glowOn,
        gripX: g.gripSockX, gripY: g.gripSockY,
        tipX: ox + aim.ux * dashLen, tipY: oy + aim.uy * dashLen - 18 * s,
        prevGripX: g.prevGripSockX, prevGripY: g.prevGripSockY,
        prevTipX: g.prevSockA_X, prevTipY: g.prevSockA_Y,
        active: fi >= 6 && fi <= 13,
        halfW: spec.halfW * s,
        fallbackLen: dashLen,
        trailColor: '#f59e0b',
        famKey: 'A01_RUST_BROADSWORD',
        cw: 2.35 * s, ch: 3.55 * s, anchorXFrac: 0.25,
        fallbackGlyph: '==|==>', tag: 'A06'
      });
    } else if (atkId === 'A07' && fi >= 10) {
      const len = spec.rangePx * s;
      const ex = ox + aim.ux * len;
      const ey = oy + aim.uy * len;
      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 20 * s;
      ctx.beginPath();
      ctx.moveTo(ox, oy - 18 * s);
      ctx.lineTo(ex, ey - 18 * s);
      ctx.stroke();
      ctx.strokeStyle = '#fef2f2';
      ctx.lineWidth = 6 * s;
      ctx.stroke();
      ctx.restore();
      drawSpriteOrAscii(ctx, g, 'A07_HOLLOW_BELL', ox + aim.ux * len * ohkT, oy + aim.uy * len * ohkT - 20 * s, 0, 2.4 * s, 3.7 * s, '[BELL]', '#ef4444', '#fef08a', 22 * s, glowOn);
      reg(g, { type: 'obb', x0: ox, y0: oy, ang: aim.ang, len, halfW: spec.halfW * s, active: true, isOhk: true, tag: 'A07' });
    }
    return;
  }

  /* ---- PORK KING (A01-A07 — LIVE WAR-HAUNCH, BOAR CHARGE, BROTH SPLASH & BELLY QUAKE) ---- */
  if (bossId === 'porkking') {
    if (atkId === 'A01') {
      drawStage2LiveWeaponHitbox(ctx, g, {
        aim, ox, oy, s, glowOn,
        gripX: g.gripSockX, gripY: g.gripSockY,
        tipX: g.sockA_X, tipY: g.sockA_Y,
        prevGripX: g.prevGripSockX, prevGripY: g.prevGripSockY,
        prevTipX: g.prevSockA_X, prevTipY: g.prevSockA_Y,
        active: fi >= 7 && fi <= 12,
        halfW: spec.halfW * s,
        fallbackLen: spec.rangePx * s * 0.88,
        trailColor: '#facc15',
        famKey: 'A01_WAR_HAUNCH',
        cw: 2.35 * s, ch: 3.55 * s, anchorXFrac: 0.16,
        fallbackGlyph: '///#>', tag: 'A01'
      });
    } else if (atkId === 'A02') {
      const chargeLen = Math.max(54 * s, spec.rangePx * s * Math.min(1, t * 1.25));
      const cx = ox + aim.ux * chargeLen;
      const cy = oy + aim.uy * chargeLen;
      drawSpriteOrAscii(ctx, g, 'A02_BOAR_CHARGE', cx, cy - 18 * s, aim.ang, 2.4 * s, 3.65 * s, '>>>', '#ef4444', '#fef08a', 18 * s, glowOn, 1.15, 1.0, 0.72, true);
      reg(g, { type: 'obb', x0: ox, y0: oy, ang: aim.ang, len: chargeLen, halfW: spec.halfW * s, active: true, tag: 'A02' });
    } else if (atkId === 'A03') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const R = spec.aoeR * s;
      if (fi <= 9) {
        const lobT = Math.min(1, (fi - 6) / 3);
        const gx = ox + (tPos.x - ox) * lobT;
        const gy = oy + (tPos.y - oy) * lobT;
        drawGroundShadow(ctx, gx, gy, 16 * s, 7 * s);
        drawSpriteOrAscii(ctx, g, 'A03_CAULDRON', gx, gy - Math.sin(lobT * Math.PI) * 95 * s - 12 * s, lobT * 2.5, 2.2 * s, 3.4 * s, '[POT]', '#f97316', '#fef08a', 20 * s, glowOn);
      } else {
        drawSpriteOrAscii(ctx, g, 'A03_BROTH_SPLASH', tPos.x, tPos.y - 12 * s, 0, 2.4 * s, 3.6 * s, '~*~', '#f97316', '#ffffff', 16 * s, glowOn);
        drawStage2GroundRingWithTether(ctx, g, tPos.x, tPos.y - 12 * s, tPos.x, tPos.y, R, R * FLOOR_SQUASH, '#f97316', 'A03', 'BURN');
      }
    } else if (atkId === 'A04') {
      const reachT = t <= 0.55 ? t / 0.55 : (1 - t) / 0.45;
      const hx = ox + aim.ux * spec.rangePx * s * reachT;
      const hy = oy + aim.uy * spec.rangePx * s * reachT;
      ctx.save();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3.5 * s;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(g.sockB_X ?? sx, g.sockB_Y ?? sy);
      ctx.lineTo(hx, hy - 14 * s);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      drawSpriteOrAscii(ctx, g, 'A04_MEAT_HOOK', hx, hy - 14 * s, aim.ang, 2.2 * s, 3.4 * s, '--J', '#cbd5e1', '#fef08a', 20 * s, glowOn);
      reg(g, { type: 'capsule', x0: ox, y0: oy, x1: hx, y1: hy, r: spec.halfW * s, active: true, tag: 'A04', statusFx: 'PULL' });
    } else if (atkId === 'A05') {
      const positions = [-1, 0, 1].map((k) => {
        const d = (64 + t * 185) * s;
        return { x: ox + aim.ux * d + aim.nx * k * 54 * s, y: oy + aim.uy * d + aim.ny * k * 34 * s };
      });
      syncTransientMinions(sbState, bossId, atkId, positions, 'HOGLET');
      positions.forEach((pos, idx) => {
        if (!isMinionAlive(sbState, bossId, atkId, idx)) return;
        drawGroundShadow(ctx, pos.x, pos.y + 6 * s, 12 * s, 5 * s);
        drawSpriteOrAscii(ctx, g, 'A05_HOGLET', pos.x, pos.y - 12 * s, 0, 2.0 * s, 3.1 * s, '<H>', '#fda4af', '#facc15', 16 * s, glowOn);
        drawAsciiToken(ctx, pos.x, pos.y - 26 * s, '1HP', '#fef08a', '#ffffff', 9 * s, 0, false);
        reg(g, { type: 'circle', x: pos.x, y: pos.y, r: 24 * s, active: true, tag: 'A05_1HP' });
      });
    } else if (atkId === 'A06') {
      const R = spec.aoeR * s * Math.min(1, 0.35 + t * 0.72);
      drawFloorRing(ctx, ox, oy, R, '#ef4444', 0.24, 1);
      drawFloorRing(ctx, ox, oy, R * 0.62, '#facc15', 0.14, 1, true);
      drawSpriteOrAscii(ctx, g, 'A06_BELLY_QUAKE', ox, oy - 14 * s, 0, 2.5 * s, 3.7 * s, '((@))', '#ef4444', '#fef08a', 18 * s, glowOn);
      reg(g, { type: 'ellipse', x: ox, y: oy, rx: R, ry: R * FLOOR_SQUASH, active: true, tag: 'A06' });
    } else if (atkId === 'A07' && fi >= 10) {
      const len = spec.rangePx * s;
      const cx = ox + aim.ux * len * ohkT;
      const cy = oy + aim.uy * len * ohkT;
      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 22 * s;
      ctx.beginPath();
      ctx.moveTo(ox, oy - 16 * s);
      ctx.lineTo(ox + aim.ux * len, oy + aim.uy * len - 16 * s);
      ctx.stroke();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 6 * s;
      ctx.stroke();
      ctx.restore();
      drawSpriteOrAscii(ctx, g, 'A07_CLEAVER', cx, cy - 16 * s, aim.ang + ohkT * 2.5, 2.5 * s, 3.8 * s, '[CLEAVER]', '#ef4444', '#fef08a', 22 * s, glowOn);
      reg(g, { type: 'obb', x0: ox, y0: oy, ang: aim.ang, len, halfW: spec.halfW * s, active: true, isOhk: true, tag: 'A07' });
    }
    return;
  }

  /* ---- WOBBLE ---- */
  if (bossId === 'wobble') {
    const baseOx = typeof g.baseGroundOriginX === 'number' ? g.baseGroundOriginX : (typeof g.baseBossX === 'number' ? g.baseBossX : ox);
    const baseOy = typeof g.baseGroundOriginY === 'number' ? g.baseGroundOriginY : oy;
    if (atkId === 'A01') {
      // Reconciled Royal Mallet Swipe: subtle waist-level mallet motion arc ONLY on Active F06-F09!
      // ZERO dotted drop-lines, ZERO artificial projection tethers, ZERO Recovery draw!
      if (fi >= 6 && fi <= 9) {
        const gAim = getHoneyBearA01GroundAim(g);
        const tX = g.sockA_X;
        const tY = g.sockA_Y;
        const pX = g.prevSockA_X;
        const pY = g.prevSockA_Y;
        const p2X = g.prev2SockA_X;
        const p2Y = g.prev2SockA_Y;
        ctx.save();
        if (typeof tX === 'number' && typeof tY === 'number' && typeof pX === 'number' && typeof pY === 'number') {
          const delta = Math.hypot(tX - pX, tY - pY);
          if (delta > 5 * s && delta < 280 * s) {
            const grad = ctx.createLinearGradient(pX, pY, tX, tY);
            grad.addColorStop(0.0, 'rgba(56, 189, 248, 0.05)');
            grad.addColorStop(0.55, 'rgba(125, 211, 252, 0.52)');
            grad.addColorStop(1.0, 'rgba(254, 240, 138, 0.90)');
            ctx.strokeStyle = grad;
            ctx.lineWidth = 6.2 * s;
            ctx.lineCap = 'round';
            ctx.beginPath();
            if (typeof p2X === 'number' && typeof p2Y === 'number' && Math.hypot(pX - p2X, pY - p2Y) < 260 * s) {
              ctx.moveTo(p2X, p2Y);
              ctx.quadraticCurveTo(pX, pY, tX, tY);
            } else {
              ctx.moveTo(pX, pY);
              ctx.lineTo(tX, tY);
            }
            ctx.stroke();
          }
        }
        // Subtle floor spray sparks at mallet sweep apex (F07-F08)
        if (fi === 7 || fi === 8) {
          const env = buildAuthoritativeAttackEnvelope({
            bossId: 'wobble', attackId: 'A01', originX: gAim.ox, originY: gAim.oy, aimAngle: gAim.ang, frameIdx: fi, totalFrames: 16, scale: s, spec,
          });
          const gp = env.wobbleA01?.groundContact || env.wobbleA01?.groundProjection;
          if (gp && Number.isFinite(gp.x) && Number.isFinite(gp.y)) {
            for (let d = 0; d < 5; d++) {
              const frac = (d / 4) - 0.5;
              const ang = gAim.ang + frac * 1.3;
              const dist = (14 + ((d * 9 + fi * 5) % 16)) * s;
              ctx.fillStyle = d % 2 === 0 ? '#7dd3fc' : '#fef08a';
              ctx.beginPath();
              ctx.arc(gp.x + Math.cos(ang) * dist, gp.y + Math.sin(ang) * dist * 0.55 - (4 + (d % 3) * 3) * s, 2.4 * s, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
        ctx.restore();
      }
      return;
    } else if (atkId === 'A02') {
      const a = fi * 1.25;
      const mx = ox + Math.cos(a) * spec.aoeR * 0.78 * s;
      const my = oy + Math.sin(a) * spec.aoeR * 0.44 * s;
      drawSpriteOrAscii(ctx, g, `A03_MALLET_${fi % 2}`, mx, my - 22 * s, a, 2.25 * s, 3.4 * s, '[==]', '#facc15', '#ffffff', 22 * s, glowOn, 1, 1, 0.25, true);
      drawStage2GroundRingWithTether(ctx, g, mx, my - 22 * s, mx, my, 34 * s, 19 * s, '#facc15', 'A02');
      reg(g, { type: 'ellipse', x: ox, y: oy, rx: spec.aoeR * s, ry: spec.aoeR * FLOOR_SQUASH * s, active: true, tag: 'A02' });
    } else if (atkId === 'A03') {
      // Mallet throw out (F6-F8), hover/spin at max range (F8-F10) while Wobble charges forward to catch/retrieve (F9-F13)
      const throwPhase = fi <= 9 ? Math.min(1, (fi - 6) / 2.5) : 1;
      const distOut = spec.rangePx * 0.86 * s * throwPhase;
      const mx = baseOx + aim.ux * distOut;
      const my = baseOy + aim.uy * distOut;
      drawGroundShadow(ctx, mx, my, 15 * s, 7 * s);
      drawSpriteOrAscii(ctx, g, `A03_MALLET_${fi % 2}`, mx, my - 18 * s, fi * 0.85, 2.3 * s, 3.5 * s, '[==]', '#d97706', '#fef08a', 22 * s, glowOn);
      reg(g, { type: 'circle', x: mx, y: my, r: Math.min(spec.halfW * s, 34 * s), active: true, tag: 'A03' });
      const chargeProg = fi >= 8 ? Math.min(1, (fi - 7) / 4) : Math.min(0.45, throwPhase * 0.45);
      reg(g, { type: 'obb', x0: baseOx, y0: baseOy, ang: aim.ang, len: Math.max(48 * s, distOut * chargeProg), halfW: spec.halfW * 0.92 * s, active: true, tag: 'A03' });
    } else if (atkId === 'A04') {
      // Seismic slam triggers ONLY once Wobble lands from his jump at fi >= 7, centered squarely on forward hammer impact!
      if (fi >= 7) {
        const env = buildAuthoritativeAttackEnvelope({
          bossId: 'wobble', attackId: 'A04', originX: baseOx, originY: baseOy, aimAngle: aim.ang, frameIdx: fi, totalFrames: 16, scale: s, spec,
        });
        const imp = env.impactPoints[0] || { x: baseOx + aim.ux * 118 * s, y: baseOy + aim.uy * 118 * s };
        const slamT = Math.min(1, (fi - 7) / 5);
        const R = spec.aoeR * s * Math.min(1, 0.55 + slamT * 0.45);
        drawSpriteOrAscii(ctx, g, 'A04_BRINE_SPLASH', imp.x, imp.y - 14 * s, 0, 2.4 * s, 3.6 * s, '~~~', '#38bdf8', '#ffffff', 18 * s, glowOn, 0.9 + slamT * 0.4, 0.9 + slamT * 0.3, 0.5, false);
        if (fi <= 11 && Number.isFinite(g.sockA_X)) {
          drawStage2GroundRingWithTether(ctx, g, g.sockA_X, g.sockA_Y, imp.x, imp.y, 44 * s, 24 * s, '#38bdf8', 'A04');
        }
        drawFloorRing(ctx, imp.x, imp.y, R, '#38bdf8', 0.28, 1);
        reg(g, { type: 'ellipse', x: imp.x, y: imp.y, rx: R, ry: R * FLOOR_SQUASH, active: true, tag: 'A04' });
      }
    } else if (atkId === 'A05') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      fireLinear('A05_TOMATO', '(X)', '#a855f7', tPos.dist / s, 19, 4, 0, sx, sy, 28, false, 'SLOW');
      if (fi >= 10) reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: spec.aoeR * s, ry: spec.aoeR * FLOOR_SQUASH * s, active: true, tag: 'A05', statusFx: 'SLOW' });
    } else if (atkId === 'A06') {
      const R = spec.aoeR * s;
      if (fi >= 6 && fi <= 12 && Number.isFinite(g.sockA_X)) {
        drawStage2GroundRingWithTether(ctx, g, g.sockA_X, g.sockA_Y, g.sockA_X, oy + 10 * s, 36 * s, 20 * s, '#60a5fa', 'A06');
      }
      // 3 paired hammer slams spawn pairs sequentially: F6 -> 0..1, F8 -> 2..3, F10 -> 4..5
      for (let i = 0; i < 6; i++) {
        const unlockFi = i < 2 ? 6 : (i < 4 ? 8 : 10);
        if (fi < unlockFi) continue;
        const a = (i / 6) * Math.PI * 2 + 0.3;
        const cx = ox + Math.cos(a) * 145 * s;
        const cy = oy + Math.sin(a) * 86 * s;
        drawSpriteOrAscii(ctx, g, 'A04_BRINE_SPLASH', cx, cy - 10 * s, a, 1.9 * s, 2.9 * s, '~~~', '#60a5fa', '#ffffff', 16 * s, glowOn);
        drawStage2GroundRingWithTether(ctx, g, cx, cy - 10 * s, cx, cy, R, R * FLOOR_SQUASH, '#60a5fa', 'A06', 'SLOW');
      }
    } else if (atkId === 'A07' && fi >= 10) {
      fireLinear('A07_TOMATO_OHK', '((*))', '#c084fc', spec.rangePx, 24, 12, 0, sx, sy, spec.halfW, true);
    }
    return;
  }

  /* ---- LIBRARIAN ---- */
  if (bossId === 'librarian') {
    if (atkId === 'A01') {
      [-0.14, 0, 0.14].forEach((da) => fireLinear('A01_PAGE_WHITE', '[=]', '#fef3c7', spec.rangePx, 16, 4, da, sx, sy, spec.halfW * 0.72));
    } else if (atkId === 'A02') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const prog = Math.min(1, t * 1.3);
      const bx = ox + (tPos.x - ox) * prog;
      const by = oy + (tPos.y - oy) * prog;
      drawSpriteOrAscii(ctx, g, 'A02_SEALED_BOOK', bx, by - 12 * s, prog * 3, 2.0 * s, 3.0 * s, '[TOME]', '#fef3c7', '#ffffff', 16 * s, glowOn);
      if (prog >= 1.0 || fi >= 8) {
        const R = spec.aoeR * s * Math.min(1, (fi - 8) / 7);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const px = tPos.x + Math.cos(a) * R;
          const py = tPos.y + Math.sin(a) * R * FLOOR_SQUASH;
          drawSpriteOrAscii(ctx, g, 'A01_PAGE_WHITE', px, py - 10 * s, a, 1.6 * s, 2.5 * s, '[~]', '#fef3c7', '#ffffff', 14 * s, glowOn);
          reg(g, { type: 'circle', x: px, y: py, r: 22 * s, active: fi >= 9, tag: 'A02' });
        }
      }
    } else if (atkId === 'A03') {
      const R = (50 + t * (spec.aoeR - 50)) * s;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + t * 3.2;
        const px = ox + Math.cos(a) * R;
        const py = oy + Math.sin(a) * R * FLOOR_SQUASH;
        drawSpriteOrAscii(ctx, g, 'A03_PAGE_FROST', px, py - 12 * s, a, 1.8 * s, 2.8 * s, '[*]', '#38bdf8', '#ffffff', 15 * s, glowOn);
        reg(g, { type: 'circle', x: px, y: py, r: 24 * s, active: true, tag: 'A03', statusFx: 'SLOW' });
      }
    } else if (atkId === 'A04') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      for (let i = 0; i < 6; i++) {
        const drop = Math.max(0, Math.min(1, t * 1.4 - i * 0.1));
        const bx = tPos.x + Math.cos(i * 1.3) * 42 * s;
        const by = tPos.y + Math.sin(i * 1.3) * 24 * s;
        drawSpriteOrAscii(ctx, g, 'A04_TOME_0', bx, by - (1 - drop) * 115 * s, drop * 2.4, 1.9 * s, 2.9 * s, '[B]', '#f43f5e', '#fef3c7', 16 * s, glowOn);
      }
      reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: spec.aoeR * s, ry: spec.aoeR * FLOOR_SQUASH * s, active: fi >= 8, tag: 'A04' });
    } else if (atkId === 'A05') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      drawSpriteOrAscii(ctx, g, 'A05_SILENCE_SEAL', tPos.x, tPos.y - 20 * s, 0, 2.2 * s, 3.4 * s, '[X]', '#e879f9', '#ffffff', 16 * s, glowOn);
      drawStage2GroundRingWithTether(ctx, g, tPos.x, tPos.y - 20 * s, tPos.x, tPos.y, spec.aoeR * s, spec.aoeR * FLOOR_SQUASH * s, '#a855f7', 'A05', 'SILENCE');
    } else if (atkId === 'A06') {
      drawStage2LiveWeaponHitbox(ctx, g, {
        aim, ox, oy, s, glowOn,
        gripX: g.gripSockX, gripY: g.gripSockY,
        tipX: g.sockA_X, tipY: g.sockA_Y,
        prevGripX: g.prevGripSockX, prevGripY: g.prevGripSockY,
        prevTipX: g.prevSockA_X, prevTipY: g.prevSockA_Y,
        active: fi >= 7 && fi <= 12,
        halfW: spec.halfW * s,
        fallbackLen: spec.rangePx * s * 0.88,
        trailColor: '#f59e0b',
        famKey: 'A06_TOME_SWIPE',
        cw: 2.35 * s, ch: 3.55 * s, anchorXFrac: 0.16,
        fallbackGlyph: '[[#]]', tag: 'A06'
      });
    } else if (atkId === 'A07' && fi >= 10) {
      fireLinear('A07_OVERDUE', '[LATE!]', '#ef4444', spec.rangePx, 18, 0, 0, sx, sy, spec.halfW, true);
    }
    return;
  }

  /* ---- GARGANTUA ---- */
  if (bossId === 'gargantua') {
    if (atkId === 'A01') {
      fireLinear(`A01_BOULDER_${fi % 2}`, '(@)', '#c8a484', spec.rangePx, 24, 9, 0, sx, sy, spec.halfW);
    } else if (atkId === 'A02') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      fireLinear('A01_BOULDER_0', '(#)', '#c8a484', tPos.dist / s, 22, 6, 0, sx, sy, 32);
      if (fi >= 10) {
        reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: spec.aoeR * s, ry: spec.aoeR * FLOOR_SQUASH * s, active: true, tag: 'A02' });
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + 0.4;
          const sx0 = tPos.x + Math.cos(a) * spec.aoeR * 0.88 * s;
          const sy0 = tPos.y + Math.sin(a) * spec.aoeR * 0.52 * s;
          drawSpriteOrAscii(ctx, g, 'A02_SHARD', sx0, sy0 - 12 * s, a, 1.9 * s, 2.9 * s, '<#>', '#fde047', '#ffffff', 16 * s, glowOn);
          reg(g, { type: 'ellipse', x: sx0, y: sy0, rx: 32 * s, ry: 32 * FLOOR_SQUASH * s, active: true, tag: 'A02' });
        }
      }
    } else if (atkId === 'A03') {
      drawStage2LiveWeaponHitbox(ctx, g, {
        aim, ox, oy, s, glowOn,
        gripX: g.gripSockX, gripY: g.gripSockY,
        tipX: g.sockA_X, tipY: g.sockA_Y,
        prevGripX: g.prevGripSockX, prevGripY: g.prevGripSockY,
        prevTipX: g.prevSockA_X, prevTipY: g.prevSockA_Y,
        active: fi >= 7 && fi <= 12,
        halfW: spec.halfW * s,
        fallbackLen: spec.rangePx * s * 0.88,
        trailColor: '#f97316',
        famKey: 'A03_BOULDER_FIST',
        cw: 2.4 * s, ch: 3.65 * s, anchorXFrac: 0.14,
        fallbackGlyph: '>>>@', tag: 'A03'
      });
    } else if (atkId === 'A04') {
      drawStage2LiveWeaponHitbox(ctx, g, {
        aim, ox, oy, s, glowOn,
        gripX: g.bodyCenterX ?? ox, gripY: (g.bodyCoreY ?? oy) + 10 * s,
        tipX: g.footRX, tipY: g.footRY,
        prevTipX: g.prevFootRX, prevTipY: g.prevFootRY,
        active: fi >= 7 && fi <= 12,
        halfW: spec.halfW * s,
        fallbackLen: spec.rangePx * s * 0.90,
        trailColor: '#f97316',
        famKey: 'A04_FALCON_KICK',
        cw: 2.35 * s, ch: 3.55 * s, anchorXFrac: 0.18,
        fallbackGlyph: '>>>/', tag: 'A04'
      });
    } else if (atkId === 'A05') {
      const gx = ox + aim.ux * 95 * s * t;
      const gy = oy + aim.uy * 95 * s * t;
      drawSpriteOrAscii(ctx, g, 'A05_GRAB_CLAW', gx, gy - 20 * s, aim.ang, 2.35 * s, 3.55 * s, '((@))', '#f97316', '#ffffff', 22 * s, glowOn);
      drawStage2GroundRingWithTether(ctx, g, gx, gy - 20 * s, ox, oy, spec.aoeR * s, spec.aoeR * FLOOR_SQUASH * s, '#f97316', 'A05');
    } else if (atkId === 'A06') {
      const R = spec.aoeR * s;
      drawFloorRing(ctx, ox, oy, R, '#f97316', 0.22, 1);
      for (let i = 0; i < 4; i++) {
        const a = fi * 0.45 + (i * Math.PI) / 2;
        drawSpriteOrAscii(ctx, g, 'A06_TITAN_AURA', ox + Math.cos(a) * R * 0.58, oy + Math.sin(a) * R * 0.34 - 28 * s, a, 1.85 * s, 2.85 * s, '<#>', '#fde047', '#ffffff', 16 * s, glowOn);
      }
      reg(g, { type: 'ellipse', x: ox, y: oy, rx: R, ry: R * FLOOR_SQUASH, active: true, tag: 'A06' });
    } else if (atkId === 'A07' && fi >= 10) {
      fireLinear('A07_SKIP_SLAB', '(o)', '#fde047', spec.rangePx, 20, 10, 0, sx, sy, spec.halfW, true);
    }
    return;
  }

  /* ---- DREADNOT (ANCIENT GILDED RELIC + CORRUPTED CRIMSON-VIOLET BEAM) ---- */
  if (bossId === 'dreadnot') {
    if (atkId === 'A01') {
      fireLinear('A01_PLASMA', '((O))', '#38bdf8', spec.rangePx, 20, 0, 0, sx, sy, spec.halfW);
      drawSpriteOrAscii(ctx, g, 'A01_MUZZLE_FLARE', sx, sy, aim.ang, 2.0 * s, 3.0 * s, '*', '#d4af37', '#e0f2fe', 16 * s, glowOn, 1.0, 1.0, 0.22, true);
    } else if (atkId === 'A02') {
      const pt = fireLinear('A02_GIANT', '(((O)))', '#f43f5e', spec.rangePx, 30, 3, 0, sx, sy, spec.halfW);
      drawFloorRing(ctx, pt.gx, pt.gy, 26 * s, '#d4af37', 0.22, 1);
    } else if (atkId === 'A03' || atkId === 'A04') {
      // Multi-sheath ancient relic beam: corrupted crimson-violet core + cyan arcane conduit + gilded focusing rings along the exact locked lane!
      drawCrispMultiSheathBeam(
        ctx, sx, sy, ox, oy, aim.ang, spec.rangePx * s, spec.halfW * s,
        atkId === 'A04' ? '#a855f7' : '#f43f5e',
        atkId === 'A04' ? '#38bdf8' : '#d4af37',
        '#fff1f2',
        s, g, 'A01_MUZZLE_FLARE', atkId, glowOn
      );
      // Astrolabe gold focusing rings aligned concentrically along the ACTUAL beam vector
      const bLen = spec.rangePx * s;
      const bHw = spec.halfW * s;
      const beamEx = ox + Math.cos(aim.ang) * bLen;
      const beamEy = oy + Math.sin(aim.ang) * bLen - 18 * s;
      const beamDx = beamEx - sx;
      const beamDy = beamEy - sy;
      const beamAng = Math.atan2(beamDy, beamDx);
      const beamDist = Math.hypot(beamDx, beamDy);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(beamAng);
      const ringCount = atkId === 'A04' ? 4 : 3;
      for (let i = 0; i < ringCount; i++) {
        const rx = ((i + 0.25 + ((fi % 3) * 0.1)) / ringCount) * beamDist * 0.88;
        ctx.strokeStyle = i % 2 === 0 ? '#d4af37' : '#2dd4bf';
        ctx.lineWidth = 1.9 * s;
        ctx.globalAlpha = 0.88;
        ctx.beginPath();
        ctx.ellipse(rx, 0, 5.2 * s, Math.max(8 * s, bHw * 0.88), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    } else if (atkId === 'A05') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      [-1, 0, 1].forEach((k) => {
        const tx = tPos.x + k * 84 * s;
        const ty = tPos.y + (k === 0 ? -18 : 22) * s;
        const yAir = ty - (1 - t) * 145 * s;
        drawGroundShadow(ctx, tx, ty, 16 * s, 8 * s, '#d4af37');
        drawSpriteOrAscii(ctx, g, 'A05_ROCKET', tx, yAir, 0, 2.0 * s, 3.1 * s, 'v#v', '#d4af37', '#f43f5e', 20 * s, glowOn);
        if (fi >= 9) reg(g, { type: 'ellipse', x: tx, y: ty, rx: spec.aoeR * s, ry: spec.aoeR * FLOOR_SQUASH * s, active: true, tag: 'A05' });
      });
    } else if (atkId === 'A06') {
      [-0.36, -0.12, 0.12, 0.36].forEach((da) => fireLinear('A05_ROCKET', '=>*', '#f43f5e', spec.rangePx, 17, 0, da, sx, sy, spec.halfW * 0.6));
    } else if (atkId === 'A07' && fi >= 9) {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const R = spec.aoeR * s;
      drawFloorRing(ctx, tPos.x, tPos.y, R, '#f43f5e', 0.25, 1, true);
      drawSpriteOrAscii(ctx, g, 'A07_LANDMINE', tPos.x, tPos.y - 8 * s, 0, 2.3 * s, 3.5 * s, '[X]', '#d4af37', '#f43f5e', 20 * s, glowOn);
      reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: R, ry: R * FLOOR_SQUASH, active: true, isOhk: true, tag: 'A07' });
    }
    return;
  }

  /* ---- STARWEAVER ---- */
  if (bossId === 'starweaver') {
    if (atkId === 'A01') {
      fireLinear('A01_STAR', '*===', '#fde047', spec.rangePx, 20, 0, 0, sx, sy, spec.halfW);
    } else if (atkId === 'A02') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      for (let i = 0; i < 5; i++) {
        const pt = fireLinear('A02_FIREWORK', '*', '#fde047', tPos.dist / s, 17, 4, (i - 2) * 0.24, sx, sy, 22);
        if (fi >= 10) {
          for (let j = 0; j < 4; j++) {
            const sa = (j / 4) * Math.PI * 2;
            drawSpriteOrAscii(ctx, g, 'A00_ORB_STAR', pt.px + Math.cos(sa) * 34 * s, pt.py + Math.sin(sa) * 20 * s, sa, 1.45 * s, 2.2 * s, '+', '#f5d0fe', '#ffffff', 13 * s, glowOn);
          }
        }
      }
      if (fi >= 10) reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: spec.aoeR * s, ry: spec.aoeR * FLOOR_SQUASH * s, active: true, tag: 'A02' });
    } else if (atkId === 'A03') {
      drawCrispMultiSheathBeam(ctx, sx, sy, ox, oy, aim.ang, spec.rangePx * s, spec.halfW * s, '#a855f7', '#fde047', '#ffffff', s, g, 'A01_STAR', 'A03', glowOn);
    } else if (atkId === 'A04') {
      const pts = [
        [ox + aim.ux * 95 * s - aim.nx * 70 * s, oy + aim.uy * 95 * s - aim.ny * 70 * s],
        [ox + aim.ux * 190 * s + aim.nx * 65 * s, oy + aim.uy * 190 * s + aim.ny * 65 * s],
        [ox + aim.ux * 265 * s - aim.nx * 55 * s, oy + aim.uy * 265 * s - aim.ny * 55 * s],
        [ox + aim.ux * 145 * s + aim.nx * 95 * s, oy + aim.uy * 145 * s + aim.ny * 95 * s]
      ];
      pts.forEach(([px, py]) => {
        drawSpriteOrAscii(ctx, g, 'A01_STAR', px, py - 12 * s, fi * 0.4, 1.8 * s, 2.8 * s, '*', '#fde047', '#ffffff', 18 * s, glowOn);
      });
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        reg(g, { type: 'capsule', x0: a[0], y0: a[1], x1: b[0], y1: b[1], r: spec.halfW * s * 0.72, active: fi >= 7, tag: 'A04' });
      }
    } else if (atkId === 'A05') {
      const rotBase = (fi / 16) * Math.PI * 2;
      const len = spec.rangePx * s;
      for (let i = 0; i < 3; i++) {
        const a = rotBase + (i * Math.PI * 2) / 3;
        drawCrispMultiSheathBeam(
          ctx, ox + Math.cos(a) * 30 * s, oy + Math.sin(a) * 18 * s - 22 * s,
          ox, oy, a, len, spec.halfW * s, '#a855f7', '#fde047', '#ffffff', s, g, null, 'A05', glowOn
        );
      }
    } else if (atkId === 'A06') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      drawSpriteOrAscii(ctx, g, 'A06_GRAVITY_VORTEX', tPos.x, tPos.y - 14 * s, -fi * 0.45, 2.4 * s, 3.6 * s, '((*))', '#a855f7', '#ffffff', 24 * s, glowOn);
      drawStage2GroundRingWithTether(ctx, g, tPos.x, tPos.y - 14 * s, tPos.x, tPos.y, spec.aoeR * s, spec.aoeR * FLOOR_SQUASH * s, '#a855f7', 'A06', 'PULL');
    } else if (atkId === 'A07' && fi >= 10) {
      const R = spec.aoeR * s * Math.min(1, 0.35 + ohkT * 0.68);
      drawFloorRing(ctx, ox, oy, R, '#fde047', 0.32, 1);
      drawSpriteOrAscii(ctx, g, 'A07_SUPERNOVA', ox, oy - 34 * s, ohkT * 2, 2.5 * s, 3.8 * s, '*SUPERNOVA*', '#fef08a', '#ffffff', 16 * s, glowOn);
      reg(g, { type: 'ellipse', x: ox, y: oy, rx: R, ry: R * FLOOR_SQUASH, active: true, isOhk: true, tag: 'A07' });
    }
    return;
  }

  /* ---- BANANQUEEN ---- */
  if (bossId === 'bananqueen') {
    if (atkId === 'A01') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      fireLinear('A01_PEEL', ')', '#facc15', tPos.dist / s, 18, 8, 0, sx, sy, 24);
      if (fi >= 9) reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: spec.aoeR * s, ry: spec.aoeR * FLOOR_SQUASH * s, active: true, tag: 'A01', statusFx: 'SLOW' });
    } else if (atkId === 'A02') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      fireLinear('A02_BUNCH', ')))', '#facc15', tPos.dist / s, 20, 6, 0, sx, sy, 26);
      if (fi >= 10) {
        reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: spec.aoeR * s, ry: spec.aoeR * FLOOR_SQUASH * s, active: true, tag: 'A02' });
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          drawSpriteOrAscii(ctx, g, 'A01_PEEL', tPos.x + Math.cos(a) * 58 * s, tPos.y + Math.sin(a) * 36 * s - 12 * s, a, 1.7 * s, 2.6 * s, ')', '#fef08a', '#ffffff', 18 * s, glowOn);
        }
      }
    } else if (atkId === 'A03') {
      drawStage2LiveWeaponHitbox(ctx, g, {
        aim, ox, oy, s, glowOn,
        gripX: g.gripSockX, gripY: g.gripSockY,
        tipX: g.sockA_X, tipY: g.sockA_Y,
        prevGripX: g.prevGripSockX, prevGripY: g.prevGripSockY,
        prevTipX: g.prevSockA_X, prevTipY: g.prevSockA_Y,
        active: fi >= 7 && fi <= 12,
        halfW: spec.halfW * s,
        fallbackLen: spec.rangePx * s * 0.88,
        trailColor: '#facc15',
        famKey: 'A03_BANANA_SCEPTRE',
        cw: 2.35 * s, ch: 3.55 * s, anchorXFrac: 0.16,
        fallbackGlyph: ')))>', tag: 'A03'
      });
    } else if (atkId === 'A04') {
      drawFloorLane(ctx, ox, oy, aim.ang, spec.rangePx * s, spec.halfW * s, '#4ade80', 0.65, false);
      for (let k = 1; k <= 4; k++) {
        const px = ox - aim.ux * k * 28 * s + aim.nx * ((k % 2 ? 1 : -1) * 14 * s);
        const py = oy - aim.uy * k * 18 * s + aim.ny * ((k % 2 ? 1 : -1) * 10 * s);
        drawSpriteOrAscii(ctx, g, 'A01_PEEL', px, py - 6 * s, k * 0.9, 1.65 * s, 2.5 * s, ')', '#facc15', '#4ade80', 18 * s, glowOn);
      }
      reg(g, { type: 'obb', x0: ox, y0: oy, ang: aim.ang, len: spec.rangePx * s, halfW: spec.halfW * s, active: true, tag: 'A04', statusFx: 'SLOW' });
    } else if (atkId === 'A05' || atkId === 'A06') {
      const base = atkId === 'A05' ? { x: ox, y: oy } : getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const R = spec.aoeR * s;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.5;
        const tx = base.x + Math.cos(a) * 82 * s;
        const ty = base.y + Math.sin(a) * 48 * s;
        drawSpriteOrAscii(ctx, g, 'A02_BUNCH', tx, ty - (1 - t) * 110 * s, fi, 1.8 * s, 2.8 * s, ')', '#facc15', '#ffffff', 18 * s, glowOn);
        if (fi >= 9) reg(g, { type: 'ellipse', x: tx, y: ty, rx: R, ry: R * FLOOR_SQUASH, active: true, tag: atkId });
      }
    } else if (atkId === 'A07' && fi >= 10) {
      fireLinear(`A07_CROWN_${fi % 2}`, '{W}', '#fde047', spec.rangePx, 26, 10, 0, sx, sy, spec.halfW, true);
    }
    return;
  }

  /* ---- TIME ORACLE ---- */
  if (bossId === 'timeoracle') {
    if (atkId === 'A01' || atkId === 'A02') {
      fireLinear('A01_GEAR', atkId === 'A02' ? '([O])' : '=[O]=', '#f59e0b', spec.rangePx, atkId === 'A02' ? 24 : 20, 6, 0, sx, sy, spec.halfW);
    } else if (atkId === 'A03') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      drawSpriteOrAscii(ctx, g, 'A03_CHRONO_SUNDIAL', tPos.x, tPos.y - 14 * s, 0, 2.25 * s, 3.45 * s, '[T]', '#38bdf8', '#ffffff', 16 * s, glowOn);
      drawStage2GroundRingWithTether(ctx, g, tPos.x, tPos.y - 14 * s, tPos.x, tPos.y, spec.aoeR * s, spec.aoeR * FLOOR_SQUASH * s, '#38bdf8', 'A03', 'SLOW');
    } else if (atkId === 'A04') {
      const R = spec.aoeR * s;
      for (let i = 0; i < 6; i++) {
        const a = fi * 0.5 + (i / 6) * Math.PI * 2;
        drawSpriteOrAscii(ctx, g, 'A04_SHIELD_GEAR', ox + Math.cos(a) * R * 0.85, oy + Math.sin(a) * R * 0.48 - 20 * s, a, 1.8 * s, 2.8 * s, '[O]', '#fbbf24', '#ffffff', 18 * s, glowOn);
      }
      reg(g, { type: 'ellipse', x: ox, y: oy, rx: R, ry: R * FLOOR_SQUASH, active: true, tag: 'A04' });
    } else if (atkId === 'A05') {
      drawStage2LiveWeaponHitbox(ctx, g, {
        aim, ox, oy, s, glowOn,
        gripX: g.gripSockX, gripY: g.gripSockY,
        tipX: g.sockA_X, tipY: g.sockA_Y,
        prevGripX: g.prevGripSockX, prevGripY: g.prevGripSockY,
        prevTipX: g.prevSockA_X, prevTipY: g.prevSockA_Y,
        active: fi >= 7 && fi <= 12,
        halfW: spec.halfW * s,
        fallbackLen: spec.rangePx * s * 0.88,
        trailColor: '#f59e0b',
        famKey: 'A05_GEAR_SMASH',
        cw: 2.35 * s, ch: 3.55 * s, anchorXFrac: 0.16,
        fallbackGlyph: '[O]>>', tag: 'A05'
      });
    } else if (atkId === 'A06') {
      const dxPos = ox + aim.nx * 88 * s;
      const dyPos = oy + aim.ny * 54 * s;
      const dAng = Math.atan2(g.playerY - dyPos, g.playerX - dxPos);
      drawSpriteOrAscii(ctx, g, 'A06_MINI_DRAGON', dxPos, dyPos - 24 * s, 0, 2.1 * s, 3.2 * s, '<^M^>', '#fb923c', '#fef08a', 20 * s, glowOn);
      for (let k = 1; k <= 4; k++) {
        const fx = dxPos + Math.cos(dAng) * k * 66 * s;
        const fy = dyPos + Math.sin(dAng) * k * 66 * s - 16 * s;
        drawSpriteOrAscii(ctx, g, 'A06_DRAGON_FLAME', fx, fy, dAng, (1.8 + k * 0.22) * s, (2.7 + k * 0.32) * s, '~^*', '#ff7620', '#fffcd0', 18 * s, glowOn, 1.1, 0.9 + k * 0.12, 0.5, true);
      }
      reg(g, { type: 'obb', x0: dxPos, y0: dyPos, ang: dAng, len: spec.rangePx * s, halfW: spec.halfW * s, active: true, tag: 'A06', statusFx: 'BURN' });
    } else if (atkId === 'A07' && fi >= 6) {
      const sweep = ((fi - 6) / 10) * Math.PI * 2;
      const R = spec.aoeR * s;
      const hx1 = ox + Math.cos(sweep) * R;
      const hy1 = oy + Math.sin(sweep) * R * FLOOR_SQUASH;
      const hx2 = ox + Math.cos(sweep * 0.5 + 1.2) * R * 0.65;
      const hy2 = oy + Math.sin(sweep * 0.5 + 1.2) * R * FLOOR_SQUASH * 0.65;
      const a1 = Math.atan2(hy1 - oy, hx1 - ox);
      const a2 = Math.atan2(hy2 - oy, hx2 - ox);
      const d1 = Math.hypot(hx1 - ox, hy1 - oy);
      const d2 = Math.hypot(hx2 - ox, hy2 - oy);
      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3.2 * s;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(hx1, hy1);
      ctx.moveTo(ox, oy);
      ctx.lineTo(hx2, hy2);
      ctx.stroke();
      ctx.restore();
      drawSpriteOrAscii(ctx, g, 'A07_CLOCK_HAND', ox, oy - 10 * s, a1, 2.2 * s, 3.3 * s, '==>', '#ef4444', '#fef08a', 18 * s, glowOn, Math.max(1.2, d1 / (68 * s)), 1.0, 0.08, true);
      drawSpriteOrAscii(ctx, g, 'A07_CLOCK_HAND', ox, oy - 10 * s, a2, 1.9 * s, 2.9 * s, '==>', '#f59e0b', '#fef08a', 16 * s, glowOn, Math.max(1.0, d2 / (68 * s)), 0.9, 0.08, true);
      reg(g, { type: 'capsule', x0: ox, y0: oy, x1: hx1, y1: hy1, r: 24 * s, active: true, isOhk: true, tag: 'A07' });
      reg(g, { type: 'capsule', x0: ox, y0: oy, x1: hx2, y1: hy2, r: 22 * s, active: true, isOhk: true, tag: 'A07' });
    }
    return;
  }

  /* ---- SUGAR PLUM ---- */
  if (bossId === 'sugarplum') {
    if (atkId === 'A01') {
      fireLinear('A01_NUT', '(o)', '#d97706', spec.rangePx, 18, 6, 0, sx, sy, spec.halfW);
    } else if (atkId === 'A02') {
      const R = (28 + t * (spec.aoeR - 28)) * s;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + t * 2.5;
        const px = ox + Math.cos(a) * R;
        const py = oy + Math.sin(a) * R * FLOOR_SQUASH;
        drawSpriteOrAscii(ctx, g, 'A02_CANDY', px, py - 12 * s, a, 1.8 * s, 2.8 * s, '<>', i % 2 ? '#e879f9' : '#f43f5e', '#ffffff', 16 * s, glowOn);
        reg(g, { type: 'circle', x: px, y: py, r: 22 * s, active: true, tag: 'A02' });
      }
    } else if (atkId === 'A03') {
      const d = spec.rangePx * s * t;
      const gx = ox + aim.ux * d;
      const gy = oy + aim.uy * d;
      const px = sx + (gx - sx) * t;
      const py = sy + (gy - sy) * t - 12 * s;
      drawGroundShadow(ctx, gx, gy, (16 + t * 12) * s, (7 + t * 5) * s);
      drawSpriteOrAscii(ctx, g, 'A03_GIANT_CANDY_CANE', px, py, aim.ang, 2.2 * s, 3.4 * s, '==J>', '#f43f5e', '#ffffff', 22 * s, glowOn, 1.0 + t * 0.85, 1.0 + t * 0.55, 0.5, true);
      reg(g, { type: 'circle', x: gx, y: gy, r: spec.halfW * s * (0.85 + t * 0.35), active: true, tag: 'A03' });
    } else if (atkId === 'A04') {
      drawStage2LiveWeaponHitbox(ctx, g, {
        aim, ox, oy, s, glowOn,
        gripX: g.gripSockLX ?? g.gripSockX, gripY: g.gripSockLY ?? g.gripSockY,
        tipX: g.sockB_X ?? g.sockA_X, tipY: g.sockB_Y ?? g.sockA_Y,
        prevGripX: g.prevGripSockLX ?? g.prevGripSockX, prevGripY: g.prevGripSockLY ?? g.prevGripSockY,
        prevTipX: g.prevSockB_X ?? g.prevSockA_X, prevTipY: g.prevSockB_Y ?? g.prevSockA_Y,
        active: fi >= 7 && fi <= 12,
        halfW: spec.halfW * s,
        fallbackLen: spec.rangePx * s * 0.88,
        trailColor: '#e879f9',
        famKey: 'A04_STAR_WAND',
        cw: 2.35 * s, ch: 3.55 * s, anchorXFrac: 0.16,
        fallbackGlyph: '*>>', tag: 'A04'
      });
    } else if (atkId === 'A05') {
      const positions = [-1, 0, 1].map((k) => ({ x: ox + aim.nx * k * 68 * s, y: oy + aim.ny * k * 46 * s }));
      syncTransientMinions(sbState, bossId, atkId, positions, 'NUTCRACKER');
      positions.forEach((pos, idx) => {
        if (!isMinionAlive(sbState, bossId, atkId, idx)) return;
        drawSpriteOrAscii(ctx, g, 'A05_NUTCRACKER', pos.x, pos.y - 20 * s, 0, 2.0 * s, 3.0 * s, '[N]', '#dc2626', '#fde047', 18 * s, glowOn);
        drawAsciiToken(ctx, pos.x, pos.y - 34 * s, '1HP', '#fef08a', '#ffffff', 9 * s, 0, false);
        fireLinear('A01_NUT', '(o)', '#facc15', spec.rangePx, 15, 4, 0, pos.x, pos.y - 16 * s, 18);
      });
    } else if (atkId === 'A06') {
      const R = spec.aoeR * s;
      drawFloorRing(ctx, ox, oy, R, '#fbcfe8', 0.24, 1);
      for (let i = 0; i < 8; i++) {
        const a = fi * 0.45 + (i / 8) * Math.PI * 2;
        drawSpriteOrAscii(ctx, g, 'A06_SUGAR_DUST', ox + Math.cos(a) * R * 0.68, oy + Math.sin(a) * R * 0.38 - 14 * s, a, 1.75 * s, 2.65 * s, '*', '#fbcfe8', '#ffffff', 16 * s, glowOn);
      }
      reg(g, { type: 'ellipse', x: ox, y: oy, rx: R, ry: R * FLOOR_SQUASH, active: true, tag: 'A06', statusFx: 'SLOW' });
    } else if (atkId === 'A07' && fi >= 10) {
      fireLinear('A07_GOBSTOPPER', '(@)', '#e879f9', spec.rangePx, 20 + ohkT * 20, 9, 0, sx, sy, spec.halfW, true);
    }
    return;
  }

  /* ---- THORN DJINN (A01-A02 EXTENDING 3D LIMB PUNCH & VINE GRAPPLE, A04 BRAMBLE HEDGES, A05 WHIP) ---- */
  if (bossId === 'thorndjinn') {
    if (atkId === 'A01' || atkId === 'A02') {
      const rootX = g.gripSockX ?? g.bodyCenterX ?? sx;
      const rootY = g.gripSockY ?? (sy - 14 * s);
      const reach = Math.max(58 * s, spec.rangePx * s * Math.sin(Math.min(0.95, Math.max(0.18, t)) * Math.PI));
      const ex = ox + aim.ux * reach;
      const ey = oy + aim.uy * reach;
      const tipAirX = ex;
      const tipAirY = ey - 16 * s;
      const armLen = Math.max(36 * s, Math.hypot(tipAirX - rootX, tipAirY - rootY));
      const armAng = Math.atan2(tipAirY - rootY, tipAirX - rootX);
      const activeWindow = fi >= 7 && fi <= 12;

      if (atkId === 'A01') {
        // Anchored stretching oaken claw arm extending directly out of Thorn Djinn's hand!
        const armStretch = Math.max(0.95, armLen / (76 * s));
        drawSpriteOrAscii(
          ctx, g, 'A01_BRIAR_ARM', rootX, rootY, armAng,
          2.4 * s, 3.6 * s, '>>>#', '#7a9470', '#fef08a',
          22 * s, glowOn, armStretch, 1.05, 0.08, true
        );
      } else {
        // Braided barbed vine cord + grapple claw head at tip
        ctx.save();
        ctx.strokeStyle = '#4b5944';
        ctx.lineWidth = 6.5 * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(rootX, rootY);
        ctx.lineTo(tipAirX, tipAirY);
        ctx.stroke();
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 2.6 * s;
        ctx.setLineDash([7 * s, 5 * s]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        drawSpriteOrAscii(
          ctx, g, 'A02_VINE_GRAPPLE', rootX, rootY, armAng,
          2.3 * s, 3.5 * s, '<<<*', '#22c55e', '#fef08a',
          22 * s, glowOn, Math.max(0.95, armLen / (74 * s)), 1.0, 0.08, true
        );
      }

      if (activeWindow) {
        const hw = spec.halfW * s;
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(aim.ang);
        ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
        ctx.fillRect(0, -hw, reach, hw * 2);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2.0 * s;
        ctx.strokeRect(0, -hw, reach, hw * 2);
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.82)';
        ctx.lineWidth = 1.1 * s;
        ctx.strokeRect(1.5 * s, -(hw - 2 * s), Math.max(4, reach - 3 * s), Math.max(4, (hw - 2 * s) * 2));
        ctx.restore();
        drawStage2GroundRingWithTether(ctx, g, tipAirX, tipAirY, ex, ey, hw * 1.15, hw * 0.65, atkId === 'A02' ? '#22c55e' : '#f59e0b', atkId, atkId === 'A02' ? 'PULL' : '');
        reg(g, { type: 'capsule', x0: ox, y0: oy, x1: ex, y1: ey, r: hw, active: true, tag: atkId, statusFx: atkId === 'A02' ? 'PULL' : '' });
      }
    } else if (atkId === 'A03') {
      const R = spec.aoeR * s;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.25;
        const cx = ox + Math.cos(a) * 140 * s;
        const cy = oy + Math.sin(a) * 84 * s;
        drawSpriteOrAscii(ctx, g, 'A03_THORN', cx, cy - 14 * s, 0, 1.9 * s, 2.9 * s, '/|\\', '#22c55e', '#fb7185', 20 * s, glowOn);
        reg(g, { type: 'ellipse', x: cx, y: cy, rx: R, ry: R * FLOOR_SQUASH, active: true, tag: 'A03' });
      }
    } else if (atkId === 'A04') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const rx = spec.aoeR * s;
      const ry = rx * FLOOR_SQUASH;
      const arcsDeg = [[18, 102], [138, 222], [258, 342]];
      arcsDeg.forEach(([d0, d1]) => {
        for (let step = 0; step < 4; step++) {
          const deg = d0 + ((d1 - d0) * (step + 0.5)) / 4;
          const rad = (deg * Math.PI) / 180;
          const hx = tPos.x + Math.cos(rad) * rx;
          const hy = tPos.y + Math.sin(rad) * ry;
          drawSpriteOrAscii(ctx, g, 'A04_BRAMBLE_WALL', hx, hy - 12 * s, rad + Math.PI * 0.5, 2.0 * s, 3.1 * s, '#@#', '#22c55e', '#fef08a', 16 * s, glowOn);
        }
      });
      reg(g, { type: 'ring_arc', x: tPos.x, y: tPos.y, rx, ry, thickness: 22 * s, arcsDeg, active: true, tag: 'A04', statusFx: 'ROOT' });
    } else if (atkId === 'A05') {
      const a = fi * 1.1;
      const R = spec.aoeR * s;
      const whipStretch = Math.max(1.0, (R * 0.85) / (68 * s));
      drawSpriteOrAscii(ctx, g, 'A05_VINE_WHIP', ox, oy - 20 * s, a, 2.3 * s, 3.5 * s, '~~~*', '#22c55e', '#fef08a', 20 * s, glowOn, whipStretch, 1.0, 0.08, true);
      drawSpriteOrAscii(ctx, g, 'A05_VINE_WHIP', ox, oy - 20 * s, a + Math.PI, 2.3 * s, 3.5 * s, '~~~*', '#22c55e', '#fef08a', 20 * s, glowOn, whipStretch, 1.0, 0.08, true);
      if (fi >= 7 && fi <= 12) {
        drawStage2GroundRingWithTether(ctx, g, ox + Math.cos(a) * R * 0.8, oy + Math.sin(a) * R * 0.44 - 16 * s, ox, oy, R, R * FLOOR_SQUASH, '#22c55e', 'A05');
      }
    } else if (atkId === 'A06') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      drawSpriteOrAscii(ctx, g, 'A06_SEED', tPos.x, tPos.y - 14 * s, 0, 2.1 * s, 3.2 * s, '~~~ROOTS~~~', '#84cc16', '#ffffff', 16 * s, glowOn);
      reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: spec.aoeR * s, ry: spec.aoeR * FLOOR_SQUASH * s, active: true, tag: 'A06', statusFx: 'SLOW' });
    } else if (atkId === 'A07' && fi >= 10) {
      fireLinear('A07_LANCE', '===>>>', '#fb7185', spec.rangePx, 24, 0, 0, sx, sy, spec.halfW, true);
    }
    return;
  }

  /* ---- LEVIATHAN ---- */
  if (bossId === 'leviathan') {
    if (atkId === 'A01') {
      fireLinear('A01_HYDRO', '~~~O', '#22d3ee', spec.rangePx, 22, 0, 0, sx, sy, spec.halfW);
    } else if (atkId === 'A02') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      [-1, 0, 1].forEach((k) => {
        const cx = tPos.x + k * 78 * s;
        const cy = tPos.y + (k === 0 ? -24 : 24) * s;
        drawSpriteOrAscii(ctx, g, 'A02_TENTACLE_WHIP', cx, cy - 18 * s, fi * 0.35 - Math.PI * 0.4, 2.2 * s, 3.4 * s, '~S~', '#06b6d4', '#ecfeff', 20 * s, glowOn, 1.0, 1.0, 0.25, true);
        drawStage2GroundRingWithTether(ctx, g, cx, cy - 18 * s, cx, cy, spec.aoeR * s, spec.aoeR * FLOOR_SQUASH * s, '#06b6d4', 'A02');
      });
    } else if (atkId === 'A03') {
      const R = spec.aoeR * s * Math.min(1, 0.35 + t * 0.70);
      drawFloorRing(ctx, ox, oy, R, '#22d3ee', 0.28, 1);
      drawSpriteOrAscii(ctx, g, 'A03_ANCHOR', ox + Math.cos(fi) * R * 0.7, oy + Math.sin(fi) * R * 0.4 - 16 * s, fi * 0.5, 2.0 * s, 3.1 * s, '[+]', '#22d3ee', '#ffffff', 20 * s, glowOn);
      reg(g, { type: 'ellipse', x: ox, y: oy, rx: R, ry: R * FLOOR_SQUASH, active: true, tag: 'A03' });
    } else if (atkId === 'A04') {
      const R = spec.aoeR * s;
      drawFloorRing(ctx, ox, oy, R, '#22d3ee', 0.22, 1);
      for (let i = 0; i < 4; i++) {
        const a = fi * 0.45 + (i * Math.PI) / 2;
        drawSpriteOrAscii(ctx, g, 'A04_ABYSS_CREST', ox + Math.cos(a) * R * 0.55, oy + Math.sin(a) * R * 0.32 - 32 * s, a, 1.9 * s, 2.9 * s, '<#>', '#67e8f9', '#ffffff', 16 * s, glowOn);
      }
      reg(g, { type: 'ellipse', x: ox, y: oy, rx: R, ry: R * FLOOR_SQUASH, active: true, tag: 'A04' });
    } else if (atkId === 'A05') {
      fireLinear('A05_SHARK_FIN', '/^\\', '#38bdf8', spec.rangePx, 24, 0, 0, sx, sy, spec.halfW);
    } else if (atkId === 'A06') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      drawSpriteOrAscii(ctx, g, 'A06_SHARK_JAWS', tPos.x, tPos.y - 20 * s, 0, 2.4 * s, 3.6 * s, '<JAWS>', '#67e8f9', '#ffffff', 22 * s, glowOn, 1.0, 0.9 + Math.abs(Math.sin(fi)) * 0.3, 0.5, false);
      drawStage2GroundRingWithTether(ctx, g, tPos.x, tPos.y - 20 * s, tPos.x, tPos.y, spec.aoeR * s, spec.aoeR * FLOOR_SQUASH * s, '#06b6d4', 'A06');
    } else if (atkId === 'A07' && fi >= 10) {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      drawSpriteOrAscii(ctx, g, 'A07_BREACH_JAWS_OHK', tPos.x, tPos.y - 28 * s, 0, 2.8 * s, 4.2 * s, '/^JAWS^\\', '#ef4444', '#ecfeff', 24 * s, glowOn, 1.05, 0.95 + ohkT * 0.3, 0.5, false);
      drawStage2GroundRingWithTether(ctx, g, tPos.x, tPos.y - 28 * s, tPos.x, tPos.y, spec.aoeR * s, spec.aoeR * FLOOR_SQUASH * s, '#ef4444', 'A07', '', true);
    }
    return;
  }

  /* ---- INDIE JONES (ALL 7 ATTACKS INCLUDING WHIP LASH, VIPERS, PITFALL & TEMPLE BOULDER) ---- */
  if (bossId === 'indie') {
    if (atkId === 'A01') {
      const outerR = spec.aoeR * s;
      const innerR = outerR * 0.72;
      const midR = (outerR + innerR) * 0.5;
      const a = aim.ang + (t - 0.5) * 2.1;
      const tipX = ox + Math.cos(a) * midR;
      const tipY = oy + Math.sin(a) * midR * FLOOR_SQUASH - 14 * s;
      const rootX = g.gripSockX ?? sx;
      const rootY = g.gripSockY ?? sy;
      ctx.save();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 3.2 * s;
      ctx.beginPath();
      ctx.moveTo(rootX, rootY);
      ctx.quadraticCurveTo(ox + Math.cos(a - 0.5) * midR * 0.5, oy + Math.sin(a - 0.5) * midR * 0.28 - 22 * s, tipX, tipY);
      ctx.stroke();
      ctx.restore();
      drawSpriteOrAscii(ctx, g, 'A01_BULLWHIP_LASH', tipX, tipY, a + Math.PI * 0.5, 2.4 * s, 3.6 * s, '~~~*', '#facc15', '#ffffff', 22 * s, glowOn);
      reg(g, { type: 'ring_arc', x: ox, y: oy, rx: midR, ry: midR * FLOOR_SQUASH, thickness: (outerR - innerR), active: fi >= 7 && fi <= 12, tag: 'A01' });
    } else if (atkId === 'A02') {
      const rootX = g.gripSockX ?? sx;
      const rootY = g.gripSockY ?? sy;
      const reach = Math.max(58 * s, spec.rangePx * s * Math.min(1, t * 1.15));
      const ex = ox + aim.ux * reach;
      const ey = oy + aim.uy * reach;
      const tipAirX = ex;
      const tipAirY = ey - 14 * s;
      const whipLen = Math.max(36 * s, Math.hypot(tipAirX - rootX, tipAirY - rootY));
      const whipAng = Math.atan2(tipAirY - rootY, tipAirX - rootX);
      ctx.save();
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 3.8 * s;
      ctx.beginPath();
      ctx.moveTo(rootX, rootY);
      ctx.lineTo(tipAirX, tipAirY);
      ctx.stroke();
      ctx.restore();
      drawSpriteOrAscii(ctx, g, 'A02_GRAPPLE_WHIP', rootX, rootY, whipAng, 2.3 * s, 3.5 * s, '--->J', '#ef4444', '#fef08a', 20 * s, glowOn, Math.max(0.95, whipLen / (72 * s)), 1.0, 0.10, true);
      if (fi >= 7 && fi <= 12) {
        drawStage2GroundRingWithTether(ctx, g, tipAirX, tipAirY, ex, ey, spec.halfW * 1.1 * s, spec.halfW * 0.62 * s, '#ef4444', 'A02', 'PULL');
        reg(g, { type: 'capsule', x0: ox, y0: oy, x1: ex, y1: ey, r: spec.halfW * s, active: true, tag: 'A02', statusFx: 'PULL' });
      }
    } else if (atkId === 'A03') {
      const cx = ox + aim.ux * 135 * s;
      const cy = oy + aim.uy * 135 * s;
      drawSpriteOrAscii(ctx, g, 'A03_PURPLE_WHIP_FLURRY', cx, cy - 16 * s, fi * 0.8, 2.35 * s, 3.55 * s, '~~~*~~~', '#a855f7', '#ffffff', 20 * s, glowOn);
      drawSpriteOrAscii(ctx, g, 'A03_PURPLE_WHIP_FLURRY', cx, cy - 16 * s, -fi * 0.8 + 1.5, 2.15 * s, 3.25 * s, '~~~', '#e879f9', '#ffffff', 16 * s, glowOn);
      drawStage2GroundRingWithTether(ctx, g, cx, cy - 16 * s, cx, cy, spec.aoeR * s, spec.aoeR * FLOOR_SQUASH * s, '#a855f7', 'A03');
    } else if (atkId === 'A04') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      drawSpriteOrAscii(ctx, g, 'A04_PITFALL_TRAP', tPos.x, tPos.y - 4 * s, 0, 2.4 * s, 3.6 * s, '(PIT)', '#d97706', '#fef3c7', 16 * s, glowOn);
      drawStage2GroundRingWithTether(ctx, g, tPos.x, tPos.y - 4 * s, tPos.x, tPos.y, spec.aoeR * s, spec.aoeR * FLOOR_SQUASH * s, '#d97706', 'A04', 'ROOT');
    } else if (atkId === 'A05') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      if (fi < 10) {
        fireLinear('A05_SNAKE_JAR', '[J]', '#22c55e', tPos.dist / s, 20, 6, 0, sx, sy, 26);
      } else {
        const positions = [-1, 0, 1].map((k) => ({ x: tPos.x + k * 34 * s, y: tPos.y + (k === 0 ? -12 : 14) * s }));
        syncTransientMinions(sbState, bossId, atkId, positions, 'SNAKE');
        positions.forEach((pos, idx) => {
          if (!isMinionAlive(sbState, bossId, atkId, idx)) return;
          drawGroundShadow(ctx, pos.x, pos.y + 4 * s, 10 * s, 4 * s);
          drawSpriteOrAscii(ctx, g, 'A05_TEMPLE_VIPER', pos.x, pos.y - 10 * s, aim.ang, 1.9 * s, 2.9 * s, '~S>', '#4ade80', '#ffffff', 16 * s, glowOn);
          drawAsciiToken(ctx, pos.x, pos.y - 24 * s, '1HP', '#fef08a', '#ffffff', 9 * s, 0, false);
          reg(g, { type: 'circle', x: pos.x, y: pos.y, r: 22 * s, active: true, tag: 'A05_1HP' });
        });
      }
    } else if (atkId === 'A06') {
      const rollDist = spec.rangePx * s * t;
      const bx = ox + aim.ux * rollDist;
      const by = oy + aim.uy * rollDist;
      ctx.save();
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.52)';
      ctx.lineWidth = 18 * s;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.restore();
      drawGroundShadow(ctx, bx, by + 6 * s, 28 * s, 12 * s);
      drawSpriteOrAscii(ctx, g, `A06_BOULDER_${fi % 2}`, bx, by - 22 * s, t * 8, 2.7 * s, 4.1 * s, '((@))', '#d97706', '#fef08a', 26 * s, glowOn);
      reg(g, { type: 'circle', x: bx, y: by, r: spec.halfW * s, active: true, tag: 'A06' });
    } else if (atkId === 'A07' && fi >= 10) {
      fireLinear('A07_SLUG', '===o', '#fde047', spec.rangePx, 20, 0, 0, sx, sy, spec.halfW, true);
    }
    return;
  }

  /* ---- SORA ---- */
  if (bossId === 'sora') {
    if (atkId === 'A01' || atkId === 'A04') {
      drawStage2LiveWeaponHitbox(ctx, g, {
        aim, ox, oy, s, glowOn,
        gripX: g.gripSockX, gripY: g.gripSockY,
        tipX: g.sockA_X, tipY: g.sockA_Y,
        prevGripX: g.prevGripSockX, prevGripY: g.prevGripSockY,
        prevTipX: g.prevSockA_X, prevTipY: g.prevSockA_Y,
        active: fi >= 7 && fi <= 12,
        halfW: spec.halfW * s,
        fallbackLen: spec.rangePx * s * 0.88,
        trailColor: atkId === 'A04' ? '#ef4444' : '#3b82f6',
        famKey: 'A01_KEYBLADE_SLASH',
        cw: 2.35 * s, ch: 3.55 * s, anchorXFrac: 0.16,
        fallbackGlyph: atkId === 'A04' ? '///KEY-4///' : '===T>', tag: atkId
      });
    } else if (atkId === 'A02') {
      const boomT = t <= 0.5 ? t * 2 : (1 - t) * 2;
      const gx = ox + aim.ux * spec.rangePx * s * boomT;
      const gy = oy + aim.uy * spec.rangePx * s * boomT;
      drawGroundShadow(ctx, gx, gy, 15 * s, 6.5 * s);
      drawSpriteOrAscii(ctx, g, `A02_KEYBLADE_${fi % 2}`, gx, gy - 20 * s, fi * 1.4, 2.2 * s, 3.4 * s, '==T', '#facc15', '#ffffff', 24 * s, glowOn);
      reg(g, { type: 'circle', x: gx, y: gy, r: spec.halfW * s, active: true, tag: 'A02' });
    } else if (atkId === 'A03') {
      [-0.24, 0, 0.24].forEach((da) => fireLinear('A03_BOLT', '*>', '#60a5fa', spec.rangePx, 19, 0, da, sx, sy, spec.halfW * 0.6));
    } else if (atkId === 'A05') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      const yAir = tPos.y - (1 - t) * 150 * s;
      drawGroundShadow(ctx, tPos.x, tPos.y, 20 * s, 9 * s);
      drawSpriteOrAscii(ctx, g, 'A05_METEOR', tPos.x, yAir, fi * 0.5, 2.3 * s, 3.5 * s, '((*))', '#ef4444', '#fef08a', 26 * s, glowOn);
      if (fi >= 9) reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: spec.aoeR * s, ry: spec.aoeR * FLOOR_SQUASH * s, active: true, tag: 'A05' });
    } else if (atkId === 'A06') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx, s);
      [-1, 0, 1].forEach((k) => {
        const bx = tPos.x + k * 34 * s;
        const by = tPos.y + Math.abs(k) * 10 * s;
        drawSpriteOrAscii(ctx, g, 'A06_THUNDER_BOLT', bx, by - 34 * s, 0, 2.1 * s, 3.2 * s, '/|/', '#facc15', '#ffffff', 20 * s, glowOn, 1.0, 1.25, 0.5, false);
      });
      drawStage2GroundRingWithTether(ctx, g, tPos.x, tPos.y - 34 * s, tPos.x, tPos.y, spec.aoeR * s, spec.aoeR * FLOOR_SQUASH * s, '#facc15', 'A06');
    } else if (atkId === 'A07' && fi >= 10) {
      const R = spec.aoeR * s * Math.min(1, 0.35 + ohkT * 0.68);
      drawFloorRing(ctx, ox, oy, R, '#18181b', 0.42, 1);
      drawSpriteOrAscii(ctx, g, 'A07_BLACK_HEART', ox, oy - 30 * s, 0, 2.5 * s, 3.8 * s, '<BLACK HEART>', '#ef4444', '#ffffff', 20 * s, glowOn, 1.15 + ohkT * 0.45, 1.15 + ohkT * 0.45, 0.5, false);
      reg(g, { type: 'ellipse', x: ox, y: oy, rx: R, ry: R * FLOOR_SQUASH, active: true, isOhk: true, tag: 'A07' });
    }
    return;
  }

  /* ---- PIP & POP (NATIVE CELESTIAL ORB DUO + CHAIN LINK SPRITES + 1-HP MIRROR DECOYS) ---- */
  if (bossId === 'pip' || bossId === 'pop') {
    const isPip = bossId === 'pip';
    const orbFam = isPip ? 'A01_SOLAR_ORB' : 'A01_ECLIPSE_ORB';
    const mirrorFam = isPip ? 'A04_MIRROR_PIP' : 'A04_MIRROR_POP';
    const partnerFam = isPip ? 'A05_POP_PARTNER' : 'A05_PIP_PARTNER';
    const novaFam = isPip ? 'A07_SOLAR_NOVA' : 'A07_ECLIPSE_NOVA';
    const chainCol = isPip ? '#fde68a' : '#c084fc';

    if (atkId === 'A01' || atkId === 'A03') {
      const R = (atkId === 'A03' ? (spec.aoeR * 0.5 + t * spec.aoeR * 0.5) : spec.aoeR * 0.78) * s;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + fi * 0.36;
        const px = ox + Math.cos(a) * R;
        const py = oy + Math.sin(a) * R * FLOOR_SQUASH;
        drawSpriteOrAscii(ctx, g, orbFam, px, py - 18 * s, a, 1.9 * s, 2.9 * s, isPip ? '<*>' : '<>', th.primary, '#ffffff', 17 * s, glowOn);
        reg(g, { type: 'circle', x: px, y: py, r: 24 * s, active: true, tag: atkId });
      }
    } else if (atkId === 'A02' || atkId === 'A05') {
      let partnerX, partnerY;
      if (!isPip && atkId === 'A02') {
        const sweepA = fi * 0.85;
        partnerX = ox + Math.cos(sweepA) * spec.aoeR * 0.85 * s;
        partnerY = oy + Math.sin(sweepA) * spec.aoeR * 0.48 * s;
      } else {
        const d = spec.rangePx * s * Math.min(1, 0.35 + t * 0.65);
        partnerX = ox + aim.ux * d + Math.cos(fi * 0.65) * 24 * s;
        partnerY = oy + aim.uy * d + Math.sin(fi * 0.65) * 16 * s;
      }
      const chainEndY = partnerY - 18 * s;
      const cDx = partnerX - sx;
      const cDy = chainEndY - sy;
      const cDist = Math.max(24 * s, Math.hypot(cDx, cDy));
      const cAng = Math.atan2(cDy, cDx);
      const links = Math.max(2, Math.min(12, Math.round(cDist / (26 * s))));
      for (let l = 1; l < links; l++) {
        const u = l / links;
        drawSpriteOrAscii(ctx, g, 'A02_CHAIN_LINK', sx + cDx * u, sy + cDy * u, cAng, 1.55 * s, 2.35 * s, '=', chainCol, '#ffffff', 12 * s, glowOn);
      }
      drawGroundShadow(ctx, partnerX, partnerY + 6 * s, 18 * s, 8 * s);
      drawSpriteOrAscii(ctx, g, partnerFam, partnerX, partnerY - 20 * s, fi * 0.3, 2.3 * s, 3.5 * s, isPip ? '[POP]' : '[PIP]', isPip ? '#c084fc' : '#fde68a', '#ffffff', 18 * s, glowOn);
      reg(g, { type: 'capsule', x0: ox, y0: oy, x1: partnerX, y1: partnerY, r: (spec.halfW || 28) * s, active: true, tag: atkId });
      reg(g, { type: 'circle', x: partnerX, y: partnerY, r: 34 * s, active: true, tag: atkId });
    } else if (atkId === 'A04') {
      const positions = [{ x: ox - 102 * s, y: oy }, { x: ox + 102 * s, y: oy }];
      syncTransientMinions(sbState, bossId, atkId, positions, 'DECOY');
      positions.forEach((pos, idx) => {
        if (!isMinionAlive(sbState, bossId, atkId, idx)) return;
        drawGroundShadow(ctx, pos.x, pos.y + 6 * s, 16 * s, 7 * s);
        drawSpriteOrAscii(ctx, g, mirrorFam, pos.x, pos.y - 22 * s, 0, 2.2 * s, 3.4 * s, '[MIRROR]', th.glow, '#ffffff', 14 * s, glowOn);
        drawAsciiToken(ctx, pos.x, pos.y - 42 * s, '1HP', '#fef08a', '#ffffff', 9 * s, 0, false);
        reg(g, { type: 'ellipse', x: pos.x, y: pos.y, rx: spec.aoeR * 0.72 * s, ry: spec.aoeR * 0.40 * s, active: true, tag: 'A04_1HP' });
      });
    } else if (atkId === 'A06') {
      const tPos = getClampedTarget(ox, oy, aim, spec.rangePx * 0.55, s);
      const positions = [{ x: tPos.x, y: tPos.y }];
      syncTransientMinions(sbState, bossId, atkId, positions, 'ECHO');
      if (isMinionAlive(sbState, bossId, atkId, 0)) {
        drawGroundShadow(ctx, tPos.x, tPos.y + 6 * s, 18 * s, 8 * s);
        drawSpriteOrAscii(ctx, g, mirrorFam, tPos.x, tPos.y - 24 * s, 0, 2.3 * s, 3.5 * s, '[ECHO 6s]', '#e879f9', '#ffffff', 14 * s, glowOn);
        drawAsciiToken(ctx, tPos.x, tPos.y - 44 * s, '1HP', '#fef08a', '#ffffff', 9 * s, 0, false);
        reg(g, { type: 'ellipse', x: tPos.x, y: tPos.y, rx: spec.aoeR * s, ry: spec.aoeR * FLOOR_SQUASH * s, active: true, tag: 'A06_1HP' });
      }
    } else if (atkId === 'A07' && fi >= 10) {
      const R = spec.aoeR * s * Math.min(1, 0.35 + ohkT * 0.68);
      drawFloorRing(ctx, ox, oy, R, '#ef4444', 0.34, 1);
      drawSpriteOrAscii(ctx, g, novaFam, ox, oy - 30 * s, ohkT * 1.4, 2.6 * s, 3.9 * s, isPip ? '*SOLAR NOVA*' : '*ECLIPSE NOVA*', '#fef08a', '#ffffff', 17 * s, glowOn, 1.2 + ohkT * 0.55, 1.2 + ohkT * 0.55, 0.5, false);
      reg(g, { type: 'ellipse', x: ox, y: oy, rx: R, ry: R * FLOOR_SQUASH, active: true, isOhk: true, tag: 'A07' });
    }
  }
}
