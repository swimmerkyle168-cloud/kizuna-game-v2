/**
 * KIZUNA STAGE-2 BESPOKE 3D REBUILD — WORST-DRIFT GROUP (PART 1 OF 2)
 *
 * Strictly concept-locked 1:1 to approved PNG / Contact Sheet references:
 *   1. pip          — Pip (Duo): Faceted Solar Prism Celestial Orb on native ORB_ENTITY rig, 3-pt golden crown, counter-rotating brass armillary gyro rings, 4 prism satellites, astral chain shackle (ZERO humanoid bones!)
 *   2. pop          — Pop (Duo): Faceted Lunar Eclipse Celestial Orb on native ORB_ENTITY rig, jagged shadow-flame crown, counter-tilted amethyst gyro rings + crescent shards, 4 eclipse satellites, astral chain shackle (ZERO humanoid bones!)
 *   3. bananqueen   — Banana Queen: Regal human monarch in pleated crimson-gold gown, long billowing blonde hair, 5-peak crown, curved golden banana scepter
 *   4. hollowwarden — Hollow Warden: Tall tattered asymmetric split wraith (bone-grey -X / bark-brown +X), hood + glowing eyes, iron amber lantern (+X), rusted sword (-X)
 *   5. gargantua    — Gargantua: Colossal craggy warm-sandstone boulder golem, dark mortar crevices, recessed ember chest fissure, studded belt & shredded loincloth, boulder fists & striding stone legs
 */
import * as THREE from 'three';
import {
  createHumanoidSkeleton,
  createOrbEntitySkeleton,
  captureRestPose,
  applyAnatomicalPose,
  applyOrbPose,
  makePartMesh,
  createTaperedLimbGeo,
  createUpwardLatheGeo,
  createCurvedPanelGeo,
  createExtrudedGeo,
  buildSculptedHeadParts
} from '../../kizuna_3d_skeletal_engine.mjs';
import {
  clampFrame,
  addSculptedHumanLimbs,
  applyCustom16FramePose
} from './stage2_pose_helpers.mjs';

/* ============================================================================
 * 1. PIP (DUO) — Faceted Solar Prism Celestial Orb (Native ORB_ENTITY Rig)
 * ============================================================================ */
const PIP_MATS = {
  orbCore:  { baseHex: '#f5d78e', shadowHex: '#7c4a12', hiHex: '#fffbeb', accentHex: '#fef3c7', bank: 'gold', detailPattern: 'filigree' },
  orbFacet: { baseHex: '#d99b26', shadowHex: '#5c3108', hiHex: '#fef08a', accentHex: '#ffffff', bank: 'armor', detailPattern: 'plate_ribs' },
  orbRim:   { baseHex: '#fde68a', shadowHex: '#92400e', hiHex: '#ffffff', bank: 'glow', emissive: true },
  faceDark: { baseHex: '#2e1f0e', shadowHex: '#120b04', hiHex: '#6b4a22', bank: 'dark' },
  crown:    { baseHex: '#eab308', shadowHex: '#713f12', hiHex: '#fef9c3', bank: 'gold' },
  brass:    { baseHex: '#b47a18', shadowHex: '#4f2f08', hiHex: '#fde68a', bank: 'metal', detailPattern: 'filigree' },
  wingCream:{ baseHex: '#f5ebd6', shadowHex: '#8d7654', hiHex: '#ffffff', accentHex: '#fef3c7', bank: 'wing', detailPattern: 'feathers' },
  chain:    { baseHex: '#d4af37', shadowHex: '#5c4112', hiHex: '#fef9c3', bank: 'metal' },
  stardust: { baseHex: '#fde047', shadowHex: '#ca8a04', hiHex: '#ffffff', bank: 'glow', emissive: true }
};

export function createPip3DRig() {
  const rig = createOrbEntitySkeleton({
    hoverY: 1.18,
    coreRadius: 0.42,
    innerRingR: 0.62,
    outerRingR: 0.80,
    satOrbitR: 0.96,
    satCount: 4
  });
  const { bones } = rig;

  // 1. Sculpted Solar Astrolabe Core (non-emissive faceted gold hull + filigree sun-mask brow/cheek plates + equatorial girdle)
  const coreFacet = makePartMesh(new THREE.IcosahedronGeometry(0.40, 1), PIP_MATS.orbCore, 'PIP_SOLAR_CORE');
  bones.core.add(coreFacet);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rib = makePartMesh(new THREE.BoxGeometry(0.044, 0.74, 0.068), PIP_MATS.orbFacet, `PIP_PRISM_RIB_${i}`);
    rib.position.set(Math.sin(a) * 0.37, 0, Math.cos(a) * 0.37);
    rib.rotation.y = a;
    bones.core.add(rib);
  }
  const eqGirdle = makePartMesh(new THREE.TorusGeometry(0.415, 0.036, 7, 20), PIP_MATS.brass, 'PIP_EQUATOR_GIRDLE');
  eqGirdle.rotation.x = Math.PI * 0.5;
  bones.core.add(eqGirdle);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.52;
    const stud = makePartMesh(new THREE.OctahedronGeometry(0.045, 0), PIP_MATS.crown, `PIP_GIRDLE_STUD_${i}`);
    stud.position.set(Math.sin(a) * 0.44, 0, Math.cos(a) * 0.44);
    bones.core.add(stud);
  }

  // Beveled Sun-Mask Filigree Brow & Cheek Crest Plates Framing the Face
  const browCrest = makePartMesh(
    createExtrudedGeo([[-0.24, 0.02], [-0.10, 0.12], [0, 0.16], [0.10, 0.12], [0.24, 0.02], [0.14, 0.0], [0, 0.05], [-0.14, 0.0]], 0.042, 0.008),
    PIP_MATS.brass, 'PIP_SUNMASK_BROW'
  );
  browCrest.position.set(0, 0.115, 0.355);
  bones.core.add(browCrest);

  // Crisp glowing inner halo framing the solar face
  const faceHalo = makePartMesh(new THREE.TorusGeometry(0.445, 0.022, 7, 24), PIP_MATS.orbRim, 'PIP_CORE_HALO');
  faceHalo.position.set(0, 0, -0.02);
  bones.core.add(faceHalo);

  // Mischievous squinting golden-astral eyes & curved smirk on +Z core face
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const eyeSquint = makePartMesh(new THREE.BoxGeometry(0.115, 0.036, 0.048), PIP_MATS.faceDark, `PIP_SQUINT_EYE_${side}`, { forceGlyph: '^' });
    eyeSquint.position.set(sgn * 0.135, 0.06, 0.388);
    eyeSquint.rotation.z = sgn * 0.28;
    bones.core.add(eyeSquint);

    const pupilDot = makePartMesh(new THREE.SphereGeometry(0.030, 6, 5), PIP_MATS.faceDark, `PIP_EYE_DOT_${side}`);
    pupilDot.position.set(sgn * 0.125, 0.036, 0.402);
    bones.core.add(pupilDot);

    const cheekPlate = makePartMesh(
      createExtrudedGeo([[0, -0.05], [sgn * 0.16, 0.02], [sgn * 0.12, -0.09], [sgn * 0.02, -0.10]], 0.032, 0.006),
      PIP_MATS.brass, `PIP_CHEEK_PLATE_${side}`
    );
    cheekPlate.position.set(sgn * 0.15, -0.02, 0.345);
    cheekPlate.rotation.y = -sgn * 0.38;
    bones.core.add(cheekPlate);
  }
  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.14, -0.05, 0.392),
    new THREE.Vector3(-0.06, -0.095, 0.416),
    new THREE.Vector3(0.06, -0.095, 0.416),
    new THREE.Vector3(0.14, -0.05, 0.392)
  ]);
  bones.core.add(makePartMesh(new THREE.TubeGeometry(smileCurve, 10, 0.020, 6, false), PIP_MATS.faceDark, 'PIP_SMILE'));

  // 2. Stepped Three-Point Solar Spire Crown mounted on crown_apex bone
  const crownBand = makePartMesh(new THREE.CylinderGeometry(0.18, 0.155, 0.085, 12), PIP_MATS.crown, 'PIP_CROWN_BAND');
  crownBand.position.set(0, 0.05, 0);
  bones.crown_apex.add(crownBand);
  const crownRim = makePartMesh(new THREE.TorusGeometry(0.185, 0.020, 6, 16), PIP_MATS.brass, 'PIP_CROWN_RIM');
  crownRim.rotation.x = Math.PI * 0.5;
  crownRim.position.set(0, 0.09, 0);
  bones.crown_apex.add(crownRim);
  for (let i = 0; i < 3; i++) {
    const ox = (i - 1) * 0.125;
    const h = i === 1 ? 0.24 : 0.175;
    const pt = makePartMesh(new THREE.ConeGeometry(0.048, h, 5), PIP_MATS.crown, `PIP_CROWN_PT_${i}`);
    pt.position.set(ox, 0.15 + (i === 1 ? 0.032 : 0), 0.02);
    pt.rotation.z = -ox * 1.4;
    bones.crown_apex.add(pt);
    const jewel = makePartMesh(new THREE.OctahedronGeometry(0.030, 0), PIP_MATS.stardust, `PIP_CROWN_ORB_${i}`);
    jewel.position.set(ox * 1.15, 0.26 + (i === 1 ? 0.05 : 0), 0.02);
    bones.crown_apex.add(jewel);
  }

  // 3. Counter-Rotating Gyroscopic Brass Armillary Rings + Layered Celestial Wing Pinion Fins
  const innerTorus = makePartMesh(new THREE.TorusGeometry(0.62, 0.034, 7, 28), PIP_MATS.brass, 'PIP_GYRO_INNER_RING');
  innerTorus.rotation.set(0.52, 0.34, 0.18);
  bones.inner_ring.add(innerTorus);
  for (let n = 0; n < 4; n++) {
    const a = (n / 4) * Math.PI * 2;
    const node = makePartMesh(new THREE.OctahedronGeometry(0.062, 0), PIP_MATS.stardust, `PIP_INNER_NODE_${n}`);
    node.position.set(Math.cos(a) * 0.62, Math.sin(a) * 0.26, Math.sin(a) * 0.52);
    bones.inner_ring.add(node);
  }

  const outerTorus = makePartMesh(new THREE.TorusGeometry(0.80, 0.028, 7, 32), PIP_MATS.orbFacet, 'PIP_GYRO_OUTER_RING');
  outerTorus.rotation.set(-0.46, -0.32, 0.44);
  bones.outer_ring.add(outerTorus);
  // Layered Feathery Solar Pinion Fins + Gilded Covert Mounts (distinct celestial wings!)
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const wingMount = makePartMesh(new THREE.BoxGeometry(0.11, 0.38, 0.075), PIP_MATS.brass, `PIP_WING_COVERT_${side}`);
    wingMount.position.set(sgn * 0.72, 0.06, -0.04);
    wingMount.rotation.z = sgn * 0.18;
    bones.outer_ring.add(wingMount);
    for (let f = 0; f < 4; f++) {
      const len = 0.48 - f * 0.06;
      const fin = makePartMesh(
        createExtrudedGeo([[0, 0], [sgn * len * 0.55, 0.105], [sgn * len, 0.025], [sgn * len * 0.68, -0.085]], 0.024, 0.006),
        f === 0 ? PIP_MATS.crown : PIP_MATS.wingCream, `PIP_GYRO_PINION_${side}_${f}`
      );
      fin.position.set(sgn * 0.74, 0.24 - f * 0.13, -0.06);
      fin.rotation.z = sgn * (0.40 - f * 0.22);
      fin.rotation.y = -sgn * 0.22;
      bones.outer_ring.add(fin);
    }
  }

  // Equatorial Stardust Ring
  const eqRing = makePartMesh(new THREE.TorusGeometry(0.68, 0.018, 6, 26, Math.PI * 1.7), PIP_MATS.stardust, 'PIP_EQUATOR_ARC');
  eqRing.rotation.set(Math.PI * 0.46, 0.18, -0.22);
  bones.equator_ring.add(eqRing);

  // 4. Four Orbiting Faceted Golden Prism Satellites (sat_0..sat_3)
  for (let i = 0; i < 4; i++) {
    const sb = bones[`sat_${i}`];
    if (!sb) continue;
    const satCore = makePartMesh(new THREE.OctahedronGeometry(0.088, 0), PIP_MATS.stardust, `PIP_SAT_CORE_${i}`);
    sb.add(satCore);
    const satHalo = makePartMesh(new THREE.TorusGeometry(0.125, 0.015, 5, 14), PIP_MATS.brass, `PIP_SAT_HALO_${i}`);
    satHalo.rotation.set(0.65, i * 0.8, 0.25);
    sb.add(satHalo);
  }

  // 5. Forged Astral Duo Chain Shackle Hanging Beneath Core (connects Pip <-> Pop in A02/A05!)
  const collarRing = makePartMesh(new THREE.TorusGeometry(0.11, 0.022, 6, 12), PIP_MATS.chain, 'PIP_CHAIN_COLLAR');
  collarRing.rotation.x = Math.PI * 0.5;
  bones.chain_shackle.add(collarRing);
  for (let c = 0; c < 4; c++) {
    const link = makePartMesh(new THREE.TorusGeometry(0.062, 0.018, 6, 12), PIP_MATS.chain, `PIP_CHAIN_LINK_${c}`);
    link.position.set(0, -0.09 - c * 0.095, 0);
    link.rotation.y = (c % 2) * Math.PI * 0.5;
    bones.chain_shackle.add(link);
  }
  const chainSeal = makePartMesh(new THREE.OctahedronGeometry(0.072, 0), PIP_MATS.stardust, 'PIP_CHAIN_SEAL');
  chainSeal.position.set(0, -0.46, 0);
  bones.chain_shackle.add(chainSeal);

  captureRestPose(rig);
  return rig;
}

export function applyPipPose3D(rig, atkId, fi) {
  const f = clampFrame(fi);
  const t = f / 15;
  const chg = [0, 0.22, 0.45, 0.68, 0.86, 0.96, 1.0, 1.0, 0.92, 0.28, 0, 0, 0, 0, 0, 0][f];
  const act = [0, 0, 0, 0, 0, 0, 0, 0.35, 0.90, 1.0, 0.90, 0.66, 0.38, 0.16, 0.05, 0][f];
  let p = { liftY: Math.sin(t * Math.PI * 2) * 0.08 };

  if (atkId === 'A01') {
    // A01 10s Orbiting Solar Spheres: Rapid satellite orbital surge + expanding prism halo
    p = {
      liftY: 0.10 + act * 0.12,
      lungeZ: -chg * 0.10 + act * 0.22,
      coreSpinY: t * Math.PI * 0.5,
      corePulse: act * 0.14,
      innerSpinY: t * Math.PI * 2.2,
      outerSpinZ: -t * Math.PI * 1.4,
      equatorSpinY: t * Math.PI * 3.0,
      satOrbitYaw: t * Math.PI * 2.6,
      satSpread: -chg * 0.18 + act * 0.42,
      satBob: 0.16,
      chainPitch: act * 0.35
    };
  } else if (atkId === 'A02') {
    // A02 Duo Charge / Chain Swing: High-momentum forward orbital dive + whipping astral chain
    const whip = Math.sin(t * Math.PI * 2);
    p = {
      liftY: -0.06 + Math.abs(whip) * 0.14,
      lungeZ: -chg * 0.20 + act * 0.48,
      pitch: -chg * 0.24 + act * 0.42,
      roll: whip * 0.34,
      gyroRoll: t * Math.PI * 2.0,
      innerSpinX: t * Math.PI * 2.5,
      outerSpinY: -t * Math.PI * 2.0,
      satOrbitYaw: t * Math.PI * 2.0,
      satOrbitPitch: 0.52,
      chainPitch: -0.45 + act * 1.45,
      chainRoll: whip * 0.78
    };
  } else if (atkId === 'A03') {
    // A03 200px Outer Orbit Shatter: Compress rings inward -> explosive radial prism burst!
    p = {
      liftY: 0.08 + chg * 0.14 - act * 0.04,
      corePulse: -chg * 0.16 + act * 0.22,
      crownLift: act * 0.14,
      gyroPitch: -chg * 0.45 + act * 0.35,
      innerScale: -chg * 0.22 + act * 0.30,
      outerScale: -chg * 0.24 + act * 0.38,
      innerSpinZ: t * Math.PI * 2.8,
      outerSpinX: -t * Math.PI * 2.2,
      satOrbitYaw: t * Math.PI * 1.8,
      satSpread: -chg * 0.34 + act * 0.58,
      satBob: 0.22,
      chainPitch: act * 0.28
    };
  } else if (atkId === 'A04') {
    // A04 2 Static Mirror Images: Orthogonal harmonic prism-split posture with oscillating twin rings
    const split = Math.sin(t * Math.PI);
    p = {
      liftY: 0.14 + split * 0.12,
      shiftX: Math.sin(t * Math.PI * 4) * 0.16 * split,
      yaw: Math.sin(t * Math.PI * 2) * 0.38,
      corePulse: split * 0.12,
      crownLift: split * 0.10,
      crownSpin: t * Math.PI * 2.0,
      gyroPitch: Math.PI * 0.25 * split,
      gyroRoll: -Math.PI * 0.28 * split,
      innerSpinY: t * Math.PI * 3.0,
      outerSpinY: -t * Math.PI * 3.0,
      equatorScale: split * 0.26,
      satOrbitYaw: t * Math.PI * 1.5,
      satOrbitRoll: 0.65 * split,
      satSpread: 0.24 * split
    };
  } else if (atkId === 'A05') {
    // A05 15s Duo Chain Link w/ Pop: Drops chain shackle forward & locks gyro rings horizontally to pull tether taut!
    const lock = [0, 0.28, 0.58, 0.86, 1.0, 1.0, 1.0, 1.0, 1.0, 0.96, 0.84, 0.64, 0.40, 0.20, 0.08, 0][f];
    p = {
      liftY: -0.10 + lock * 0.16,
      lungeZ: -lock * 0.14 + act * 0.20,
      pitch: 0.26 * lock,
      corePulse: 0.10 * lock,
      gyroPitch: 0.82 * lock,
      innerSpinY: t * Math.PI * 3.4,
      outerSpinY: -t * Math.PI * 2.6,
      equatorSpinZ: t * Math.PI * 2.0,
      satOrbitPitch: 0.72 * lock,
      satOrbitYaw: t * Math.PI * 2.2,
      satSpread: 0.18 * lock,
      chainPitch: 1.15 * lock,
      chainYaw: Math.sin(t * Math.PI * 4) * 0.32 * lock
    };
  } else if (atkId === 'A06') {
    // A06 6s Mirrored Boss Summon: Majestic ascending astrolabe invocation lifting crown & outer ring aloft
    const rise = Math.sin(t * Math.PI);
    p = {
      liftY: 0.16 + rise * 0.28,
      pitch: -0.26 * rise,
      coreSpinY: t * Math.PI * 1.0,
      corePulse: 0.16 * rise,
      crownLift: 0.18 * rise,
      crownSpin: -t * Math.PI * 3.0,
      gyroPitch: -0.58 * rise,
      innerScale: 0.18 * rise,
      outerScale: 0.28 * rise,
      innerSpinX: t * Math.PI * 2.0,
      outerSpinZ: t * Math.PI * 2.5,
      satOrbitYaw: -t * Math.PI * 2.8,
      satOrbitPitch: -0.48 * rise,
      satSpread: 0.36 * rise,
      chainPitch: -0.32 * rise
    };
  } else {
    // A07 5s Bright Pulse Nova (OHK): 9-frame inward singularity collapse -> cataclysmic F10-F13 solar supernova!
    const ohkChg = [0, 0.18, 0.36, 0.56, 0.74, 0.88, 0.96, 1.0, 1.0, 0.94, 0.20, 0, 0, 0, 0, 0][f];
    const ohkRel = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.28, 0.96, 1.0, 0.88, 0.56, 0.24, 0][f];
    p = {
      liftY: 0.12 + ohkChg * 0.26 - ohkRel * 0.10,
      lungeZ: -ohkChg * 0.16 + ohkRel * 0.36,
      corePulse: -ohkChg * 0.24 + ohkRel * 0.38,
      crownLift: ohkChg * 0.20 + ohkRel * 0.12,
      crownSpin: t * Math.PI * 4.0,
      gyroPitch: -ohkChg * 0.55 + ohkRel * 0.42,
      innerScale: -ohkChg * 0.28 + ohkRel * 0.42,
      outerScale: -ohkChg * 0.32 + ohkRel * 0.48,
      equatorScale: -ohkChg * 0.26 + ohkRel * 0.46,
      innerSpinX: t * Math.PI * 4.2,
      innerSpinY: t * Math.PI * 3.0,
      outerSpinY: -t * Math.PI * 3.8,
      outerSpinZ: t * Math.PI * 2.4,
      satOrbitYaw: t * Math.PI * 4.0,
      satSpread: -ohkChg * 0.44 + ohkRel * 0.64,
      satBob: 0.26 * ohkRel,
      chainPitch: -ohkChg * 0.40 + ohkRel * 0.85
    };
  }
  applyOrbPose(rig, p);
}

/* ============================================================================
 * 2. POP (DUO) — Faceted Lunar Eclipse Celestial Orb (Native ORB_ENTITY Rig)
 * ============================================================================ */
const POP_MATS = {
  obsidian: { baseHex: '#150d1e', shadowHex: '#06030a', hiHex: '#43206b', bank: 'dark' },
  amethyst: { baseHex: '#6b21a8', shadowHex: '#23083b', hiHex: '#c084fc', accentHex: '#f5d0fe', bank: 'armor', detailPattern: 'filigree' },
  violetRim:{ baseHex: '#c084fc', shadowHex: '#6b21a8', hiHex: '#f5d0fe', bank: 'glow', emissive: true },
  eyeGlow:  { baseHex: '#e879f9', shadowHex: '#9333ea', hiHex: '#ffffff', bank: 'glow', emissive: true },
  silver:   { baseHex: '#94a3b8', shadowHex: '#334155', hiHex: '#f1f5f9', bank: 'metal' },
  batWing:  { baseHex: '#3b175e', shadowHex: '#120521', hiHex: '#9333ea', accentHex: '#d8b4fe', bank: 'wing', detailPattern: 'filigree' },
  smoke:    { baseHex: '#7e22ce', shadowHex: '#1e0b36', hiHex: '#d8b4fe', bank: 'flame' }
};

export function createPop3DRig() {
  const rig = createOrbEntitySkeleton({
    hoverY: 1.16,
    coreRadius: 0.41,
    innerRingR: 0.62,
    outerRingR: 0.80,
    satOrbitR: 0.94,
    satCount: 4
  });
  const { bones } = rig;

  // 1. Dodeca-Faceted Obsidian Lunar Core + Horned Eclipse Brow Visor + Studded Girdle
  const coreObs = makePartMesh(new THREE.DodecahedronGeometry(0.41, 0), POP_MATS.obsidian, 'POP_OBSIDIAN_CORE');
  bones.core.add(coreObs);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.26;
    const rib = makePartMesh(new THREE.BoxGeometry(0.044, 0.72, 0.064), POP_MATS.amethyst, `POP_ECLIPSE_RIB_${i}`);
    rib.position.set(Math.sin(a) * 0.36, 0, Math.cos(a) * 0.36);
    rib.rotation.y = a;
    bones.core.add(rib);
  }
  const popGirdle = makePartMesh(new THREE.TorusGeometry(0.415, 0.034, 7, 18), POP_MATS.silver, 'POP_ECLIPSE_GIRDLE');
  popGirdle.rotation.x = Math.PI * 0.5;
  bones.core.add(popGirdle);

  // Carved Horned Obsidian-Silver Brow Visor & Cheek Plates Framing Fierce Eyes
  const browVisor = makePartMesh(
    createExtrudedGeo([[-0.26, 0.08], [-0.14, 0.16], [0, 0.06], [0.14, 0.16], [0.26, 0.08], [0.15, 0.0], [0, -0.03], [-0.15, 0.0]], 0.042, 0.008),
    POP_MATS.silver, 'POP_ECLIPSE_VISOR'
  );
  browVisor.position.set(0, 0.125, 0.355);
  bones.core.add(browVisor);

  const auraRing = makePartMesh(new THREE.TorusGeometry(0.445, 0.025, 7, 24), POP_MATS.violetRim, 'POP_NEON_RIM');
  auraRing.position.set(0, 0, -0.01);
  bones.core.add(auraRing);

  // Fierce slanted neon-violet eyes + armored cheek guards + jagged frowning grimace on +Z core face
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const eye = makePartMesh(
      createExtrudedGeo([[0, -0.03], [sgn * 0.145, 0.06], [sgn * 0.115, -0.048]], 0.038, 0.005),
      POP_MATS.eyeGlow, `POP_ANGRY_EYE_${side}`, { forceGlyph: '@' }
    );
    eye.position.set(sgn * 0.055, 0.05, 0.382);
    bones.core.add(eye);
    const cheekGuard = makePartMesh(
      createExtrudedGeo([[0, 0], [sgn * 0.16, 0.04], [sgn * 0.18, -0.10], [sgn * 0.04, -0.12]], 0.034, 0.006),
      POP_MATS.amethyst, `POP_CHEEK_GUARD_${side}`
    );
    cheekGuard.position.set(sgn * 0.15, -0.04, 0.34);
    cheekGuard.rotation.y = -sgn * 0.38;
    bones.core.add(cheekGuard);
  }
  const frownCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.15, -0.105, 0.388),
    new THREE.Vector3(-0.06, -0.062, 0.408),
    new THREE.Vector3(0.06, -0.062, 0.408),
    new THREE.Vector3(0.15, -0.105, 0.388)
  ]);
  bones.core.add(makePartMesh(new THREE.TubeGeometry(frownCurve, 10, 0.022, 6, false), POP_MATS.violetRim, 'POP_FROWN_MOUTH'));

  // 2. Tiered Obsidian Circlet + Jagged Shadow-Flame Eclipse Crown on crown_apex
  const crownCirclet = makePartMesh(new THREE.CylinderGeometry(0.24, 0.21, 0.075, 10), POP_MATS.silver, 'POP_CROWN_CIRCLET');
  crownCirclet.position.set(0, 0.04, 0);
  bones.crown_apex.add(crownCirclet);
  for (let i = 0; i < 7; i++) {
    const a = ((i - 3) / 3) * 1.10;
    const h = 0.24 + (i % 2 === 0 ? 0.14 : 0.04);
    const spike = makePartMesh(new THREE.ConeGeometry(0.062, h, 5), i % 2 === 0 ? POP_MATS.violetRim : POP_MATS.batWing, `POP_FLAME_SPIKE_${i}`);
    spike.position.set(Math.sin(a) * 0.25, 0.10 + Math.cos(a) * 0.06, -0.02 + (i % 3 - 1) * 0.03);
    spike.rotation.z = -a * 0.88;
    bones.crown_apex.add(spike);
  }

  // 3. Counter-Tilted Silver-Amethyst Gyro Rings + Layered Bat-Pinion Shard Blades + Wing Spurs
  const innerTorus = makePartMesh(new THREE.TorusGeometry(0.62, 0.032, 7, 26), POP_MATS.silver, 'POP_GYRO_INNER_RING');
  innerTorus.rotation.set(-0.54, 0.36, -0.22);
  bones.inner_ring.add(innerTorus);
  for (let n = 0; n < 4; n++) {
    const a = (n / 4) * Math.PI * 2 + 0.4;
    const shard = makePartMesh(new THREE.ConeGeometry(0.056, 0.22, 4), POP_MATS.eyeGlow, `POP_INNER_SHARD_${n}`);
    shard.position.set(Math.cos(a) * 0.62, Math.sin(a) * 0.28, Math.sin(a) * 0.50);
    shard.rotation.z = a - Math.PI * 0.5;
    bones.inner_ring.add(shard);
  }

  const outerTorus = makePartMesh(new THREE.TorusGeometry(0.80, 0.028, 7, 30), POP_MATS.amethyst, 'POP_GYRO_OUTER_RING');
  outerTorus.rotation.set(0.48, -0.34, -0.46);
  bones.outer_ring.add(outerTorus);
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const membrane = makePartMesh(
      createExtrudedGeo([
        [0, 0.12], [sgn * 0.50, 0.42], [sgn * 0.40, 0.14],
        [sgn * 0.56, -0.02], [sgn * 0.36, -0.18], [sgn * 0.10, -0.16]
      ], 0.024, 0.006),
      POP_MATS.batWing, `POP_GYRO_BAT_FIN_${side}`
    );
    membrane.position.set(sgn * 0.72, 0.08, -0.06);
    membrane.rotation.y = -sgn * 0.24;
    bones.outer_ring.add(membrane);
    const wingSpar = makePartMesh(new THREE.CylinderGeometry(0.018, 0.028, 0.62, 6), POP_MATS.silver, `POP_WING_SPAR_${side}`);
    wingSpar.position.set(sgn * 0.96, 0.28, -0.04);
    wingSpar.rotation.z = -sgn * 0.88;
    bones.outer_ring.add(wingSpar);
    const wingClaw = makePartMesh(new THREE.ConeGeometry(0.036, 0.16, 4), POP_MATS.silver, `POP_WING_CLAW_${side}`);
    wingClaw.position.set(sgn * 1.18, 0.46, -0.04);
    wingClaw.rotation.z = -sgn * 0.58;
    bones.outer_ring.add(wingClaw);
  }

  const eqRing = makePartMesh(new THREE.TorusGeometry(0.68, 0.018, 6, 26, Math.PI * 1.65), POP_MATS.violetRim, 'POP_EQUATOR_ECLIPSE');
  eqRing.rotation.set(-Math.PI * 0.44, -0.22, 0.24);
  bones.equator_ring.add(eqRing);

  // 4. Four Orbiting Eclipse Crystal Shards (sat_0..sat_3)
  for (let i = 0; i < 4; i++) {
    const sb = bones[`sat_${i}`];
    if (!sb) continue;
    const shard = makePartMesh(new THREE.OctahedronGeometry(0.086, 0), POP_MATS.eyeGlow, `POP_SAT_SHARD_${i}`);
    shard.scale.set(0.75, 1.42, 0.75);
    sb.add(shard);
    const ring = makePartMesh(new THREE.TorusGeometry(0.118, 0.014, 5, 12), POP_MATS.silver, `POP_SAT_HALO_${i}`);
    ring.rotation.set(-0.62, i * 0.85, -0.28);
    sb.add(ring);
  }

  // 5. Heavy Forged Astral Chain Shackle + Shadow-Smoke Plume on chain_shackle
  const collarRing = makePartMesh(new THREE.TorusGeometry(0.115, 0.024, 6, 12), POP_MATS.silver, 'POP_CHAIN_COLLAR');
  collarRing.rotation.x = Math.PI * 0.5;
  bones.chain_shackle.add(collarRing);
  for (let c = 0; c < 4; c++) {
    const link = makePartMesh(new THREE.TorusGeometry(0.064, 0.019, 6, 12), POP_MATS.silver, `POP_CHAIN_LINK_${c}`);
    link.position.set(0, -0.09 - c * 0.095, 0);
    link.rotation.y = (c % 2) * Math.PI * 0.5;
    bones.chain_shackle.add(link);
  }
  const wispTip = makePartMesh(new THREE.ConeGeometry(0.088, 0.28, 6), POP_MATS.smoke, 'POP_CHAIN_SMOKE');
  wispTip.rotation.x = Math.PI;
  wispTip.position.set(0, -0.52, 0);
  bones.chain_shackle.add(wispTip);

  captureRestPose(rig);
  return rig;
}

export function applyPopPose3D(rig, atkId, fi) {
  const f = clampFrame(fi);
  const t = f / 15;
  const wind = [0, 0.26, 0.52, 0.78, 0.94, 1.0, 0.92, 0.20, 0, 0, 0, 0, 0, 0, 0, 0][f];
  const slam = [0, 0, 0, 0, 0, 0, 0.30, 0.94, 1.0, 0.88, 0.58, 0.32, 0.14, 0.04, 0, 0][f];
  let p = { liftY: Math.cos(t * Math.PI * 2) * 0.08 };

  if (atkId === 'A01') {
    // A01 10s Orbiting Eclipse Shards: Jagged counter-clockwise shard storm
    p = {
      liftY: 0.08 + slam * 0.10,
      lungeZ: -wind * 0.12 + slam * 0.28,
      coreSpinY: -t * Math.PI * 0.65,
      corePulse: slam * 0.16,
      innerSpinY: -t * Math.PI * 2.6,
      outerSpinZ: t * Math.PI * 1.8,
      equatorSpinY: -t * Math.PI * 3.2,
      satOrbitYaw: -t * Math.PI * 2.8,
      satSpread: -wind * 0.22 + slam * 0.44,
      satBob: 0.18,
      chainPitch: slam * 0.40
    };
  } else if (atkId === 'A02') {
    // A02 Chain-Swing Pip Ball Attack: Heavy rotational hammer-throw whip swinging tethered Pip!
    const swing = Math.sin(t * Math.PI * 2);
    p = {
      liftY: 0.06 + Math.abs(swing) * 0.12,
      lungeZ: -wind * 0.18 + slam * 0.42,
      yaw: t * Math.PI * 2.0,
      roll: -swing * 0.36,
      gyroPitch: 0.44 * slam,
      innerSpinX: -t * Math.PI * 2.8,
      outerSpinY: t * Math.PI * 2.4,
      satOrbitYaw: -t * Math.PI * 2.2,
      chainPitch: 0.95 * slam + 0.35,
      chainRoll: -swing * 0.95
    };
  } else if (atkId === 'A03') {
    // A03 75px Outer Shard Orbit Burst: Tight razor-ring compression -> violent needle-burst flare
    p = {
      liftY: 0.12 + wind * 0.10 - slam * 0.08,
      corePulse: -wind * 0.18 + slam * 0.24,
      gyroRoll: -wind * 0.42 + slam * 0.48,
      innerScale: -wind * 0.26 + slam * 0.34,
      outerScale: -wind * 0.28 + slam * 0.40,
      innerSpinZ: -t * Math.PI * 3.0,
      outerSpinX: t * Math.PI * 2.6,
      satOrbitYaw: -t * Math.PI * 2.0,
      satSpread: -wind * 0.38 + slam * 0.54,
      satBob: 0.20,
      chainPitch: -wind * 0.25 + slam * 0.45
    };
  } else if (atkId === 'A04') {
    // A04 2 Static Mirror Images: Dark eclipse phase-split with opposite-axis shadow rings
    const split = Math.sin(t * Math.PI);
    p = {
      liftY: 0.10 + split * 0.14,
      shiftX: -Math.sin(t * Math.PI * 4) * 0.18 * split,
      yaw: -Math.sin(t * Math.PI * 2) * 0.42,
      corePulse: -split * 0.10 + slam * 0.14,
      crownLift: split * 0.12,
      crownSpin: -t * Math.PI * 2.4,
      gyroPitch: -Math.PI * 0.28 * split,
      gyroRoll: Math.PI * 0.30 * split,
      innerSpinY: -t * Math.PI * 3.2,
      outerSpinY: t * Math.PI * 3.2,
      satOrbitRoll: -0.68 * split,
      satSpread: 0.26 * split
    };
  } else if (atkId === 'A05') {
    // A05 15s Duo Chain Link w/ Pip: Anchors chain taut forward-low while armillary blades spin like a saw
    const lock = [0, 0.28, 0.58, 0.86, 1.0, 1.0, 1.0, 1.0, 1.0, 0.96, 0.84, 0.64, 0.40, 0.20, 0.08, 0][f];
    p = {
      liftY: -0.12 + lock * 0.14,
      lungeZ: -lock * 0.16 + slam * 0.22,
      pitch: 0.30 * lock,
      corePulse: 0.12 * lock,
      gyroPitch: -0.78 * lock,
      innerSpinY: -t * Math.PI * 3.6,
      outerSpinY: t * Math.PI * 2.8,
      equatorSpinZ: -t * Math.PI * 2.4,
      satOrbitPitch: -0.70 * lock,
      satOrbitYaw: -t * Math.PI * 2.4,
      satSpread: 0.20 * lock,
      chainPitch: 1.20 * lock,
      chainYaw: -Math.sin(t * Math.PI * 4) * 0.36 * lock
    };
  } else if (atkId === 'A06') {
    // A06 6s Mirrored Boss Summon: Dark eclipse ritual opening a jagged vertical rift gate
    const rise = Math.sin(t * Math.PI);
    p = {
      liftY: 0.18 + rise * 0.26,
      pitch: -0.30 * rise,
      coreSpinY: -t * Math.PI * 1.2,
      corePulse: 0.18 * rise,
      crownLift: 0.20 * rise,
      crownSpin: t * Math.PI * 3.2,
      gyroRoll: 0.62 * rise,
      innerScale: 0.20 * rise,
      outerScale: 0.30 * rise,
      innerSpinX: -t * Math.PI * 2.4,
      outerSpinZ: -t * Math.PI * 2.8,
      satOrbitYaw: t * Math.PI * 3.0,
      satOrbitPitch: 0.52 * rise,
      satSpread: 0.38 * rise,
      chainPitch: -0.36 * rise
    };
  } else {
    // A07 5s Eclipse Pulse Nova (OHK): Void implosion collapse -> dark-violet pulse detonation!
    const ohkChg = [0, 0.18, 0.36, 0.56, 0.74, 0.88, 0.96, 1.0, 1.0, 0.94, 0.20, 0, 0, 0, 0, 0][f];
    const ohkRel = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.28, 0.96, 1.0, 0.88, 0.56, 0.24, 0][f];
    p = {
      liftY: 0.10 + ohkChg * 0.24 - ohkRel * 0.12,
      lungeZ: -ohkChg * 0.18 + ohkRel * 0.42,
      corePulse: -ohkChg * 0.26 + ohkRel * 0.40,
      crownLift: ohkChg * 0.22 + ohkRel * 0.14,
      crownSpin: -t * Math.PI * 4.2,
      gyroPitch: ohkChg * 0.58 - ohkRel * 0.46,
      innerScale: -ohkChg * 0.30 + ohkRel * 0.44,
      outerScale: -ohkChg * 0.34 + ohkRel * 0.50,
      equatorScale: -ohkChg * 0.28 + ohkRel * 0.48,
      innerSpinX: -t * Math.PI * 4.4,
      innerSpinY: -t * Math.PI * 3.2,
      outerSpinY: t * Math.PI * 4.0,
      outerSpinZ: -t * Math.PI * 2.6,
      satOrbitYaw: -t * Math.PI * 4.2,
      satSpread: -ohkChg * 0.46 + ohkRel * 0.66,
      satBob: 0.28 * ohkRel,
      chainPitch: -ohkChg * 0.42 + ohkRel * 0.92
    };
  }
  applyOrbPose(rig, p);
}

/* ============================================================================
 * 3. BANANA QUEEN — Tall Regal Human Sovereign in Pleated Crimson-Gold Gown
 * ============================================================================ */
const BQUEEN_MATS = {
  skin:     { baseHex: '#ebd1be', shadowHex: '#9d7660', hiHex: '#fff5ec', bank: 'skin' },
  eyeGold:  { baseHex: '#fde047', shadowHex: '#ca8a04', hiHex: '#ffffff', bank: 'glow', emissive: true },
  blonde:   { baseHex: '#e6b84c', shadowHex: '#7c5312', hiHex: '#fef3c7', accentHex: '#fde68a', bank: 'hair', detailPattern: 'hair_waves' },
  gown:     { baseHex: '#5a1e2e', shadowHex: '#250912', hiHex: '#9a3b52', accentHex: '#eab308', bank: 'cloth', detailPattern: 'pleats' },
  bodice:   { baseHex: '#3f1523', shadowHex: '#1b070e', hiHex: '#7c2b44', accentHex: '#facc15', bank: 'armor', detailPattern: 'filigree' },
  gold:     { baseHex: '#eab308', shadowHex: '#854d0e', hiHex: '#fef08a', accentHex: '#ffffff', bank: 'gold' },
  banana:   { baseHex: '#eab308', shadowHex: '#713f12', hiHex: '#fef9c3', accentHex: '#ffffff', bank: 'gold', detailPattern: 'blade_runes' }
};

export function createBananqueen3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.16, spineH: 0.20, chestH: 0.25, neckY: 0.25,
    shoulderX: 0.22, shoulderY: 0.21, upperArmL: 0.35, forearmL: 0.33,
    hipX: 0.105, thighL: 0.58, calfL: 0.56
  });
  const { bones, addSocket } = rig;

  // Tall Floor-Length Flared Pleated Ballgown Skirt + Scalloped Gilded Peplum Overskirt Tiers
  const innerGown = makePartMesh(
    createUpwardLatheGeo([[0, 0.56], [0.22, 0.44], [0.55, 0.29], [0.85, 0.17], [1, 0.135]], 1.14, 16, 1.06, 0.92),
    BQUEEN_MATS.gown, 'BQ_GOWN_CORE'
  );
  innerGown.position.set(0, -1.14, 0);
  bones.pelvis.add(innerGown);

  // Flowing front/side/back pleated gown drape panels + scalloped gold-edged peplum flaps
  bones.skirt_back.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.38 + v * 0.74, (v) => -0.02 - v * 0.24, () => 0, 1.12, 8, 5, 0.08),
    BQUEEN_MATS.gown, 'BQ_GOWN_TRAIN_BACK'
  ));
  for (const [sgn, side, sb] of [[-1, 'R', bones.skirt_R], [1, 'L', bones.skirt_L]]) {
    sb.add(makePartMesh(
      createCurvedPanelGeo((v) => 0.26 + v * 0.44, (v) => -0.01 - v * 0.08, (v) => sgn * (0.04 + v * 0.22), 1.08, 7, 4, 0.05),
      BQUEEN_MATS.gown, `BQ_GOWN_PANEL_${side}`
    ));
    const peplum = makePartMesh(
      createExtrudedGeo([[0, 0], [sgn * 0.22, -0.06], [sgn * 0.28, -0.34], [sgn * 0.08, -0.42], [0, -0.30]], 0.036, 0.008),
      BQUEEN_MATS.bodice, `BQ_PEPLUM_TIER_${side}`
    );
    peplum.position.set(sgn * 0.10, 0.02, 0.12);
    peplum.rotation.y = -sgn * 0.42;
    bones.pelvis.add(peplum);
    const peplumTrim = makePartMesh(new THREE.BoxGeometry(0.24, 0.028, 0.045), BQUEEN_MATS.gold, `BQ_PEPLUM_TRIM_${side}`);
    peplumTrim.position.set(sgn * 0.21, -0.31, 0.16);
    peplumTrim.rotation.y = -sgn * 0.42;
    bones.pelvis.add(peplumTrim);
  }
  const frontSash = makePartMesh(
    createCurvedPanelGeo((v) => 0.14 - v * 0.04, (v) => 0.15 + v * 0.34, () => 0, 0.92, 6, 3, 0.03),
    BQUEEN_MATS.gold, 'BQ_FRONT_GOLD_SASH'
  );
  frontSash.position.set(0, 0.04, 0.02);
  bones.pelvis.add(frontSash);

  // Ornate Gold-Filigreed Corset Bodice + Corset Ribs & Royal Gold Waist Belt
  const corset = makePartMesh(
    createUpwardLatheGeo([[0, 0.125], [0.35, 0.132], [0.75, 0.185], [1, 0.140]], 0.36, 14, 1.10, 0.82),
    BQUEEN_MATS.bodice, 'BQ_CORSET_BODICE'
  );
  corset.position.set(0, -0.03, 0);
  bones.chest.add(corset);
  for (const sgn of [-1, 0, 1]) {
    const rib = makePartMesh(new THREE.BoxGeometry(0.022, 0.28, 0.035), BQUEEN_MATS.gold, `BQ_CORSET_RIB_${sgn + 1}`);
    rib.position.set(sgn * 0.075, 0.13, 0.16 - Math.abs(sgn) * 0.02);
    rib.rotation.z = -sgn * 0.14;
    bones.chest.add(rib);
  }
  const waistSash = makePartMesh(new THREE.TorusGeometry(0.148, 0.028, 7, 16), BQUEEN_MATS.gold, 'BQ_GOLD_BELT');
  waistSash.rotation.x = Math.PI * 0.5;
  waistSash.scale.set(1.08, 0.82, 1.0);
  waistSash.position.set(0, 0.05, 0);
  bones.pelvis.add(waistSash);
  const beltGem = makePartMesh(new THREE.OctahedronGeometry(0.052, 0), BQUEEN_MATS.banana, 'BQ_WAIST_BROOCH');
  beltGem.scale.set(0.9, 1.35, 0.5);
  beltGem.position.set(0, 0.05, 0.145);
  bones.pelvis.add(beltGem);

  // Sculpted High Fanned Crimson-Gold Royal Collar Crest + Tiered Pauldrons & Jeweled Gold Gorget
  const fanCollar = makePartMesh(
    createExtrudedGeo([[-0.28, 0.0], [-0.36, 0.30], [-0.14, 0.38], [0, 0.34], [0.14, 0.38], [0.36, 0.30], [0.28, 0.0]], 0.032, 0.008),
    BQUEEN_MATS.bodice, 'BQ_ROYAL_FAN_COLLAR'
  );
  fanCollar.position.set(0, 0.22, -0.14);
  fanCollar.rotation.x = -0.22;
  bones.chest.add(fanCollar);
  const fanCollarTrim = makePartMesh(new THREE.TorusGeometry(0.32, 0.018, 6, 18, Math.PI), BQUEEN_MATS.gold, 'BQ_FAN_COLLAR_RIM');
  fanCollarTrim.position.set(0, 0.30, -0.13);
  fanCollarTrim.rotation.x = -0.22;
  bones.chest.add(fanCollarTrim);

  const gorget = makePartMesh(new THREE.TorusGeometry(0.16, 0.024, 6, 14), BQUEEN_MATS.gold, 'BQ_ROYAL_COLLAR');
  gorget.rotation.x = Math.PI * 0.5;
  gorget.position.set(0, 0.26, 0.01);
  bones.chest.add(gorget);
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const sh = makePartMesh(new THREE.SphereGeometry(0.115, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.55), BQUEEN_MATS.bodice, `BQ_PAULDRON_${side}`);
    sh.scale.set(1.26, 0.70, 0.96);
    sh.position.set(sgn * 0.22, 0.23, 0);
    bones.chest.add(sh);
    const shFin = makePartMesh(
      createExtrudedGeo([[0, 0], [sgn * 0.16, 0.11], [sgn * 0.18, 0.02], [sgn * 0.06, -0.04]], 0.026, 0.006),
      BQUEEN_MATS.gold, `BQ_PAULDRON_WING_${side}`
    );
    shFin.position.set(sgn * 0.20, 0.26, 0);
    bones.chest.add(shFin);
  }

  // Slender Royal Neck, Sculpted Regal Face, Long Billowing Blonde Hair & 5-Peak Crown
  bones.neck.add(makePartMesh(createUpwardLatheGeo([[0, 0.052], [0.5, 0.045], [1, 0.048]], 0.15, 8), BQUEEN_MATS.skin, 'BQ_NECK'));
  buildSculptedHeadParts(bones.head, BQUEEN_MATS.skin, BQUEEN_MATS.eyeGold, 'BQ', 0.80);

  // Full Blonde Hair Shell + Flowing Side Locks + Long Cascading Back Mane
  const hairCap = makePartMesh(new THREE.SphereGeometry(0.148, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), BQUEEN_MATS.blonde, 'BQ_HAIR_CAP');
  hairCap.scale.set(1.08, 1.08, 1.08);
  hairCap.position.set(0, 0.15, -0.018);
  hairCap.rotation.x = -0.25;
  bones.head.add(hairCap);
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const sideLock = makePartMesh(
      createCurvedPanelGeo((v) => 0.12 - v * 0.03, (v) => 0.03 - v * 0.08, (v) => sgn * (0.14 + Math.sin(v * 3.1) * 0.04), 0.58, 6, 3, 0.03),
      BQUEEN_MATS.blonde, `BQ_HAIR_SIDE_${side}`
    );
    sideLock.position.set(0, 0.16, 0.02);
    bones.head.add(sideLock);
  }
  bones.hair_root.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.30 + v * 0.26, (v) => -0.02 - v * 0.18, () => 0, 0.42, 6, 4, 0.06),
    BQUEEN_MATS.blonde, 'BQ_HAIR_MANE_TOP'
  ));
  bones.hair_mid.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.48 + v * 0.12, (v) => -0.02 - v * 0.14, () => 0, 0.46, 6, 4, 0.06),
    BQUEEN_MATS.blonde, 'BQ_HAIR_MANE_MID'
  ));
  bones.hair_tip.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.54 * (1 - v * 0.48), (v) => -0.02 - v * 0.12, () => 0, 0.40, 5, 4, 0.04),
    BQUEEN_MATS.blonde, 'BQ_HAIR_MANE_TIP'
  ));

  // Tall 5-Peak Jeweled Golden Crown + Crimson Crown Cap
  const crownBase = makePartMesh(new THREE.CylinderGeometry(0.15, 0.135, 0.095, 12), BQUEEN_MATS.gold, 'BQ_CROWN_RING');
  crownBase.position.set(0, 0.29, 0);
  bones.head.add(crownBase);
  const crownGem = makePartMesh(new THREE.OctahedronGeometry(0.034, 0), BQUEEN_MATS.eyeGold, 'BQ_CROWN_JEWEL');
  crownGem.position.set(0, 0.30, 0.145);
  bones.head.add(crownGem);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const h = i === 0 ? 0.23 : 0.17;
    const peak = makePartMesh(new THREE.ConeGeometry(0.036, h, 5), BQUEEN_MATS.gold, `BQ_CROWN_PEAK_${i}`);
    peak.position.set(Math.sin(a) * 0.13, 0.36 + (i === 0 ? 0.025 : 0), Math.cos(a) * 0.13);
    bones.head.add(peak);
  }

  addSculptedHumanLimbs(bones, {
    upperArm: BQUEEN_MATS.bodice,
    forearm: BQUEEN_MATS.bodice,
    trim: BQUEEN_MATS.gold,
    skin: BQUEEN_MATS.skin,
    legs: BQUEEN_MATS.gown,
    boots: BQUEEN_MATS.gold
  }, 'BQ', {
    upperArmL: 0.35, forearmL: 0.33, thighL: 0.58, calfL: 0.56,
    armScale: 0.86, legScale: 0.88, includeLegs: false
  });

  // Iconic Long Curved Crescent Golden Banana Scimitar Blades in BOTH Hands (weapon_R and weapon_L)
  const sceptreR = new THREE.Group();
  sceptreR.position.set(0, 0.0, 0.04);
  sceptreR.add(makePartMesh(new THREE.CylinderGeometry(0.020, 0.024, 0.56, 8), BQUEEN_MATS.bodice, 'BQ_SCEPTRE_HILT_R'));
  const guardR = makePartMesh(new THREE.TorusGeometry(0.095, 0.022, 6, 12), BQUEEN_MATS.gold, 'BQ_SCEPTRE_GUARD_R');
  guardR.position.set(0, 0.18, 0);
  sceptreR.add(guardR);
  const crossR = makePartMesh(new THREE.BoxGeometry(0.24, 0.032, 0.045), BQUEEN_MATS.gold, 'BQ_SCEPTRE_CROSS_R');
  crossR.position.set(0, 0.21, 0);
  sceptreR.add(crossR);
  const crescentArcR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.22, 0),
    new THREE.Vector3(-0.16, 0.48, 0.04),
    new THREE.Vector3(-0.22, 0.84, 0.02),
    new THREE.Vector3(-0.04, 1.14, 0)
  ]);
  sceptreR.add(makePartMesh(new THREE.TubeGeometry(crescentArcR, 14, 0.050, 8, false), BQUEEN_MATS.banana, 'BQ_BANANA_CRESCENT_R'));
  const tipR = makePartMesh(new THREE.ConeGeometry(0.044, 0.16, 6), BQUEEN_MATS.banana, 'BQ_BANANA_TIP_R');
  tipR.position.set(-0.01, 1.19, 0);
  tipR.rotation.z = -0.58;
  sceptreR.add(tipR);
  bones.weapon_R.add(sceptreR);

  const sceptreL = new THREE.Group();
  sceptreL.position.set(0, 0.0, 0.04);
  sceptreL.add(makePartMesh(new THREE.CylinderGeometry(0.020, 0.024, 0.56, 8), BQUEEN_MATS.bodice, 'BQ_SCEPTRE_HILT_L'));
  const guardL = makePartMesh(new THREE.TorusGeometry(0.095, 0.022, 6, 12), BQUEEN_MATS.gold, 'BQ_SCEPTRE_GUARD_L');
  guardL.position.set(0, 0.18, 0);
  sceptreL.add(guardL);
  const crossL = makePartMesh(new THREE.BoxGeometry(0.24, 0.032, 0.045), BQUEEN_MATS.gold, 'BQ_SCEPTRE_CROSS_L');
  crossL.position.set(0, 0.21, 0);
  sceptreL.add(crossL);
  const crescentArcL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.22, 0),
    new THREE.Vector3(0.16, 0.48, 0.04),
    new THREE.Vector3(0.22, 0.84, 0.02),
    new THREE.Vector3(0.04, 1.14, 0)
  ]);
  sceptreL.add(makePartMesh(new THREE.TubeGeometry(crescentArcL, 14, 0.050, 8, false), BQUEEN_MATS.banana, 'BQ_BANANA_CRESCENT_L'));
  const tipL = makePartMesh(new THREE.ConeGeometry(0.044, 0.16, 6), BQUEEN_MATS.banana, 'BQ_BANANA_TIP_L');
  tipL.position.set(0.01, 1.19, 0);
  tipL.rotation.z = 0.58;
  sceptreL.add(tipL);
  bones.weapon_L.add(sceptreL);

  // Left hand poised regal casting pose + resting sword stance
  bones.upper_arm_R.rotation.set(-0.34, 0.10, -0.32);
  bones.forearm_R.rotation.set(-0.56, 0, 0);
  bones.upper_arm_L.rotation.set(-0.34, -0.10, 0.32);
  bones.forearm_L.rotation.set(-0.56, 0, 0);

  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', bones.chest, 0, 0.16, 0.18);
  addSocket('CROWN_APEX', bones.head, 0, 0.48, 0.02);
  addSocket('WEAPON_GRIP_R', sceptreR, 0, 0.08, 0);
  addSocket('WEAPON_TIP_R', sceptreR, -0.02, 1.24, 0);
  addSocket('WEAPON_GRIP_L', sceptreL, 0, 0.08, 0);
  addSocket('WEAPON_TIP_L', sceptreL, 0.02, 1.24, 0);
  addSocket('HAND_CAST_L', bones.hand_L, 0, -0.02, 0.06);
  addSocket('BACK_WING_L', bones.chest, 0.32, 0.22, -0.18);
  addSocket('BACK_WING_R', bones.chest, -0.32, 0.22, -0.18);

  captureRestPose(rig);
  return rig;
}

/* ============================================================================
 * 4. HOLLOW WARDEN — Tall Split Asymmetric Hooded Wraith (Lantern +X, Broadsword -X)
 * ============================================================================ */
const WARDEN_MATS = {
  boneLeft:   { baseHex: '#9ba3ab', shadowHex: '#434a52', hiHex: '#dbe2e8', accentHex: '#cbd5e1', bank: 'cloth', detailPattern: 'pleats' },
  barkRight:  { baseHex: '#84654d', shadowHex: '#3c2a1d', hiHex: '#bc9677', accentHex: '#d6b496', bank: 'cloth', detailPattern: 'pleats' },
  voidCowl:   { baseHex: '#151922', shadowHex: '#06080c', hiHex: '#334155', bank: 'dark' },
  eyePale:    { baseHex: '#fef08a', shadowHex: '#ca8a04', hiHex: '#ffffff', bank: 'glow', emissive: true },
  mistBlue:   { baseHex: '#6e8ea8', shadowHex: '#2f4558', hiHex: '#a5c4dc', bank: 'wing', detailPattern: 'hair_waves' },
  iron:       { baseHex: '#525b66', shadowHex: '#1e242b', hiHex: '#94a3b8', bank: 'metal' },
  rustBlade:  { baseHex: '#9a8b7d', shadowHex: '#4a3d33', hiHex: '#d6cabd', accentHex: '#785a44', bank: 'metal', detailPattern: 'blade_runes' },
  lanternGlow:{ baseHex: '#fde68a', shadowHex: '#d97706', hiHex: '#ffffff', bank: 'glow', emissive: true }
};

export function createHollowWarden3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.24, spineH: 0.24, chestH: 0.28, neckY: 0.28,
    shoulderX: 0.24, shoulderY: 0.23, upperArmL: 0.40, forearmL: 0.38,
    hipX: 0.11, thighL: 0.60, calfL: 0.60
  });
  const { bones, addSocket } = rig;

  // Split Asymmetric Tattered Torso: -X cool bone-grey / +X warm bark-brown
  const coreVoid = makePartMesh(
    createUpwardLatheGeo([[0, 0.12], [0.5, 0.15], [1, 0.12]], 0.56, 10, 0.96, 0.78),
    WARDEN_MATS.voidCowl, 'HW_VOID_CORE'
  );
  coreVoid.position.set(0, -0.22, 0);
  bones.chest.add(coreVoid);

  for (const [sgn, side, mat] of [[-1, 'R', WARDEN_MATS.boneLeft], [1, 'L', WARDEN_MATS.barkRight]]) {
    // Tattered upper wrap
    const wrap = makePartMesh(new THREE.BoxGeometry(0.18, 0.40, 0.24), mat, `HW_CHEST_HALF_${side}`);
    wrap.position.set(sgn * 0.085, 0.12, 0.01);
    bones.chest.add(wrap);

    // Jagged shredded shoulder rags
    for (let t = 0; t < 3; t++) {
      const strip = makePartMesh(
        createCurvedPanelGeo((v) => 0.16 - v * 0.09, (v) => -0.02 - v * 0.10, (v) => sgn * (0.04 + v * 0.10), 0.46 + t * 0.08, 5, 3, 0.03),
        mat, `HW_SHOULDER_TATTER_${side}_${t}`
      );
      strip.position.set(sgn * (0.14 + t * 0.045), 0.28, -0.02 + t * 0.04);
      bones.chest.add(strip);
    }

    // Long split ragged cloak tatters descending to ankles
    const cloakHalf = makePartMesh(
      createCurvedPanelGeo((v) => 0.22 + v * 0.20, (v) => -0.06 - v * 0.16, (v) => sgn * (0.04 + v * 0.12), 1.32, 8, 4, 0.06),
      mat, `HW_CLOAK_HALF_${side}`
    );
    cloakHalf.position.set(sgn * 0.09, 0.26, -0.04);
    bones.chest.add(cloakHalf);

    // Shredded front skirt ribbons
    for (let r = 0; r < 3; r++) {
      const ribbon = makePartMesh(
        createCurvedPanelGeo((v) => 0.11 * (1 - v * 0.55), (v) => 0.04 - v * 0.06, () => 0, 0.88 + r * 0.08, 6, 2, 0.02),
        mat, `HW_TATTER_RIBBON_${side}_${r}`
      );
      ribbon.position.set(sgn * (0.06 + r * 0.065), 0.04, 0.10 - r * 0.03);
      bones.pelvis.add(ribbon);
    }
  }

  // Pointed Ragged Split Hood + Deep Shadowed Cowl + Twin Pale-Yellow Glowing Eyes (NO horns!)
  const cowlShadow = makePartMesh(new THREE.SphereGeometry(0.145, 10, 8), WARDEN_MATS.voidCowl, 'HW_COWL_SHADOW');
  cowlShadow.scale.set(0.86, 1.16, 0.94);
  cowlShadow.position.set(0, 0.12, 0.02);
  bones.head.add(cowlShadow);

  for (const [sgn, side, mat] of [[-1, 'R', WARDEN_MATS.boneLeft], [1, 'L', WARDEN_MATS.barkRight]]) {
    const eye = makePartMesh(new THREE.SphereGeometry(0.028, 7, 5), WARDEN_MATS.eyePale, `HW_EYE_${side}`, { forceGlyph: '@' });
    eye.scale.set(1.15, 0.85, 0.65);
    eye.position.set(sgn * 0.046, 0.135, 0.142);
    bones.head.add(eye);

    const hoodSide = makePartMesh(
      createCurvedPanelGeo((v) => 0.16 + v * 0.08, (v) => 0.06 - v * 0.18, (v) => sgn * (0.04 + v * 0.08), 0.38, 5, 3, 0.05),
      mat, `HW_HOOD_DRAPE_${side}`
    );
    hoodSide.position.set(sgn * 0.03, 0.34, 0.02);
    bones.head.add(hoodSide);
  }
  const hoodPeak = makePartMesh(new THREE.ConeGeometry(0.16, 0.28, 7), WARDEN_MATS.boneLeft, 'HW_HOOD_PEAK');
  hoodPeak.position.set(0, 0.33, -0.02);
  hoodPeak.rotation.x = -0.18;
  bones.head.add(hoodPeak);

  // Swirling Dusty-Blue Spectral Mist Wisps at Feet
  for (let m = 0; m < 6; m++) {
    const a = (m / 6) * Math.PI * 2 + 0.25;
    const wisp = makePartMesh(new THREE.ConeGeometry(0.11, 0.36, 6), WARDEN_MATS.mistBlue, `HW_SPECTRAL_MIST_${m}`);
    wisp.position.set(Math.cos(a) * 0.28, 0.18, Math.sin(a) * 0.22);
    wisp.rotation.z = -Math.cos(a) * 0.42;
    wisp.rotation.x = Math.sin(a) * 0.30;
    rig.rootGroup.add(wisp);
  }

  addSculptedHumanLimbs(bones, {
    upperArm: WARDEN_MATS.boneLeft,
    upperArmL: WARDEN_MATS.barkRight,
    forearm: WARDEN_MATS.boneLeft,
    forearmL: WARDEN_MATS.barkRight,
    trim: WARDEN_MATS.voidCowl,
    skin: WARDEN_MATS.voidCowl,
    thigh: WARDEN_MATS.voidCowl,
    calf: WARDEN_MATS.mistBlue,
    boots: WARDEN_MATS.voidCowl
  }, 'HW', {
    upperArmL: 0.40, forearmL: 0.38, thighL: 0.60, calfL: 0.60,
    armScale: 0.84, legScale: 0.82, includeCuffRings: false
  });

  // Rusted Straight Broadsword angled downward in Right Hand (weapon_R)
  const sword = new THREE.Group();
  sword.position.set(0, -0.02, 0.04);
  sword.rotation.x = 1.95; // angled downward & slightly forward as in hollowwarden-idle.png
  sword.add(makePartMesh(new THREE.CylinderGeometry(0.020, 0.024, 0.24, 7), WARDEN_MATS.voidCowl, 'HW_SWORD_HILT'));
  const crossguard = makePartMesh(new THREE.BoxGeometry(0.24, 0.036, 0.045), WARDEN_MATS.rustBlade, 'HW_SWORD_GUARD');
  crossguard.position.set(0, 0.11, 0);
  sword.add(crossguard);
  const blade = makePartMesh(
    createExtrudedGeo([[-0.045, 0], [0.045, 0], [0.036, 0.82], [0, 1.02], [-0.036, 0.82]], 0.024, 0.006),
    WARDEN_MATS.rustBlade, 'HW_SWORD_BLADE'
  );
  blade.position.set(0, 0.13, 0);
  sword.add(blade);
  bones.weapon_R.add(sword);

  // Ornate Iron Hanging Amber Lantern held aloft in Left Hand (weapon_L)
  const lantern = new THREE.Group();
  lantern.position.set(0.04, 0.02, 0.06);
  const chain = makePartMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.20, 6), WARDEN_MATS.iron, 'HW_LANTERN_CHAIN');
  chain.position.set(0, -0.10, 0);
  lantern.add(chain);
  const cap = makePartMesh(new THREE.ConeGeometry(0.11, 0.10, 6), WARDEN_MATS.iron, 'HW_LANTERN_CAP');
  cap.position.set(0, -0.18, 0);
  lantern.add(cap);
  const core = makePartMesh(new THREE.OctahedronGeometry(0.095, 0), WARDEN_MATS.lanternGlow, 'HW_LANTERN_FLAME');
  core.scale.set(0.85, 1.35, 0.85);
  core.position.set(0, -0.32, 0);
  lantern.add(core);
  const base = makePartMesh(new THREE.CylinderGeometry(0.085, 0.065, 0.05, 6), WARDEN_MATS.iron, 'HW_LANTERN_BASE');
  base.position.set(0, -0.45, 0);
  lantern.add(base);
  bones.weapon_L.add(lantern);

  // Natural wraith silhouette stance: left arm lifted holding lantern, right sword lowered
  bones.upper_arm_L.rotation.set(-1.35, 0, 0.24);
  bones.forearm_L.rotation.set(-0.92, 0, 0);
  bones.upper_arm_R.rotation.set(-0.18, 0, -0.22);
  bones.forearm_R.rotation.set(-0.28, 0, 0);

  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', bones.chest, 0, 0.16, 0.18);
  addSocket('CROWN_APEX', bones.head, 0, 0.44, -0.02);
  addSocket('WEAPON_GRIP_R', sword, 0, 0.08, 0);
  addSocket('WEAPON_TIP_R', sword, 0, 1.14, 0);
  addSocket('WEAPON_GRIP_L', bones.hand_L, 0, 0, 0.04);
  addSocket('HAND_CAST_L', lantern, 0, -0.32, 0);
  addSocket('BACK_WING_L', bones.chest, 0.34, 0.24, -0.18);
  addSocket('BACK_WING_R', bones.chest, -0.34, 0.24, -0.18);

  captureRestPose(rig);
  return rig;
}

export function applyHollowWardenPose3D(rig, atkId, fi) {
  const f = clampFrame(fi);
  const w1 = [0, 0.30, 0.64, 0.92, 1.0, 0.90, 0.28, -0.82, -1.0, -0.86, -0.58, -0.32, -0.14, -0.04, 0, 0][f];
  const wind = Math.max(0, w1);
  const strike = Math.max(0, -w1);

  if (atkId === 'A01') {
    // A01 Soul-Censer Cleave: Wide rusted broadsword execution sweep across the crypt corridor
    applyAnatomicalPose(rig, {
      liftY: 0.04 + strike * 0.06,
      lungeZ: -wind * 0.14 + strike * 0.38,
      pelvisYaw: -wind * 0.44 + strike * 0.58,
      spineYaw: -wind * 0.52 + strike * 0.70,
      spinePitch: -wind * 0.14 + strike * 0.30,
      armRFwd: -wind * 0.42 + strike * 1.38,
      armROut: wind * 0.54 - strike * 0.22,
      elbowRBend: wind * 0.48 + 0.12,
      weaponRPitch: -wind * 0.28 + strike * 0.45,
      armLFwd: 0.35 - strike * 0.24,
      armLOut: 0.32 + strike * 0.18,
      thighRFwd: strike * 0.34,
      cloakFlow: strike * 0.78
    });
  } else if (atkId === 'A02') {
    // A02 Will-o'-Wisp Tether Volley: Thrusts iron amber lantern high forward channeling 3 spectral wisps
    applyAnatomicalPose(rig, {
      liftY: 0.08 + wind * 0.06 + strike * 0.04,
      lungeZ: -wind * 0.10 + strike * 0.26,
      pelvisYaw: wind * 0.30 - strike * 0.42,
      spineYaw: wind * 0.38 - strike * 0.52,
      spinePitch: -wind * 0.16 + strike * 0.22,
      armLFwd: wind * 0.48 + strike * 1.18,
      armLOut: 0.14 + strike * 0.26,
      elbowLBend: wind * 0.35 - strike * 0.42,
      armRFwd: -0.22,
      armROut: 0.24,
      cloakFlow: strike * 0.64
    });
  } else if (atkId === 'A03') {
    // A03 Grave-Shackle Double Sweep: Low hunched sweeping blade arc + dragging lantern arc
    const sw = [0, -0.42, -0.86, -0.94, 0.22, 0.90, 0.88, -0.12, -0.92, 0.26, 0.96, 0.76, 0.42, 0.16, 0.04, 0][f];
    const act = (f >= 3 && f <= 12) ? 1 : 0;
    applyAnatomicalPose(rig, {
      liftY: -act * 0.08,
      lungeZ: act * 0.32,
      pelvisYaw: sw * 0.44,
      spineYaw: sw * 0.64,
      spinePitch: 0.28 * act,
      armRFwd: 0.55 + Math.abs(sw) * 0.58,
      armROut: 0.36 - sw * 0.52,
      elbowRBend: 0.18,
      armLFwd: 0.32 - sw * 0.36,
      armLOut: 0.42,
      kneeRBend: act * 0.28,
      kneeLBend: act * 0.28,
      cloakFlow: act * 0.82
    });
  } else if (atkId === 'A04') {
    // A04 Mourning Mist Zone: Levitates slightly with both arms thrown wide in funerary invocation
    const open = Math.sin((f / 15) * Math.PI);
    applyAnatomicalPose(rig, {
      liftY: 0.10 + open * 0.24,
      spinePitch: -open * 0.22,
      headPitch: -open * 0.24,
      armRFwd: open * 0.72,
      armROut: 0.38 + open * 0.88,
      armLFwd: open * 0.88,
      armLOut: 0.38 + open * 0.88,
      cloakFlow: open * 0.92,
      skirtFlare: open * 0.55
    });
  } else if (atkId === 'A05') {
    // A05 Lantern Wisp Swarm (3x 1-HP): 360-degree lantern spin summoning 3 swattable Soul Wisps
    const spinEnv = [0, 0.25, 0.55, 0.85, 1.0, 1.0, 0.98, 0.94, 0.88, 0.76, 0.60, 0.42, 0.24, 0.10, 0.03, 0][f];
    applyAnatomicalPose(rig, {
      liftY: 0.12 + spinEnv * 0.14,
      pelvisYaw: spinEnv * Math.PI * 1.15,
      spineYaw: spinEnv * Math.PI * 0.85,
      armLFwd: 0.65 * spinEnv,
      armLOut: 0.68 * spinEnv,
      armRFwd: 0.40 * spinEnv,
      armROut: 0.52 * spinEnv,
      cloakFlow: spinEnv * 0.95,
      skirtFlare: spinEnv * 0.48
    });
  } else if (atkId === 'A06') {
    // A06 Spectral Phalanx Dash: Deep wraith crouch-lunge streaking forward with rusted blade level!
    const cr = [0, 0.34, 0.72, 0.96, 1.0, 0.82, 0.16, 0, 0, 0, 0, 0, 0, 0, 0, 0][f];
    const dash = [0, 0, 0, 0, 0, 0.28, 0.86, 1.0, 1.0, 0.94, 0.78, 0.52, 0.28, 0.12, 0.04, 0][f];
    applyAnatomicalPose(rig, {
      liftY: -cr * 0.14 + dash * 0.10,
      lungeZ: -cr * 0.18 + dash * 0.56,
      pelvisYaw: -cr * 0.30 + dash * 0.46,
      spineYaw: -cr * 0.36 + dash * 0.54,
      spinePitch: cr * 0.26 + dash * 0.58,
      armRFwd: -cr * 0.28 + dash * 1.02,
      armROut: 0.14,
      elbowRBend: cr * 0.72 + dash * 0.08,
      weaponRPitch: dash * 1.10,
      armLFwd: -dash * 0.42,
      armLOut: 0.46,
      thighRFwd: dash * 0.54,
      thighLFwd: -dash * 0.42,
      cloakFlow: dash * 0.98
    });
  } else {
    // A07 Toll of the Hollow Bell (OHK): 9-frame solemn levitation hoisting lantern high -> F10-F13 execution toll!
    const chg = [0, 0.18, 0.38, 0.58, 0.76, 0.90, 0.98, 1.0, 1.0, 0.94, 0.22, 0, 0, 0, 0, 0][f];
    const rel = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.26, 0.96, 1.0, 0.88, 0.58, 0.26, 0][f];
    applyAnatomicalPose(rig, {
      liftY: 0.10 + chg * 0.34 - rel * 0.16,
      lungeZ: -chg * 0.14 + rel * 0.46,
      pelvisYaw: -chg * 0.32 + rel * 0.54,
      spineYaw: -chg * 0.40 + rel * 0.66,
      spinePitch: -chg * 0.28 + rel * 0.52,
      headPitch: -chg * 0.22 + rel * 0.16,
      armLFwd: chg * 1.25 + rel * 0.65,
      armLOut: 0.24 + chg * 0.28,
      armRFwd: chg * 1.88 + rel * 0.58,
      armROut: chg * 0.34 + rel * 0.18,
      elbowRBend: chg * 0.42 + rel * 0.10,
      weaponRPitch: -chg * 0.36 + rel * 0.75,
      thighRFwd: rel * 0.44,
      cloakFlow: chg * 0.55 + rel * 0.98,
      skirtFlare: chg * 0.42 + rel * 0.55
    });
  }
}

/* ============================================================================
 * 5. GARGANTUA — Colossal Sentient Swarm-Rock Golem (Coalescing Living Stones)
 * ============================================================================ */
const GARG_MATS = {
  sandstone: { baseHex: '#c89f78', shadowHex: '#4f3827', hiHex: '#f1dac2', accentHex: '#7d5b42', bank: 'armor', detailPattern: 'filigree' },
  sandLite:  { baseHex: '#e3c7a8', shadowHex: '#72563f', hiHex: '#fbf0e2', bank: 'armor' },
  ochreRock: { baseHex: '#b47849', shadowHex: '#4a2c17', hiHex: '#e2a978', bank: 'armor' },
  basalt:    { baseHex: '#4c433e', shadowHex: '#181412', hiHex: '#84766d', bank: 'armor' },
  mossQuartz:{ baseHex: '#687a63', shadowHex: '#253023', hiHex: '#a3b89d', bank: 'armor' },
  crevice:   { baseHex: '#1b1411', shadowHex: '#070504', hiHex: '#3c2e26', bank: 'dark' },
  emberCrack:{ baseHex: '#f97316', shadowHex: '#9a3412', hiHex: '#fde047', bank: 'glow', emissive: true },
  magmaCore: { baseHex: '#fb923c', shadowHex: '#c2410c', hiHex: '#fef08a', bank: 'glow', emissive: true },
  eyeGlint:  { baseHex: '#ff6b1a', shadowHex: '#991b1b', hiHex: '#fef08a', bank: 'glow', emissive: true },
  leather:   { baseHex: '#3b2b21', shadowHex: '#150e0a', hiHex: '#6c5240', bank: 'cloth', detailPattern: 'pleats' },
  beltIron:  { baseHex: '#8b735f', shadowHex: '#2e241d', hiHex: '#d4beb0', bank: 'metal' }
};

function addSentientRockCluster(parent, prefix, specs) {
  for (let i = 0; i < specs.length; i++) {
    const sp = specs[i];
    const geo = sp.shape === 'oct'
      ? new THREE.OctahedronGeometry(sp.r, 0)
      : (sp.shape === 'ico' ? new THREE.IcosahedronGeometry(sp.r, 0) : new THREE.DodecahedronGeometry(sp.r, 0));
    const rock = makePartMesh(geo, sp.mat, `${prefix}_${i}`);
    rock.position.set(sp.pos[0], sp.pos[1], sp.pos[2]);
    if (sp.scale) rock.scale.set(sp.scale[0], sp.scale[1], sp.scale[2]);
    if (sp.rot) rock.rotation.set(sp.rot[0], sp.rot[1], sp.rot[2]);
    parent.add(rock);
  }
}

export function createGargantua3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 0.98, spineH: 0.20, chestH: 0.26, neckY: 0.14,
    shoulderX: 0.47, shoulderY: 0.24, upperArmL: 0.44, forearmL: 0.44,
    hipX: 0.22, thighL: 0.49, calfL: 0.47
  });
  const { bones, addSocket } = rig;

  // 1. Coalesced Stone Pelvis + Quarry Rune-Belt & Tethered Stone Plates
  const pelvisCore = makePartMesh(new THREE.DodecahedronGeometry(0.26, 0), GARG_MATS.crevice, 'GARG_PELVIS_CORE');
  pelvisCore.scale.set(1.18, 0.90, 0.90);
  pelvisCore.position.set(0, 0.06, 0);
  bones.pelvis.add(pelvisCore);
  addSentientRockCluster(bones.pelvis, 'GARG_PELV_CHUNK', [
    { r: 0.14, mat: GARG_MATS.sandstone, pos: [-0.18, 0.08, 0.12], scale: [1.1, 0.85, 0.9], rot: [0.3, 0.5, 0.2] },
    { r: 0.14, mat: GARG_MATS.ochreRock, pos: [0.18, 0.07, 0.12], scale: [1.1, 0.85, 0.9], rot: [-0.2, -0.4, 0.3] },
    { r: 0.13, mat: GARG_MATS.basalt,    pos: [0.0, 0.05, -0.18], scale: [1.3, 0.9, 0.85], rot: [0.4, 0.2, 0.1] },
    { r: 0.085, mat: GARG_MATS.sandLite, pos: [-0.25, 0.02, -0.04], shape: 'oct', rot: [0.5, 0.3, -0.4] },
    { r: 0.085, mat: GARG_MATS.sandLite, pos: [0.25, 0.02, -0.04], shape: 'oct', rot: [-0.4, 0.2, 0.5] }
  ]);

  const beltBand = makePartMesh(new THREE.CylinderGeometry(0.29, 0.31, 0.10, 10), GARG_MATS.leather, 'GARG_STUD_BELT');
  beltBand.scale.set(1.12, 1.0, 0.86);
  beltBand.position.set(0, 0.10, 0.01);
  bones.pelvis.add(beltBand);
  const buckle = makePartMesh(new THREE.OctahedronGeometry(0.085, 0), GARG_MATS.emberCrack, 'GARG_BELT_RUNE_CORE', { forceGlyph: '#' });
  buckle.scale.set(1.1, 0.95, 0.55);
  buckle.position.set(0, 0.10, 0.265);
  bones.pelvis.add(buckle);

  const loinFront = makePartMesh(
    createCurvedPanelGeo((v) => 0.32 * (1 - v * 0.42), (v) => 0.22 - v * 0.02, () => 0, 0.44, 5, 3, 0.042),
    GARG_MATS.leather, 'GARG_LOINCLOTH_FRONT'
  );
  loinFront.position.set(0, 0.06, 0.02);
  bones.pelvis.add(loinFront);
  const loinBack = makePartMesh(
    createCurvedPanelGeo((v) => 0.34 * (1 - v * 0.36), (v) => -0.20 - v * 0.02, () => 0, 0.42, 5, 3, 0.042),
    GARG_MATS.leather, 'GARG_LOINCLOTH_BACK'
  );
  loinBack.position.set(0, 0.06, -0.02);
  bones.pelvis.add(loinBack);

  // 2. Magnetic Core Spine + Interlocking Small Sentient Abdomen Stones
  const spineCore = makePartMesh(new THREE.DodecahedronGeometry(0.26, 0), GARG_MATS.crevice, 'GARG_SPINE_MORTAR');
  spineCore.scale.set(1.06, 1.08, 0.86);
  spineCore.position.set(0, 0.05, 0);
  bones.spine.add(spineCore);
  const spineGlow = makePartMesh(new THREE.CylinderGeometry(0.11, 0.09, 0.26, 7), GARG_MATS.emberCrack, 'GARG_SPINE_MAGMA', { forceGlyph: '~' });
  spineGlow.position.set(0, 0.06, 0.10);
  bones.spine.add(spineGlow);
  addSentientRockCluster(bones.spine, 'GARG_AB_STONE', [
    { r: 0.135, mat: GARG_MATS.sandstone, pos: [-0.14, 0.08, 0.16], scale: [1.05, 0.85, 0.8], rot: [0.2, 0.3, 0.2] },
    { r: 0.135, mat: GARG_MATS.sandLite,  pos: [0.14, 0.09, 0.16], scale: [1.05, 0.85, 0.8], rot: [-0.2, -0.3, 0.1] },
    { r: 0.125, mat: GARG_MATS.ochreRock, pos: [0.0, -0.02, 0.18], scale: [1.2, 0.78, 0.72], rot: [0.3, 0.1, -0.2] },
    { r: 0.145, mat: GARG_MATS.basalt,    pos: [-0.24, 0.06, 0.02], scale: [0.95, 1.18, 0.92], rot: [0.4, 0.5, 0.2] },
    { r: 0.145, mat: GARG_MATS.basalt,    pos: [0.24, 0.06, 0.02], scale: [0.95, 1.18, 0.92], rot: [-0.4, -0.5, -0.2] },
    { r: 0.135, mat: GARG_MATS.mossQuartz,pos: [-0.12, 0.07, -0.17], scale: [1.1, 0.95, 0.8], rot: [0.2, -0.3, 0.4] },
    { r: 0.135, mat: GARG_MATS.sandstone, pos: [0.12, 0.07, -0.17], scale: [1.1, 0.95, 0.8], rot: [-0.3, 0.3, -0.2] }
  ]);

  // 3. Colossal Assembled Chest — Glowing Tectonic Core Surrounded by 20+ Distinct Clustered Rock Formations & Orbiting Pebbles
  const chestCore = makePartMesh(new THREE.DodecahedronGeometry(0.35, 0), GARG_MATS.crevice, 'GARG_CHEST_MORTAR');
  chestCore.scale.set(1.22, 0.98, 0.90);
  chestCore.position.set(0, 0.12, 0);
  bones.chest.add(chestCore);

  // Inner molten tectonic nexus glowing through the gaps between gathering stones
  const coreHeart = makePartMesh(new THREE.OctahedronGeometry(0.18, 0), GARG_MATS.magmaCore, 'GARG_TECTONIC_HEART', { forceGlyph: '#' });
  coreHeart.scale.set(1.05, 1.25, 0.85);
  coreHeart.position.set(0, 0.14, 0.19);
  bones.chest.add(coreHeart);
  const fissureVein = makePartMesh(
    createExtrudedGeo([[-0.022, -0.13], [0.028, -0.04], [-0.018, 0.03], [0.026, 0.13], [-0.028, 0.05], [0.014, -0.05]], 0.045, 0.004),
    GARG_MATS.emberCrack, 'GARG_CHEST_FISSURE_EMBER', { forceGlyph: '~' }
  );
  fissureVein.position.set(0, 0.15, 0.285);
  bones.chest.add(fissureVein);

  // Assembled pectoral, rib, clavicle, and dorsal stone mosaic (each chunk distinctly angled & shaded!)
  addSentientRockCluster(bones.chest, 'GARG_CHEST_CLUSTER', [
    { r: 0.175, mat: GARG_MATS.sandstone, pos: [-0.22, 0.19, 0.22], scale: [1.10, 0.84, 0.78], rot: [0.18, -0.26, 0.14] },
    { r: 0.175, mat: GARG_MATS.sandLite,  pos: [0.22, 0.19, 0.22],  scale: [1.10, 0.84, 0.78], rot: [0.14, 0.26, -0.18] },
    { r: 0.135, mat: GARG_MATS.ochreRock, pos: [-0.14, 0.04, 0.24], scale: [1.15, 0.72, 0.75], rot: [-0.22, -0.18, 0.32] },
    { r: 0.135, mat: GARG_MATS.ochreRock, pos: [0.14, 0.04, 0.24],  scale: [1.15, 0.72, 0.75], rot: [-0.22, 0.18, -0.32] },
    { r: 0.145, mat: GARG_MATS.basalt,    pos: [-0.30, 0.08, 0.12], scale: [0.95, 1.05, 0.88], rot: [0.35, -0.4, 0.2] },
    { r: 0.145, mat: GARG_MATS.basalt,    pos: [0.30, 0.08, 0.12],  scale: [0.95, 1.05, 0.88], rot: [0.35, 0.4, -0.2] },
    { r: 0.155, mat: GARG_MATS.sandLite,  pos: [-0.24, 0.32, 0.06], scale: [1.12, 0.74, 0.92], rot: [0.12, -0.22, 0.38] },
    { r: 0.155, mat: GARG_MATS.sandstone, pos: [0.24, 0.32, 0.06],  scale: [1.12, 0.74, 0.92], rot: [0.12, 0.22, -0.38] },
    { r: 0.13,  mat: GARG_MATS.mossQuartz,pos: [-0.34, 0.26, -0.10],shape: 'ico', scale: [1.05, 0.88, 0.95], rot: [0.4, -0.3, 0.5] },
    { r: 0.13,  mat: GARG_MATS.mossQuartz,pos: [0.34, 0.26, -0.10], shape: 'ico', scale: [1.05, 0.88, 0.95], rot: [0.4, 0.3, -0.5] },
    { r: 0.19,  mat: GARG_MATS.basalt,    pos: [0.0, 0.22, -0.22],  scale: [1.18, 1.02, 0.84], rot: [0.2, 0.1, 0.3] },
    { r: 0.14,  mat: GARG_MATS.sandstone, pos: [-0.18, 0.14, -0.22],scale: [1.0, 1.08, 0.82], rot: [-0.3, 0.4, 0.2] },
    { r: 0.14,  mat: GARG_MATS.ochreRock, pos: [0.18, 0.14, -0.22], scale: [1.0, 1.08, 0.82], rot: [0.3, -0.4, -0.2] },
    // Floating/orbiting sentient rock splinters magnetically gathering around shoulders & back!
    { r: 0.056, mat: GARG_MATS.sandLite,  pos: [-0.56, 0.44, 0.12], shape: 'oct', rot: [0.6, 0.4, 0.2] },
    { r: 0.052, mat: GARG_MATS.ochreRock, pos: [0.58, 0.42, 0.10],  shape: 'oct', rot: [-0.5, 0.3, 0.6] },
    { r: 0.048, mat: GARG_MATS.mossQuartz,pos: [-0.46, 0.48, -0.18],shape: 'ico', rot: [0.2, 0.8, 0.3] },
    { r: 0.048, mat: GARG_MATS.sandstone, pos: [0.46, 0.49, -0.16], shape: 'ico', rot: [0.7, -0.2, 0.4] },
    { r: 0.044, mat: GARG_MATS.emberCrack,pos: [0.0, 0.38, -0.24],  shape: 'oct', rot: [0.3, 0.3, 0.3] }
  ]);

  // Multi-rock clustered boulder shoulder pauldrons with floating magnetic pebbles
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const shCore = makePartMesh(new THREE.DodecahedronGeometry(0.18, 0), GARG_MATS.crevice, `GARG_PAULDRON_JOINT_${side}`);
    shCore.position.set(sgn * 0.43, 0.23, 0);
    bones.chest.add(shCore);
    const shGlow = makePartMesh(new THREE.OctahedronGeometry(0.075, 0), GARG_MATS.emberCrack, `GARG_PAULDRON_RUNE_${side}`, { forceGlyph: '*' });
    shGlow.position.set(sgn * 0.45, 0.25, 0.14);
    bones.chest.add(shGlow);
    addSentientRockCluster(bones.chest, `GARG_PAULDRON_ROCKS_${side}`, [
      { r: 0.155, mat: GARG_MATS.sandstone, pos: [sgn * 0.49, 0.24, 0.04], scale: [1.15, 0.92, 1.02], rot: [0.2, sgn * 0.3, -sgn * 0.22] },
      { r: 0.125, mat: GARG_MATS.sandLite,  pos: [sgn * 0.45, 0.36, 0.02], scale: [1.10, 0.72, 0.94], rot: [0.3, -sgn * 0.2, -sgn * 0.35] },
      { r: 0.115, mat: GARG_MATS.ochreRock, pos: [sgn * 0.56, 0.18, -0.06],shape: 'ico', scale: [0.95, 0.88, 1.05], rot: [-0.3, sgn * 0.5, 0.2] },
      { r: 0.095, mat: GARG_MATS.basalt,    pos: [sgn * 0.38, 0.39, -0.10],shape: 'oct', scale: [1.0, 0.9, 1.1], rot: [0.5, 0.2, sgn * 0.4] },
      { r: 0.055, mat: GARG_MATS.sandLite,  pos: [sgn * 0.64, 0.33, 0.08], shape: 'oct', rot: [0.4, 0.7, 0.2] }
    ]);
  }

  // 4. Fierce Monolithic Fractured Stone Head (ZERO Smiley Face — Angular Stone Mask & Sharp Slit Visor!)
  const headCore = makePartMesh(new THREE.DodecahedronGeometry(0.155, 0), GARG_MATS.crevice, 'GARG_HEAD_CORE');
  headCore.scale.set(1.04, 1.06, 0.96);
  headCore.position.set(0, 0.07, 0.06);
  bones.head.add(headCore);

  // Glowing narrow inner visor core recessed deeply beneath heavy angular rock brow
  const visorBar = makePartMesh(new THREE.BoxGeometry(0.145, 0.026, 0.06), GARG_MATS.crevice, 'GARG_VISOR_SLIT');
  visorBar.position.set(0, 0.075, 0.155);
  bones.head.add(visorBar);

  // Heavy V-angled jagged brow keystone + craggy crown shards (fierce scowling silhouette, NO mouth!)
  const browKeystone = makePartMesh(new THREE.OctahedronGeometry(0.095, 0), GARG_MATS.sandLite, 'GARG_BROW_KEYSTONE');
  browKeystone.scale.set(1.45, 0.62, 1.05);
  browKeystone.position.set(0, 0.145, 0.135);
  browKeystone.rotation.x = 0.22;
  bones.head.add(browKeystone);

  addSentientRockCluster(bones.head, 'GARG_HEAD_SHARD', [
    // Swept angular brow wings slanting inward for fierce golem gaze
    { r: 0.092, mat: GARG_MATS.sandstone, pos: [-0.095, 0.13, 0.125], scale: [1.22, 0.56, 0.92], rot: [0.15, -0.22, -0.34] },
    { r: 0.092, mat: GARG_MATS.sandstone, pos: [0.095, 0.13, 0.125],  scale: [1.22, 0.56, 0.92], rot: [0.15, 0.22, 0.34] },
    // Crown monolith spires & floating pebble halo
    { r: 0.088, mat: GARG_MATS.ochreRock, pos: [0.0, 0.225, 0.04],    shape: 'oct', scale: [0.95, 1.25, 0.85], rot: [0.12, 0.4, 0.0] },
    { r: 0.076, mat: GARG_MATS.basalt,    pos: [-0.105, 0.195, 0.02], shape: 'ico', scale: [0.9, 1.1, 0.95], rot: [0.2, -0.3, 0.35] },
    { r: 0.076, mat: GARG_MATS.basalt,    pos: [0.105, 0.195, 0.02],  shape: 'ico', scale: [0.9, 1.1, 0.95], rot: [0.2, 0.3, -0.35] },
    // Interlocking vertical cheek & angular chin crags (NO horizontal mouth line!)
    { r: 0.095, mat: GARG_MATS.basalt,    pos: [-0.115, 0.045, 0.10], scale: [0.82, 1.18, 0.95], rot: [0.1, -0.3, 0.15] },
    { r: 0.095, mat: GARG_MATS.basalt,    pos: [0.115, 0.045, 0.10],  scale: [0.82, 1.18, 0.95], rot: [0.1, 0.3, -0.15] },
    { r: 0.085, mat: GARG_MATS.sandstone, pos: [0.0, -0.015, 0.125],  shape: 'oct', scale: [0.92, 1.12, 0.88], rot: [0.28, 0.0, 0.0] },
    { r: 0.070, mat: GARG_MATS.ochreRock, pos: [-0.065, -0.005, 0.12],shape: 'oct', scale: [0.85, 0.95, 0.85], rot: [0.2, -0.3, -0.2] },
    { r: 0.070, mat: GARG_MATS.ochreRock, pos: [0.065, -0.005, 0.12], shape: 'oct', scale: [0.85, 0.95, 0.85], rot: [0.2, 0.3, 0.2] },
    // Back cranium cluster + tiny orbiting sentient crown pebbles
    { r: 0.12,  mat: GARG_MATS.basalt,    pos: [0.0, 0.10, -0.09],    scale: [1.15, 1.05, 0.9], rot: [0.3, 0.2, 0.1] },
    { r: 0.036, mat: GARG_MATS.sandLite,  pos: [-0.19, 0.24, 0.02],   shape: 'oct', rot: [0.5, 0.6, 0.1] },
    { r: 0.034, mat: GARG_MATS.sandLite,  pos: [0.19, 0.23, 0.04],    shape: 'oct', rot: [-0.4, 0.3, 0.7] }
  ]);

  // Fierce slanted angular ember eye-slits (narrow angled blades, NEVER round smiley dots!)
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const eyeSlit = makePartMesh(new THREE.BoxGeometry(0.056, 0.017, 0.04), GARG_MATS.eyeGlint, `GARG_EYE_SLIT_${side}`, { forceGlyph: '=' });
    eyeSlit.position.set(sgn * 0.054, 0.076, 0.184);
    eyeSlit.rotation.z = sgn * 0.26; // angled sharply inward like a fierce brow glare
    bones.head.add(eyeSlit);
  }

  // 5. Coalesced Swarm-Boulder Arms, Fists & Pillar Legs (Interlocking Multi-Stone Formations + Floating Pebbles!)
  for (const [sgn, side, uArm, fArm, hand, thigh, calf, foot] of [
    [-1, 'R', bones.upper_arm_R, bones.forearm_R, bones.hand_R, bones.thigh_R, bones.calf_R, bones.foot_R],
    [1,  'L', bones.upper_arm_L, bones.forearm_L, bones.hand_L, bones.thigh_L, bones.calf_L, bones.foot_L]
  ]) {
    // Upper arm rock stack + inner magma tether
    const armCore = makePartMesh(new THREE.CylinderGeometry(0.07, 0.06, 0.36, 6), GARG_MATS.crevice, `GARG_ARM_CORE_${side}`);
    armCore.position.set(0, -0.20, 0);
    uArm.add(armCore);
    addSentientRockCluster(uArm, `GARG_BICEP_CLUSTER_${side}`, [
      { r: 0.135, mat: GARG_MATS.basalt,    pos: [0, -0.13, 0.02],    scale: [1.05, 1.15, 0.98], rot: [0.2, sgn * 0.3, 0.1] },
      { r: 0.125, mat: GARG_MATS.sandstone, pos: [sgn * 0.05, -0.26, 0.03], scale: [1.0, 1.12, 0.95], rot: [-0.2, 0.4, sgn * 0.2] },
      { r: 0.095, mat: GARG_MATS.ochreRock, pos: [-sgn * 0.05, -0.22, -0.05], shape: 'ico', rot: [0.4, 0.2, -0.3] },
      { r: 0.048, mat: GARG_MATS.sandLite,  pos: [sgn * 0.17, -0.18, 0.06], shape: 'oct', rot: [0.6, 0.4, 0.2] }
    ]);
    const elbowCore = makePartMesh(new THREE.OctahedronGeometry(0.085, 0), GARG_MATS.emberCrack, `GARG_ELBOW_CORE_${side}`, { forceGlyph: '~' });
    elbowCore.position.set(0, -0.40, 0);
    uArm.add(elbowCore);

    // Massive clustered stone forearm + orbiting shards
    const fCore = makePartMesh(new THREE.CylinderGeometry(0.09, 0.10, 0.38, 6), GARG_MATS.crevice, `GARG_FOREARM_CORE_${side}`);
    fCore.position.set(0, -0.22, 0);
    fArm.add(fCore);
    addSentientRockCluster(fArm, `GARG_FOREARM_CLUSTER_${side}`, [
      { r: 0.155, mat: GARG_MATS.sandstone, pos: [0, -0.14, 0.03],    scale: [1.08, 1.12, 1.05], rot: [0.3, sgn * 0.2, 0.2] },
      { r: 0.165, mat: GARG_MATS.sandLite,  pos: [sgn * 0.04, -0.30, 0.05], scale: [1.10, 1.14, 1.04], rot: [-0.2, -sgn * 0.3, 0.1] },
      { r: 0.115, mat: GARG_MATS.mossQuartz,pos: [sgn * 0.12, -0.22, -0.04], shape: 'ico', rot: [0.4, 0.5, -0.2] },
      { r: 0.11,  mat: GARG_MATS.ochreRock, pos: [-sgn * 0.08, -0.26, 0.08], shape: 'oct', rot: [0.1, -0.4, 0.5] },
      { r: 0.052, mat: GARG_MATS.sandLite,  pos: [sgn * 0.22, -0.28, 0.10], shape: 'oct', rot: [0.7, 0.2, 0.4] }
    ]);

    // Colossal faceted boulder-cluster fist
    const fist = makePartMesh(new THREE.DodecahedronGeometry(0.20, 0), GARG_MATS.sandstone, `GARG_BOULDER_FIST_${side}`);
    fist.scale.set(1.12, 1.04, 1.14);
    fist.position.set(0, -0.02, 0.04);
    hand.add(fist);
    for (let k = -1; k <= 1; k++) {
      const knuckle = makePartMesh(new THREE.OctahedronGeometry(0.072, 0), k === 0 ? GARG_MATS.sandLite : GARG_MATS.ochreRock, `GARG_KNUCKLE_${side}_${k + 1}`);
      knuckle.position.set(k * 0.084, -0.04, 0.19);
      knuckle.rotation.set(0.3, k * 0.25, 0.2);
      hand.add(knuckle);
    }

    // Clustered Sandstone & Basalt Pillar Legs + Floating Ankle Pebbles
    addSentientRockCluster(thigh, `GARG_THIGH_CLUSTER_${side}`, [
      { r: 0.165, mat: GARG_MATS.sandstone, pos: [0, -0.15, 0.02],    scale: [1.06, 1.18, 1.02], rot: [0.2, sgn * 0.2, 0.1] },
      { r: 0.155, mat: GARG_MATS.ochreRock, pos: [sgn * 0.03, -0.32, 0.03], scale: [1.02, 1.15, 0.98], rot: [-0.2, -sgn * 0.3, 0.15] },
      { r: 0.11,  mat: GARG_MATS.basalt,    pos: [sgn * 0.10, -0.22, -0.06], shape: 'ico', rot: [0.5, 0.2, -0.3] }
    ]);

    const kneeMortar = makePartMesh(new THREE.OctahedronGeometry(0.115, 0), GARG_MATS.crevice, `GARG_KNEE_MORTAR_${side}`);
    kneeMortar.position.set(0, 0.02, 0.04);
    calf.add(kneeMortar);
    const kneeCap = makePartMesh(new THREE.OctahedronGeometry(0.115, 0), GARG_MATS.sandLite, `GARG_KNEE_CRAG_${side}`);
    kneeCap.scale.set(1.02, 1.08, 0.78);
    kneeCap.position.set(0, 0.02, 0.145);
    calf.add(kneeCap);

    addSentientRockCluster(calf, `GARG_CALF_CLUSTER_${side}`, [
      { r: 0.15, mat: GARG_MATS.basalt,    pos: [0, -0.16, 0.0],     scale: [1.04, 1.18, 1.0], rot: [0.15, 0.3, 0.2] },
      { r: 0.14, mat: GARG_MATS.sandstone, pos: [0, -0.32, 0.02],    scale: [1.08, 1.12, 1.02], rot: [-0.2, -0.2, 0.1] },
      { r: 0.09, mat: GARG_MATS.mossQuartz,pos: [sgn * 0.11, -0.24, 0.04], shape: 'ico', rot: [0.3, 0.4, -0.3] },
      { r: 0.045,mat: GARG_MATS.sandLite,  pos: [sgn * 0.18, -0.30, 0.06], shape: 'oct', rot: [0.5, 0.2, 0.6] }
    ]);

    const stFoot = makePartMesh(new THREE.DodecahedronGeometry(0.165, 0), GARG_MATS.sandstone, `GARG_FOOT_${side}`);
    stFoot.scale.set(1.08, 0.58, 1.46);
    stFoot.position.set(0, -0.02, 0.08);
    foot.add(stFoot);
    const toeRock = makePartMesh(new THREE.OctahedronGeometry(0.082, 0), GARG_MATS.sandLite, `GARG_FOOT_TOE_${side}`);
    toeRock.scale.set(1.25, 0.55, 1.05);
    toeRock.position.set(0, -0.025, 0.22);
    foot.add(toeRock);
  }

  // Dynamic boulder-golem heavy stride rest stance
  bones.upper_arm_R.rotation.set(-0.30, 0, -0.22);
  bones.forearm_R.rotation.set(-0.46, 0, 0);
  bones.upper_arm_L.rotation.set(-0.26, 0, 0.22);
  bones.forearm_L.rotation.set(-0.42, 0, 0);
  bones.thigh_R.rotation.set(-0.34, 0, -0.08);
  bones.calf_R.rotation.set(0.50, 0, 0);
  bones.thigh_L.rotation.set(0.10, 0, 0.08);
  bones.calf_L.rotation.set(0.10, 0, 0);

  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', bones.chest, 0, 0.15, 0.32);
  addSocket('CROWN_APEX', bones.head, 0, 0.26, 0.04);
  addSocket('WEAPON_GRIP_R', bones.forearm_R, 0, -0.06, 0.04);
  addSocket('WEAPON_TIP_R', bones.hand_R, 0, -0.08, 0.20);
  addSocket('WEAPON_GRIP_L', bones.forearm_L, 0, -0.06, 0.04);
  addSocket('HAND_CAST_L', bones.hand_L, 0, -0.08, 0.20);
  addSocket('FOOT_R', bones.foot_R, 0, -0.02, 0.24);
  addSocket('BACK_WING_L', bones.chest, 0.46, 0.30, -0.18);
  addSocket('BACK_WING_R', bones.chest, -0.46, 0.30, -0.18);

  captureRestPose(rig);
  return rig;
}

export function applyGargantuaPose3D(rig, atkId, fi) {
  const f = clampFrame(fi);
  const w1 = [0, 0.32, 0.66, 0.92, 1.0, 0.92, 0.28, -0.84, -1.0, -0.86, -0.58, -0.32, -0.14, -0.04, 0, 0][f];
  const wind = Math.max(0, w1);
  const strike = Math.max(0, -w1);

  if (atkId === 'A01') {
    // A01 Bouncing Rolling Boulder: Low heavy crouch & two-handed quarry bowling heave
    applyAnatomicalPose(rig, {
      liftY: -wind * 0.14 + strike * 0.04,
      lungeZ: -wind * 0.12 + strike * 0.34,
      pelvisPitch: wind * 0.18 + strike * 0.24,
      spinePitch: wind * 0.24 + strike * 0.38,
      armRFwd: -wind * 0.56 + strike * 1.18,
      armROut: 0.22,
      elbowRBend: wind * 0.45 + 0.16,
      armLFwd: -wind * 0.52 + strike * 1.12,
      armLOut: 0.22,
      elbowLBend: wind * 0.45 + 0.16,
      kneeRBend: wind * 0.44 + strike * 0.26,
      kneeLBend: wind * 0.40 + strike * 0.20,
      thighRFwd: strike * 0.34
    });
  } else if (atkId === 'A02') {
    // A02 Shatter Boulder 4-Shard AoE: Overhead quarry hoist -> seismic downward hurl
    applyAnatomicalPose(rig, {
      liftY: wind * 0.12 - strike * 0.10,
      lungeZ: -wind * 0.12 + strike * 0.28,
      spinePitch: -wind * 0.24 + strike * 0.44,
      armRFwd: wind * 1.72 + strike * 0.72,
      armROut: 0.34,
      elbowRBend: wind * 0.36 + 0.14,
      armLFwd: wind * 1.72 + strike * 0.72,
      armLOut: 0.34,
      elbowLBend: wind * 0.36 + 0.14,
      kneeRBend: strike * 0.42,
      kneeLBend: strike * 0.34
    });
  } else if (atkId === 'A03') {
    // A03 Falcon Punch Windup: Deep coiled torso rotation cocking boulder fist back -> explosive straight punch
    applyAnatomicalPose(rig, {
      liftY: -wind * 0.08 + strike * 0.06,
      lungeZ: -wind * 0.18 + strike * 0.52,
      pelvisYaw: -wind * 0.56 + strike * 0.72,
      spineYaw: -wind * 0.64 + strike * 0.82,
      spinePitch: wind * 0.12 + strike * 0.58,
      armRFwd: -wind * 0.48 + strike * 1.18,
      armROut: wind * 0.36 - strike * 0.18,
      elbowRBend: wind * 1.05 + 0.08,
      armLFwd: strike * 0.36 - wind * 0.28,
      armLOut: 0.28,
      thighRFwd: strike * 0.46,
      thighLFwd: -strike * 0.38,
      kneeRBend: wind * 0.34 + strike * 0.36
    });
  } else if (atkId === 'A04') {
    // A04 Falcon Kick Strike: High chambered right stone knee -> flying heavy straight kick!
    const cr = [0, 0.34, 0.72, 0.96, 1.0, 0.82, 0.18, 0, 0, 0, 0, 0, 0, 0, 0, 0][f];
    const kick = [0, 0, 0, 0, 0, 0.24, 0.86, 1.0, 1.0, 0.92, 0.72, 0.44, 0.22, 0.08, 0, 0][f];
    applyAnatomicalPose(rig, {
      liftY: -cr * 0.12 + kick * 0.12,
      lungeZ: -cr * 0.14 + kick * 0.54,
      pelvisYaw: -cr * 0.38 + kick * 0.52,
      spineYaw: -cr * 0.26 + kick * 0.40,
      spinePitch: cr * 0.20 + kick * 0.04,
      thighRFwd: cr * 0.92 + kick * 1.16,
      kneeRBend: cr * 1.18 + 0.08,
      thighLFwd: -kick * 0.48,
      armRFwd: -kick * 0.36,
      armROut: 0.48,
      armLFwd: cr * 0.48 + kick * 0.62,
      armLOut: 0.48
    });
  } else if (atkId === 'A05') {
    // A05 Diving 360 Grab & Throw: Forward lunge scoop -> full 360-degree double spin slam
    const spinEnv = [0, 0.24, 0.54, 0.86, 1.0, 1.0, 0.98, 0.94, 0.88, 0.76, 0.60, 0.42, 0.22, 0.08, 0, 0][f];
    applyAnatomicalPose(rig, {
      liftY: 0.04 + spinEnv * 0.16,
      lungeZ: spinEnv * 0.34,
      pelvisYaw: spinEnv * Math.PI * 1.85,
      spineYaw: spinEnv * Math.PI * 0.65,
      spinePitch: 0.24 * spinEnv,
      armRFwd: 0.92 * spinEnv,
      armROut: 0.68 * spinEnv,
      armLFwd: 0.92 * spinEnv,
      armLOut: 0.68 * spinEnv
    });
  } else if (atkId === 'A06') {
    // A06 Colossal Titan Growth (6s): Wide colossal roar pounding stone chest & slamming arms wide
    const swell = Math.sin((f / 15) * Math.PI);
    applyAnatomicalPose(rig, {
      liftY: swell * 0.16,
      spinePitch: -swell * 0.26,
      headPitch: -swell * 0.28,
      armRFwd: swell * 0.64,
      armROut: 0.32 + swell * 0.92,
      elbowRBend: swell * 0.42,
      armLFwd: swell * 0.64,
      armLOut: 0.32 + swell * 0.92,
      elbowLBend: swell * 0.42,
      kneeRBend: swell * 0.22,
      kneeLBend: swell * 0.22
    });
  } else {
    // A07 Skipping Stone Pitch (OHK): Classic baseball pitcher leg-kick windup -> F10-F13 whipped fastball throw!
    const chg = [0, 0.20, 0.42, 0.64, 0.82, 0.94, 1.0, 1.0, 0.96, 0.22, 0, 0, 0, 0, 0, 0][f];
    const rel = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.28, 0.96, 1.0, 0.88, 0.56, 0.24, 0][f];
    applyAnatomicalPose(rig, {
      liftY: chg * 0.08 - rel * 0.08,
      lungeZ: -chg * 0.16 + rel * 0.48,
      pelvisYaw: -chg * 0.58 + rel * 0.72,
      spineYaw: -chg * 0.66 + rel * 0.84,
      spinePitch: -chg * 0.20 + rel * 0.42,
      armRFwd: chg * 1.45 + rel * 1.05,
      armROut: chg * 0.68 - rel * 0.22,
      elbowRBend: chg * 0.78 - rel * 0.62,
      armLFwd: chg * 0.88 - rel * 0.36,
      armLOut: 0.42,
      thighLFwd: chg * 0.78 - rel * 0.42,
      kneeLBend: chg * 0.92,
      thighRFwd: rel * 0.48
    });
  }
}

export const STAGE2_WORST_PART1_REGISTRY = {
  pip: {
    bossId: 'pip',
    displayName: 'Pip (Duo)',
    rigArchetype: 'ORB_ENTITY',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 1.18, 0], halfHeight: 1.24, elevationDeg: 11 },
    createRig: createPip3DRig,
    applyPose: applyPipPose3D
  },
  pop: {
    bossId: 'pop',
    displayName: 'Pop (Duo)',
    rigArchetype: 'ORB_ENTITY',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 1.16, 0], halfHeight: 1.24, elevationDeg: 11 },
    createRig: createPop3DRig,
    applyPose: applyPopPose3D
  },
  bananqueen: {
    bossId: 'bananqueen',
    displayName: 'Banana Queen',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 1.06, 0], halfHeight: 1.32, elevationDeg: 13 },
    createRig: createBananqueen3DRig,
    applyPose: (rig, atkId, f) => applyCustom16FramePose(rig, atkId, f, { spinA02: false })
  },
  hollowwarden: {
    bossId: 'hollowwarden',
    displayName: 'Hollow Warden',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 1.18, 0], halfHeight: 1.44, elevationDeg: 13 },
    createRig: createHollowWarden3DRig,
    applyPose: applyHollowWardenPose3D
  },
  gargantua: {
    bossId: 'gargantua',
    displayName: 'Gargantua',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 1.00, 0], halfHeight: 1.30, elevationDeg: 13 },
    createRig: createGargantua3DRig,
    applyPose: applyGargantuaPose3D
  }
};
