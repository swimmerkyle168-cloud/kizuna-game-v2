/**
 * KIZUNA External Animated Weapon Socket Sidecar & Deterministic World-Space Reach Evaluator
 *
 * SHA-256 Guardrail:
 *   NEVER mutates locked `models/pack/boss_*.kpack.json` packs. Instead provides an external,
 *   sidecar-calibrated local world-space socket registry `(lx, ly, lz)` for all 30 bosses
 *   and reads real `worldPos` / `floorOffset` / `muzzleOffset` from loaded KPACK data when present.
 *
 * Strict One-Way World-Space Coordinate Flow:
 *   1. Resolve local animated weapon socket `(lx, ly, lz)` in boss-relative world space.
 *   2. Scale by single canonical `FINAL_BOSS_SCALE = resolveCanonicalBossScale(bossId, '2d').finalScale`.
 *   3. Rotate `(lx, ly)` by boss `aimAngle` on the flat arena floor (`z = 0`), preserve vertical `wz = lz`.
 *   4. Compute world point `(wx, wy, wz)` AND floor shadow `(wx, wy, 0)`.
 *   5. Project to screen ONLY via `worldToScreen(wx, wy, wz)`.
 *   ZERO `sy / FLOOR_SQUASH` unprojection of elevated points (`1.28 * worldZ` error = 0.000).
 */

import {
  FLOOR_SQUASH,
  HEIGHT_SCALE,
  BASE_BOSS_SCALE,
  worldToScreen,
  normalizeCanonicalBossId,
  resolveCanonicalBossScale,
} from '../shared/projection_38deg.mjs';

export const SOCKET_PRIORITY_ORDER = Object.freeze([
  'KATANA_TIP',
  'WEAPON_TIP',
  'STAFF_TIP',
  'SCEPTER_TIP',
  'BATON_TIP',
  'ANCHOR_HEAD',
  'MALLET_HEAD',
  'WHIP_TIP',
  'CARD_HAND_R',
  'CAST_ORIGIN',
  'MUZZLE',
  'MACE_HEAD',
  'CLAW_TIP',
  'HAND_R',
  'SWORD_GRIP',
  'WEAPON_GRIP',
  'HAND_L',
  'TORSO_CORE',
]);

// Canonical KPACK bake-space pixel to production unscaled sprite pixel ratios:
// KPACK bake space: 232*4 = 928 px wide, 144*6 = 864 px tall.
// Production KPACK streamer bitmap: cellW = 3.9 px/col, cellH = 6.0 px/row -> xRatio = 3.9 / 4 = 0.975, yRatio = 6.0 / 6 = 1.0.
const BAKE_TO_RAW_X = 3.9 / 4.0;
const BAKE_TO_RAW_Y = 6.0 / 6.0;
// Three.js 3D bake meters to raw sprite pixels (~140 px/m before FINAL_BOSS_SCALE).
const WORLD_METERS_TO_RAW_PX = 140;

/**
 * Calibrated external sidecar socket profiles for all 30 bosses.
 * Values are expressed in Frost-normalized world units (pixels at BASE_BOSS_SCALE)
 * along `(fwd, lat, z)` relative to boss GROUND_ANCHOR `(boss.x, boss.y, 0)`:
 * - `grip`: weapon hilt / casting wrist
 * - `tip`: active weapon tip / muzzle emit point
 * - `lungeFwd`: peak body lunge during melee release
 * - `bladeRadius`: swept blade/projectile core radius
 * - `strikeBandZ`: `[minZ, maxZ]` contact height band
 */
export const BOSS_ANIMATED_SOCKET_SIDECAR = Object.freeze({
  frost: Object.freeze({
    primarySocket: 'STAFF_TIP',
    grip: { fwd: 28, lat: -8, z: 72 },
    tip: { fwd: 44, lat: -10, z: 112 },
    lungeFwd: 18,
    bladeRadius: 18,
    strikeBandZ: [16, 128],
    meleeReachPx: 146,
    rangedEmitFwd: 56,
  }),
  lina_reverse: Object.freeze({
    primarySocket: 'CAST_ORIGIN',
    grip: { fwd: 30, lat: 10, z: 46 },
    tip: { fwd: 92, lat: 4, z: 52 },
    lungeFwd: 20,
    bladeRadius: 20,
    strikeBandZ: [14, 72],
    meleeReachPx: 148,
    rangedEmitFwd: 58,
  }),
  ronin: Object.freeze({
    primarySocket: 'KATANA_TIP',
    grip: { fwd: 48, lat: 2, z: 40 },
    tip: { fwd: 158, lat: 2, z: 38 },
    lungeFwd: 72,
    bladeRadius: 14,
    strikeBandZ: [18, 62],
    meleeReachPx: 186,
    rangedEmitFwd: 64,
    // Calibrated 16-frame local blade keyframes (F00..F15) aligned with boss_ronin.kpack.json E.A01
    // at Ronin's Frost-anchored FINAL_BOSS_SCALE (0.4632) — ZERO double-counting of dispFwd + tipFwd!
    a01Frames16: Object.freeze([
      { fi: 0,  phase: 'WINDUP',   dispFwd: 0,  hiltFwd: 26, hiltLat: -2, tipFwd: -22, tipLat: -6, z: 74 },
      { fi: 1,  phase: 'WINDUP',   dispFwd: 0,  hiltFwd: 20, hiltLat: -3, tipFwd: -32, tipLat: -7, z: 70 },
      { fi: 2,  phase: 'WINDUP',   dispFwd: 0,  hiltFwd: 10, hiltLat: -4, tipFwd: -42, tipLat: -8, z: 66 },
      { fi: 3,  phase: 'WINDUP',   dispFwd: 0,  hiltFwd: 2,  hiltLat: -4, tipFwd: -52, tipLat: -6, z: 60 },
      { fi: 4,  phase: 'WINDUP',   dispFwd: 4,  hiltFwd: -2, hiltLat: -4, tipFwd: -56, tipLat: -4, z: 54 },
      { fi: 5,  phase: 'WINDUP',   dispFwd: 14, hiltFwd: 10, hiltLat: -3, tipFwd: -34, tipLat: -3, z: 48 },
      { fi: 6,  phase: 'ACTIVE',   dispFwd: 32, hiltFwd: 36, hiltLat: -3, tipFwd: 122, tipLat: -2, z: 40 },
      { fi: 7,  phase: 'ACTIVE',   dispFwd: 54, hiltFwd: 46, hiltLat: 0,  tipFwd: 130, tipLat: 1,  z: 38 },
      { fi: 8,  phase: 'ACTIVE',   dispFwd: 68, hiltFwd: 48, hiltLat: 2,  tipFwd: 118, tipLat: 3,  z: 36 },
      { fi: 9,  phase: 'ACTIVE',   dispFwd: 72, hiltFwd: 38, hiltLat: 2,  tipFwd: 96,  tipLat: 2,  z: 42 },
      { fi: 10, phase: 'RECOVERY', dispFwd: 72, hiltFwd: 30, hiltLat: 1,  tipFwd: 72,  tipLat: -2, z: 62 },
      { fi: 11, phase: 'RECOVERY', dispFwd: 70, hiltFwd: 26, hiltLat: 0,  tipFwd: 52,  tipLat: -4, z: 72 },
      { fi: 12, phase: 'RECOVERY', dispFwd: 66, hiltFwd: 24, hiltLat: -1, tipFwd: 32,  tipLat: -5, z: 78 },
      { fi: 13, phase: 'RECOVERY', dispFwd: 62, hiltFwd: 25, hiltLat: -1, tipFwd: 14,  tipLat: -6, z: 80 },
      { fi: 14, phase: 'RECOVERY', dispFwd: 58, hiltFwd: 26, hiltLat: -2, tipFwd: -6,  tipLat: -6, z: 76 },
      { fi: 15, phase: 'RECOVERY', dispFwd: 56, hiltFwd: 26, hiltLat: -2, tipFwd: -22, tipLat: -6, z: 74 },
    ]),
  }),
  moonhowl: Object.freeze({ primarySocket: 'CLAW_TIP', grip: { fwd: 28, lat: 6, z: 36 }, tip: { fwd: 94, lat: 4, z: 38 }, lungeFwd: 48, bladeRadius: 18, strikeBandZ: [10, 56], meleeReachPx: 148, rangedEmitFwd: 46 }),
  pip: Object.freeze({ primarySocket: 'WEAPON_TIP', grip: { fwd: 24, lat: 6, z: 38 }, tip: { fwd: 86, lat: 4, z: 40 }, lungeFwd: 34, bladeRadius: 16, strikeBandZ: [12, 58], meleeReachPx: 132, rangedEmitFwd: 44 }),
  pop: Object.freeze({ primarySocket: 'WEAPON_TIP', grip: { fwd: 24, lat: -6, z: 38 }, tip: { fwd: 86, lat: -4, z: 40 }, lungeFwd: 34, bladeRadius: 16, strikeBandZ: [12, 58], meleeReachPx: 132, rangedEmitFwd: 44 }),
  sugarplum: Object.freeze({ primarySocket: 'SCEPTER_TIP', grip: { fwd: 28, lat: 8, z: 44 }, tip: { fwd: 96, lat: 6, z: 48 }, lungeFwd: 26, bladeRadius: 16, strikeBandZ: [14, 64], meleeReachPx: 138, rangedEmitFwd: 50 }),
  isoka: Object.freeze({ primarySocket: 'CARD_HAND_R', grip: { fwd: 26, lat: 10, z: 44 }, tip: { fwd: 88, lat: 8, z: 46 }, lungeFwd: 24, bladeRadius: 15, strikeBandZ: [16, 66], meleeReachPx: 134, rangedEmitFwd: 52 }),
  indie: Object.freeze({ primarySocket: 'WHIP_TIP', grip: { fwd: 28, lat: 8, z: 42 }, tip: { fwd: 132, lat: 4, z: 40 }, lungeFwd: 28, bladeRadius: 16, strikeBandZ: [12, 62], meleeReachPx: 174, rangedEmitFwd: 54 }),
  sora: Object.freeze({ primarySocket: 'WEAPON_TIP', grip: { fwd: 30, lat: 6, z: 44 }, tip: { fwd: 112, lat: 4, z: 42 }, lungeFwd: 38, bladeRadius: 16, strikeBandZ: [14, 64], meleeReachPx: 162, rangedEmitFwd: 52 }),
  bananqueen: Object.freeze({ primarySocket: 'SCEPTER_TIP', grip: { fwd: 30, lat: 8, z: 46 }, tip: { fwd: 102, lat: 6, z: 48 }, lungeFwd: 28, bladeRadius: 18, strikeBandZ: [14, 66], meleeReachPx: 146, rangedEmitFwd: 54 }),
  vespa: Object.freeze({ primarySocket: 'WEAPON_TIP', grip: { fwd: 32, lat: 6, z: 46 }, tip: { fwd: 118, lat: 2, z: 42 }, lungeFwd: 42, bladeRadius: 15, strikeBandZ: [16, 68], meleeReachPx: 168, rangedEmitFwd: 56 }),
  conductor: Object.freeze({ primarySocket: 'BATON_TIP', grip: { fwd: 30, lat: 8, z: 48 }, tip: { fwd: 104, lat: 6, z: 52 }, lungeFwd: 20, bladeRadius: 16, strikeBandZ: [16, 70], meleeReachPx: 144, rangedEmitFwd: 58 }),
  librarian: Object.freeze({ primarySocket: 'STAFF_TIP', grip: { fwd: 28, lat: 8, z: 46 }, tip: { fwd: 98, lat: 6, z: 50 }, lungeFwd: 20, bladeRadius: 18, strikeBandZ: [14, 68], meleeReachPx: 140, rangedEmitFwd: 56 }),
  starweaver: Object.freeze({ primarySocket: 'STAFF_TIP', grip: { fwd: 30, lat: 8, z: 50 }, tip: { fwd: 106, lat: 6, z: 54 }, lungeFwd: 18, bladeRadius: 18, strikeBandZ: [16, 74], meleeReachPx: 146, rangedEmitFwd: 60 }),
  timeoracle: Object.freeze({ primarySocket: 'STAFF_TIP', grip: { fwd: 30, lat: 8, z: 48 }, tip: { fwd: 104, lat: 6, z: 52 }, lungeFwd: 20, bladeRadius: 18, strikeBandZ: [16, 72], meleeReachPx: 144, rangedEmitFwd: 58 }),
  wobble: Object.freeze({ primarySocket: 'MALLET_HEAD', grip: { fwd: 38, lat: 8, z: 44 }, tip: { fwd: 136, lat: 4, z: 40 }, lungeFwd: 36, bladeRadius: 26, strikeBandZ: [10, 64], meleeReachPx: 184, rangedEmitFwd: 56 }),
  brinebeard: Object.freeze({ primarySocket: 'ANCHOR_HEAD', grip: { fwd: 36, lat: 10, z: 44 }, tip: { fwd: 138, lat: 6, z: 40 }, lungeFwd: 32, bladeRadius: 24, strikeBandZ: [12, 64], meleeReachPx: 182, rangedEmitFwd: 62 }),
  honeybear: Object.freeze({ primarySocket: 'MALLET_HEAD', grip: { fwd: 38, lat: 10, z: 44 }, tip: { fwd: 134, lat: 6, z: 40 }, lungeFwd: 42, bladeRadius: 24, strikeBandZ: [10, 64], meleeReachPx: 184, rangedEmitFwd: 54 }),
  thorndjinn: Object.freeze({ primarySocket: 'WEAPON_TIP', grip: { fwd: 34, lat: 8, z: 46 }, tip: { fwd: 124, lat: 4, z: 44 }, lungeFwd: 34, bladeRadius: 20, strikeBandZ: [12, 68], meleeReachPx: 170, rangedEmitFwd: 58 }),
  dreadnot: Object.freeze({ primarySocket: 'MUZZLE', grip: { fwd: 40, lat: 10, z: 48 }, tip: { fwd: 130, lat: 6, z: 46 }, lungeFwd: 30, bladeRadius: 24, strikeBandZ: [10, 72], meleeReachPx: 176, rangedEmitFwd: 66 }),
  porkking: Object.freeze({ primarySocket: 'WEAPON_TIP', grip: { fwd: 38, lat: 10, z: 44 }, tip: { fwd: 132, lat: 6, z: 42 }, lungeFwd: 36, bladeRadius: 24, strikeBandZ: [10, 66], meleeReachPx: 180, rangedEmitFwd: 56 }),
  gargantua: Object.freeze({ primarySocket: 'MACE_HEAD', grip: { fwd: 42, lat: 10, z: 48 }, tip: { fwd: 142, lat: 6, z: 44 }, lungeFwd: 34, bladeRadius: 26, strikeBandZ: [10, 70], meleeReachPx: 190, rangedEmitFwd: 60 }),
  leviathan: Object.freeze({ primarySocket: 'WEAPON_TIP', grip: { fwd: 42, lat: 10, z: 46 }, tip: { fwd: 146, lat: 6, z: 42 }, lungeFwd: 38, bladeRadius: 26, strikeBandZ: [10, 70], meleeReachPx: 194, rangedEmitFwd: 64 }),
  gatekeeper: Object.freeze({ primarySocket: 'WEAPON_TIP', grip: { fwd: 40, lat: 8, z: 50 }, tip: { fwd: 142, lat: 4, z: 46 }, lungeFwd: 40, bladeRadius: 22, strikeBandZ: [12, 74], meleeReachPx: 192, rangedEmitFwd: 62 }),
  storm: Object.freeze({ primarySocket: 'STAFF_TIP', grip: { fwd: 40, lat: 8, z: 52 }, tip: { fwd: 140, lat: 6, z: 54 }, lungeFwd: 32, bladeRadius: 22, strikeBandZ: [14, 78], meleeReachPx: 188, rangedEmitFwd: 66 }),
  hollowwarden: Object.freeze({ primarySocket: 'WEAPON_TIP', grip: { fwd: 46, lat: 10, z: 54 }, tip: { fwd: 158, lat: 6, z: 48 }, lungeFwd: 40, bladeRadius: 26, strikeBandZ: [12, 82], meleeReachPx: 210, rangedEmitFwd: 68 }),
  forge_crimson_hornet: Object.freeze({ primarySocket: 'WEAPON_TIP', grip: { fwd: 32, lat: 6, z: 44 }, tip: { fwd: 114, lat: 4, z: 42 }, lungeFwd: 40, bladeRadius: 18, strikeBandZ: [14, 66], meleeReachPx: 164, rangedEmitFwd: 54 }),
  forge_broodmother_widow: Object.freeze({ primarySocket: 'CLAW_TIP', grip: { fwd: 36, lat: 8, z: 42 }, tip: { fwd: 122, lat: 6, z: 40 }, lungeFwd: 34, bladeRadius: 20, strikeBandZ: [10, 64], meleeReachPx: 170, rangedEmitFwd: 56 }),
  forge_scarab_juggernaut: Object.freeze({ primarySocket: 'MACE_HEAD', grip: { fwd: 40, lat: 10, z: 44 }, tip: { fwd: 136, lat: 6, z: 42 }, lungeFwd: 38, bladeRadius: 24, strikeBandZ: [10, 68], meleeReachPx: 184, rangedEmitFwd: 58 }),
});

export function angleToDir8(angle = 0) {
  const norm = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const dirs = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  return dirs[Math.round(norm / (Math.PI * 0.25)) % 8];
}

function getSidecarProfile(bossId) {
  const norm = normalizeCanonicalBossId(bossId) || 'frost';
  return BOSS_ANIMATED_SOCKET_SIDECAR[norm] || BOSS_ANIMATED_SOCKET_SIDECAR.frost;
}

/**
 * Extracts raw KPACK socket entry from a loaded pack if present (read-only; NEVER mutates pack).
 */
function readKpackSocketEntry(packData, dir8, attackId, frameIdx, preferredName = null) {
  if (!packData || !packData.entities) return null;
  const ent = Object.values(packData.entities)[0];
  if (!ent) return null;
  const atk = ent.anims?.[dir8]?.[attackId] || ent.anims?.E?.[attackId] || null;
  const frames = atk?.frames || null;
  let sockMap = null;
  if (Array.isArray(frames) && frames.length > 0) {
    const idx = Math.max(0, Math.min(frames.length - 1, Math.round(frameIdx || 0)));
    sockMap = frames[idx]?.s || frames[idx]?.sockets || null;
  }
  if (!sockMap) {
    sockMap = ent.poses?.idle?.[dir8]?.s || ent.dirs?.[dir8]?.s || null;
  }
  if (!sockMap || typeof sockMap !== 'object') return null;

  const order = preferredName ? [preferredName, ...SOCKET_PRIORITY_ORDER] : SOCKET_PRIORITY_ORDER;
  for (let i = 0; i < order.length; i++) {
    const key = order[i];
    const s = sockMap[key];
    if (s) return { name: key, raw: s, allSockets: sockMap };
  }
  return null;
}

/**
 * Convert a KPACK 3D socket `worldPos: [x3d, y3d, z3d]` (right-handed Baker space:
 * +X right/east, +Y up, +Z south/toward viewer) into arena world-space offset `(dx, dy, wz)`
 * scaled strictly by `FINAL_BOSS_SCALE`.
 * ZERO screen-to-floor unprojection (`sy / FLOOR_SQUASH`) is ever performed!
 */
export function convertKpack3dWorldPosToArenaOffset(worldPos, finalBossScale) {
  if (!Array.isArray(worldPos) || worldPos.length < 3) return null;
  const x3 = Number(worldPos[0]) || 0;
  const y3 = Number(worldPos[1]) || 0;
  const z3 = Number(worldPos[2]) || 0;
  const scaleFactor = WORLD_METERS_TO_RAW_PX * finalBossScale;
  return {
    dx: x3 * scaleFactor,
    dy: z3 * scaleFactor,
    wz: Math.max(0, y3 * scaleFactor),
  };
}

/**
 * Resolve an authoritative animated weapon socket in true 3D arena world space `(wx, wy, wz)`,
 * its floor shadow `(wx, wy, 0)`, and its exact 38° orthographic screen projection `worldToScreen(wx, wy, wz)`.
 */
export function resolveWorldWeaponSocket({
  boss = null,
  bossId = null,
  attackId = 'A01',
  frameIdx = 0,
  totalFrames = 16,
  aimAngle = null,
  packData = null,
  socketName = null,
  mode = 'auto', // 'auto' | 'melee' | 'ranged'
} = {}) {
  const resolvedBossId = normalizeCanonicalBossId(bossId || boss?.bossId || boss?.archetype || 'frost') || 'frost';
  const sidecar = getSidecarProfile(resolvedBossId);
  const scaleInfo = resolveCanonicalBossScale(resolvedBossId, '2d', {
    buffScaleMult: boss?.buffScaleMult || 1,
  });
  const finalScale = scaleInfo.finalScale2d;
  const ang = Number.isFinite(aimAngle)
    ? aimAngle
    : (Number.isFinite(boss?.aimAngle) ? boss.aimAngle : (Number.isFinite(boss?.facingAngle) ? boss.facingAngle : 0));
  const dir8 = angleToDir8(ang);
  const bx = Number(boss?.x) || 0;
  const by = Number(boss?.y) || 0;
  const cos = Math.cos(ang);
  const sin = Math.sin(ang);

  const normFi = Math.max(0, Math.min(15, Math.round((Number(frameIdx) || 0) * (15 / Math.max(1, (totalFrames || 16) - 1)))));

  // 1. Ronin A01 calibrated 16-frame local blade path (single truth for Sandbox & Production)
  if (resolvedBossId === 'ronin' && attackId === 'A01' && sidecar.a01Frames16 && mode !== 'ranged') {
    const f = sidecar.a01Frames16[normFi];
    const scaleRatio = finalScale / resolveCanonicalBossScale('ronin', '2d').finalScale2d;
    const dispFwd = f.dispFwd * scaleRatio;
    const rootWx = bx + cos * dispFwd;
    const rootWy = by + sin * dispFwd;
    const tipFwd = f.tipFwd * scaleRatio;
    const tipLat = f.tipLat * scaleRatio;
    const hiltFwd = f.hiltFwd * scaleRatio;
    const hiltLat = f.hiltLat * scaleRatio;
    const wx = rootWx + cos * tipFwd - sin * tipLat;
    const wy = rootWy + sin * tipFwd + cos * tipLat;
    const wz = Math.max(0, f.z * scaleRatio);
    const hiltWx = rootWx + cos * hiltFwd - sin * hiltLat;
    const hiltWy = rootWy + sin * hiltFwd + cos * hiltLat;
    const screen = worldToScreen(wx, wy, wz);
    const groundScreen = worldToScreen(wx, wy, 0);
    const hiltScreen = worldToScreen(hiltWx, hiltWy, wz);
    return {
      bossId: resolvedBossId,
      attackId,
      dir8,
      frameIdx: normFi,
      phase: f.phase,
      socketName: 'KATANA_TIP',
      source: 'SIDECAR_RONIN_A01_WORLD',
      finalBossScale: finalScale,
      bossRoot: { wx: rootWx, wy: rootWy, wz: 0, dispFwd },
      hilt: { wx: hiltWx, wy: hiltWy, wz, ...hiltScreen },
      world: { wx, wy, wz },
      groundShadow: { wx, wy, wz: 0, ...groundScreen },
      screen,
      // Legacy compatibility aliases for projectile spawners
      x: wx,
      y: wy,
      z: wz,
      sx: screen.sx,
      sy: screen.sy,
      zeroElevationUnprojDrift: true,
    };
  }

  // 2. Real 3D KPACK `worldPos` socket when present (strict one-way world-space flow, zero unprojection!)
  const kpackHit = readKpackSocketEntry(packData, dir8, attackId, normFi, socketName || sidecar.primarySocket);
  if (kpackHit?.raw && Array.isArray(kpackHit.raw.worldPos) && kpackHit.raw.worldPos.length >= 3) {
    const off = convertKpack3dWorldPosToArenaOffset(kpackHit.raw.worldPos, finalScale);
    const wx = bx + off.dx;
    const wy = by + off.dy;
    const wz = off.wz;
    const screen = worldToScreen(wx, wy, wz);
    const groundScreen = worldToScreen(wx, wy, 0);
    return {
      bossId: resolvedBossId,
      attackId,
      dir8,
      frameIdx: normFi,
      phase: normFi < 6 ? 'WINDUP' : (normFi <= 10 ? 'ACTIVE' : 'RECOVERY'),
      socketName: kpackHit.name,
      source: 'KPACK_3D_WORLDPOS',
      finalBossScale: finalScale,
      bossRoot: { wx: bx, wy: by, wz: 0, dispFwd: 0 },
      hilt: {
        wx: bx + cos * sidecar.grip.fwd - sin * sidecar.grip.lat,
        wy: by + sin * sidecar.grip.fwd + cos * sidecar.grip.lat,
        wz: sidecar.grip.z,
        ...worldToScreen(
          bx + cos * sidecar.grip.fwd - sin * sidecar.grip.lat,
          by + sin * sidecar.grip.fwd + cos * sidecar.grip.lat,
          sidecar.grip.z
        ),
      },
      world: { wx, wy, wz },
      groundShadow: { wx, wy, wz: 0, ...groundScreen },
      screen,
      x: wx,
      y: wy,
      z: wz,
      sx: screen.sx,
      sy: screen.sy,
      zeroElevationUnprojDrift: true,
    };
  }

  // 3. External sidecar calibrated local world-space `(lx, ly, lz)` rotated by `aimAngle`
  const isRanged = mode === 'ranged';
  const fwdBase = isRanged ? sidecar.rangedEmitFwd : sidecar.tip.fwd;
  const latBase = isRanged ? (sidecar.tip.lat * 0.5) : sidecar.tip.lat;
  const wzBase = sidecar.tip.z;
  const scaleRatio = finalScale / BASE_BOSS_SCALE;
  const effScale = Math.max(0.75, Math.min(1.45, scaleRatio * (1 / (scaleInfo.bossMultiplier || 1))));
  const wx = bx + (cos * fwdBase - sin * latBase) * effScale;
  const wy = by + (sin * fwdBase + cos * latBase) * effScale;
  const wz = Math.max(0, wzBase * effScale);
  const hiltWx = bx + (cos * sidecar.grip.fwd - sin * sidecar.grip.lat) * effScale;
  const hiltWy = by + (sin * sidecar.grip.fwd + cos * sidecar.grip.lat) * effScale;
  const screen = worldToScreen(wx, wy, wz);
  const groundScreen = worldToScreen(wx, wy, 0);
  const hiltScreen = worldToScreen(hiltWx, hiltWy, sidecar.grip.z * effScale);

  return {
    bossId: resolvedBossId,
    attackId,
    dir8,
    frameIdx: normFi,
    phase: normFi < 6 ? 'WINDUP' : (normFi <= 10 ? 'ACTIVE' : 'RECOVERY'),
    socketName: socketName || sidecar.primarySocket,
    source: 'SIDECAR_CALIBRATED_WORLD',
    finalBossScale: finalScale,
    bossRoot: { wx: bx, wy: by, wz: 0, dispFwd: 0 },
    hilt: { wx: hiltWx, wy: hiltWy, wz: sidecar.grip.z * effScale, ...hiltScreen },
    world: { wx, wy, wz },
    groundShadow: { wx, wy, wz: 0, ...groundScreen },
    screen,
    x: wx,
    y: wy,
    z: wz,
    sx: screen.sx,
    sy: screen.sy,
    zeroElevationUnprojDrift: true,
  };
}

/**
 * Convenience helper for Ronin's live animated blade across all 8 facings (Sandbox & Production).
 */
export function resolveRoninAnimatedBladeWorld({
  bossX = 0,
  bossY = 0,
  aimAngle = 0,
  attackId = 'A01',
  frameIdx = 7,
  totalFrames = 16,
  packData = null,
} = {}) {
  const sock = resolveWorldWeaponSocket({
    boss: { bossId: 'ronin', x: bossX, y: bossY, aimAngle },
    bossId: 'ronin',
    attackId,
    frameIdx,
    totalFrames,
    aimAngle,
    packData,
    mode: 'melee',
  });
  const sidecar = BOSS_ANIMATED_SOCKET_SIDECAR.ronin;
  const bladeRadius = sidecar.bladeRadius;
  const segDx = sock.world.wx - sock.hilt.wx;
  const segDy = sock.world.wy - sock.hilt.wy;
  const bladeLength = Math.hypot(segDx, segDy);
  const totalReachFromOrigin = Math.hypot(sock.world.wx - bossX, sock.world.wy - bossY);
  return {
    ...sock,
    bladeRadius,
    bladeLength,
    totalReachFromOrigin,
    strikeBandZ: sidecar.strikeBandZ,
    segmentWorld: {
      x1: sock.hilt.wx,
      y1: sock.hilt.wy,
      z1: sock.hilt.wz,
      x2: sock.world.wx,
      y2: sock.world.wy,
      z2: sock.world.wz,
      radius: bladeRadius,
    },
    segmentGround: {
      x1: sock.hilt.wx,
      y1: sock.hilt.wy,
      x2: sock.world.wx,
      y2: sock.world.wy,
      radius: bladeRadius,
    },
    segmentScreen: {
      x1: sock.hilt.sx,
      y1: sock.hilt.sy,
      x2: sock.screen.sx,
      y2: sock.screen.sy,
    },
    segmentFloorScreen: {
      x1: worldToScreen(sock.hilt.wx, sock.hilt.wy, 0).sx,
      y1: worldToScreen(sock.hilt.wx, sock.hilt.wy, 0).sy,
      x2: sock.groundShadow.sx,
      y2: sock.groundShadow.sy,
    },
  };
}

function pointToSegmentDist2D(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 1e-6) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + dx * t), py - (y1 + dy * t));
}

/**
 * Pure deterministic world-space reach & hurtbox verdict for Ronin, Lina, Frost, and all 30 bosses.
 * Evaluates flat floor distance against the live weapon capsule segment AND 2.5D vertical Z overlap.
 * Returns exact verdict: `IN_REACH` | `BOUNDARY` | `OUT_OF_REACH` | `OVERHEAD_CLEARANCE` | `INACTIVE_PHASE`.
 */
export function evaluateDeterministicAttackReach({
  boss = null,
  bossId = 'ronin',
  attackId = 'A01',
  aimAngle = 0,
  frameIdx = 7,
  totalFrames = 16,
  packData = null,
  targetWorldPos = { x: 0, y: 0, z: 0 },
  targetHurtboxRadius = 13.6, // 0.85 * 16px hero inner hurtbox
  targetBaseZ = 0,
  targetHeightZ = 57.6,
  boundaryTolerancePx = 1.5,
  overrideRangePx = null,
  overrideRadiusPx = null,
} = {}) {
  const normBoss = normalizeCanonicalBossId(bossId || boss?.bossId || 'ronin') || 'ronin';
  const sidecar = getSidecarProfile(normBoss);
  const bx = Number(boss?.x) || 0;
  const by = Number(boss?.y) || 0;
  const sock = resolveWorldWeaponSocket({
    boss: boss || { bossId: normBoss, x: bx, y: by, aimAngle },
    bossId: normBoss,
    attackId,
    frameIdx,
    totalFrames,
    aimAngle,
    packData,
    mode: 'melee',
  });

  const tx = Number(targetWorldPos?.x ?? targetWorldPos?.wx) || 0;
  const ty = Number(targetWorldPos?.y ?? targetWorldPos?.wy) || 0;
  const tz = Number(targetWorldPos?.z ?? targetWorldPos?.wz ?? targetBaseZ) || 0;
  const hurtR = Math.max(1, Number(targetHurtboxRadius) || 13.6);

  // Build world-space floor attack segment: from hilt (or boss root) to weapon tip (or explicit overrideRangePx)
  let x1 = sock.hilt.wx;
  let y1 = sock.hilt.wy;
  let x2 = sock.world.wx;
  let y2 = sock.world.wy;
  const atkRadius = Number.isFinite(overrideRadiusPx) && overrideRadiusPx > 0
    ? overrideRadiusPx
    : sidecar.bladeRadius;

  if (Number.isFinite(overrideRangePx) && overrideRangePx > 0) {
    x1 = bx;
    y1 = by;
    x2 = bx + Math.cos(aimAngle) * overrideRangePx;
    y2 = by + Math.sin(aimAngle) * overrideRangePx;
  }

  const distToSegment = pointToSegmentDist2D(tx, ty, x1, y1, x2, y2);
  const combinedRadius = atkRadius + hurtR;
  // signedMarginPx <= 0 means overlap / hit; > 0 means outside reach
  const signedMarginPx = Number((distToSegment - combinedRadius).toFixed(3));
  const maxReachPx = Number((Math.hypot(x2 - bx, y2 - by) + atkRadius).toFixed(3));

  const [bandMinZ, bandMaxZ] = sidecar.strikeBandZ || [12, 68];
  const tMinZ = tz;
  const tMaxZ = tz + Math.max(1, Number(targetHeightZ) || 57.6);
  const zOverlapPx = Math.min(bandMaxZ, tMaxZ) - Math.max(bandMinZ, tMinZ);
  const zContact = zOverlapPx >= -2;

  let verdict = 'OUT_OF_REACH';
  if (sock.phase !== 'ACTIVE') {
    verdict = 'INACTIVE_PHASE';
  } else if (!zContact) {
    verdict = 'OVERHEAD_CLEARANCE';
  } else if (Math.abs(signedMarginPx) <= boundaryTolerancePx) {
    verdict = 'BOUNDARY';
  } else if (signedMarginPx < -boundaryTolerancePx) {
    verdict = 'IN_REACH';
  } else {
    verdict = 'OUT_OF_REACH';
  }

  const canDamage = verdict === 'IN_REACH' || verdict === 'BOUNDARY';

  return {
    bossId: normBoss,
    attackId,
    frameIdx: sock.frameIdx,
    phase: sock.phase,
    verdict,
    canDamage,
    distToSegmentPx: Number(distToSegment.toFixed(3)),
    combinedRadiusPx: Number(combinedRadius.toFixed(3)),
    signedMarginPx,
    maxReachPx,
    zOverlapPx: Number(zOverlapPx.toFixed(2)),
    zContact,
    weaponSocket: sock,
    segment: { x1, y1, x2, y2, radius: atkRadius },
    target: { wx: tx, wy: ty, wz: tz, hurtboxRadius: hurtR },
    zeroElevationUnprojDrift: true,
    // Proof check: worldToScreen(wx, wy, wz) NEVER shifts the floor coordinates (wx, wy)
    floorScreenProjection: worldToScreen(x2, y2, 0),
    elevatedScreenProjection: worldToScreen(x2, y2, sock.world.wz),
    expectedScreenDeltaY: Number((-sock.world.wz * HEIGHT_SCALE).toFixed(3)),
    floorSquash: FLOOR_SQUASH,
  };
}

export { BAKE_TO_RAW_X, BAKE_TO_RAW_Y };
