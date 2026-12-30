/**
 * KIZUNA STAGE-2 BESPOKE 3D REBUILD — REMAINING GROUP (PART 2 OF 2)
 *
 * Strictly concept-locked 1:1 to Contact Sheet 2 & PNG Sprite Renders:
 *   14. starweaver — Starweaver: Deep shadowed hood, golden head halo, astronomical indigo robes, tilted golden waist astrolabe rings, tall Sun-Star staff
 *   15. indie      — Indie Jones: Angled leather fedora, open leather jacket + billowing duster coat tails, khaki shirt, crossbody satchel, coiled bullwhip
 *   16. sora       — Sora Gateguard: Spiky brown hair, open black zip-hoodie + white tee, red shorts + blue hip pouches, chunky yellow shoes, Kingdom Keyblade
 *   17. porkking   — Pork King: Bare rosy-pink belly, crimson-gold royal cape, gold ruby medallion chain, pig snout/tusks/ears + crown, giant meat drumstick scepter
 */
import * as THREE from 'three';
import {
  createHumanoidSkeleton,
  captureRestPose,
  applyAnatomicalPose,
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
 * 14. STARWEAVER — Shadowed Cosmic Sorcerer + Golden Halo + Astrolabe Rings
 * ============================================================================ */
const STAR_MATS = {
  robe:      { baseHex: '#1e2145', shadowHex: '#090a1c', hiHex: '#474e94', accentHex: '#fde047', bank: 'cloth', detailPattern: 'filigree' },
  mantle:    { baseHex: '#2b2f5e', shadowHex: '#11132b', hiHex: '#636ab8', accentHex: '#facc15', bank: 'armor', detailPattern: 'filigree' },
  gold:      { baseHex: '#eab308', shadowHex: '#854d0e', hiHex: '#fef08a', bank: 'gold' },
  starGlow:  { baseHex: '#fef08a', shadowHex: '#d97706', hiHex: '#ffffff', bank: 'glow', emissive: true },
  shadow:    { baseHex: '#060712', shadowHex: '#020206', hiHex: '#1e1b4b', bank: 'dark' }
};

export function createStarweaver3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.18, spineH: 0.21, chestH: 0.26, neckY: 0.24,
    shoulderX: 0.25, shoulderY: 0.22, upperArmL: 0.36, forearmL: 0.35,
    hipX: 0.11, thighL: 0.56, calfL: 0.54
  });
  const { bones, addSocket } = rig;

  // Tall Billowing Astronomical Robes & Filigree Mantle
  const skirt = makePartMesh(
    createUpwardLatheGeo([[0, 0.46], [0.28, 0.34], [0.65, 0.21], [1, 0.145]], 1.16, 16, 1.06, 0.88),
    STAR_MATS.robe, 'STAR_COSMIC_ROBE'
  );
  skirt.position.set(0, -1.16, 0);
  bones.pelvis.add(skirt);
  bones.chest.add(makePartMesh(createUpwardLatheGeo([[0, 0.15], [0.55, 0.22], [1, 0.15]], 0.38, 14), STAR_MATS.mantle, 'STAR_CHEST'));
  bones.skirt_back.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.40 + v * 0.50, (v) => -0.04 - v * 0.20, () => 0, 1.10, 7, 5, 0.08),
    STAR_MATS.robe, 'STAR_CLOAK_BACK'
  ));
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const pad = makePartMesh(new THREE.SphereGeometry(0.145, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), STAR_MATS.mantle, `STAR_MANTLE_${side}`);
    pad.scale.set(1.26, 0.68, 0.96);
    pad.position.set(sgn * 0.25, 0.24, 0);
    bones.chest.add(pad);
    // Secondary scalloped celestial shoulder wing-lame & hanging gold astro-ribbon
    const upperLame = makePartMesh(
      createExtrudedGeo([[0, 0], [sgn * 0.22, 0.14], [sgn * 0.30, 0.04], [sgn * 0.16, -0.05]], 0.036, 0.008),
      STAR_MATS.gold, `STAR_SHOULDER_CREST_${side}`
    );
    upperLame.position.set(sgn * 0.18, 0.27, -0.02);
    upperLame.rotation.y = -sgn * 0.18;
    bones.chest.add(upperLame);
    const frontStole = makePartMesh(
      createCurvedPanelGeo((v) => 0.11 + v * 0.04, (v) => 0.17 + v * 0.12, (v) => sgn * (0.12 + v * 0.06), 1.06, 6, 3, 0.03),
      STAR_MATS.mantle, `STAR_FRONT_STOLE_${side}`
    );
    frontStole.position.set(0, 0.04, 0.02);
    bones.pelvis.add(frontStole);
    const hemWeight = makePartMesh(new THREE.OctahedronGeometry(0.042, 0), STAR_MATS.gold, `STAR_STOLE_WEIGHT_${side}`);
    hemWeight.position.set(sgn * 0.18, -0.98, 0.29);
    bones.pelvis.add(hemWeight);
  }

  // Gilded Zodiac Pectoral Gorget + Central Sunburst Chest Brooch
  const gorget = makePartMesh(new THREE.TorusGeometry(0.185, 0.026, 7, 16), STAR_MATS.gold, 'STAR_ZODIAC_GORGET');
  gorget.rotation.x = Math.PI * 0.5;
  gorget.position.set(0, 0.28, 0.02);
  bones.chest.add(gorget);
  const chestBrooch = makePartMesh(new THREE.OctahedronGeometry(0.065, 0), STAR_MATS.starGlow, 'STAR_CHEST_BROOCH');
  chestBrooch.scale.set(1.0, 1.35, 0.45);
  chestBrooch.position.set(0, 0.19, 0.21);
  bones.chest.add(chestBrooch);

  // Wide Tilted Golden Astrolabe Rings Orbiting Waist!
  const waistRing1 = makePartMesh(new THREE.TorusGeometry(0.68, 0.018, 6, 32), STAR_MATS.gold, 'STAR_WAIST_ASTROLABE_1');
  waistRing1.position.set(0, 0.08, 0.02);
  waistRing1.rotation.set(1.22, 0.36, 0.18);
  bones.pelvis.add(waistRing1);
  const waistRing2 = makePartMesh(new THREE.TorusGeometry(0.54, 0.015, 6, 28), STAR_MATS.starGlow, 'STAR_WAIST_ASTROLABE_2');
  waistRing2.position.set(0, 0.10, 0.02);
  waistRing2.rotation.set(1.36, -0.44, -0.14);
  bones.pelvis.add(waistRing2);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.5;
    const node = makePartMesh(new THREE.OctahedronGeometry(0.052, 0), STAR_MATS.starGlow, `STAR_ORBIT_NODE_${i}`);
    node.position.set(Math.cos(a) * 0.68, 0.08 + Math.sin(a) * 0.22, Math.sin(a) * 0.38);
    bones.pelvis.add(node);
  }

  // Deep Shadowed Hood + Sculpted Pointed Cowl Brim + Glowing Slit Eyes + Sunburst Celestial Halo!
  const cowl = makePartMesh(new THREE.SphereGeometry(0.145, 10, 8), STAR_MATS.shadow, 'STAR_HOOD_VOID');
  cowl.position.set(0, 0.12, 0.02);
  bones.head.add(cowl);
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const eye = makePartMesh(new THREE.BoxGeometry(0.052, 0.018, 0.03), STAR_MATS.starGlow, `STAR_SLIT_EYE_${side}`, { forceGlyph: '-' });
    eye.position.set(sgn * 0.048, 0.135, 0.155);
    eye.rotation.z = sgn * 0.16;
    bones.head.add(eye);
  }
  const hood = makePartMesh(new THREE.SphereGeometry(0.185, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.72), STAR_MATS.mantle, 'STAR_HOOD');
  hood.scale.set(1.06, 1.15, 1.18);
  hood.position.set(0, 0.16, -0.02);
  hood.rotation.x = -0.28;
  bones.head.add(hood);
  const hoodBrim = makePartMesh(new THREE.TorusGeometry(0.155, 0.022, 6, 16, Math.PI * 1.45), STAR_MATS.gold, 'STAR_HOOD_BRIM');
  hoodBrim.position.set(0, 0.14, 0.10);
  hoodBrim.rotation.z = -0.72;
  bones.head.add(hoodBrim);
  const hoodTip = makePartMesh(new THREE.ConeGeometry(0.135, 0.28, 8), STAR_MATS.robe, 'STAR_HOOD_PEAK');
  hoodTip.position.set(0, 0.30, -0.10);
  hoodTip.rotation.x = -0.68;
  bones.head.add(hoodTip);
  const halo = makePartMesh(new THREE.TorusGeometry(0.32, 0.022, 7, 28), STAR_MATS.gold, 'STAR_HEAD_HALO');
  halo.position.set(0, 0.22, -0.14);
  bones.head.add(halo);
  const haloInner = makePartMesh(new THREE.TorusGeometry(0.24, 0.012, 6, 20), STAR_MATS.starGlow, 'STAR_HEAD_HALO_INNER');
  haloInner.position.set(0, 0.22, -0.14);
  bones.head.add(haloInner);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rayH = i % 2 === 0 ? 0.15 : 0.095;
    const ray = makePartMesh(new THREE.ConeGeometry(0.022, rayH, 4), i % 2 === 0 ? STAR_MATS.gold : STAR_MATS.starGlow, `STAR_HALO_RAY_${i}`);
    ray.position.set(Math.cos(a) * (0.35 + rayH * 0.32), 0.22 + Math.sin(a) * (0.35 + rayH * 0.32), -0.14);
    ray.rotation.z = a - Math.PI * 0.5;
    bones.head.add(ray);
  }

  addSculptedHumanLimbs(bones, {
    upperArm: STAR_MATS.robe,
    forearm: STAR_MATS.mantle,
    trim: STAR_MATS.gold,
    skin: STAR_MATS.shadow
  }, 'STAR', {
    upperArmL: 0.36, forearmL: 0.35, armScale: 0.92, includeLegs: false
  });
  for (const [side, fArm] of [['R', bones.forearm_R], ['L', bones.forearm_L]]) {
    const cuff = makePartMesh(new THREE.CylinderGeometry(0.072, 0.115, 0.14, 10), STAR_MATS.mantle, `STAR_CUFF_FLARE_${side}`);
    cuff.position.set(0, -0.26, 0);
    fArm.add(cuff);
    const cuffRim = makePartMesh(new THREE.TorusGeometry(0.112, 0.016, 6, 12), STAR_MATS.gold, `STAR_CUFF_RIM_${side}`);
    cuffRim.rotation.x = Math.PI * 0.5;
    cuffRim.position.set(0, -0.32, 0);
    fArm.add(cuffRim);
  }

  // Tall Golden Sun-Star Astrolabe Staff (Left Hand weapon_L) + Cosmic Orb (Right Hand weapon_R)
  const staff = new THREE.Group();
  staff.position.set(0, 0, 0.06);
  staff.add(makePartMesh(new THREE.CylinderGeometry(0.020, 0.024, 1.48, 8), STAR_MATS.gold, 'STAR_STAFF_SHAFT'));
  const staffCollar = makePartMesh(new THREE.TorusGeometry(0.055, 0.018, 6, 10), STAR_MATS.gold, 'STAR_STAFF_COLLAR');
  staffCollar.rotation.x = Math.PI * 0.5;
  staffCollar.position.set(0, 0.62, 0);
  staff.add(staffCollar);
  const ringTop = makePartMesh(new THREE.TorusGeometry(0.175, 0.022, 6, 18), STAR_MATS.gold, 'STAR_STAFF_RING_OUT');
  ringTop.position.set(0, 0.80, 0);
  staff.add(ringTop);
  const ringIn = makePartMesh(new THREE.TorusGeometry(0.105, 0.016, 6, 14), STAR_MATS.starGlow, 'STAR_STAFF_RING_IN');
  ringIn.position.set(0, 0.80, 0);
  ringIn.rotation.y = 0.65;
  staff.add(ringIn);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const prong = makePartMesh(new THREE.ConeGeometry(0.022, 0.11, 4), STAR_MATS.gold, `STAR_STAFF_PRONG_${i}`);
    prong.position.set(Math.cos(a) * 0.21, 0.80 + Math.sin(a) * 0.21, 0);
    prong.rotation.z = a - Math.PI * 0.5;
    staff.add(prong);
  }
  const starApex = makePartMesh(new THREE.OctahedronGeometry(0.092, 0), STAR_MATS.starGlow, 'STAR_STAFF_CORE');
  starApex.position.set(0, 0.80, 0);
  staff.add(starApex);
  bones.weapon_L.add(staff);

  const weaveOrb = makePartMesh(new THREE.OctahedronGeometry(0.09, 0), STAR_MATS.starGlow, 'STAR_WEAVE_ORB');
  weaveOrb.position.set(0, -0.02, 0.08);
  bones.weapon_R.add(weaveOrb);
  const weaveRing = makePartMesh(new THREE.TorusGeometry(0.135, 0.014, 5, 14), STAR_MATS.gold, 'STAR_WEAVE_RING');
  weaveRing.position.set(0, -0.02, 0.08);
  weaveRing.rotation.set(0.7, 0.4, 0.2);
  bones.weapon_R.add(weaveRing);

  bones.upper_arm_R.rotation.set(-0.46, 0.16, -0.24);
  bones.forearm_R.rotation.set(-0.68, 0, 0);
  bones.upper_arm_L.rotation.set(-0.34, -0.14, 0.24);
  bones.forearm_L.rotation.set(-0.52, 0, 0);

  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', bones.chest, 0, 0.18, 0.20);
  addSocket('CROWN_APEX', bones.head, 0, 0.44, -0.08);
  addSocket('WEAPON_TIP_R', bones.weapon_R, 0, -0.04, 0.10);
  addSocket('WEAPON_GRIP_L', staff, 0, 0.0, 0);
  addSocket('HAND_CAST_L', staff, 0, 0.94, 0);
  addSocket('BACK_WING_L', bones.chest, 0.56, 0.30, -0.18);
  addSocket('BACK_WING_R', bones.chest, -0.56, 0.30, -0.18);

  captureRestPose(rig);
  return rig;
}

/* ============================================================================
 * 15. INDIE JONES — Angled Fedora + Duster Jacket + Satchel + Coiled Bullwhip
 * ============================================================================ */
const INDIE_MATS = {
  leather: { baseHex: '#5c3419', shadowHex: '#241207', hiHex: '#9c6034', accentHex: '#eab308', bank: 'armor', detailPattern: 'filigree' },
  duster:  { baseHex: '#442815', shadowHex: '#1a0e06', hiHex: '#7c4c2a', bank: 'cloth', detailPattern: 'pleats' },
  khaki:   { baseHex: '#cbb38a', shadowHex: '#736044', hiHex: '#fef3c7', bank: 'cloth' },
  pants:   { baseHex: '#3f3b37', shadowHex: '#1a1816', hiHex: '#78716c', bank: 'cloth' },
  whip:    { baseHex: '#783f18', shadowHex: '#331807', hiHex: '#c2783e', bank: 'gold' },
  skin:    { baseHex: '#e2bfa2', shadowHex: '#8d6548', hiHex: '#fff1e6', bank: 'skin' },
  eye:     { baseHex: '#fde047', shadowHex: '#ca8a04', hiHex: '#ffffff', bank: 'glow', emissive: true }
};

export function createIndie3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.16, spineH: 0.20, chestH: 0.26, neckY: 0.24,
    shoulderX: 0.25, shoulderY: 0.22, upperArmL: 0.37, forearmL: 0.35,
    hipX: 0.125, thighL: 0.56, calfL: 0.56
  });
  const { bones, addSocket } = rig;

  // Khaki Expedition Shirt + Open Weathered Leather Duster Jacket + Billowing Coat Tails
  bones.pelvis.add(makePartMesh(createUpwardLatheGeo([[0, 0.145], [1, 0.138]], 0.24, 12), INDIE_MATS.pants, 'INDIE_HIP'));
  const belt = makePartMesh(new THREE.TorusGeometry(0.155, 0.022, 6, 14), INDIE_MATS.leather, 'INDIE_BELT');
  belt.rotation.x = Math.PI * 0.5;
  belt.position.set(0, 0.06, 0);
  bones.pelvis.add(belt);
  const shirt = makePartMesh(createUpwardLatheGeo([[0, 0.14], [0.55, 0.19], [1, 0.14]], 0.36, 12), INDIE_MATS.khaki, 'INDIE_KHAKI_SHIRT');
  bones.chest.add(shirt);
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const lapel = makePartMesh(new THREE.BoxGeometry(0.11, 0.38, 0.25), INDIE_MATS.leather, `INDIE_JACKET_${side}`);
    lapel.position.set(sgn * 0.135, 0.16, 0.01);
    bones.chest.add(lapel);
  }
  const satchelStrap = makePartMesh(new THREE.BoxGeometry(0.055, 0.52, 0.28), INDIE_MATS.leather, 'INDIE_SATCHEL_STRAP');
  satchelStrap.position.set(0, 0.14, 0.02);
  satchelStrap.rotation.z = -0.62;
  bones.chest.add(satchelStrap);
  const satchelBag = makePartMesh(new THREE.BoxGeometry(0.15, 0.20, 0.12), INDIE_MATS.leather, 'INDIE_SATCHEL_POUCH');
  satchelBag.position.set(0.20, -0.02, 0.04);
  bones.pelvis.add(satchelBag);

  // Flowing Explorer Coat Tails behind legs (open in front so legs show cleanly!)
  bones.skirt_back.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.34 + v * 0.28, (v) => -0.04 - v * 0.20, () => 0, 0.78, 6, 4, 0.06),
    INDIE_MATS.duster, 'INDIE_COAT_TAIL_BACK'
  ));
  for (const [sgn, side, sb] of [[-1, 'R', bones.skirt_R], [1, 'L', bones.skirt_L]]) {
    sb.add(makePartMesh(
      createCurvedPanelGeo((v) => 0.16 + v * 0.14, (v) => -0.04 - v * 0.08, (v) => sgn * (0.04 + v * 0.14), 0.72, 6, 3, 0.04),
      INDIE_MATS.duster, `INDIE_COAT_TAIL_${side}`
    ));
  }

  // Head + Angled Classic Leather Fedora
  buildSculptedHeadParts(bones.head, INDIE_MATS.skin, INDIE_MATS.eye, 'INDIE', 0.82);
  const brim = makePartMesh(new THREE.CylinderGeometry(0.32, 0.34, 0.026, 14), INDIE_MATS.leather, 'INDIE_FEDORA_BRIM');
  brim.position.set(0, 0.23, 0.02);
  brim.rotation.set(0.14, 0, -0.08);
  bones.head.add(brim);
  const hatBand = makePartMesh(new THREE.TorusGeometry(0.155, 0.018, 5, 14), INDIE_MATS.duster, 'INDIE_FEDORA_BAND');
  hatBand.rotation.x = Math.PI * 0.5;
  hatBand.position.set(0, 0.26, 0.01);
  bones.head.add(hatBand);
  const hatCrown = makePartMesh(new THREE.CylinderGeometry(0.125, 0.155, 0.16, 12), INDIE_MATS.leather, 'INDIE_FEDORA_CROWN');
  hatCrown.position.set(0, 0.33, 0);
  hatCrown.rotation.z = -0.08;
  bones.head.add(hatCrown);

  addSculptedHumanLimbs(bones, {
    upperArm: INDIE_MATS.leather,
    forearm: INDIE_MATS.leather,
    trim: INDIE_MATS.khaki,
    skin: INDIE_MATS.skin,
    thigh: INDIE_MATS.pants,
    calf: INDIE_MATS.pants,
    boots: INDIE_MATS.leather
  }, 'INDIE', {
    upperArmL: 0.37, forearmL: 0.35, thighL: 0.56, calfL: 0.56,
    armScale: 0.96, legScale: 0.98
  });

  // Coiled Multi-Loop Leather Bullwhip (Right Hand weapon_R)
  const whip = new THREE.Group();
  whip.position.set(0, 0, 0.05);
  whip.add(makePartMesh(new THREE.CylinderGeometry(0.022, 0.026, 0.26, 7), INDIE_MATS.leather, 'INDIE_WHIP_HANDLE'));
  for (let i = 0; i < 3; i++) {
    const coil = makePartMesh(new THREE.TorusGeometry(0.145 - i * 0.018, 0.018, 6, 14), INDIE_MATS.whip, `INDIE_WHIP_COIL_${i}`);
    coil.position.set(0, -0.14, 0.02 + i * 0.014);
    coil.rotation.y = 0.38;
    whip.add(coil);
  }
  const lash = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.26, 0.04),
    new THREE.Vector3(-0.18, -0.44, 0.18),
    new THREE.Vector3(0.06, -0.58, 0.38)
  ]);
  whip.add(makePartMesh(new THREE.TubeGeometry(lash, 10, 0.016, 6, false), INDIE_MATS.whip, 'INDIE_WHIP_TIP'));
  bones.weapon_R.add(whip);

  // Ready Adventurer Stance
  bones.upper_arm_R.rotation.set(-0.36, 0.14, -0.22);
  bones.forearm_R.rotation.set(-0.62, 0, 0);
  bones.upper_arm_L.rotation.set(-0.24, -0.12, 0.20);
  bones.forearm_L.rotation.set(-0.44, 0, 0);

  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', bones.chest, 0, 0.18, 0.18);
  addSocket('CROWN_APEX', bones.head, 0, 0.44, 0);
  addSocket('WEAPON_GRIP_R', whip, 0, 0, 0);
  addSocket('WEAPON_TIP_R', whip, 0.06, -0.56, 0.38);
  addSocket('HAND_CAST_L', bones.hand_L, 0, -0.02, 0.08);
  addSocket('BACK_WING_L', bones.chest, 0.28, 0.22, -0.16);
  addSocket('BACK_WING_R', bones.chest, -0.28, 0.22, -0.16);

  captureRestPose(rig);
  return rig;
}

export function applyIndiePose3D(rig, atkId, fi) {
  if (atkId === 'A06') {
    // A06 Rolling Temple Boulder Trap: Indie cracks whip high overhead to trip idol pedestal, then ducks & sprints clear!
    const f = clampFrame(fi);
    const snap = [0, 0.32, 0.70, 0.96, 1.0, 0.84, 0.28, 0, 0, 0, 0, 0, 0, 0, 0, 0][f];
    const duck = [0, 0, 0, 0, 0, 0.24, 0.72, 1.0, 0.96, 0.82, 0.62, 0.42, 0.24, 0.10, 0.03, 0][f];
    applyAnatomicalPose(rig, {
      liftY: snap * 0.08 - duck * 0.24,
      lungeZ: -snap * 0.14 + duck * 0.36,
      shiftX: duck * 0.14,
      pelvisYaw: -snap * 0.36 + duck * 0.52,
      spineYaw: -snap * 0.44 + duck * 0.62,
      spinePitch: -snap * 0.22 + duck * 0.56,
      headPitch: -snap * 0.18 + duck * 0.24,
      armRFwd: snap * 1.88 + duck * 0.48,
      armROut: snap * 0.44 + duck * 0.36,
      elbowRBend: snap * 0.22 + duck * 0.65,
      armLFwd: snap * 0.42 + duck * 1.12,
      armLOut: 0.28 + duck * 0.42,
      elbowLBend: 0.36 + duck * 0.52,
      thighRFwd: duck * 0.56,
      kneeRBend: duck * 0.68,
      thighLFwd: -duck * 0.38,
      kneeLBend: duck * 0.52,
      cloakFlow: snap * 0.42 + duck * 0.88
    });
    return;
  }
  applyCustom16FramePose(rig, atkId, fi, {});
}

/* ============================================================================
 * 16. SORA GATEGUARD — Spiky Brown Hair + Black Hoodie + Red Shorts + Yellow Shoes + Keyblade
 * ============================================================================ */
const SORA_MATS = {
  skin:     { baseHex: '#f1d5c2', shadowHex: '#a67b63', hiHex: '#ffffff', bank: 'skin' },
  hair:     { baseHex: '#7a4b2a', shadowHex: '#3b200e', hiHex: '#b87c52', accentHex: '#d69e74', bank: 'hair', detailPattern: 'hair_waves' },
  hoodie:   { baseHex: '#232833', shadowHex: '#0b0e14', hiHex: '#4f586b', bank: 'cloth', detailPattern: 'pleats' },
  whiteTee: { baseHex: '#eef2f6', shadowHex: '#94a3b8', hiHex: '#ffffff', bank: 'cloth' },
  redShorts:{ baseHex: '#d63636', shadowHex: '#6b1212', hiHex: '#f87171', bank: 'cloth', detailPattern: 'pleats' },
  bluePouch:{ baseHex: '#3268b8', shadowHex: '#152f59', hiHex: '#60a5fa', bank: 'armor' },
  goldShoe: { baseHex: '#eab308', shadowHex: '#854d0e', hiHex: '#fef08a', bank: 'gold' },
  silver:   { baseHex: '#cbd5e1', shadowHex: '#475569', hiHex: '#ffffff', bank: 'metal' },
  eyeBlue:  { baseHex: '#38bdf8', shadowHex: '#0284c7', hiHex: '#ffffff', bank: 'glow', emissive: true }
};

export function createSora3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.04, spineH: 0.18, chestH: 0.24, neckY: 0.23,
    shoulderX: 0.23, shoulderY: 0.20, upperArmL: 0.34, forearmL: 0.32,
    hipX: 0.12, thighL: 0.48, calfL: 0.48
  });
  const { bones, addSocket } = rig;

  // Bright Crimson-Red Baggy Shorts + Waist Belt + Blue Hip Pouches
  const pelvisShorts = makePartMesh(createUpwardLatheGeo([[0, 0.17], [1, 0.16]], 0.24, 12), SORA_MATS.redShorts, 'SORA_SHORTS_WAIST');
  bones.pelvis.add(pelvisShorts);
  const belt = makePartMesh(new THREE.TorusGeometry(0.175, 0.020, 6, 14), SORA_MATS.hoodie, 'SORA_BELT');
  belt.rotation.x = Math.PI * 0.5;
  belt.position.set(0, 0.10, 0);
  bones.pelvis.add(belt);
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const pouch = makePartMesh(new THREE.BoxGeometry(0.11, 0.15, 0.11), SORA_MATS.bluePouch, `SORA_BLUE_POUCH_${side}`);
    pouch.position.set(sgn * 0.20, 0.04, 0.02);
    bones.pelvis.add(pouch);
  }

  // Open Black Zip-Hoodie Over White Inner Tee + High Upturned Collar
  const innerTee = makePartMesh(createUpwardLatheGeo([[0, 0.145], [0.55, 0.18], [1, 0.14]], 0.34, 12), SORA_MATS.whiteTee, 'SORA_WHITE_TEE');
  bones.chest.add(innerTee);
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const sideJacket = makePartMesh(new THREE.BoxGeometry(0.125, 0.36, 0.24), SORA_MATS.hoodie, `SORA_HOODIE_${side}`);
    sideJacket.position.set(sgn * 0.115, 0.14, 0.0);
    bones.chest.add(sideJacket);
  }
  const jacketBack = makePartMesh(new THREE.BoxGeometry(0.32, 0.36, 0.12), SORA_MATS.hoodie, 'SORA_HOODIE_BACK');
  jacketBack.position.set(0, 0.14, -0.09);
  bones.chest.add(jacketBack);
  const collar = makePartMesh(new THREE.CylinderGeometry(0.16, 0.13, 0.12, 10, 1, true, Math.PI * 0.25, Math.PI * 1.5), SORA_MATS.hoodie, 'SORA_HOOD_COLLAR');
  collar.position.set(0, 0.29, -0.02);
  bones.chest.add(collar);

  // Youthful Face + Wild Spiky Chestnut-Brown Hair!
  bones.neck.add(makePartMesh(createUpwardLatheGeo([[0, 0.052], [1, 0.048]], 0.12, 8), SORA_MATS.skin, 'SORA_NECK'));
  buildSculptedHeadParts(bones.head, SORA_MATS.skin, SORA_MATS.eyeBlue, 'SORA', 0.90);
  const hairBase = makePartMesh(new THREE.SphereGeometry(0.155, 10, 8), SORA_MATS.hair, 'SORA_HAIR_CAP');
  hairBase.position.set(0, 0.17, -0.02);
  bones.head.add(hairBase);
  for (let i = 0; i < 9; i++) {
    const a = ((i - 4) / 4) * 1.35;
    const h = 0.26 + (i % 2 === 0 ? 0.10 : 0.0);
    const sp = makePartMesh(new THREE.ConeGeometry(0.068, h, 5), SORA_MATS.hair, `SORA_HAIR_SPIKE_${i}`);
    sp.position.set(Math.sin(a) * 0.18, 0.24 + Math.cos(a) * 0.09, -0.04 + (i % 3 - 1) * 0.04);
    sp.rotation.z = -a * 0.92;
    sp.rotation.x = -0.20;
    bones.head.add(sp);
  }

  // Arms + Baggy Red Shorts Legs + Bare Shins + Iconic Oversized Chunky Yellow Shoes!
  addSculptedHumanLimbs(bones, {
    upperArm: SORA_MATS.hoodie,
    forearm: SORA_MATS.skin,
    trim: SORA_MATS.hoodie,
    skin: SORA_MATS.skin,
    thigh: SORA_MATS.redShorts,
    calf: SORA_MATS.skin,
    boots: SORA_MATS.goldShoe
  }, 'SORA', {
    upperArmL: 0.34, forearmL: 0.32, thighL: 0.48, calfL: 0.48,
    armScale: 0.94, legScale: 1.12, bootStyle: 'chunky'
  });

  // Oversized Golden-and-Silver Kingdom Keyblade (`weapon_R`)
  const keyblade = new THREE.Group();
  keyblade.position.set(0, 0.02, 0.06);
  keyblade.rotation.set(0.18, 0, 0.34);
  const shaft = makePartMesh(new THREE.CylinderGeometry(0.036, 0.040, 1.32, 8), SORA_MATS.silver, 'SORA_KEY_SHAFT');
  shaft.position.set(0, 0.62, 0);
  keyblade.add(shaft);
  const dGuard = makePartMesh(new THREE.BoxGeometry(0.28, 0.32, 0.055), SORA_MATS.goldShoe, 'SORA_KEY_GUARD_FRAME');
  dGuard.position.set(0, 0.04, 0);
  keyblade.add(dGuard);
  const teeth = makePartMesh(new THREE.BoxGeometry(0.24, 0.26, 0.05), SORA_MATS.goldShoe, 'SORA_KEY_TEETH');
  teeth.position.set(0.14, 1.14, 0);
  keyblade.add(teeth);
  const charm = makePartMesh(new THREE.SphereGeometry(0.055, 7, 6), SORA_MATS.silver, 'SORA_KEYCHAIN_CHARM');
  charm.position.set(0, -0.20, 0);
  keyblade.add(charm);
  bones.weapon_R.add(keyblade);

  bones.upper_arm_R.rotation.set(-0.46, 0.16, -0.18);
  bones.forearm_R.rotation.set(-0.76, 0, 0);
  bones.upper_arm_L.rotation.set(-0.44, -0.22, 0.14);
  bones.forearm_L.rotation.set(-0.78, 0, 0);

  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', bones.chest, 0, 0.16, 0.20);
  addSocket('CROWN_APEX', bones.head, 0, 0.42, 0);
  addSocket('WEAPON_GRIP_R', keyblade, 0, 0.04, 0);
  addSocket('WEAPON_TIP_R', keyblade, 0, 1.28, 0);
  addSocket('HAND_CAST_L', bones.hand_L, 0, -0.02, 0.08);
  addSocket('BACK_WING_L', bones.chest, 0.30, 0.22, -0.16);
  addSocket('BACK_WING_R', bones.chest, -0.30, 0.22, -0.16);

  captureRestPose(rig);
  return rig;
}

/* ============================================================================
 * 17. PORK KING — Rosy Bare-Bellied Pig Monarch + Crimson Cape + Drumstick Scepter
 * ============================================================================ */
const PORK_MATS = {
  pinkSkin: { baseHex: '#f6b3a8', shadowHex: '#b3665d', hiHex: '#ffe6e0', bank: 'skin' },
  capeRed:  { baseHex: '#9f1239', shadowHex: '#450716', hiHex: '#e11d48', accentHex: '#facc15', bank: 'cloth', detailPattern: 'pleats' },
  iron:     { baseHex: '#475569', shadowHex: '#18202c', hiHex: '#94a3b8', accentHex: '#eab308', bank: 'metal', detailPattern: 'filigree' },
  gold:     { baseHex: '#eab308', shadowHex: '#854d0e', hiHex: '#fef08a', bank: 'gold' },
  ruby:     { baseHex: '#dc2626', shadowHex: '#7f1d1d', hiHex: '#fca5a5', bank: 'glow', emissive: true },
  meat:     { baseHex: '#c87732', shadowHex: '#63300c', hiHex: '#f7be7c', bank: 'armor' },
  bone:     { baseHex: '#f1ede4', shadowHex: '#9c9282', hiHex: '#ffffff', bank: 'armor' },
  darkHoof: { baseHex: '#3f2e26', shadowHex: '#18100c', hiHex: '#6e5246', bank: 'dark' }
};

export function createPorkKing3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 0.90, spineH: 0.20, chestH: 0.30, neckY: 0.24,
    shoulderX: 0.36, shoulderY: 0.22, upperArmL: 0.34, forearmL: 0.32,
    hipX: 0.17, thighL: 0.44, calfL: 0.42
  });
  const { bones, addSocket } = rig;

  // Exposed Plump Rosy-Pink Bare Belly Framed by Open Crimson-Gold Royal Vest Lapels & Gilded Waist Tassets!
  const belly = makePartMesh(new THREE.SphereGeometry(0.39, 14, 12), PORK_MATS.pinkSkin, 'PORK_BARE_BELLY');
  belly.scale.set(1.12, 1.04, 1.04);
  belly.position.set(0, 0.12, 0.04);
  bones.pelvis.add(belly);
  const chest = makePartMesh(createUpwardLatheGeo([[0, 0.34], [0.5, 0.36], [1, 0.24]], 0.36, 12), PORK_MATS.pinkSkin, 'PORK_BARE_CHEST');
  bones.chest.add(chest);

  // Open Royal Crimson Velvet Vest Lapels + Gold Edging Flanking the Bare Belly (compound shapes breaking round torso!)
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const vestFlank = makePartMesh(
      createExtrudedGeo([[0, -0.34], [sgn * 0.24, -0.30], [sgn * 0.28, 0.28], [sgn * 0.08, 0.34]], 0.065, 0.012),
      PORK_MATS.capeRed, `PORK_VEST_LAPEL_${side}`
    );
    vestFlank.position.set(sgn * 0.19, 0.06, 0.27);
    vestFlank.rotation.y = -sgn * 0.56;
    bones.chest.add(vestFlank);
    const vestGoldTrim = makePartMesh(new THREE.BoxGeometry(0.036, 0.58, 0.055), PORK_MATS.gold, `PORK_VEST_TRIM_${side}`);
    vestGoldTrim.position.set(sgn * 0.21, 0.06, 0.33);
    vestGoldTrim.rotation.y = -sgn * 0.42;
    bones.chest.add(vestGoldTrim);
    // Scalloped crimson & gold royal hip tassets + leather straps
    const tasset = makePartMesh(
      createExtrudedGeo([[-0.12, 0], [0.12, 0], [0.15, -0.30], [0, -0.38], [-0.15, -0.30]], 0.045, 0.008),
      PORK_MATS.capeRed, `PORK_HIP_TASSET_${side}`
    );
    tasset.position.set(sgn * 0.34, -0.02, 0.14);
    tasset.rotation.y = sgn * 0.72;
    tasset.rotation.z = sgn * 0.16;
    bones.pelvis.add(tasset);
    const tassetTrim = makePartMesh(new THREE.BoxGeometry(0.24, 0.04, 0.06), PORK_MATS.gold, `PORK_TASSET_TRIM_${side}`);
    tassetTrim.position.set(sgn * 0.35, -0.26, 0.15);
    tassetTrim.rotation.y = sgn * 0.72;
    bones.pelvis.add(tassetTrim);
  }
  // Royal Crimson Loin-Tabard Apron Hanging Below the Gold Belt Buckle
  const loinTabard = makePartMesh(
    createExtrudedGeo([[-0.13, 0], [0.13, 0], [0.16, -0.32], [0, -0.42], [-0.16, -0.32]], 0.038, 0.008),
    PORK_MATS.capeRed, 'PORK_LOIN_TABARD'
  );
  loinTabard.position.set(0, -0.05, 0.39);
  bones.pelvis.add(loinTabard);

  const belt = makePartMesh(new THREE.TorusGeometry(0.41, 0.042, 7, 18), PORK_MATS.gold, 'PORK_ROYAL_BELT');
  belt.rotation.x = Math.PI * 0.5;
  belt.position.set(0, -0.02, 0.04);
  bones.pelvis.add(belt);
  const buckle = makePartMesh(new THREE.OctahedronGeometry(0.095, 0), PORK_MATS.gold, 'PORK_BELLY_CREST');
  buckle.scale.set(1.05, 1.15, 0.45);
  buckle.position.set(0, -0.02, 0.44);
  bones.pelvis.add(buckle);
  const buckleRuby = makePartMesh(new THREE.OctahedronGeometry(0.048, 0), PORK_MATS.ruby, 'PORK_BUCKLE_RUBY');
  buckleRuby.position.set(0, -0.02, 0.475);
  bones.pelvis.add(buckleRuby);

  // Gold Chain & Ruby Chest Medallion + Plush Fur Cape Collar
  const chain = makePartMesh(new THREE.TorusGeometry(0.24, 0.024, 6, 16), PORK_MATS.gold, 'PORK_GOLD_CHAIN');
  chain.rotation.x = Math.PI * 0.45;
  chain.position.set(0, 0.25, 0.08);
  bones.chest.add(chain);
  const medallion = makePartMesh(new THREE.CylinderGeometry(0.078, 0.078, 0.034, 10), PORK_MATS.ruby, 'PORK_RUBY_MEDALLION');
  medallion.rotation.x = Math.PI * 0.5;
  medallion.position.set(0, 0.14, 0.35);
  bones.chest.add(medallion);
  const furCollar = makePartMesh(new THREE.TorusGeometry(0.28, 0.068, 8, 16), PORK_MATS.bone, 'PORK_FUR_COLLAR');
  furCollar.rotation.x = Math.PI * 0.5;
  furCollar.position.set(0, 0.30, -0.02);
  bones.chest.add(furCollar);

  // Flowing Crimson Royal Velvet Cape Draped Over Shoulders
  const cape = makePartMesh(
    createCurvedPanelGeo((v) => 0.64 + v * 0.48, (v) => -0.06 - v * 0.22, () => 0, 1.12, 7, 5, 0.10),
    PORK_MATS.capeRed, 'PORK_ROYAL_CAPE'
  );
  cape.position.set(0, 0.26, -0.06);
  bones.chest.add(cape);
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const shoulderMantle = makePartMesh(new THREE.SphereGeometry(0.18, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.58), PORK_MATS.capeRed, `PORK_CAPE_MANTLE_${side}`);
    shoulderMantle.position.set(sgn * 0.32, 0.24, -0.02);
    bones.chest.add(shoulderMantle);
  }

  // Sculpted Boar King Head: Furrowed Brow Ridges, Cheek Jowls, Deep Nostrils, Bristled Mane Crest, Double Tusks & 5-Pt Gold Crown
  const head = makePartMesh(new THREE.SphereGeometry(0.23, 12, 10), PORK_MATS.pinkSkin, 'PORK_HEAD');
  head.scale.set(1.10, 0.94, 1.06);
  head.position.set(0, 0.15, 0.02);
  bones.head.add(head);
  const snout = makePartMesh(new THREE.CylinderGeometry(0.095, 0.115, 0.16, 12), PORK_MATS.pinkSkin, 'PORK_SNOUT');
  snout.rotation.x = Math.PI * 0.5;
  snout.position.set(0, 0.115, 0.245);
  bones.head.add(snout);
  const snoutBridge = makePartMesh(new THREE.BoxGeometry(0.14, 0.075, 0.16), PORK_MATS.pinkSkin, 'PORK_SNOUT_BRIDGE');
  snoutBridge.position.set(0, 0.175, 0.20);
  snoutBridge.rotation.x = 0.28;
  bones.head.add(snoutBridge);
  const lowerJaw = makePartMesh(new THREE.BoxGeometry(0.22, 0.085, 0.18), PORK_MATS.pinkSkin, 'PORK_LOWER_JAW');
  lowerJaw.position.set(0, 0.035, 0.165);
  bones.head.add(lowerJaw);
  for (let m = 0; m < 4; m++) {
    const bristle = makePartMesh(new THREE.ConeGeometry(0.055, 0.18, 5), PORK_MATS.darkHoof, `PORK_MANE_CREST_${m}`);
    bristle.position.set(0, 0.29 - m * 0.06, -0.15 - m * 0.045);
    bristle.rotation.x = -0.85 - m * 0.14;
    bones.head.add(bristle);
  }
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const brow = makePartMesh(new THREE.BoxGeometry(0.105, 0.044, 0.075), PORK_MATS.darkHoof, `PORK_BROW_RIDGE_${side}`);
    brow.position.set(sgn * 0.095, 0.225, 0.205);
    brow.rotation.z = -sgn * 0.26;
    bones.head.add(brow);
    const eye = makePartMesh(new THREE.SphereGeometry(0.026, 6, 5), PORK_MATS.gold, `PORK_EYE_${side}`, { forceGlyph: '@' });
    eye.position.set(sgn * 0.092, 0.19, 0.22);
    bones.head.add(eye);
    const nostril = makePartMesh(new THREE.SphereGeometry(0.022, 6, 5), PORK_MATS.darkHoof, `PORK_NOSTRIL_${side}`);
    nostril.position.set(sgn * 0.042, 0.125, 0.325);
    bones.head.add(nostril);
    const jowl = makePartMesh(new THREE.SphereGeometry(0.105, 8, 7), PORK_MATS.pinkSkin, `PORK_JOWL_${side}`);
    jowl.scale.set(0.95, 0.85, 0.90);
    jowl.position.set(sgn * 0.175, 0.075, 0.11);
    bones.head.add(jowl);
    const ear = makePartMesh(new THREE.ConeGeometry(0.075, 0.18, 5), PORK_MATS.pinkSkin, `PORK_EAR_${side}`);
    ear.position.set(sgn * 0.22, 0.29, -0.01);
    ear.rotation.z = -sgn * 0.92;
    bones.head.add(ear);
    const tuskMain = makePartMesh(new THREE.ConeGeometry(0.034, 0.16, 6), PORK_MATS.bone, `PORK_TUSK_${side}`);
    tuskMain.position.set(sgn * 0.125, 0.135, 0.235);
    tuskMain.rotation.z = -sgn * 0.48;
    tuskMain.rotation.x = 0.22;
    bones.head.add(tuskMain);
    const tuskSide = makePartMesh(new THREE.ConeGeometry(0.024, 0.10, 5), PORK_MATS.bone, `PORK_CHEEK_TUSK_${side}`);
    tuskSide.position.set(sgn * 0.17, 0.085, 0.195);
    tuskSide.rotation.z = -sgn * 0.78;
    bones.head.add(tuskSide);
  }
  const crown = makePartMesh(new THREE.CylinderGeometry(0.14, 0.122, 0.11, 10), PORK_MATS.gold, 'PORK_CROWN');
  crown.position.set(0, 0.37, 0);
  bones.head.add(crown);
  const crownVelvet = makePartMesh(new THREE.SphereGeometry(0.115, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), PORK_MATS.capeRed, 'PORK_CROWN_VELVET');
  crownVelvet.position.set(0, 0.40, 0);
  bones.head.add(crownVelvet);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const pt = makePartMesh(new THREE.ConeGeometry(0.030, 0.12, 5), PORK_MATS.gold, `PORK_CROWN_PT_${i}`);
    pt.position.set(Math.cos(a) * 0.12, 0.47, Math.sin(a) * 0.12);
    bones.head.add(pt);
  }

  addSculptedHumanLimbs(bones, {
    upperArm: PORK_MATS.pinkSkin,
    forearm: PORK_MATS.pinkSkin,
    trim: PORK_MATS.gold,
    skin: PORK_MATS.pinkSkin,
    thigh: PORK_MATS.pinkSkin,
    calf: PORK_MATS.pinkSkin,
    boots: PORK_MATS.darkHoof
  }, 'PORK', {
    upperArmL: 0.34, forearmL: 0.32, thighL: 0.44, calfL: 0.42,
    armScale: 1.38, legScale: 1.34
  });

  // Riveted Iron & Gold Forearm Vambraces + Tiered Flanged Butcher Shoulder Pauldrons
  for (const [side, fArm] of [['R', bones.forearm_R], ['L', bones.forearm_L]]) {
    const bracer = makePartMesh(new THREE.CylinderGeometry(0.115, 0.095, 0.20, 10), PORK_MATS.iron, `PORK_VAMBRACE_${side}`);
    bracer.position.set(0, -0.18, 0);
    fArm.add(bracer);
    const bracerBand = makePartMesh(new THREE.TorusGeometry(0.108, 0.018, 6, 12), PORK_MATS.gold, `PORK_VAMBRACE_BAND_${side}`);
    bracerBand.rotation.x = Math.PI * 0.5;
    bracerBand.position.set(0, -0.18, 0);
    fArm.add(bracerBand);
  }
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const ironCap = makePartMesh(new THREE.SphereGeometry(0.215, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), PORK_MATS.iron, `PORK_IRON_PAULDRON_${side}`);
    ironCap.position.set(sgn * 0.35, 0.27, 0.0);
    ironCap.rotation.z = -sgn * 0.28;
    bones.chest.add(ironCap);
    const pauldronRim = makePartMesh(new THREE.TorusGeometry(0.205, 0.024, 6, 14), PORK_MATS.gold, `PORK_PAULDRON_RIM_${side}`);
    pauldronRim.rotation.x = Math.PI * 0.5;
    pauldronRim.rotation.y = -sgn * 0.28;
    pauldronRim.position.set(sgn * 0.36, 0.25, 0.0);
    bones.chest.add(pauldronRim);
    const spike = makePartMesh(new THREE.ConeGeometry(0.042, 0.16, 5), PORK_MATS.gold, `PORK_PAULDRON_STUD_${side}`);
    spike.position.set(sgn * 0.46, 0.37, 0.02);
    spike.rotation.z = -sgn * 0.65;
    bones.chest.add(spike);
  }
  const noseRing = makePartMesh(new THREE.TorusGeometry(0.056, 0.016, 6, 12), PORK_MATS.gold, 'PORK_NOSE_RING');
  noseRing.position.set(0, 0.072, 0.328);
  bones.head.add(noseRing);

  // Giant Iron-Banded Roasted War-Haunch Cleaver Scepter (`weapon_R`)
  const drumstick = new THREE.Group();
  drumstick.position.set(0, 0.0, 0.06);
  drumstick.add(makePartMesh(new THREE.CylinderGeometry(0.038, 0.046, 0.64, 8), PORK_MATS.bone, 'PORK_DRUMSTICK_BONE'));
  const meatClub = makePartMesh(new THREE.SphereGeometry(0.22, 12, 10), PORK_MATS.meat, 'PORK_DRUMSTICK_MEAT');
  meatClub.scale.set(0.95, 1.38, 0.95);
  meatClub.position.set(0, 0.44, 0);
  drumstick.add(meatClub);
  for (const by of [0.34, 0.54]) {
    const ironBand = makePartMesh(new THREE.TorusGeometry(0.215, 0.026, 6, 12), PORK_MATS.iron, `PORK_CLUB_BAND_${by}`);
    ironBand.rotation.x = Math.PI * 0.5;
    ironBand.position.set(0, by, 0);
    drumstick.add(ironBand);
  }
  const clubCrownSpike = makePartMesh(new THREE.ConeGeometry(0.048, 0.16, 5), PORK_MATS.gold, 'PORK_CLUB_SPIKE');
  clubCrownSpike.position.set(0, 0.78, 0);
  drumstick.add(clubCrownSpike);
  const cleaverEdge = makePartMesh(
    createExtrudedGeo([[0.16, -0.20], [0.38, -0.15], [0.42, 0.18], [0.16, 0.24]], 0.030, 0.006),
    PORK_MATS.iron, 'PORK_CLEAVER_CREST'
  );
  cleaverEdge.position.set(0, 0.44, 0);
  drumstick.add(cleaverEdge);
  bones.weapon_R.add(drumstick);

  // Left-Hand Iron Butcher's Meat-Hook Ring (`weapon_L`, used in A04 Hook Pull & A03 Cauldron Heave)
  const meatHook = new THREE.Group();
  meatHook.position.set(0, -0.02, 0.06);
  meatHook.add(makePartMesh(new THREE.TorusGeometry(0.125, 0.022, 6, 12, Math.PI * 1.35), PORK_MATS.iron, 'PORK_BUTCHER_HOOK'));
  bones.weapon_L.add(meatHook);

  bones.upper_arm_R.rotation.set(-0.42, 0.12, -0.24);
  bones.forearm_R.rotation.set(-0.74, 0, 0);
  bones.upper_arm_L.rotation.set(-0.18, -0.12, 0.32);
  bones.forearm_L.rotation.set(-0.56, 0, 0);

  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', bones.chest, 0, 0.14, 0.34);
  addSocket('CROWN_APEX', bones.head, 0, 0.52, 0);
  addSocket('WEAPON_GRIP_R', drumstick, 0, -0.16, 0);
  addSocket('WEAPON_TIP_R', drumstick, 0.22, 0.70, 0);
  addSocket('WEAPON_GRIP_L', meatHook, 0, -0.02, 0.04);
  addSocket('HAND_CAST_L', bones.hand_L, 0, -0.02, 0.10);
  addSocket('BACK_WING_L', bones.chest, 0.36, 0.22, -0.22);
  addSocket('BACK_WING_R', bones.chest, -0.36, 0.22, -0.22);

  captureRestPose(rig);
  return rig;
}

export function applySoraPose3D(rig, atkId, fi) {
  if (atkId === 'A04') {
    // A04 4-Chain Keyblade Flurry: Alternating figure-eight cross slashes (distinct from A01 slide dash!)
    const f = clampFrame(fi);
    const active = (f >= 2 && f <= 13) ? 1 : 0;
    const alt = Math.sin(f * 1.65) * active;
    applyAnatomicalPose(rig, {
      liftY: Math.abs(alt) * 0.12,
      lungeZ: active * 0.28,
      pelvisYaw: alt * 0.52,
      spineYaw: alt * 0.72,
      spinePitch: active * 0.18,
      armRFwd: 0.65 + alt * 0.78,
      armROut: 0.42 - alt * 0.52,
      elbowRBend: 0.28 + Math.abs(alt) * 0.22,
      weaponRPitch: alt * 0.55,
      weaponRRoll: -alt * 0.62,
      armLFwd: 0.48 - alt * 0.42,
      armLOut: 0.46,
      thighRFwd: alt * 0.42,
      thighLFwd: -alt * 0.42,
      cloakFlow: active * 0.65
    });
    return;
  }
  applyCustom16FramePose(rig, atkId, fi, {});
}

export function applyPorkKingPose3D(rig, atkId, fi) {
  const f = clampFrame(fi);
  const w1 = [0, 0.30, 0.62, 0.90, 1.0, 0.92, 0.28, -0.84, -1.0, -0.86, -0.56, -0.30, -0.14, -0.04, 0, 0][f];
  const wind = Math.max(0, w1);
  const strike = Math.max(0, -w1);

  if (atkId === 'A01') {
    // A01 Iron-Haunch Double Cleave: Heavy twin sweeping bone-cleaver combo
    const sw = [0, -0.45, -0.88, -0.92, 0.25, 0.92, 0.85, -0.15, -0.94, 0.28, 0.96, 0.78, 0.44, 0.18, 0.06, 0][f];
    const act = (f >= 3 && f <= 12) ? 1 : 0;
    applyAnatomicalPose(rig, {
      liftY: act * 0.05,
      lungeZ: act * 0.36,
      pelvisYaw: sw * 0.46,
      spineYaw: sw * 0.66,
      spinePitch: act * 0.24,
      armRFwd: 0.48 + Math.abs(sw) * 0.65,
      armROut: 0.34 - sw * 0.48,
      elbowRBend: 0.22,
      weaponRPitch: sw * 0.35,
      armLFwd: 0.24 - sw * 0.28,
      armLOut: 0.36,
      thighRFwd: act * 0.38,
      thighLFwd: -act * 0.24,
      cloakFlow: act * 0.68
    });
  } else if (atkId === 'A02') {
    // A02 Rolling Boar Charge: Low horned tusk-charge bullrush across the banquet hall
    const tuck = [0, 0.35, 0.74, 1.0, 0.96, 0.30, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0][f];
    const rush = [0, 0, 0, 0, 0, 0.42, 0.92, 1.0, 1.0, 0.96, 0.82, 0.56, 0.30, 0.12, 0.04, 0][f];
    const stomp = Math.sin(f * 2.1) * rush;
    applyAnatomicalPose(rig, {
      liftY: -tuck * 0.12 + Math.abs(stomp) * 0.08,
      lungeZ: -tuck * 0.18 + rush * 0.56,
      spinePitch: tuck * 0.34 + rush * 0.74,
      headPitch: rush * 0.38,
      armRFwd: -tuck * 0.35 + rush * 0.34,
      armROut: 0.52 + rush * 0.32,
      weaponRPitch: rush * 0.22,
      armLFwd: -tuck * 0.35 + rush * 0.34,
      armLOut: 0.52 + rush * 0.32,
      thighRFwd: stomp * 0.52,
      thighLFwd: -stomp * 0.52,
      kneeRBend: rush * 0.42,
      kneeLBend: rush * 0.42,
      cloakFlow: rush * 0.92
    });
  } else if (atkId === 'A03') {
    // A03 Scalding Broth Cauldron: Left-hand overhead cauldron lob onto target AoE
    applyAnatomicalPose(rig, {
      liftY: wind * 0.10 - strike * 0.06,
      lungeZ: -wind * 0.10 + strike * 0.32,
      pelvisYaw: -wind * 0.32 + strike * 0.44,
      spineYaw: -wind * 0.40 + strike * 0.54,
      spinePitch: -wind * 0.22 + strike * 0.38,
      armRFwd: -0.18,
      armROut: 0.46,
      armLFwd: wind * 1.72 + strike * 0.96,
      armLOut: 0.26 + strike * 0.22,
      elbowLBend: wind * 0.42 + 0.12,
      thighLFwd: strike * 0.38,
      cloakFlow: strike * 0.60
    });
  } else if (atkId === 'A04') {
    // A04 Butcher's Meat-Hook Pull: Casts iron hook far forward (F04-F07) -> violent yank back (F08-F13)!
    const cast = [0, 0.25, 0.55, 0.88, 1.0, 0.96, 0.85, 0.20, 0, 0, 0, 0, 0, 0, 0, 0][f];
    const yank = [0, 0, 0, 0, 0, 0, 0.20, 0.85, 1.0, 0.94, 0.72, 0.46, 0.22, 0.08, 0, 0][f];
    applyAnatomicalPose(rig, {
      liftY: -yank * 0.08,
      lungeZ: cast * 0.34 - yank * 0.26,
      pelvisYaw: cast * 0.42 - yank * 0.48,
      spineYaw: cast * 0.52 - yank * 0.58,
      spinePitch: cast * 0.30 - yank * 0.28,
      armLFwd: cast * 1.45 - yank * 0.48,
      armLOut: 0.22 + yank * 0.58,
      elbowLBend: cast * 0.10 + yank * 0.96,
      armRFwd: yank * 0.65,
      armROut: 0.38,
      thighLFwd: cast * 0.40 - yank * 0.22,
      cloakFlow: yank * 0.72
    });
  } else if (atkId === 'A05') {
    // A05 Royal Hoglet Raiders (3x 1-HP): Raises drumstick scepter skyward in a tyrant's banquet horn-bellow!
    const roar = Math.sin((f / 15) * Math.PI);
    applyAnatomicalPose(rig, {
      liftY: roar * 0.12,
      spinePitch: -roar * 0.28,
      headPitch: -roar * 0.32,
      spineYaw: Math.sin(f * 0.9) * 0.22 * roar,
      armRFwd: roar * 1.82,
      armROut: 0.28 + roar * 0.34,
      elbowRBend: 0.18,
      armLFwd: roar * 0.92,
      armLOut: 0.48 + roar * 0.42,
      kneeRBend: roar * 0.22,
      kneeLBend: roar * 0.22,
      cloakFlow: roar * 0.75
    });
  } else if (atkId === 'A06') {
    // A06 Glutton's Belly-Quake: Massive leap into the air -> seismic belly-drop impact!
    const jump = [0, 0.22, 0.52, 0.85, 1.0, 0.96, 0.68, 0.10, 0, 0, 0, 0, 0, 0, 0, 0][f];
    const drop = [0, 0, 0, 0, 0, 0, 0.25, 0.92, 1.0, 0.90, 0.66, 0.38, 0.18, 0.06, 0, 0][f];
    applyAnatomicalPose(rig, {
      liftY: jump * 0.44 - drop * 0.22,
      spinePitch: -jump * 0.24 + drop * 0.46,
      pelvisPitch: drop * 0.22,
      armRFwd: jump * 1.15 - drop * 0.32,
      armROut: 0.45 + jump * 0.58 + drop * 0.32,
      armLFwd: jump * 1.15 - drop * 0.32,
      armLOut: 0.45 + jump * 0.58 + drop * 0.32,
      thighROut: jump * 0.28 + drop * 0.24,
      thighLOut: jump * 0.28 + drop * 0.24,
      kneeRBend: jump * 0.56 + drop * 0.58,
      kneeLBend: jump * 0.56 + drop * 0.58,
      cloakFlow: jump * 0.50 + drop * 0.88
    });
  } else {
    // A07 Crimson Guillotine Feast (OHK): 9-frame towering overhead execution hoist -> earth-splitting crimson slam!
    const chg = [0, 0.18, 0.38, 0.58, 0.76, 0.90, 0.98, 1.0, 1.0, 0.92, 0.20, 0, 0, 0, 0, 0][f];
    const rel = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.26, 0.96, 1.0, 0.88, 0.58, 0.26, 0][f];
    applyAnatomicalPose(rig, {
      liftY: chg * 0.24 - rel * 0.16,
      lungeZ: -chg * 0.16 + rel * 0.48,
      pelvisYaw: -chg * 0.30 + rel * 0.44,
      spineYaw: -chg * 0.38 + rel * 0.56,
      spinePitch: -chg * 0.34 + rel * 0.58,
      headPitch: -chg * 0.22 + rel * 0.18,
      armRFwd: chg * 1.98 + rel * 0.52,
      armROut: chg * 0.30 + rel * 0.18,
      elbowRBend: chg * 0.38 + rel * 0.08,
      weaponRPitch: -chg * 0.35 + rel * 0.85,
      armLFwd: chg * 1.68 + rel * 0.48,
      armLOut: chg * 0.26 + rel * 0.24,
      thighRFwd: rel * 0.48,
      kneeRBend: rel * 0.44,
      cloakFlow: chg * 0.45 + rel * 0.96
    });
  }
}

export const STAGE2_REMAINING_PART2_REGISTRY = {
  starweaver: {
    bossId: 'starweaver',
    displayName: 'Starweaver',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 1.14, 0], halfHeight: 1.36, elevationDeg: 13 },
    createRig: createStarweaver3DRig,
    applyPose: (rig, atkId, f) => applyCustom16FramePose(rig, atkId, f, { caster: true, floatH: 0.08, leftMain: true })
  },
  indie: {
    bossId: 'indie',
    displayName: 'Indie Jones',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 1.08, 0], halfHeight: 1.32, elevationDeg: 13 },
    createRig: createIndie3DRig,
    applyPose: applyIndiePose3D
  },
  sora: {
    bossId: 'sora',
    displayName: 'Sora Gateguard',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 1.02, 0], halfHeight: 1.28, elevationDeg: 13 },
    createRig: createSora3DRig,
    applyPose: applySoraPose3D
  },
  porkking: {
    bossId: 'porkking',
    displayName: 'Pork King',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 0.94, 0], halfHeight: 1.26, elevationDeg: 14 },
    createRig: createPorkKing3DRig,
    applyPose: applyPorkKingPose3D
  }
};
