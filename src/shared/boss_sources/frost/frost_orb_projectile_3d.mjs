/**
 * KIZUNA — Frost Sculpted 3D Faceted Carrier Orb Model (Family 2: A02 Frost Orb Shatter)
 *
 * Distinct heavy, pressurized, unstable carrier orb:
 *   - Outer rotating faceted crystalline shell plates
 *   - Visible deep sapphire internal core (readable with Glow OFF!)
 *   - Pressurized hairline fracture seams intensifying across travel
 *   - Restrained cold wake strictly behind the orb (-X)
 *   - Separate small-projectile profile for the 8 radial shatter shards
 *
 * Lifecycle 3D geometries authored here:
 *   1. buildOrbFormationMesh(stageIdx)   — 6 explicit stages:
 *        0: Frost Vapor Gathering (soft cloud only, no completed orb)
 *        1: Crystal Seed (small dense core + first local facets)
 *        2: Shell Growth (outer faceted shell expanding around core)
 *        3: Pressurization (imploding rings + denser core, Glow OFF readable)
 *        4: Pre-Release Cracks (hairline fracture marks on shell while attached)
 *        5: Release Ready (locked orb ready to detach as 1 entity)
 *   2. buildFrostOrbTravelMesh(phase, p) — Faceted rotating layered orb w/ pressure cracks & rear wake
 *   3. buildOrbContactMesh(phase)        — Heavy concussive shell compression before shatter
 *   4. buildOrbShatterImpactMesh(phase)  — Violent radial rupture into 8 angular shards
 *   5. buildOrbShatterShardMesh(phase)   — Separate small crystalline shard projectile (travel post-shatter)
 *   6. buildOrbResidueMesh(phase)        — Scattered radial ice chunks & fracture scores
 */

import * as THREE from 'three';
import { PROJECTILE_MATERIALS, PROJECTILE_SEMANTICS } from './frost_bolt_projectile_3d.mjs';

export { PROJECTILE_MATERIALS, PROJECTILE_SEMANTICS };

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
 * 1. A02 CARRIER ORB IN TRAVEL (Large faceted spherical shell + dark internal core + hairline cracks + rear wake)
 */
export function buildFrostOrbTravelMesh(phase = 0, pressure = 0.5) {
  const group = new THREE.Group();
  group.name = 'FROST_ORB_CARRIER_SHATTER';
  const a = phase * Math.PI * 2;
  const rotSlow = a * 0.22;
  const press = Math.max(0.15, Math.min(1.0, pressure));

  // Inner dense deep-sapphire core (majority structural dark-blue + restrained compressed eye center)
  const coreGeo = new THREE.IcosahedronGeometry(0.24, 0);
  const core = tagMesh(coreGeo, 'glacial_core', 'inner_core_spine', {
    baseColorHex: '#173ba8',
    shadowColorHex: '#071440',
    hiColorHex: '#3b82f6',
    emissiveBoost: 0.05
  });
  core.rotation.y = rotSlow * 0.5;
  group.add(core);

  // Restrained internal compressed eye inside core (<= minority area, never detached!)
  const eyeGeo = new THREE.OctahedronGeometry(0.115, 0);
  const eye = tagMesh(eyeGeo, 'volatile_cryo_vein', 'inner_core_spine', {
    emissiveBoost: 0.62 + press * 0.28
  });
  eye.rotation.z = rotSlow;
  group.add(eye);

  // Hairline pressurized cryo fracture seams between shell plates (grow as pressure rises!)
  const crackScale = 1.0 + press * 0.12;
  for (let i = 0; i < 3; i++) {
    const seamGeo = new THREE.TorusGeometry(0.275 * crackScale, 0.019 + press * 0.015, 4, 10);
    const seam = tagMesh(seamGeo, 'volatile_cryo_vein', 'inner_core_spine', {
      emissiveBoost: 0.45 + press * 0.45
    });
    seam.rotation.x = i * 1.05 + rotSlow * 0.35;
    seam.rotation.y = i * 0.72 - rotSlow * 0.25;
    group.add(seam);
  }

  // Outer rotating faceted ice shell plates (6 sculpted curved bevel plates forming an armored spherical cage)
  const plateDirs = [
    [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]
  ];
  const radius = 0.345 + press * 0.025;
  plateDirs.forEach((d, idx) => {
    const pGroup = new THREE.Group();
    const plateGeo = new THREE.CylinderGeometry(0.18, 0.23, 0.068, 6);
    const matId = idx % 3 === 0 ? 'faceted_ice_crystal' : (idx % 3 === 1 ? 'frost_edge_bevel' : 'rime_frost_crust');
    const plate = tagMesh(plateGeo, matId, 'faceted_blade', {
      emissiveBoost: idx % 2 === 0 ? 0.10 : 0.04
    });

    const v = new THREE.Vector3(d[0], d[1], d[2]).normalize();
    plate.position.copy(v).multiplyScalar(radius);
    plate.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);

    const spurGeo = new THREE.ConeGeometry(0.052, 0.135, 5);
    const spur = tagMesh(spurGeo, 'frost_edge_bevel', 'spear_tip', { emissiveBoost: 0.16 });
    spur.position.copy(v).multiplyScalar(radius + 0.064);
    spur.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);

    pGroup.add(plate);
    pGroup.add(spur);
    pGroup.rotation.z = rotSlow * (idx % 2 === 0 ? 1 : -1) * 0.5;
    pGroup.rotation.x = rotSlow * 0.28;
    group.add(pGroup);
  });

  // 8 Equatorial / Diagonal Structural Nodes foreshadowing the 8 shatter fracture vectors
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + rotSlow * 0.4;
    const zTilt = (i % 2 === 0 ? 1 : -1) * 0.12;
    const nodeGeo = new THREE.OctahedronGeometry(0.062, 0);
    nodeGeo.scale(1.2, 0.85, 0.85);
    const matId = i % 2 === 0 ? 'silver_collar_filigree' : 'faceted_ice_crystal';
    const semId = i % 2 === 0 ? 'arcane_collar' : 'dorsal_fin';
    const nm = tagMesh(nodeGeo, matId, semId, { emissiveBoost: i % 2 === 0 ? 0.22 : 0.10 });
    nm.position.set(Math.cos(ang) * 0.415, Math.sin(ang) * 0.415, zTilt);
    nm.rotation.z = ang;
    group.add(nm);
  }

  // Broad but restrained cold rime wake strictly BEHIND orb (-X)
  const wakeSpecs = [
    { x: -0.52, y:  0.19, s: 0.062, mat: 'rime_frost_crust' },
    { x: -0.55, y:  0.00, s: 0.072, mat: 'faceted_ice_crystal' },
    { x: -0.52, y: -0.19, s: 0.060, mat: 'rime_frost_crust' },
    { x: -0.66, y:  0.09, s: 0.044, mat: 'glacial_core' },
    { x: -0.68, y: -0.10, s: 0.042, mat: 'glacial_core' }
  ];
  wakeSpecs.forEach((w, i) => {
    const wg = new THREE.OctahedronGeometry(w.s, 0);
    wg.scale(1.35, 0.72, 0.72);
    const wm = tagMesh(wg, w.mat, 'wake_crystals', { emissiveBoost: 0.08 });
    wm.position.set(w.x, w.y + Math.sin(a + i) * 0.02, 0);
    group.add(wm);
  });

  return group;
}

/**
 * 2. A02 6-STAGE FORMATION MESH (Matches Section 7 exact stage hierarchy)
 *    stageIdx:
 *      0 = STAGE 1: FROST VAPOR GATHERING (no completed orb!)
 *      1 = STAGE 2: CRYSTAL SEED (small dense core + first local facets)
 *      2 = STAGE 3: SHELL GROWTH (outer faceted shell expanding around core)
 *      3 = STAGE 4: PRESSURIZATION (rings/facets compress inward; glow off readable)
 *      4 = STAGE 5: PRE-RELEASE CRACKS (subtle fracture lines appear while attached)
 *      5 = STAGE 6: RELEASE LOCKED (complete orb ready to detach cleanly)
 */
export function buildOrbFormationMesh(stageIdx = 2) {
  const group = new THREE.Group();
  group.name = `FROST_ORB_FORMATION_STAGE_${stageIdx + 1}`;

  if (stageIdx === 0) {
    // STAGE 1 — FROST VAPOR GATHERING: Soft converging frost wisps/particles only, zero orb!
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const r = 0.28 + (i % 3) * 0.14;
      const vg = new THREE.OctahedronGeometry(0.042 + (i % 2) * 0.014, 0);
      const vm = tagMesh(vg, i % 3 === 0 ? 'faceted_ice_crystal' : 'rime_frost_crust', 'wake_crystals', {
        emissiveBoost: i % 4 === 0 ? 0.25 : 0.06
      });
      vm.position.set(Math.cos(ang) * r, Math.sin(ang) * r * 0.85, ((i % 3) - 1) * 0.06);
      vm.rotation.z = ang;
      group.add(vm);
    }
    return group;
  }

  if (stageIdx === 1) {
    // STAGE 2 — CRYSTAL SEED: Small dense sapphire core + 4 nascent local facets
    const seedGeo = new THREE.IcosahedronGeometry(0.13, 0);
    group.add(tagMesh(seedGeo, 'glacial_core', 'inner_core_spine', { emissiveBoost: 0.22 }));
    const innerGeo = new THREE.OctahedronGeometry(0.075, 0);
    group.add(tagMesh(innerGeo, 'volatile_cryo_vein', 'inner_core_spine', { emissiveBoost: 0.55 }));
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + 0.35;
      const fg = new THREE.ConeGeometry(0.048, 0.13, 5);
      const fm = tagMesh(fg, 'faceted_ice_crystal', 'faceted_blade', { emissiveBoost: 0.12 });
      fm.position.set(Math.cos(ang) * 0.22, Math.sin(ang) * 0.22, 0);
      fm.rotation.z = ang + Math.PI / 2;
      group.add(fm);
    }
    return group;
  }

  if (stageIdx === 2) {
    // STAGE 3 — SHELL GROWTH: Expanding faceted shell plates + imploding frost ring
    const coreGeo = new THREE.IcosahedronGeometry(0.19, 0);
    group.add(tagMesh(coreGeo, 'glacial_core', 'inner_core_spine', { emissiveBoost: 0.15 }));
    const ringGeo = new THREE.TorusGeometry(0.42, 0.025, 5, 10);
    const rm = tagMesh(ringGeo, 'faceted_ice_crystal', 'faceted_blade', { emissiveBoost: 0.25 });
    rm.rotation.x = 0.65;
    group.add(rm);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const pg = new THREE.CylinderGeometry(0.12, 0.16, 0.055, 6);
      const pm = tagMesh(pg, i % 2 === 0 ? 'faceted_ice_crystal' : 'frost_edge_bevel', 'dorsal_fin', { emissiveBoost: 0.12 });
      const v = new THREE.Vector3(Math.cos(ang), Math.sin(ang), 0);
      pm.position.copy(v).multiplyScalar(0.32);
      pm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
      group.add(pm);
    }
    return group;
  }

  if (stageIdx === 3) {
    // STAGE 4 — PRESSURIZATION: Inward ring compression + thicker shell + stronger internal core
    const coreGeo = new THREE.IcosahedronGeometry(0.22, 0);
    group.add(tagMesh(coreGeo, 'glacial_core', 'inner_core_spine', { emissiveBoost: 0.12 }));
    const eyeGeo = new THREE.OctahedronGeometry(0.11, 0);
    group.add(tagMesh(eyeGeo, 'volatile_cryo_vein', 'inner_core_spine', { emissiveBoost: 0.65 }));
    const ring1 = tagMesh(new THREE.TorusGeometry(0.34, 0.024, 5, 10), 'silver_collar_filigree', 'arcane_collar', { emissiveBoost: 0.25 });
    ring1.rotation.x = 0.85;
    group.add(ring1);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.18;
      const pg = new THREE.CylinderGeometry(0.15, 0.19, 0.06, 6);
      const pm = tagMesh(pg, i % 3 === 0 ? 'rime_frost_crust' : 'faceted_ice_crystal', 'faceted_blade', { emissiveBoost: 0.1 });
      const v = new THREE.Vector3(Math.cos(ang), Math.sin(ang), (i % 2 ? 0.2 : -0.2)).normalize();
      pm.position.copy(v).multiplyScalar(0.31);
      pm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
      group.add(pm);
    }
    return group;
  }

  // STAGE 5 (stageIdx === 4: Pre-Release Cracks) & STAGE 6 (stageIdx === 5: Release Ready)
  const pressure = stageIdx === 4 ? 0.45 : 0.72;
  const fullOrb = buildFrostOrbTravelMesh(stageIdx * 0.12, pressure);
  // Strip trailing wake while still cradled at STAFF_TIP/cradle before detach
  const filtered = new THREE.Group();
  filtered.name = group.name;
  for (const ch of [...fullOrb.children]) {
    if (ch.userData?.semanticId === 'wake_crystals') continue;
    filtered.add(ch);
  }
  return filtered;
}

/**
 * 3. A02 CONCUSSIVE SHELL COMPRESSION CONTACT (Before rupture)
 */
export function buildOrbContactMesh(phase = 0.5) {
  const t = Math.max(0.1, Math.min(1.0, phase));
  const group = new THREE.Group();
  group.name = 'FROST_ORB_CONTACT';

  const coreGeo = new THREE.IcosahedronGeometry(0.26, 0);
  coreGeo.scale(0.76, 1.24, 0.95);
  group.add(tagMesh(coreGeo, 'volatile_cryo_vein', 'inner_core_spine', { emissiveBoost: 0.82 }));

  for (const sgn of [-1, 1]) {
    const shellGeo = new THREE.CylinderGeometry(0.22, 0.26, 0.10, 6);
    const shell = tagMesh(shellGeo, 'faceted_ice_crystal', 'faceted_blade', { emissiveBoost: 0.18 });
    shell.position.set(-0.04, sgn * (0.24 + t * 0.08), 0);
    shell.rotation.z = sgn * (0.35 + t * 0.25);
    group.add(shell);
  }

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const ng = new THREE.ConeGeometry(0.042, 0.22 + t * 0.12, 5);
    const nm = tagMesh(ng, i % 2 === 0 ? 'frost_edge_bevel' : 'glacial_core', 'wake_crystals', { emissiveBoost: 0.30 });
    nm.position.set(Math.cos(ang) * (0.24 + t * 0.12), Math.sin(ang) * (0.28 + t * 0.14), 0);
    nm.rotation.z = ang - Math.PI / 2;
    group.add(nm);
  }

  return group;
}

/**
 * 4. A02 VIOLENT RADIAL SHATTER IMPACT (8 distinct sculpted angular shards blasting outward!)
 */
export function buildOrbShatterImpactMesh(phase = 0.5) {
  const t = Math.max(0.05, Math.min(1.0, phase));
  const group = new THREE.Group();
  group.name = 'FROST_ORB_SHATTER_IMPACT';

  const shockGeo = new THREE.TorusGeometry(0.20 + t * 0.50, Math.max(0.02, 0.052 * (1 - t * 0.55)), 5, 12);
  group.add(tagMesh(shockGeo, 'glacial_core', 'faceted_blade', { emissiveBoost: 0.30 }));

  if (t < 0.65) {
    const burstGeo = new THREE.OctahedronGeometry(0.22 * (1 - t * 0.7), 0);
    group.add(tagMesh(burstGeo, 'volatile_cryo_vein', 'inner_core_spine', { emissiveBoost: 0.85 }));
  }

  const mats = ['faceted_ice_crystal', 'frost_edge_bevel', 'glacial_core', 'silver_collar_filigree'];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const dist = 0.18 + t * 0.58;
    const sg = new THREE.ConeGeometry(0.068, 0.28 * (1 - t * 0.2), 5);
    const sm = tagMesh(sg, mats[i % mats.length], i % 2 === 0 ? 'spear_tip' : 'wake_crystals', { emissiveBoost: 0.20 });
    sm.position.set(Math.cos(ang) * dist, Math.sin(ang) * dist * 0.88, ((i % 2) ? 0.04 : -0.04));
    sm.rotation.z = ang - Math.PI / 2;
    group.add(sm);
  }

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const dist = 0.14 + t * 0.38;
    const cg = new THREE.OctahedronGeometry(0.055, 0);
    const cm = tagMesh(cg, 'rime_frost_crust', 'wake_crystals', { emissiveBoost: 0.05 });
    cm.position.set(Math.cos(ang) * dist, Math.sin(ang) * dist * 0.88, 0);
    cm.rotation.set(t * 2.2, ang, t * 1.6);
    group.add(cm);
  }

  return group;
}

/**
 * 5. SEPARATE SMALL-PROJECTILE SHARD PROFILE (Released radial shard post-shatter!)
 */
export function buildOrbShatterShardMesh(phase = 0) {
  const group = new THREE.Group();
  group.name = 'FROST_ORB_SHATTER_SHARD';
  const a = phase * Math.PI * 2;

  const tipGeo = new THREE.ConeGeometry(0.14, 0.48, 5);
  tipGeo.rotateZ(-Math.PI / 2);
  const tip = tagMesh(tipGeo, 'frost_edge_bevel', 'spear_tip', { emissiveBoost: 0.22 });
  tip.position.set(0.14, 0, 0);
  group.add(tip);

  const bodyGeo = new THREE.OctahedronGeometry(0.16, 0);
  bodyGeo.scale(1.6, 0.72, 0.72);
  const body = tagMesh(bodyGeo, 'glacial_core', 'faceted_blade', { emissiveBoost: 0.10 });
  body.position.set(-0.08, 0, 0);
  body.rotation.x = a * 0.5;
  group.add(body);

  const finGeo = new THREE.OctahedronGeometry(0.09, 0);
  finGeo.scale(1.4, 0.45, 0.45);
  const fin = tagMesh(finGeo, 'faceted_ice_crystal', 'dorsal_fin', { emissiveBoost: 0.14 });
  fin.position.set(-0.18, 0.11, 0);
  fin.rotation.z = 0.35;
  group.add(fin);

  return group;
}

/**
 * 6. A02 SCATTERED SHATTER RESIDUE (8 radial crystal chunks & fracture score marks)
 */
export function buildOrbResidueMesh(phase = 0.25) {
  const remain = Math.max(0.2, 1.0 - phase * 0.75);
  const group = new THREE.Group();
  group.name = 'FROST_ORB_SHATTER_RESIDUE';

  const discGeo = new THREE.CylinderGeometry(0.46 * remain, 0.52 * remain, 0.035 * remain, 8);
  const disc = tagMesh(discGeo, 'rime_frost_crust', 'wake_crystals');
  disc.position.set(0, -0.14, 0);
  group.add(disc);

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const dist = 0.26 + (i % 2) * 0.12;
    const cg = new THREE.ConeGeometry(0.05 * remain, (0.16 + (i % 3) * 0.06) * remain, 5);
    const cm = tagMesh(cg, i % 2 === 0 ? 'faceted_ice_crystal' : 'glacial_core', 'wake_crystals', { emissiveBoost: 0.08 });
    cm.position.set(Math.cos(ang) * dist, -0.11, Math.sin(ang) * dist * 0.45);
    cm.rotation.z = Math.cos(ang) * -0.45;
    group.add(cm);
  }

  return group;
}
