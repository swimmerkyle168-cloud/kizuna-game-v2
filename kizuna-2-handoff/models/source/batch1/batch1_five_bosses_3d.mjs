/**
 * KIZUNA BATCH-1 FIVE BOSSES — V3 CONCEPT-LOCKED TRUE 3D XYZ SKELETAL MODELS & 7-ATTACK ANIMATORS
 *
 * Strictly enforces KIZUNA V3 Pipeline Laws (skills/kizuna-boss-sprite-pipeline/SKILL.md Section 7):
 *   - Concept Art + Word-Cue Sculpt Contract + Anti-Chibi Head-to-Height Proportion Lock
 *   - Critical Concept Feature Lock (every iconic detail is its own manipulable 3D partId)
 *   - Canonical Right-Handed XYZ Model Space (+Y Up, +Z Forward/Aim, +X Left, -X Right)
 *   - Rich Material Banks & detailPatterns (filigree, pleats, hair_waves, blade_runes, chitin)
 *
 * Bosses:
 *   1. ISOKA, CRIMSON JOKER        (~7.1 heads tall — Concept: isoka_dark_concept_art.png)
 *   2. RONIN, BLADE OF THE EAST    (~7.0 heads tall — Concept: Roster_reference_sheet_c13de4ce.png Row 1 Col 1)
 *   3. CAPTAIN BRINEBEARD          (~6.2 heads tall — Concept: Roster_reference_sheet_c13de4ce.png Row 2 Col 3)
 *   4. THE GRAND CONDUCTOR         (~7.3 heads tall — Concept: Roster_reference_sheet_c13de4ce.png Row 1 Col 4)
 *   5. QUEEN VESPA, HIVE MONARCH   (Hovering 3D Royal Wasp — Concept: Roster_reference_sheet_c13de4ce.png Row 2 Col 4 — ZERO green/blue!)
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

/* ============================================================================
 * 1. ISOKA, CRIMSON JOKER (BOSS #4)
 * V3 WORD-CUE SCULPT CONTRACT (isoka_dark_concept_art.png · CAPELESS SLEEK ACROBAT):
 *   - Proportion Lock: ~7.0 heads tall (~2.24m lean athletic male acrobat, 0.84 head scale) — ZERO chibi, ZERO cape!
 *   - Silhouette Cues: tall slender capeless male magician-acrobat, swept-back fiery crimson-magenta hair spikes,
 *     dramatic high gold-trimmed upturned jester collar, fitted split indigo/crimson sleeveless diamond vest
 *     stopping cleanly at a buckled gold waist belt (NO cape, NO coattails, NO skirt!), sculpted muscular bare
 *     upper arms with crimson-gold bracers, long crisp fitted dark-plum athletic trousers with crimson knee trim,
 *     pointed crimson-gold jester boots, glowing Ace razor card (Right) + 5-card fanned deck (Left).
 * ============================================================================ */
const ISOKA_MATS = {
  skin:       { baseHex: '#e4dce8', shadowHex: '#9284a4', hiHex: '#ffffff', bank: 'skin' },
  eyeAmber:   { baseHex: '#fbbf24', shadowHex: '#d97706', hiHex: '#fef08a', bank: 'glow', emissive: true },
  hairCrimson:{ baseHex: '#db2777', shadowHex: '#831843', hiHex: '#f9a8d4', accentHex: '#fbcfe8', bank: 'hair', detailPattern: 'hair_waves' },
  vestIndigo: { baseHex: '#4c2c7a', shadowHex: '#241442', hiHex: '#8254c4', accentHex: '#facc15', bank: 'armor', detailPattern: 'filigree' },
  vestCrimson:{ baseHex: '#be123c', shadowHex: '#660a22', hiHex: '#f43f5e', accentHex: '#fda4af', bank: 'cloth', detailPattern: 'pleats' },
  gold:       { baseHex: '#facc15', shadowHex: '#a16207', hiHex: '#fef9c3', bank: 'gold' },
  pantsDark:  { baseHex: '#3c2e54', shadowHex: '#1c142c', hiHex: '#6c5492', bank: 'cloth', detailPattern: 'pleats' },
  cardWhite:  { baseHex: '#fdf2f8', shadowHex: '#f472b6', hiHex: '#ffffff', bank: 'glow', emissive: true },
  cardRed:    { baseHex: '#fb7185', shadowHex: '#be123c', hiHex: '#ffe4e6', bank: 'glow', emissive: true }
};

export function createIsoka3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.20, spineH: 0.21, chestH: 0.26, neckY: 0.28,
    shoulderX: 0.252, shoulderY: 0.23, upperArmL: 0.37, forearmL: 0.35,
    hipX: 0.116, thighL: 0.59, calfL: 0.58
  });
  const { bones, addSocket } = rig;

  // Sleek tailored dark-indigo hip-seat & fitted waist (100% CAPELESS — ZERO cape, ZERO coattails, ZERO skirt!)
  const hipBrief = makePartMesh(
    createUpwardLatheGeo([[0, 0.140], [0.45, 0.136], [0.85, 0.126], [1, 0.132]], 0.25, 14, 1.06, 0.80),
    ISOKA_MATS.pantsDark, 'ISOKA_HIP_TROUSER_TOP'
  );
  hipBrief.position.set(0, -0.05, 0);
  bones.pelvis.add(hipBrief);

  const spineCorset = makePartMesh(
    createUpwardLatheGeo([[0, 0.130], [0.38, 0.126], [0.74, 0.160], [1, 0.194]], 0.34, 14, 1.12, 0.82),
    ISOKA_MATS.vestIndigo, 'ISOKA_SPINE_VEST'
  );
  spineCorset.position.set(0, -0.07, 0.005);
  bones.spine.add(spineCorset);

  // Crisp tailored gold buckled waist belt + crimson diamond clasp (clean capeless waist termination!)
  const waistBelt = makePartMesh(new THREE.TorusGeometry(0.148, 0.022, 6, 14), ISOKA_MATS.gold, 'ISOKA_WAIST_BELT');
  waistBelt.rotation.x = Math.PI * 0.5;
  waistBelt.scale.set(1.06, 0.80, 1.0);
  waistBelt.position.set(0, 0.065, 0.006);
  bones.pelvis.add(waistBelt);

  const beltBuckle = makePartMesh(new THREE.OctahedronGeometry(0.048, 0), ISOKA_MATS.cardRed, 'ISOKA_BELT_DIAMOND');
  beltBuckle.scale.set(0.95, 1.25, 0.42);
  beltBuckle.position.set(0, 0.065, 0.138);
  bones.pelvis.add(beltBuckle);

  // Mature Sleek Athletic V-Taper Split Indigo/Crimson Tailored Vest
  const chestMesh = makePartMesh(
    createUpwardLatheGeo([[0, 0.146], [0.34, 0.196], [0.76, 0.232], [1, 0.148]], 0.36, 14, 1.18, 0.84),
    ISOKA_MATS.vestIndigo, 'ISOKA_VEST_TORSO'
  );
  chestMesh.position.set(0, -0.03, 0.01);
  bones.chest.add(chestMesh);

  // Tailored crimson diamond lapel panel + Heart (Right chest) & Gold Spade (Left chest) emblems
  const halfVest = makePartMesh(new THREE.BoxGeometry(0.175, 0.26, 0.18), ISOKA_MATS.vestCrimson, 'ISOKA_VEST_CRIMSON_SIDE');
  halfVest.position.set(0.092, 0.158, 0.034);
  bones.chest.add(halfVest);

  const heartEmblem = makePartMesh(new THREE.OctahedronGeometry(0.048, 0), ISOKA_MATS.cardRed, 'ISOKA_HEART_EMBLEM');
  heartEmblem.position.set(-0.084, 0.188, 0.186);
  bones.chest.add(heartEmblem);

  const spadeEmblem = makePartMesh(new THREE.OctahedronGeometry(0.048, 0), ISOKA_MATS.gold, 'ISOKA_SPADE_EMBLEM');
  spadeEmblem.position.set(0.084, 0.188, 0.186);
  bones.chest.add(spadeEmblem);

  // High sharp tailored upturned gold-rimmed collar framing his sleek neck & mature jawline
  const collarGeo = new THREE.CylinderGeometry(0.195, 0.122, 0.21, 12, 1, true, Math.PI * 0.22, Math.PI * 1.56);
  const collar = makePartMesh(collarGeo, ISOKA_MATS.vestIndigo, 'ISOKA_HIGH_COLLAR');
  collar.position.set(0, 0.32, -0.012);
  bones.chest.add(collar);
  const collarRim = makePartMesh(new THREE.TorusGeometry(0.192, 0.016, 5, 14, Math.PI * 1.54), ISOKA_MATS.gold, 'ISOKA_COLLAR_GOLD');
  collarRim.rotation.x = Math.PI * 0.5;
  collarRim.rotation.z = Math.PI * 0.73;
  collarRim.position.set(0, 0.425, -0.012);
  bones.chest.add(collarRim);

  // Sleek fitted sleeveless athletic shoulder tailoring (sharp masculine V-line, zero bulky puffs)
  for (const [sgn, side, clav] of [[-1, 'R', bones.clavicle_R], [1, 'L', bones.clavicle_L]]) {
    const cap = makePartMesh(new THREE.SphereGeometry(0.090, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.50), ISOKA_MATS.vestIndigo, `ISOKA_SHOULDER_CAP_${side}`);
    cap.scale.set(1.22, 0.62, 0.94);
    cap.position.set(sgn * 0.124, 0.028, 0);
    clav.add(cap);
    const rim = makePartMesh(new THREE.BoxGeometry(0.115, 0.020, 0.125), ISOKA_MATS.gold, `ISOKA_SHOULDER_TRIM_${side}`);
    rim.position.set(sgn * 0.132, 0.056, 0);
    rim.rotation.z = -sgn * 0.20;
    clav.add(rim);
  }

  // Lean mature neck, sharp ~7.5-head adult proportions (0.78 head scale), & swept-back fiery crimson hair!
  bones.neck.add(makePartMesh(createUpwardLatheGeo([[0, 0.058], [0.5, 0.050], [1, 0.054]], 0.15, 8), ISOKA_MATS.skin, 'ISOKA_NECK'));
  buildSculptedHeadParts(bones.head, ISOKA_MATS.skin, ISOKA_MATS.eyeAmber, 'ISOKA', 0.78);

  // Full sculpted crimson-magenta rear & crown hair shell (100% covers back of skull, crown & temples -> ZERO bald spot when turned!)
  const backHairCap = makePartMesh(
    new THREE.SphereGeometry(0.126, 12, 10, Math.PI * 0.90, Math.PI * 1.20, 0, Math.PI * 0.96),
    ISOKA_MATS.hairCrimson,
    'ISOKA_HAIR_BACK_CAP'
  );
  backHairCap.scale.set(1.03, 1.16, 1.18);
  backHairCap.position.set(0, 0.115, -0.018);
  bones.head.add(backHairCap);

  // Swept-back hairline crown dome covering the top of the skull without blocking his face or amber eyes
  const crownHairCap = makePartMesh(
    new THREE.SphereGeometry(0.122, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.36),
    ISOKA_MATS.hairCrimson,
    'ISOKA_HAIR_CROWN_CAP'
  );
  crownHairCap.scale.set(1.00, 1.12, 1.12);
  crownHairCap.rotation.x = -0.34;
  crownHairCap.position.set(0, 0.126, -0.032);
  bones.head.add(crownHairCap);

  // Swept-back sleek fiery crimson-magenta hair spikes (sharp mature silhouette!)
  for (let i = 0; i < 5; i++) {
    const u = (i - 2) * 0.060;
    const spikeGeo = new THREE.ConeGeometry(0.068 - Math.abs(i - 2) * 0.009, 0.39 - Math.abs(i - 2) * 0.035, 6);
    spikeGeo.rotateX(-Math.PI * 0.40);
    const sp = makePartMesh(spikeGeo, ISOKA_MATS.hairCrimson, i < 2 ? 'ISOKA_HAIR_SPIKE_R' : (i > 2 ? 'ISOKA_HAIR_SPIKE_L' : 'ISOKA_HAIR_CREST'));
    sp.position.set(u + 0.036, 0.225 + (2 - Math.abs(i - 2)) * 0.022, -0.12);
    sp.rotation.z = -u * 1.35 - 0.22;
    bones.head.add(sp);
  }
  // Layered rear occipital & nape hair locks so back/3-quarter views read as full sleek hair all the way to the collar
  for (let i = 0; i < 3; i++) {
    const u = (i - 1) * 0.064;
    const napeGeo = new THREE.ConeGeometry(0.056, 0.22, 6);
    napeGeo.rotateX(Math.PI * 0.82);
    const napeSp = makePartMesh(napeGeo, ISOKA_MATS.hairCrimson, 'ISOKA_HAIR_NAPE_BACK');
    napeSp.position.set(u, 0.068, -0.145);
    napeSp.rotation.z = u * 1.1;
    bones.head.add(napeSp);
  }
  bones.hair_root.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.25 * (1 - v * 0.58), (v) => -0.04 - v * 0.22, (v) => 0.04 + v * 0.14, 0.27, 5, 4, 0.045),
    ISOKA_MATS.hairCrimson, 'ISOKA_HAIR_SWEEP_BACK'
  ));

  // Lean sculpted athletic bare upper arms + fitted crimson-gold forearm cuffs & sleek gloves
  const armUp = [[0, 0.070], [0.35, 0.074], [0.85, 0.056], [1, 0.048]];
  const armLo = [[0, 0.058], [0.35, 0.062], [0.85, 0.046], [1, 0.040]];
  bones.upper_arm_R.add(makePartMesh(createTaperedLimbGeo(armUp, 0.37, 9, 1.05, 1.08), ISOKA_MATS.skin, 'ISOKA_BICEP_R'));
  bones.forearm_R.add(makePartMesh(createTaperedLimbGeo(armLo, 0.35, 9, 1.05, 1.08), ISOKA_MATS.vestCrimson, 'ISOKA_BRACER_R'));
  bones.hand_R.add(makePartMesh(new THREE.SphereGeometry(0.045, 7, 6), ISOKA_MATS.vestCrimson, 'ISOKA_GLOVE_R'));

  bones.upper_arm_L.add(makePartMesh(createTaperedLimbGeo(armUp, 0.37, 9, 1.05, 1.08), ISOKA_MATS.skin, 'ISOKA_BICEP_L'));
  bones.forearm_L.add(makePartMesh(createTaperedLimbGeo(armLo, 0.35, 9, 1.05, 1.08), ISOKA_MATS.vestCrimson, 'ISOKA_BRACER_L'));
  bones.hand_L.add(makePartMesh(new THREE.SphereGeometry(0.045, 7, 6), ISOKA_MATS.vestCrimson, 'ISOKA_GLOVE_L'));

  // Right Hand single glowing Ace razor card (weapon_R)
  const cardGeo = createExtrudedGeo([[-0.072, 0], [0.072, 0], [0.072, 0.20], [-0.072, 0.20]], 0.015, 0.004);
  const aceCard = makePartMesh(cardGeo, ISOKA_MATS.cardWhite, 'ISOKA_ACE_CARD_R', { forceGlyph: '#' });
  aceCard.position.set(0, 0.04, 0.058);
  bones.weapon_R.add(aceCard);

  // Left Hand 5-card glowing pink-white fanned deck (weapon_L)
  for (let c = -2; c <= 2; c++) {
    const fanCard = makePartMesh(cardGeo.clone(), c % 2 === 0 ? ISOKA_MATS.cardWhite : ISOKA_MATS.cardRed, 'ISOKA_CARD_FAN_DECK');
    fanCard.position.set(c * 0.044, 0.03, 0.050 + Math.abs(c) * 0.007);
    fanCard.rotation.z = -c * 0.24;
    bones.weapon_L.add(fanCard);
  }

  // SLEEK TAILORED TAPERED MALE TROUSERS (clean athletic line + crisp side stripe + sleek dress boots!)
  const thighP = [[0, 0.096], [0.42, 0.088], [0.88, 0.068], [1, 0.064]];
  const calfP = [[0, 0.066], [0.28, 0.070], [0.76, 0.050], [1, 0.048]];
  for (const [sgn, side, th, ca, ft] of [[-1, 'R', bones.thigh_R, bones.calf_R, bones.foot_R], [1, 'L', bones.thigh_L, bones.calf_L, bones.foot_L]]) {
    th.add(makePartMesh(createTaperedLimbGeo(thighP, 0.59, 9, 1.02, 1.06), ISOKA_MATS.pantsDark, `ISOKA_THIGH_${side}`));
    // Crisp tailored crimson tuxedo side-seam stripe down the outer trouser leg!
    const seamThigh = makePartMesh(new THREE.BoxGeometry(0.020, 0.54, 0.026), ISOKA_MATS.vestCrimson, `ISOKA_TROUSER_SEAM_UP_${side}`);
    seamThigh.position.set(sgn * 0.082, -0.28, 0.01);
    th.add(seamThigh);
    ca.add(makePartMesh(createTaperedLimbGeo(calfP, 0.58, 9, 1.02, 1.06), ISOKA_MATS.pantsDark, `ISOKA_SHIN_${side}`));
    const seamCalf = makePartMesh(new THREE.BoxGeometry(0.018, 0.48, 0.024), ISOKA_MATS.vestCrimson, `ISOKA_TROUSER_SEAM_LO_${side}`);
    seamCalf.position.set(sgn * 0.060, -0.25, 0.01);
    ca.add(seamCalf);
    // Sleek tailored pointed crimson-gold dress boots
    const boot = makePartMesh(new THREE.BoxGeometry(0.092, 0.076, 0.27), ISOKA_MATS.vestCrimson, `ISOKA_BOOT_${side}`);
    boot.position.set(0, -0.02, 0.072);
    ft.add(boot);
    const bootTrim = makePartMesh(new THREE.BoxGeometry(0.098, 0.024, 0.12), ISOKA_MATS.gold, `ISOKA_BOOT_TRIM_${side}`);
    bootTrim.position.set(0, 0.028, 0.048);
    ft.add(bootTrim);
  }

  // Sockets matching KIZUNA_CREATOR_SANDBOX.html & test suite
  addSocket('CARD_HAND_R', bones.weapon_R, 0, 0.18, 0.06);
  addSocket('CARD_FAN_L', bones.weapon_L, 0, 0.14, 0.06);
  addSocket('EYES_BROW', bones.head, 0, 0.13, 0.14);

  // Poised mature athletic fencing stance (clean capeless silhouette, tailored legs clearly separated!)
  bones.pelvis.rotation.y = 0.24;
  bones.spine.rotation.y = -0.15;
  bones.head.rotation.y = -0.09;
  bones.upper_arm_R.rotation.set(-0.92, 0.14, -0.48);
  bones.forearm_R.rotation.set(-1.05, 0, 0);
  bones.upper_arm_L.rotation.set(-0.52, -0.18, 0.58);
  bones.forearm_L.rotation.set(-0.78, 0, 0);
  bones.thigh_R.rotation.set(-0.20, 0, -0.11);
  bones.calf_R.rotation.set(0.16, 0, 0);
  bones.thigh_L.rotation.set(0.20, 0, 0.12);
  bones.calf_L.rotation.set(0.14, 0, 0);

  captureRestPose(rig);
  return rig;
}

export function applyIsokaAttackPose3D(rig, atkId, fi) {
  const f = Math.max(0, Math.min(15, Math.round(fi)));
  let p = {};
  if (atkId === 'A01') {
    const w = [0, 0.35, 0.70, 0.95, 1.0, 0.92, 0.40, -0.95, -1.0, -0.82, -0.50, -0.22, -0.08, 0, 0, 0][f];
    const c = Math.max(0, w), s = Math.max(0, -w);
    p = { lungeZ: -c * 0.14 + s * 0.30, pelvisYaw: -c * 0.38 + s * 0.48, spineYaw: -c * 0.45 + s * 0.58, spinePitch: -c * 0.12 + s * 0.28, armRFwd: -c * 0.45 + s * 0.95, armROut: c * 0.65 - s * 0.35, elbowRBend: c * 0.55, armLFwd: c * 0.25 - s * 0.35, thighRFwd: s * 0.40, kneeRBend: s * 0.36, thighLFwd: -s * 0.32, cloakFlow: s * 0.55 };
  } else if (atkId === 'A02') {
    const w = [0, 0.32, 0.65, 0.90, 1.0, 0.95, -0.85, -1.0, -0.90, -0.68, -0.40, -0.18, -0.06, 0, 0, 0][f];
    const c = Math.max(0, w), s = Math.max(0, -w);
    p = { lungeZ: -c * 0.12 + s * 0.26, pelvisYaw: c * 0.42 - s * 0.46, spineYaw: c * 0.48 - s * 0.56, spinePitch: s * 0.24, armLFwd: -c * 0.30 + s * 1.15, armLOut: c * 0.72 - s * 0.18, elbowLBend: c * 0.50, armRFwd: c * 0.35 - s * 0.35, thighLFwd: s * 0.42, kneeLBend: s * 0.34, cloakFlow: s * 0.48 };
  } else if (atkId === 'A03') {
    const spin = [0, 0.35, 0.70, 0.95, 1.0, 1.0, 0.92, 0.85, 0.78, 0.68, 0.52, 0.35, 0.18, 0.08, 0, 0][f];
    p = { liftY: spin * 0.16, pelvisYaw: Math.sin(f * 0.7) * 0.42 * spin, spineYaw: Math.cos(f * 0.7) * 0.45 * spin, spinePitch: -spin * 0.16, armRFwd: spin * 1.45, armROut: spin * 0.62, armLFwd: spin * 1.55, armLOut: spin * 0.68, skirtFlare: spin * 0.45, cloakFlow: spin * 0.52 };
  } else if (atkId === 'A04') {
    // Assassin Dash Dagger Neck-Swipe: coiled low predator stance with card drawn horizontally across chest -> explosive horizontal throat-height cross-swipe!
    const cr = [0, 0.38, 0.76, 0.96, 1.0, 0.90, 0.15, 0, 0, 0, 0, 0, 0, 0, 0, 0][f];
    const dash = [0, 0, 0, 0, 0, 0, 0.45, 0.98, 1.0, 0.92, 0.72, 0.44, 0.22, 0.08, 0, 0][f];
    p = {
      lungeZ: -cr * 0.20 + dash * 0.48,
      liftY: -cr * 0.20 - dash * 0.04,
      pelvisYaw: -cr * 0.46 + dash * 0.62,
      spineYaw: -cr * 0.54 + dash * 0.78,
      spinePitch: cr * 0.24 + dash * 0.14,
      armRFwd: cr * 0.56 + dash * 0.92,
      armROut: -cr * 0.54 + dash * 1.16,
      elbowRBend: cr * 1.12 + dash * 0.18,
      armLFwd: -dash * 0.62,
      armLOut: cr * 0.32 + dash * 0.58,
      thighRFwd: dash * 0.58,
      kneeRBend: cr * 0.52 + dash * 0.46,
      thighLFwd: -dash * 0.50
    };
  } else if (atkId === 'A05') {
    const hold = [0, 0.4, 0.8, 1.0, 1.0, 1.0, 0.9, 0.2, 0, 0, 0, 0, 0, 0, 0, 0][f];
    const yank = [0, 0, 0, 0, 0, 0, 0, 0.88, 1.0, 0.85, 0.55, 0.30, 0.12, 0, 0, 0][f];
    p = { lungeZ: -yank * 0.16, spineYaw: hold * 0.22 - yank * 0.56, spinePitch: -yank * 0.18, armRFwd: hold * 0.65 - yank * 0.42, armROut: yank * 0.75, elbowRBend: yank * 0.88, armLFwd: hold * 0.75 + yank * 0.35, thighLFwd: hold * 0.16, cloakFlow: yank * 0.40 };
  } else if (atkId === 'A06') {
    const spread = [0, 0.30, 0.62, 0.88, 1.0, 1.0, 0.95, 0.92, 0.88, 0.76, 0.58, 0.38, 0.20, 0.08, 0, 0][f];
    p = { liftY: spread * 0.08, spinePitch: -spread * 0.14, armRFwd: spread * 0.45, armROut: spread * 1.08, elbowRBend: 0.15, armLFwd: spread * 0.45, armLOut: spread * 1.12, elbowLBend: 0.15, skirtFlare: spread * 0.32 };
  } else {
    const dread = [0, 0.22, 0.45, 0.68, 0.84, 0.94, 1.0, 1.0, 0.96, 0.45, 0, 0, 0, 0, 0, 0][f];
    const kill = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.65, 1.0, 0.94, 0.72, 0.42, 0.18, 0][f];
    p = { lungeZ: -dread * 0.12 + kill * 0.36, spinePitch: dread * 0.16 + kill * 0.32, spineYaw: -dread * 0.32 + kill * 0.58, headPitch: dread * 0.24 - kill * 0.18, armRFwd: dread * 1.15 + kill * 0.92, armROut: dread * 0.22 - kill * 0.18, elbowRBend: dread * 0.35, armLFwd: -dread * 0.28 - kill * 0.45, thighRFwd: kill * 0.46, kneeRBend: kill * 0.38, hairFlow: dread * 0.55 + kill * 0.75, cloakFlow: kill * 0.72 };
  }
  applyAnatomicalPose(rig, p);
}

/* ============================================================================
 * 2. RONIN, BLADE OF THE EAST (BOSS #5)
 * V3 WORD-CUE SCULPT CONTRACT (MASCULINE WANDERING SAMURAI · KASA HAT + KIMONO + DIVIDED HAKAMA):
 *   - Proportion Lock: ~6.9 heads tall (~2.24m broad-shouldered male swordsman) — ZERO cape, ZERO dress/skirt!
 *   - Silhouette Cues: unmistakable wide conical woven-bamboo Ronin Kasa straw hat tilted low over glowing cyan
 *     eyes with long dark samurai hair streaming out from under the back of the hat, broad squared masculine
 *     kimono/haori shoulders & crisp crossed cobalt-indigo lapel + thick obi sash, wide kimono sleeves tapering to
 *     wrapped forearms, luminous curved ice-cyan samurai katana + hip scabbard, TWO CLEARLY SEPARATED MASCULINE
 *     PLEATED HAKAMA TROUSER LEGS tucked into wrapped dark-indigo kyahan shin-guards & sandals, plus Yumi bow (A07).
 * ============================================================================ */
const RONIN_MATS = {
  skin:       { baseHex: '#f0d4be', shadowHex: '#a8846c', hiHex: '#fff5ec', bank: 'skin' },
  eyeCyan:    { baseHex: '#38bdf8', shadowHex: '#0284c7', hiHex: '#e0f2fe', bank: 'glow', emissive: true },
  hairDark:   { baseHex: '#283854', shadowHex: '#121c30', hiHex: '#5c78a4', accentHex: '#93c5fd', bank: 'hair', detailPattern: 'hair_waves' },
  kasaStraw:  { baseHex: '#d6b37c', shadowHex: '#7c5c32', hiHex: '#fef3c7', accentHex: '#92400e', bank: 'armor', detailPattern: 'filigree' },
  kasaTrim:   { baseHex: '#475569', shadowHex: '#1e293b', hiHex: '#cbd5e1', bank: 'metal' },
  kimonoWhite:{ baseHex: '#e6f3ff', shadowHex: '#8ab4e0', hiHex: '#ffffff', accentHex: '#bae6fd', bank: 'cloth', detailPattern: 'pleats' },
  kimonoSky:  { baseHex: '#7cc4fa', shadowHex: '#2e68a8', hiHex: '#e0f2fe', accentHex: '#ffffff', bank: 'cloth', detailPattern: 'pleats' },
  obiNavy:    { baseHex: '#254eb0', shadowHex: '#122864', hiHex: '#60a5fa', accentHex: '#bae6fd', bank: 'armor', detailPattern: 'filigree' },
  bladeCyan:  { baseHex: '#7dd3fc', shadowHex: '#0284c7', hiHex: '#ffffff', accentHex: '#ffffff', bank: 'glow', emissive: true, detailPattern: 'blade_runes' },
  steel:      { baseHex: '#cbd5e1', shadowHex: '#64748b', hiHex: '#ffffff', bank: 'metal' },
  woodBow:    { baseHex: '#b45309', shadowHex: '#5c2608', hiHex: '#fbbf24', bank: 'armor' }
};

export function createRonin3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.14, spineH: 0.21, chestH: 0.25, neckY: 0.28,
    shoulderX: 0.255, shoulderY: 0.22, upperArmL: 0.36, forearmL: 0.33,
    hipX: 0.148, thighL: 0.55, calfL: 0.55
  });
  const { bones, addSocket } = rig;

  // Broad masculine Cobalt-Indigo Obi Sash & structured waist (ZERO feminine cinch, ZERO cape/skirt!)
  const obiMesh = makePartMesh(
    createUpwardLatheGeo([[0, 0.172], [0.5, 0.166], [1, 0.172]], 0.26, 14, 1.12, 0.88),
    RONIN_MATS.obiNavy, 'RONIN_OBI_SASH'
  );
  obiMesh.position.set(0, -0.04, 0);
  bones.pelvis.add(obiMesh);

  // Obi front knot & waist cord
  const obiKnot = makePartMesh(new THREE.BoxGeometry(0.11, 0.085, 0.075), RONIN_MATS.kimonoSky, 'RONIN_OBI_KNOT');
  obiKnot.position.set(0.05, 0.08, 0.165);
  bones.pelvis.add(obiKnot);

  const spineKimono = makePartMesh(
    createUpwardLatheGeo([[0, 0.168], [0.45, 0.174], [1, 0.200]], 0.34, 14, 1.12, 0.88),
    RONIN_MATS.kimonoWhite, 'RONIN_SPINE_KIMONO'
  );
  spineKimono.position.set(0, -0.07, 0.005);
  bones.spine.add(spineKimono);

  // Broad squared masculine Samurai Kimono upper torso
  const chestM = makePartMesh(
    createUpwardLatheGeo([[0, 0.174], [0.4, 0.214], [0.82, 0.238], [1, 0.162]], 0.36, 14, 1.18, 0.88),
    RONIN_MATS.kimonoWhite, 'RONIN_KIMONO_CHEST'
  );
  chestM.position.set(0, -0.03, 0.01);
  bones.chest.add(chestM);

  // Bold diagonal cobalt-indigo kimono V-lapel collar on +Z
  for (const [sgn, rz] of [[1, 0.42], [-1, -0.42]]) {
    const lapel = makePartMesh(new THREE.BoxGeometry(0.056, 0.31, 0.050), RONIN_MATS.obiNavy, sgn > 0 ? 'RONIN_KIMONO_LAPEL' : 'RONIN_KIMONO_LAPEL_L');
    lapel.position.set(sgn * 0.042, 0.165, 0.192);
    lapel.rotation.z = rz;
    bones.chest.add(lapel);
  }

  // Broad squared masculine samurai kimono shoulder-caps (boxy male kataginu silhouette!)
  for (const [sgn, side, clav] of [[-1, 'R', bones.clavicle_R], [1, 'L', bones.clavicle_L]]) {
    const sh = makePartMesh(new THREE.BoxGeometry(0.18, 0.11, 0.21), RONIN_MATS.kimonoSky, `RONIN_KIMONO_SHOULDER_${side}`);
    sh.position.set(sgn * 0.125, 0.045, 0.0);
    sh.rotation.z = -sgn * 0.12;
    clav.add(sh);
    const trim = makePartMesh(new THREE.BoxGeometry(0.19, 0.026, 0.22), RONIN_MATS.obiNavy, `RONIN_SHOULDER_TRIM_${side}`);
    trim.position.set(sgn * 0.128, 0.095, 0.0);
    trim.rotation.z = -sgn * 0.12;
    clav.add(trim);
  }

  // Neck, fierce shadowed samurai face, prominent TIED SAMURAI HAIR KNOT + long wild ponytail, & tilted conical Kasa hat!
  bones.neck.add(makePartMesh(createUpwardLatheGeo([[0, 0.064], [0.5, 0.058], [1, 0.062]], 0.14, 8), RONIN_MATS.skin, 'RONIN_NECK'));
  buildSculptedHeadParts(bones.head, RONIN_MATS.skin, RONIN_MATS.eyeCyan, 'RONIN', 0.80);

  // Fierce darkened samurai brow shadow + piercing razor-bright cyan killer eyes under Kasa brim
  const browShadow = makePartMesh(new THREE.BoxGeometry(0.175, 0.030, 0.060), RONIN_MATS.hairDark, 'RONIN_BROW_SHADOW');
  browShadow.position.set(0, 0.158, 0.118);
  bones.head.add(browShadow);
  for (const sgn of [-1, 1]) {
    const eyeGlint = makePartMesh(new THREE.BoxGeometry(0.044, 0.016, 0.022), RONIN_MATS.bladeCyan, sgn < 0 ? 'RONIN_EYE_GLINT_R' : 'RONIN_EYE_GLINT_L');
    eyeGlint.position.set(sgn * 0.046, 0.136, 0.138);
    eyeGlint.rotation.z = -sgn * 0.14;
    bones.head.add(eyeGlint);
  }

  // Dark hair crown + UNMISTAKABLE SAMURAI TOPKNOT BUN (Chonmage Hair Knot + Bright Silk Tie Band) holding up his long hair!
  const hairCap = makePartMesh(new THREE.SphereGeometry(0.144, 10, 8), RONIN_MATS.hairDark, 'RONIN_HAIR_CROWN');
  hairCap.scale.set(1.02, 0.94, 1.12);
  hairCap.position.set(0, 0.145, -0.025);
  bones.head.add(hairCap);

  // High tied samurai hair knot bun & gleaming silver-cyan hair-tie collar perched visibly behind his head!
  const hairTie = makePartMesh(new THREE.TorusGeometry(0.058, 0.020, 6, 12), RONIN_MATS.kimonoWhite, 'RONIN_HAIR_TIE');
  hairTie.rotation.x = Math.PI * 0.34;
  hairTie.position.set(0, 0.215, -0.175);
  bones.head.add(hairTie);

  const hairKnotBun = makePartMesh(new THREE.SphereGeometry(0.082, 10, 8), RONIN_MATS.hairDark, 'RONIN_HAIR_KNOT');
  hairKnotBun.scale.set(0.95, 1.15, 1.25);
  hairKnotBun.position.set(0, 0.250, -0.235);
  bones.head.add(hairKnotBun);

  // Crisp ornamental hair-pin (kanzashi / warrior skewer) piercing horizontally through the hair knot so it reads instantly!
  const hairPin = makePartMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 6), RONIN_MATS.steel, 'RONIN_HAIR_PIN');
  hairPin.rotation.z = Math.PI * 0.5;
  hairPin.position.set(0, 0.245, -0.220);
  bones.head.add(hairPin);

  // Wind-whipped samurai ponytail streaming down from the hair knot!
  const ponyTail = makePartMesh(
    createCurvedPanelGeo((v) => 0.14 * (1 - v * 0.55), (v) => -0.08 - v * 0.36, (v) => 0.05 * Math.sin(v * 3.0), 0.62, 6, 4, 0.044),
    RONIN_MATS.hairDark, 'RONIN_LONG_HAIR'
  );
  ponyTail.position.set(0, 0.08, -0.16);
  bones.hair_root.add(ponyTail);

  // ICONIC WOVEN BAMBOO CONICAL RONIN KASA HAT (tilted forward-low for deadly predator silhouette, revealing rear hair knot!)
  const kasaGroup = new THREE.Group();
  kasaGroup.position.set(0, 0.275, 0.035);
  kasaGroup.rotation.x = 0.22; // Menacing low-over-the-eyes tilt that leaves the rear samurai hair knot proudly visible!
  bones.head.add(kasaGroup);

  const kasaCone = makePartMesh(new THREE.ConeGeometry(0.42, 0.21, 18, 1, false), RONIN_MATS.kasaStraw, 'RONIN_KASA_HAT');
  kasaCone.position.set(0, 0.085, 0);
  kasaGroup.add(kasaCone);

  const kasaRim = makePartMesh(new THREE.TorusGeometry(0.42, 0.022, 6, 20), RONIN_MATS.kasaTrim, 'RONIN_KASA_RIM');
  kasaRim.rotation.x = Math.PI * 0.5;
  kasaRim.position.set(0, -0.018, 0);
  kasaGroup.add(kasaRim);

  const kasaApex = makePartMesh(new THREE.CylinderGeometry(0.052, 0.084, 0.052, 10), RONIN_MATS.obiNavy, 'RONIN_KASA_APEX');
  kasaApex.position.set(0, 0.188, 0);
  kasaGroup.add(kasaApex);

  // Structured masculine kimono sleeves tapering into tight cobalt-wrapped warrior forearms
  const sleeveUp = [[0, 0.102], [0.48, 0.114], [1, 0.096]];
  const forearmWrap = [[0, 0.076], [0.45, 0.068], [0.85, 0.052], [1, 0.044]];
  bones.upper_arm_R.add(makePartMesh(createTaperedLimbGeo(sleeveUp, 0.36, 9, 1.06, 1.12), RONIN_MATS.kimonoWhite, 'RONIN_SLEEVE_UP_R'));
  bones.forearm_R.add(makePartMesh(createTaperedLimbGeo(forearmWrap, 0.33, 9, 1.04, 1.08), RONIN_MATS.obiNavy, 'RONIN_WRISTWRAP_R'));
  bones.hand_R.add(makePartMesh(new THREE.SphereGeometry(0.048, 7, 6), RONIN_MATS.skin, 'RONIN_HAND_R'));

  bones.upper_arm_L.add(makePartMesh(createTaperedLimbGeo(sleeveUp, 0.36, 9, 1.06, 1.12), RONIN_MATS.kimonoWhite, 'RONIN_SLEEVE_UP_L'));
  bones.forearm_L.add(makePartMesh(createTaperedLimbGeo(forearmWrap, 0.33, 9, 1.04, 1.08), RONIN_MATS.obiNavy, 'RONIN_WRISTWRAP_L'));
  bones.hand_L.add(makePartMesh(new THREE.SphereGeometry(0.048, 7, 6), RONIN_MATS.skin, 'RONIN_HAND_L'));

  // AUTHENTIC LONG, SLENDER, GRACEFULLY CURVED SAMURAI KATANA (Two-handed Tsuka + Circular Tsuba + Dark-Steel Spine + Razor Luminous Edge!)
  const tsuka = makePartMesh(new THREE.CylinderGeometry(0.019, 0.022, 0.38, 8), RONIN_MATS.obiNavy, 'RONIN_KATANA_HILT');
  tsuka.position.set(0, -0.07, 0);
  bones.weapon_R.add(tsuka);
  const kashira = makePartMesh(new THREE.CylinderGeometry(0.024, 0.022, 0.036, 8), RONIN_MATS.steel, 'RONIN_KATANA_POMMEL');
  kashira.position.set(0, -0.26, 0);
  bones.weapon_R.add(kashira);
  const tsuba = makePartMesh(new THREE.CylinderGeometry(0.068, 0.068, 0.020, 12), RONIN_MATS.steel, 'RONIN_KATANA_GUARD');
  tsuba.position.set(0, 0.12, 0);
  bones.weapon_R.add(tsuba);

  // Dark folded-steel katana spine (mune) with authentic Japanese sori curve!
  const katanaSpine = makePartMesh(createExtrudedGeo([
    [-0.014, 0.13], [-0.012, 0.56], [0.004, 1.02], [0.044, 1.44], [0.102, 1.66],
    [0.068, 1.44], [0.024, 1.02], [0.008, 0.56], [0.006, 0.13]
  ], 0.016, 0.004), RONIN_MATS.steel, 'RONIN_KATANA_SPINE');
  bones.weapon_R.add(katanaSpine);

  // Razor-sharp gleaming ice-white katana cutting edge (ha) along the outer convex curve!
  const katanaBlade = makePartMesh(createExtrudedGeo([
    [0.006, 0.13], [0.008, 0.56], [0.024, 1.02], [0.068, 1.44], [0.118, 1.68],
    [0.094, 1.42], [0.044, 1.01], [0.026, 0.55], [0.022, 0.13]
  ], 0.012, 0.003), RONIN_MATS.bladeCyan, 'RONIN_KATANA_BLADE');
  bones.weapon_R.add(katanaBlade);

  // Curved Samurai Saya Scabbard slung sharply across Left Hip (+X extending backward -Z!)
  const scabbard = makePartMesh(createExtrudedGeo([
    [-0.018, -0.58], [-0.012, -0.10], [0.008, 0.34], [0.044, 0.62],
    [0.072, 0.60], [0.036, 0.32], [0.016, -0.10], [0.012, -0.58]
  ], 0.032, 0.006), RONIN_MATS.obiNavy, 'RONIN_SCABBARD');
  scabbard.position.set(0.22, 0.04, -0.18);
  scabbard.rotation.x = Math.PI * 0.44;
  scabbard.rotation.z = 0.16;
  bones.pelvis.add(scabbard);

  // Authentic Full-Height Asymmetrical Japanese Yumi Longbow (~2.16m tall, matching Ronin's full sprite stature, gripped 1/3 from bottom!)
  const bowGeo = createExtrudedGeo([
    [-0.04, -0.78], [0.14, -0.42], [0.18, -0.08], [0.16, 0.28], [0.24, 0.78], [0.12, 1.18], [-0.06, 1.38],
    [-0.12, 1.34], [0.05, 1.14], [0.17, 0.76], [0.09, 0.28], [0.11, -0.08], [0.07, -0.40], [-0.10, -0.74]
  ], 0.032, 0.008);
  const yumiBow = makePartMesh(bowGeo, RONIN_MATS.woodBow, 'RONIN_YUMI_BOW');
  yumiBow.position.set(0.06, -0.04, 0.12);
  yumiBow.visible = false;
  bones.weapon_L.add(yumiBow);
  rig.yumiBow = yumiBow;

  // DIVIDED MASCULINE SAMURAI HAKAMA TROUSERS (Two clearly separated legs! NO cape, NO skirt panels!)
  // Wide pleated hakama thighs tuck cleanly into wrapped dark-indigo kyahan shin-guards & waraji sandals!
  const hakamaThigh = [[0, 0.132], [0.35, 0.140], [0.82, 0.126], [1, 0.098]];
  const kyahanCalf = [[0, 0.092], [0.22, 0.082], [0.68, 0.068], [1, 0.058]];
  for (const [side, th, ca, ft] of [['R', bones.thigh_R, bones.calf_R, bones.foot_R], ['L', bones.thigh_L, bones.calf_L, bones.foot_L]]) {
    th.add(makePartMesh(createTaperedLimbGeo(hakamaThigh, 0.55, 9, 1.08, 1.14), RONIN_MATS.kimonoSky, `RONIN_HAKAMA_THIGH_${side}`));
    // Tight cobalt-navy samurai kyahan shin wrappings (unmistakably masculine warrior leg silhouette!)
    ca.add(makePartMesh(createTaperedLimbGeo(kyahanCalf, 0.55, 9, 1.04, 1.08), RONIN_MATS.obiNavy, `RONIN_KYAHAN_SHIN_${side}`));
    const shinTie = makePartMesh(new THREE.TorusGeometry(0.088, 0.015, 5, 10), RONIN_MATS.kimonoWhite, `RONIN_SHIN_TIE_${side}`);
    shinTie.rotation.x = Math.PI * 0.5;
    shinTie.position.set(0, -0.10, 0);
    ca.add(shinTie);
    const sandal = makePartMesh(new THREE.BoxGeometry(0.108, 0.072, 0.25), RONIN_MATS.kasaTrim, `RONIN_SANDAL_${side}`);
    sandal.position.set(0, -0.02, 0.062);
    ft.add(sandal);
  }

  addSocket('KATANA_TIP', bones.weapon_R, 0.11, 1.66, 0);
  addSocket('KATANA_HILT', bones.weapon_R, 0.0, 0.12, 0);
  addSocket('THROW_HAND', bones.hand_L, 0, -0.04, 0.11);
  addSocket('BOW_NOCK', bones.weapon_L, 0.18, 0.0, 0.12);
  addSocket('SCABBARD_MOUTH', bones.pelvis, 0.19, 0.14, 0.16);

  // Grounded Wide Masculine Samurai Kendo / Iaijutsu Ready Stance (clear gap between legs!)
  bones.pelvis.rotation.y = 0.24;
  bones.spine.rotation.y = -0.14;
  bones.head.rotation.y = -0.10;
  bones.upper_arm_R.rotation.set(-0.76, 0.22, -0.26);
  bones.forearm_R.rotation.set(-0.80, 0, 0);
  bones.weapon_R.rotation.set(0.66, 0.18, 0.44);
  bones.upper_arm_L.rotation.set(-0.66, -0.32, 0.22);
  bones.forearm_L.rotation.set(-0.88, 0, 0);
  bones.thigh_L.rotation.set(-0.26, 0, 0.15);
  bones.calf_L.rotation.set(0.28, 0, 0);
  bones.thigh_R.rotation.set(0.24, 0, -0.16);
  bones.calf_R.rotation.set(0.20, 0, 0);

  captureRestPose(rig);
  return rig;
}

export function applyRoninAttackPose3D(rig, atkId, fi) {
  const f = Math.max(0, Math.min(15, Math.round(fi)));
  let p = {};
  if (atkId === 'A01') {
    // Iaijutsu Reaching Katana Sweep: F01..F05 coils blade back across left hip; F06..F11 sweeps 1.85x extended sprite katana far out toward @ PLAYER!
    const cr = [0, 0.40, 0.78, 0.96, 1.0, 0.92, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0][f];
    const cut = [0, 0, 0, 0, 0, 0, 0.75, 1.0, 1.0, 0.95, 0.82, 0.55, 0.25, 0.08, 0, 0][f];
    // Sweep progresses from -1.0 (right-side reach) through 0.0 (dead-center forward extension toward player) to +1.0 (left-side follow-through)
    const sweep = (f >= 6 && f <= 11) ? (((f - 6) / 5) * 2 - 1) : 0;
    p = {
      lungeZ: -cr * 0.22 + cut * 0.52,
      liftY: -cr * 0.22 - cut * 0.10,
      pelvisYaw: -cr * 0.55 + cut * (0.25 - sweep * 0.52),
      spineYaw: -cr * 0.64 + cut * (0.35 - sweep * 0.68),
      spinePitch: cr * 0.36 + cut * 0.44,
      armRFwd: cr * 0.35 + cut * 1.12,
      armROut: -cr * 0.58 + cut * (0.45 - sweep * 0.75),
      armRTwist: cut * (-sweep * 0.55),
      elbowRBend: cr * 0.72 - cut * 0.48,
      weaponRPitch: -cr * 0.25 + cut * 1.18,
      weaponRYaw: cut * (-sweep * 0.65),
      weaponRRoll: -cr * 0.85 + cut * (0.15 - sweep * 1.15),
      armLFwd: cr * 0.55 - cut * 0.45,
      thighLFwd: cut * 0.58,
      kneeLBend: cr * 0.62 + cut * 0.48,
      thighRFwd: -cut * 0.46,
      cloakFlow: cut * 0.75
    };
  } else if (atkId === 'A02') {
    const w = [0, 0.35, 0.70, 0.95, 1.0, 0.90, -0.85, -1.0, -0.95, -0.82, -0.58, -0.32, -0.14, 0, 0, 0][f];
    const c = Math.max(0, w), s = Math.max(0, -w);
    p = {
      lungeZ: -c * 0.14 + s * 0.38,
      pelvisYaw: -c * 0.38 + s * 0.48,
      spineYaw: -c * 0.45 + s * 0.58,
      spinePitch: -c * 0.18 + s * 0.38,
      armRFwd: c * 1.35 + s * 0.95,
      armROut: c * 0.35 - s * 0.25,
      elbowRBend: c * 0.32 - s * 0.35,
      weaponRPitch: -c * 0.35 + s * 1.22,
      weaponRRoll: -c * 0.45 + s * 0.35,
      thighLFwd: s * 0.42,
      kneeLBend: s * 0.34,
      cloakFlow: s * 0.55
    };
  } else if (atkId === 'A03') {
    const wave = Math.sin((f - 2) * 0.95) * (f >= 2 && f <= 12 ? 1 : 0);
    const active = f >= 2 && f <= 12 ? 1 : 0;
    p = {
      lungeZ: active * 0.34,
      spineYaw: wave * 0.68,
      pelvisYaw: wave * 0.42,
      spinePitch: active * 0.34,
      armRFwd: active * 1.08 + Math.abs(wave) * 0.28,
      armROut: wave * 0.65,
      elbowRBend: -active * 0.32,
      weaponRPitch: active * 1.15,
      weaponRRoll: wave * 0.95,
      armLFwd: active * 0.45,
      thighLFwd: active * 0.38,
      kneeLBend: active * 0.34,
      cloakFlow: active * 0.52
    };
  } else if (atkId === 'A04') {
    const w = [0, 0.35, 0.72, 0.96, 1.0, 0.88, -0.88, -1.0, -0.90, -0.68, -0.40, -0.20, -0.06, 0, 0, 0][f];
    const c = Math.max(0, w), s = Math.max(0, -w);
    p = { lungeZ: -c * 0.12 + s * 0.26, pelvisYaw: c * 0.42 - s * 0.48, spineYaw: c * 0.48 - s * 0.56, spinePitch: s * 0.22, armLFwd: -c * 0.35 + s * 1.15, armLOut: c * 0.68 - s * 0.16, elbowLBend: c * 0.55, armRFwd: -0.25, weaponRPitch: -0.35, thighRFwd: s * 0.38, kneeRBend: s * 0.32, cloakFlow: s * 0.42 };
  } else if (atkId === 'A05') {
    const burst = ((f >= 2 && f <= 4) || (f >= 6 && f <= 8) || (f >= 10 && f <= 12)) ? 1.0 : 0.22;
    const dirSgn = (f >= 6 && f <= 8) ? -1 : 1;
    p = {
      lungeZ: burst * 0.46,
      liftY: -burst * 0.18,
      spineYaw: dirSgn * burst * 0.74,
      pelvisYaw: dirSgn * burst * 0.52,
      spinePitch: burst * 0.48,
      armRFwd: burst * 1.14,
      armROut: dirSgn * burst * 0.68,
      elbowRBend: -burst * 0.35,
      weaponRPitch: burst * 1.18,
      weaponRRoll: dirSgn * burst * 0.98,
      thighLFwd: burst * 0.54,
      kneeLBend: burst * 0.54,
      thighRFwd: -burst * 0.42,
      cloakFlow: burst * 0.82
    };
  } else if (atkId === 'A06') {
    const low = [0, 0.35, 0.72, 0.96, 1.0, 0.95, 0.88, 0.80, 0.62, 0.42, 0.22, 0.08, 0, 0, 0, 0][f];
    p = { liftY: -low * 0.18, lungeZ: low * 0.18, spinePitch: low * 0.44, spineYaw: -low * 0.38, armLFwd: low * 0.75, armLOut: low * 0.55, elbowLBend: 0.25, armRFwd: -low * 0.28, thighLFwd: low * 0.42, kneeLBend: low * 0.52, kneeRBend: low * 0.46 };
  } else {
    const draw = [0, 0.25, 0.50, 0.75, 0.92, 1.0, 1.0, 1.0, 1.0, 0.35, 0, 0, 0, 0, 0, 0][f];
    const rel = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.75, 1.0, 0.92, 0.72, 0.44, 0.18, 0][f];
    p = {
      lungeZ: -draw * 0.10 + rel * 0.12,
      pelvisYaw: (draw + rel * 0.7) * -0.58,
      spineYaw: (draw + rel * 0.7) * -0.45,
      headYaw: (draw + rel * 0.7) * 0.92,
      armLFwd: (draw + rel * 0.8) * 1.15,
      armLOut: (draw + rel * 0.8) * 0.24,
      elbowLBend: -0.65 * (draw + rel * 0.8),
      weaponLPitch: 1.32 * (draw + rel * 0.8),
      armRFwd: draw * 0.95 - rel * 0.35,
      armROut: draw * 0.65 + rel * 0.75,
      elbowRBend: draw * 1.35 + rel * 0.30,
      weaponRPitch: -0.90,
      thighLFwd: 0.28,
      kneeLBend: 0.26,
      thighRFwd: -0.24,
      cloakFlow: rel * 0.55
    };
  }
  applyAnatomicalPose(rig, p);

  // Dynamically lengthen Ronin's 3D sprite katana (1.85x lengthwise along blade axis!) when slashing with his sword,
  // and hide his held katana on A07 (F03..F14) once he has sheathed it into his hip scabbard to draw his Yumi longbow!
  if (rig.bones.weapon_R) {
    if (atkId === 'A07' && f >= 3 && f <= 14) {
      rig.bones.weapon_R.visible = false;
      rig.bones.weapon_R.scale.set(1, 1, 1);
    } else {
      rig.bones.weapon_R.visible = true;
      let bladeLenScale = 1.0;
      let bladeWidthScale = 1.0;
      if (atkId === 'A01' && f >= 5 && f <= 12) {
        bladeLenScale = (f >= 6 && f <= 10) ? 1.88 : 1.48;
        bladeWidthScale = (f >= 6 && f <= 10) ? 1.35 : 1.18;
      } else if (atkId === 'A02' && f >= 5 && f <= 10) {
        bladeLenScale = (f >= 6 && f <= 8) ? 1.82 : 1.42;
        bladeWidthScale = 1.30;
      } else if (atkId === 'A03' && f >= 2 && f <= 12) {
        bladeLenScale = 1.80;
        bladeWidthScale = 1.28;
      } else if (atkId === 'A05' && f >= 2 && f <= 12) {
        bladeLenScale = ((f >= 2 && f <= 4) || (f >= 6 && f <= 8) || (f >= 10 && f <= 12)) ? 1.86 : 1.38;
        bladeWidthScale = 1.32;
      }
      rig.bones.weapon_R.scale.set(bladeWidthScale, bladeLenScale, bladeWidthScale);
    }
  }
  if (rig.yumiBow) {
    rig.yumiBow.visible = (atkId === 'A07' && f >= 3 && f <= 14);
  }
}

/* ============================================================================
 * 3. CAPTAIN BRINEBEARD (BOSS #6 — WHITEBEARD EMPEROR CORSAIR)
 * V3 WORD-CUE SCULPT CONTRACT (Roster_reference_sheet_c13de4ce.png Row 2 Col 3):
 *   - Proportion Lock: ~6.2 heads tall (~2.32m towering broad-shouldered colossus, 0.92 head scale) —
 *     heroic long grounded legs (50% height, NOT stubby!) + colossal muscular bare V-taper chest!
 *   - Silhouette Cues: dark pirate bandana, unmistakable gleaming pure-white upward crescent mustache,
 *     bare sculpted pecs & abs, crimson captain waist sash + bold gold buckle, gleaming white-and-gold
 *     Admiral cape-coat with crimson lining draped heroically over gold-epauletted shoulders, heavy
 *     iron brawler fist (Right) + gold-stocked iron Sea Anchor (Left), dark pirate trousers & sea boots.
 * ============================================================================ */
const BRINE_MATS = {
  skin:       { baseHex: '#e2a67c', shadowHex: '#945a38', hiHex: '#ffd4b2', bank: 'skin' },
  eyeGlow:    { baseHex: '#38bdf8', shadowHex: '#0284c7', hiHex: '#ffffff', bank: 'glow', emissive: true },
  mustache:   { baseHex: '#ffffff', shadowHex: '#cbd5e1', hiHex: '#ffffff', bank: 'hair', detailPattern: 'hair_waves' },
  bandana:    { baseHex: '#28364c', shadowHex: '#101824', hiHex: '#64748b', bank: 'cloth' },
  coatWhite:  { baseHex: '#f1f5f9', shadowHex: '#94a3b8', hiHex: '#ffffff', accentHex: '#fde047', bank: 'cloth', detailPattern: 'pleats' },
  coatCrimson:{ baseHex: '#b91c1c', shadowHex: '#5c0c0c', hiHex: '#ef4444', accentHex: '#facc15', bank: 'cloth', detailPattern: 'pleats' },
  gold:       { baseHex: '#facc15', shadowHex: '#a16207', hiHex: '#fef9c3', bank: 'gold', detailPattern: 'filigree' },
  pantsBlack: { baseHex: '#2e3848', shadowHex: '#121822', hiHex: '#586882', bank: 'cloth', detailPattern: 'pleats' },
  iron:       { baseHex: '#94a3b8', shadowHex: '#475569', hiHex: '#f1f5f9', bank: 'metal', detailPattern: 'filigree' },
  abyssAqua:  { baseHex: '#0ea5e9', shadowHex: '#0369a1', hiHex: '#7dd3fc', bank: 'glow', emissive: true }
};

export function createBrinebeard3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.12, spineH: 0.24, chestH: 0.34, neckY: 0.32,
    shoulderX: 0.36, shoulderY: 0.27, upperArmL: 0.40, forearmL: 0.36,
    hipX: 0.155, thighL: 0.54, calfL: 0.54
  });
  const { bones, addSocket } = rig;

  // Crimson captain waist sash, gold buckle & muscular abdominal spine core
  const sash = makePartMesh(
    createUpwardLatheGeo([[0, 0.23], [0.5, 0.218], [1, 0.232]], 0.28, 14, 1.14, 0.90),
    BRINE_MATS.coatCrimson, 'BRINE_SASH_WAIST'
  );
  sash.position.set(0, -0.04, 0);
  bones.pelvis.add(sash);

  const absCore = makePartMesh(
    createUpwardLatheGeo([[0, 0.215], [0.45, 0.228], [1, 0.268]], 0.34, 14, 1.15, 0.90),
    BRINE_MATS.skin, 'BRINE_ABS_CORE'
  );
  absCore.position.set(0, -0.07, 0.01);
  bones.spine.add(absCore);

  const buckle = makePartMesh(new THREE.BoxGeometry(0.15, 0.12, 0.08), BRINE_MATS.gold, 'BRINE_BELT_BUCKLE');
  buckle.position.set(0, 0.11, 0.22);
  bones.pelvis.add(buckle);

  // Colossal muscular bare V-taper chest & sculpted pecs (+Z)
  const torso = makePartMesh(
    createUpwardLatheGeo([[0, 0.22], [0.30, 0.28], [0.68, 0.34], [0.92, 0.31], [1, 0.20]], 0.42, 14, 1.18, 0.92),
    BRINE_MATS.skin, 'BRINE_MUSCULAR_CHEST'
  );
  torso.position.set(0, -0.03, 0.02);
  bones.chest.add(torso);

  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const pec = makePartMesh(new THREE.SphereGeometry(0.135, 8, 7), BRINE_MATS.skin, `BRINE_PEC_${side}`);
    pec.scale.set(1.15, 0.80, 0.84);
    pec.position.set(sgn * 0.132, 0.21, 0.22);
    bones.chest.add(pec);
  }

  // Gleaming White-and-Gold Admiral Cape-Coat draped over gold-epauletted shoulders!
  for (const [sgn, side, clav] of [[-1, 'R', bones.clavicle_R], [1, 'L', bones.clavicle_L]]) {
    const ep = makePartMesh(new THREE.BoxGeometry(0.22, 0.075, 0.20), BRINE_MATS.gold, `BRINE_EPAULET_${side}`);
    ep.position.set(sgn * 0.15, 0.075, -0.02);
    ep.rotation.z = -sgn * 0.20;
    clav.add(ep);

    const lapel = makePartMesh(
      createCurvedPanelGeo((v) => 0.18 + v * 0.14, (v) => -0.05 - v * 0.16, (v) => sgn * (0.22 + v * 0.09), 1.18, 7, 4, 0.05),
      BRINE_MATS.coatWhite, `BRINE_COAT_FLANK_${side}`
    );
    lapel.position.set(0, 0.28, -0.04);
    bones.chest.add(lapel);
  }

  // Flowing long white Admiral cape-coat with crimson inner lining sweeping back (-Z)
  bones.back_prop.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.72 + v * 0.30, (v) => -0.06 - v * 0.42, () => 0, 1.44, 7, 5, 0.11),
    BRINE_MATS.coatWhite, 'BRINE_CAPE_COAT_BACK'
  ));
  bones.back_prop.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.62 + v * 0.24, (v) => -0.02 - v * 0.36, () => 0, 1.36, 6, 4, 0.08),
    BRINE_MATS.coatCrimson, 'BRINE_CAPE_LINING'
  ));

  // Thick muscular neck, heroic head (0.92 scale => 6.2-head tall Emperor!), dark bandana & GIANT WHITE CRESCENT MUSTACHE!
  bones.neck.add(makePartMesh(createUpwardLatheGeo([[0, 0.098], [1, 0.088]], 0.13, 8), BRINE_MATS.skin, 'BRINE_NECK'));
  buildSculptedHeadParts(bones.head, BRINE_MATS.skin, BRINE_MATS.eyeGlow, 'BRINE', 0.92);

  const bandana = makePartMesh(new THREE.SphereGeometry(0.154, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), BRINE_MATS.bandana, 'BRINE_BANDANA');
  bandana.scale.set(1.04, 1.02, 1.14);
  bandana.position.set(0, 0.175, -0.016);
  bones.head.add(bandana);

  // Iconic giant gleaming white upward-curving Crescent Mustache
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const mCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.075, 0.155),
      new THREE.Vector3(sgn * 0.13, 0.075, 0.165),
      new THREE.Vector3(sgn * 0.25, 0.13, 0.14),
      new THREE.Vector3(sgn * 0.32, 0.23, 0.09)
    ]);
    const must = makePartMesh(new THREE.TubeGeometry(mCurve, 10, 0.042, 6, false), BRINE_MATS.mustache, `BRINE_MUSTACHE_${side}`);
    bones.head.add(must);
  }

  // Colossal muscular bare arms + heavy Iron Brawler Gauntlet (Right) + Gold-Stocked Sea Anchor (Left)
  const hugeUp = [[0, 0.112], [0.40, 0.124], [0.85, 0.094], [1, 0.082]];
  const hugeLo = [[0, 0.094], [0.35, 0.110], [0.80, 0.084], [1, 0.078]];
  bones.upper_arm_R.add(makePartMesh(createTaperedLimbGeo(hugeUp, 0.40, 9, 1.05, 1.10), BRINE_MATS.skin, 'BRINE_BICEP_R'));
  bones.forearm_R.add(makePartMesh(createTaperedLimbGeo(hugeLo, 0.36, 9, 1.08, 1.10), BRINE_MATS.skin, 'BRINE_FOREARM_R'));
  const fistR = makePartMesh(new THREE.DodecahedronGeometry(0.122, 0), BRINE_MATS.iron, 'BRINE_IRON_FIST_R');
  fistR.scale.set(1.06, 1.0, 1.16);
  fistR.position.set(0, -0.055, 0.035);
  bones.hand_R.add(fistR);
  const fistCuffR = makePartMesh(new THREE.CylinderGeometry(0.092, 0.102, 0.068, 8), BRINE_MATS.gold, 'BRINE_FIST_CUFF_R');
  fistCuffR.position.set(0, 0.015, 0.01);
  bones.hand_R.add(fistCuffR);
  const fistKnucklesR = makePartMesh(new THREE.BoxGeometry(0.155, 0.064, 0.072), BRINE_MATS.gold, 'BRINE_FIST_KNUCKLES_R');
  fistKnucklesR.position.set(0, -0.072, 0.118);
  bones.hand_R.add(fistKnucklesR);

  bones.upper_arm_L.add(makePartMesh(createTaperedLimbGeo(hugeUp, 0.40, 9, 1.05, 1.10), BRINE_MATS.skin, 'BRINE_BICEP_L'));
  bones.forearm_L.add(makePartMesh(createTaperedLimbGeo(hugeLo, 0.36, 9, 1.08, 1.10), BRINE_MATS.skin, 'BRINE_FOREARM_L'));
  bones.hand_L.add(makePartMesh(new THREE.DodecahedronGeometry(0.092, 0), BRINE_MATS.skin, 'BRINE_HAND_L'));

  // Heavy Iron Sea Anchor held in Left Hand (weapon_L)
  const shank = makePartMesh(new THREE.CylinderGeometry(0.034, 0.042, 0.98, 8), BRINE_MATS.iron, 'BRINE_ANCHOR_SHANK');
  shank.position.set(0, 0.25, 0);
  bones.weapon_L.add(shank);
  const stock = makePartMesh(new THREE.BoxGeometry(0.42, 0.06, 0.06), BRINE_MATS.gold, 'BRINE_ANCHOR_STOCK');
  stock.position.set(0, 0.62, 0);
  bones.weapon_L.add(stock);
  const flukeGeo = createExtrudedGeo([
    [-0.36, 0.14], [-0.26, -0.06], [0, -0.18], [0.26, -0.06], [0.36, 0.14],
    [0.24, 0.16], [0.16, 0.02], [0, -0.06], [-0.16, 0.02], [-0.24, 0.16]
  ], 0.050, 0.012);
  const flukes = makePartMesh(flukeGeo, BRINE_MATS.iron, 'BRINE_ANCHOR_FLUKES');
  flukes.position.set(0, -0.15, 0);
  bones.weapon_L.add(flukes);

  // Tall powerful dark pirate trousers & iron-capped sea boots
  const thickThigh = [[0, 0.136], [0.45, 0.128], [0.88, 0.104], [1, 0.098]];
  const thickCalf = [[0, 0.102], [0.35, 0.110], [0.82, 0.088], [1, 0.094]];
  for (const [side, th, ca, ft] of [['R', bones.thigh_R, bones.calf_R, bones.foot_R], ['L', bones.thigh_L, bones.calf_L, bones.foot_L]]) {
    th.add(makePartMesh(createTaperedLimbGeo(thickThigh, 0.54, 9, 1.06, 1.10), BRINE_MATS.pantsBlack, `BRINE_THIGH_${side}`));
    ca.add(makePartMesh(createTaperedLimbGeo(thickCalf, 0.54, 9, 1.06, 1.12), BRINE_MATS.pantsBlack, `BRINE_BOOT_SHAFT_${side}`));
    const boot = makePartMesh(new THREE.BoxGeometry(0.142, 0.096, 0.28), BRINE_MATS.iron, `BRINE_SEA_BOOT_${side}`);
    boot.position.set(0, -0.02, 0.07);
    ft.add(boot);
  }

  addSocket('ANCHOR_HEAD', bones.weapon_L, 0, -0.17, 0.04);
  addSocket('BRAWLER_FIST', bones.hand_R, 0, -0.06, 0.11);
  addSocket('SPYGLASS_HAND', bones.hand_R, 0, 0.04, 0.13);
  addSocket('HARPOON_HAND', bones.hand_L, 0, -0.04, 0.11);

  // Towering Emperor Corsair Stance
  bones.pelvis.rotation.y = -0.14;
  bones.spine.rotation.y = 0.08;
  bones.upper_arm_R.rotation.set(-0.44, 0.12, -0.30);
  bones.forearm_R.rotation.set(-0.74, 0, 0);
  bones.upper_arm_L.rotation.set(-0.26, -0.14, 0.34);
  bones.forearm_L.rotation.set(-0.58, 0, 0);
  bones.weapon_L.rotation.set(0.50, 0, 0.22);
  bones.thigh_L.rotation.set(-0.18, 0, 0.11);
  bones.calf_L.rotation.set(0.18, 0, 0);
  bones.thigh_R.rotation.set(0.18, 0, -0.11);
  bones.calf_R.rotation.set(0.16, 0, 0);

  captureRestPose(rig);
  return rig;
}

export function applyBrinebeardAttackPose3D(rig, atkId, fi) {
  const f = Math.max(0, Math.min(15, Math.round(fi)));
  let p = {};
  if (atkId === 'A01') {
    // True 3D Boss Sprite Power-Fist Uppercut:
    // F01..F05 (c > 0): Deep brawler crouch with enlarged 3D Iron Gauntlet fist cocked low by his right hip!
    // F06..F11 (s > 0): Explosive rising uppercut driving his right arm & expanded 3D sprite fist skyward above his head!
    const w = [0, 0.35, 0.72, 0.95, 1.0, 0.92, -0.78, -1.0, -0.98, -0.82, -0.52, -0.24, -0.08, 0, 0, 0][f];
    const c = Math.max(0, w), s = Math.max(0, -w);
    p = {
      lungeZ: -c * 0.22 + s * 0.44,
      liftY: -c * 0.26 + s * 0.22,
      pelvisYaw: -c * 0.48 + s * 0.58,
      spineYaw: -c * 0.56 + s * 0.68,
      spinePitch: c * 0.28 - s * 0.26,
      armRFwd: -c * 0.68 + s * 1.92,
      armROut: c * 0.38 - s * 0.22,
      elbowRBend: c * 0.45 + s * 0.62,
      armLFwd: c * 0.45 - s * 0.48,
      thighLFwd: c * 0.36 + s * 0.46,
      kneeLBend: c * 0.68 + s * 0.24,
      thighRFwd: c * 0.28 - s * 0.36,
      kneeRBend: c * 0.64 + s * 0.18,
      cloakFlow: s * 0.85
    };
  } else if (atkId === 'A02') {
    const hurl = [0, 0.32, 0.68, 0.95, 1.0, 0.85, -0.92, -1.0, -0.88, -0.40, 0.45, 0.75, 0.52, 0.25, 0.08, 0][f];
    const back = Math.max(0, hurl), fwd = Math.max(0, -hurl);
    p = { lungeZ: -back * 0.18 + fwd * 0.36, pelvisYaw: back * 0.48 - fwd * 0.52, spineYaw: back * 0.55 - fwd * 0.62, spinePitch: -back * 0.22 + fwd * 0.32, armLFwd: back * 1.55 + fwd * 1.15, armLOut: back * 0.45, weaponLPitch: -back * 0.55 + fwd * 1.10, armRFwd: -back * 0.25 + fwd * 0.32, thighRFwd: fwd * 0.42, kneeRBend: fwd * 0.38, cloakFlow: fwd * 0.65 };
  } else if (atkId === 'A03') {
    const st = [0, 0.35, 0.72, 0.96, 1.0, 0.80, -0.95, -1.0, -0.90, -0.68, -0.44, -0.22, -0.08, 0, 0, 0][f];
    const up = Math.max(0, st), slam = Math.max(0, -st);
    p = { liftY: up * 0.16 - slam * 0.24, lungeZ: slam * 0.20, spinePitch: -up * 0.20 + slam * 0.48, armRFwd: up * 1.65 + slam * 0.42, armROut: up * 0.48 + slam * 0.28, armLFwd: up * 1.55 + slam * 0.42, armLOut: up * 0.48 + slam * 0.28, thighRFwd: up * 0.48 + slam * 0.32, kneeRBend: up * 0.65 + slam * 0.52, kneeLBend: slam * 0.48, cloakFlow: slam * 0.58 };
  } else if (atkId === 'A04') {
    const spin = f >= 3 && f <= 14 ? 1.0 : 0.0;
    const pre = (f === 1 || f === 2) ? f * 0.45 : 0.0;
    const ang = ((f - 3) / 11) * Math.PI * 3.0;
    p = { liftY: -spin * 0.08, pelvisYaw: spin * Math.sin(ang) * 0.62 - pre * 0.30, spineYaw: spin * Math.cos(ang) * 0.72 - pre * 0.35, spinePitch: spin * 0.18, armLFwd: spin * 0.85 + pre * 0.70, armLOut: spin * 1.15 + pre * 0.35, weaponLPitch: spin * 1.25, armRFwd: spin * 0.55, armROut: spin * 0.65, kneeLBend: spin * 0.32, kneeRBend: spin * 0.32, cloakFlow: spin * 0.72 };
  } else if (atkId === 'A05') {
    const raise = [0, 0.35, 0.72, 0.96, 1.0, 1.0, 0.95, 0.82, 0.65, 0.45, 0.28, 0.14, 0, 0, 0, 0][f];
    const point = f >= 6 && f <= 11 ? 1.0 : 0.0;
    p = { liftY: raise * 0.08, spinePitch: -raise * 0.16 + point * 0.14, spineYaw: point * 0.32, armRFwd: raise * 1.85 - point * 0.65, armROut: raise * 0.28, elbowRBend: 0.10, armLFwd: -raise * 0.18, cloakFlow: raise * 0.38 };
  } else if (atkId === 'A06') {
    const w = [0, 0.35, 0.70, 0.95, 1.0, 0.92, -0.92, -1.0, -0.90, -0.68, -0.40, -0.20, -0.06, 0, 0, 0][f];
    const c = Math.max(0, w), s = Math.max(0, -w);
    p = { lungeZ: -c * 0.16 + s * 0.34, pelvisYaw: c * 0.46 - s * 0.52, spineYaw: c * 0.52 - s * 0.60, spinePitch: -c * 0.12 + s * 0.30, armLFwd: c * 0.95 + s * 1.35, armLOut: c * 0.55, elbowLBend: c * 0.72, armRFwd: c * 0.52 - s * 0.35, thighRFwd: s * 0.44, kneeRBend: s * 0.36, cloakFlow: s * 0.62 };
  } else {
    const gather = [0, 0.25, 0.50, 0.75, 0.92, 1.0, 1.0, 0.95, 0.85, 0.30, 0, 0, 0, 0, 0, 0][f];
    const heave = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.75, 1.0, 0.95, 0.75, 0.45, 0.18, 0][f];
    p = { lungeZ: -gather * 0.16 + heave * 0.38, liftY: -gather * 0.14 - heave * 0.08, spinePitch: -gather * 0.20 + heave * 0.42, armRFwd: gather * 0.72 + heave * 1.35, armROut: gather * 0.42 - heave * 0.18, elbowRBend: gather * 0.72, armLFwd: gather * 0.72 + heave * 1.35, armLOut: gather * 0.42 - heave * 0.18, elbowLBend: gather * 0.72, thighLFwd: heave * 0.44, kneeLBend: gather * 0.36 + heave * 0.42, kneeRBend: gather * 0.36, cloakFlow: heave * 0.80 };
  }
  applyAnatomicalPose(rig, p);

  // A01: Expand Brinebeard's actual 3D Iron Gauntlet sprite fist for the rising uppercut!
  if (rig.bones.hand_R) {
    if (atkId === 'A01') {
      const fScale = [1.0, 1.35, 1.65, 1.92, 2.10, 2.18, 2.30, 2.35, 2.25, 2.02, 1.72, 1.40, 1.16, 1.0, 1.0, 1.0][f];
      rig.bones.hand_R.scale.setScalar(fScale);
    } else {
      rig.bones.hand_R.scale.setScalar(1.0);
    }
  }

  // A02 & A04: Hide held 3D anchor in weapon_L whenever Brinebeard has thrown or is swinging it!
  if (rig.bones.weapon_L) {
    const anchorOutInA02 = (atkId === 'A02' && f >= 6 && f <= 13);
    const anchorOutInA04 = (atkId === 'A04' && f >= 3 && f <= 14);
    rig.bones.weapon_L.visible = !(anchorOutInA02 || anchorOutInA04);
  }
}

/* ============================================================================
 * 4. THE GRAND CONDUCTOR (BOSS #7 — TALL ARISTOCRATIC RESONANCE MAESTRO)
 * V3 WORD-CUE SCULPT CONTRACT (Roster_reference_sheet_c13de4ce.png Row 1 Col 4):
 *   - Proportion Lock: ~7.3 heads tall (~2.26m rail-slender aristocratic silhouette, 0.80 head scale) — ZERO dark blob!
 *   - Silhouette Cues: luminous royal-violet velvet tailcoat with crisp gold lapels & epaulets, gleaming
 *     golden waistcoat & cuffs, snow-white cravat & white gloved hands, sharp pale face with glowing golden
 *     eyes & swept dark-indigo hair, long slender split swallowtail coattails with gold filigree trim,
 *     long slender trousers & gold-trimmed boots, luminous ivory-gold conducting baton held gracefully high.
 * ============================================================================ */
const COND_MATS = {
  skin:       { baseHex: '#f0eaf4', shadowHex: '#a498b4', hiHex: '#ffffff', bank: 'skin' },
  eyeGold:    { baseHex: '#fde047', shadowHex: '#f59e0b', hiHex: '#ffffff', bank: 'glow', emissive: true },
  hairDark:   { baseHex: '#3c245c', shadowHex: '#1c1030', hiHex: '#7c52b0', accentHex: '#c084fc', bank: 'hair', detailPattern: 'hair_waves' },
  coatVelvet: { baseHex: '#7e3c9c', shadowHex: '#3c1650', hiHex: '#c074e6', accentHex: '#fde047', bank: 'cloth', detailPattern: 'filigree' },
  vestGold:   { baseHex: '#f59e0b', shadowHex: '#92400e', hiHex: '#fef08a', accentHex: '#ffffff', bank: 'gold', detailPattern: 'filigree' },
  shirtWhite: { baseHex: '#ffffff', shadowHex: '#cbd5e1', hiHex: '#ffffff', bank: 'cloth' },
  pantsPlum:  { baseHex: '#522c6c', shadowHex: '#241034', hiHex: '#8c54b4', bank: 'cloth', detailPattern: 'pleats' },
  batonGlow:  { baseHex: '#fef08a', shadowHex: '#f59e0b', hiHex: '#ffffff', bank: 'glow', emissive: true }
};

export function createConductor3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.17, spineH: 0.21, chestH: 0.23, neckY: 0.27,
    shoulderX: 0.198, shoulderY: 0.21, upperArmL: 0.36, forearmL: 0.34,
    hipX: 0.102, thighL: 0.57, calfL: 0.56
  });
  const { bones, addSocket } = rig;

  // Tailored gleaming gold waistcoat & seamless slender waist
  const hipVest = makePartMesh(
    createUpwardLatheGeo([[0, 0.132], [0.5, 0.118], [1, 0.128]], 0.27, 14, 1.04, 0.80),
    COND_MATS.vestGold, 'COND_WAISTCOAT'
  );
  hipVest.position.set(0, -0.05, 0);
  bones.pelvis.add(hipVest);

  const spineVest = makePartMesh(
    createUpwardLatheGeo([[0, 0.118], [0.4, 0.106], [1, 0.148]], 0.34, 14, 1.04, 0.82),
    COND_MATS.vestGold, 'COND_SPINE_WAISTCOAT'
  );
  spineVest.position.set(0, -0.08, 0.005);
  bones.spine.add(spineVest);

  // Royal-violet velvet tuxedo jacket with crisp white cravat & ornate gold lapels!
  const tuxChest = makePartMesh(
    createUpwardLatheGeo([[0, 0.128], [0.4, 0.168], [0.8, 0.188], [1, 0.120]], 0.34, 14, 1.08, 0.84),
    COND_MATS.coatVelvet, 'COND_TUXEDO_JACKET'
  );
  tuxChest.position.set(0, -0.03, 0.01);
  bones.chest.add(tuxChest);

  const cravat = makePartMesh(new THREE.BoxGeometry(0.088, 0.22, 0.055), COND_MATS.shirtWhite, 'COND_WHITE_CRAVAT');
  cravat.position.set(0, 0.175, 0.152);
  bones.chest.add(cravat);
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const lapel = makePartMesh(new THREE.BoxGeometry(0.048, 0.27, 0.055), COND_MATS.vestGold, `COND_GOLD_LAPEL_${side}`);
    lapel.position.set(sgn * 0.068, 0.16, 0.148);
    lapel.rotation.z = -sgn * 0.20;
    bones.chest.add(lapel);
  }

  // Ornate gold maestro shoulder epaulets
  for (const [sgn, side, clav] of [[-1, 'R', bones.clavicle_R], [1, 'L', bones.clavicle_L]]) {
    const ep = makePartMesh(new THREE.BoxGeometry(0.135, 0.048, 0.135), COND_MATS.vestGold, `COND_EPAULET_${side}`);
    ep.position.set(sgn * 0.108, 0.042, 0);
    clav.add(ep);
  }

  // Slender white collared neck, aristocratic pale head (0.80 scale => 7.3-head Maestro!), swept dark hair
  bones.neck.add(makePartMesh(createUpwardLatheGeo([[0, 0.056], [0.5, 0.048], [1, 0.052]], 0.14, 8), COND_MATS.shirtWhite, 'COND_COLLAR_NECK'));
  buildSculptedHeadParts(bones.head, COND_MATS.skin, COND_MATS.eyeGold, 'COND', 0.80);
  const hairDom = makePartMesh(new THREE.SphereGeometry(0.144, 10, 8), COND_MATS.hairDark, 'COND_HAIR_CROWN');
  hairDom.scale.set(1.02, 1.04, 1.16);
  hairDom.position.set(0, 0.158, -0.032);
  bones.head.add(hairDom);
  bones.hair_root.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.21 * (1 - v * 0.45), (v) => -0.03 - v * 0.20, () => 0, 0.30, 5, 4, 0.048),
    COND_MATS.hairDark, 'COND_HAIR_BACK_SWEEP'
  ));

  // Long slender velvet tuxedo sleeves, gleaming gold cuffs & snow-white conducting gloves
  const armUp = [[0, 0.058], [0.5, 0.052], [1, 0.046]];
  const armLo = [[0, 0.050], [0.5, 0.052], [0.85, 0.048], [1, 0.038]];
  bones.upper_arm_R.add(makePartMesh(createTaperedLimbGeo(armUp, 0.36, 9, 1.0, 1.05), COND_MATS.coatVelvet, 'COND_SLEEVE_UP_R'));
  bones.forearm_R.add(makePartMesh(createTaperedLimbGeo(armLo, 0.34, 9, 1.0, 1.05), COND_MATS.coatVelvet, 'COND_SLEEVE_LO_R'));
  const cuffR = makePartMesh(new THREE.CylinderGeometry(0.050, 0.054, 0.058, 8), COND_MATS.vestGold, 'COND_CUFF_R');
  cuffR.position.set(0, -0.31, 0);
  bones.forearm_R.add(cuffR);
  bones.hand_R.add(makePartMesh(new THREE.SphereGeometry(0.044, 7, 6), COND_MATS.shirtWhite, 'COND_GLOVE_R'));

  bones.upper_arm_L.add(makePartMesh(createTaperedLimbGeo(armUp, 0.36, 9, 1.0, 1.05), COND_MATS.coatVelvet, 'COND_SLEEVE_UP_L'));
  bones.forearm_L.add(makePartMesh(createTaperedLimbGeo(armLo, 0.34, 9, 1.0, 1.05), COND_MATS.coatVelvet, 'COND_SLEEVE_LO_L'));
  const cuffL = makePartMesh(new THREE.CylinderGeometry(0.050, 0.054, 0.058, 8), COND_MATS.vestGold, 'COND_CUFF_L');
  cuffL.position.set(0, -0.31, 0);
  bones.forearm_L.add(cuffL);
  bones.hand_L.add(makePartMesh(new THREE.SphereGeometry(0.044, 7, 6), COND_MATS.shirtWhite, 'COND_GLOVE_L'));

  // Luminous Golden Conducting Baton held gracefully high in Right Hand (weapon_R)
  const batonHandle = makePartMesh(new THREE.SphereGeometry(0.034, 7, 6), COND_MATS.vestGold, 'COND_BATON_HANDLE');
  bones.weapon_R.add(batonHandle);
  const batonShaft = makePartMesh(new THREE.CylinderGeometry(0.014, 0.022, 0.78, 7), COND_MATS.batonGlow, 'COND_BATON_SHAFT');
  batonShaft.position.set(0, 0.39, 0);
  bones.weapon_R.add(batonShaft);

  // Tall Slender Draped Velvet & Gold Swallowtail Coattails (sweeping gracefully down & back!)
  bones.skirt_back.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.28 + v * 0.30, (v) => -0.06 - v * 0.36, () => 0, 1.04, 7, 5, 0.072),
    COND_MATS.coatVelvet, 'COND_SWALLOWTAIL_BACK'
  ));
  bones.skirt_R.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.16 + v * 0.14, (v) => -0.03 - v * 0.22, (v) => -0.05 - v * 0.18, 0.96, 6, 4, 0.042),
    COND_MATS.coatVelvet, 'COND_COATTAIL_R'
  ));
  bones.skirt_L.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.16 + v * 0.14, (v) => -0.03 - v * 0.22, (v) => 0.05 + v * 0.18, 0.96, 6, 4, 0.042),
    COND_MATS.coatVelvet, 'COND_COATTAIL_L'
  ));

  // Long slender formal plum trousers & gold-trimmed dress boots
  const thighP = [[0, 0.080], [0.5, 0.068], [1, 0.052]];
  const calfP = [[0, 0.054], [0.35, 0.058], [0.85, 0.044], [1, 0.046]];
  for (const [side, th, ca, ft] of [['R', bones.thigh_R, bones.calf_R, bones.foot_R], ['L', bones.thigh_L, bones.calf_L, bones.foot_L]]) {
    th.add(makePartMesh(createTaperedLimbGeo(thighP, 0.57, 9, 1.0, 1.05), COND_MATS.pantsPlum, `COND_THIGH_${side}`));
    ca.add(makePartMesh(createTaperedLimbGeo(calfP, 0.56, 9, 1.0, 1.06), COND_MATS.pantsPlum, `COND_BOOT_LEG_${side}`));
    const boot = makePartMesh(new THREE.BoxGeometry(0.088, 0.072, 0.23), COND_MATS.vestGold, `COND_BOOT_${side}`);
    boot.position.set(0, -0.02, 0.06);
    ft.add(boot);
  }

  addSocket('BATON_TIP', bones.weapon_R, 0, 0.78, 0);
  addSocket('OPEN_PALM_L', bones.hand_L, 0, -0.04, 0.11);
  addSocket('MOUTH_CHANT', bones.head, 0, 0.075, 0.13);
  addSocket('INSTRUMENT_CORE', bones.chest, 0, 0.10, 0.20);

  // Expressive Aristocratic Maestro Conducting Stance
  bones.pelvis.rotation.y = 0.16;
  bones.spine.rotation.y = -0.10;
  bones.upper_arm_R.rotation.set(-1.32, 0.12, -0.40);
  bones.forearm_R.rotation.set(-0.54, 0, 0);
  bones.weapon_R.rotation.set(0.30, 0, -0.20);
  bones.upper_arm_L.rotation.set(-0.64, -0.16, 0.54);
  bones.forearm_L.rotation.set(-0.62, 0, 0);
  bones.thigh_L.rotation.set(-0.16, 0, 0.08);
  bones.calf_L.rotation.set(0.14, 0, 0);
  bones.thigh_R.rotation.set(0.16, 0, -0.08);
  bones.calf_R.rotation.set(0.14, 0, 0);

  captureRestPose(rig);
  return rig;
}

export function applyConductorAttackPose3D(rig, atkId, fi) {
  const f = Math.max(0, Math.min(15, Math.round(fi)));
  const beat4 = Math.sin((f / 15) * Math.PI * 4);
  let p = {};
  if (atkId === 'A01') {
    p = { spineYaw: beat4 * 0.36, spinePitch: Math.abs(beat4) * 0.18, armRFwd: 0.45 + beat4 * 0.68, armROut: 0.32 + Math.cos(f * 0.8) * 0.38, weaponRPitch: beat4 * 0.55, armLFwd: 0.35 - beat4 * 0.28, armLOut: 0.35, cloakFlow: Math.abs(beat4) * 0.36 };
  } else if (atkId === 'A02') {
    const fast = Math.sin(f * 1.45);
    p = { liftY: Math.abs(fast) * 0.10, spineYaw: fast * 0.54, spinePitch: 0.18 + Math.abs(fast) * 0.16, armRFwd: 0.55 + fast * 0.88, armROut: 0.45 + fast * 0.45, weaponRPitch: fast * 0.85, armLFwd: 0.55 - fast * 0.72, armLOut: 0.48, cloakFlow: 0.52 };
  } else if (atkId === 'A03') {
    const spread = [0, 0.25, 0.55, 0.85, 1.0, 0.92, -0.88, -1.0, -0.90, -0.68, -0.40, -0.20, 0, 0, 0, 0][f];
    const inW = Math.max(0, spread), outW = Math.max(0, -spread);
    p = { lungeZ: -inW * 0.10 + outW * 0.24, spinePitch: inW * 0.14 - outW * 0.12, armRFwd: inW * 0.65 + outW * 0.85, armROut: -inW * 0.35 + outW * 0.88, armLFwd: inW * 0.65 + outW * 0.85, armLOut: -inW * 0.35 + outW * 0.88, cloakFlow: outW * 0.55 };
  } else if (atkId === 'A04') {
    const howl = [0, 0.35, 0.72, 0.96, 1.0, 1.0, 0.95, 0.85, 0.65, 0.42, 0.22, 0.08, 0, 0, 0, 0][f];
    p = { liftY: howl * 0.14, spinePitch: -howl * 0.36, headPitch: -howl * 0.44, armRFwd: -howl * 0.35, armROut: howl * 1.18, armLFwd: -howl * 0.35, armLOut: howl * 1.18, skirtFlare: howl * 0.45, cloakFlow: howl * 0.62 };
  } else if (atkId === 'A05') {
    const pluck = Math.sin(f * 1.9);
    const active = f >= 1 && f <= 13 ? 1.0 : 0.0;
    p = { spinePitch: active * 0.24, spineYaw: pluck * 0.18 * active, armRFwd: active * (0.68 + pluck * 0.25), armROut: active * 0.18, elbowRBend: active * 0.72, armLFwd: active * (0.72 - pluck * 0.25), armLOut: active * 0.18, elbowLBend: active * 0.76, thighLFwd: active * 0.22, kneeLBend: active * 0.24 };
  } else if (atkId === 'A06') {
    const beat = Math.sin(f * 1.25);
    const active = f >= 1 && f <= 13 ? 1.0 : 0.0;
    p = { liftY: -Math.abs(beat) * 0.12 * active, spinePitch: active * 0.26, spineYaw: beat * 0.38 * active, armRFwd: active * (0.85 + beat * 0.85), elbowRBend: active * 0.42, armLFwd: active * (0.85 - beat * 0.85), elbowLBend: active * 0.42, kneeLBend: active * 0.28, kneeRBend: active * 0.28 };
  } else {
    const w = [0, 0.25, 0.50, 0.75, 0.92, 1.0, 1.0, 0.96, 0.60, -0.95, -1.0, -0.92, -0.70, -0.42, -0.18, 0][f];
    const c = Math.max(0, w), s = Math.max(0, -w);
    p = { lungeZ: -c * 0.18 + s * 0.38, pelvisYaw: -c * 0.48 + s * 0.58, spineYaw: -c * 0.55 + s * 0.68, spinePitch: -c * 0.24 + s * 0.36, armRFwd: c * 1.45 + s * 0.95, armROut: c * 0.42 - s * 0.22, weaponRPitch: -c * 0.75 + s * 1.35, armLFwd: c * 0.45 - s * 0.48, thighLFwd: s * 0.48, kneeLBend: s * 0.42, cloakFlow: s * 0.78 };
  }
  applyAnatomicalPose(rig, p);
}

/* ============================================================================
 * 5. QUEEN VESPA, SOVEREIGN OF THE HIVE (BOSS #8 — AMBER/GOLD/CREAM/OBSIDIAN ONLY!)
 * V3 WORD-CUE SCULPT CONTRACT (Roster_reference_sheet_c13de4ce.png Row 2 Col 4):
 *   - Proportion Lock: Regal, slender, hovering 3D Royal Hornet-Wasp Empress (ZERO green/blue!).
 *   - Silhouette Cues: delicate cream-gold faceted hornet head (0.86 scale) with gleaming crown crest &
 *     curving antennae, slender banded gold-obsidian thorax pinching to a true wasp-waist petiole,
 *     dramatic 6-segment black-and-bright-gold striped curved wasp abdomen sweeping back & down (-Z)
 *     so E/W side profiles scream 3D royal hornet, razor crimson-gold stinger, and 4 large translucent
 *     cream-white veined insectoid wings fanned in true 3D dihedral spread!
 * ============================================================================ */
const VESPA_MATS = {
  goldLight:  { baseHex: '#fef08a', shadowHex: '#ca8a04', hiHex: '#ffffff', bank: 'gold', detailPattern: 'filigree' },
  goldAmber:  { baseHex: '#f59e0b', shadowHex: '#92400e', hiHex: '#fef9c3', accentHex: '#ffffff', bank: 'chitin', detailPattern: 'filigree' },
  honeyBronze:{ baseHex: '#d97706', shadowHex: '#78350f', hiHex: '#fde047', bank: 'chitin' },
  obsidian:   { baseHex: '#382a1e', shadowHex: '#18120c', hiHex: '#745a40', bank: 'dark' },
  wingCream:  { baseHex: '#fffbeb', shadowHex: '#d4b468', hiHex: '#ffffff', accentHex: '#fef08a', bank: 'wing', detailPattern: 'pleats' },
  eyeCrimson: { baseHex: '#ef4444', shadowHex: '#991b1b', hiHex: '#fef08a', bank: 'glow', emissive: true },
  stingerRed: { baseHex: '#ef4444', shadowHex: '#7f1d1d', hiHex: '#fecaca', bank: 'metal' }
};

export function createVespa3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.06, spineH: 0.18, chestH: 0.25, neckY: 0.26,
    shoulderX: 0.22, shoulderY: 0.20, upperArmL: 0.30, forearmL: 0.28,
    hipX: 0.11, thighL: 0.36, calfL: 0.34
  });
  const { bones, addBone, addSocket } = rig;

  // Slender pinched wasp-waist petiole (connects thorax -> striped abdomen cleanly!)
  const petiole = makePartMesh(
    createUpwardLatheGeo([[0, 0.088], [0.45, 0.068], [1, 0.128]], 0.24, 12, 1.0, 0.96),
    VESPA_MATS.obsidian, 'VESPA_PETIOLE_WAIST'
  );
  petiole.position.set(0, -0.05, -0.02);
  bones.spine.add(petiole);

  // Sculpted armored golden-obsidian oval wasp thorax
  const thorax = makePartMesh(
    createUpwardLatheGeo([[0, 0.14], [0.35, 0.21], [0.74, 0.23], [1, 0.13]], 0.35, 14, 1.10, 1.12),
    VESPA_MATS.goldAmber, 'VESPA_THORAX_CORE'
  );
  thorax.position.set(0, -0.02, 0.03);
  bones.chest.add(thorax);

  for (let i = 0; i < 2; i++) {
    const band = makePartMesh(new THREE.TorusGeometry(0.205, 0.026, 6, 14), VESPA_MATS.obsidian, `VESPA_THORAX_BAND_${i}`);
    band.rotation.x = Math.PI * 0.5;
    band.position.set(0, 0.09 + i * 0.12, 0.03);
    bones.chest.add(band);
  }

  // Delicate Royal Hornet Head (0.86 scale) + Glowing Crimson Compound Eyes + Crown Crest & Antennae
  bones.neck.add(makePartMesh(createUpwardLatheGeo([[0, 0.062], [1, 0.054]], 0.10, 8), VESPA_MATS.obsidian, 'VESPA_NECK_CHITIN'));
  buildSculptedHeadParts(bones.head, VESPA_MATS.goldLight, VESPA_MATS.eyeCrimson, 'VESPA', 0.86);

  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const antCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sgn * 0.05, 0.22, 0.06),
      new THREE.Vector3(sgn * 0.14, 0.38, 0.14),
      new THREE.Vector3(sgn * 0.26, 0.42, 0.06)
    ]);
    bones.head.add(makePartMesh(new THREE.TubeGeometry(antCurve, 8, 0.018, 5, false), VESPA_MATS.obsidian, `VESPA_ANTENNA_${side}`));
    const horn = makePartMesh(new THREE.ConeGeometry(0.040, 0.22, 6), VESPA_MATS.goldAmber, `VESPA_CROWN_HORN_${side}`);
    horn.position.set(sgn * 0.088, 0.29, -0.01);
    horn.rotation.z = -sgn * 0.30;
    bones.head.add(horn);
  }
  const crownApex = makePartMesh(new THREE.ConeGeometry(0.052, 0.26, 6), VESPA_MATS.goldLight, 'VESPA_CROWN_CENTER');
  crownApex.position.set(0, 0.33, 0.02);
  bones.head.add(crownApex);

  // 4 LARGE SWEEPING IRIDESCENT CREAM-GOLD VEINED WINGS (true 3D dihedral spread for dramatic side profiles!)
  const upperWingGeo = createExtrudedGeo([
    [0, 0], [0.36, 0.30], [0.88, 0.40], [1.04, 0.22], [0.82, -0.06], [0.28, -0.10]
  ], 0.024, 0.005);
  const lowerWingGeo = createExtrudedGeo([
    [0, 0], [0.28, 0.04], [0.74, -0.10], [0.80, -0.28], [0.48, -0.36], [0.16, -0.18]
  ], 0.022, 0.004);

  const wing_UL = addBone('wing_UL', bones.chest, 0.13, 0.23, -0.12);
  wing_UL.add(makePartMesh(upperWingGeo, VESPA_MATS.wingCream, 'VESPA_WING_UPPER_L'));
  wing_UL.rotation.set(0.20, -0.58, 0.12);

  const wing_UR = addBone('wing_UR', bones.chest, -0.13, 0.23, -0.12);
  const uWingR = makePartMesh(upperWingGeo.clone(), VESPA_MATS.wingCream, 'VESPA_WING_UPPER_R');
  uWingR.scale.x = -1;
  wing_UR.add(uWingR);
  wing_UR.rotation.set(0.20, 0.58, -0.12);

  const wing_LL = addBone('wing_LL', bones.chest, 0.12, 0.11, -0.14);
  wing_LL.add(makePartMesh(lowerWingGeo, VESPA_MATS.goldLight, 'VESPA_WING_LOWER_L'));
  wing_LL.rotation.set(0.12, -0.50, -0.10);

  const wing_LR = addBone('wing_LR', bones.chest, -0.12, 0.11, -0.14);
  const lWingR = makePartMesh(lowerWingGeo.clone(), VESPA_MATS.goldLight, 'VESPA_WING_LOWER_R');
  lWingR.scale.x = -1;
  wing_LR.add(lWingR);
  wing_LR.rotation.set(0.12, 0.50, 0.10);

  // BOLDLY BANDED 6-SEGMENT GOLD & OBSIDIAN 3D CURVED WASP ABDOMEN (deep Z curve for unmistakable side form!)
  const abdomen = addBone('abdomen', bones.pelvis, 0, 0.04, -0.10);
  const segSpecs = [
    { y: -0.06, z: -0.10, r: 0.19, mat: VESPA_MATS.goldLight, id: 'VESPA_ABD_SEG_1' },
    { y: -0.20, z: -0.24, r: 0.25, mat: VESPA_MATS.obsidian,  id: 'VESPA_ABD_SEG_2' },
    { y: -0.36, z: -0.32, r: 0.24, mat: VESPA_MATS.goldAmber, id: 'VESPA_ABD_SEG_3' },
    { y: -0.52, z: -0.32, r: 0.20, mat: VESPA_MATS.obsidian,  id: 'VESPA_ABD_SEG_4' },
    { y: -0.66, z: -0.24, r: 0.15, mat: VESPA_MATS.goldLight, id: 'VESPA_ABD_SEG_5' },
    { y: -0.77, z: -0.14, r: 0.10, mat: VESPA_MATS.obsidian,  id: 'VESPA_ABD_SEG_6' }
  ];
  for (const s of segSpecs) {
    const seg = makePartMesh(new THREE.SphereGeometry(s.r, 12, 8), s.mat, s.id);
    seg.scale.set(1.04, 0.72, 1.24);
    seg.position.set(0, s.y, s.z);
    abdomen.add(seg);
  }

  // Retractable Razor Crimson-Gold Royal Stinger emerging from abdomen tip!
  const stinger = addBone('stinger', abdomen, 0, -0.84, -0.08);
  const stingerGeo = new THREE.ConeGeometry(0.050, 0.46, 6);
  stingerGeo.rotateX(Math.PI * 0.74);
  const stingerMesh = makePartMesh(stingerGeo, VESPA_MATS.stingerRed, 'VESPA_ROYAL_STINGER');
  stingerMesh.position.set(0, -0.08, 0.14);
  stinger.add(stingerMesh);

  // Slender Golden Chitin Arms & Hovering Insectoid Legs
  const cArmUp = [[0, 0.056], [0.5, 0.052], [1, 0.042]];
  const cArmLo = [[0, 0.048], [0.45, 0.058], [1, 0.036]];
  for (const [side, ua, fa, ha] of [
    ['R', bones.upper_arm_R, bones.forearm_R, bones.hand_R],
    ['L', bones.upper_arm_L, bones.forearm_L, bones.hand_L]
  ]) {
    ua.add(makePartMesh(createTaperedLimbGeo(cArmUp, 0.30, 8), VESPA_MATS.obsidian, `VESPA_CLAW_UP_${side}`));
    fa.add(makePartMesh(createTaperedLimbGeo(cArmLo, 0.28, 8), VESPA_MATS.goldAmber, `VESPA_CLAW_LO_${side}`));
    const claw = makePartMesh(new THREE.ConeGeometry(0.044, 0.17, 5), VESPA_MATS.goldLight, `VESPA_CLAW_HAND_${side}`);
    claw.rotation.x = Math.PI;
    claw.position.set(0, -0.055, 0.04);
    ha.add(claw);
  }
  const legUp = [[0, 0.062], [0.5, 0.054], [1, 0.042]];
  const legLo = [[0, 0.046], [0.5, 0.038], [1, 0.026]];
  for (const [side, th, ca] of [['R', bones.thigh_R, bones.calf_R], ['L', bones.thigh_L, bones.calf_L]]) {
    th.add(makePartMesh(createTaperedLimbGeo(legUp, 0.36, 8), VESPA_MATS.obsidian, `VESPA_LEG_UP_${side}`));
    ca.add(makePartMesh(createTaperedLimbGeo(legLo, 0.34, 8), VESPA_MATS.honeyBronze, `VESPA_LEG_LO_${side}`));
  }

  addSocket('STINGER_TIP', stinger, 0, -0.22, 0.30);
  addSocket('COMMAND_CLAW', bones.hand_R, 0, -0.10, 0.11);
  addSocket('CROWN_APEX', bones.head, 0, 0.44, 0.02);
  addSocket('ABDOMEN_SAC', abdomen, 0, -0.38, -0.28);

  // Regal Hovering Wasp Monarch Stance
  bones.pelvis.position.y = 1.12;
  bones.upper_arm_R.rotation.set(-0.62, 0.14, -0.38);
  bones.forearm_R.rotation.set(-0.78, 0, 0);
  bones.upper_arm_L.rotation.set(-0.52, -0.14, 0.38);
  bones.forearm_L.rotation.set(-0.72, 0, 0);
  bones.thigh_R.rotation.set(-0.30, 0, -0.16);
  bones.calf_R.rotation.set(0.64, 0, 0);
  bones.thigh_L.rotation.set(-0.22, 0, 0.16);
  bones.calf_L.rotation.set(0.58, 0, 0);

  captureRestPose(rig);
  return rig;
}

export function applyVespaAttackPose3D(rig, atkId, fi) {
  const f = Math.max(0, Math.min(15, Math.round(fi)));
  const flap = Math.sin(f * 1.8) * 0.38;
  let p = {};
  if (atkId === 'A01') {
    const cmd = [0, 0.35, 0.72, 0.96, 1.0, 0.95, 0.88, 0.78, 0.60, 0.40, 0.22, 0.08, 0, 0, 0, 0][f];
    p = { liftY: cmd * 0.14, spinePitch: -cmd * 0.18, armRFwd: cmd * 1.45, armROut: cmd * 0.48, armLFwd: cmd * 0.65, armLOut: cmd * 0.52, wingFlap: flap + cmd * 0.28, abdomenCurl: -cmd * 0.18 };
  } else if (atkId === 'A02') {
    const w = [0, 0.35, 0.72, 0.95, 1.0, 0.88, -0.94, -1.0, -0.92, -0.72, -0.45, -0.22, -0.06, 0, 0, 0][f];
    const c = Math.max(0, w), s = Math.max(0, -w);
    p = { lungeZ: -c * 0.22 + s * 0.46, liftY: c * 0.14 - s * 0.06, spinePitch: -c * 0.24 + s * 0.48, armRFwd: -c * 0.25 + s * 0.85, armROut: s * 0.48, armLFwd: -c * 0.25 + s * 0.85, armLOut: s * 0.48, wingFlap: flap * 1.4 - s * 0.35, abdomenCurl: -c * 0.32 + s * 0.88, stingerThrust: s * 0.36, stingerPitch: s * 0.42 };
  } else if (atkId === 'A03') {
    const snap = [0, 0.30, 0.68, 0.96, 1.0, 0.80, -0.92, -1.0, -0.82, -0.52, -0.24, -0.08, 0, 0, 0, 0][f];
    const c = Math.max(0, snap), s = Math.max(0, -snap);
    p = { lungeZ: -c * 0.14 + s * 0.22, spinePitch: -c * 0.28 + s * 0.32, armRFwd: c * 0.42 - s * 0.30, armROut: 0.45, armLFwd: c * 0.42 - s * 0.30, armLOut: 0.45, wingFlap: flap, abdomenCurl: -c * 0.42 + s * 0.95, stingerThrust: s * 0.28 };
  } else if (atkId === 'A04') {
    const fl = [0, 0.35, 0.72, 0.96, 1.0, 1.0, 0.95, 0.85, 0.68, 0.45, 0.24, 0.08, 0, 0, 0, 0][f];
    p = { liftY: fl * 0.18, spinePitch: -fl * 0.14, armRFwd: fl * 0.45, armROut: fl * 1.15, armLFwd: fl * 0.45, armLOut: fl * 1.15, wingFlap: flap + fl * 0.48, abdomenCurl: fl * 0.22 };
  } else if (atkId === 'A05') {
    const sync = Math.sin((f - 1) * 0.85) * (f >= 1 && f <= 13 ? 1 : 0);
    p = { lungeZ: Math.max(0, sync) * 0.24, liftY: sync * 0.12, spinePitch: Math.max(0, sync) * 0.30, armRFwd: 0.65 + sync * 0.55, armLFwd: 0.65 + sync * 0.55, wingFlap: flap * 1.3, abdomenCurl: 0.45 + sync * 0.42 };
  } else if (atkId === 'A06') {
    const dart = ((f >= 2 && f <= 4) || (f >= 6 && f <= 8) || (f >= 10 && f <= 12)) ? 1.0 : -0.35;
    p = { lungeZ: dart * 0.42, spinePitch: dart * 0.46, armRFwd: dart * 0.85, armROut: 0.55, armLFwd: dart * 0.85, armLOut: 0.55, wingFlap: -dart * 0.45 + flap, abdomenCurl: dart * 0.86, stingerThrust: Math.max(0, dart) * 0.32 };
  } else {
    const coil = [0, 0.25, 0.52, 0.78, 0.94, 1.0, 1.0, 1.0, 0.92, 0.35, 0, 0, 0, 0, 0, 0][f];
    const chg = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.72, 1.0, 1.0, 0.85, 0.52, 0.22, 0][f];
    p = { lungeZ: -coil * 0.24 + chg * 0.56, liftY: coil * 0.22 - chg * 0.08, spinePitch: -coil * 0.32 + chg * 0.62, armRFwd: -coil * 0.32 + chg * 1.15, armROut: coil * 0.72 - chg * 0.25, armLFwd: -coil * 0.32 + chg * 1.15, armLOut: coil * 0.72 - chg * 0.25, wingFlap: coil * 0.52 - chg * 0.62 + flap, abdomenCurl: -coil * 0.42 + chg * 1.05, stingerThrust: chg * 0.46, stingerPitch: chg * 0.48 };
  }
  applyAnatomicalPose(rig, p);
}

export const BATCH1_3D_REGISTRY = {
  isoka:      { createRig: createIsoka3DRig,      applyPose: applyIsokaAttackPose3D,      camSpec: { target: [0.0, 1.22, 0.0], halfHeight: 1.38, elevationDeg: 13 }, atkTargetY: 1.32, ohkCrimsonFrames: [6, 7, 8, 9, 10, 11, 12] },
  ronin:      { createRig: createRonin3DRig,      applyPose: applyRoninAttackPose3D,      camSpec: { target: [0.0, 1.22, 0.0], halfHeight: 1.38, elevationDeg: 13 }, atkTargetY: 1.32, ohkCrimsonFrames: [] },
  brinebeard: { createRig: createBrinebeard3DRig, applyPose: applyBrinebeardAttackPose3D, camSpec: { target: [0.0, 1.21, 0.0], halfHeight: 1.42, elevationDeg: 13 }, atkTargetY: 1.36, ohkCrimsonFrames: [] },
  conductor:  { createRig: createConductor3DRig,  applyPose: applyConductorAttackPose3D,  camSpec: { target: [0.0, 1.20, 0.0], halfHeight: 1.38, elevationDeg: 13 }, atkTargetY: 1.34, ohkCrimsonFrames: [] },
  vespa:      { createRig: createVespa3DRig,      applyPose: applyVespaAttackPose3D,      camSpec: { target: [0.0, 1.12, 0.0], halfHeight: 1.36, elevationDeg: 14 }, atkTargetY: 1.22, ohkCrimsonFrames: [6, 7, 8, 9, 10, 11, 12] }
};
