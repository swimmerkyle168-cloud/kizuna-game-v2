/**
 * KIZUNA STAGE-2 BESPOKE 3D REBUILD — REMAINING GROUP (PART 1 OF 2)
 *
 * Strictly concept-locked 1:1 to Contact Sheet 1 & 2 approved concepts:
 *   10. wobble    — King Wobble: Dignified Emperor Penguin, 5-pt crown, plush ermine collar + fur-lined slate greatcoat, diagonal barrel mallet
 *   11. honeybear — Honey Bear: Grizzly in Crimson Red Chest Armor, single Right-Hand Honeypot Hammer, strapped back/belt spare bowling pot & OHK letter
 *   12. sugarplum — Sugar Plum Witch: Wide-brimmed dark-plum witch hat, gothic pleated dress, veined swallowtail wings, silver star wand
 *   13. librarian — Librarian: Hooded elderly sage, spectacles, long white beard, open glowing grimoire, swirling arc of fluttering pages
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
} from '../../../scripts/lib/kizuna_3d_skeletal_engine.mjs';
import {
  addSculptedHumanLimbs,
  applyCustom16FramePose
} from './stage2_pose_helpers.mjs';

/* ============================================================================
 * 10. KING WOBBLE — Emperor Penguin Sovereign + Ermine Greatcoat + Barrel Mallet
 * ============================================================================ */
const WOBBLE_MATS = {
  penguinDark:{ baseHex: '#1b2838', shadowHex: '#0a1018', hiHex: '#4a607a', bank: 'armor' },
  penguinWhite:{ baseHex: '#f1f5f9', shadowHex: '#94a3b8', hiHex: '#ffffff', bank: 'cloth' },
  ermineFur:  { baseHex: '#ebe4d8', shadowHex: '#8d7f6c', hiHex: '#ffffff', bank: 'hair', detailPattern: 'hair_waves' },
  greatcoat:  { baseHex: '#2f3a4f', shadowHex: '#121824', hiHex: '#637699', accentHex: '#eab308', bank: 'cloth', detailPattern: 'pleats' },
  gold:       { baseHex: '#eab308', shadowHex: '#854d0e', hiHex: '#fef08a', bank: 'gold' },
  beak:       { baseHex: '#f97316', shadowHex: '#9a3412', hiHex: '#fed7aa', bank: 'gold' },
  wood:       { baseHex: '#7c4a24', shadowHex: '#381e0b', hiHex: '#b87642', bank: 'armor' },
  iron:       { baseHex: '#525f70', shadowHex: '#1e2631', hiHex: '#94a3b8', bank: 'metal' }
};

export function createKingWobble3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 0.86, spineH: 0.24, chestH: 0.30, neckY: 0.26,
    shoulderX: 0.35, shoulderY: 0.22, upperArmL: 0.34, forearmL: 0.32,
    hipX: 0.16, thighL: 0.42, calfL: 0.40
  });
  const { bones, addSocket } = rig;

  // Plump Emperor Penguin Torso + White Shirt Front + Gold Sash Medallion
  const body = makePartMesh(
    createUpwardLatheGeo([[0, 0.30], [0.35, 0.38], [0.75, 0.34], [1, 0.23]], 0.72, 14, 1.06, 0.96),
    WOBBLE_MATS.penguinDark, 'WOBBLE_PENGUIN_TORSO'
  );
  body.position.set(0, -0.14, 0);
  bones.pelvis.add(body);

  const belly = makePartMesh(new THREE.SphereGeometry(0.28, 12, 10), WOBBLE_MATS.penguinWhite, 'WOBBLE_WHITE_CHEST');
  belly.scale.set(0.92, 1.24, 0.62);
  belly.position.set(0, 0.18, 0.21);
  bones.pelvis.add(belly);

  const sash = makePartMesh(new THREE.BoxGeometry(0.11, 0.56, 0.08), WOBBLE_MATS.gold, 'WOBBLE_ROYAL_SASH');
  sash.position.set(0, 0.14, 0.34);
  sash.rotation.z = -0.34;
  bones.chest.add(sash);

  // Royal Fur-Trimmed Slate Greatcoat + Plush Ermine Collar
  const coatBack = makePartMesh(
    createCurvedPanelGeo((v) => 0.58 + v * 0.42, (v) => -0.06 - v * 0.22, () => 0, 1.12, 7, 5, 0.10),
    WOBBLE_MATS.greatcoat, 'WOBBLE_GREATCOAT_BACK'
  );
  coatBack.position.set(0, 0.26, -0.06);
  bones.chest.add(coatBack);
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const furTrim = makePartMesh(new THREE.BoxGeometry(0.11, 0.86, 0.10), WOBBLE_MATS.ermineFur, `WOBBLE_COAT_FUR_TRIM_${side}`);
    furTrim.position.set(sgn * 0.26, -0.14, 0.24);
    bones.chest.add(furTrim);
  }
  const ermineCollar = makePartMesh(new THREE.TorusGeometry(0.29, 0.075, 8, 16), WOBBLE_MATS.ermineFur, 'WOBBLE_ERMINE_COLLAR');
  ermineCollar.rotation.x = Math.PI * 0.5;
  ermineCollar.position.set(0, 0.28, 0.0);
  bones.chest.add(ermineCollar);

  // Penguin Monarch Head, White Cheek Patches, Sharp Beak, & 5-Point Gold Crown
  const head = makePartMesh(new THREE.SphereGeometry(0.22, 12, 10), WOBBLE_MATS.penguinDark, 'WOBBLE_HEAD');
  head.position.set(0, 0.16, 0.01);
  bones.head.add(head);
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const cheek = makePartMesh(new THREE.SphereGeometry(0.11, 8, 7), WOBBLE_MATS.penguinWhite, `WOBBLE_CHEEK_${side}`);
    cheek.scale.set(0.85, 0.95, 0.65);
    cheek.position.set(sgn * 0.095, 0.14, 0.145);
    bones.head.add(cheek);
    const eye = makePartMesh(new THREE.SphereGeometry(0.024, 6, 5), WOBBLE_MATS.penguinDark, `WOBBLE_EYE_${side}`);
    eye.position.set(sgn * 0.09, 0.19, 0.205);
    bones.head.add(eye);
  }
  const beak = makePartMesh(new THREE.ConeGeometry(0.072, 0.22, 8), WOBBLE_MATS.beak, 'WOBBLE_BEAK');
  beak.rotation.x = Math.PI * 0.52;
  beak.position.set(0, 0.125, 0.26);
  bones.head.add(beak);
  const crownBase = makePartMesh(new THREE.CylinderGeometry(0.145, 0.125, 0.11, 10), WOBBLE_MATS.gold, 'WOBBLE_CROWN');
  crownBase.position.set(0, 0.38, 0);
  bones.head.add(crownBase);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const pt = makePartMesh(new THREE.ConeGeometry(0.032, 0.12, 5), WOBBLE_MATS.gold, `WOBBLE_CROWN_PT_${i}`);
    pt.position.set(Math.cos(a) * 0.12, 0.48, Math.sin(a) * 0.12);
    bones.head.add(pt);
  }

  // Greatcoat Sleeved Flippers + Orange Webbed Penguin Feet
  for (const [side, uArm, fArm, hand, thigh, calf, foot] of [
    ['R', bones.upper_arm_R, bones.forearm_R, bones.hand_R, bones.thigh_R, bones.calf_R, bones.foot_R],
    ['L', bones.upper_arm_L, bones.forearm_L, bones.hand_L, bones.thigh_L, bones.calf_L, bones.foot_L]
  ]) {
    uArm.add(makePartMesh(createTaperedLimbGeo([[0, 0.09], [0.5, 0.105], [1, 0.085]], 0.34, 8, 0.85, 1.05), WOBBLE_MATS.greatcoat, `WOBBLE_SLEEVE_U_${side}`));
    fArm.add(makePartMesh(createTaperedLimbGeo([[0, 0.085], [0.7, 0.080], [1, 0.055]], 0.32, 8, 0.72, 1.05), WOBBLE_MATS.greatcoat, `WOBBLE_SLEEVE_F_${side}`));
    const furCuff = makePartMesh(new THREE.TorusGeometry(0.072, 0.024, 6, 12), WOBBLE_MATS.ermineFur, `WOBBLE_CUFF_FUR_${side}`);
    furCuff.rotation.x = Math.PI * 0.5;
    furCuff.position.set(0, -0.28, 0);
    fArm.add(furCuff);
    const flipper = makePartMesh(new THREE.SphereGeometry(0.055, 7, 6), WOBBLE_MATS.penguinDark, `WOBBLE_FLIPPER_${side}`);
    flipper.scale.set(0.85, 1.3, 0.7);
    hand.add(flipper);

    thigh.add(makePartMesh(createTaperedLimbGeo([[0, 0.11], [1, 0.09]], 0.42, 8), WOBBLE_MATS.penguinDark, `WOBBLE_THIGH_${side}`));
    calf.add(makePartMesh(createTaperedLimbGeo([[0, 0.08], [1, 0.065]], 0.40, 8), WOBBLE_MATS.beak, `WOBBLE_SHIN_${side}`));
    const webFoot = makePartMesh(new THREE.BoxGeometry(0.19, 0.065, 0.28), WOBBLE_MATS.beak, `WOBBLE_FOOT_${side}`);
    webFoot.position.set(0, -0.02, 0.09);
    foot.add(webFoot);
  }

  // Huge Iron-Banded Wooden Barrel Great-Mallet Held Diagonally
  const mallet = new THREE.Group();
  mallet.position.set(0, -0.02, 0.06);
  mallet.rotation.set(0.24, 0, -0.58);
  mallet.add(makePartMesh(new THREE.CylinderGeometry(0.036, 0.042, 1.24, 8), WOBBLE_MATS.wood, 'WOBBLE_MALLET_HAFT'));
  const barrel = makePartMesh(
    createUpwardLatheGeo([[0, 0.18], [0.5, 0.25], [1, 0.18]], 0.58, 14),
    WOBBLE_MATS.wood, 'WOBBLE_BARREL_HEAD'
  );
  barrel.rotation.z = Math.PI * 0.5;
  barrel.position.set(0.29, 0.58, 0);
  mallet.add(barrel);
  for (const ox of [-0.18, 0.18]) {
    const band = makePartMesh(new THREE.TorusGeometry(0.225, 0.026, 6, 14), WOBBLE_MATS.iron, `WOBBLE_BARREL_BAND_${ox > 0 ? 'L' : 'R'}`);
    band.rotation.y = Math.PI * 0.5;
    band.position.set(ox, 0.58, 0);
    mallet.add(band);
  }
  bones.weapon_R.add(mallet);

  bones.upper_arm_R.rotation.set(-0.34, 0.15, -0.22);
  bones.forearm_R.rotation.set(-0.56, 0, 0);
  bones.upper_arm_L.rotation.set(-0.28, -0.15, 0.22);
  bones.forearm_L.rotation.set(-0.48, 0, 0);

  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', bones.chest, 0, 0.14, 0.28);
  addSocket('CROWN_APEX', bones.head, 0, 0.54, 0);
  addSocket('WEAPON_TIP_R', mallet, 0, 0.78, 0);
  addSocket('HAND_CAST_L', bones.hand_L, 0, -0.02, 0.08);
  addSocket('BACK_WING_L', bones.chest, 0.38, 0.20, -0.24);
  addSocket('BACK_WING_R', bones.chest, -0.38, 0.20, -0.24);

  captureRestPose(rig);
  return rig;
}

/* ============================================================================
 * 11. HONEY BEAR — Crimson Red Chest Armor + Right-Hand Honeypot Hammer + Back Spare Pot
 * ============================================================================ */
const BEAR_MATS = {
  fur:       { baseHex: '#9e6224', shadowHex: '#4a2909', hiHex: '#df994b', accentHex: '#f5c787', bank: 'hair', detailPattern: 'hair_waves' },
  muzzle:    { baseHex: '#d9a468', shadowHex: '#805224', hiHex: '#fde6bd', bank: 'skin' },
  redArmor:  { baseHex: '#dc2626', shadowHex: '#7f1d1d', hiHex: '#f87171', accentHex: '#facc15', bank: 'armor', detailPattern: 'filigree' },
  redCloth:  { baseHex: '#b91c1c', shadowHex: '#5c0f0f', hiHex: '#ef4444', bank: 'cloth', detailPattern: 'pleats' },
  leather:   { baseHex: '#4f331c', shadowHex: '#1f1208', hiHex: '#855a34', accentHex: '#eab308', bank: 'armor', detailPattern: 'filigree' },
  potWood:   { baseHex: '#854c22', shadowHex: '#3b1d08', hiHex: '#c47b42', bank: 'armor' },
  iron:      { baseHex: '#525f70', shadowHex: '#1e2631', hiHex: '#94a3b8', bank: 'metal' },
  honeyGlow: { baseHex: '#facc15', shadowHex: '#b45309', hiHex: '#fef9c3', bank: 'glow', emissive: true },
  parchment: { baseHex: '#fef3c7', shadowHex: '#b45309', hiHex: '#ffffff', bank: 'cloth' },
  dark:      { baseHex: '#231914', shadowHex: '#0a0605', hiHex: '#4c382d', bank: 'dark' }
};

function makeHoneyPotGroup(prefix, scale = 1.0) {
  const g = new THREE.Group();
  const pot = makePartMesh(
    createUpwardLatheGeo([[0, 0.13 * scale], [0.42, 0.24 * scale], [0.82, 0.18 * scale], [0.92, 0.14 * scale], [1, 0.165 * scale]], 0.42 * scale, 14),
    BEAR_MATS.potWood, `${prefix}_POT_BODY`
  );
  pot.position.set(0, -0.18 * scale, 0);
  g.add(pot);
  const hoop = makePartMesh(new THREE.TorusGeometry(0.215 * scale, 0.022 * scale, 6, 14), BEAR_MATS.iron, `${prefix}_POT_HOOP`);
  hoop.rotation.x = Math.PI * 0.5;
  hoop.position.set(0, -0.02 * scale, 0);
  g.add(hoop);
  const rim = makePartMesh(new THREE.TorusGeometry(0.15 * scale, 0.038 * scale, 7, 14), BEAR_MATS.honeyGlow, `${prefix}_HONEY_RIM`);
  rim.rotation.x = Math.PI * 0.5;
  rim.position.set(0, 0.22 * scale, 0);
  g.add(rim);
  const cap = makePartMesh(new THREE.SphereGeometry(0.14 * scale, 9, 7), BEAR_MATS.honeyGlow, `${prefix}_HONEY_CAP`);
  cap.scale.set(1.0, 0.42, 1.0);
  cap.position.set(0, 0.23 * scale, 0);
  g.add(cap);
  const drip = makePartMesh(new THREE.SphereGeometry(0.068 * scale, 7, 6), BEAR_MATS.honeyGlow, `${prefix}_HONEY_DRIP`);
  drip.scale.set(0.75, 1.55, 0.65);
  drip.position.set(0.08 * scale, 0.11 * scale, 0.16 * scale);
  g.add(drip);
  return g;
}

export function createHoneyBear3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 0.94, spineH: 0.22, chestH: 0.30, neckY: 0.26,
    shoulderX: 0.37, shoulderY: 0.24, upperArmL: 0.36, forearmL: 0.34,
    hipX: 0.18, thighL: 0.45, calfL: 0.45
  });
  const { bones, addSocket } = rig;

  // Heavy Muscled Ursine Belly (exposed below red chest armor for Tummy Drum!)
  const belly = makePartMesh(new THREE.SphereGeometry(0.36, 14, 12), BEAR_MATS.fur, 'BEAR_BELLY');
  belly.scale.set(1.12, 1.02, 1.04);
  belly.position.set(0, 0.08, 0.04);
  bones.pelvis.add(belly);

  // Crimson Red Shirt Under-Tunic + Sculpted Red Chest Armor Breastplate & Brass Honey Crest!
  const redShirt = makePartMesh(
    createUpwardLatheGeo([[0, 0.34], [0.5, 0.40], [0.85, 0.35], [1, 0.23]], 0.42, 14, 1.14, 0.98),
    BEAR_MATS.redCloth, 'BEAR_RED_SHIRT_BASE'
  );
  redShirt.position.set(0, -0.02, 0.02);
  bones.chest.add(redShirt);

  const redBreastplate = makePartMesh(
    createUpwardLatheGeo([[0, 0.31], [0.48, 0.42], [0.84, 0.37], [1, 0.25]], 0.34, 14, 1.18, 1.04),
    BEAR_MATS.redArmor, 'BEAR_RED_CHEST_ARMOR'
  );
  redBreastplate.position.set(0, 0.04, 0.03);
  bones.chest.add(redBreastplate);

  const redCollar = makePartMesh(new THREE.TorusGeometry(0.24, 0.046, 8, 16), BEAR_MATS.redArmor, 'BEAR_RED_COLLAR_RIM');
  redCollar.rotation.x = Math.PI * 0.5;
  redCollar.position.set(0, 0.37, 0.03);
  bones.chest.add(redCollar);

  const chestMedallion = makePartMesh(new THREE.CylinderGeometry(0.088, 0.088, 0.045, 6), BEAR_MATS.honeyGlow, 'BEAR_RED_ARMOR_CREST');
  chestMedallion.rotation.x = Math.PI * 0.5;
  chestMedallion.position.set(0, 0.21, 0.39);
  bones.chest.add(chestMedallion);

  for (const sgn of [-1, 1]) {
    const chestBuckle = makePartMesh(new THREE.BoxGeometry(0.10, 0.065, 0.055), BEAR_MATS.leather, `BEAR_ARMOR_CLASP_${sgn > 0 ? 'L' : 'R'}`);
    chestBuckle.position.set(sgn * 0.22, 0.28, 0.31);
    chestBuckle.rotation.z = -sgn * 0.24;
    bones.chest.add(chestBuckle);

    // Crimson Pauldron Shoulder Plates over the Red Chest Armor
    const pad = makePartMesh(new THREE.SphereGeometry(0.175, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), BEAR_MATS.redArmor, `BEAR_RED_SHLDR_PAD_${sgn > 0 ? 'L' : 'R'}`);
    pad.position.set(sgn * 0.37, 0.27, 0);
    bones.chest.add(pad);
  }

  // Leather Waist Belt & Pocket (stores Christopher Robin letter) + Back/Belt Spare Honey Pot!
  const belt = makePartMesh(new THREE.TorusGeometry(0.365, 0.038, 7, 16), BEAR_MATS.leather, 'BEAR_WAIST_BELT');
  belt.rotation.x = Math.PI * 0.5;
  belt.position.set(0, 0.02, 0.04);
  bones.pelvis.add(belt);
  const buckle = makePartMesh(new THREE.BoxGeometry(0.12, 0.095, 0.065), BEAR_MATS.honeyGlow, 'BEAR_BELT_BUCKLE');
  buckle.position.set(0, 0.02, 0.39);
  bones.pelvis.add(buckle);

  const backPot = makeHoneyPotGroup('BEAR_BACK_SPARE_POT', 1.24);
  backPot.position.set(-0.04, 0.04, -0.32);
  backPot.rotation.z = -0.18;
  bones.back_prop.add(backPot);
  rig.sparePot = backPot;

  // Leather sling crossing red chest armor to back/belt spare honey pot
  const sling = makePartMesh(new THREE.BoxGeometry(0.075, 0.60, 0.48), BEAR_MATS.leather, 'BEAR_POT_SLING');
  sling.position.set(0.02, 0.16, 0.02);
  sling.rotation.z = 0.54;
  bones.chest.add(sling);

  // Sculpted Grizzly Head, Rounded Ears, Snout & Dark Nose
  const bearHead = makePartMesh(new THREE.SphereGeometry(0.24, 12, 10), BEAR_MATS.fur, 'BEAR_HEAD');
  bearHead.scale.set(1.08, 0.96, 1.02);
  bearHead.position.set(0, 0.15, 0.02);
  bones.head.add(bearHead);
  const muzzle = makePartMesh(new THREE.SphereGeometry(0.125, 10, 8), BEAR_MATS.muzzle, 'BEAR_MUZZLE');
  muzzle.scale.set(1.0, 0.82, 1.16);
  muzzle.position.set(0, 0.10, 0.21);
  bones.head.add(muzzle);
  const nose = makePartMesh(new THREE.SphereGeometry(0.048, 8, 6), BEAR_MATS.dark, 'BEAR_NOSE');
  nose.position.set(0, 0.14, 0.32);
  bones.head.add(nose);
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const ear = makePartMesh(new THREE.SphereGeometry(0.082, 8, 8), BEAR_MATS.fur, `BEAR_EAR_${side}`);
    ear.scale.set(1.0, 1.0, 0.55);
    ear.position.set(sgn * 0.19, 0.34, -0.01);
    bones.head.add(ear);
    const eye = makePartMesh(new THREE.SphereGeometry(0.026, 7, 6), BEAR_MATS.dark, `BEAR_EYE_${side}`);
    eye.position.set(sgn * 0.09, 0.21, 0.22);
    bones.head.add(eye);
  }

  // Crimson-Sleeved Upper Arms + Fur Forearms + Claws
  addSculptedHumanLimbs(bones, {
    upperArm: BEAR_MATS.redCloth,
    forearm: BEAR_MATS.fur,
    trim: BEAR_MATS.leather,
    skin: BEAR_MATS.fur,
    thigh: BEAR_MATS.fur,
    calf: BEAR_MATS.fur,
    boots: BEAR_MATS.dark
  }, 'BEAR', {
    upperArmL: 0.36, forearmL: 0.34, thighL: 0.45, calfL: 0.45,
    armScale: 1.46, legScale: 1.42
  });

  // SINGLE SIGNATURE RIGHT-HAND HONEYPOT HAMMER (`bones.weapon_R` ONLY — zero dual/left-hand pots!)
  const hammer = new THREE.Group();
  hammer.position.set(0, -0.04, 0.08);
  hammer.rotation.x = 0.24;
  hammer.add(makePartMesh(new THREE.CylinderGeometry(0.038, 0.045, 1.12, 8), BEAR_MATS.potWood, 'BEAR_HAMMER_SHAFT'));
  const pommel = makePartMesh(new THREE.SphereGeometry(0.062, 8, 6), BEAR_MATS.iron, 'BEAR_HAMMER_POMMEL');
  pommel.position.set(0, -0.56, 0);
  hammer.add(pommel);

  // Horizontal Iron-Banded Wooden Honeypot Hammerhead Overflowing with Golden Honey!
  const hammerHead = new THREE.Group();
  hammerHead.position.set(0, 0.54, 0);
  const headPot = makePartMesh(
    createUpwardLatheGeo([[0, 0.16], [0.38, 0.28], [0.76, 0.22], [0.88, 0.17], [1, 0.20]], 0.56, 14),
    BEAR_MATS.potWood, 'BEAR_HONEYPOT_HAMMER_HEAD'
  );
  headPot.rotation.z = Math.PI * 0.5;
  headPot.position.set(0.28, 0, 0);
  hammerHead.add(headPot);
  for (const hx of [-0.14, 0.14]) {
    const band = makePartMesh(new THREE.TorusGeometry(0.24, 0.026, 6, 14), BEAR_MATS.iron, `BEAR_HAMMER_HOOP_${hx > 0 ? 'L' : 'R'}`);
    band.rotation.y = Math.PI * 0.5;
    band.position.set(hx, 0, 0);
    hammerHead.add(band);
  }
  const headHoney = makePartMesh(new THREE.SphereGeometry(0.20, 10, 8), BEAR_MATS.honeyGlow, 'BEAR_HAMMER_HONEY_SLOSH');
  headHoney.scale.set(0.58, 1.0, 1.0);
  headHoney.position.set(-0.27, 0, 0);
  hammerHead.add(headHoney);
  const headDrip = makePartMesh(new THREE.ConeGeometry(0.068, 0.22, 6), BEAR_MATS.honeyGlow, 'BEAR_HAMMER_DRIP');
  headDrip.position.set(-0.14, -0.26, 0.10);
  headDrip.rotation.z = Math.PI;
  hammerHead.add(headDrip);
  const hammerGlow = makePartMesh(new THREE.TorusGeometry(0.32, 0.042, 7, 16), BEAR_MATS.honeyGlow, 'BEAR_HAMMER_ENERGY_HALO');
  hammerGlow.position.set(0, 0, 0);
  hammerGlow.visible = false;
  hammerHead.add(hammerGlow);
  hammer.add(hammerHead);
  bones.weapon_R.add(hammer);
  rig.hammerGlow = hammerGlow;

  // Dynamic Hand-Held Spare Honey Pot (hidden at rest; drawn from back/belt during A02 Bowling & A05 Overhead Throw!)
  const handPot = makeHoneyPotGroup('BEAR_HAND_SPARE_POT', 0.96);
  handPot.position.set(0, -0.02, 0.12);
  handPot.visible = false;
  bones.weapon_L.add(handPot);
  rig.handPot = handPot;

  // Dynamic Sealed Christopher Robin OHK Letter Prop (drawn from pocket during A07 F01..F09!)
  const ohkLetter = makePartMesh(new THREE.BoxGeometry(0.24, 0.18, 0.024), BEAR_MATS.parchment, 'BEAR_OHK_LETTER');
  const waxSeal = makePartMesh(new THREE.SphereGeometry(0.036, 7, 6), BEAR_MATS.redArmor, 'BEAR_OHK_LETTER_SEAL');
  waxSeal.position.set(0, 0, 0.018);
  ohkLetter.add(waxSeal);
  ohkLetter.position.set(0, 0.04, 0.14);
  ohkLetter.visible = false;
  bones.weapon_L.add(ohkLetter);
  rig.ohkLetter = ohkLetter;

  bones.upper_arm_R.rotation.set(-0.42, 0.16, -0.24);
  bones.forearm_R.rotation.set(-0.72, 0, 0);
  bones.weapon_R.rotation.set(0.35, 0, -0.18);
  bones.upper_arm_L.rotation.set(-0.24, -0.12, 0.22);
  bones.forearm_L.rotation.set(-0.46, 0, 0);

  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', bones.chest, 0, 0.16, 0.30);
  addSocket('CROWN_APEX', bones.head, 0, 0.42, 0);
  addSocket('WEAPON_TIP_R', hammerHead, 0, 0.16, 0);
  addSocket('HAND_CAST_L', bones.hand_L, 0, -0.02, 0.10);
  addSocket('BACK_WING_L', bones.chest, 0.34, 0.22, -0.24);
  addSocket('BACK_WING_R', bones.chest, -0.34, 0.22, -0.24);

  captureRestPose(rig);
  return rig;
}

export function applyHoneyBearPose3D(rig, atkId, fi) {
  const f = Math.max(0, Math.min(15, Math.round(fi || 0)));
  if (rig.sparePot) rig.sparePot.visible = true;
  if (rig.handPot) rig.handPot.visible = false;
  if (rig.ohkLetter) rig.ohkLetter.visible = false;
  if (rig.hammerGlow) rig.hammerGlow.visible = false;

  let p = {};
  if (atkId === 'A01') {
    // A01 Ursa Fury Swipes: Dash forward + 3 aggressive Honeypot Hammer swipes!
    const dash = [0, -0.10, -0.16, 0.10, 0.42, 0.56, 0.60, 0.62, 0.62, 0.60, 0.56, 0.46, 0.30, 0.14, 0.04, 0][f];
    const swp  = [0, -0.55, -0.82, -0.95, 0.85, 0.98, 0.35, -0.88, -0.96, 0.25, 0.96, 1.05, 0.62, 0.24, 0.06, 0][f];
    const stride = Math.sin(f * 1.45) * (f >= 3 && f <= 12 ? 0.52 : 0);
    p = {
      liftY: Math.abs(stride) * 0.08,
      lungeZ: dash,
      pelvisYaw: swp * 0.45,
      spineYaw: swp * 0.65,
      spinePitch: f >= 4 && f <= 12 ? 0.34 : -0.14,
      armRFwd: 0.48 + Math.abs(swp) * 0.72,
      armROut: 0.36 + swp * 0.62,
      elbowRBend: 0.34,
      weaponRPitch: 0.42 + swp * 0.55,
      armLFwd: 0.42 - swp * 0.32,
      armLOut: 0.34,
      thighRFwd: stride,
      thighLFwd: -stride,
      kneeRBend: Math.max(0, stride) * 0.45,
      kneeLBend: Math.max(0, -stride) * 0.45
    };
  } else if (atkId === 'A02') {
    // A02 Rolling Honey Jar: Reach behind back/belt for spare pot (F01-F05) -> Underhand Bowling Roll (F06-F13)!
    const reach = [0, 0.55, 0.95, 1.0, 0.85, 0.25, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0][f];
    const bowl  = [0, 0, 0, 0, 0, -0.45, -0.95, 0.35, 1.0, 0.92, 0.68, 0.38, 0.16, 0.04, 0, 0][f];
    if (rig.sparePot) rig.sparePot.visible = (f < 2 || f >= 13);
    if (rig.handPot) rig.handPot.visible = (f >= 2 && f <= 7);
    p = {
      liftY: -Math.max(0, -bowl) * 0.12 - (f >= 7 && f <= 10 ? 0.10 : 0),
      lungeZ: Math.max(0, bowl) * 0.36,
      pelvisYaw: -reach * 0.32 + bowl * 0.46,
      spineYaw: -reach * 0.38 + bowl * 0.58,
      spinePitch: 0.16 + Math.max(0, bowl) * 0.44,
      armRFwd: -0.25,
      armROut: 0.42,
      armLFwd: -reach * 0.85 + bowl * 1.18,
      armLOut: reach * 0.38 + 0.18,
      elbowLBend: reach * 0.82 + 0.16,
      thighLFwd: Math.max(0, bowl) * 0.48,
      kneeLBend: Math.max(0, bowl) * 0.52
    };
  } else if (atkId === 'A03') {
    // A03 Honeypot Slowswipe: Charge glowing yellow honey hammer (F01-F05) -> Heavy Horizontal Smash (F06-F12)!
    const w = [0, 0.34, 0.68, 0.92, 1.0, 0.95, -0.78, -1.0, -0.90, -0.64, -0.36, -0.16, -0.05, 0, 0, 0][f];
    const wind = Math.max(0, w), strike = Math.max(0, -w);
    if (rig.hammerGlow) rig.hammerGlow.visible = (f >= 1 && f <= 12);
    p = {
      lungeZ: -wind * 0.14 + strike * 0.34,
      pelvisYaw: -wind * 0.46 + strike * 0.60,
      spineYaw: -wind * 0.58 + strike * 0.72,
      spinePitch: -wind * 0.18 + strike * 0.36,
      armRFwd: -wind * 0.44 + strike * 1.32,
      armROut: wind * 0.76 - strike * 0.18,
      elbowRBend: wind * 0.54 + 0.16,
      weaponRPitch: wind * 0.30 + strike * 0.78,
      armLFwd: 0.32 - strike * 0.35,
      armLOut: 0.32,
      thighRFwd: strike * 0.40,
      kneeRBend: strike * 0.34
    };
  } else if (atkId === 'A04') {
    // A04 Wide Honey Nova + Bee Swarm: Gather honey energy -> wide circular scatter toss!
    const radial = Math.sin((f / 15) * Math.PI);
    p = {
      liftY: radial * 0.12,
      spinePitch: -radial * 0.12 + (f >= 6 && f <= 11 ? 0.30 : 0),
      armRFwd: radial * 0.75,
      armROut: radial * 1.05,
      armLFwd: radial * 0.85,
      armLOut: radial * 1.15,
      thighRFwd: radial * 0.14,
      thighLFwd: -radial * 0.14
    };
  } else if (atkId === 'A05') {
    // A05 Overhead Honeypot Throw: Unclip spare pot high overhead (F01-F07) -> Hurl to AoE ring (F08-F13)!
    const hoist = [0, 0.30, 0.64, 0.92, 1.0, 0.96, 0.84, 0.25, 0, 0, 0, 0, 0, 0, 0, 0][f];
    const hurl  = [0, 0, 0, 0, 0, 0, 0.20, 0.78, 1.0, 0.88, 0.62, 0.34, 0.14, 0.04, 0, 0][f];
    if (rig.sparePot) rig.sparePot.visible = (f < 2 || f >= 13);
    if (rig.handPot) rig.handPot.visible = (f >= 2 && f <= 7);
    p = {
      liftY: hoist * 0.10 - hurl * 0.06,
      lungeZ: -hoist * 0.12 + hurl * 0.34,
      spinePitch: -hoist * 0.28 + hurl * 0.42,
      headPitch: -hoist * 0.22 + hurl * 0.12,
      armRFwd: -0.15 + hurl * 0.35,
      armROut: 0.32,
      armLFwd: hoist * 1.95 + hurl * 1.12,
      armLOut: hoist * 0.22 + hurl * 0.24,
      elbowLBend: 0.18,
      thighLFwd: hurl * 0.40,
      kneeLBend: hurl * 0.34
    };
  } else if (atkId === 'A06') {
    // A06 Tummy Drum Shockwave: Proud belly-drumming rhythm triggering arena shockwaves!
    const active = (f >= 1 && f <= 13) ? 1 : 0;
    const beat = Math.sin(f * 2.15) * active;
    p = {
      liftY: Math.abs(beat) * 0.07,
      spinePitch: -0.22 * active,
      headPitch: -0.16 * active,
      spineYaw: beat * 0.22,
      armRFwd: 0.78 + beat * 0.38,
      armROut: 0.46 - Math.abs(beat) * 0.24,
      elbowRBend: 0.88,
      armLFwd: 0.78 - beat * 0.38,
      armLOut: 0.46 - Math.abs(beat) * 0.24,
      elbowLBend: 0.88,
      kneeRBend: 0.24 * active,
      kneeLBend: 0.24 * active
    };
  } else {
    // A07 Christopher Robin Letter OHK: Draws sealed letter from pocket (F01-F09) -> fires fatal letter (F10-F14)!
    const chg = [0, 0.24, 0.50, 0.76, 0.94, 1.0, 1.0, 0.98, 0.94, 0.86, 0.15, 0, 0, 0, 0, 0][f];
    const rel = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.25, 0.95, 1.0, 0.84, 0.52, 0.22, 0][f];
    if (rig.ohkLetter) rig.ohkLetter.visible = (f >= 1 && f <= 9);
    p = {
      lungeZ: -chg * 0.16 + rel * 0.46,
      pelvisYaw: -chg * 0.34 + rel * 0.56,
      spineYaw: -chg * 0.42 + rel * 0.68,
      spinePitch: -chg * 0.14 + rel * 0.34,
      armRFwd: -0.18,
      armROut: 0.36,
      armLFwd: chg * 1.12 + rel * 1.48,
      armLOut: chg * 0.26 + rel * 0.18,
      elbowLBend: chg * 0.32 - rel * 0.24,
      thighLFwd: rel * 0.44,
      kneeLBend: rel * 0.36
    };
  }
  applyAnatomicalPose(rig, p);
}

/* ============================================================================
 * 12. SUGAR PLUM WITCH — Pointed Witch Hat + Gothic Dress + Swallowtail Wings
 * ============================================================================ */
const SUGAR_MATS = {
  plumCloth:{ baseHex: '#3b244e', shadowHex: '#180c24', hiHex: '#784e9a', accentHex: '#cbd5e1', bank: 'cloth', detailPattern: 'pleats' },
  plumTrim: { baseHex: '#593373', shadowHex: '#241133', hiHex: '#9c66c2', accentHex: '#f5d0fe', bank: 'armor', detailPattern: 'filigree' },
  silver:   { baseHex: '#cbd5e1', shadowHex: '#475569', hiHex: '#ffffff', bank: 'metal' },
  wingIris: { baseHex: '#866aa6', shadowHex: '#35224d', hiHex: '#e9d5ff', accentHex: '#f5d0fe', bank: 'wing', detailPattern: 'filigree' },
  starGlow: { baseHex: '#f5d0fe', shadowHex: '#c026d3', hiHex: '#ffffff', bank: 'glow', emissive: true },
  skin:     { baseHex: '#e6d6df', shadowHex: '#94788c', hiHex: '#ffffff', bank: 'skin' }
};

export function createSugarPlum3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.16, spineH: 0.20, chestH: 0.25, neckY: 0.24,
    shoulderX: 0.22, shoulderY: 0.21, upperArmL: 0.34, forearmL: 0.33,
    hipX: 0.105, thighL: 0.56, calfL: 0.54
  });
  const { bones, addSocket } = rig;

  // Flowing Ruffled Gothic Witch Gown + Layered Bustle Drapes
  const dress = makePartMesh(
    createUpwardLatheGeo([[0, 0.54], [0.22, 0.42], [0.55, 0.27], [0.85, 0.16], [1, 0.13]], 1.14, 16, 1.08, 0.90),
    SUGAR_MATS.plumCloth, 'SUGAR_GOTHIC_DRESS'
  );
  dress.position.set(0, -1.14, 0);
  bones.pelvis.add(dress);
  bones.skirt_back.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.34 + v * 0.62, (v) => -0.04 - v * 0.22, () => 0, 1.06, 7, 5, 0.08),
    SUGAR_MATS.plumTrim, 'SUGAR_DRESS_BUSTLE'
  ));
  bones.chest.add(makePartMesh(createUpwardLatheGeo([[0, 0.13], [0.55, 0.19], [1, 0.135]], 0.35, 14), SUGAR_MATS.plumTrim, 'SUGAR_BODICE'));

  // Large Veined Swallowtail Fairy/Witch Wings Behind Shoulders
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const upWing = makePartMesh(
      createExtrudedGeo([[0, 0], [sgn * 0.38, 0.52], [sgn * 0.78, 0.44], [sgn * 0.64, 0.04], [sgn * 0.28, -0.08]], 0.022, 0.005),
      SUGAR_MATS.wingIris, `SUGAR_SWALLOW_UP_${side}`
    );
    upWing.position.set(sgn * 0.08, 0.22, -0.14);
    upWing.rotation.y = -sgn * 0.24;
    bones.chest.add(upWing);

    const loWing = makePartMesh(
      createExtrudedGeo([[0, 0], [sgn * 0.48, -0.06], [sgn * 0.54, -0.44], [sgn * 0.34, -0.62], [sgn * 0.12, -0.26]], 0.020, 0.005),
      SUGAR_MATS.wingIris, `SUGAR_SWALLOW_TAIL_${side}`
    );
    loWing.position.set(sgn * 0.08, 0.14, -0.14);
    loWing.rotation.y = -sgn * 0.22;
    bones.chest.add(loWing);
  }

  // Slender Neck, Pale Gothic Face, Flowing Locks & Wide-Brimmed Pointed Witch Hat
  bones.neck.add(makePartMesh(createUpwardLatheGeo([[0, 0.048], [1, 0.044]], 0.14, 8), SUGAR_MATS.skin, 'SUGAR_NECK'));
  buildSculptedHeadParts(bones.head, SUGAR_MATS.skin, SUGAR_MATS.starGlow, 'SUGAR', 0.80);
  bones.hair_root.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.28 + v * 0.14, (v) => -0.02 - v * 0.14, () => 0, 0.52, 5, 4, 0.05),
    SUGAR_MATS.plumCloth, 'SUGAR_HAIR_BACK'
  ));
  const hatBrim = makePartMesh(new THREE.CylinderGeometry(0.38, 0.42, 0.026, 16), SUGAR_MATS.plumCloth, 'SUGAR_WITCH_BRIM');
  hatBrim.position.set(0, 0.23, 0);
  hatBrim.rotation.x = 0.06;
  bones.head.add(hatBrim);
  const hatBand = makePartMesh(new THREE.TorusGeometry(0.18, 0.020, 6, 16), SUGAR_MATS.silver, 'SUGAR_HAT_BAND');
  hatBand.rotation.x = Math.PI * 0.5;
  hatBand.position.set(0, 0.26, 0);
  bones.head.add(hatBand);
  const hatCone = makePartMesh(new THREE.ConeGeometry(0.18, 0.48, 12), SUGAR_MATS.plumCloth, 'SUGAR_HAT_CONE');
  hatCone.position.set(0, 0.46, -0.04);
  hatCone.rotation.x = -0.24;
  bones.head.add(hatCone);

  addSculptedHumanLimbs(bones, {
    upperArm: SUGAR_MATS.plumCloth,
    forearm: SUGAR_MATS.plumTrim,
    trim: SUGAR_MATS.silver,
    skin: SUGAR_MATS.skin
  }, 'SUGAR', {
    upperArmL: 0.34, forearmL: 0.33, armScale: 0.84, includeLegs: false
  });

  // Tall Silver Star-Topped Confection Wand (`weapon_R`)
  const wand = new THREE.Group();
  wand.position.set(0, 0, 0.05);
  wand.add(makePartMesh(new THREE.CylinderGeometry(0.018, 0.022, 1.12, 8), SUGAR_MATS.silver, 'SUGAR_WAND_SHAFT'));
  const starA = makePartMesh(new THREE.OctahedronGeometry(0.11, 0), SUGAR_MATS.starGlow, 'SUGAR_WAND_STAR');
  starA.position.set(0, 0.60, 0);
  wand.add(starA);
  const starRing = makePartMesh(new THREE.TorusGeometry(0.135, 0.016, 6, 14), SUGAR_MATS.silver, 'SUGAR_WAND_HALO');
  starRing.position.set(0, 0.60, 0);
  wand.add(starRing);
  bones.weapon_R.add(wand);

  bones.upper_arm_R.rotation.set(-0.42, 0.12, -0.26);
  bones.forearm_R.rotation.set(-0.62, 0, 0);
  bones.upper_arm_L.rotation.set(-0.34, -0.14, 0.24);
  bones.forearm_L.rotation.set(-0.54, 0, 0);

  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', bones.chest, 0, 0.16, 0.18);
  addSocket('CROWN_APEX', bones.head, 0, 0.68, -0.06);
  addSocket('WEAPON_TIP_R', wand, 0, 0.70, 0);
  addSocket('HAND_CAST_L', bones.hand_L, 0, -0.02, 0.08);
  addSocket('BACK_WING_L', bones.chest, 0.68, 0.36, -0.16);
  addSocket('BACK_WING_R', bones.chest, -0.68, 0.36, -0.16);

  captureRestPose(rig);
  return rig;
}

/* ============================================================================
 * 13. LIBRARIAN — Hooded Bearded Sage + Glowing Grimoire + Swirling Pages Arc
 * ============================================================================ */
const LIB_MATS = {
  robe:      { baseHex: '#2f3754', shadowHex: '#121626', hiHex: '#5e6b9c', accentHex: '#eab308', bank: 'cloth', detailPattern: 'filigree' },
  stole:     { baseHex: '#3f496e', shadowHex: '#1c2238', hiHex: '#8494cc', accentHex: '#facc15', bank: 'armor', detailPattern: 'filigree' },
  beard:     { baseHex: '#e2e8f0', shadowHex: '#64748b', hiHex: '#ffffff', bank: 'hair', detailPattern: 'hair_waves' },
  parchment: { baseHex: '#e9e2d0', shadowHex: '#8c7e65', hiHex: '#ffffff', bank: 'cloth' },
  arcaneBook:{ baseHex: '#7dd3fc', shadowHex: '#0284c7', hiHex: '#ffffff', bank: 'glow', emissive: true },
  skin:      { baseHex: '#dfcabd', shadowHex: '#8a6f5e', hiHex: '#ffffff', bank: 'skin' },
  gold:      { baseHex: '#eab308', shadowHex: '#854d0e', hiHex: '#fef08a', bank: 'gold' }
};

export function createLibrarian3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.18, spineH: 0.21, chestH: 0.27, neckY: 0.24,
    shoulderX: 0.26, shoulderY: 0.22, upperArmL: 0.36, forearmL: 0.35,
    hipX: 0.11, thighL: 0.56, calfL: 0.54
  });
  const { bones, addSocket } = rig;

  // Tall Pleated Layered Scholar Robes + Gold-Trimmed Stole
  const skirt = makePartMesh(
    createUpwardLatheGeo([[0, 0.46], [0.28, 0.35], [0.65, 0.22], [1, 0.15]], 1.16, 16, 1.06, 0.90),
    LIB_MATS.robe, 'LIB_ROBE_SKIRT'
  );
  skirt.position.set(0, -1.16, 0);
  bones.pelvis.add(skirt);
  bones.chest.add(makePartMesh(createUpwardLatheGeo([[0, 0.16], [0.55, 0.23], [1, 0.15]], 0.38, 14), LIB_MATS.robe, 'LIB_CHEST'));
  const stole = makePartMesh(new THREE.BoxGeometry(0.18, 0.62, 0.26), LIB_MATS.stole, 'LIB_GOLD_STOLE');
  stole.position.set(0, 0.04, 0.04);
  bones.chest.add(stole);
  bones.skirt_back.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.42 + v * 0.48, (v) => -0.04 - v * 0.20, () => 0, 1.10, 7, 5, 0.08),
    LIB_MATS.robe, 'LIB_BACK_DRAPE'
  ));

  // Hooded Elderly Sage Face + Spectacles + Long Sculpted White Beard!
  buildSculptedHeadParts(bones.head, LIB_MATS.skin, LIB_MATS.arcaneBook, 'LIB', 0.82);
  const hood = makePartMesh(new THREE.SphereGeometry(0.175, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.72), LIB_MATS.robe, 'LIB_HOOD_SHELL');
  hood.scale.set(1.06, 1.14, 1.18);
  hood.position.set(0, 0.16, -0.02);
  hood.rotation.x = -0.32;
  bones.head.add(hood);
  const hoodPeak = makePartMesh(new THREE.ConeGeometry(0.14, 0.24, 8), LIB_MATS.robe, 'LIB_HOOD_PEAK');
  hoodPeak.position.set(0, 0.32, -0.06);
  hoodPeak.rotation.x = -0.52;
  bones.head.add(hoodPeak);

  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const lens = makePartMesh(new THREE.TorusGeometry(0.032, 0.008, 5, 12), LIB_MATS.gold, `LIB_SPECTACLE_${side}`);
    lens.position.set(sgn * 0.048, 0.14, 0.148);
    bones.head.add(lens);
  }
  const beardMain = makePartMesh(
    createCurvedPanelGeo((v) => 0.20 * (1 - v * 0.65), (v) => 0.12 - v * 0.02, () => 0, 0.44, 5, 3, 0.04),
    LIB_MATS.beard, 'LIB_LONG_WHITE_BEARD'
  );
  beardMain.position.set(0, 0.06, 0.04);
  bones.head.add(beardMain);

  // Dynamic Swirling Halo Arc of Fluttering Parchment Pages Behind Shoulders!
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const a = -1.9 + t * 3.8;
    const page = makePartMesh(new THREE.BoxGeometry(0.14, 0.18, 0.015), LIB_MATS.parchment, `LIB_SWIRL_PAGE_${i}`);
    page.position.set(Math.sin(a) * 0.62, 0.28 + Math.cos(a) * 0.46, -0.14 + Math.sin(a * 2) * 0.08);
    page.rotation.set(0.35 * Math.cos(a), 0.45 * Math.sin(a), -a * 0.65);
    bones.chest.add(page);
  }

  addSculptedHumanLimbs(bones, {
    upperArm: LIB_MATS.robe,
    forearm: LIB_MATS.stole,
    trim: LIB_MATS.gold,
    skin: LIB_MATS.skin
  }, 'LIB', {
    upperArmL: 0.36, forearmL: 0.35, armScale: 0.96, includeLegs: false
  });

  // Cradled Open Glowing Arcane Book (Left Hand weapon_L)
  const book = new THREE.Group();
  book.position.set(0, 0.02, 0.12);
  const pageL = makePartMesh(new THREE.BoxGeometry(0.20, 0.26, 0.025), LIB_MATS.parchment, 'LIB_BOOK_PAGE_L');
  pageL.position.set(-0.09, 0, 0);
  pageL.rotation.y = 0.42;
  const pageR = makePartMesh(new THREE.BoxGeometry(0.20, 0.26, 0.025), LIB_MATS.parchment, 'LIB_BOOK_PAGE_R');
  pageR.position.set(0.09, 0, 0);
  pageR.rotation.y = -0.42;
  const glowOrb = makePartMesh(new THREE.OctahedronGeometry(0.09, 0), LIB_MATS.arcaneBook, 'LIB_BOOK_ARCANE_LIGHT');
  glowOrb.position.set(0, 0.08, 0.08);
  book.add(pageL, pageR, glowOrb);
  bones.weapon_L.add(book);

  // Feathered Scholar Quill / Wand (Right Hand weapon_R)
  const quill = new THREE.Group();
  quill.position.set(0, 0, 0.05);
  quill.add(makePartMesh(new THREE.CylinderGeometry(0.016, 0.020, 0.88, 7), LIB_MATS.gold, 'LIB_QUILL_ROD'));
  const plume = makePartMesh(new THREE.ConeGeometry(0.075, 0.34, 6), LIB_MATS.parchment, 'LIB_QUILL_FEATHER');
  plume.position.set(0, 0.56, 0);
  quill.add(plume);
  bones.weapon_R.add(quill);

  bones.upper_arm_R.rotation.set(-0.34, 0.14, -0.22);
  bones.forearm_R.rotation.set(-0.62, 0, 0);
  bones.upper_arm_L.rotation.set(-0.56, -0.18, 0.24);
  bones.forearm_L.rotation.set(-0.84, 0, 0);

  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', bones.chest, 0, 0.18, 0.20);
  addSocket('CROWN_APEX', bones.head, 0, 0.38, -0.04);
  addSocket('WEAPON_TIP_R', quill, 0, 0.72, 0);
  addSocket('HAND_CAST_L', book, 0, 0.08, 0.12);
  addSocket('BACK_WING_L', bones.chest, 0.56, 0.36, -0.16);
  addSocket('BACK_WING_R', bones.chest, -0.56, 0.36, -0.16);

  captureRestPose(rig);
  return rig;
}

export const STAGE2_REMAINING_PART1_REGISTRY = {
  wobble: {
    bossId: 'wobble',
    displayName: 'King Wobble',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 0.92, 0], halfHeight: 1.24, elevationDeg: 14 },
    createRig: createKingWobble3DRig,
    applyPose: (rig, atkId, f) => applyCustom16FramePose(rig, atkId, f, { heavy: true, spinA02: true })
  },
  honeybear: {
    bossId: 'honeybear',
    displayName: 'Honey Bear',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 0.98, 0], halfHeight: 1.26, elevationDeg: 14 },
    createRig: createHoneyBear3DRig,
    applyPose: (rig, atkId, f) => applyHoneyBearPose3D(rig, atkId, f)
  },
  sugarplum: {
    bossId: 'sugarplum',
    displayName: 'Sugar Plum Fairy',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 1.10, 0], halfHeight: 1.32, elevationDeg: 13 },
    createRig: createSugarPlum3DRig,
    applyPose: (rig, atkId, f) => applyCustom16FramePose(rig, atkId, f, { caster: true, floatH: 0.08 })
  },
  librarian: {
    bossId: 'librarian',
    displayName: 'Librarian',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 1.12, 0], halfHeight: 1.34, elevationDeg: 13 },
    createRig: createLibrarian3DRig,
    applyPose: (rig, atkId, f) => applyCustom16FramePose(rig, atkId, f, { caster: true, floatH: 0.08, leftMain: true })
  }
};
