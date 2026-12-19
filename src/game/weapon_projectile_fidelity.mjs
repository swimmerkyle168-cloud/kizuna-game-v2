/**
 * KIZUNA Weapon Law & Projectile Law Contracts (Phase 1 — Banana Queen Reference)
 *
 * Defines:
 * 1. 7-Point Weapon Metadata (grip, tip, edge direction, swing pivot,
 *    blade-leads rule, commit frame, East/West mirror verification).
 * 2. 6-Beat Projectile Design Sheets (Origin, Formation, Material, Travel,
 *    Contact, Result) for all 5 Banana Queen projectiles.
 * 3. Deterministic edge-lead evaluator used by rework scripts and tests.
 */

export const DIRECTION_FORWARD_VECTORS = Object.freeze({
  E:  { x:  1.0,  y:  0.0 },
  SE: { x:  0.707, y:  0.707 },
  S:  { x:  0.0,  y:  1.0 },
  SW: { x: -0.707, y:  0.707 },
  W:  { x: -1.0,  y:  0.0 },
  NW: { x: -0.707, y: -0.707 },
  N:  { x:  0.0,  y: -1.0 },
  NE: { x:  0.707, y: -0.707 },
});

export const BANANQUEEN_WEAPON_METADATA = Object.freeze({
  ownerId: 'bananqueen',
  ownerName: 'Banana Queen',
  weaponName: 'Gilded Banana Sabre / Sceptre',
  attackClass: 'curved_sabre_and_sceptre_sweep',
  // 7 mandatory Weapon Law points:
  gripSocket: 'WEAPON_GRIP_R',
  tipSocket: 'WEAPON_TIP_R',
  edgeDirection: 'outer_convex_gold_blade_edge_leads_swing_tangent',
  swingPivot: 'RIGHT_SHOULDER_TORSO_ARC',
  bladeLeadsRule: 'tip_projection_strictly_ahead_of_grip_on_commit_and_active_frames',
  commitFrame: 8,
  activeFrames: [7, 8, 9, 10],
  freezeFrames: { windupStart: 0, commit: 8, recovery: 14 },
  mirrorCheckRequired: ['E', 'W'],
  minForwardLeadCellsOnCommit: 20,
  neutralBodyLocked: true,
  perAttackSwingProfiles: Object.freeze({
    A01: { name: 'Peel Lash',       style: 'horizontal_slash',  bladeLenCells: 46, windupAngleDeg: -115, commitAngleDeg: -6,  recoveryAngleDeg: 54 },
    A02: { name: 'Bunch Volley',    style: 'forward_thrust',    bladeLenCells: 44, windupAngleDeg: -102, commitAngleDeg: -2,  recoveryAngleDeg: 40 },
    A03: { name: 'Sceptre Cleave',  style: 'royal_arc_cleave',  bladeLenCells: 47, windupAngleDeg: -124, commitAngleDeg: -4,  recoveryAngleDeg: 58 },
    A04: { name: 'Sunburst Sweep',  style: 'wide_sabre_sweep',  bladeLenCells: 46, windupAngleDeg: -118, commitAngleDeg: 4,   recoveryAngleDeg: 62 },
    A05: { name: 'Split Crescent',  style: 'rising_upper_arc',  bladeLenCells: 45, windupAngleDeg: -110, commitAngleDeg: -10, recoveryAngleDeg: 48 },
    A06: { name: 'Royal Riposte',   style: 'lunging_pierce',    bladeLenCells: 48, windupAngleDeg: -108, commitAngleDeg: 0,   recoveryAngleDeg: 42 },
    A07: { name: 'Crown Decree',    style: 'overhead_slam',     bladeLenCells: 46, windupAngleDeg: -130, commitAngleDeg: 10,  recoveryAngleDeg: 52 },
  }),
});

export const BANANQUEEN_PROJECTILE_DESIGN_SHEETS = Object.freeze({
  A01_PEEL: Object.freeze({
    ownerId: 'bananqueen',
    spriteKey: 'A01_PEEL',
    displayName: 'Gilded Banana Peel Trap',
    originSocket: 'WEAPON_TIP_R',
    formation: 'Curved three-petal golden peel flicked off the outer edge of the sabre tip on frame 8.',
    material: 'Glossy bright-yellow organic rind with crisp dark-brown bruised ribs and specular highlight.',
    travel: 'Tumbling crescent spin at moderate speed with clear 3-petal silhouette readable at 2x zoom with effects OFF.',
    contact: 'Splats flat onto the arena floor along the exact boundRadius contact edge.',
    result: 'Leaves an avoid hazard zone / slip snare with distinct golden-crimson rim telegraph.',
    coldTestVerdict: 'PASS',
  }),
  A02_BUNCH: Object.freeze({
    ownerId: 'bananqueen',
    spriteKey: 'A02_BUNCH',
    displayName: 'Royal Banana Bunch Salvo',
    originSocket: 'WEAPON_TIP_R',
    formation: 'Tightly clustered fan of 4–5 joined yellow bananas launched forward from the sabre thrust apex.',
    material: 'Layered bright-gold curved fruit bodies bound at a dark-wood crown stem.',
    travel: 'Steady high-contrast curved cluster flying stem-trailing / tips-leading along aim vector.',
    contact: 'Splits cleanly on hero boundRadius or arena boundary.',
    result: 'Deals crisp impact burst and scatters short-lived peel shards without obscuring floor telegraphs.',
    coldTestVerdict: 'PASS',
  }),
  A03_BANANA_SCEPTRE: Object.freeze({
    ownerId: 'bananqueen',
    spriteKey: 'A03_BANANA_SCEPTRE',
    displayName: 'Sovereign Banana Sceptre Boomerang',
    originSocket: 'WEAPON_TIP_R',
    formation: 'Full-length ornate curved banana blade with jeweled pommel released from the royal cleave apex.',
    material: 'Polished gold-edged sabre curve with royal crimson/violet pommel gem and dark outline contrast.',
    travel: 'Sweeps outward blade-edge-first on a boomerang arc, visually rotating around its center of mass.',
    contact: 'Swept circle collision with per-pass hit marker so each target takes one clean cleave hit.',
    result: 'Returns cleanly toward Banana Queen right-hand socket on recall.',
    coldTestVerdict: 'PASS',
  }),
  A07_CROWN_0: Object.freeze({
    ownerId: 'bananqueen',
    spriteKey: 'A07_CROWN_0',
    displayName: 'Solar Banana Crown (Phase A)',
    originSocket: 'CROWN_APEX',
    formation: 'Regal five-spire golden crown forged from arched banana tines rising above her head on A07 commit.',
    material: 'Hammered royal gold ASCII filigree with deep ruby jewel accents and crisp dark outer rim.',
    travel: 'Glides steadily outward upright so all five crown spires remain instantly legible against black.',
    contact: 'Triggers an expanding avoid ring matched strictly to the simulation damage radius.',
    result: 'Pulses into A07_CROWN_1 shimmer state before dissipating cleanly.',
    coldTestVerdict: 'PASS',
  }),
  A07_CROWN_1: Object.freeze({
    ownerId: 'bananqueen',
    spriteKey: 'A07_CROWN_1',
    displayName: 'Solar Banana Crown (Phase B)',
    originSocket: 'CROWN_APEX',
    formation: 'Second alternating frame of the royal banana crown with energized crown tips.',
    material: 'High-contrast gilded yellow spires with bright ivory glint highlights and dark backing stroke.',
    travel: 'Alternates with A07_CROWN_0 at fixed cadence for clear royal silhouette motion.',
    contact: 'Exact swept circle contact against hero boundRadius.',
    result: 'Completes the Crown Decree volley with zero generic orb fallback.',
    coldTestVerdict: 'PASS',
  }),
});

/**
 * Evaluates whether WEAPON_TIP_R leads WEAPON_GRIP_R along the entity's facing vector.
 * Returns forwardLead (cells projected along facing direction) and pass boolean.
 */
export function evaluateWeaponEdgeLead(frameSockets, dir = 'E', minLeadCells = 12) {
  const grip = frameSockets?.WEAPON_GRIP_R?.cell;
  const tip = frameSockets?.WEAPON_TIP_R?.cell;
  const vec = DIRECTION_FORWARD_VECTORS[dir] || DIRECTION_FORWARD_VECTORS.E;
  if (!Array.isArray(grip) || !Array.isArray(tip)) {
    return { valid: false, pass: false, forwardLead: -999, dx: 0, dy: 0, reason: 'missing_weapon_sockets' };
  }
  const dx = Number(tip[0]) - Number(grip[0]);
  const dy = Number(tip[1]) - Number(grip[1]);
  const forwardLead = Number((dx * vec.x + dy * vec.y).toFixed(2));
  const length = Number(Math.hypot(dx, dy).toFixed(2));
  return {
    valid: true,
    pass: forwardLead >= minLeadCells,
    forwardLead,
    length,
    dx,
    dy,
    grip: [Number(grip[0]), Number(grip[1])],
    tip: [Number(tip[0]), Number(tip[1])],
    reason: forwardLead >= minLeadCells ? 'edge_leads' : 'hilt_leads_or_trailing',
  };
}
