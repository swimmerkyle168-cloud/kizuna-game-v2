/**
 * KIZUNA — Frost Sculpted 3D Crystalline Projectile Model (Family 1: Single Linear Projectile)
 *
 * Replaces generic 32x32 orbs/wedges/diamonds/glow-dots with a true multi-part,
 * multi-material sculpted 3D crystalline lance matching Frost's approved Ice Maiden
 * character standard (owner: Frost — NOT reassigned to Crystal Warden).
 *
 * Lifecycle 3D geometries authored here:
 *   1. buildFormationCrystal(progress)   — Proto-crystal nucleation at STAFF_TIP
 *   2. buildFrostBoltLance(phase)        — 12-part sculpted crystalline lance + wake splinters
 *   3. buildSlowingContactMesh(phase)    — Material-specific slowing frost clamp & fracture lattice
 *   4. buildCrystallineImpactMesh(phase) — Faceted radial ice shard shatter burst (readable Glow OFF!)
 *   5. buildRimeResidueMesh(phase)       — Short-lived ground/surface rime crystal lattice & sublimation
 */

import * as THREE from 'three';

export const PROJECTILE_MATERIALS = {
  glacial_core: {
    id: 1, label: 'Deep Glacial Sapphire Core',
    baseHex: '#1d4ed8', shadowHex: '#0b1c52', hiHex: '#60a5fa',
    idColor: '#2563eb', glyphBank: [':', '|', '%', '#', '@']
  },
  faceted_ice_crystal: {
    id: 2, label: 'Faceted Glacier Ice Crystal',
    baseHex: '#38bdf8', shadowHex: '#124e6b', hiHex: '#bae6fd',
    idColor: '#06b6d4', glyphBank: ['/', '\\', '^', '*', '#']
  },
  frost_edge_bevel: {
    id: 3, label: 'Razor Frost Edge Bevel',
    baseHex: '#cbd5e1', shadowHex: '#475569', hiHex: '#f8fafc',
    idColor: '#e2e8f0', glyphBank: ['-', '=', '+', '*', '#']
  },
  silver_collar_filigree: {
    id: 4, label: 'Ornate Gold-Silver Staff Collar',
    baseHex: '#d97706', shadowHex: '#6b340a', hiHex: '#fde047',
    idColor: '#f59e0b', glyphBank: ['=', '+', '#', '*', '@']
  },
  rime_frost_crust: {
    id: 5, label: 'Dark Permafrost Rime Crust',
    baseHex: '#475569', shadowHex: '#172033', hiHex: '#94a3b8',
    idColor: '#64748b', glyphBank: ['_', '-', ':', '%', '#']
  },
  volatile_cryo_vein: {
    id: 6, label: 'Pressurized Cryo Conduit Vein',
    baseHex: '#22d3ee', shadowHex: '#0e7490', hiHex: '#ffffff',
    idColor: '#67e8f9', glyphBank: [':', '+', '*', '@', '#']
  }
};

export const PROJECTILE_SEMANTICS = {
  spear_tip:        { id: 1, color: '#f43f5e', label: 'Faceted Spearhead Tip' },
  faceted_blade:    { id: 2, color: '#38bdf8', label: 'Beveled Crystal Lance Body' },
  inner_core_spine: { id: 3, color: '#3b82f6', label: 'Deep Sapphire Core Spine' },
  arcane_collar:    { id: 4, color: '#facc15', label: 'Gold-Silver Binding Collar' },
  dorsal_fin:       { id: 5, color: '#a855f7', label: 'Dorsal Glacier Wing Fin' },
  ventral_fin:      { id: 6, color: '#ec4899', label: 'Ventral Stabilizer Fin' },
  trailing_shards:  { id: 7, color: '#10b981', label: 'Rear Crystal Stabilizer Spikes' },
  wake_crystals:    { id: 8, color: '#f97316', label: 'Detached Wake Splinters / Residue' }
};

function tagMesh(geo, materialId, semanticId, overrides = {}) {
  const mSpec = PROJECTILE_MATERIALS[materialId] || PROJECTILE_MATERIALS.faceted_ice_crystal;
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(overrides.baseColorHex || mSpec.baseHex),
    roughness: materialId === 'silver_collar_filigree' ? 0.25 : (materialId === 'rime_frost_crust' ? 0.78 : 0.18),
    metalness: materialId === 'silver_collar_filigree' ? 0.85 : 0.12,
    flatShading: true
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData = {
    materialId,
    semanticId,
    baseColorHex: overrides.baseColorHex || mSpec.baseHex,
    shadowColorHex: overrides.shadowColorHex || mSpec.shadowHex,
    hiColorHex: overrides.hiColorHex || mSpec.hiHex,
    emissiveBoost: overrides.emissiveBoost || 0
  };
  return mesh;
}

/**
 * Helper: Sculpted extruded fin / shard blade with crisp beveled edges (+X forward, Y vertical, Z thickness)
 */
function createBeveledShardGeo(points2D, depth = 0.06, bevel = 0.025) {
  const shape = new THREE.Shape();
  shape.moveTo(points2D[0][0], points2D[0][1]);
  for (let i = 1; i < points2D.length; i++) shape.lineTo(points2D[i][0], points2D[i][1]);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 1. MAIN SCULPTED 12-PART CRYSTALLINE FROST BOLT LANCE
 *    Oriented along +X (nose at +0.72, rear crystal tail at -0.78, fin span Y in [-0.30, +0.34]).
 */
export function buildFrostBoltLance(phase = 0) {
  const group = new THREE.Group();
  group.name = 'FROST_BOLT_CRYSTALLINE_LANCE';
  const a = phase * Math.PI * 2;
  const pulse = Math.sin(a);
  const cosA = Math.cos(a);

  // Part 1: Multi-faceted hexagonal diamond spearhead tip (+0.28 -> +0.76)
  const tipGeo = new THREE.ConeGeometry(0.115, 0.50, 6);
  tipGeo.rotateZ(-Math.PI / 2);
  tipGeo.scale(1.0, 1.08, 0.72);
  const tipMesh = tagMesh(tipGeo, 'frost_edge_bevel', 'spear_tip', {
    baseColorHex: '#bae6fd', shadowColorHex: '#0369a1', hiHex: '#ffffff', hiColorHex: '#ffffff', emissiveBoost: 0.25
  });
  tipMesh.position.set(0.50, 0, 0);
  group.add(tipMesh);

  // Part 2: Upper & lower razor bevel ridges flanking the spearhead
  const ridgeUpperGeo = createBeveledShardGeo([[0.08, 0.04], [0.58, 0.02], [0.22, 0.145], [0.02, 0.105]], 0.045, 0.018);
  group.add(tagMesh(ridgeUpperGeo, 'faceted_ice_crystal', 'faceted_blade'));

  const ridgeLowerGeo = createBeveledShardGeo([[0.08, -0.04], [0.58, -0.02], [0.22, -0.145], [0.02, -0.105]], 0.045, 0.018);
  group.add(tagMesh(ridgeLowerGeo, 'faceted_ice_crystal', 'faceted_blade'));

  // Part 3: Deep Glacial Sapphire Inner Core Spine (dark-detail heart visible with Glow OFF!)
  const spineGeo = new THREE.CylinderGeometry(0.088, 0.072, 0.78, 6);
  spineGeo.rotateZ(-Math.PI / 2);
  spineGeo.scale(1.0, 1.0, 0.78);
  const spineMesh = tagMesh(spineGeo, 'glacial_core', 'inner_core_spine');
  spineMesh.position.set(-0.08, 0, 0);
  group.add(spineMesh);

  // Part 4: Pressurized Internal Cryo Conduit Vein (subtle animated harmonic facets along spine)
  const veinGeo = new THREE.OctahedronGeometry(0.072, 0);
  veinGeo.scale(3.6, 0.56, 0.92);
  const veinMesh = tagMesh(veinGeo, 'volatile_cryo_vein', 'inner_core_spine', { emissiveBoost: 0.95 });
  veinMesh.position.set(0.08, 0, 0.055);
  veinMesh.rotation.x = pulse * 0.22;
  group.add(veinMesh);

  // Part 5: Ornate Gold-Silver Arcane Binding Collar + Twin Crown Prongs (echoes Frost's blue/gold staff!)
  const collarRingGeo = new THREE.TorusGeometry(0.115, 0.028, 6, 8);
  collarRingGeo.rotateY(Math.PI / 2);
  const collarRing = tagMesh(collarRingGeo, 'silver_collar_filigree', 'arcane_collar');
  collarRing.position.set(0.04, 0, 0);
  group.add(collarRing);

  const collarBackGeo = new THREE.CylinderGeometry(0.11, 0.125, 0.12, 6);
  collarBackGeo.rotateZ(-Math.PI / 2);
  const collarBack = tagMesh(collarBackGeo, 'rime_frost_crust', 'arcane_collar');
  collarBack.position.set(-0.04, 0, 0);
  group.add(collarBack);

  const prongTopGeo = createBeveledShardGeo([[-0.03, 0.08], [0.18, 0.14], [0.06, 0.205], [-0.08, 0.135]], 0.036, 0.012);
  group.add(tagMesh(prongTopGeo, 'silver_collar_filigree', 'arcane_collar'));
  const prongBotGeo = createBeveledShardGeo([[-0.03, -0.08], [0.18, -0.14], [0.06, -0.205], [-0.08, -0.135]], 0.036, 0.012);
  group.add(tagMesh(prongBotGeo, 'silver_collar_filigree', 'arcane_collar'));

  // Part 6: Swept Dorsal Glacier Wing Fin (primary silhouette differentiator — NOT a generic diamond!)
  const dorsalMainGeo = createBeveledShardGeo([
    [-0.02, 0.10], [0.16, 0.15], [-0.14, 0.34], [-0.42, 0.28], [-0.26, 0.14], [-0.46, 0.19], [-0.34, 0.08]
  ], 0.035, 0.014);
  const dorsalFin = tagMesh(dorsalMainGeo, 'faceted_ice_crystal', 'dorsal_fin');
  dorsalFin.rotation.z = pulse * 0.03;
  group.add(dorsalFin);

  // Dark permafrost sub-rib inside dorsal fin for internal material separation
  const dorsalRibGeo = createBeveledShardGeo([
    [-0.06, 0.10], [-0.16, 0.25], [-0.30, 0.20], [-0.22, 0.09]
  ], 0.048, 0.010);
  group.add(tagMesh(dorsalRibGeo, 'glacial_core', 'dorsal_fin'));

  // Part 7: Counter-Swept Ventral Stabilizer Fin (asymmetric balance!)
  const ventralMainGeo = createBeveledShardGeo([
    [0.00, -0.10], [0.14, -0.14], [-0.16, -0.31], [-0.40, -0.25], [-0.24, -0.13], [-0.44, -0.16], [-0.32, -0.08]
  ], 0.035, 0.014);
  const ventralFin = tagMesh(ventralMainGeo, 'faceted_ice_crystal', 'ventral_fin');
  ventralFin.rotation.z = -pulse * 0.03;
  group.add(ventralFin);

  const ventralRibGeo = createBeveledShardGeo([
    [-0.06, -0.10], [-0.16, -0.23], [-0.28, -0.18], [-0.20, -0.09]
  ], 0.048, 0.010);
  group.add(tagMesh(ventralRibGeo, 'glacial_core', 'ventral_fin'));

  // Part 8: Rear Crystal Stabilizer Spikes (tapered faceted tail)
  const tailCenterGeo = new THREE.ConeGeometry(0.075, 0.42, 6);
  tailCenterGeo.rotateZ(Math.PI / 2);
  const tailCenter = tagMesh(tailCenterGeo, 'rime_frost_crust', 'trailing_shards');
  tailCenter.position.set(-0.56, 0, 0);
  group.add(tailCenter);

  // Part 9–12: Detached Orbiting / Trailing Wake Ice Splinters (animate smoothly across travel cycle!)
  const wakeSpecs = [
    { x: -0.62, y:  0.17 + pulse * 0.03, s: 0.11, rot:  0.18, mat: 'frost_edge_bevel' },
    { x: -0.66, y: -0.16 - pulse * 0.03, s: 0.10, rot: -0.18, mat: 'faceted_ice_crystal' },
    { x: -0.82, y:  0.05 + cosA * 0.025, s: 0.085, rot: 0.06, mat: 'volatile_cryo_vein' },
    { x: -0.88, y: -0.08 - cosA * 0.025, s: 0.075, rot: -0.08, mat: 'glacial_core' }
  ];
  for (const ws of wakeSpecs) {
    const sg = new THREE.OctahedronGeometry(ws.s, 0);
    sg.scale(1.9, 0.55, 0.65);
    const sm = tagMesh(sg, ws.mat, 'wake_crystals', { emissiveBoost: ws.mat === 'volatile_cryo_vein' ? 0.65 : 0.1 });
    sm.position.set(ws.x, ws.y, 0);
    sm.rotation.z = ws.rot;
    group.add(sm);
  }

  return group;
}

/**
 * 2. PROGRESSIVE FORMATION CRYSTAL (Nucleating directly at STAFF_TIP during 2.0s Formation -> Load Peak -> Aim Lock)
 */
export function buildFormationCrystal(progress = 0.5) {
  const t = Math.max(0.05, Math.min(1.0, progress));
  const group = new THREE.Group();
  group.name = 'FROST_BOLT_FORMATION';

  // Core seed forms first (t >= 0.05)
  const seedGeo = new THREE.OctahedronGeometry(0.11 * (0.5 + 0.5 * t), 0);
  seedGeo.scale(1.4 + t * 0.8, 0.85, 0.85);
  group.add(tagMesh(seedGeo, 'volatile_cryo_vein', 'inner_core_spine', { emissiveBoost: 0.9 }));

  // Converging crystal needles draw inward toward STAFF_TIP as formation locks (t >= 0.25)
  const spread = (1 - t) * 0.42;
  const needleCount = 6;
  for (let i = 0; i < needleCount; i++) {
    const ang = (i / needleCount) * Math.PI * 2 + (1 - t) * 0.8;
    const ng = new THREE.ConeGeometry(0.036 + t * 0.02, 0.22 + t * 0.14, 5);
    ng.rotateZ(-Math.PI / 2);
    const nm = tagMesh(ng, i % 2 === 0 ? 'faceted_ice_crystal' : 'glacial_core', i < 3 ? 'dorsal_fin' : 'ventral_fin');
    nm.position.set(Math.cos(ang) * spread * 0.65 + t * 0.14, Math.sin(ang) * (0.12 + spread), 0);
    nm.rotation.z = Math.atan2(-nm.position.y, 0.35 - nm.position.x) * (1 - t * 0.7);
    group.add(nm);
  }

  // Arcane gold/silver collar snaps into place at Load Peak / Aim Lock (t >= 0.55)
  if (t >= 0.55) {
    const ct = (t - 0.55) / 0.45;
    const ringGeo = new THREE.TorusGeometry(0.115 * (1.3 - 0.3 * ct), 0.026, 6, 8);
    ringGeo.rotateY(Math.PI / 2);
    const ring = tagMesh(ringGeo, 'silver_collar_filigree', 'arcane_collar');
    ring.position.set(0.02, 0, 0);
    group.add(ring);

    // Spear tip crystallizes forward just before Release!
    const tipGeo = new THREE.ConeGeometry(0.095 * ct, 0.40 * ct, 6);
    tipGeo.rotateZ(-Math.PI / 2);
    const tip = tagMesh(tipGeo, 'frost_edge_bevel', 'spear_tip', { emissiveBoost: 0.4 * ct });
    tip.position.set(0.22 + 0.18 * ct, 0, 0);
    group.add(tip);
  }

  return group;
}

/**
 * 3. MATERIAL-SPECIFIC SLOWING CONTACT MESH (Crystalline ice needles gripping target & flash-freeze fracture web)
 */
export function buildSlowingContactMesh(phase = 0.5) {
  const group = new THREE.Group();
  group.name = 'FROST_BOLT_SLOWING_CONTACT';
  const t = Math.max(0.1, Math.min(1.0, phase));

  // Compressed spearhead biting into target plane at x = +0.25
  const noseGeo = new THREE.ConeGeometry(0.11, 0.38, 6);
  noseGeo.rotateZ(-Math.PI / 2);
  const nose = tagMesh(noseGeo, 'frost_edge_bevel', 'spear_tip', { emissiveBoost: 0.75 });
  nose.position.set(0.06, 0, 0);
  group.add(nose);

  // Target contact flash-freeze crystalline ring + jagged slowing ice claws gripping target surface!
  const gripCount = 8;
  for (let i = 0; i < gripCount; i++) {
    const ang = (i / gripCount) * Math.PI * 2;
    const len = (0.24 + (i % 2) * 0.14) * (0.65 + 0.45 * t);
    const clawGeo = new THREE.ConeGeometry(0.042, len, 5);
    const matId = i % 3 === 0 ? 'glacial_core' : (i % 3 === 1 ? 'faceted_ice_crystal' : 'frost_edge_bevel');
    const claw = tagMesh(clawGeo, matId, 'wake_crystals', { emissiveBoost: i % 3 === 2 ? 0.55 : 0.15 });
    claw.position.set(0.24 - Math.abs(Math.cos(ang)) * 0.06, Math.sin(ang) * len * 0.55, Math.cos(ang) * 0.08);
    claw.rotation.z = ang - Math.PI / 2;
    group.add(claw);
  }

  // Pressurized fracture core on contact point
  const coreGeo = new THREE.IcosahedronGeometry(0.14 * (0.7 + 0.4 * t), 0);
  coreGeo.scale(0.65, 1.35, 0.9);
  const core = tagMesh(coreGeo, 'volatile_cryo_vein', 'inner_core_spine', { emissiveBoost: 1.0 });
  core.position.set(0.22, 0, 0);
  group.add(core);

  return group;
}

/**
 * 4. MATERIAL-SPECIFIC CRYSTALLINE IMPACT SHATTER BURST (12 faceted 3D ice shards + dark/bright cleavage facets!)
 */
export function buildCrystallineImpactMesh(phase = 0.5) {
  const group = new THREE.Group();
  group.name = 'FROST_BOLT_CRYSTALLINE_IMPACT';
  const t = Math.max(0.05, Math.min(1.0, phase));

  // Fracturing inner sapphire-and-cryo starburst
  if (t < 0.78) {
    const coreGeo = new THREE.OctahedronGeometry(0.22 * (1 - t * 0.65), 0);
    const core = tagMesh(coreGeo, 'volatile_cryo_vein', 'inner_core_spine', { emissiveBoost: 0.95 * (1 - t * 0.5) });
    group.add(core);
  }

  // Faceted hexagonal slowing frost ring expanding outward
  const ringGeo = new THREE.TorusGeometry(0.22 + t * 0.44, Math.max(0.015, 0.048 * (1 - t * 0.55)), 5, 8);
  const ring = tagMesh(ringGeo, 'glacial_core', 'faceted_blade', { emissiveBoost: 0.25 });
  ring.rotation.y = 0.35;
  group.add(ring);

  // 12 Sculpted 3D crystalline shards exploding radially with dark permafrost + sapphire + frost bevel variety!
  const matCycle = ['faceted_ice_crystal', 'glacial_core', 'frost_edge_bevel', 'rime_frost_crust', 'silver_collar_filigree', 'volatile_cryo_vein'];
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2 + (i % 2) * 0.14;
    const dist = (0.14 + t * (0.48 + (i % 3) * 0.14));
    const shardLen = (0.18 + (i % 3) * 0.08) * (1 - t * 0.28);
    const sg = new THREE.ConeGeometry(0.042 + (i % 2) * 0.016, shardLen, 5);
    const matId = matCycle[i % matCycle.length];
    const semId = i % 2 === 0 ? 'faceted_blade' : 'wake_crystals';
    const sm = tagMesh(sg, matId, semId, { emissiveBoost: matId === 'volatile_cryo_vein' ? 0.8 : 0.12 });
    sm.position.set(Math.cos(ang) * dist, Math.sin(ang) * dist * 0.92, ((i % 3) - 1) * 0.06);
    sm.rotation.z = ang - Math.PI / 2 + t * 0.35 * (i % 2 === 0 ? 1 : -1);
    group.add(sm);
  }

  return group;
}

/**
 * 5. SHORT-LIVED RIME RESIDUE & SUBLIMATION (Jagged permafrost crystal clusters & frost crust fading over 4 frames)
 */
export function buildRimeResidueMesh(phase = 0.25) {
  const group = new THREE.Group();
  group.name = 'FROST_BOLT_RIME_RESIDUE';
  const remain = Math.max(0.18, 1.0 - phase * 0.78);

  // Low dark permafrost rime crust plate on floor/impact zone
  const plateGeo = new THREE.CylinderGeometry(0.54 * (0.85 + 0.15 * remain), 0.62 * (0.85 + 0.15 * remain), 0.04 * remain, 8);
  const plate = tagMesh(plateGeo, 'rime_frost_crust', 'wake_crystals');
  plate.position.set(0, -0.18, 0);
  group.add(plate);

  // Inner royal-blue glacial glaze patch
  const glazeGeo = new THREE.CylinderGeometry(0.36 * remain, 0.42 * remain, 0.05 * remain, 7);
  const glaze = tagMesh(glazeGeo, 'glacial_core', 'inner_core_spine');
  glaze.position.set(0, -0.165, 0);
  group.add(glaze);

  // 7 Jagged miniature rime frost spires protruding up from the crust (sublimating shorter each frame!)
  const spireSpecs = [
    { x: -0.34, z:  0.06, h: 0.26, r: 0.055, lean:  0.28, mat: 'faceted_ice_crystal' },
    { x: -0.16, z: -0.08, h: 0.36, r: 0.062, lean:  0.12, mat: 'frost_edge_bevel' },
    { x:  0.02, z:  0.04, h: 0.42, r: 0.068, lean: -0.05, mat: 'faceted_ice_crystal' },
    { x:  0.19, z: -0.05, h: 0.32, r: 0.058, lean: -0.18, mat: 'glacial_core' },
    { x:  0.35, z:  0.07, h: 0.22, r: 0.048, lean: -0.32, mat: 'frost_edge_bevel' },
    { x: -0.06, z:  0.14, h: 0.19, r: 0.044, lean:  0.08, mat: 'volatile_cryo_vein' },
    { x:  0.12, z:  0.12, h: 0.16, r: 0.040, lean: -0.14, mat: 'rime_frost_crust' }
  ];
  for (const sp of spireSpecs) {
    const sh = Math.max(0.05, sp.h * remain);
    const sg = new THREE.ConeGeometry(sp.r * (0.65 + 0.35 * remain), sh, 5);
    const sm = tagMesh(sg, sp.mat, 'wake_crystals', { emissiveBoost: sp.mat === 'volatile_cryo_vein' ? 0.55 * remain : 0.08 });
    sm.position.set(sp.x, -0.17 + sh * 0.5, sp.z);
    sm.rotation.z = sp.lean;
    group.add(sm);
  }

  return group;
}
