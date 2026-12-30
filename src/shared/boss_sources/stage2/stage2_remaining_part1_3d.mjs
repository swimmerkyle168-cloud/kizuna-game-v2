/**
 * KIZUNA STAGE-2 BESPOKE 3D REBUILD — REMAINING GROUP (PART 1 OF 2)
 *
 * Strictly concept-locked 1:1 to Contact Sheet 1 & 2 approved concepts:
 *   10. wobble    — King Wobble: Dignified Emperor Penguin, 5-pt crown, plush ermine collar + fur-lined slate greatcoat, diagonal barrel mallet
 *   11. honeybear — Honey Bear: Grizzly in Crimson Red Chest Armor, single Right-Hand Honeypot Hammer, strapped back/belt spare bowling pot & OHK letter
 *   12. sugarplum — Sugar Plum Witch: Wingless gothic witch, crooked pointed hat, billowing ash-plum curls, spiked epaulets, tiered ruffled gown, raised starburst wand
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
} from '../../kizuna_3d_skeletal_engine.mjs';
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
  const orderStar = makePartMesh(new THREE.OctahedronGeometry(0.068, 0), WOBBLE_MATS.gold, 'WOBBLE_ORDER_MEDALLION');
  orderStar.scale.set(1.0, 1.1, 0.45);
  orderStar.position.set(0.10, 0.16, 0.375);
  bones.chest.add(orderStar);
  const waistBelt = makePartMesh(new THREE.TorusGeometry(0.36, 0.032, 7, 16), WOBBLE_MATS.greatcoat, 'WOBBLE_COAT_BELT');
  waistBelt.rotation.x = Math.PI * 0.5;
  waistBelt.position.set(0, -0.02, 0.03);
  bones.pelvis.add(waistBelt);
  const beltBuckle = makePartMesh(new THREE.BoxGeometry(0.12, 0.10, 0.05), WOBBLE_MATS.gold, 'WOBBLE_BELT_BUCKLE');
  beltBuckle.position.set(0, -0.02, 0.38);
  bones.pelvis.add(beltBuckle);

  // Royal Fur-Trimmed Slate Greatcoat + Tailored Lapels + Gilded Naval Epaulets + Plush Ermine Collar
  const coatBack = makePartMesh(
    createCurvedPanelGeo((v) => 0.62 + v * 0.44, (v) => -0.06 - v * 0.22, () => 0, 1.12, 7, 5, 0.10),
    WOBBLE_MATS.greatcoat, 'WOBBLE_GREATCOAT_BACK'
  );
  coatBack.position.set(0, 0.26, -0.06);
  bones.chest.add(coatBack);
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const coatLapel = makePartMesh(
      createExtrudedGeo([[0, -0.44], [sgn * 0.20, -0.40], [sgn * 0.24, 0.26], [sgn * 0.04, 0.30]], 0.055, 0.010),
      WOBBLE_MATS.greatcoat, `WOBBLE_COAT_LAPEL_${side}`
    );
    coatLapel.position.set(sgn * 0.20, -0.02, 0.24);
    coatLapel.rotation.y = -sgn * 0.46;
    bones.chest.add(coatLapel);
    const furTrim = makePartMesh(new THREE.BoxGeometry(0.10, 0.84, 0.09), WOBBLE_MATS.ermineFur, `WOBBLE_COAT_FUR_TRIM_${side}`);
    furTrim.position.set(sgn * 0.24, -0.14, 0.27);
    bones.chest.add(furTrim);
    // Naval gold shoulder epaulets with hanging fringe + brass double-breasted buttons
    const epaulet = makePartMesh(new THREE.BoxGeometry(0.22, 0.065, 0.16), WOBBLE_MATS.gold, `WOBBLE_EPAULET_${side}`);
    epaulet.position.set(sgn * 0.35, 0.30, 0.02);
    epaulet.rotation.z = -sgn * 0.26;
    bones.chest.add(epaulet);
    const epFringe = makePartMesh(new THREE.CylinderGeometry(0.065, 0.075, 0.12, 8), WOBBLE_MATS.gold, `WOBBLE_EP_FRINGE_${side}`);
    epFringe.position.set(sgn * 0.45, 0.24, 0.02);
    bones.chest.add(epFringe);
    for (let b = 0; b < 3; b++) {
      const btn = makePartMesh(new THREE.SphereGeometry(0.026, 6, 5), WOBBLE_MATS.gold, `WOBBLE_BTN_${side}_${b}`);
      btn.position.set(sgn * 0.19, 0.12 - b * 0.14, 0.34);
      bones.chest.add(btn);
    }
  }
  const ermineCollar = makePartMesh(new THREE.TorusGeometry(0.30, 0.080, 8, 16), WOBBLE_MATS.ermineFur, 'WOBBLE_ERMINE_COLLAR');
  ermineCollar.rotation.x = Math.PI * 0.5;
  ermineCollar.position.set(0, 0.28, 0.0);
  bones.chest.add(ermineCollar);

  // Emperor Penguin Monarch Head: Sculpted Brow-Tuft Crests, White Cheek Patches, Hinged Beak & Jeweled Sovereign Crown
  const head = makePartMesh(new THREE.SphereGeometry(0.22, 12, 10), WOBBLE_MATS.penguinDark, 'WOBBLE_HEAD');
  head.position.set(0, 0.16, 0.01);
  bones.head.add(head);
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const cheek = makePartMesh(new THREE.SphereGeometry(0.115, 8, 7), WOBBLE_MATS.penguinWhite, `WOBBLE_CHEEK_${side}`);
    cheek.scale.set(0.85, 0.95, 0.65);
    cheek.position.set(sgn * 0.095, 0.14, 0.145);
    bones.head.add(cheek);
    const crestTuft = makePartMesh(
      createExtrudedGeo([[0, 0], [sgn * 0.18, 0.09], [sgn * 0.22, 0.02], [sgn * 0.08, -0.04]], 0.032, 0.006),
      WOBBLE_MATS.gold, `WOBBLE_BROW_CREST_${side}`
    );
    crestTuft.position.set(sgn * 0.11, 0.225, 0.14);
    crestTuft.rotation.y = -sgn * 0.32;
    bones.head.add(crestTuft);
    const eye = makePartMesh(new THREE.SphereGeometry(0.028, 6, 5), WOBBLE_MATS.penguinDark, `WOBBLE_EYE_${side}`);
    eye.position.set(sgn * 0.095, 0.19, 0.21);
    bones.head.add(eye);
  }
  const beak = makePartMesh(new THREE.ConeGeometry(0.075, 0.24, 8), WOBBLE_MATS.beak, 'WOBBLE_BEAK');
  beak.rotation.x = Math.PI * 0.52;
  beak.position.set(0, 0.13, 0.265);
  bones.head.add(beak);
  const beakLower = makePartMesh(new THREE.ConeGeometry(0.052, 0.17, 6), WOBBLE_MATS.beak, 'WOBBLE_BEAK_LOWER');
  beakLower.rotation.x = Math.PI * 0.58;
  beakLower.position.set(0, 0.095, 0.24);
  bones.head.add(beakLower);
  const crownBase = makePartMesh(new THREE.CylinderGeometry(0.155, 0.132, 0.115, 10), WOBBLE_MATS.gold, 'WOBBLE_CROWN');
  crownBase.position.set(0, 0.38, 0);
  bones.head.add(crownBase);
  const crownOrb = makePartMesh(new THREE.OctahedronGeometry(0.052, 0), WOBBLE_MATS.gold, 'WOBBLE_CROWN_ORB');
  crownOrb.position.set(0, 0.52, 0);
  bones.head.add(crownOrb);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const pt = makePartMesh(new THREE.ConeGeometry(0.034, 0.13, 5), WOBBLE_MATS.gold, `WOBBLE_CROWN_PT_${i}`);
    pt.position.set(Math.cos(a) * 0.128, 0.485, Math.sin(a) * 0.128);
    bones.head.add(pt);
  }

  // Greatcoat Sleeved Flippers + Brass Cuff Bands + Orange Webbed Penguin Feet
  for (const [side, uArm, fArm, hand, thigh, calf, foot] of [
    ['R', bones.upper_arm_R, bones.forearm_R, bones.hand_R, bones.thigh_R, bones.calf_R, bones.foot_R],
    ['L', bones.upper_arm_L, bones.forearm_L, bones.hand_L, bones.thigh_L, bones.calf_L, bones.foot_L]
  ]) {
    uArm.add(makePartMesh(createTaperedLimbGeo([[0, 0.09], [0.5, 0.105], [1, 0.085]], 0.34, 8, 0.85, 1.05), WOBBLE_MATS.greatcoat, `WOBBLE_SLEEVE_U_${side}`));
    fArm.add(makePartMesh(createTaperedLimbGeo([[0, 0.085], [0.7, 0.080], [1, 0.055]], 0.32, 8, 0.72, 1.05), WOBBLE_MATS.greatcoat, `WOBBLE_SLEEVE_F_${side}`));
    const brassCuff = makePartMesh(new THREE.TorusGeometry(0.082, 0.018, 6, 12), WOBBLE_MATS.gold, `WOBBLE_CUFF_BRASS_${side}`);
    brassCuff.rotation.x = Math.PI * 0.5;
    brassCuff.position.set(0, -0.22, 0);
    fArm.add(brassCuff);
    const furCuff = makePartMesh(new THREE.TorusGeometry(0.074, 0.026, 6, 12), WOBBLE_MATS.ermineFur, `WOBBLE_CUFF_FUR_${side}`);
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

  // Huge Iron-Banded Wooden Barrel Great-Mallet with Iron End-Bosses & Gold Studs
  const mallet = new THREE.Group();
  mallet.position.set(0, -0.02, 0.06);
  const haftMesh = makePartMesh(new THREE.CylinderGeometry(0.036, 0.044, 1.18, 8), WOBBLE_MATS.wood, 'WOBBLE_MALLET_HAFT');
  haftMesh.position.set(0, 0.44, 0);
  mallet.add(haftMesh);
  const pommel = makePartMesh(new THREE.SphereGeometry(0.062, 7, 6), WOBBLE_MATS.iron, 'WOBBLE_MALLET_POMMEL');
  pommel.position.set(0, -0.15, 0);
  mallet.add(pommel);
  const barrel = makePartMesh(
    createUpwardLatheGeo([[0, 0.19], [0.5, 0.26], [1, 0.19]], 0.58, 14),
    WOBBLE_MATS.wood, 'WOBBLE_BARREL_HEAD'
  );
  barrel.rotation.z = Math.PI * 0.5;
  barrel.position.set(0.29, 1.00, 0);
  mallet.add(barrel);
  for (const ox of [-0.22, -0.08, 0.08, 0.22]) {
    const r = Math.abs(ox) > 0.15 ? 0.225 : 0.258;
    const band = makePartMesh(new THREE.TorusGeometry(r, 0.024, 6, 14), WOBBLE_MATS.iron, `WOBBLE_BARREL_BAND_${ox}`);
    band.rotation.y = Math.PI * 0.5;
    band.position.set(ox, 1.00, 0);
    mallet.add(band);
  }
  for (const sgn of [-1, 1]) {
    const boss = makePartMesh(new THREE.ConeGeometry(0.075, 0.14, 6), WOBBLE_MATS.gold, `WOBBLE_BARREL_BOSS_${sgn > 0 ? 'L' : 'R'}`);
    boss.rotation.z = -sgn * Math.PI * 0.5;
    boss.position.set(sgn * 0.34, 1.00, 0);
    mallet.add(boss);
  }
  bones.weapon_R.add(mallet);

  bones.upper_arm_R.rotation.set(-0.24, 0.12, -0.36);
  bones.forearm_R.rotation.set(-0.34, 0, 0);
  // Pitch +Y barrel mallet forward (+Z) & slightly outward (-X) so the barrel head leads every strike!
  bones.weapon_R.rotation.set(1.48, -0.32, 0.28);
  bones.upper_arm_L.rotation.set(-0.28, -0.15, 0.22);
  bones.forearm_L.rotation.set(-0.48, 0, 0);

  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', bones.chest, 0, 0.14, 0.28);
  addSocket('CROWN_APEX', bones.head, 0, 0.54, 0);
  addSocket('WEAPON_GRIP_R', mallet, 0, 0.0, 0);
  addSocket('WEAPON_TIP_R', mallet, 0, 1.04, 0);
  addSocket('HAND_CAST_L', bones.hand_L, 0, -0.02, 0.08);
  addSocket('BACK_WING_L', bones.chest, 0.38, 0.20, -0.24);
  addSocket('BACK_WING_R', bones.chest, -0.38, 0.20, -0.24);

  captureRestPose(rig);
  return rig;
}

export function applyKingWobblePose3D(rig, atkId, fi) {
  const f = Math.max(0, Math.min(15, Math.round(fi || 0)));
  let p = {};
  if (atkId === 'A01') {
    // A01 Royal Mallet Swipe (Trajectory-Reconciled):
    // F00-F05: heavy run-in & back-right coil; F06-F10: low horizontal barrel-mallet cleave across player waist/torso height (y=0.63..1.05); F11-F15: clean recovery
    const swp    = [0.0, -0.32, -0.68, -0.94, -1.0, -0.80, -0.22, 0.36, 0.82, 1.0, 0.78, 0.50, 0.26, 0.10, 0.02, 0.0][f];
    const wind   = Math.max(0, -swp);
    const strike = Math.max(0, swp);
    const actEnv = [0, 0, 0, 0, 0, 0.22, 0.82, 1.0, 1.0, 0.90, 0.62, 0.34, 0.14, 0.04, 0, 0][f];
    p = {
      liftY: -actEnv * 0.14,
      lungeZ: -wind * 0.10 + actEnv * 0.24,
      pelvisYaw: -wind * 0.44 + strike * 0.56,
      spineYaw: -wind * 0.54 + strike * 0.70,
      spinePitch: -wind * 0.08 + actEnv * 0.40,
      armRFwd: -wind * 0.30 + actEnv * 0.14,
      armROut: wind * 0.52 + actEnv * 0.28 - strike * 0.20,
      armRTwist: -wind * 0.22 + strike * 0.38,
      elbowRBend: wind * 0.34 + 0.06,
      weaponRPitch: wind * 0.14 + actEnv * 0.82,
      weaponRYaw: -wind * 0.36 + strike * 0.56,
      weaponRRoll: -wind * 0.22 + strike * 0.36,
      armLFwd: 0.22 - strike * 0.28,
      armLOut: 0.30 + strike * 0.14,
      thighRFwd: actEnv * 0.38,
      kneeRBend: actEnv * 0.34,
      thighLFwd: -actEnv * 0.22
    };
  } else if (atkId === 'A02') {
    // A02 Whirlwind Barrel Spin: Extend barrel head wide outward (+X/+Z) while spinning torso 360+ deg!
    const spinEnv = [0, 0.25, 0.58, 0.88, 1.0, 1.0, 0.98, 0.94, 0.88, 0.78, 0.62, 0.44, 0.26, 0.12, 0.04, 0][f];
    p = {
      liftY: spinEnv * 0.08,
      lungeZ: spinEnv * 0.18,
      spineYaw: spinEnv * Math.PI * 1.75,
      pelvisYaw: spinEnv * Math.PI * 0.35,
      spinePitch: 0.16 * spinEnv,
      armRFwd: 0.36 * spinEnv,
      armROut: 0.72 * spinEnv,
      elbowRBend: -0.05,
      weaponRPitch: 0.22 * spinEnv,
      weaponRYaw: -0.52 * spinEnv,
      armLFwd: 0.42 * spinEnv,
      armLOut: 0.62 * spinEnv,
      thighLFwd: spinEnv * 0.22
    };
  } else if (atkId === 'A03') {
    // A03 Mallet Throw & Retrieval: Wind barrel overhead-back -> snap barrel straight forward on release!
    const wind = [0, 0.36, 0.72, 0.96, 1.0, 0.74, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0][f];
    const rel = [0, 0, 0, 0, 0, 0.24, 0.86, 1.0, 0.94, 0.78, 0.56, 0.34, 0.16, 0.06, 0, 0][f];
    p = {
      lungeZ: -wind * 0.14 + rel * 0.38,
      pelvisYaw: -wind * 0.32 + rel * 0.48,
      spineYaw: -wind * 0.42 + rel * 0.56,
      spinePitch: -wind * 0.18 + rel * 0.28,
      armRFwd: wind * 1.25 + rel * 0.62,
      armROut: wind * 0.34 + 0.12,
      elbowRBend: wind * 0.48,
      weaponRPitch: -wind * 0.82 + rel * 0.42,
      armLFwd: 0.38 - rel * 0.22,
      thighLFwd: rel * 0.36,
      kneeLBend: rel * 0.32
    };
  } else if (atkId === 'A04') {
    // A04 Seismic Floor Smack: Coil down -> leap/heave barrel head overhead -> smash barrel flat onto floor!
    const cr = [0, 0.35, 0.72, 0.96, 1.0, 0.40, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0][f];
    const slam = [0, 0, 0, 0, 0, 0.35, 0.88, 1.0, 0.96, 0.84, 0.62, 0.38, 0.18, 0.06, 0, 0][f];
    p = {
      liftY: cr * 0.16 - slam * 0.08,
      lungeZ: -cr * 0.12 + slam * 0.42,
      spinePitch: -cr * 0.22 + slam * 0.46,
      armRFwd: cr * 1.18 + slam * 0.72,
      armROut: 0.22,
      elbowRBend: cr * 0.32,
      weaponRPitch: -cr * 0.65 + slam * 0.78,
      armLFwd: cr * 0.92 + slam * 0.44,
      armLOut: 0.34,
      thighRFwd: slam * 0.38,
      kneeRBend: cr * 0.40 + slam * 0.36
    };
  } else if (atkId === 'A05') {
    // A05 Cursed Purple Tomato Lob: Two-step windup & forward barrel bat!
    const w = [0, 0.30, 0.66, 0.95, 1.0, 0.60, -0.78, -1.0, -0.84, -0.56, -0.32, -0.16, -0.06, 0, 0, 0][f];
    const wind = Math.max(0, w), bat = Math.max(0, -w);
    p = {
      lungeZ: -wind * 0.10 + bat * 0.26,
      spineYaw: -wind * 0.44 + bat * 0.56,
      spinePitch: -wind * 0.14 + bat * 0.22,
      armRFwd: -wind * 0.16 + bat * 0.58,
      armROut: wind * 0.48 - bat * 0.18,
      weaponRPitch: -wind * 0.20 + bat * 0.34,
      weaponRYaw: -wind * 0.30 + bat * 0.48,
      armLFwd: wind * 0.64 + bat * 0.32,
      armLOut: 0.30
    };
  } else if (atkId === 'A06') {
    // A06 Triple Slam 6-Circle Slow: 3 crisp overhead barrel-head lifts -> 3 heavy forward ground smashes!
    const beat = [0, 0.75, -0.85, -1.0, 0.65, 0.92, -0.92, -1.0, 0.70, 0.96, -0.96, -1.0, -0.60, -0.25, 0, 0][f];
    const up = Math.max(0, beat), down = Math.max(0, -beat);
    p = {
      liftY: up * 0.16 - down * 0.06,
      lungeZ: down * 0.28,
      spinePitch: -up * 0.20 + down * 0.42,
      armRFwd: up * 1.24 + down * 0.68,
      armROut: up * 0.24 + 0.12,
      elbowRBend: up * 0.36,
      weaponRPitch: -up * 0.72 + down * 0.74,
      armLFwd: up * 0.88 + down * 0.32,
      armLOut: 0.32,
      thighRFwd: down * 0.28,
      kneeRBend: down * 0.28
    };
  } else {
    // A07 Tomato Baseball Grand Slam OHK: Deep over-shoulder windup -> colossal barrel-first grand slam swing!
    const chg = [0, 0.20, 0.42, 0.64, 0.82, 0.94, 1.0, 1.0, 0.92, 0.10, 0, 0, 0, 0, 0, 0][f];
    const rel = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.35, 0.96, 1.0, 0.88, 0.56, 0.24, 0][f];
    p = {
      liftY: chg * 0.08 + rel * 0.04,
      lungeZ: -chg * 0.18 + rel * 0.46,
      pelvisYaw: -chg * 0.48 + rel * 0.68,
      spineYaw: -chg * 0.60 + rel * 0.82,
      spinePitch: -chg * 0.18 + rel * 0.30,
      armRFwd: 0.18 + rel * 0.56,
      armROut: chg * 0.68 - rel * 0.36,
      elbowRBend: chg * 0.52,
      weaponRPitch: -chg * 0.32 + rel * 0.46,
      weaponRYaw: -chg * 0.48 + rel * 0.64,
      armLFwd: chg * 0.54 + rel * 0.36,
      armLOut: chg * 0.22 + 0.22,
      thighRFwd: rel * 0.42,
      kneeRBend: rel * 0.34
    };
  }
  applyAnatomicalPose(rig, p);
}

/* ============================================================================
 * 11. HONEY BEAR — Stocky Brown Grizzly in Strapped Crimson Dragon-Scale Chest Armor
 *     & Forearm Bracers + Bare Round-Eared Fanged Bear Head + Bottom-Haft
 *     Outward-Swinging Honeypot Great-Hammer + Back Spare Bowling Pot
 * ============================================================================ */
const BEAR_MATS = {
  fur:        { baseHex: '#7c4720', shadowHex: '#3b1e0a', hiHex: '#c48349', accentHex: '#e6b17a', bank: 'hair', detailPattern: 'hair_waves' },
  furDark:    { baseHex: '#593014', shadowHex: '#261205', hiHex: '#94582b', bank: 'hair', detailPattern: 'hair_waves' },
  muzzle:     { baseHex: '#c99560', shadowHex: '#6b4523', hiHex: '#f0cfa0', bank: 'skin' },
  redArmor:   { baseHex: '#b91c1c', shadowHex: '#450a0a', hiHex: '#f87171', accentHex: '#facc15', bank: 'armor', detailPattern: 'dragon_scales' },
  redCloth:   { baseHex: '#881337', shadowHex: '#380614', hiHex: '#dc2626', accentHex: '#eab308', bank: 'cloth', detailPattern: 'pleats' },
  dragonGold: { baseHex: '#eab308', shadowHex: '#78350f', hiHex: '#fef08a', accentHex: '#ffffff', bank: 'gold', detailPattern: 'filigree' },
  leather:    { baseHex: '#3b2210', shadowHex: '#140a04', hiHex: '#6e4423', accentHex: '#eab308', bank: 'armor', detailPattern: 'filigree' },
  potWood:    { baseHex: '#7c421a', shadowHex: '#331706', hiHex: '#bf7239', bank: 'armor' },
  iron:       { baseHex: '#334155', shadowHex: '#0f172a', hiHex: '#94a3b8', bank: 'metal' },
  honeyGlow:  { baseHex: '#eab308', shadowHex: '#92400e', hiHex: '#fef08a', bank: 'glow', emissive: true },
  amberEye:   { baseHex: '#fbbf24', shadowHex: '#b45309', hiHex: '#ffffff', bank: 'glow', emissive: true },
  parchment:  { baseHex: '#fef3c7', shadowHex: '#b45309', hiHex: '#ffffff', bank: 'cloth' },
  ivory:      { baseHex: '#f8fafc', shadowHex: '#94a3b8', hiHex: '#ffffff', bank: 'ivory' },
  dark:       { baseHex: '#1a110c', shadowHex: '#070403', hiHex: '#3b2820', bank: 'dark' }
};

export function makeHoneyPotGroup(prefix, scale = 1.0) {
  const g = new THREE.Group();
  // Faceted octagonal iron-stave war-jar (crisp angular edges in ASCII rasterization, zero soft circle silhouette)
  const pot = makePartMesh(
    createUpwardLatheGeo([[0, 0.14 * scale], [0.36, 0.25 * scale], [0.74, 0.22 * scale], [0.88, 0.155 * scale], [1, 0.195 * scale]], 0.46 * scale, 8),
    BEAR_MATS.potWood, `${prefix}_POT_BODY`
  );
  pot.position.set(0, -0.20 * scale, 0);
  g.add(pot);
  for (const hy of [-0.06, 0.08]) {
    const hoop = makePartMesh(new THREE.CylinderGeometry(0.245 * scale, 0.245 * scale, 0.048 * scale, 8, 1, true), BEAR_MATS.iron, `${prefix}_POT_HOOP_${hy > 0 ? 'HI' : 'LO'}`);
    hoop.position.set(0, hy * scale, 0);
    g.add(hoop);
  }
  const rim = makePartMesh(new THREE.CylinderGeometry(0.20 * scale, 0.18 * scale, 0.065 * scale, 8), BEAR_MATS.honeyGlow, `${prefix}_HONEY_RIM`);
  rim.position.set(0, 0.24 * scale, 0);
  g.add(rim);
  const cap = makePartMesh(new THREE.CylinderGeometry(0.11 * scale, 0.17 * scale, 0.075 * scale, 6), BEAR_MATS.honeyGlow, `${prefix}_HONEY_CAP`);
  cap.position.set(0, 0.29 * scale, 0);
  g.add(cap);
  const drip = makePartMesh(new THREE.ConeGeometry(0.062 * scale, 0.18 * scale, 4), BEAR_MATS.honeyGlow, `${prefix}_HONEY_DRIP`);
  drip.rotation.x = Math.PI;
  drip.position.set(0.09 * scale, 0.13 * scale, 0.19 * scale);
  g.add(drip);
  return g;
}

export function makeSealedLetterGroup(prefix = 'BEAR_OHK_LETTER', scale = 1.0) {
  const g = new THREE.Group();
  const ohkLetter = makePartMesh(new THREE.BoxGeometry(0.28 * scale, 0.21 * scale, 0.032 * scale), BEAR_MATS.parchment, prefix);
  g.add(ohkLetter);
  const flap = makePartMesh(new THREE.ConeGeometry(0.14 * scale, 0.11 * scale, 3), BEAR_MATS.dragonGold, `${prefix}_FLAP`);
  flap.rotation.set(0, 0, Math.PI);
  flap.scale.set(1.25, 1.0, 0.28);
  flap.position.set(0, 0.03 * scale, 0.018 * scale);
  g.add(flap);
  const waxSeal = makePartMesh(new THREE.CylinderGeometry(0.044 * scale, 0.044 * scale, 0.022 * scale, 6), BEAR_MATS.redArmor, `${prefix}_SEAL`);
  waxSeal.rotation.x = Math.PI * 0.5;
  waxSeal.position.set(0, -0.01 * scale, 0.024 * scale);
  g.add(waxSeal);
  return g;
}

function makeMicroBeeMesh(prefix, scale = 1.0) {
  const bee = new THREE.Group();
  const body = makePartMesh(new THREE.OctahedronGeometry(0.046 * scale, 0), BEAR_MATS.honeyGlow, `${prefix}_BODY`);
  body.scale.set(0.85, 0.85, 1.55);
  bee.add(body);
  const band = makePartMesh(new THREE.BoxGeometry(0.072 * scale, 0.072 * scale, 0.028 * scale), BEAR_MATS.dark, `${prefix}_STRIPE`);
  bee.add(band);
  for (const sgn of [-1, 1]) {
    const wing = makePartMesh(createExtrudedGeo([[0, 0], [sgn * 0.075 * scale, 0.03 * scale], [sgn * 0.055 * scale, -0.025 * scale]], 0.008 * scale, 0.002), BEAR_MATS.ivory, `${prefix}_WING_${sgn > 0 ? 'L' : 'R'}`);
    wing.position.set(sgn * 0.02 * scale, 0.032 * scale, 0);
    bee.add(wing);
  }
  return bee;
}

export function createHoneyBear3DRig() {
  // Stocky, barrel-chested, low-centered Grizzly Bear proportions (NOT a tall slender humanoid knight!)
  const rig = createHumanoidSkeleton({
    pelvisY: 0.84, spineH: 0.28, chestH: 0.42, neckY: 0.24,
    shoulderX: 0.54, shoulderY: 0.27, upperArmL: 0.42, forearmL: 0.40,
    hipX: 0.26, thighL: 0.40, calfL: 0.38
  });
  const { bones, addSocket } = rig;

  // 1. STOCKY FURRY GRIZZLY BELLY, FLANKS, LEATHER WAR-BELT & SHORT HIP FAULDS
  const furryPelvis = makePartMesh(
    new THREE.SphereGeometry(0.42, 12, 10),
    BEAR_MATS.fur, 'BEAR_BELLY_PLATE_CORE'
  );
  furryPelvis.scale.set(1.16, 0.86, 0.96);
  furryPelvis.position.set(0, 0.14, 0.02);
  bones.pelvis.add(furryPelvis);

  // Broad furry lower bear belly (visible beneath the strapped crimson chestplate for Tummy Drum!)
  const furryBelly = makePartMesh(
    new THREE.SphereGeometry(0.39, 12, 10),
    BEAR_MATS.fur, 'BEAR_FUR_ABDOMEN'
  );
  furryBelly.scale.set(1.12, 0.92, 0.94);
  furryBelly.position.set(0, 0.12, 0.06);
  bones.spine.add(furryBelly);

  // Subtle warm tan belly fur patch (classic grizzly contrast!)
  const bellyPatch = makePartMesh(
    new THREE.SphereGeometry(0.24, 10, 8),
    BEAR_MATS.muzzle, 'BEAR_FUR_BELLY_PATCH'
  );
  bellyPatch.scale.set(0.98, 0.85, 0.46);
  bellyPatch.position.set(0, 0.11, 0.33);
  bones.spine.add(bellyPatch);

  // Sturdy short bear tail stub at back of pelvis
  const bearTail = makePartMesh(new THREE.SphereGeometry(0.11, 8, 6), BEAR_MATS.furDark, 'BEAR_TAIL');
  bearTail.scale.set(1.0, 0.92, 1.15);
  bearTail.position.set(0, 0.06, -0.39);
  bones.pelvis.add(bearTail);

  // Heavy Studded Leather War-Belt & Hexagonal Gold Buckle
  const belt = makePartMesh(new THREE.CylinderGeometry(0.45, 0.46, 0.105, 10), BEAR_MATS.leather, 'BEAR_WAIST_BELT');
  belt.scale.set(1.10, 1.0, 0.92);
  belt.position.set(0, 0.03, 0.03);
  bones.pelvis.add(belt);

  const buckle = makePartMesh(
    createExtrudedGeo([[-0.10, 0.08], [0.10, 0.08], [0.13, 0], [0.08, -0.09], [-0.08, -0.09], [-0.13, 0]], 0.055, 0.010),
    BEAR_MATS.dragonGold, 'BEAR_BELT_BUCKLE'
  );
  buckle.position.set(0, 0.03, 0.43);
  bones.pelvis.add(buckle);

  // 3 Compact Strapped Crimson Hip Tassets (leaving furry bear thighs clearly exposed!)
  for (let t = 0; t < 3; t++) {
    const idx = t - 1;
    const tasset = makePartMesh(
      createExtrudedGeo([[-0.12, 0], [0.12, 0], [0.14, -0.14], [0, -0.20], [-0.14, -0.14]], 0.036, 0.008),
      idx === 0 ? BEAR_MATS.redArmor : BEAR_MATS.leather, `BEAR_DRAGON_TASSET_${t}`
    );
    tasset.position.set(idx * 0.26, 0.02, 0.39 - Math.abs(idx) * 0.12);
    tasset.rotation.y = idx * 0.56;
    tasset.rotation.x = -0.12;
    bones.pelvis.add(tasset);
  }

  // 2. BROAD FURRY GRIZZLY BARREL CHEST + STRAPPED CRIMSON DRAGON-SCALE CUIRASS
  const furryBarrelChest = makePartMesh(
    new THREE.SphereGeometry(0.49, 14, 12),
    BEAR_MATS.fur, 'BEAR_FUR_CHEST_CORE'
  );
  furryBarrelChest.scale.set(1.18, 0.96, 0.92);
  furryBarrelChest.position.set(0, 0.22, 0.01);
  bones.chest.add(furryBarrelChest);

  // Iconic Hunched Grizzly Bear Back-Hump & Shaggy Shoulder Ruff (pure dark grizzly fur!)
  const grizzlyHump = makePartMesh(
    new THREE.SphereGeometry(0.36, 12, 10),
    BEAR_MATS.furDark, 'BEAR_GRIZZLY_HUMP'
  );
  grizzlyHump.scale.set(1.26, 0.84, 0.88);
  grizzlyHump.position.set(0, 0.37, -0.16);
  bones.chest.add(grizzlyHump);

  // Thick furry grizzly neck cylinder connecting broad shoulders cleanly up to bare bear head
  const bearNeck = makePartMesh(
    new THREE.CylinderGeometry(0.24, 0.32, 0.24, 10),
    BEAR_MATS.fur, 'BEAR_FUR_NECK'
  );
  bearNeck.position.set(0, 0.44, 0.02);
  bones.chest.add(bearNeck);

  // Shaggy Grizzly Neck Ruff Tufts around base of neck
  for (let f = -3; f <= 3; f++) {
    const tuft = makePartMesh(new THREE.ConeGeometry(0.085, 0.20, 5), BEAR_MATS.furDark, `BEAR_MANE_TUFT_${f + 3}`);
    const ang = f * 0.44;
    tuft.position.set(Math.sin(ang) * 0.30, 0.43, -Math.cos(ang) * 0.20 - 0.02);
    tuft.rotation.set(-0.28, 0, -Math.sin(ang) * 0.48);
    bones.chest.add(tuft);
  }

  // Strapped Crimson Dragon-Scale Breastplate Cuirass (fitted OVER the furry chest, NOT enclosing the whole bear!)
  const redBreastplate = makePartMesh(
    createExtrudedGeo([[-0.42, 0.34], [0.42, 0.34], [0.36, 0.12], [0.24, -0.02], [-0.24, -0.02], [-0.36, 0.12]], 0.16, 0.018),
    BEAR_MATS.redArmor, 'BEAR_RED_CHEST_ARMOR'
  );
  redBreastplate.position.set(0, 0.08, 0.28);
  redBreastplate.rotation.x = 0.06;
  bones.chest.add(redBreastplate);

  // Sculpted Twin Crimson Pectoral Plates & Visible Leather Harness Straps buckling over furry shoulders
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const pec = makePartMesh(
      createExtrudedGeo([[0, 0.20], [sgn * 0.30, 0.25], [sgn * 0.33, 0.08], [sgn * 0.13, 0.0], [0, 0.03]], 0.055, 0.010),
      BEAR_MATS.redArmor, `BEAR_PEC_PLATE_${side}`
    );
    pec.position.set(sgn * 0.03, 0.14, 0.42);
    pec.rotation.y = -sgn * 0.26;
    bones.chest.add(pec);

    // Thick leather shoulder harness strap looping over the furry upper shoulder
    const shoulderStrap = makePartMesh(new THREE.BoxGeometry(0.10, 0.26, 0.56), BEAR_MATS.leather, `BEAR_ARMOR_STRAP_${side}`);
    shoulderStrap.position.set(sgn * 0.29, 0.38, 0.02);
    shoulderStrap.rotation.z = -sgn * 0.18;
    bones.chest.add(shoulderStrap);

    const chestBuckle = makePartMesh(new THREE.BoxGeometry(0.12, 0.055, 0.055), BEAR_MATS.dragonGold, `BEAR_ARMOR_CLASP_${side}`);
    chestBuckle.position.set(sgn * 0.28, 0.35, 0.41);
    chestBuckle.rotation.z = -sgn * 0.22;
    bones.chest.add(chestBuckle);
  }

  // Side leather cinch straps wrapping the cuirass across the bear's furry ribs
  for (const hy of [0.14, 0.26]) {
    const ribStrap = makePartMesh(new THREE.CylinderGeometry(0.51, 0.51, 0.055, 10, 1, true), BEAR_MATS.leather, `BEAR_RIB_STRAP_${hy > 0.2 ? 'HI' : 'LO'}`);
    ribStrap.scale.set(1.16, 1.0, 0.90);
    ribStrap.position.set(0, hy, 0.02);
    bones.chest.add(ribStrap);
  }

  // Low-profile Crimson-Gold Collar Rim sitting cleanly at collarbone level (ZERO face occlusion!)
  const redCollar = makePartMesh(new THREE.CylinderGeometry(0.29, 0.28, 0.075, 8, 1, true, Math.PI * 0.18, Math.PI * 1.64), BEAR_MATS.redArmor, 'BEAR_RED_COLLAR_RIM');
  redCollar.position.set(0, 0.38, 0.04);
  bones.chest.add(redCollar);

  // Hexagonal Dragon-Gold Chest Crest & Warm Amber Bee Medallion
  const chestMedallion = makePartMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 6), BEAR_MATS.dragonGold, 'BEAR_RED_ARMOR_CREST');
  chestMedallion.rotation.x = Math.PI * 0.5;
  chestMedallion.position.set(0, 0.24, 0.47);
  bones.chest.add(chestMedallion);
  const chestCore = makePartMesh(new THREE.CylinderGeometry(0.062, 0.062, 0.058, 6), BEAR_MATS.honeyGlow, 'BEAR_CREST_BEE_CORE');
  chestCore.rotation.x = Math.PI * 0.5;
  chestCore.position.set(0, 0.24, 0.48);
  bones.chest.add(chestCore);

  // 3. LOW-PROFILE FITTED CRIMSON SHOULDER CAPS (Below Ear Level so Bare Bear Head & Round Ears Pop!)
  for (const [sgn, side, clav] of [[-1, 'R', bones.clavicle_R], [1, 'L', bones.clavicle_L]]) {
    // Exposed furry grizzly shoulder deltoid underneath
    const furDeltoid = makePartMesh(new THREE.SphereGeometry(0.19, 10, 8), BEAR_MATS.fur, `BEAR_FUR_SHOULDER_${side}`);
    furDeltoid.scale.set(1.06, 0.96, 1.02);
    furDeltoid.position.set(sgn * 0.08, -0.02, 0.0);
    clav.add(furDeltoid);

    // Compact strapped crimson dragon-scale shoulder cap hugging the outer shoulder
    const padCap = makePartMesh(
      new THREE.SphereGeometry(0.225, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
      BEAR_MATS.redArmor, `BEAR_RED_SHLDR_PAD_${side}`
    );
    padCap.scale.set(1.12, 0.84, 1.08);
    padCap.position.set(sgn * 0.11, 0.02, 0.0);
    padCap.rotation.z = -sgn * 0.46;
    clav.add(padCap);

    // Gold trim rim & leather buckle strap
    const padTrim = makePartMesh(new THREE.TorusGeometry(0.20, 0.024, 6, 10, Math.PI * 1.15), BEAR_MATS.dragonGold, `BEAR_PAD_TRIM_${side}`);
    padTrim.position.set(sgn * 0.13, -0.03, 0.0);
    padTrim.rotation.set(Math.PI * 0.5, sgn * 0.46, 0);
    clav.add(padTrim);
  }

  // Strapped Back/Belt Faceted Spare Honey War-Jar (`BEAR_BACK_SPARE_POT`) tucked low on back so it never pokes behind head
  const backPot = makeHoneyPotGroup('BEAR_BACK_SPARE_POT', 1.16);
  backPot.position.set(-0.06, -0.08, -0.48);
  backPot.rotation.z = -0.22;
  bones.back_prop.add(backPot);
  rig.sparePot = backPot;

  const sling = makePartMesh(new THREE.BoxGeometry(0.085, 0.64, 0.58), BEAR_MATS.leather, 'BEAR_POT_SLING');
  sling.position.set(0.02, 0.19, -0.04);
  sling.rotation.z = 0.54;
  bones.chest.add(sling);

  // 4. UNMISTAKABLE BARE GRIZZLY BEAR HEAD — ROUND EARS, PROTRUDING TAN SNOUT, BLACK NOSE & SNARLING FANGS!
  const bearHead = makePartMesh(
    new THREE.SphereGeometry(0.28, 12, 10),
    BEAR_MATS.fur, 'BEAR_HEAD'
  );
  bearHead.scale.set(1.18, 1.02, 1.12);
  bearHead.position.set(0, 0.21, 0.04);
  bones.head.add(bearHead);

  // Broad grizzly crown & brow volume
  const bearForehead = makePartMesh(
    new THREE.SphereGeometry(0.21, 10, 8),
    BEAR_MATS.furDark, 'BEAR_FOREHEAD_FUR'
  );
  bearForehead.scale.set(1.12, 0.72, 0.96);
  bearForehead.position.set(0, 0.34, 0.07);
  bones.head.add(bearForehead);

  // Prominent Protruding Warm-Tan Grizzly Snout / Muzzle
  const muzzle = makePartMesh(
    new THREE.SphereGeometry(0.165, 10, 8),
    BEAR_MATS.muzzle, 'BEAR_MUZZLE'
  );
  muzzle.scale.set(1.06, 0.78, 1.38);
  muzzle.position.set(0, 0.155, 0.30);
  bones.head.add(muzzle);

  // Snout bridge blending snout smoothly into skull
  const snoutBridge = makePartMesh(new THREE.BoxGeometry(0.18, 0.10, 0.22), BEAR_MATS.fur, 'BEAR_SNOUT_BRIDGE');
  snoutBridge.position.set(0, 0.23, 0.23);
  snoutBridge.rotation.x = 0.24;
  bones.head.add(snoutBridge);

  // Dark Mouth Cavity + Open Snarling Lower Grizzly Jaw
  const mouthDark = makePartMesh(new THREE.BoxGeometry(0.19, 0.075, 0.16), BEAR_MATS.dark, 'BEAR_MOUTH_INTERIOR');
  mouthDark.position.set(0, 0.072, 0.30);
  bones.head.add(mouthDark);

  const jaw = makePartMesh(new THREE.BoxGeometry(0.22, 0.088, 0.22), BEAR_MATS.muzzle, 'BEAR_JAW');
  jaw.position.set(0, 0.015, 0.28);
  jaw.rotation.x = 0.14;
  bones.head.add(jaw);

  const chinFur = makePartMesh(new THREE.SphereGeometry(0.13, 8, 6), BEAR_MATS.furDark, 'BEAR_CHIN_FUR');
  chinFur.scale.set(1.08, 0.65, 1.05);
  chinFur.position.set(0, -0.02, 0.22);
  bones.head.add(chinFur);

  // Big Bold Black Bear Nose right at snout tip!
  const nose = makePartMesh(new THREE.SphereGeometry(0.076, 8, 6), BEAR_MATS.dark, 'BEAR_NOSE');
  nose.scale.set(1.32, 0.86, 0.94);
  nose.position.set(0, 0.205, 0.485);
  bones.head.add(nose);

  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    // ICONIC ROUND GRIZZLY BEAR EARS (clearly silhouetted high on both sides of the bare skull!)
    const earOuter = makePartMesh(
      new THREE.CylinderGeometry(0.118, 0.125, 0.072, 10),
      BEAR_MATS.furDark, `BEAR_EAR_${side}`
    );
    earOuter.rotation.x = Math.PI * 0.5;
    earOuter.rotation.z = -sgn * 0.18;
    earOuter.position.set(sgn * 0.26, 0.43, -0.02);
    bones.head.add(earOuter);

    const earInner = makePartMesh(
      new THREE.CylinderGeometry(0.068, 0.072, 0.045, 8),
      BEAR_MATS.muzzle, `BEAR_EAR_INNER_${side}`
    );
    earInner.rotation.x = Math.PI * 0.5;
    earInner.rotation.z = -sgn * 0.18;
    earInner.position.set(sgn * 0.255, 0.425, 0.024);
    bones.head.add(earInner);

    // Wide Shaggy Grizzly Jowls / Cheek Fur Puffs
    const cheekPuff = makePartMesh(new THREE.SphereGeometry(0.14, 8, 6), BEAR_MATS.fur, `BEAR_CHEEK_PUFF_${side}`);
    cheekPuff.scale.set(1.05, 0.88, 0.92);
    cheekPuff.position.set(sgn * 0.26, 0.12, 0.08);
    bones.head.add(cheekPuff);

    const cheekTuft = makePartMesh(new THREE.ConeGeometry(0.065, 0.16, 5), BEAR_MATS.furDark, `BEAR_CHEEK_TUFT_${side}`);
    cheekTuft.position.set(sgn * 0.34, 0.09, 0.04);
    cheekTuft.rotation.z = -sgn * 1.25;
    bones.head.add(cheekTuft);

    // Fierce Furred Grizzly Brow Ridge (natural dark bear fur, preserving BEAR_BROW_RIDGE_ contract!)
    const brow = makePartMesh(new THREE.BoxGeometry(0.125, 0.048, 0.095), BEAR_MATS.furDark, `BEAR_BROW_RIDGE_${side}`);
    brow.position.set(sgn * 0.115, 0.295, 0.285);
    brow.rotation.z = sgn * 0.26;
    bones.head.add(brow);

    // Bright Fierce Amber Bear Eyes
    const eye = makePartMesh(new THREE.SphereGeometry(0.036, 8, 6), BEAR_MATS.amberEye, `BEAR_EYE_${side}`);
    eye.scale.set(1.22, 0.82, 0.85);
    eye.position.set(sgn * 0.118, 0.252, 0.305);
    bones.head.add(eye);

    // Crisp White Snarling Bear Fangs protruding clearly from the growling snout!
    const upperFang = makePartMesh(new THREE.ConeGeometry(0.026, 0.095, 4), BEAR_MATS.ivory, `BEAR_FANG_UP_${side}`);
    upperFang.rotation.x = Math.PI;
    upperFang.position.set(sgn * 0.082, 0.072, 0.405);
    bones.head.add(upperFang);

    const lowerFang = makePartMesh(new THREE.ConeGeometry(0.023, 0.082, 4), BEAR_MATS.ivory, `BEAR_FANG_LO_${side}`);
    lowerFang.position.set(sgn * 0.068, 0.045, 0.388);
    bones.head.add(lowerFang);
  }

  // 5. THICK FURRY GRIZZLY ARMS + STRAPPED CRIMSON BRACERS + CLAWED BEAR PAWS & STOCKY FURRY LEGS
  for (const [sgn, side, uArm, fArm, hand, thigh, calf, foot] of [
    [-1, 'R', bones.upper_arm_R, bones.forearm_R, bones.hand_R, bones.thigh_R, bones.calf_R, bones.foot_R],
    [1,  'L', bones.upper_arm_L, bones.forearm_L, bones.hand_L, bones.thigh_L, bones.calf_L, bones.foot_L]
  ]) {
    // 100% Thick Muscular Furry Brown Grizzly Upper Arms!
    uArm.add(makePartMesh(createTaperedLimbGeo([[0, 0.158], [0.45, 0.148], [1, 0.128]], 0.42, 8, 1.08, 1.04), BEAR_MATS.fur, `BEAR_UPPER_ARM_${side}`));

    // Thick Furry Forearm Base wrapped with a Strapped Crimson Dragon-Scale Bracer!
    fArm.add(makePartMesh(createTaperedLimbGeo([[0, 0.132], [0.45, 0.138], [1, 0.112]], 0.40, 8, 1.08, 1.06), BEAR_MATS.fur, `BEAR_FOREARM_${side}`));

    // Strapped Crimson Dragon-Scale Forearm Bracer (open inner wrist/elbow so fur shows cleanly!)
    const bracer = makePartMesh(
      new THREE.CylinderGeometry(0.148, 0.128, 0.24, 8, 1, false),
      BEAR_MATS.redArmor, `BEAR_BRACER_${side}`
    );
    bracer.scale.set(1.06, 1.0, 1.06);
    bracer.position.set(0, -0.22, 0.0);
    fArm.add(bracer);

    // Leather Cinch Straps & Gold Wrist Cuff on the Bracer
    const bracerStrap = makePartMesh(new THREE.CylinderGeometry(0.154, 0.152, 0.044, 8), BEAR_MATS.leather, `BEAR_BRACER_STRAP_${side}`);
    bracerStrap.position.set(0, -0.14, 0);
    fArm.add(bracerStrap);

    const cuff = makePartMesh(new THREE.CylinderGeometry(0.134, 0.134, 0.048, 8), BEAR_MATS.dragonGold, `BEAR_CUFF_${side}`);
    cuff.position.set(0, -0.33, 0);
    fArm.add(cuff);

    // Broad Exposed Furry Brown Grizzly Bear Paws + 4 Curved Ivory Bear Claws!
    const paw = makePartMesh(new THREE.SphereGeometry(0.132, 8, 6), BEAR_MATS.furDark, `BEAR_HAND_${side}`);
    paw.scale.set(1.12, 0.88, 1.24);
    paw.position.set(0, -0.02, 0.03);
    hand.add(paw);
    for (let c = 0; c < 4; c++) {
      const claw = makePartMesh(new THREE.ConeGeometry(0.020, 0.12, 4), BEAR_MATS.ivory, `BEAR_GAUNTLET_CLAW_${side}_${c}`);
      claw.rotation.x = Math.PI * 0.58;
      claw.position.set((c - 1.5) * 0.038, -0.042, 0.165);
      hand.add(claw);
    }

    // Heavy Stocky Furry Brown Grizzly Thighs & Calves (NOT skinny robot legs!)
    thigh.add(makePartMesh(createTaperedLimbGeo([[0, 0.195], [0.45, 0.180], [1, 0.146]], 0.40, 8, 1.12, 1.06), BEAR_MATS.fur, `BEAR_THIGH_${side}`));
    calf.add(makePartMesh(createTaperedLimbGeo([[0, 0.148], [0.45, 0.142], [1, 0.128]], 0.38, 8, 1.10, 1.08), BEAR_MATS.fur, `BEAR_CALF_${side}`));

    // Compact Front-Strapped Crimson Shin Guard & Gold Knee Cap (leaving furry back & sides of bear legs visible!)
    const shinPlate = makePartMesh(
      createExtrudedGeo([[-0.11, 0.02], [0.11, 0.02], [0.12, -0.14], [0.09, -0.28], [-0.09, -0.28], [-0.12, -0.14]], 0.065, 0.010),
      BEAR_MATS.redArmor, `BEAR_SHIN_GUARD_${side}`
    );
    shinPlate.position.set(0, -0.04, 0.125);
    calf.add(shinPlate);

    const shinStrap = makePartMesh(new THREE.CylinderGeometry(0.148, 0.145, 0.046, 8), BEAR_MATS.leather, `BEAR_SHIN_STRAP_${side}`);
    shinStrap.position.set(0, -0.17, 0);
    calf.add(shinStrap);

    const kneePlate = makePartMesh(
      createExtrudedGeo([[-0.085, 0.055], [0.085, 0.055], [0.10, -0.04], [0, -0.11], [-0.10, -0.04]], 0.055, 0.008),
      BEAR_MATS.dragonGold, `BEAR_KNEE_${side}`
    );
    kneePlate.position.set(0, 0.01, 0.142);
    calf.add(kneePlate);

    // Wide Plantigrade Furry Grizzly Bear Feet + 3 Bold Ivory Bear Toe Claws!
    const bearFoot = makePartMesh(new THREE.SphereGeometry(0.155, 8, 6), BEAR_MATS.furDark, `BEAR_BOOT_${side}`);
    bearFoot.scale.set(1.16, 0.56, 1.52);
    bearFoot.position.set(0, -0.02, 0.08);
    foot.add(bearFoot);
    for (let tc = -1; tc <= 1; tc++) {
      const toeClaw = makePartMesh(new THREE.ConeGeometry(0.024, 0.105, 4), BEAR_MATS.ivory, `BEAR_TOE_CLAW_${side}_${tc + 1}`);
      toeClaw.rotation.x = Math.PI * 0.54;
      toeClaw.position.set(tc * 0.064, -0.045, 0.30);
      foot.add(toeClaw);
    }
  }

  // 6. BOTTOM-HAFT GRIPPED HONEYPOT GREAT-HAMMER (`bones.weapon_R` ONLY — Heavy Head Extends FAR OUTWARD!)
  //    Grip is at y = 0 (right above pommel); entire long shaft + massive Honeypot War-Maul Head extend to y = +1.28!
  const hammer = new THREE.Group();
  hammer.position.set(0, -0.02, 0.06);

  // Long Iron-Bound Hardwood Shaft running from y = -0.20 (pommel) up to y = +1.28 (far hammer head!)
  const shaft = makePartMesh(new THREE.CylinderGeometry(0.050, 0.058, 1.48, 8), BEAR_MATS.iron, 'BEAR_HAMMER_SHAFT');
  shaft.position.set(0, 0.54, 0);
  hammer.add(shaft);

  // Leather grip wrap right inside the bear's paw
  const gripWrap = makePartMesh(new THREE.CylinderGeometry(0.064, 0.064, 0.24, 8), BEAR_MATS.leather, 'BEAR_HAMMER_GRIP');
  gripWrap.position.set(0, 0.02, 0);
  hammer.add(gripWrap);

  // Compact Golden Pommel Cap just below the bear's paw (never sticks far behind!)
  const pommel = makePartMesh(new THREE.ConeGeometry(0.078, 0.14, 6), BEAR_MATS.dragonGold, 'BEAR_HAMMER_POMMEL');
  pommel.rotation.x = Math.PI;
  pommel.position.set(0, -0.24, 0);
  hammer.add(pommel);

  // Massive Faceted Honeypot War-Maul Head mounted at the FAR TIP (y = +1.26) so it swings WIDE OUTWARD!
  const hammerHead = new THREE.Group();
  hammerHead.position.set(0, 1.26, 0);

  // Massive 8-sided Faceted Wooden Honeypot War-Maul Keg Body
  const headPot = makePartMesh(
    createUpwardLatheGeo([[0, 0.22], [0.36, 0.36], [0.74, 0.31], [0.88, 0.22], [1, 0.26]], 0.74, 8),
    BEAR_MATS.potWood, 'BEAR_HONEYPOT_HAMMER_HEAD'
  );
  headPot.rotation.z = Math.PI * 0.5;
  headPot.position.set(0.37, 0, 0);
  hammerHead.add(headPot);

  // Heavy Faceted Iron Striker Collar Bands
  for (const hx of [-0.18, 0.18]) {
    const band = makePartMesh(new THREE.CylinderGeometry(0.325, 0.325, 0.075, 8, 1, true), BEAR_MATS.iron, `BEAR_HAMMER_HOOP_${hx > 0 ? 'L' : 'R'}`);
    band.rotation.z = Math.PI * 0.5;
    band.position.set(hx, 0, 0);
    hammerHead.add(band);
  }

  // Crimson-Gold Impact Strike Cap on leading face
  const strikeCap = makePartMesh(new THREE.CylinderGeometry(0.29, 0.23, 0.11, 8), BEAR_MATS.redArmor, 'BEAR_HAMMER_STRIKE_CAP');
  strikeCap.rotation.z = Math.PI * 0.5;
  strikeCap.position.set(0.36, 0, 0);
  hammerHead.add(strikeCap);

  for (const sideSgn of [-1, 1]) {
    const flange = makePartMesh(
      createExtrudedGeo([[-0.11, 0], [0.11, 0], [0.15, 0.22], [0, 0.30], [-0.15, 0.22]], 0.052, 0.010),
      BEAR_MATS.dragonGold, `BEAR_HAMMER_DRAGON_WING_${sideSgn > 0 ? 'F' : 'B'}`
    );
    flange.position.set(0.02, 0.16, sideSgn * 0.25);
    flange.rotation.x = sideSgn * 0.40;
    hammerHead.add(flange);
  }

  // Golden Honey Sloshing Rim & Drip on trailing side of Honeypot Head
  const headHoney = makePartMesh(new THREE.CylinderGeometry(0.23, 0.19, 0.11, 8), BEAR_MATS.honeyGlow, 'BEAR_HAMMER_HONEY_SLOSH');
  headHoney.rotation.z = Math.PI * 0.5;
  headHoney.position.set(-0.35, 0, 0);
  hammerHead.add(headHoney);
  const headDrip = makePartMesh(new THREE.ConeGeometry(0.078, 0.26, 4), BEAR_MATS.honeyGlow, 'BEAR_HAMMER_DRIP');
  headDrip.position.set(-0.20, -0.30, 0.10);
  headDrip.rotation.z = Math.PI;
  hammerHead.add(headDrip);

  const hammerGlow = makePartMesh(new THREE.CylinderGeometry(0.41, 0.41, 0.08, 8, 1, true), BEAR_MATS.honeyGlow, 'BEAR_HAMMER_ENERGY_HALO');
  hammerGlow.rotation.z = Math.PI * 0.5;
  hammerGlow.visible = false;
  hammerHead.add(hammerGlow);

  // 3 Golden Bees Orbiting the Honeypot War-Maul Head!
  const hammerBees = [];
  for (let b = 0; b < 3; b++) {
    const ba = (b / 3) * Math.PI * 2;
    const bee = makeMicroBeeMesh(`BEAR_HAMMER_BEE_${b}`, 1.15);
    bee.position.set(Math.cos(ba) * 0.40, Math.sin(ba) * 0.36 + 0.08, Math.sin(ba * 2) * 0.26);
    hammerHead.add(bee);
    hammerBees.push(bee);
  }

  hammer.add(hammerHead);
  bones.weapon_R.add(hammer);
  rig.hammerGlow = hammerGlow;
  rig.hammerBees = hammerBees;

  // Dynamic Hand-Held Spare Honey Pot (hidden at rest; drawn from back/belt during A02 Bowling & A05 Overhead Throw!)
  const handPot = makeHoneyPotGroup('BEAR_HAND_SPARE_POT', 1.04);
  handPot.position.set(0, -0.02, 0.14);
  handPot.visible = false;
  bones.weapon_L.add(handPot);
  rig.handPot = handPot;

  // Dynamic Sealed Christopher Robin OHK Letter Prop (drawn from pocket during A07 F01..F09!)
  const ohkLetter = makeSealedLetterGroup('BEAR_OHK_LETTER', 1.08);
  ohkLetter.position.set(0, 0.04, 0.14);
  ohkLetter.visible = false;
  bones.weapon_L.add(ohkLetter);
  rig.ohkLetter = ohkLetter;

  // Grounded Stocky Grizzly Stance at Rest:
  //   - Bare grizzly head lifted cleanly forward (+Z) with zero collar/weapon occlusion!
  //   - Right arm holds bottom-haft hammer OUT TO HIS RIGHT & FORWARD (+Z, -X) so the massive Honeypot Head
  //     sits clearly outside his body silhouette and NEVER crosses his face or chest!
  bones.spine.rotation.set(0.10, 0, 0);
  bones.chest.rotation.set(0.08, 0, 0);
  bones.head.rotation.set(-0.14, 0, 0);
  bones.upper_arm_R.rotation.set(-0.22, 0.08, -0.38);
  bones.forearm_R.rotation.set(-0.28, 0, 0);
  // weapon_R pitches local +Y hammer shaft forward-outward (+Z, -X) cleanly clear of his right leg and head!
  bones.weapon_R.rotation.set(1.52, -0.48, 0.36);
  bones.upper_arm_L.rotation.set(-0.20, -0.10, 0.30);
  bones.forearm_L.rotation.set(-0.40, 0, 0);
  bones.thigh_R.rotation.set(-0.08, 0, -0.10);
  bones.thigh_L.rotation.set(-0.08, 0, 0.10);
  bones.calf_R.rotation.set(0.14, 0, 0.08);
  bones.calf_L.rotation.set(0.14, 0, -0.08);

  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', bones.chest, 0, 0.24, 0.46);
  addSocket('CROWN_APEX', bones.head, 0, 0.48, 0);
  addSocket('WEAPON_GRIP_R', hammer, 0, 0.0, 0);
  addSocket('WEAPON_TIP_R', hammerHead, 0, 0.26, 0);
  addSocket('HAND_CAST_L', bones.hand_L, 0, -0.02, 0.12);
  addSocket('BACK_WING_L', bones.chest, 0.48, 0.30, -0.26);
  addSocket('BACK_WING_R', bones.chest, -0.48, 0.30, -0.26);

  captureRestPose(rig);
  return rig;
}

export function applyHoneyBearPose3D(rig, atkId, fi) {
  const f = Math.max(0, Math.min(15, Math.round(fi || 0)));
  if (rig.sparePot) rig.sparePot.visible = true;
  if (rig.handPot) rig.handPot.visible = false;
  if (rig.ohkLetter) rig.ohkLetter.visible = false;
  if (rig.hammerGlow) rig.hammerGlow.visible = false;
  if (Array.isArray(rig.hammerBees)) {
    for (let b = 0; b < rig.hammerBees.length; b++) {
      const ba = (b / rig.hammerBees.length) * Math.PI * 2 + f * 0.42;
      const orbR = (atkId === 'A01' || atkId === 'A03') ? 0.42 : 0.36;
      rig.hammerBees[b].position.set(Math.cos(ba) * orbR, Math.sin(ba) * orbR * 0.85 + 0.08, Math.sin(ba * 2) * 0.26);
    }
  }

  let p = {};
  if (atkId === 'A01') {
    // A01 Ursa Fury Swipes (Trajectory-Reconciled 3-Beat Physical Cleave):
    // F00-F03: heavy coil; F04-F06: Beat 1 low right beehive mace cleave (y=0.40..1.07);
    // F07-F09: Beat 2 left bear claw cross-swipe (mace tucked back, claw at y=1.05);
    // F10-F12: Beat 3 low right beehive mace finisher cleave (y=0.33..1.05); F13-F15: clean recovery to rest!
    const isWind = f <= 3;
    const isB1 = f >= 4 && f <= 6;
    const isB2 = f >= 7 && f <= 9;
    const isB3 = f >= 10 && f <= 12;
    const isRec = f >= 13;
    const env = [0, 0.35, 0.72, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 0.62, 0.28, 0.0][f];
    const dash = [0, -0.06, -0.10, -0.04, 0.14, 0.26, 0.28, 0.26, 0.30, 0.28, 0.26, 0.34, 0.30, 0.18, 0.06, 0.0][f];
    const swp  = [0.0, -0.34, -0.74, -0.92, -0.24, 0.58, 0.88, 0.14, -0.66, -0.86, -0.26, 0.64, 0.94, 0.42, 0.14, 0.0][f];
    const maceAct = isB1 ? [0.76, 1.0, 0.92][f - 4] : isB3 ? [0.80, 1.0, 0.96][f - 10] : isWind ? [0, 0.12, 0.26, 0.36][f] : isRec ? [0.34, 0.14, 0][f - 13] : 0;
    const clawAct = isB2 ? [0.72, 1.0, 0.94][f - 7] : 0;
    const stride = Math.sin(f * 1.45) * ((f >= 4 && f <= 12) ? 0.40 : 0);
    if (rig.hammerGlow) rig.hammerGlow.visible = (isB1 || isB3);
    p = {
      liftY: -maceAct * 0.16 - clawAct * 0.18 + Math.abs(stride) * 0.03,
      lungeZ: dash,
      pelvisYaw: swp * 0.44,
      spineYaw: swp * 0.66,
      spinePitch: isWind ? -0.04 * env : (0.34 * Math.max(maceAct, clawAct) + (isRec ? 0.08 * env : 0)),
      headYaw: -swp * 0.32,
      armRFwd: isB2 ? -0.46 : (isWind ? -0.22 * env : (0.12 * env + maceAct * 0.14)),
      armROut: isB2 ? 0.42 : (0.36 * env - swp * 0.42),
      armRTwist: isB2 ? -0.18 : swp * 0.32,
      elbowRBend: isB2 ? 0.72 : (isWind ? 0.26 * env : 0.10 * env),
      weaponRPitch: isB2 ? 0.05 : (isWind ? 0.16 * env : (0.48 * env + maceAct * 0.30)),
      weaponRYaw: isB2 ? -0.32 : (0.22 * env + swp * 0.46),
      weaponRRoll: -0.14 * env + swp * 0.40,
      armLFwd: isB2 ? (0.42 + clawAct * 0.48) : (0.14 * env - Math.max(0, swp) * 0.30),
      armLOut: isB2 ? (0.52 - (f - 7) * 0.46) : 0.20 * env,
      armLTwist: isB2 ? (-0.28 + (f - 7) * 0.32) : 0,
      elbowLBend: isB2 ? 0.08 : 0.28 * env,
      thighRFwd: stride,
      thighLFwd: -stride,
      kneeRBend: Math.max(0, stride) * 0.38 + maceAct * 0.22,
      kneeLBend: Math.max(0, -stride) * 0.38 + clawAct * 0.26
    };
  } else if (atkId === 'A02') {
    // A02 Rolling Honey Jar: Reach behind back/belt for spare pot (F01-F05) -> Underhand Bowling Roll (F06-F13)!
    const reach = [0, 0.55, 0.95, 1.0, 0.85, 0.25, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0][f];
    const bowl  = [0, 0, 0, 0, 0, -0.45, -0.95, 0.35, 1.0, 0.92, 0.68, 0.38, 0.16, 0.04, 0, 0][f];
    if (rig.sparePot) rig.sparePot.visible = (f < 2 || f >= 13);
    if (rig.handPot) rig.handPot.visible = (f >= 2 && f <= 6);
    p = {
      liftY: -Math.max(0, -bowl) * 0.10 - (f >= 7 && f <= 10 ? 0.08 : 0),
      lungeZ: Math.max(0, bowl) * 0.34,
      pelvisYaw: -reach * 0.32 + bowl * 0.44,
      spineYaw: -reach * 0.38 + bowl * 0.56,
      spinePitch: 0.14 + Math.max(0, bowl) * 0.40,
      armRFwd: -0.22,
      armROut: 0.52,
      weaponRPitch: 0.18,
      weaponRRoll: -0.28,
      armLFwd: -reach * 0.85 + bowl * 1.18,
      armLOut: reach * 0.38 + 0.18,
      elbowLBend: reach * 0.82 + 0.16,
      thighLFwd: Math.max(0, bowl) * 0.44,
      kneeLBend: Math.max(0, bowl) * 0.48
    };
  } else if (atkId === 'A03') {
    // A03 Honeypot Slowswipe: DIP HAMMER IN POT (F01-F04) -> FORWARD CROUCH-DASH SURGE (F05-F07) -> SLOW HEAVY RISING UPPERCUT (F08-F13)!
    const dip        = [0, 0.55, 1.0, 1.0, 0.76, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0][f];
    const dash       = [0, 0, 0, 0, 0.14, 0.62, 1.0, 0.94, 0.80, 0.74, 0.68, 0.58, 0.42, 0.24, 0.08, 0][f];
    const crouch     = [0, 0, 0.14, 0.22, 0.28, 0.78, 1.0, 0.72, 0.20, 0, 0, 0, 0, 0, 0, 0][f];
    const upper      = [0, 0, 0, 0, 0, 0, 0.04, 0.24, 0.66, 0.96, 1.0, 0.88, 0.64, 0.34, 0.12, 0][f];
    const dashStride = [0, 0, 0, 0, 0, 0.52, -0.58, 0.46, 0.32, 0.22, 0.14, 0.08, 0.04, 0, 0, 0][f];
    if (rig.sparePot) rig.sparePot.visible = (f < 1 || f >= 5);
    if (rig.handPot) rig.handPot.visible = (f >= 1 && f <= 4);
    if (rig.hammerGlow) rig.hammerGlow.visible = (f >= 2 && f <= 13);
    p = {
      liftY: -crouch * 0.14 + Math.abs(dashStride) * 0.05 + upper * 0.12,
      lungeZ: -dip * 0.08 + dash * 0.42 + upper * 0.14,
      pelvisYaw: dip * 0.18 - crouch * 0.34 + upper * 0.46,
      spineYaw: dip * 0.24 - crouch * 0.42 + upper * 0.56,
      spinePitch: dip * 0.28 + crouch * 0.44 - upper * 0.26,
      headPitch: dip * 0.24 + crouch * 0.10 - upper * 0.22,
      // Dip: right hand dips straight into held pot; Dash/Crouch: coils hammer low while surging forward; Uppercut: slow heavy rising heave!
      armRFwd: dip * 0.54 - crouch * 0.46 + upper * 1.58,
      armROut: -dip * 0.28 + crouch * 0.40 + upper * 0.22,
      elbowRBend: dip * 0.46 + crouch * 0.36 + upper * 0.08,
      weaponRPitch: dip * 0.45 + crouch * 0.40 - upper * 0.86,
      weaponRYaw: dip * 0.55 - crouch * 0.24 + upper * 0.24,
      weaponRRoll: -dip * 0.42 - crouch * 0.24 + upper * 0.38,
      // Left arm holds honey pot forward during F01-F04, drives forward on dash, then counter-balances down during the rising uppercut!
      armLFwd: dip * 0.96 + crouch * 0.32 - upper * 0.38,
      armLOut: -dip * 0.22 + 0.34 + upper * 0.24,
      elbowLBend: dip * 0.78 + 0.20,
      thighRFwd: dashStride + upper * 0.26,
      thighLFwd: -dashStride * 0.85 - upper * 0.16,
      kneeRBend: crouch * 0.54 + Math.max(0, dashStride) * 0.32 + upper * 0.14,
      kneeLBend: crouch * 0.48 + Math.max(0, -dashStride) * 0.32 + upper * 0.22
    };
  } else if (atkId === 'A04') {
    // A04 Wide Honey Nova + Bee Swarm: Gather honey energy -> wide circular scatter toss!
    const radial = Math.sin((f / 15) * Math.PI);
    if (rig.sparePot) rig.sparePot.visible = (f < 4 || f >= 12);
    p = {
      liftY: radial * 0.10,
      spinePitch: -radial * 0.10 + (f >= 6 && f <= 11 ? 0.26 : 0),
      armRFwd: radial * 0.45,
      armROut: 0.45 + radial * 0.85,
      weaponRPitch: radial * 0.35,
      weaponRRoll: -radial * 0.45,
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
      liftY: hoist * 0.08 - hurl * 0.05,
      lungeZ: -hoist * 0.10 + hurl * 0.32,
      spinePitch: -hoist * 0.24 + hurl * 0.38,
      headPitch: -hoist * 0.18 + hurl * 0.10,
      armRFwd: -0.18 + hurl * 0.24,
      armROut: 0.48,
      weaponRPitch: 0.12,
      weaponRRoll: -0.25,
      armLFwd: hoist * 1.95 + hurl * 1.12,
      armLOut: hoist * 0.22 + hurl * 0.24,
      elbowLBend: 0.18,
      thighLFwd: hurl * 0.38,
      kneeLBend: hurl * 0.32
    };
  } else if (atkId === 'A06') {
    // A06 Tummy Drum Shockwave: Proud belly-drumming rhythm triggering arena shockwaves!
    const active = (f >= 1 && f <= 13) ? 1 : 0;
    const beat = Math.sin(f * 2.15) * active;
    p = {
      liftY: Math.abs(beat) * 0.06,
      spinePitch: -0.18 * active,
      headPitch: -0.14 * active,
      spineYaw: beat * 0.20,
      armRFwd: 0.56 + beat * 0.32,
      armROut: 0.42 - Math.abs(beat) * 0.16,
      elbowRBend: 0.78,
      weaponRPitch: -0.45 * active,
      weaponRRoll: -0.55 * active,
      armLFwd: 0.78 - beat * 0.36,
      armLOut: 0.44 - Math.abs(beat) * 0.22,
      elbowLBend: 0.86,
      kneeRBend: 0.22 * active,
      kneeLBend: 0.22 * active
    };
  } else {
    // A07 Christopher Robin Letter OHK: Draws sealed letter from pocket (F01-F09) -> fires fatal letter (F10-F14)!
    const chg = [0, 0.24, 0.50, 0.76, 0.94, 1.0, 1.0, 0.98, 0.94, 0.86, 0.15, 0, 0, 0, 0, 0][f];
    const rel = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.25, 0.95, 1.0, 0.84, 0.52, 0.22, 0][f];
    if (rig.ohkLetter) rig.ohkLetter.visible = (f >= 1 && f <= 9);
    p = {
      lungeZ: -chg * 0.14 + rel * 0.42,
      pelvisYaw: -chg * 0.34 + rel * 0.54,
      spineYaw: -chg * 0.42 + rel * 0.66,
      spinePitch: -chg * 0.12 + rel * 0.32,
      armRFwd: -0.22,
      armROut: 0.48,
      weaponRPitch: 0.14,
      weaponRRoll: -0.24,
      armLFwd: chg * 1.12 + rel * 1.48,
      armLOut: chg * 0.26 + rel * 0.18,
      elbowLBend: chg * 0.52 + rel * 0.10,
      thighLFwd: rel * 0.44,
      kneeLBend: rel * 0.34
    };
  }
  applyAnatomicalPose(rig, p);
}

/* ============================================================================
 * 12. SUGAR PLUM WITCH — Wingless Gothic Witch + Tiered Ruffled Gown + Star Wand
 * ============================================================================ */
const SUGAR_MATS = {
  plumVelvet:  { baseHex: '#331d38', shadowHex: '#0f0713', hiHex: '#6c4575', accentHex: '#f472b6', bank: 'cloth', detailPattern: 'pleats' },
  plumTrim:    { baseHex: '#4f3056', shadowHex: '#1b0e20', hiHex: '#8d6196', accentHex: '#e2d4e8', bank: 'armor', detailPattern: 'filigree' },
  ruffleMauve: { baseHex: '#7d627c', shadowHex: '#2d1c2e', hiHex: '#cdb5cf', accentHex: '#f472b6', bank: 'cloth', detailPattern: 'pleats' },
  ruffleSilver:{ baseHex: '#b89fb8', shadowHex: '#4d374e', hiHex: '#f7e6f9', accentHex: '#f472b6', bank: 'cloth', detailPattern: 'pleats' },
  witchHair:   { baseHex: '#65516d', shadowHex: '#24182b', hiHex: '#bca3c4', accentHex: '#f472b6', bank: 'hair', detailPattern: 'hair_waves' },
  silver:      { baseHex: '#d8dee9', shadowHex: '#475569', hiHex: '#ffffff', bank: 'metal' },
  starGlow:    { baseHex: '#fde0ff', shadowHex: '#ec4899', hiHex: '#ffffff', accentHex: '#f472b6', bank: 'glow', emissive: true },
  skin:        { baseHex: '#e9dbe5', shadowHex: '#8e7488', hiHex: '#ffffff', bank: 'skin' }
};

export function createSugarPlum3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.14, spineH: 0.20, chestH: 0.24, neckY: 0.22,
    shoulderX: 0.21, shoulderY: 0.19, upperArmL: 0.34, forearmL: 0.32,
    hipX: 0.10, thighL: 0.54, calfL: 0.54
  });
  const { bones, addSocket } = rig;

  // 1. Continuous Gothic Corset + Asymmetrical 4-Tier Ruffled Ballgown (ZERO waist gap, ZERO wings!)
  const waistCorset = makePartMesh(
    createUpwardLatheGeo([[0, 0.19], [0.46, 0.138], [1, 0.175]], 0.52, 14, 1.04, 0.88),
    SUGAR_MATS.plumTrim, 'SUGAR_CORSET_WAIST'
  );
  waistCorset.position.set(0, -0.24, 0);
  bones.spine.add(waistCorset);

  const sashBelt = makePartMesh(new THREE.TorusGeometry(0.15, 0.020, 6, 16), SUGAR_MATS.starGlow, 'SUGAR_WAIST_RIBBON');
  sashBelt.rotation.x = Math.PI * 0.5;
  sashBelt.scale.set(1.06, 0.88, 1.0);
  sashBelt.position.set(0, -0.02, 0.01);
  bones.spine.add(sashBelt);

  bones.chest.add(makePartMesh(
    createUpwardLatheGeo([[0, 0.135], [0.55, 0.185], [1, 0.135]], 0.34, 14, 1.04, 0.88),
    SUGAR_MATS.plumVelvet, 'SUGAR_BODICE'
  ));

  // Pointed gothic spiked shoulder epaulets (signature witch silhouette!)
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const epaulet = makePartMesh(
      createExtrudedGeo([[0, -0.04], [sgn * 0.22, 0.12], [sgn * 0.27, 0.04], [sgn * 0.15, -0.08]], 0.09, 0.014),
      SUGAR_MATS.plumTrim, `SUGAR_EPAULET_${side}`
    );
    epaulet.position.set(sgn * 0.15, 0.18, 0.0);
    bones.chest.add(epaulet);
  }

  // Sweeping tiered ruffled diagonal ballgown tiers (pelvis -> floor)
  const tier1 = makePartMesh(
    createUpwardLatheGeo([[0, 0.32], [0.5, 0.24], [1, 0.18]], 0.34, 16, 1.08, 0.92),
    SUGAR_MATS.plumVelvet, 'SUGAR_GOWN_TIER_1'
  );
  tier1.position.set(0, -0.28, 0);
  bones.pelvis.add(tier1);

  const tier2 = makePartMesh(
    createUpwardLatheGeo([[0, 0.45], [0.45, 0.36], [1, 0.26]], 0.36, 18, 1.12, 0.94),
    SUGAR_MATS.ruffleMauve, 'SUGAR_GOWN_TIER_2'
  );
  tier2.position.set(-0.02, -0.58, -0.02);
  tier2.rotation.z = 0.05;
  bones.pelvis.add(tier2);

  const tier3 = makePartMesh(
    createUpwardLatheGeo([[0, 0.56], [0.45, 0.47], [1, 0.36]], 0.36, 18, 1.14, 0.96),
    SUGAR_MATS.plumVelvet, 'SUGAR_GOWN_TIER_3'
  );
  tier3.position.set(-0.04, -0.88, -0.03);
  tier3.rotation.z = 0.06;
  bones.pelvis.add(tier3);

  const tier4 = makePartMesh(
    createUpwardLatheGeo([[0, 0.72], [0.45, 0.60], [1, 0.46]], 0.34, 20, 1.20, 0.98),
    SUGAR_MATS.ruffleSilver, 'SUGAR_GOWN_TIER_4'
  );
  tier4.position.set(-0.08, -1.14, -0.04);
  tier4.rotation.z = 0.07;
  bones.pelvis.add(tier4);

  // Diagonal sweeping ruffled bustle train flaring off to her back/right
  bones.skirt_back.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.38 + v * 0.78, (v) => -0.04 - v * 0.28, (v) => -v * 0.18, 1.12, 8, 5, 0.08),
    SUGAR_MATS.ruffleMauve, 'SUGAR_DRESS_BUSTLE'
  ));

  // 2. Moonlit Gothic Face + Billowing Wavy Ash-Plum Hair Curls + Crooked Witch Hat
  bones.neck.add(makePartMesh(createUpwardLatheGeo([[0, 0.046], [1, 0.042]], 0.12, 8), SUGAR_MATS.skin, 'SUGAR_NECK'));
  buildSculptedHeadParts(bones.head, SUGAR_MATS.skin, SUGAR_MATS.starGlow, 'SUGAR', 0.84);

  const hairCap = makePartMesh(new THREE.SphereGeometry(0.148, 10, 8), SUGAR_MATS.witchHair, 'SUGAR_HAIR_CAP');
  hairCap.position.set(0, 0.155, -0.02);
  bones.head.add(hairCap);
  // Sweeping wind-tossed wavy gothic witch curls billowing outward on screen-left (-X)
  const curlDefs = [
    [-0.14, 0.12, -0.05, -0.38, -0.04, -0.10, -0.56, -0.30, -0.16],
    [-0.12, 0.06, -0.08, -0.32, -0.22, -0.14, -0.46, -0.54, -0.18],
    [ 0.12, 0.10, -0.06,  0.22, -0.10, -0.12,  0.22, -0.38, -0.16],
    [-0.04, 0.08, -0.10, -0.22, -0.18, -0.18, -0.32, -0.56, -0.22]
  ];
  curlDefs.forEach(([x0, y0, z0, x1, y1, z1, x2, y2, z2], ci) => {
    const cCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x0, y0, z0),
      new THREE.Vector3(x1, y1, z1),
      new THREE.Vector3(x2, y2, z2)
    ]);
    bones.head.add(makePartMesh(new THREE.TubeGeometry(cCurve, 10, 0.068 - ci * 0.004, 6, false), SUGAR_MATS.witchHair, `SUGAR_WAVY_CURL_${ci}`));
  });
  bones.hair_root.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.36 + v * 0.28, (v) => -0.05 - v * 0.22, (v) => -v * 0.18, 0.68, 6, 4, 0.06),
    SUGAR_MATS.witchHair, 'SUGAR_HAIR_BACK'
  ));

  // Crooked curved pointed witch hat perched cleanly above eyes with rose-pink band!
  const hatBrim = makePartMesh(new THREE.CylinderGeometry(0.35, 0.39, 0.024, 16), SUGAR_MATS.plumVelvet, 'SUGAR_WITCH_BRIM');
  hatBrim.position.set(-0.02, 0.25, -0.01);
  hatBrim.rotation.x = -0.12;
  hatBrim.rotation.z = 0.08;
  bones.head.add(hatBrim);
  const hatBand = makePartMesh(new THREE.TorusGeometry(0.175, 0.020, 6, 16), SUGAR_MATS.starGlow, 'SUGAR_HAT_BAND');
  hatBand.rotation.x = Math.PI * 0.5 - 0.12;
  hatBand.position.set(-0.02, 0.28, -0.02);
  bones.head.add(hatBand);
  const hatLowerCone = makePartMesh(new THREE.CylinderGeometry(0.082, 0.172, 0.24, 12), SUGAR_MATS.plumVelvet, 'SUGAR_HAT_CONE');
  hatLowerCone.position.set(-0.05, 0.39, -0.05);
  hatLowerCone.rotation.x = -0.22;
  hatLowerCone.rotation.z = 0.18;
  bones.head.add(hatLowerCone);
  const hatCrookedTip = makePartMesh(new THREE.ConeGeometry(0.082, 0.26, 10), SUGAR_MATS.plumVelvet, 'SUGAR_HAT_CROOKED_TIP');
  hatCrookedTip.position.set(-0.15, 0.51, -0.13);
  hatCrookedTip.rotation.x = -0.58;
  hatCrookedTip.rotation.z = 0.72;
  bones.head.add(hatCrookedTip);

  // 3. Fitted Gothic Sleeves + Raised Glowing Starburst Wand in Extended Upward Arm (weapon_L)
  addSculptedHumanLimbs(bones, {
    upperArm: SUGAR_MATS.plumVelvet,
    forearm: SUGAR_MATS.plumTrim,
    trim: SUGAR_MATS.ruffleSilver,
    skin: SUGAR_MATS.skin
  }, 'SUGAR', {
    upperArmL: 0.34, forearmL: 0.32, armScale: 0.86, includeLegs: false
  });

  const wand = new THREE.Group();
  wand.position.set(0, 0, 0.04);
  const wandShaft = makePartMesh(new THREE.CylinderGeometry(0.019, 0.023, 0.88, 8), SUGAR_MATS.silver, 'SUGAR_WAND_SHAFT');
  wandShaft.position.set(0, 0.34, 0);
  wand.add(wandShaft);
  const starCore = makePartMesh(new THREE.OctahedronGeometry(0.145, 0), SUGAR_MATS.starGlow, 'SUGAR_WAND_STAR', { forceGlyph: '*' });
  starCore.position.set(0, 0.82, 0);
  wand.add(starCore);
  for (let r = 0; r < 6; r++) {
    const a = (r / 6) * Math.PI * 2;
    const ray = makePartMesh(new THREE.ConeGeometry(0.026, 0.21, 4), SUGAR_MATS.starGlow, `SUGAR_WAND_RAY_${r}`, { forceGlyph: '*' });
    ray.position.set(Math.cos(a) * 0.16, 0.82 + Math.sin(a) * 0.16, 0);
    ray.rotation.z = a - Math.PI * 0.5;
    wand.add(ray);
  }
  const starRing = makePartMesh(new THREE.TorusGeometry(0.165, 0.018, 6, 14), SUGAR_MATS.silver, 'SUGAR_WAND_HALO');
  starRing.position.set(0, 0.82, 0);
  wand.add(starRing);
  bones.weapon_L.add(wand);

  // Iconic sugarwitch cast stance: Right hand drapes cleanly along dress, Left arm raises starburst wand UP & OUT!
  bones.upper_arm_R.rotation.set(0.16, 0, -0.36);
  bones.forearm_R.rotation.set(-0.26, 0, 0);
  bones.upper_arm_L.rotation.set(-0.26, -0.10, 1.08);
  bones.forearm_L.rotation.set(-0.34, 0, 0.58);
  bones.weapon_L.rotation.set(0.18, 0.0, -2.12);

  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', bones.chest, 0, 0.14, 0.18);
  addSocket('CROWN_APEX', bones.head, -0.12, 0.56, -0.10);
  addSocket('WEAPON_TIP_R', bones.hand_R, 0, -0.02, 0.08);
  addSocket('WEAPON_GRIP_L', wand, 0, 0.06, 0);
  addSocket('HAND_CAST_L', wand, 0, 0.84, 0);
  addSocket('BACK_WING_L', bones.chest, 0.24, 0.20, -0.14);
  addSocket('BACK_WING_R', bones.chest, -0.24, 0.20, -0.14);

  captureRestPose(rig);
  return rig;
}

export function applySugarPlumPose3D(rig, atkId, fi) {
  applyCustom16FramePose(rig, atkId, fi, { caster: true, floatH: 0.04, leftMain: true });
  const f = Math.max(0, Math.min(15, Math.round(fi || 0)));
  if (atkId === 'A04' && f >= 6 && f <= 10) {
    const dip = Math.sin(((f - 5) / 6) * Math.PI) * 0.25;
    if (rig.bones?.spine) rig.bones.spine.rotation.x += dip * 0.45;
    if (rig.bones?.upper_arm_L) rig.bones.upper_arm_L.rotation.x += dip;
    if (rig.bones?.weapon_L) rig.bones.weapon_L.rotation.x += dip * 0.8;
    if (rig.bones?.weapon_R) rig.bones.weapon_R.rotation.x += dip * 0.8;
  }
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

  // Tall Pleated Layered Scholar Robes + Archival Shoulder Capelet + Crossbody Scroll Bandolier + Twin Stole Ribbons
  const skirt = makePartMesh(
    createUpwardLatheGeo([[0, 0.46], [0.28, 0.35], [0.65, 0.22], [1, 0.15]], 1.16, 16, 1.06, 0.90),
    LIB_MATS.robe, 'LIB_ROBE_SKIRT'
  );
  skirt.position.set(0, -1.16, 0);
  bones.pelvis.add(skirt);
  bones.chest.add(makePartMesh(createUpwardLatheGeo([[0, 0.16], [0.55, 0.23], [1, 0.15]], 0.38, 14), LIB_MATS.robe, 'LIB_CHEST'));
  const capelet = makePartMesh(
    createUpwardLatheGeo([[0, 0.34], [0.55, 0.29], [1, 0.16]], 0.24, 14, 1.14, 0.96),
    LIB_MATS.stole, 'LIB_ARCHIVAL_CAPELET'
  );
  capelet.position.set(0, 0.14, 0);
  bones.chest.add(capelet);
  const capeletRim = makePartMesh(new THREE.TorusGeometry(0.33, 0.018, 6, 18), LIB_MATS.gold, 'LIB_CAPELET_RIM');
  capeletRim.rotation.x = Math.PI * 0.5;
  capeletRim.scale.set(1.12, 0.95, 1.0);
  capeletRim.position.set(0, 0.15, 0);
  bones.chest.add(capeletRim);
  const stole = makePartMesh(new THREE.BoxGeometry(0.18, 0.62, 0.26), LIB_MATS.stole, 'LIB_GOLD_STOLE');
  stole.position.set(0, 0.04, 0.04);
  bones.chest.add(stole);
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const stoleRibbon = makePartMesh(
      createCurvedPanelGeo((v) => 0.10 + v * 0.03, (v) => 0.18 + v * 0.12, (v) => sgn * (0.11 + v * 0.05), 1.02, 6, 3, 0.03),
      LIB_MATS.stole, `LIB_STOLE_RIBBON_${side}`
    );
    stoleRibbon.position.set(0, 0.04, 0.03);
    bones.pelvis.add(stoleRibbon);
    const clasp = makePartMesh(new THREE.OctahedronGeometry(0.042, 0), LIB_MATS.gold, `LIB_CAPE_CLASP_${side}`);
    clasp.position.set(sgn * 0.13, 0.24, 0.21);
    bones.chest.add(clasp);
  }
  const claspChain = makePartMesh(new THREE.TorusGeometry(0.13, 0.014, 5, 14, Math.PI), LIB_MATS.gold, 'LIB_CLASP_CHAIN');
  claspChain.rotation.z = Math.PI;
  claspChain.position.set(0, 0.24, 0.22);
  bones.chest.add(claspChain);
  // Crossbody Scroll-Holster Bandolier + Waist Cord
  const bandolier = makePartMesh(new THREE.BoxGeometry(0.08, 0.56, 0.05), LIB_MATS.gold, 'LIB_SCROLL_BANDOLIER');
  bandolier.position.set(0.02, 0.10, 0.22);
  bandolier.rotation.z = 0.52;
  bones.chest.add(bandolier);
  for (let s = 0; s < 3; s++) {
    const tube = makePartMesh(new THREE.CylinderGeometry(0.028, 0.028, 0.19, 7), LIB_MATS.parchment, `LIB_BELT_SCROLL_${s}`);
    tube.position.set(-0.10 + s * 0.09, 0.02 + s * 0.06, 0.245);
    tube.rotation.z = -0.35;
    bones.chest.add(tube);
  }
  bones.skirt_back.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.42 + v * 0.48, (v) => -0.04 - v * 0.20, () => 0, 1.10, 7, 5, 0.08),
    LIB_MATS.robe, 'LIB_BACK_DRAPE'
  ));

  // Hooded Elderly Sage Face + Sculpted Cowl Brim + Spectacles + Layered Flowing White Beard!
  buildSculptedHeadParts(bones.head, LIB_MATS.skin, LIB_MATS.arcaneBook, 'LIB', 0.82);
  const hood = makePartMesh(new THREE.SphereGeometry(0.18, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.72), LIB_MATS.robe, 'LIB_HOOD_SHELL');
  hood.scale.set(1.08, 1.14, 1.18);
  hood.position.set(0, 0.16, -0.02);
  hood.rotation.x = -0.32;
  bones.head.add(hood);
  const hoodRim = makePartMesh(new THREE.TorusGeometry(0.16, 0.022, 6, 16, Math.PI * 1.4), LIB_MATS.gold, 'LIB_HOOD_BRIM');
  hoodRim.position.set(0, 0.15, 0.10);
  hoodRim.rotation.z = -0.68;
  bones.head.add(hoodRim);
  const hoodPeak = makePartMesh(new THREE.ConeGeometry(0.145, 0.26, 8), LIB_MATS.robe, 'LIB_HOOD_PEAK');
  hoodPeak.position.set(0, 0.32, -0.06);
  hoodPeak.rotation.x = -0.52;
  bones.head.add(hoodPeak);

  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const lens = makePartMesh(new THREE.TorusGeometry(0.034, 0.009, 5, 12), LIB_MATS.gold, `LIB_SPECTACLE_${side}`);
    lens.position.set(sgn * 0.048, 0.14, 0.148);
    bones.head.add(lens);
    const sideBeard = makePartMesh(new THREE.ConeGeometry(0.045, 0.26, 6), LIB_MATS.beard, `LIB_BEARD_LOCK_${side}`);
    sideBeard.rotation.x = Math.PI;
    sideBeard.position.set(sgn * 0.085, -0.04, 0.13);
    bones.head.add(sideBeard);
  }
  const beardMain = makePartMesh(
    createCurvedPanelGeo((v) => 0.22 * (1 - v * 0.65), (v) => 0.13 - v * 0.02, () => 0, 0.46, 5, 3, 0.04),
    LIB_MATS.beard, 'LIB_LONG_WHITE_BEARD'
  );
  beardMain.position.set(0, 0.06, 0.04);
  bones.head.add(beardMain);

  // 3 Rolled Parchment Scrolls + 3 Circling Bound Gold-Trimmed Grimoires Behind Shoulders
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const scroll = makePartMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.28, 8), LIB_MATS.parchment, `LIB_SCROLL_${i}`);
    scroll.rotation.z = Math.PI * 0.5 + i * 0.2;
    scroll.position.set(Math.sin(a) * 0.48, 0.32 + Math.cos(a) * 0.22, -0.16);
    bones.chest.add(scroll);

    const tome = makePartMesh(new THREE.BoxGeometry(0.22, 0.28, 0.08), LIB_MATS.gold, `LIB_GRIMOIRE_${i}`);
    tome.position.set(Math.sin(a + 0.5) * 0.64, 0.22 + Math.cos(a) * 0.34, -0.22);
    tome.rotation.set(0.2, a, 0.4);
    bones.chest.add(tome);
  }

  addSculptedHumanLimbs(bones, {
    upperArm: LIB_MATS.robe,
    forearm: LIB_MATS.stole,
    trim: LIB_MATS.gold,
    skin: LIB_MATS.skin
  }, 'LIB', {
    upperArmL: 0.36, forearmL: 0.35, armScale: 0.96, includeLegs: false
  });
  for (const [side, fArm] of [['R', bones.forearm_R], ['L', bones.forearm_L]]) {
    const cuff = makePartMesh(new THREE.CylinderGeometry(0.075, 0.115, 0.13, 10), LIB_MATS.stole, `LIB_CUFF_${side}`);
    cuff.position.set(0, -0.26, 0);
    fArm.add(cuff);
  }

  // Cradled Heavy Brass-Bound Open Glowing Arcane Grimoire (Left Hand weapon_L)
  const book = new THREE.Group();
  book.position.set(0, 0.02, 0.12);
  const coverL = makePartMesh(new THREE.BoxGeometry(0.22, 0.29, 0.022), LIB_MATS.gold, 'LIB_BOOK_COVER_L');
  coverL.position.set(-0.095, 0, -0.018);
  coverL.rotation.y = 0.42;
  const coverR = makePartMesh(new THREE.BoxGeometry(0.22, 0.29, 0.022), LIB_MATS.gold, 'LIB_BOOK_COVER_R');
  coverR.position.set(0.095, 0, -0.018);
  coverR.rotation.y = -0.42;
  const pageL = makePartMesh(new THREE.BoxGeometry(0.20, 0.26, 0.025), LIB_MATS.parchment, 'LIB_BOOK_PAGE_L');
  pageL.position.set(-0.09, 0, 0);
  pageL.rotation.y = 0.42;
  const pageR = makePartMesh(new THREE.BoxGeometry(0.20, 0.26, 0.025), LIB_MATS.parchment, 'LIB_BOOK_PAGE_R');
  pageR.position.set(0.09, 0, 0);
  pageR.rotation.y = -0.42;
  const bookmark = makePartMesh(new THREE.BoxGeometry(0.032, 0.24, 0.014), LIB_MATS.arcaneBook, 'LIB_BOOK_RIBBON');
  bookmark.position.set(0, -0.18, 0.02);
  const glowOrb = makePartMesh(new THREE.OctahedronGeometry(0.095, 0), LIB_MATS.arcaneBook, 'LIB_BOOK_ARCANE_LIGHT');
  glowOrb.position.set(0, 0.08, 0.08);
  book.add(coverL, coverR, pageL, pageR, bookmark, glowOrb);
  bones.weapon_L.add(book);

  // Feathered Scholar Quill / Wand (Right Hand weapon_R)
  const quill = new THREE.Group();
  quill.position.set(0, 0, 0.05);
  quill.add(makePartMesh(new THREE.CylinderGeometry(0.016, 0.020, 0.88, 7), LIB_MATS.gold, 'LIB_QUILL_ROD'));
  const plume = makePartMesh(new THREE.ConeGeometry(0.082, 0.38, 6), LIB_MATS.parchment, 'LIB_QUILL_FEATHER');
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
  addSocket('WEAPON_GRIP_R', quill, 0, 0.05, 0);
  addSocket('WEAPON_TIP_R', quill, 0, 0.72, 0);
  addSocket('WEAPON_GRIP_L', book, 0, 0, 0);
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
    applyPose: (rig, atkId, f) => applyKingWobblePose3D(rig, atkId, f)
  },
  honeybear: {
    bossId: 'honeybear',
    displayName: 'Honey Bear',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 1.06, 0], halfHeight: 1.66, elevationDeg: 14 },
    createRig: createHoneyBear3DRig,
    applyPose: (rig, atkId, f) => applyHoneyBearPose3D(rig, atkId, f)
  },
  sugarplum: {
    bossId: 'sugarplum',
    displayName: 'Sugar Plum Witch',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 1.08, 0], halfHeight: 1.38, elevationDeg: 13 },
    createRig: createSugarPlum3DRig,
    applyPose: applySugarPlumPose3D
  },
  librarian: {
    bossId: 'librarian',
    displayName: 'Librarian',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 1.12, 0], halfHeight: 1.34, elevationDeg: 13 },
    createRig: createLibrarian3DRig,
    applyPose: (rig, atkId, f) => {
      applyCustom16FramePose(rig, atkId, f, { caster: true, floatH: 0.08, leftMain: true });
      const fi = Math.max(0, Math.min(15, Math.round(f || 0)));
      if (atkId === 'A06' && fi >= 6 && fi <= 10) {
        const dip = Math.sin(((fi - 5) / 6) * Math.PI) * 0.58;
        if (rig.bones?.pelvis) rig.bones.pelvis.position.y -= dip * 0.24;
        if (rig.bones?.spine) rig.bones.spine.rotation.x += dip * 0.35;
        if (rig.bones?.upper_arm_R) rig.bones.upper_arm_R.rotation.x += dip * 0.8;
        if (rig.bones?.weapon_R) rig.bones.weapon_R.rotation.x += dip * 0.9;
      }
    }
  }
};
