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
} from '../../kizuna_3d_skeletal_engine.mjs';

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

  // Full unified fiery crimson-magenta pompadour coiffure (continuous sweep from nape -> temples -> elevated crown -> tall crest spikes)
  const backHairCap = makePartMesh(
    new THREE.SphereGeometry(0.136, 12, 10, Math.PI * 0.86, Math.PI * 1.28, 0, Math.PI * 0.96),
    ISOKA_MATS.hairCrimson,
    'ISOKA_HAIR_BACK_CAP'
  );
  backHairCap.scale.set(1.12, 1.30, 1.28);
  backHairCap.position.set(0, 0.145, -0.024);
  bones.head.add(backHairCap);

  // Elevated swept-up pompadour crown volume bridging face hairline straight into rear ridge (zero step-down shelf!)
  const crownHairCap = makePartMesh(
    new THREE.SphereGeometry(0.148, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.58),
    ISOKA_MATS.hairCrimson,
    'ISOKA_HAIR_CROWN_CAP'
  );
  crownHairCap.scale.set(1.06, 1.48, 1.38);
  crownHairCap.rotation.x = -0.26;
  crownHairCap.position.set(0, 0.205, -0.032);
  bones.head.add(crownHairCap);

  // Swept-up side temple locks merging cheeks/temples seamlessly upward into the raised pompadour wall
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const sideGeo = new THREE.ConeGeometry(0.064, 0.30, 6);
    sideGeo.rotateX(-Math.PI * 0.24);
    const sideLock = makePartMesh(sideGeo, ISOKA_MATS.hairCrimson, `ISOKA_HAIR_TEMPLE_${side}`);
    sideLock.position.set(sgn * 0.108, 0.215, -0.025);
    sideLock.rotation.z = -sgn * 0.42;
    bones.head.add(sideLock);
  }

  // Front crest spikes (tall lifted silhouette) + mid-crown & occipital bridging spikes for one continuous flowing mane
  for (let i = 0; i < 5; i++) {
    const u = (i - 2) * 0.058;
    const spikeGeo = new THREE.ConeGeometry(0.072 - Math.abs(i - 2) * 0.008, 0.40 - Math.abs(i - 2) * 0.032, 6);
    spikeGeo.rotateX(-Math.PI * 0.19);
    const sp = makePartMesh(spikeGeo, ISOKA_MATS.hairCrimson, i < 2 ? 'ISOKA_HAIR_SPIKE_R' : (i > 2 ? 'ISOKA_HAIR_SPIKE_L' : 'ISOKA_HAIR_CREST'));
    sp.position.set(u + 0.022, 0.295 + (2 - Math.abs(i - 2)) * 0.026, -0.042);
    sp.rotation.z = -u * 1.25 - 0.14;
    bones.head.add(sp);

    // Mid-crown overlapping bridge spikes sloping cleanly back off the front crest
    const midGeo = new THREE.ConeGeometry(0.070 - Math.abs(i - 2) * 0.008, 0.36 - Math.abs(i - 2) * 0.028, 6);
    midGeo.rotateX(-Math.PI * 0.28);
    const midSp = makePartMesh(midGeo, ISOKA_MATS.hairCrimson, 'ISOKA_HAIR_MID_CREST');
    midSp.position.set(u * 0.92 + 0.015, 0.258 + (2 - Math.abs(i - 2)) * 0.020, -0.105);
    midSp.rotation.z = -u * 1.05 - 0.10;
    bones.head.add(midSp);
  }

  // Rear occipital crest & nape taper flowing up into the mid-crown so side/back views form a single unified sweep
  for (let i = 0; i < 3; i++) {
    const u = (i - 1) * 0.068;
    const rearGeo = new THREE.ConeGeometry(0.074, 0.32, 6);
    rearGeo.rotateX(-Math.PI * 0.38);
    const rearSp = makePartMesh(rearGeo, ISOKA_MATS.hairCrimson, 'ISOKA_HAIR_REAR_CREST');
    rearSp.position.set(u, 0.205, -0.155);
    rearSp.rotation.z = -u * 0.85;
    bones.head.add(rearSp);

    const napeGeo = new THREE.ConeGeometry(0.062, 0.24, 6);
    napeGeo.rotateX(Math.PI * 0.78);
    const napeSp = makePartMesh(napeGeo, ISOKA_MATS.hairCrimson, 'ISOKA_HAIR_NAPE_BACK');
    napeSp.position.set(u, 0.095, -0.152);
    napeSp.rotation.z = u * 0.95;
    bones.head.add(napeSp);
  }
  const sweepBack = makePartMesh(
    createCurvedPanelGeo((v) => 0.28 * (1 - v * 0.56), (v) => -0.02 - v * 0.24, (v) => 0.05 + v * 0.12, 0.30, 6, 4, 0.055),
    ISOKA_MATS.hairCrimson, 'ISOKA_HAIR_SWEEP_BACK'
  );
  sweepBack.position.set(0, 0.09, -0.03);
  bones.hair_root.add(sweepBack);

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
  addSocket('WEAPON_TIP_R', bones.weapon_R, 0, 0.18, 0.06);
  addSocket('CARD_FAN_L', bones.weapon_L, 0, 0.14, 0.06);
  addSocket('EYES_BROW', bones.head, 0, 0.13, 0.14);
  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);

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

  // Structured masculine kimono sleeves tapering into tight cobalt-wrapped warrior forearms + solid joint spheres (zero gaps at any angle!)
  const sleeveUp = [[0, 0.102], [0.48, 0.114], [1, 0.096]];
  const forearmWrap = [[0, 0.076], [0.45, 0.068], [0.85, 0.052], [1, 0.044]];
  const rShoulderSphere = makePartMesh(new THREE.SphereGeometry(0.096, 8, 6), RONIN_MATS.kimonoWhite, 'RONIN_SLEEVE_UP_R');
  rShoulderSphere.position.set(0, 0.01, 0);
  bones.upper_arm_R.add(rShoulderSphere);
  bones.upper_arm_R.add(makePartMesh(createTaperedLimbGeo(sleeveUp, 0.36, 9, 1.06, 1.12), RONIN_MATS.kimonoWhite, 'RONIN_SLEEVE_UP_R'));
  const rElbowSphere = makePartMesh(new THREE.SphereGeometry(0.078, 8, 6), RONIN_MATS.kimonoWhite, 'RONIN_SLEEVE_UP_R');
  rElbowSphere.position.set(0, 0.0, 0);
  bones.forearm_R.add(rElbowSphere);
  bones.forearm_R.add(makePartMesh(createTaperedLimbGeo(forearmWrap, 0.33, 9, 1.04, 1.08), RONIN_MATS.obiNavy, 'RONIN_WRISTWRAP_R'));
  bones.hand_R.add(makePartMesh(new THREE.SphereGeometry(0.052, 7, 6), RONIN_MATS.skin, 'RONIN_HAND_R'));

  const lShoulderSphere = makePartMesh(new THREE.SphereGeometry(0.096, 8, 6), RONIN_MATS.kimonoWhite, 'RONIN_SLEEVE_UP_L');
  lShoulderSphere.position.set(0, 0.01, 0);
  bones.upper_arm_L.add(lShoulderSphere);
  bones.upper_arm_L.add(makePartMesh(createTaperedLimbGeo(sleeveUp, 0.36, 9, 1.06, 1.12), RONIN_MATS.kimonoWhite, 'RONIN_SLEEVE_UP_L'));
  const lElbowSphere = makePartMesh(new THREE.SphereGeometry(0.078, 8, 6), RONIN_MATS.kimonoWhite, 'RONIN_SLEEVE_UP_L');
  lElbowSphere.position.set(0, 0.0, 0);
  bones.forearm_L.add(lElbowSphere);
  bones.forearm_L.add(makePartMesh(createTaperedLimbGeo(forearmWrap, 0.33, 9, 1.04, 1.08), RONIN_MATS.obiNavy, 'RONIN_WRISTWRAP_L'));
  bones.hand_L.add(makePartMesh(new THREE.SphereGeometry(0.052, 7, 6), RONIN_MATS.skin, 'RONIN_HAND_L'));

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

  // Note: 2D canvas drawRoninYumiBowAndArrow renders the authentic full-height upright Yumi bow on A07;
  // keep 3D yumiBow mesh hidden so it never bakes as a rotated horizontal brown stick!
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
  addSocket('WEAPON_TIP_R', bones.weapon_R, 0.11, 1.66, 0);
  addSocket('KATANA_HILT', bones.weapon_R, 0.0, 0.12, 0);
  addSocket('THROW_HAND', bones.hand_L, 0, -0.04, 0.11);
  addSocket('BOW_GRIP', bones.hand_L, 0, -0.04, 0.09);
  addSocket('BOW_NOCK', bones.hand_R, 0, -0.04, 0.09);
  addSocket('SCABBARD_MOUTH', bones.pelvis, 0.19, 0.14, 0.16);
  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);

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
    // True Horizontal Iaijutsu Quick-Draw (Horizon Cut):
    // F01..F05 Windup (no damage): deep low samurai crouch with right hand gripping katana low at left hip scabbard.
    // F06..F09 Active Horizontal Sweep (damage ON): uncoils forward & whips katana horizontally at chest height far beyond silhouette!
    // F10..F15 Recovery (no damage): crisp horizontal zanshin follow-through hold, then returns cleanly to neutral guard.
    const wind = [0, 0.32, 0.66, 0.88, 0.98, 1.00, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0][f];
    const lunge = [0, -0.08, -0.14, -0.18, -0.20, -0.18, 0.08, 0.14, 0.16, 0.14, 0.12, 0.08, 0.05, 0.02, 0, 0][f];
    const pitch = [0, 0.14, 0.24, 0.34, 0.38, 0.40, 0.22, 0.18, 0.16, 0.16, 0.14, 0.10, 0.06, 0.02, 0, 0][f];
    const yaw   = [0, -0.22, -0.40, -0.52, -0.58, -0.56, 0.08, 0.34, 0.48, 0.56, 0.52, 0.38, 0.22, 0.10, 0.03, 0][f];
    const crouch = [0, 0.10, 0.20, 0.28, 0.32, 0.32, 0.18, 0.14, 0.14, 0.14, 0.12, 0.08, 0.05, 0.02, 0, 0][f];
    p = {
      lungeZ: lunge,
      liftY: -crouch,
      pelvisYaw: yaw * 0.72,
      spineYaw: yaw,
      spinePitch: pitch,
      armLFwd: wind * 0.42 - Math.max(0, lunge) * 0.65,
      armLOut: wind * 0.24 + Math.max(0, lunge) * 0.52,
      elbowLBend: wind * 0.95 + 0.30,
      thighLFwd: wind * 0.32 + Math.max(0, lunge) * 1.35,
      kneeLBend: crouch * 2.3 + Math.max(0, lunge) * 0.8,
      thighRFwd: -wind * 0.20 - Math.max(0, lunge) * 1.05,
      kneeRBend: crouch * 2.1,
      cloakFlow: Math.max(0, lunge) * 1.9
    };
  } else if (atkId === 'A02') {
    // Jump-and-Downswing Wind-Slash Cleave (F01..F05 jump & overhead chamber -> F06..F09 forward-reaching downswing cleave -> F10..F15 recovery)
    const c = [0, 0.35, 0.70, 0.95, 1.0, 0.92, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0][f];
    const s = [0, 0, 0, 0, 0, 0, 0.75, 1.0, 0.96, 0.85, 0.62, 0.38, 0.18, 0.06, 0, 0][f];
    p = {
      lungeZ: -c * 0.12 + s * 0.16,
      liftY: -s * 0.14,
      pelvisYaw: -c * 0.35 + s * 0.34,
      spineYaw: -c * 0.44 + s * 0.44,
      spinePitch: -c * 0.18 + s * 0.30,
      armLFwd: c * 0.45 - s * 0.35,
      thighLFwd: s * 0.48,
      kneeLBend: s * 0.44,
      thighRFwd: -s * 0.38,
      cloakFlow: s * 0.65
    };
  } else if (atkId === 'A03') {
    // Triple Jump-Slash Cleaves (3 forward-reaching downswings at F03, F06, F09!)
    const isSlam = (f === 3 || f === 6 || f === 9);
    const isFollow = (f === 4 || f === 7 || f === 10);
    const active = f >= 1 && f <= 12 ? 1 : 0;
    const s = isSlam ? 1.0 : (isFollow ? 0.65 : 0.25 * active);
    p = {
      lungeZ: s * 0.16,
      liftY: isSlam ? -0.14 : (active ? 0.04 : 0),
      spineYaw: isSlam ? 0.44 : (active ? -0.36 : 0),
      pelvisYaw: isSlam ? 0.32 : (active ? -0.26 : 0),
      spinePitch: isSlam ? 0.32 : (active ? -0.14 : 0),
      armLFwd: active * 0.35,
      thighLFwd: s * 0.42,
      kneeLBend: s * 0.38,
      cloakFlow: s * 0.58
    };
  } else if (atkId === 'A04') {
    const w = [0, 0.35, 0.72, 0.96, 1.0, 0.88, -0.88, -1.0, -0.90, -0.68, -0.40, -0.20, -0.06, 0, 0, 0][f];
    const c = Math.max(0, w), s = Math.max(0, -w);
    p = { lungeZ: -c * 0.12 + s * 0.26, pelvisYaw: c * 0.42 - s * 0.48, spineYaw: c * 0.48 - s * 0.56, spinePitch: s * 0.22, armLFwd: -c * 0.35 + s * 1.15, armLOut: c * 0.68 - s * 0.16, elbowLBend: c * 0.55, armRFwd: -0.25, weaponRPitch: -0.35, thighRFwd: s * 0.38, kneeRBend: s * 0.32, cloakFlow: s * 0.42 };
  } else if (atkId === 'A05') {
    // Omnislash: 3 target-following forward-reaching katana downswing combos (F02..F04, F06..F08, F10..F12)!
    const isStrike = ((f >= 2 && f <= 4) || (f >= 6 && f <= 8) || (f >= 10 && f <= 12));
    const isSecond = (f >= 6 && f <= 8);
    const burst = isStrike ? 1.0 : ((f === 1 || f === 5 || f === 9) ? 0.25 : 0.0);
    const dirSgn = isSecond ? -1 : 1;
    p = {
      lungeZ: isStrike ? 0.16 : -burst * 0.12,
      liftY: -burst * 0.14,
      spineYaw: isStrike ? (dirSgn * 0.44) : (-dirSgn * burst * 0.38),
      pelvisYaw: isStrike ? (dirSgn * 0.32) : (-dirSgn * burst * 0.28),
      spinePitch: isStrike ? 0.28 : -burst * 0.12,
      thighLFwd: burst * 0.50,
      kneeLBend: burst * 0.48,
      thighRFwd: -burst * 0.38,
      cloakFlow: burst * 0.82
    };
  } else if (atkId === 'A06') {
    // A06 Caltrop Scatter Throw:
    // F01..F04: Deep low crouch reaching down/back into left waist pouch (underhand scoop)
    // F05..F08: Explosive upward-forward torso uncoil & wide high-arc scatter fling
    // F09..F10: Wide release follow-through hold while caltrops soar & land
    // F11..F15: Smooth return to neutral samurai guard
    const scoop = [0, 0.35, 0.72, 0.96, 1.00, 0.25, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0][f];
    const fling = [0, 0.00, 0.00, 0.00, 0.00, 0.62, 0.96, 1.00, 0.92, 0.76, 0.56, 0.36, 0.20, 0.08, 0.02, 0][f];
    p = {
      liftY: -scoop * 0.22 + fling * 0.06,
      lungeZ: -scoop * 0.10 + fling * 0.16,
      pelvisYaw: scoop * 0.34 - fling * 0.42,
      spineYaw: scoop * 0.46 - fling * 0.56,
      spinePitch: scoop * 0.28 - fling * 0.16,
      thighLFwd: scoop * 0.26 + fling * 0.44,
      kneeLBend: scoop * 0.68 + fling * 0.28,
      thighRFwd: -scoop * 0.24 - fling * 0.32,
      kneeRBend: scoop * 0.60 + fling * 0.18,
      cloakFlow: scoop * 0.18 + fling * 0.78
    };
  } else {
    // A07: Authentic Physical Kyudo Bow Draw!
    // F01..F02: Sheathe katana at left hip while pivoting side-on.
    // F03..F09: Left bow arm locks straight ahead toward target (+Z) while right draw hand pulls smoothly back across chest to cheek/shoulder!
    // F10..F12: Crisp Kyudo release follow-through (zanshin) as right arm snaps back/open!
    // F13..F15: Smooth return to neutral samurai stance.
    const stance = [0, 0.35, 0.72, 0.96, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 0.92, 0.72, 0.42, 0.16, 0][f];
    const rel = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.92, 1.0, 0.85, 0.50, 0.18, 0][f];
    p = {
      liftY: -stance * 0.06,
      lungeZ: -stance * 0.06 + rel * 0.10,
      pelvisYaw: stance * -0.78,
      spineYaw: stance * -0.34,
      headYaw: stance * 1.04,
      headPitch: stance * -0.04,
      thighLFwd: 0.34 * stance,
      kneeLBend: 0.30 * stance,
      thighRFwd: -0.28 * stance,
      kneeRBend: 0.24 * stance,
      cloakFlow: rel * 0.65
    };
  }
  applyAnatomicalPose(rig, p);

  const b = rig.bones;
  // Helper: orient Ronin's connected right arm + katana around the hand/grip pivot (weapon_R)
  // so bladeWorldPitch (rad) maps cleanly:
  //   -0.65 rad = chambered high/back overhead (windup)
  //   +0.55 rad = high-forward start of downswing
  //   +1.45 rad = horizontal straight forward (+Z) reaching far beyond silhouette at chest height
  //   +2.05 rad = low-forward downswing cut through target
  //   +2.42 rad = low follow-through finish
  const setKatanaPivotPose = (armRx, armRy, armRz, elbowRx, bladeWorldPitch, bladeRollZ = 0.06, bladeYawY = 0.0) => {
    const torsoRx = (b.pelvis.rotation.x || 0) + (b.spine.rotation.x || 0) + (b.chest.rotation.x || 0);
    const torsoRy = (b.pelvis.rotation.y || 0) + (b.spine.rotation.y || 0) + (b.chest.rotation.y || 0);
    // Align the striking shoulder plane straight along the forward target axis (+Z) even during dynamic hip/torso twist
    b.clavicle_R.rotation.y = -torsoRy * 0.88;
    b.upper_arm_R.rotation.set(armRx, armRy, armRz);
    b.forearm_R.rotation.set(elbowRx, 0, 0);
    const parentPitch = torsoRx + armRx + elbowRx;
    b.weapon_R.rotation.set(bladeWorldPitch - parentPitch, bladeYawY, bladeRollZ);
  };

  if (b.weapon_R && b.upper_arm_R && b.forearm_R && b.hand_R && b.clavicle_R) {
    // Keep original katana proportions & 100% solid connected arm joints (zero detached segments!)
    b.clavicle_R.rotation.y = 0;
    if (b.clavicle_L) b.clavicle_L.rotation.y = 0;
    b.weapon_R.scale.set(1, 1, 1);
    b.upper_arm_R.scale.set(1, 1, 1);
    b.forearm_R.scale.set(1, 1, 1);

    if (atkId === 'A07' && f >= 1 && f <= 14) {
      if (f <= 2) {
        // F01..F02: Actively sheathing katana smoothly toward left hip scabbard
        b.weapon_R.visible = true;
        const sh = f / 2;
        setKatanaPivotPose(-0.48 * sh, 0.42 * sh, 0.34 * sh, -0.96 * sh, -1.45 * sh, 0.25);
        b.upper_arm_L.rotation.set(-0.45 * sh, -0.22, 0.26);
        b.forearm_L.rotation.set(-0.68 * sh, 0, 0);
      } else {
        // F03..F14: Katana safely sheathed; authentic physical two-hand Kyudo bow draw & release!
        b.weapon_R.visible = false;
        const torsoRy = (b.pelvis.rotation.y || 0) + (b.spine.rotation.y || 0) + (b.chest.rotation.y || 0);
        // Align left bow shoulder straight down the +Z aim axis so left hand holds the upright Yumi bow far in front of Ronin!
        if (b.clavicle_L) b.clavicle_L.rotation.y = -torsoRy * 0.92;
        const bowHold = (f <= 12) ? 1.0 : Math.max(0.2, 1 - (f - 12) / 3);
        b.upper_arm_L.rotation.set(-1.54 * bowHold, 0.04, 0.08 * bowHold);
        b.forearm_L.rotation.set(-0.08 * bowHold, 0, 0);
        b.weapon_L.rotation.set(1.48, 0, 0);

        // Right drawing arm (BOW_NOCK):
        // F03 -> reaches forward toward the bowstring right near left hand (drawT = 0.06)
        // F04..F09 -> pulls smoothly straight back along the aim line past chest & cheek (drawT = 0.24 -> 1.00!)
        // F10..F12 -> snaps backward & wide in crisp Kyudo release follow-through (zanshin!)
        // F13..F14 -> relaxes smoothly back toward neutral
        b.clavicle_R.rotation.y = -torsoRy * 0.85;
        if (f <= 9) {
          const drawKey = [
            // [armRx, armRy, armRz, elbowRx] — hand_R starts right next to bow grip at F03 & pulls smoothly straight BACK to F09!
            [-1.50,  0.14,  0.22, -0.10], // F03: Right hand reaches forward right onto the bowstring by left grip!
            [-1.36,  0.28, -0.08, -0.34], // F04: Drawing string back off the bow
            [-1.20,  0.44, -0.40, -0.58], // F05: Pulling steadily across chest
            [-1.02,  0.60, -0.72, -0.76], // F06: Mid-draw tension building
            [-0.86,  0.74, -0.98, -0.84], // F07: Deep draw approaching cheek
            [-0.72,  0.86, -1.16, -0.78], // F08: Pulling past cheek toward ear
            [-0.60,  0.94, -1.28, -0.66]  // F09: FULL KYUDO DRAW past cheek/shoulder!
          ][f - 3];
          b.upper_arm_R.rotation.set(drawKey[0], drawKey[1], drawKey[2]);
          b.forearm_R.rotation.set(drawKey[3], 0, 0);
        } else if (f <= 12) {
          // F10..F12: Release recoil! Right arm snaps straight open & back behind right shoulder!
          const recKey = [
            [-0.48,  0.96, -1.44, -0.18], // F10: Instant string release snap-back!
            [-0.44,  0.88, -1.50, -0.12], // F11: Crisp Kyudo zanshin hold!
            [-0.54,  0.68, -1.22, -0.28]  // F12: Holding follow-through
          ][f - 10];
          b.upper_arm_R.rotation.set(recKey[0], recKey[1], recKey[2]);
          b.forearm_R.rotation.set(recKey[3], 0, 0);
        } else {
          // F13..F14: Settling smoothly back to neutral guard
          const settle = (f === 13) ? 0.55 : 0.22;
          b.upper_arm_R.rotation.set(-0.72, 0.35 * settle, -0.58 * settle);
          b.forearm_R.rotation.set(-0.66, 0, 0);
        }
      }
    } else if (atkId === 'A01') {
      // A01 Iaijutsu Horizon Cut:
      // F01..F05 Windup (NO damage): low hip crouch with right hand gripping katana horizontally low at left hip scabbard.
      // F06..F09 Active Horizontal Quick-Draw Sweep (damage ON): rapid chest-high level horizontal sweep far past silhouette!
      // F10..F15 Recovery (NO damage): horizontal zanshin follow-through pause, then returns cleanly to guard.
      b.weapon_R.visible = true;
      const setIaiHorizontalPose = (sweepAzY, armRx, armRz, elbowRx, bladeWorldPitch, bladeRollZ = 0.0) => {
        const torsoRx = (b.pelvis.rotation.x || 0) + (b.spine.rotation.x || 0) + (b.chest.rotation.x || 0);
        const torsoRy = (b.pelvis.rotation.y || 0) + (b.spine.rotation.y || 0) + (b.chest.rotation.y || 0);
        // Place arm + blade plane at exact world azimuth sweepAzY (0 = dead ahead +Z, + = left hip, - = right follow-through)
        b.clavicle_R.rotation.y = sweepAzY - torsoRy;
        b.upper_arm_R.rotation.set(armRx, 0, armRz);
        b.forearm_R.rotation.set(elbowRx, 0, 0);
        const parentPitch = torsoRx + armRx + elbowRx;
        b.weapon_R.rotation.set(bladeWorldPitch - parentPitch, 0, bladeRollZ);
      };
      const key = [
        // [sweepAzY, armRx, armRz, elbowRx, bladeWorldPitch, bladeRollZ]
        [ 0.00, -0.76, -0.26, -0.80, -0.90,  0.44], // F00 Neutral
        [ 0.42, -0.58,  0.18, -0.82, -1.25,  0.22], // F01 Windup: dropping to hip grip
        [ 0.64, -0.44,  0.34, -0.92, -1.52,  0.12], // F02 Windup: hand reaching left scabbard
        [ 0.78, -0.36,  0.42, -0.98, -1.68,  0.06], // F03 Windup: deep low iai crouch at hip
        [ 0.84, -0.34,  0.45, -1.02, -1.72,  0.04], // F04 Windup: coiled horizontal hip hold
        [ 0.86, -0.34,  0.46, -1.02, -1.74,  0.04], // F05 Windup: taut pre-draw tension at hip
        [ 0.56, -1.22,  0.16, -0.18,  1.72,  0.08], // F06 HORIZONTAL SWEEP 1: lightning quick-draw out at chest height!
        [ 0.14, -1.52,  0.02, -0.05,  1.56,  0.02], // F07 HORIZONTAL SWEEP 2: full chest-high horizontal reach into target!
        [-0.26, -1.50, -0.06, -0.05,  1.48, -0.04], // F08 HORIZONTAL SWEEP 3: level horizontal cleave across chest plane!
        [-0.68, -1.38, -0.14, -0.10,  1.38, -0.08], // F09 HORIZONTAL SWEEP 4: wide horizontal zanshin finish!
        [-0.72, -1.32, -0.16, -0.14,  1.36, -0.08], // F10 Recovery: crisp zanshin hold
        [-0.56, -1.16, -0.18, -0.28,  1.10,  0.04], // F11 Recovery: relaxing sweep
        [-0.36, -1.00, -0.20, -0.46,  0.55,  0.16], // F12 Recovery: returning toward guard
        [-0.18, -0.88, -0.22, -0.62, -0.10,  0.28], // F13 Recovery
        [-0.06, -0.80, -0.24, -0.74, -0.58,  0.38], // F14 Recovery
        [ 0.00, -0.76, -0.26, -0.80, -0.90,  0.44]  // F15 Neutral
      ][f];
      if (f > 0 && f < 15) {
        setIaiHorizontalPose(key[0], key[1], key[2], key[3], key[4], key[5]);
      }
    } else if (atkId === 'A02') {
      // A02 Single Jump-Slash Wind-Wave: F01..F05 overhead chamber -> F06..F09 forward downswing cleave!
      b.weapon_R.visible = true;
      const key = [
        [-0.76, 0.22, -0.26, -0.80, -0.90, 0.44],
        [-1.55, 0.16, -0.18, -0.70, -0.35, 0.28],
        [-2.10, 0.12, -0.22, -0.58, -0.55, 0.18],
        [-2.48, 0.08, -0.26, -0.50, -0.72, 0.12],
        [-2.58, 0.06, -0.28, -0.46, -0.80, 0.10],
        [-2.42, 0.06, -0.22, -0.36, -0.50, 0.08],
        [-1.95, 0.02, -0.04, -0.12,  0.72, 0.05], // F06 Downswing launch
        [-1.48, 0.02,  0.04, -0.06,  1.52, 0.04], // F07 Peak horizontal forward cleave
        [-1.12, 0.04,  0.08, -0.08,  2.05, 0.06], // F08 Low-forward cleave
        [-0.90, 0.06,  0.10, -0.12,  2.36, 0.10], // F09 Low finish
        [-0.86, 0.10,  0.06, -0.24,  2.05, 0.16],
        [-0.82, 0.14, -0.04, -0.40,  1.30, 0.24],
        [-0.78, 0.18, -0.14, -0.56,  0.40, 0.34],
        [-0.76, 0.20, -0.22, -0.70, -0.35, 0.40],
        [-0.76, 0.22, -0.26, -0.80, -0.90, 0.44],
        [-0.76, 0.22, -0.26, -0.80, -0.90, 0.44]
      ][f];
      if (f > 0 && f < 14) {
        setKatanaPivotPose(key[0], key[1], key[2], key[3], key[4], key[5]);
      }
    } else if (atkId === 'A03') {
      // A03 Triple Jump-Slash: 3 fast overhead-to-forward downswings on F03, F06, F09!
      b.weapon_R.visible = true;
      const key = [
        [-0.76, 0.22, -0.26, -0.80, -0.90,  0.44], // F00 Neutral
        [-2.20, 0.12, -0.24, -0.54, -0.58,  0.16], // F01 Jump 1 up
        [-2.55, 0.08, -0.28, -0.46, -0.78,  0.10], // F02 Jump 1 apex chamber
        [-1.46, 0.02,  0.04, -0.06,  1.54,  0.04], // F03 SLAM 1 forward cleave!
        [-1.08, 0.04,  0.10, -0.10,  2.14,  0.08], // F04 Follow 1 / start Jump 2
        [-2.55, 0.08, -0.28, -0.46, -0.78, -0.12], // F05 Jump 2 apex chamber
        [-1.46, 0.02, -0.04, -0.06,  1.54, -0.04], // F06 SLAM 2 forward cleave!
        [-1.08, 0.04, -0.08, -0.10,  2.14, -0.08], // F07 Follow 2 / start Jump 3
        [-2.62, 0.06, -0.30, -0.44, -0.84,  0.08], // F08 Jump 3 apex chamber (Crimson finisher!)
        [-1.44, 0.02,  0.04, -0.05,  1.58,  0.04], // F09 SLAM 3 CRIMSON forward cleave!
        [-1.02, 0.04,  0.10, -0.10,  2.26,  0.08], // F10 Crimson follow-through
        [-0.86, 0.10,  0.04, -0.26,  1.80,  0.16], // F11 Recovery
        [-0.80, 0.16, -0.10, -0.48,  0.75,  0.28], // F12 Recovery
        [-0.78, 0.20, -0.20, -0.68, -0.25,  0.38], // F13 Recovery
        [-0.76, 0.22, -0.26, -0.80, -0.90,  0.44],
        [-0.76, 0.22, -0.26, -0.80, -0.90,  0.44]
      ][f];
      if (f > 0 && f < 14) {
        setKatanaPivotPose(key[0], key[1], key[2], key[3], key[4], key[5]);
      }
    } else if (atkId === 'A05') {
      // A05 Omnislash: 3 chained target-following forward-reaching katana downswings!
      // Slash 1 (F02..F04): Diagonal right-to-left downswing (\)
      // Slash 2 (F06..F08): Reverse diagonal cross-downswing (/)
      // Slash 3 (F10..F12): Full-extension forward cleave finisher (—)
      b.weapon_R.visible = true;
      const key = [
        // [armRx, armRy, armRz, elbowRx, bladeWorldPitch, bladeRollZ, bladeYawY]
        [-0.76,  0.22, -0.26, -0.80, -0.90,  0.44,  0.00], // F00 Neutral
        [-2.46,  0.12, -0.28, -0.50, -0.72,  0.24,  0.00], // F01 Windup chamber (NO dmg)
        [-2.02,  0.08, -0.16, -0.14,  0.62,  0.22,  0.14], // F02 SLASH 1 start
        [-1.52,  0.02,  0.06, -0.06,  1.48,  0.14, -0.06], // F03 SLASH 1 peak forward cleave!
        [-1.04,  0.04,  0.22, -0.08,  2.22,  0.18, -0.22], // F04 SLASH 1 low finish
        [-2.38, -0.12,  0.26, -0.46, -0.62, -0.28,  0.00], // F05 Poise chamber 2 (NO dmg)
        [-1.98, -0.08,  0.18, -0.14,  0.66, -0.22, -0.14], // F06 SLASH 2 start
        [-1.52,  0.00, -0.06, -0.06,  1.50, -0.14,  0.06], // F07 SLASH 2 peak forward cleave!
        [-1.06,  0.02, -0.20, -0.08,  2.18, -0.18,  0.22], // F08 SLASH 2 low finish
        [-2.56,  0.10, -0.26, -0.48, -0.78,  0.10,  0.00], // F09 Poise chamber 3 (NO dmg)
        [-2.04,  0.04, -0.08, -0.14,  0.58,  0.06,  0.06], // F10 SLASH 3 start
        [-1.54,  0.02,  0.04, -0.05,  1.46,  0.04,  0.00], // F11 SLASH 3 full-reach peak finisher!
        [-0.96,  0.04,  0.12, -0.08,  2.34,  0.08, -0.06], // F12 SLASH 3 low finish
        [-0.86,  0.12,  0.02, -0.32,  1.65,  0.20,  0.00], // F13 Recovery (NO dmg)
        [-0.78,  0.18, -0.16, -0.60,  0.25,  0.34,  0.00], // F14 Recovery (NO dmg)
        [-0.76,  0.22, -0.26, -0.80, -0.90,  0.44,  0.00]  // F15 Neutral
      ][f];
      if (f > 0 && f < 15) {
        setKatanaPivotPose(key[0], key[1], key[2], key[3], key[4], key[5], key[6]);
      }
    } else if (atkId === 'A06') {
      // A06 Caltrop Scatter: explicit left throwing-arm pouch scoop -> high-arc wide scatter toss,
      // while right katana braces cleanly behind/right so the throwing arm & THROW_HAND read unmistakably!
      b.weapon_R.visible = true;
      const keyL = [
        // [armLx, armLy, armLz, elbowLx, clavLy]
        [-0.66, -0.32,  0.22, -0.88,  0.00], // F00 Neutral
        [-0.12, -0.26,  0.24, -0.92, -0.06], // F01 Reaching down toward waist pouch
        [ 0.28, -0.22,  0.28, -0.98, -0.10], // F02 Deep pouch scoop
        [ 0.46, -0.20,  0.30, -1.04, -0.14], // F03 Scooping handful of caltrops low at hip
        [ 0.52, -0.18,  0.32, -1.06, -0.16], // F04 Coiled low pouch hold pre-fling
        [-0.96, -0.10,  0.38, -0.34,  0.18], // F05 Explosive underhand upward-forward launch!
        [-1.92, -0.18,  0.64, -0.14,  0.28], // F06 High-arc skyward scatter toss!
        [-2.28, -0.26,  0.84, -0.08,  0.32], // F07 Peak wide high-arc open-hand release!
        [-2.06, -0.36,  0.96, -0.12,  0.28], // F08 Wide horizontal scatter follow-through
        [-1.72, -0.36,  0.82, -0.24,  0.20], // F09 Follow-through hold
        [-1.38, -0.34,  0.62, -0.42,  0.12], // F10 Settling from throw
        [-1.08, -0.34,  0.44, -0.60,  0.06], // F11 Recovery
        [-0.86, -0.33,  0.32, -0.74,  0.02], // F12 Recovery
        [-0.74, -0.32,  0.26, -0.82,  0.00], // F13 Recovery
        [-0.68, -0.32,  0.23, -0.86,  0.00], // F14 Recovery
        [-0.66, -0.32,  0.22, -0.88,  0.00]  // F15 Neutral
      ][f];
      if (f > 0 && f < 15) {
        if (b.clavicle_L) b.clavicle_L.rotation.y = keyL[4];
        b.upper_arm_L.rotation.set(keyL[0], keyL[1], keyL[2]);
        b.forearm_L.rotation.set(keyL[3], 0, 0);
        // Brace katana low & back-right so it balances the throw and never blocks THROW_HAND
        const brace = [0, 0.25, 0.55, 0.78, 0.85, 0.95, 1.00, 1.00, 0.92, 0.78, 0.58, 0.38, 0.22, 0.10, 0.04, 0][f];
        setKatanaPivotPose(-0.48 + brace * 0.32, 0.26 + brace * 0.24, -0.30 - brace * 0.22, -0.68 + brace * 0.24, -0.88 - brace * 0.42, 0.44);
      }
    } else {
      b.weapon_R.visible = true;
    }
  }
  // Always keep the 3D yumiBow mesh hidden so it never renders as a rotated brown stick (2D drawRoninYumiBowAndArrow draws the upright Yumi bow)
  if (rig.yumiBow) {
    rig.yumiBow.visible = false;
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

  // Colossal muscular bare arms + overlapping deltoid & elbow joint spheres (100% solid arm continuity!) + heavy Iron Brawler Gauntlet (Right)
  const hugeUp = [[0, 0.112], [0.40, 0.124], [0.85, 0.094], [1, 0.088]];
  const hugeLo = [[0, 0.098], [0.35, 0.110], [0.80, 0.088], [1, 0.082]];
  const deltoidR = makePartMesh(new THREE.SphereGeometry(0.118, 9, 7), BRINE_MATS.skin, 'BRINE_BICEP_R');
  deltoidR.position.set(0, 0.01, 0);
  bones.upper_arm_R.add(deltoidR);
  bones.upper_arm_R.add(makePartMesh(createTaperedLimbGeo(hugeUp, 0.40, 9, 1.05, 1.10), BRINE_MATS.skin, 'BRINE_BICEP_R'));
  const elbowR = makePartMesh(new THREE.SphereGeometry(0.102, 9, 7), BRINE_MATS.skin, 'BRINE_FOREARM_R');
  elbowR.position.set(0, 0.0, 0);
  bones.forearm_R.add(elbowR);
  bones.forearm_R.add(makePartMesh(createTaperedLimbGeo(hugeLo, 0.36, 9, 1.08, 1.10), BRINE_MATS.skin, 'BRINE_FOREARM_R'));
  const wristR = makePartMesh(new THREE.SphereGeometry(0.090, 8, 6), BRINE_MATS.skin, 'BRINE_FOREARM_R');
  wristR.position.set(0, 0.01, 0);
  bones.hand_R.add(wristR);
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

  const deltoidL = makePartMesh(new THREE.SphereGeometry(0.118, 9, 7), BRINE_MATS.skin, 'BRINE_BICEP_L');
  deltoidL.position.set(0, 0.01, 0);
  bones.upper_arm_L.add(deltoidL);
  bones.upper_arm_L.add(makePartMesh(createTaperedLimbGeo(hugeUp, 0.40, 9, 1.05, 1.10), BRINE_MATS.skin, 'BRINE_BICEP_L'));
  const elbowL = makePartMesh(new THREE.SphereGeometry(0.102, 9, 7), BRINE_MATS.skin, 'BRINE_FOREARM_L');
  elbowL.position.set(0, 0.0, 0);
  bones.forearm_L.add(elbowL);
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
  addSocket('WEAPON_TIP_L', bones.weapon_L, 0, -0.17, 0.04);
  addSocket('BRAWLER_FIST', bones.hand_R, 0, -0.06, 0.11);
  addSocket('WEAPON_TIP_R', bones.hand_R, 0, -0.06, 0.11);
  addSocket('SPYGLASS_HAND', bones.hand_R, 0, 0.04, 0.13);
  addSocket('HARPOON_HAND', bones.hand_L, 0, -0.04, 0.11);
  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);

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
    // F06..F11 (s > 0): Explosive forward-rising uppercut driving his connected muscular right arm & expanded 3D sprite fist far in front of his body!
    const w = [0, 0.35, 0.72, 0.95, 1.0, 0.92, -0.78, -1.0, -0.98, -0.82, -0.52, -0.24, -0.08, 0, 0, 0][f];
    const c = Math.max(0, w), s = Math.max(0, -w);
    p = {
      lungeZ: -c * 0.22 + s * 0.24,
      liftY: -c * 0.26 + s * 0.14,
      pelvisYaw: -c * 0.48 + s * 0.44,
      spineYaw: -c * 0.56 + s * 0.54,
      spinePitch: c * 0.28 + s * 0.26,
      armRFwd: -c * 0.68 + s * 1.48,
      armROut: c * 0.38 - s * 0.18,
      elbowRBend: c * 0.45 + s * 0.24,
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

  const b = rig.bones;
  // A01: Connected Far-Reaching 3D Power-Fist Uppercut!
  // Keeps every right-arm joint locked at its exact anatomical parent-child pivot (ZERO gaps or detached hand!)
  // while stretching bicep & forearm cleanly along the bone chain so his massive iron gauntlet drives far beyond his silhouette (+Z ~ 1.85m..2.05m)!
  if (b.hand_R && b.upper_arm_R && b.forearm_R && b.clavicle_R) {
    b.clavicle_R.rotation.y = 0;
    b.upper_arm_R.scale.set(1, 1, 1);
    b.forearm_R.scale.set(1, 1, 1);
    b.hand_R.scale.set(1, 1, 1);
    if (atkId === 'A01') {
      const fScale = [1.0, 1.20, 1.40, 1.58, 1.72, 1.80, 1.98, 2.15, 2.18, 2.04, 1.80, 1.48, 1.22, 1.06, 1.0, 1.0][f];
      if (f >= 1 && f <= 5) {
        // Low coiled brawler crouch: big fist cocked back & down by his right hip (windup, NO damage!)
        const c = f / 5;
        b.upper_arm_R.rotation.set(0.32 * c, 0.18 * c, -0.34 * c);
        b.forearm_R.rotation.set(-0.95 * c, 0, 0);
        b.hand_R.scale.setScalar(fScale);
      } else if (f >= 6 && f <= 11) {
        // Active Forward-Rising Uppercut (F06..F10 damage ON, F11 decelerating):
        // Counter-rotate clavicle yaw against torso torque so the connected iron fist drives STRAIGHT forward (+Z)
        // far beyond Brinebeard's body silhouette while inverse-scaling hand_R Y keeps the gauntlet chunky!
        const torsoRy = (b.pelvis.rotation.y || 0) + (b.spine.rotation.y || 0) + (b.chest.rotation.y || 0);
        b.clavicle_R.rotation.y = -torsoRy * 0.85;
        const key = [
          // [bicepY, forearmY, armRx, armRy, armRz, elbowRx]
          [1.62, 1.16, -1.26, 0.02,  0.02, -0.24], // F06 Low forward drive into target!
          [1.76, 1.20, -1.58, 0.02,  0.04, -0.12], // F07 MAX horizontal forward reach past silhouette!
          [1.72, 1.18, -1.86, 0.02,  0.06, -0.20], // F08 Explosive rising uppercut upward surge!
          [1.62, 1.14, -2.08, 0.02,  0.06, -0.28], // F09 Uppercut high apex!
          [1.44, 1.08, -2.14, 0.04,  0.04, -0.36], // F10 High follow-through
          [1.18, 1.02, -1.65, 0.06, -0.06, -0.48]  // F11 Retracting back toward stance
        ][f - 6];
        const [bY, fY, armRx, armRy, armRz, elbowRx] = key;
        b.upper_arm_R.scale.set(1.12, bY, 1.12);
        b.forearm_R.scale.set(1.04, fY, 1.04);
        b.upper_arm_R.rotation.set(armRx, armRy, armRz);
        b.forearm_R.rotation.set(elbowRx, 0, 0);
        // Counter-scale parent Y stretch so the giant iron gauntlet retains solid chunky proportions
        const totalArmY = bY * fY;
        const totalArmXZ = 1.12 * 1.04;
        b.hand_R.scale.set(fScale / totalArmXZ, fScale / totalArmY, fScale / totalArmXZ);
      } else {
        b.hand_R.scale.setScalar(fScale);
      }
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
 * 4. THE GRAND CONDUCTOR (BOSS #7 — SAD PHANTOM HALF-MASK · LONG BLONDE HAIR · JOJO ROYAL-VIOLET CAPE & CONDUCTOR'S SUIT)
 * REDESIGN CONTRACT:
 *   - Face & Mask: Warm pale visage with sculpted sad ivory Phantom of the Opera half-mask over the
 *     right upper face & cheek (downturned melancholic brow + tear contour), leaving his left cheek &
 *     luminous golden-amber eye visible.
 *   - Hair: Long, dramatic flowing golden-blonde hair — sweeping bangs, cascading full back mane, and a
 *     signature long golden lock draped forward over his left shoulder.
 *   - Suit: Tailored midnight-navy conductor's swallowtail tuxedo suit with crisp white pleated cravat
 *     shirtfront, burnished gold buttons/cuffs/lapel piping, and crisp ivory conductor's gloves.
 *   - Cape: Big JoJo-style high-collar flared cape in deep royal violet with bold gold trim, broad
 *     structured shoulder-mantle wings, gold clasp chain, and wide billowing silhouette that flares in attacks!
 *   - Pipeline-Baked 3D Instruments Dynamically Manifested & Played Per Attack:
 *       * Neutral / A01 / A02 / A07 (F00..F07): Ivory & Burnished-Gold Maestro Baton
 *       * A03: Gleaming Silver-Gold Transverse Concert Flute held horizontally at lips with two-hand fingering!
 *       * A05: Floating Dark-Lacquer Ebony 7-String Wuxia Chinese Guqin with jade/gold bridges & taut silk strings!
 *       * A06: Twin Hovering Royal-Violet & Gold-Rimmed Taiko War Drums + Dual Gold-Tipped Drumsticks!
 * ============================================================================ */
const COND_MATS = {
  skinPale:      { baseHex: '#f5d6be', shadowHex: '#b88264', hiHex: '#fff4ea', bank: 'skin' },
  maskIvory:     { baseHex: '#f8fafc', shadowHex: '#cbd5e1', hiHex: '#ffffff', bank: 'armor' },
  maskTear:      { baseHex: '#6366f1', shadowHex: '#312e81', hiHex: '#c7d2fe', bank: 'glow', emissive: true },
  eyeGold:       { baseHex: '#fde047', shadowHex: '#ca8a04', hiHex: '#ffffff', bank: 'glow', emissive: true },
  hairBlonde:    { baseHex: '#facc15', shadowHex: '#a16207', hiHex: '#fef9c3', accentHex: '#fffbeb', bank: 'hair', detailPattern: 'hair_waves' },
  capeViolet:    { baseHex: '#6d28d9', shadowHex: '#2e1065', hiHex: '#a78bfa', accentHex: '#eab308', bank: 'cloth', detailPattern: 'pleats' },
  capeLining:    { baseHex: '#31105c', shadowHex: '#15062b', hiHex: '#5b21b6', bank: 'cloth' },
  goldTrim:      { baseHex: '#eab308', shadowHex: '#92400e', hiHex: '#fef08a', bank: 'gold' },
  suitNavy:      { baseHex: '#1e293b', shadowHex: '#0b1120', hiHex: '#475569', bank: 'cloth', detailPattern: 'pleats' },
  shirtIvory:    { baseHex: '#f8fafc', shadowHex: '#cbd5e1', hiHex: '#ffffff', bank: 'cloth' },
  gloveIvory:    { baseHex: '#f8fafc', shadowHex: '#94a3b8', hiHex: '#ffffff', bank: 'cloth' },
  pantsNavy:     { baseHex: '#172033', shadowHex: '#090e1a', hiHex: '#3b4a66', bank: 'cloth', detailPattern: 'pleats' },
  batonIvory:    { baseHex: '#f8fafc', shadowHex: '#94a3b8', hiHex: '#ffffff', bank: 'metal' },
  fluteSilver:   { baseHex: '#e2e8f0', shadowHex: '#64748b', hiHex: '#ffffff', bank: 'metal' },
  guqinLacquer:  { baseHex: '#3b1d2e', shadowHex: '#1a0a14', hiHex: '#7c3f60', bank: 'wood' },
  guqinString:   { baseHex: '#fef08a', shadowHex: '#c4b5fd', hiHex: '#ffffff', bank: 'glow', emissive: true },
  drumLacquer:   { baseHex: '#4c1d95', shadowHex: '#1e0b3d', hiHex: '#8b5cf6', bank: 'cloth' },
  drumHead:      { baseHex: '#fef3c7', shadowHex: '#d4b483', hiHex: '#ffffff', bank: 'cloth' }
};

export function createConductor3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.18, spineH: 0.22, chestH: 0.24, neckY: 0.28,
    shoulderX: 0.225, shoulderY: 0.22, upperArmL: 0.36, forearmL: 0.34,
    hipX: 0.104, thighL: 0.58, calfL: 0.56
  });
  const { bones, addBone, addSocket } = rig;

  // 1. Tailored Midnight-Navy Conductor's Suit Torso, Crisp Ivory Pleated Shirtfront & Burnished Gold Sash/Buttons
  const hipSuit = makePartMesh(
    createUpwardLatheGeo([[0, 0.132], [0.5, 0.116], [1, 0.128]], 0.28, 14, 1.04, 0.82),
    COND_MATS.suitNavy, 'COND_SUIT_WAIST'
  );
  hipSuit.position.set(0, -0.05, 0);
  bones.pelvis.add(hipSuit);

  const goldBelt = makePartMesh(
    createUpwardLatheGeo([[0, 0.130], [0.5, 0.124], [1, 0.130]], 0.064, 14, 1.07, 0.86),
    COND_MATS.goldTrim, 'COND_GOLD_WAIST_TRIM'
  );
  goldBelt.position.set(0, 0.03, 0.006);
  bones.pelvis.add(goldBelt);

  const spineSuit = makePartMesh(
    createUpwardLatheGeo([[0, 0.120], [0.45, 0.116], [1, 0.158]], 0.35, 14, 1.06, 0.84),
    COND_MATS.suitNavy, 'COND_SUIT_TORSO_LOWER'
  );
  spineSuit.position.set(0, -0.08, 0.008);
  bones.spine.add(spineSuit);

  // Tailored Conductor's Tuxedo Jacket Chest
  const suitChest = makePartMesh(
    createUpwardLatheGeo([[0, 0.138], [0.44, 0.184], [0.86, 0.212], [1, 0.132]], 0.37, 14, 1.14, 0.88),
    COND_MATS.suitNavy, 'COND_SUIT_CHEST'
  );
  suitChest.position.set(0, -0.03, -0.006);
  bones.chest.add(suitChest);

  // Crisp White Pleated Shirtfront & Opera Cravat V-Placket
  const shirtFront = makePartMesh(new THREE.BoxGeometry(0.112, 0.30, 0.068), COND_MATS.shirtIvory, 'COND_SHIRT_FRONT');
  shirtFront.position.set(0, 0.13, 0.146);
  bones.chest.add(shirtFront);

  // Sculpted Opera Cravat Tie + Burnished Gold Jewel Clasp
  const cravatKnot = makePartMesh(new THREE.BoxGeometry(0.072, 0.14, 0.045), COND_MATS.capeViolet, 'COND_ROYAL_CRAVAT');
  cravatKnot.position.set(0, 0.185, 0.168);
  bones.chest.add(cravatKnot);
  const throatBrooch = makePartMesh(new THREE.OctahedronGeometry(0.036, 0), COND_MATS.goldTrim, 'COND_GOLD_BROOCH');
  throatBrooch.position.set(0, 0.238, 0.188);
  bones.chest.add(throatBrooch);

  // Crisp Gold-Edged Tuxedo Lapels & Double-Breasted Conductor's Suit Buttons
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const lapel = makePartMesh(new THREE.BoxGeometry(0.070, 0.31, 0.052), COND_MATS.suitNavy, `COND_SUIT_LAPEL_${side}`);
    lapel.position.set(sgn * 0.086, 0.156, 0.156);
    lapel.rotation.z = -sgn * 0.17;
    bones.chest.add(lapel);
    const lapelGold = makePartMesh(new THREE.BoxGeometry(0.018, 0.31, 0.056), COND_MATS.goldTrim, `COND_LAPEL_GOLD_${side}`);
    lapelGold.position.set(sgn * 0.054, 0.156, 0.162);
    lapelGold.rotation.z = -sgn * 0.17;
    bones.chest.add(lapelGold);
    for (let bi = 0; bi < 3; bi++) {
      const btn = makePartMesh(new THREE.SphereGeometry(0.016, 6, 5), COND_MATS.goldTrim, `COND_SUIT_BTN_${side}_${bi}`);
      btn.position.set(sgn * 0.078, 0.03 + bi * 0.068, 0.172);
      bones.chest.add(btn);
    }
  }

  // 2. BIG JOJO-STYLE HIGH-COLLAR FLARED ROYAL-VIOLET CAPE WITH GOLD TRIM & DRAMATIC SHOULDER MANTLE!
  // Towering flared JoJo high collar rising cleanly behind & beside his long golden hair and sad Phantom mask
  const jojoCollarOuter = makePartMesh(
    createCurvedPanelGeo((v) => 0.32 + v * 0.28, (v) => -0.04 - v * 0.14, () => 0, 0.42, 9, 5, 0.046),
    COND_MATS.capeViolet, 'COND_JOJO_HIGH_COLLAR'
  );
  jojoCollarOuter.position.set(0, 0.56, -0.072);
  bones.chest.add(jojoCollarOuter);

  // Gold top-rim piping crowning the flared JoJo high collar
  const jojoCollarGoldRim = makePartMesh(
    createCurvedPanelGeo((v) => 0.56 + v * 0.05, (v) => -0.15 - v * 0.03, () => 0, 0.058, 9, 2, 0.054),
    COND_MATS.goldTrim, 'COND_JOJO_COLLAR_GOLD_TRIM'
  );
  jojoCollarGoldRim.position.set(0, 0.575, -0.072);
  bones.chest.add(jojoCollarGoldRim);

  // Broad dramatic JoJo-style angular flared shoulder cape-mantle wings & gold shoulder clasps
  for (const [sgn, side, clav] of [[-1, 'R', bones.clavicle_R], [1, 'L', bones.clavicle_L]]) {
    const jojoShoulderWing = makePartMesh(
      createUpwardLatheGeo([[0, 0.125], [0.45, 0.185], [0.85, 0.165], [1, 0.065]], 0.155, 10, 1.48, 1.08),
      COND_MATS.capeViolet, `COND_JOJO_SHOULDER_CAPE_${side}`
    );
    jojoShoulderWing.position.set(sgn * 0.145, 0.035, -0.01);
    jojoShoulderWing.rotation.z = -sgn * 0.18;
    clav.add(jojoShoulderWing);

    // Bold gold epaulette rim framing the broad JoJo shoulder silhouette
    const goldEpaulette = makePartMesh(
      new THREE.TorusGeometry(0.115, 0.022, 6, 12, Math.PI * 1.15),
      COND_MATS.goldTrim, `COND_JOJO_GOLD_EPAULETTE_${side}`
    );
    goldEpaulette.position.set(sgn * 0.165, 0.088, 0.025);
    goldEpaulette.rotation.set(0.32, sgn * 0.25, -sgn * 0.22);
    clav.add(goldEpaulette);

    // Front cape shoulder clasp medallion
    const clasp = makePartMesh(new THREE.OctahedronGeometry(0.038, 0), COND_MATS.goldTrim, `COND_CAPE_CLASP_${side}`);
    clasp.position.set(sgn * 0.152, 0.245, 0.145);
    bones.chest.add(clasp);
  }
  // Dramatic gold chain linking the two JoJo cape clasps across his chest
  const chainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.15, 0.245, 0.155),
    new THREE.Vector3( 0.00, 0.182, 0.186),
    new THREE.Vector3( 0.15, 0.245, 0.155)
  ]);
  bones.chest.add(makePartMesh(new THREE.TubeGeometry(chainCurve, 10, 0.012, 6, false), COND_MATS.goldTrim, 'COND_JOJO_CAPE_CHAIN'));

  // Big Billowing 3-Tier Articulated JoJo-Style Royal-Violet Wind Cape (Upper Mantle -> Mid Drape -> Flared Hem Tail)!
  const capeUpper = addBone('cape_upper', bones.chest, 0, 0.28, -0.095);
  const capeMid   = addBone('cape_mid', capeUpper, 0, -0.42, -0.11);
  const capeTail  = addBone('cape_tail', capeMid, 0, -0.44, -0.12);

  capeUpper.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.46 + v * 0.20, (v) => -0.02 - v * 0.12, () => 0, 0.48, 11, 5, 0.068),
    COND_MATS.capeViolet, 'COND_JOJO_CAPE_UPPER'
  ));
  capeUpper.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.40 + v * 0.18, (v) => 0.01 - v * 0.10, () => 0, 0.45, 9, 4, 0.046),
    COND_MATS.capeLining, 'COND_JOJO_CAPE_LINING_UPPER'
  ));

  capeMid.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.64 + v * 0.22, (v) => -0.02 - v * 0.14, (v) => Math.sin(v * Math.PI) * 0.035, 0.50, 12, 6, 0.088),
    COND_MATS.capeViolet, 'COND_JOJO_CAPE_MID'
  ));
  capeMid.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.56 + v * 0.20, (v) => 0.01 - v * 0.12, (v) => Math.sin(v * Math.PI) * 0.028, 0.47, 10, 5, 0.056),
    COND_MATS.capeLining, 'COND_JOJO_CAPE_LINING_MID'
  ));

  capeTail.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.84 + v * 0.26, (v) => -0.02 - v * 0.20, (v) => Math.sin(v * Math.PI * 1.4) * 0.055, 0.48, 13, 6, 0.105),
    COND_MATS.capeViolet, 'COND_JOJO_CAPE_MAIN'
  ));
  capeTail.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.74 + v * 0.22, (v) => 0.01 - v * 0.16, (v) => Math.sin(v * Math.PI * 1.4) * 0.042, 0.44, 11, 5, 0.068),
    COND_MATS.capeLining, 'COND_JOJO_CAPE_LINING'
  ));

  // Gold border ribbons flanking every articulated tier so the edges ripple cohesively in the wind
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    capeUpper.add(makePartMesh(
      createCurvedPanelGeo(() => 0.058, (v) => -0.01 - v * 0.11, (v) => sgn * (0.23 + v * 0.10), 0.48, 4, 4, 0.044),
      COND_MATS.goldTrim, `COND_JOJO_CAPE_GOLD_UP_${side}`
    ));
    capeMid.add(makePartMesh(
      createCurvedPanelGeo(() => 0.064, (v) => -0.01 - v * 0.13, (v) => sgn * (0.32 + v * 0.11), 0.50, 4, 4, 0.048),
      COND_MATS.goldTrim, `COND_JOJO_CAPE_GOLD_MID_${side}`
    ));
    capeTail.add(makePartMesh(
      createCurvedPanelGeo(() => 0.070, (v) => -0.01 - v * 0.18, (v) => sgn * (0.42 + v * 0.13), 0.48, 4, 4, 0.052),
      COND_MATS.goldTrim, `COND_JOJO_CAPE_GOLD_TRIM_${side}`
    ));
  }
  capeTail.add(makePartMesh(
    createCurvedPanelGeo((v) => 1.02 + v * 0.08, (v) => -0.18 - v * 0.04, () => 0, 0.065, 11, 2, 0.065),
    COND_MATS.goldTrim, 'COND_JOJO_CAPE_HEM_GOLD'
  ));

  // Natural resting breeze flare captured into rest pose so neutral idle shows flowing opera fabric
  capeUpper.rotation.set(0.14, 0.04, 0.02);
  capeMid.rotation.set(0.14, -0.06, 0.04);
  capeTail.rotation.set(0.18, 0.08, -0.05);
  rig.capeChain = { upper: capeUpper, mid: capeMid, tail: capeTail };

  // 3. HEAD: PALE VISAGE + SAD IVORY PHANTOM OF THE OPERA HALF-MASK + LONG FLOWING GOLDEN-BLONDE HAIR!
  bones.neck.add(makePartMesh(createUpwardLatheGeo([[0, 0.054], [0.5, 0.046], [1, 0.050]], 0.14, 8), COND_MATS.skinPale, 'COND_NECK'));
  buildSculptedHeadParts(bones.head, COND_MATS.skinPale, COND_MATS.eyeGold, 'COND', 0.85);

  // Sad Ivory Phantom of the Opera Half-Mask (covers right upper brow/cheek [-X], leaving left cheek/mouth visible!)
  const phantomHalfMask = makePartMesh(
    new THREE.SphereGeometry(0.124, 14, 10, -Math.PI * 0.56, Math.PI * 0.62, Math.PI * 0.16, Math.PI * 0.48),
    COND_MATS.maskIvory, 'COND_PHANTOM_HALF_MASK'
  );
  phantomHalfMask.position.set(-0.012, 0.122, 0.026);
  phantomHalfMask.rotation.y = Math.PI * 0.5;
  bones.head.add(phantomHalfMask);

  // Sculpted asymmetric lower-cheek mask contour curving gracefully across the nose bridge & right cheekbone
  const maskSweepCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.102, 0.165, 0.072),
    new THREE.Vector3(-0.088, 0.095, 0.114),
    new THREE.Vector3(-0.034, 0.066, 0.128),
    new THREE.Vector3( 0.018, 0.098, 0.124)
  ]);
  bones.head.add(makePartMesh(
    new THREE.TubeGeometry(maskSweepCurve, 12, 0.024, 7, false),
    COND_MATS.maskIvory, 'COND_PHANTOM_MASK_CHEEK'
  ));

  // Melancholic downturned "sad" brow arch & subtle tear-drop line etched on the ivory Phantom mask
  const sadBrowCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.012, 0.168, 0.126),
    new THREE.Vector3(-0.052, 0.156, 0.124),
    new THREE.Vector3(-0.092, 0.136, 0.104)
  ]);
  bones.head.add(makePartMesh(new THREE.TubeGeometry(sadBrowCurve, 8, 0.010, 5, false), COND_MATS.suitNavy, 'COND_PHANTOM_SAD_BROW'));
  const sadTear = makePartMesh(new THREE.ConeGeometry(0.012, 0.044, 5), COND_MATS.maskTear, 'COND_PHANTOM_SAD_TEAR');
  sadTear.position.set(-0.056, 0.104, 0.126);
  sadTear.rotation.z = 0.14;
  bones.head.add(sadTear);

  // LONG FLOWING GOLDEN-BLONDE HAIR (Crown + Dramatic Sweeping Bangs + Cascading Full Back Mane + Front Shoulder Lock!)
  const hairCrown = makePartMesh(new THREE.SphereGeometry(0.150, 12, 9), COND_MATS.hairBlonde, 'COND_BLONDE_HAIR_CROWN');
  hairCrown.scale.set(1.06, 1.08, 1.18);
  hairCrown.position.set(0, 0.168, -0.028);
  bones.head.add(hairCrown);

  // Sweeping golden-blonde front bangs framing the Phantom mask and exposed left eye
  const bangL = new THREE.CatmullRomCurve3([
    new THREE.Vector3( 0.02, 0.255, 0.075),
    new THREE.Vector3( 0.098, 0.195, 0.105),
    new THREE.Vector3( 0.132, 0.085, 0.085),
    new THREE.Vector3( 0.148, -0.04, 0.062)
  ]);
  bones.head.add(makePartMesh(new THREE.TubeGeometry(bangL, 10, 0.036, 7, false), COND_MATS.hairBlonde, 'COND_BLONDE_BANG_L'));

  const bangR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.01, 0.260, 0.072),
    new THREE.Vector3(-0.095, 0.215, 0.088),
    new THREE.Vector3(-0.135, 0.115, 0.055),
    new THREE.Vector3(-0.145, -0.02, 0.015)
  ]);
  bones.head.add(makePartMesh(new THREE.TubeGeometry(bangR, 10, 0.034, 7, false), COND_MATS.hairBlonde, 'COND_BLONDE_BANG_R'));

  // Long cascading golden-blonde back mane flowing far down past his shoulders inside the high collar!
  bones.hair_root.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.30 + v * 0.16 * Math.sin(v * Math.PI), (v) => -0.04 - v * 0.26, () => 0, 0.84, 8, 6, 0.058),
    COND_MATS.hairBlonde, 'COND_BLONDE_LONG_MANE'
  ));
  // Signature long golden-blonde lock draping forward over his left chest/shoulder so blonde hair reads boldly from FRONT (S)!
  const frontHairLock = new THREE.CatmullRomCurve3([
    new THREE.Vector3( 0.11, 0.26, 0.04),
    new THREE.Vector3( 0.16, 0.14, 0.11),
    new THREE.Vector3( 0.14, -0.02, 0.14),
    new THREE.Vector3( 0.11, -0.18, 0.12)
  ]);
  bones.chest.add(makePartMesh(new THREE.TubeGeometry(frontHairLock, 12, 0.042, 7, false), COND_MATS.hairBlonde, 'COND_BLONDE_CHEST_LOCK'));

  // 4. Tailored Midnight-Navy Conductor's Suit Sleeves, Burnished-Gold Cuffs & Crisp Ivory Gloves
  const armUp = [[0, 0.062], [0.5, 0.054], [1, 0.048]];
  const armLo = [[0, 0.052], [0.5, 0.054], [0.85, 0.048], [1, 0.042]];
  bones.upper_arm_R.add(makePartMesh(createTaperedLimbGeo(armUp, 0.36, 9, 1.02, 1.05), COND_MATS.suitNavy, 'COND_SLEEVE_UP_R'));
  bones.forearm_R.add(makePartMesh(createTaperedLimbGeo(armLo, 0.34, 9, 1.02, 1.05), COND_MATS.suitNavy, 'COND_SLEEVE_LO_R'));
  const cuffR = makePartMesh(new THREE.CylinderGeometry(0.052, 0.056, 0.060, 8), COND_MATS.goldTrim, 'COND_CUFF_GOLD_R');
  cuffR.position.set(0, -0.31, 0);
  bones.forearm_R.add(cuffR);
  bones.hand_R.add(makePartMesh(new THREE.SphereGeometry(0.046, 7, 6), COND_MATS.gloveIvory, 'COND_GLOVE_R'));

  bones.upper_arm_L.add(makePartMesh(createTaperedLimbGeo(armUp, 0.36, 9, 1.02, 1.05), COND_MATS.suitNavy, 'COND_SLEEVE_UP_L'));
  bones.forearm_L.add(makePartMesh(createTaperedLimbGeo(armLo, 0.34, 9, 1.02, 1.05), COND_MATS.suitNavy, 'COND_SLEEVE_LO_L'));
  const cuffL = makePartMesh(new THREE.CylinderGeometry(0.052, 0.056, 0.060, 8), COND_MATS.goldTrim, 'COND_CUFF_GOLD_L');
  cuffL.position.set(0, -0.31, 0);
  bones.forearm_L.add(cuffL);
  bones.hand_L.add(makePartMesh(new THREE.SphereGeometry(0.046, 7, 6), COND_MATS.gloveIvory, 'COND_GLOVE_L'));

  // 5. PIPELINE-BAKED 3D INSTRUMENTS (Rich Royal-Violet, Gold & Wuxia Ebony Aesthetic!)
  // [A] Ivory & Gold-Ferruled Maestro Baton (Neutral, A01, A02, A07 F00..F07)
  const instBaton = new THREE.Group();
  instBaton.name = 'COND_INST_BATON';
  const batonPommel = makePartMesh(new THREE.SphereGeometry(0.036, 8, 6), COND_MATS.capeViolet, 'COND_BATON_POMMEL');
  instBaton.add(batonPommel);
  const batonFerrule = makePartMesh(new THREE.CylinderGeometry(0.025, 0.030, 0.070, 8), COND_MATS.goldTrim, 'COND_BATON_FERRULE');
  batonFerrule.position.set(0, 0.054, 0);
  instBaton.add(batonFerrule);
  const batonShaft = makePartMesh(new THREE.CylinderGeometry(0.012, 0.020, 0.72, 8), COND_MATS.batonIvory, 'COND_BATON_SHAFT');
  batonShaft.position.set(0, 0.42, 0);
  instBaton.add(batonShaft);
  const batonTipStar = makePartMesh(new THREE.OctahedronGeometry(0.036, 0), COND_MATS.eyeGold, 'COND_BATON_TIP_STAR');
  batonTipStar.position.set(0, 0.78, 0);
  instBaton.add(batonTipStar);
  bones.weapon_R.add(instBaton);
  rig.instBaton = instBaton;

  // [B] Gleaming Silver-Gold Transverse Concert Flute (A03 — held horizontally at lips extending to right -X!)
  const instFlute = new THREE.Group();
  instFlute.name = 'COND_INST_FLUTE';
  instFlute.position.set(-0.24, 0.068, 0.148);
  const fluteBody = makePartMesh(new THREE.CylinderGeometry(0.022, 0.024, 0.68, 10), COND_MATS.fluteSilver, 'COND_FLUTE_TUBE');
  fluteBody.rotation.z = Math.PI * 0.5;
  instFlute.add(fluteBody);
  const fluteCrown = makePartMesh(new THREE.CylinderGeometry(0.029, 0.029, 0.056, 8), COND_MATS.goldTrim, 'COND_FLUTE_CROWN');
  fluteCrown.rotation.z = Math.PI * 0.5;
  fluteCrown.position.set(0.34, 0, 0);
  instFlute.add(fluteCrown);
  const fluteLip = makePartMesh(new THREE.BoxGeometry(0.065, 0.030, 0.036), COND_MATS.goldTrim, 'COND_FLUTE_EMBOUCHURE');
  fluteLip.position.set(0.24, 0.012, -0.012);
  instFlute.add(fluteLip);
  for (let k = 0; k < 5; k++) {
    const keyRing = makePartMesh(new THREE.CylinderGeometry(0.028, 0.028, 0.022, 8), COND_MATS.goldTrim, `COND_FLUTE_KEY_${k + 1}`);
    keyRing.rotation.z = Math.PI * 0.5;
    keyRing.position.set(0.11 - k * 0.092, 0.008, 0.008);
    instFlute.add(keyRing);
  }
  const fluteFoot = makePartMesh(new THREE.CylinderGeometry(0.028, 0.024, 0.062, 8), COND_MATS.eyeGold, 'COND_FLUTE_FOOTJOINT');
  fluteFoot.rotation.z = Math.PI * 0.5;
  fluteFoot.position.set(-0.35, 0, 0);
  instFlute.add(fluteFoot);
  instFlute.visible = false;
  bones.head.add(instFlute);
  rig.instFlute = instFlute;

  // [C] Floating Dark-Lacquer Ebony 7-String Chinese Wuxia Guqin (A05 — taut silk strings & gleaming gold bridges!)
  const instGuzheng = new THREE.Group();
  instGuzheng.name = 'COND_INST_GUZHENG';
  instGuzheng.position.set(0, 0.13, 0.46);
  instGuzheng.rotation.x = 0.24;
  const gzBoard = makePartMesh(new THREE.BoxGeometry(1.12, 0.072, 0.27), COND_MATS.guqinLacquer, 'COND_GUQIN_SOUNDBOARD');
  instGuzheng.add(gzBoard);
  for (const [sgn, tag] of [[-1, 'BACK'], [1, 'FRONT']]) {
    const rail = makePartMesh(new THREE.BoxGeometry(1.14, 0.032, 0.024), COND_MATS.goldTrim, `COND_GUQIN_RAIL_${tag}`);
    rail.position.set(0, 0.032, sgn * 0.132);
    instGuzheng.add(rail);
  }
  for (const [sgn, tag] of [[-1, 'R'], [1, 'L']]) {
    const scrollEnd = makePartMesh(new THREE.CylinderGeometry(0.050, 0.054, 0.29, 8), COND_MATS.goldTrim, `COND_GUQIN_SCROLL_${tag}`);
    scrollEnd.rotation.x = Math.PI * 0.5;
    scrollEnd.position.set(sgn * 0.56, 0.022, 0);
    instGuzheng.add(scrollEnd);
  }
  for (let s = 0; s < 7; s++) {
    const zOff = -0.094 + s * 0.031;
    const strMesh = makePartMesh(new THREE.BoxGeometry(1.04, 0.009, 0.009), COND_MATS.guqinString, `COND_GUQIN_STR_${s + 1}`);
    strMesh.position.set(0, 0.056, zOff);
    instGuzheng.add(strMesh);
    const bridgeX = -0.24 + s * 0.082 + Math.sin(s * 0.65) * 0.032;
    const bridge = makePartMesh(new THREE.ConeGeometry(0.018, 0.044, 4), COND_MATS.goldTrim, `COND_GUQIN_BRIDGE_${s + 1}`);
    bridge.position.set(bridgeX, 0.052, zOff);
    instGuzheng.add(bridge);
  }
  instGuzheng.visible = false;
  bones.spine.add(instGuzheng);
  rig.instGuzheng = instGuzheng;

  // [D] Twin Hovering Deep Royal-Violet & Gold-Rimmed Taiko War Drums (A06) + Dual Gold-Tipped Drumsticks
  const instDrums = new THREE.Group();
  instDrums.name = 'COND_INST_TAIKO_DRUMS';
  const makeTaikoDrum = (sideTag, xPos) => {
    const drumGrp = new THREE.Group();
    drumGrp.name = `COND_TAIKO_${sideTag}`;
    drumGrp.position.set(xPos, 0.14, 0.42);
    drumGrp.rotation.set(0.46, xPos > 0 ? -0.24 : 0.24, 0);
    const barrel = makePartMesh(new THREE.CylinderGeometry(0.22, 0.19, 0.24, 14), COND_MATS.drumLacquer, `COND_TAIKO_BARREL_${sideTag}`);
    drumGrp.add(barrel);
    const headTop = makePartMesh(new THREE.CylinderGeometry(0.215, 0.215, 0.026, 14), COND_MATS.drumHead, `COND_TAIKO_HEAD_${sideTag}`);
    headTop.position.set(0, 0.122, 0);
    drumGrp.add(headTop);
    const rimTop = makePartMesh(new THREE.TorusGeometry(0.224, 0.022, 7, 16), COND_MATS.goldTrim, `COND_TAIKO_RIM_TOP_${sideTag}`);
    rimTop.rotation.x = Math.PI * 0.5;
    rimTop.position.set(0, 0.115, 0);
    drumGrp.add(rimTop);
    const rimBot = makePartMesh(new THREE.TorusGeometry(0.196, 0.020, 7, 16), COND_MATS.goldTrim, `COND_TAIKO_RIM_BOT_${sideTag}`);
    rimBot.rotation.x = Math.PI * 0.5;
    rimBot.position.set(0, -0.108, 0);
    drumGrp.add(rimBot);
    return drumGrp;
  };
  rig.taikoR = makeTaikoDrum('R', -0.34);
  rig.taikoL = makeTaikoDrum('L', 0.34);
  instDrums.add(rig.taikoR);
  instDrums.add(rig.taikoL);
  instDrums.visible = false;
  bones.spine.add(instDrums);
  rig.instDrums = instDrums;

  const makeDrumstick = (sideTag) => {
    const grp = new THREE.Group();
    grp.name = `COND_DRUMSTICK_${sideTag}`;
    const shaft = makePartMesh(new THREE.CylinderGeometry(0.015, 0.021, 0.48, 7), COND_MATS.batonIvory, `COND_BACHI_SHAFT_${sideTag}`);
    shaft.position.set(0, 0.24, 0);
    grp.add(shaft);
    const tip = makePartMesh(new THREE.SphereGeometry(0.032, 7, 6), COND_MATS.eyeGold, `COND_BACHI_TIP_${sideTag}`);
    tip.position.set(0, 0.48, 0);
    grp.add(tip);
    grp.visible = false;
    return grp;
  };
  rig.instStickR = makeDrumstick('R');
  rig.instStickL = makeDrumstick('L');
  bones.weapon_R.add(rig.instStickR);
  bones.weapon_L.add(rig.instStickL);

  // 6. Tailored Midnight-Navy Conductor's Swallowtail Coattails, Trousers & Gold-Buckled Dress Boots
  bones.skirt_back.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.28 + v * 0.28, (v) => -0.05 - v * 0.34, () => 0, 1.04, 7, 5, 0.060),
    COND_MATS.suitNavy, 'COND_SWALLOWTAIL_BACK'
  ));
  bones.skirt_R.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.16 + v * 0.14, (v) => -0.03 - v * 0.20, (v) => -0.05 - v * 0.15, 0.92, 6, 4, 0.038),
    COND_MATS.suitNavy, 'COND_COATTAIL_R'
  ));
  bones.skirt_L.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.16 + v * 0.14, (v) => -0.03 - v * 0.20, (v) => 0.05 + v * 0.15, 0.92, 6, 4, 0.038),
    COND_MATS.suitNavy, 'COND_COATTAIL_L'
  ));

  const thighP = [[0, 0.080], [0.5, 0.068], [1, 0.054]];
  const calfP = [[0, 0.056], [0.35, 0.060], [0.85, 0.046], [1, 0.048]];
  for (const [side, th, ca, ft] of [['R', bones.thigh_R, bones.calf_R, bones.foot_R], ['L', bones.thigh_L, bones.calf_L, bones.foot_L]]) {
    th.add(makePartMesh(createTaperedLimbGeo(thighP, 0.58, 9, 1.0, 1.05), COND_MATS.pantsNavy, `COND_THIGH_${side}`));
    ca.add(makePartMesh(createTaperedLimbGeo(calfP, 0.56, 9, 1.0, 1.06), COND_MATS.suitNavy, `COND_BOOT_LEG_${side}`));
    const boot = makePartMesh(new THREE.BoxGeometry(0.088, 0.072, 0.24), COND_MATS.goldTrim, `COND_BOOT_${side}`);
    boot.position.set(0, -0.02, 0.06);
    ft.add(boot);
  }

  // Exact Emission Sockets (matches Baton, Flute, Guqin, Taiko Drums & Vocal Chant!)
  addSocket('BATON_TIP', bones.weapon_R, 0, 0.78, 0);
  addSocket('WEAPON_TIP_R', bones.weapon_R, 0, 0.78, 0);
  addSocket('OPEN_PALM_L', bones.hand_L, 0, -0.04, 0.11);
  addSocket('MOUTH_CHANT', bones.head, 0, 0.075, 0.14);
  addSocket('INSTRUMENT_CORE', bones.spine, 0, 0.18, 0.44);
  addSocket('FLUTE_TIP', instFlute, -0.35, 0, 0);
  addSocket('DRUM_L', rig.taikoL, 0, 0.14, 0);
  addSocket('DRUM_R', rig.taikoR, 0, 0.14, 0);
  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);

  // Dramatic JoJo-Style Phantom Maestro Conducting Stance
  bones.pelvis.rotation.y = 0.22;
  bones.spine.rotation.y = -0.14;
  bones.upper_arm_R.rotation.set(-1.38, 0.12, -0.40);
  bones.forearm_R.rotation.set(-0.52, 0, 0);
  bones.weapon_R.rotation.set(0.28, 0, -0.18);
  bones.upper_arm_L.rotation.set(-0.68, -0.18, 0.56);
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

  // Reset dynamic instrument visibility cleanly before each frame pose
  if (rig.instBaton)   rig.instBaton.visible   = (atkId === 'A01' || atkId === 'A02' || (atkId === 'A07' && f <= 7));
  if (rig.instFlute)   rig.instFlute.visible   = (atkId === 'A03' && f >= 1 && f <= 14);
  if (rig.instGuzheng) rig.instGuzheng.visible = (atkId === 'A05' && f >= 1 && f <= 14);
  if (rig.instDrums)   rig.instDrums.visible   = (atkId === 'A06' && f >= 1 && f <= 14);
  if (rig.instStickR)  rig.instStickR.visible  = (atkId === 'A06' && f >= 1 && f <= 14);
  if (rig.instStickL)  rig.instStickL.visible  = (atkId === 'A06' && f >= 1 && f <= 14);
  if (rig.taikoR) rig.taikoR.position.y = 0.14;
  if (rig.taikoL) rig.taikoL.position.y = 0.14;

  if (atkId === 'A01') {
    // A01: Lyrical 4/4 Chanting & Sine-Wave Conducting (4 graceful 1s beats)
    const active = f >= 1 && f <= 14 ? 1 : 0;
    p = {
      spineYaw: beat4 * 0.36 * active,
      spinePitch: (-0.08 + Math.abs(beat4) * 0.16) * active,
      headPitch: -0.14 * active,
      armRFwd: (0.48 + beat4 * 0.68) * active,
      armROut: (0.34 + Math.cos(f * 0.8) * 0.38) * active,
      weaponRPitch: beat4 * 0.58 * active,
      armLFwd: (0.42 - beat4 * 0.32) * active,
      armLOut: 0.42 * active,
      cloakFlow: (0.24 + Math.abs(beat4) * 0.36) * active
    };
  } else if (atkId === 'A02') {
    // A02: Faster 4/4 Staccato Half-Note Chanting & Angular Zigzag Conducting Cuts!
    const fast = Math.sin(f * 1.55);
    const active = f >= 1 && f <= 14 ? 1 : 0;
    p = {
      liftY: Math.abs(fast) * 0.10 * active,
      spineYaw: fast * 0.56 * active,
      spinePitch: (0.16 + Math.abs(fast) * 0.16) * active,
      headPitch: -0.10 * active,
      armRFwd: (0.58 + fast * 0.90) * active,
      armROut: (0.46 + fast * 0.48) * active,
      weaponRPitch: fast * 0.88 * active,
      armLFwd: (0.56 - fast * 0.74) * active,
      armLOut: 0.50 * active,
      cloakFlow: 0.62 * active
    };
  } else if (atkId === 'A03') {
    // A03: Moving Concert Flute Performance — glides gracefully while holding flute to lips!
    const active = f >= 1 && f <= 14 ? 1 : 0;
    const sway = Math.sin((f / 14) * Math.PI * 2.5);
    p = {
      liftY: 0.08 * active + Math.abs(sway) * 0.04 * active,
      lungeZ: Math.sin((f / 15) * Math.PI) * 0.16 * active,
      pelvisYaw: (0.22 + sway * 0.14) * active,
      spineYaw: (-0.12 + sway * 0.18) * active,
      spinePitch: -0.06 * active,
      headPitch: 0.04 * active,
      thighLFwd: 0.36 * active,
      kneeLBend: 0.26 * active,
      thighRFwd: -0.32 * active,
      kneeRBend: 0.32 * active,
      cloakFlow: 0.76 * active
    };
  } else if (atkId === 'A04') {
    // A04: Sonic Howl — deep chest crouch inhale (F01..F05) -> dramatic head-thrown-back howling roar & wide-flung ivory coat (F06..F12)!
    const inhale = [0, 0.38, 0.76, 0.98, 1.0, 0.85, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0][f];
    const howl = [0, 0, 0, 0, 0, 0.25, 0.96, 1.0, 1.0, 0.94, 0.78, 0.52, 0.26, 0.08, 0, 0][f];
    p = {
      liftY: -inhale * 0.12 + howl * 0.20,
      spinePitch: inhale * 0.28 - howl * 0.46,
      headPitch: inhale * 0.22 - howl * 0.64,
      armRFwd: inhale * 0.76 - howl * 0.42,
      armROut: -inhale * 0.38 + howl * 1.38,
      armLFwd: inhale * 0.76 - howl * 0.42,
      armLOut: -inhale * 0.38 + howl * 1.38,
      skirtFlare: howl * 0.68,
      cloakFlow: inhale * 0.14 + howl * 0.96
    };
  } else if (atkId === 'A05') {
    // A05: Floating Ornate Chinese Guzheng Zither — leans gracefully over floating horizontal strings plucking 16 beats!
    const active = f >= 1 && f <= 14 ? 1 : 0;
    const pluck = Math.sin(f * 2.15);
    p = {
      liftY: 0.04 * active,
      spinePitch: 0.20 * active,
      spineYaw: pluck * 0.16 * active,
      headPitch: 0.18 * active,
      thighLFwd: 0.24 * active,
      kneeLBend: 0.26 * active,
      thighRFwd: -0.18 * active,
      kneeRBend: 0.22 * active,
      cloakFlow: 0.46 * active
    };
  } else if (atkId === 'A06') {
    // A06: Twin Hovering Taiko War Drums — thunderous alternating overhead drumstick strikes!
    const active = f >= 1 && f <= 14 ? 1 : 0;
    const beat = Math.sin(f * 1.65);
    p = {
      liftY: -Math.abs(beat) * 0.10 * active,
      spinePitch: 0.22 * active,
      spineYaw: beat * 0.36 * active,
      headPitch: 0.12 * active,
      kneeLBend: 0.32 * active,
      kneeRBend: 0.32 * active,
      cloakFlow: 0.56 * active
    };
  } else {
    // A07: Slow Long-Distance Baton Chuck — deep overarm wind-back (F01..F07) -> clean forward pitch release at F08!
    const w = [0, 0.28, 0.56, 0.82, 0.96, 1.0, 1.0, 0.92, -0.88, -1.0, -0.94, -0.74, -0.46, -0.22, -0.06, 0][f];
    const c = Math.max(0, w), s = Math.max(0, -w);
    p = {
      lungeZ: -c * 0.16 + s * 0.26,
      pelvisYaw: -c * 0.46 + s * 0.52,
      spineYaw: -c * 0.54 + s * 0.62,
      spinePitch: -c * 0.22 + s * 0.30,
      armRFwd: c * 1.48 + s * 0.92,
      armROut: c * 0.40 - s * 0.20,
      weaponRPitch: -c * 0.78 + s * 1.32,
      armLFwd: c * 0.46 - s * 0.44,
      thighLFwd: s * 0.44,
      kneeLBend: s * 0.38,
      cloakFlow: s * 0.72
    };
  }
  applyAnatomicalPose(rig, p);

  // Dynamic travelling wind billow & movement inertia across the 3-tier cape chain
  const b = rig.bones;
  if (b.cape_upper && b.cape_mid && b.cape_tail) {
    const flow = Math.max(0.14, (p.cloakFlow || 0) + Math.abs(p.lungeZ || 0) * 0.9);
    const windPh = (f / 15) * Math.PI * 2.0;
    const w0 = Math.sin(windPh);
    const w1 = Math.sin(windPh - 0.95);
    const w2 = Math.sin(windPh - 1.90);
    const yawDrag = -((p.spineYaw || 0) + (p.pelvisYaw || 0) * 0.6);

    b.cape_upper.rotation.set(
      0.16 + flow * 0.34 + w0 * 0.12,
      yawDrag * 0.22 + w0 * 0.09,
      yawDrag * 0.10 + Math.cos(windPh) * 0.06
    );
    b.cape_mid.rotation.set(
      0.14 + flow * 0.30 + w1 * 0.20,
      yawDrag * 0.26 + w1 * 0.14,
      yawDrag * 0.14 + Math.cos(windPh - 0.85) * 0.11
    );
    b.cape_tail.rotation.set(
      0.18 + flow * 0.36 + w2 * 0.26,
      yawDrag * 0.32 + w2 * 0.18,
      yawDrag * 0.18 + Math.cos(windPh - 1.70) * 0.14
    );
  }

  // Explicit instrument-playing arm/hand kinematics so Conductor genuinely PLAYS each 3D instrument!
  if (atkId === 'A03' && f >= 1 && f <= 14) {
    // Authentic Two-Hand Transverse Concert Flute Embouchure Posture:
    // Both hands rise smoothly to lip/cheek level fingering along the silver-gold flute barrel (-X)!
    const fingerVib = Math.sin(f * 2.2) * 0.08;
    b.head.rotation.z = -0.14;
    b.upper_arm_R.rotation.set(-1.34 + fingerVib, 0.18, -0.68);
    b.forearm_R.rotation.set(-1.42 - fingerVib, 0.22, 0.18);
    b.upper_arm_L.rotation.set(-1.44 - fingerVib, -0.48, 0.24);
    b.forearm_L.rotation.set(-1.38 + fingerVib, -0.34, -0.22);
  } else if (atkId === 'A05' && f >= 1 && f <= 14) {
    // Authentic Floating Chinese Guzheng Zither Plucking Posture:
    // Right hand sweeps rapidly across the lower strings; left hand presses vibrato over the upper bridges!
    const sweepR = Math.sin(f * 2.1);
    const pressL = Math.cos(f * 1.5);
    b.upper_arm_R.rotation.set(-0.98 + sweepR * 0.18, 0.22 + sweepR * 0.28, -0.28);
    b.forearm_R.rotation.set(-0.88 - sweepR * 0.18, 0, 0);
    b.upper_arm_L.rotation.set(-0.96 - pressL * 0.12, -0.20 + pressL * 0.18, 0.26);
    b.forearm_L.rotation.set(-0.92 + pressL * 0.14, 0, 0);
  } else if (atkId === 'A06' && f >= 1 && f <= 14) {
    // Thunderous Alternating Twin Hovering Taiko Drum Strikes (Right slams down while Left chambers high, and vice versa!)
    const hitR = Math.sin(f * 1.65); // +1 = Right arm raised high, -1 = Right stick slamming Right drum!
    const rDown = Math.max(0, -hitR);
    const lDown = Math.max(0, hitR);
    b.upper_arm_R.rotation.set(-1.42 - hitR * 0.78, 0.14, -0.26 - Math.max(0, hitR) * 0.28);
    b.forearm_R.rotation.set(-0.32 - Math.max(0, hitR) * 0.58, 0, 0);
    b.weapon_R.rotation.set(1.18 + rDown * 0.55, 0, 0);

    b.upper_arm_L.rotation.set(-1.42 + hitR * 0.78, -0.14, 0.26 + Math.max(0, -hitR) * 0.28);
    b.forearm_L.rotation.set(-0.32 - Math.max(0, -hitR) * 0.58, 0, 0);
    b.weapon_L.rotation.set(1.18 + lDown * 0.55, 0, 0);

    // Visibly recoil each hovering taiko drum downward on the exact beat it is struck!
    if (rig.taikoR) rig.taikoR.position.y = 0.14 - rDown * 0.065;
    if (rig.taikoL) rig.taikoL.position.y = 0.14 - lDown * 0.065;
  }
}

/* ============================================================================
 * 5. QUEEN VESPA, SOVEREIGN OF THE HIVE (BOSS #8 — AMBER/GOLD/CREAM/OBSIDIAN ONLY!)
 * V4 SCULPT CONTRACT (vespa_concept.png + Thick Golden Spiral Curls + Detailed Veined Wings):
 *   - Proportion Lock: Regal, feminine hourglass hovering 3D Royal Wasp Empress (ZERO green/blue!).
 *   - Hair: Thick cascading golden-honey spiral curls & articulated ringlets framing face & shoulders
 *     underneath her gleaming 3-spire royal crown and curved obsidian antennae.
 *   - Thorax: Sculpted gold-obsidian female bust cuirass, layered chevron corset waist tapering into
 *     her pinched wasp petiole, high regal V-collar, tiered shoulder petals & flared hip armor.
 *   - Wings: 4 ornate translucent veined honeycomb bee wings with raised gilded costa spars,
 *     branching dark-gold veins, geometric cell ribs, and dynamic spell-glow / dive-blade edges
 *     choreographed to flare high on spells (A01/A04/A05) and sweep razor-back on lunges (A02/A06/A07).
 * ============================================================================ */
const VESPA_MATS = {
  goldLight:   { baseHex: '#fef08a', shadowHex: '#ca8a04', hiHex: '#ffffff', bank: 'gold', detailPattern: 'filigree' },
  goldAmber:   { baseHex: '#f59e0b', shadowHex: '#92400e', hiHex: '#fef9c3', accentHex: '#ffffff', bank: 'chitin', detailPattern: 'filigree' },
  honeyBronze: { baseHex: '#d97706', shadowHex: '#78350f', hiHex: '#fde047', bank: 'chitin' },
  obsidian:    { baseHex: '#382a1e', shadowHex: '#18120c', hiHex: '#745a40', bank: 'dark' },
  hairGold:    { baseHex: '#fbbf24', shadowHex: '#92400e', hiHex: '#fef9c3', accentHex: '#fffbeb', bank: 'hair', detailPattern: 'hair_waves' },
  hairHoney:   { baseHex: '#d97706', shadowHex: '#713f12', hiHex: '#fde047', accentHex: '#fef3c7', bank: 'hair', detailPattern: 'hair_waves' },
  hairChestnut:{ baseHex: '#b45309', shadowHex: '#451a03', hiHex: '#fbbf24', accentHex: '#fef3c7', bank: 'hair', detailPattern: 'hair_waves' },
  hairSunlit:  { baseHex: '#fde047', shadowHex: '#b45309', hiHex: '#ffffff', accentHex: '#fffbeb', bank: 'hair', detailPattern: 'hair_waves' },
  wingCream:   { baseHex: '#fffbeb', shadowHex: '#d4b468', hiHex: '#ffffff', accentHex: '#fef08a', bank: 'wing', detailPattern: 'pleats' },
  wingVein:    { baseHex: '#78350f', shadowHex: '#3b1806', hiHex: '#f59e0b', bank: 'gold', detailPattern: 'filigree' },
  wingGlow:    { baseHex: '#fde047', shadowHex: '#d97706', hiHex: '#ffffff', bank: 'glow', emissive: true },
  eyeCrimson:  { baseHex: '#ef4444', shadowHex: '#991b1b', hiHex: '#fef08a', bank: 'glow', emissive: true },
  stingerRed:  { baseHex: '#ef4444', shadowHex: '#7f1d1d', hiHex: '#fecaca', bank: 'metal' },
  lanceCrimson:{ baseHex: '#b84a4f', shadowHex: '#6e2328', hiHex: '#dda09e', bank: 'metal' }
};

function createVespaSpiralCurlGeo(length, tubeR, coilR = 0.048, turns = 2.4, phase = 0, sgn = 1, segs = 18) {
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const ang = t * Math.PI * 2 * turns + phase;
    const env = Math.sin(t * Math.PI * 0.86 + 0.14) * (1 - t * 0.22);
    pts.push(new THREE.Vector3(
      sgn * Math.cos(ang) * coilR * env + sgn * t * coilR * 0.35,
      -t * length,
      Math.sin(ang) * coilR * env - t * 0.05
    ));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, segs, tubeR, 6, false);
}

function buildDetailedVespaWing(wingBone, prefix, isUpper, sgn, mats, outSpellGlows, outDiveBlades) {
  // Mirror via signed X directly (keeps strictly positive unit bone/group scale & clean normals!)
  // Sharp swept-back predatory hornet blade contours with needle wingtips & crisp insect anal notch (zero rounded circles!)
  const rawContour = isUpper
    ? [[0, 0.02], [0.34, 0.24], [0.84, 0.44], [1.34, 0.54], [1.14, 0.26], [0.82, 0.05], [0.46, -0.05], [0.24, 0.00], [0.10, -0.08]]
    : [[0, 0.0], [0.30, 0.06], [0.74, -0.02], [1.00, -0.16], [0.76, -0.30], [0.44, -0.25], [0.18, -0.12]];
  const contour = sgn < 0 ? rawContour.slice().reverse().map(([x, y]) => [-x, y]) : rawContour;
  const memGeo = createExtrudedGeo(contour, isUpper ? 0.015 : 0.013, 0.002);
  const mem = makePartMesh(memGeo, isUpper ? mats.wingCream : mats.goldLight, prefix);
  wingBone.add(mem);

  // Helper for crisp straight-segmented bug-wing veins (angular insect venation, never soft circular loops!)
  const addStraightVein = (x0, y0, x1, y1, radius, mat, name, zOff = 0.0, zScale = 1.65) => {
    const curve = new THREE.LineCurve3(
      new THREE.Vector3(sgn * x0, y0, zOff),
      new THREE.Vector3(sgn * x1, y1, zOff)
    );
    const mesh = makePartMesh(new THREE.TubeGeometry(curve, 2, radius, 4, false), mat, name);
    mesh.scale.set(1, 1, zScale);
    wingBone.add(mesh);
    return mesh;
  };

  // 2. Razor Dark-Chitin Leading-Edge Costa Spar + Subcosta Gold Trim (aggressive hornet blade outline!)
  const costaSegs = isUpper
    ? [[[0.0, 0.02], [0.34, 0.24]], [[0.34, 0.24], [0.84, 0.44]], [[0.84, 0.44], [1.34, 0.54]]]
    : [[[0.0, 0.0], [0.30, 0.06]], [[0.30, 0.06], [0.74, -0.02]], [[0.74, -0.02], [1.00, -0.16]]];
  for (let i = 0; i < costaSegs.length; i++) {
    const [[x0, y0], [x1, y1]] = costaSegs[i];
    addStraightVein(x0, y0, x1, y1, isUpper ? 0.020 : 0.015, mats.obsidian, `${prefix}_COSTA_${i}`, 0.0, 1.45);
    addStraightVein(x0, y0 - 0.018, x1, y1 - 0.018, isUpper ? 0.010 : 0.008, mats.goldAmber, `${prefix}_SUBCOSTA_${i}`, 0.0, 1.50);
  }

  // 3. Prominent Dark-Chitin Pterostigma (unmistakable angular dark node near the outer hornet leading edge!)
  const stigmaRaw = isUpper
    ? [[0.72, 0.39], [1.06, 0.48], [1.00, 0.39], [0.68, 0.32]]
    : [[0.54, 0.01], [0.78, -0.04], [0.72, -0.10], [0.50, -0.05]];
  const stigmaContour = sgn < 0 ? stigmaRaw.slice().reverse().map(([x, y]) => [-x, y]) : stigmaRaw;
  const stigmaMesh = makePartMesh(createExtrudedGeo(stigmaContour, 0.030, 0.002), mats.obsidian, `${prefix}_STIGMA`);
  stigmaMesh.position.z = -0.007;
  wingBone.add(stigmaMesh);

  // 4. Straight Branching Chitin Radial, Medial, Cubital Veins & Sharp Angular Cross-Veins (true bug-wing lattice!)
  const veinSegs = isUpper
    ? [
        // Radial main trunk -> sharp wingtip apex
        [[0.04, 0.02], [0.56, 0.27], 0.013],
        [[0.56, 0.27], [1.00, 0.40], 0.012],
        [[1.00, 0.40], [1.31, 0.52], 0.010],
        // Radial sector upper fork
        [[0.56, 0.27], [0.94, 0.30], 0.011],
        [[0.94, 0.30], [1.22, 0.38], 0.009],
        // Medial longitudinal vein
        [[0.06, 0.00], [0.48, 0.14], 0.012],
        [[0.48, 0.14], [0.88, 0.19], 0.011],
        [[0.88, 0.19], [1.14, 0.25], 0.009],
        // Cubital trailing vein
        [[0.08, -0.03], [0.44, 0.03], 0.011],
        [[0.44, 0.03], [0.78, 0.05], 0.010],
        // Sharp angular insect cross-veins (polygonal wasp cells, zero circles!)
        [[0.56, 0.27], [0.48, 0.14], 0.0095],
        [[0.74, 0.34], [0.88, 0.19], 0.0095],
        [[0.94, 0.30], [0.88, 0.19], 0.0090],
        [[0.48, 0.14], [0.44, 0.03], 0.0095],
        [[0.88, 0.19], [0.78, 0.05], 0.0090]
      ]
    : [
        // Hindwing radial trunk -> pointed tip
        [[0.04, 0.00], [0.46, -0.04], 0.011],
        [[0.46, -0.04], [0.96, -0.16], 0.010],
        // Medial fork
        [[0.46, -0.04], [0.76, -0.16], 0.009],
        // Cubital vein
        [[0.06, -0.04], [0.42, -0.16], 0.010],
        [[0.42, -0.16], [0.74, -0.28], 0.009],
        // Angular cross-vein
        [[0.46, -0.04], [0.42, -0.16], 0.0085]
      ];
  for (let v = 0; v < veinSegs.length; v++) {
    const [[x0, y0], [x1, y1], rad] = veinSegs[v];
    addStraightVein(x0, y0, x1, y1, rad, mats.wingVein, `${prefix}_VEIN_${v}`);
  }

  // 5. Dynamic Spell-Cast Golden Rim Halo (traces razor apex during A01/A04/A05 summons & A03 charge!)
  const spellRaw = isUpper
    ? [[0.46, 0.29, 0.014], [0.86, 0.45, 0.014], [1.35, 0.55, 0.014], [1.14, 0.26, 0.014]]
    : [[0.36, 0.05, 0.012], [0.76, -0.02, 0.012], [1.01, -0.16, 0.012], [0.76, -0.30, 0.012]];
  const spellPts = spellRaw.map(([x, y, z]) => new THREE.Vector3(sgn * x, y, z));
  const spellRim = makePartMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spellPts), 10, isUpper ? 0.024 : 0.018, 5, false), mats.wingGlow, `${prefix}_SPELL_GLOW`);
  spellRim.visible = false;
  wingBone.add(spellRim);
  outSpellGlows.push(spellRim);

  // 6. Dynamic Dive-Blade Crimson Edge (ignites along sharp leading hornet blade during A02/A06/A07 stinger lunges & OHK!)
  const diveRaw = isUpper
    ? [[0.04, 0.04, 0.014], [0.36, 0.25, 0.014], [0.85, 0.45, 0.014], [1.35, 0.55, 0.014]]
    : [[0.04, 0.01, 0.012], [0.32, 0.06, 0.012], [0.75, -0.02, 0.012], [1.01, -0.16, 0.012]];
  const divePts = diveRaw.map(([x, y, z]) => new THREE.Vector3(sgn * x, y, z));
  const diveBlade = makePartMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(divePts), 10, isUpper ? 0.026 : 0.020, 5, false), mats.eyeCrimson, `${prefix}_DIVE_BLADE`);
  diveBlade.visible = false;
  wingBone.add(diveBlade);
  outDiveBlades.push(diveBlade);
}

export function createVespa3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.06, spineH: 0.19, chestH: 0.26, neckY: 0.26,
    shoulderX: 0.23, shoulderY: 0.21, upperArmL: 0.30, forearmL: 0.28,
    hipX: 0.125, thighL: 0.36, calfL: 0.34
  });
  const { bones, addBone, addSocket } = rig;

  // 1. HOURGLASS FEMININE CORSET WAIST & PINCHED OBSIDIAN PETIOLE
  const petiole = makePartMesh(
    createUpwardLatheGeo([[0, 0.105], [0.42, 0.078], [0.78, 0.105], [1, 0.145]], 0.25, 14, 1.08, 0.88),
    VESPA_MATS.obsidian, 'VESPA_PETIOLE_WAIST'
  );
  petiole.position.set(0, -0.05, -0.01);
  bones.spine.add(petiole);

  // Sculpted V-Chevron Golden Corset Abdomen Ribs (matching vespa_concept.png hourglass armor!)
  for (let r = 0; r < 3; r++) {
    const rw = 0.095 + r * 0.022;
    const corsetRib = makePartMesh(
      createExtrudedGeo([[-rw, 0.032], [0, -0.015], [rw, 0.032], [rw * 0.84, -0.028], [0, -0.064], [-rw * 0.84, -0.028]], 0.055, 0.008),
      r === 1 ? VESPA_MATS.goldLight : VESPA_MATS.goldAmber, `VESPA_CORSET_RIB_${r}`
    );
    corsetRib.position.set(0, 0.015 + r * 0.064, 0.088 + r * 0.010);
    bones.spine.add(corsetRib);
  }

  // Flared Royal Gold-Obsidian Hip Armor Plates framing feminine hips cleanly over thighs!
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const hipPlate = makePartMesh(
      createExtrudedGeo([[0, 0.04], [sgn * 0.16, 0.02], [sgn * 0.20, -0.14], [sgn * 0.06, -0.20], [0, -0.10]], 0.065, 0.010),
      VESPA_MATS.goldAmber, `VESPA_HIP_PLATE_${side}`
    );
    hipPlate.position.set(sgn * 0.06, 0.02, 0.04);
    hipPlate.rotation.y = -sgn * 0.42;
    hipPlate.rotation.z = -sgn * 0.14;
    bones.pelvis.add(hipPlate);
  }

  // 2. SCULPTED FEMALE GOLD-OBSIDIAN BUST CUIRASS & REGAL HIGH V-COLLAR
  const thorax = makePartMesh(
    createUpwardLatheGeo([[0, 0.122], [0.30, 0.162], [0.68, 0.195], [1, 0.125]], 0.34, 14, 1.12, 0.92),
    VESPA_MATS.obsidian, 'VESPA_THORAX_CORE'
  );
  thorax.position.set(0, -0.02, 0.02);
  bones.chest.add(thorax);

  // Paired Sculpted Female Bust Cuirass Plates + Golden Filigree Underbust Trim + Sternum Jewel!
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const bustCup = makePartMesh(
      new THREE.SphereGeometry(0.118, 12, 10),
      VESPA_MATS.goldAmber, `VESPA_FEMALE_BUST_${side}`
    );
    bustCup.scale.set(1.06, 0.94, 1.08);
    bustCup.position.set(sgn * 0.095, 0.162, 0.142);
    bones.chest.add(bustCup);

    const bustHi = makePartMesh(
      new THREE.TorusGeometry(0.094, 0.018, 6, 12, Math.PI * 1.15),
      VESPA_MATS.goldLight, `VESPA_BUST_FILIGREE_${side}`
    );
    bustHi.position.set(sgn * 0.095, 0.146, 0.172);
    bustHi.rotation.set(0.32, sgn * 0.25, Math.PI + sgn * 0.18);
    bones.chest.add(bustHi);

    // Tiered Sleek Royal Shoulder Petals + Subtle Upward Collar Spike (matching concept art!)
    const shldrPetal = makePartMesh(
      createExtrudedGeo([[0, 0.06], [sgn * 0.16, 0.08], [sgn * 0.21, -0.03], [sgn * 0.09, -0.08], [0, -0.04]], 0.14, 0.012),
      VESPA_MATS.goldAmber, `VESPA_SHLDR_PETAL_${side}`
    );
    shldrPetal.position.set(sgn * 0.14, 0.23, 0.01);
    shldrPetal.rotation.z = sgn * 0.16;
    bones.chest.add(shldrPetal);

    const collarSpike = makePartMesh(new THREE.ConeGeometry(0.028, 0.15, 5), VESPA_MATS.goldLight, `VESPA_COLLAR_SPIKE_${side}`);
    collarSpike.position.set(sgn * 0.19, 0.34, -0.02);
    collarSpike.rotation.z = -sgn * 0.24;
    bones.chest.add(collarSpike);
  }

  // Center Royal Sternum Crest & Obsidian-Gold Collar Gorget
  const sternumGem = makePartMesh(new THREE.OctahedronGeometry(0.042, 0), VESPA_MATS.goldLight, 'VESPA_STERNUM_GEM');
  sternumGem.scale.set(0.85, 1.35, 0.65);
  sternumGem.position.set(0, 0.215, 0.215);
  bones.chest.add(sternumGem);

  const collarRim = makePartMesh(
    new THREE.CylinderGeometry(0.145, 0.125, 0.085, 10, 1, true, Math.PI * 0.18, Math.PI * 1.64),
    VESPA_MATS.obsidian, 'VESPA_THORAX_BAND_0'
  );
  collarRim.position.set(0, 0.295, 0.01);
  bones.chest.add(collarRim);

  const waistTrim = makePartMesh(new THREE.TorusGeometry(0.152, 0.020, 6, 14), VESPA_MATS.goldLight, 'VESPA_THORAX_BAND_1');
  waistTrim.rotation.x = Math.PI * 0.5;
  waistTrim.scale.set(1.06, 0.90, 1.0);
  waistTrim.position.set(0, 0.045, 0.02);
  bones.chest.add(waistTrim);

  // 3. ROYAL HORNET HEAD + THICK CASCADING GOLDEN-HONEY SPIRAL CURLY HAIR + CROWN & ANTENNAE!
  bones.neck.add(makePartMesh(createUpwardLatheGeo([[0, 0.058], [1, 0.050]], 0.10, 8), VESPA_MATS.obsidian, 'VESPA_NECK_CHITIN'));
  buildSculptedHeadParts(bones.head, VESPA_MATS.goldLight, VESPA_MATS.eyeCrimson, 'VESPA', 0.86);

  // Lush Multi-Tone Golden-Honey & Warm-Chestnut Curly Crown Volume framing her royal face!
  const hairCrownCap = makePartMesh(new THREE.SphereGeometry(0.192, 12, 10), VESPA_MATS.hairGold, 'VESPA_HAIR_CROWN_CAP');
  hairCrownCap.scale.set(1.22, 1.10, 1.24);
  hairCrownCap.position.set(0, 0.165, -0.04);
  bones.head.add(hairCrownCap);

  // Sculpted Crown Curl Puffs for rich wavy silhouette around her forehead and temples
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const bangWave = makePartMesh(new THREE.SphereGeometry(0.106, 8, 6), VESPA_MATS.hairSunlit, `VESPA_HAIR_BANG_${side}`);
    bangWave.scale.set(1.12, 1.18, 0.96);
    bangWave.position.set(sgn * 0.135, 0.215, 0.068);
    bones.head.add(bangWave);

    const templePuff = makePartMesh(new THREE.SphereGeometry(0.098, 8, 6), VESPA_MATS.hairHoney, `VESPA_HAIR_TEMPLE_${side}`);
    templePuff.scale.set(1.08, 1.14, 1.05);
    templePuff.position.set(sgn * 0.185, 0.155, -0.01);
    bones.head.add(templePuff);

    // Rich Double-Layered Front-Framing Spiral Corkscrew Ringlets cascading over her shoulders!
    const frontCurl = makePartMesh(
      createVespaSpiralCurlGeo(0.50, 0.048, 0.052, 3.1, sgn > 0 ? 0.3 : 1.9, sgn, 20),
      VESPA_MATS.hairSunlit, `VESPA_HAIR_CURL_FRONT_${side}`
    );
    frontCurl.position.set(sgn * 0.16, 0.145, 0.062);
    frontCurl.rotation.set(-0.08, 0, sgn * 0.22);
    bones.head.add(frontCurl);

    const cheekCurl = makePartMesh(
      createVespaSpiralCurlGeo(0.60, 0.052, 0.058, 3.3, sgn > 0 ? 1.2 : 2.8, sgn, 20),
      VESPA_MATS.hairHoney, `VESPA_HAIR_CURL_SHOULDER_${side}`
    );
    cheekCurl.position.set(sgn * 0.205, 0.115, -0.015);
    cheekCurl.rotation.set(0.08, 0, sgn * 0.30);
    bones.head.add(cheekCurl);

    const underCurl = makePartMesh(
      createVespaSpiralCurlGeo(0.54, 0.046, 0.050, 3.0, sgn > 0 ? 2.1 : 0.7, -sgn, 18),
      VESPA_MATS.hairChestnut, `VESPA_HAIR_CURL_DEEP_${side}`
    );
    underCurl.position.set(sgn * 0.175, 0.08, -0.06);
    underCurl.rotation.set(0.14, 0, sgn * 0.24);
    bones.head.add(underCurl);
  }

  // Articulated Thick 11-Strand Multi-Tone Back Cascade of Golden-Honey Spiral Curls (`hair_root -> hair_mid`)!
  const backCurlSpecs = [
    { x:  0.00, y: 0.05, z: -0.05, len: 0.76, r: 0.062, coil: 0.066, turns: 3.4, ph: 0.2, sgn:  1, mat: VESPA_MATS.hairSunlit },
    { x:  0.08, y: 0.04, z: -0.04, len: 0.74, r: 0.058, coil: 0.062, turns: 3.3, ph: 1.4, sgn:  1, mat: VESPA_MATS.hairGold },
    { x: -0.08, y: 0.04, z: -0.04, len: 0.74, r: 0.058, coil: 0.062, turns: 3.3, ph: 2.6, sgn: -1, mat: VESPA_MATS.hairGold },
    { x:  0.15, y: 0.02, z: -0.02, len: 0.68, r: 0.054, coil: 0.058, turns: 3.1, ph: 0.9, sgn:  1, mat: VESPA_MATS.hairHoney },
    { x: -0.15, y: 0.02, z: -0.02, len: 0.68, r: 0.054, coil: 0.058, turns: 3.1, ph: 3.1, sgn: -1, mat: VESPA_MATS.hairHoney },
    { x:  0.22, y: 0.00, z:  0.00, len: 0.62, r: 0.050, coil: 0.054, turns: 3.0, ph: 2.1, sgn:  1, mat: VESPA_MATS.hairSunlit },
    { x: -0.22, y: 0.00, z:  0.00, len: 0.62, r: 0.050, coil: 0.054, turns: 3.0, ph: 4.0, sgn: -1, mat: VESPA_MATS.hairSunlit },
    { x:  0.28, y: -0.03, z: 0.02, len: 0.54, r: 0.046, coil: 0.050, turns: 2.8, ph: 0.5, sgn:  1, mat: VESPA_MATS.hairChestnut },
    { x: -0.28, y: -0.03, z: 0.02, len: 0.54, r: 0.046, coil: 0.050, turns: 2.8, ph: 2.9, sgn: -1, mat: VESPA_MATS.hairChestnut },
    { x:  0.05, y: 0.01, z: -0.09, len: 0.72, r: 0.054, coil: 0.058, turns: 3.2, ph: 3.7, sgn: -1, mat: VESPA_MATS.hairChestnut },
    { x: -0.05, y: 0.01, z: -0.09, len: 0.72, r: 0.054, coil: 0.058, turns: 3.2, ph: 1.8, sgn:  1, mat: VESPA_MATS.hairChestnut }
  ];
  for (let i = 0; i < backCurlSpecs.length; i++) {
    const c = backCurlSpecs[i];
    const curl = makePartMesh(
      createVespaSpiralCurlGeo(c.len, c.r, c.coil, c.turns, c.ph, c.sgn, 20),
      c.mat, `VESPA_HAIR_CASCADE_${i}`
    );
    curl.position.set(c.x, c.y, c.z);
    curl.rotation.set(0.18, 0, c.sgn * Math.abs(c.x) * 0.72);
    bones.hair_root.add(curl);
  }
  // Rich 5-strand lower bouncing ringlets on hair_mid for dynamic spell-billow & dash flow!
  for (let i = -2; i <= 2; i++) {
    const midMat = Math.abs(i) === 0 ? VESPA_MATS.hairSunlit : (Math.abs(i) === 1 ? VESPA_MATS.hairGold : VESPA_MATS.hairChestnut);
    const midCurl = makePartMesh(
      createVespaSpiralCurlGeo(0.42 - Math.abs(i) * 0.03, 0.048, 0.054, 2.5, i * 1.15 + 0.6, i >= 0 ? 1 : -1, 16),
      midMat, `VESPA_HAIR_MID_CURL_${i + 2}`
    );
    midCurl.position.set(i * 0.10, -0.02, -0.045);
    bones.hair_mid.add(midCurl);
  }

  // Sweeping Obsidian Antennae & Gleaming 3-Spire Royal Hive Crown nested atop her curly hair!
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const antCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sgn * 0.05, 0.24, 0.07),
      new THREE.Vector3(sgn * 0.15, 0.40, 0.15),
      new THREE.Vector3(sgn * 0.27, 0.44, 0.06)
    ]);
    bones.head.add(makePartMesh(new THREE.TubeGeometry(antCurve, 8, 0.018, 5, false), VESPA_MATS.obsidian, `VESPA_ANTENNA_${side}`));
    const horn = makePartMesh(new THREE.ConeGeometry(0.042, 0.24, 6), VESPA_MATS.goldAmber, `VESPA_CROWN_HORN_${side}`);
    horn.position.set(sgn * 0.095, 0.33, 0.0);
    horn.rotation.z = -sgn * 0.30;
    bones.head.add(horn);
  }
  const crownApex = makePartMesh(new THREE.ConeGeometry(0.054, 0.28, 6), VESPA_MATS.goldLight, 'VESPA_CROWN_CENTER');
  crownApex.position.set(0, 0.37, 0.03);
  bones.head.add(crownApex);

  // 4. FOUR SWEPT-BACK PREDATORY HORNET BLADE WINGS (Branching Chitin Veins + Dark Stigma + Reactive Spell/Dive Overlays!)
  const wingSpellGlows = [];
  const wingDiveBlades = [];

  const wing_UL = addBone('wing_UL', bones.chest, 0.14, 0.23, -0.14);
  buildDetailedVespaWing(wing_UL, 'VESPA_WING_UPPER_L', true, 1, VESPA_MATS, wingSpellGlows, wingDiveBlades);
  wing_UL.rotation.set(0.18, 0.58, 0.28);

  const wing_UR = addBone('wing_UR', bones.chest, -0.14, 0.23, -0.14);
  buildDetailedVespaWing(wing_UR, 'VESPA_WING_UPPER_R', true, -1, VESPA_MATS, wingSpellGlows, wingDiveBlades);
  wing_UR.rotation.set(0.18, -0.58, -0.28);

  const wing_LL = addBone('wing_LL', bones.chest, 0.13, 0.11, -0.15);
  buildDetailedVespaWing(wing_LL, 'VESPA_WING_LOWER_L', false, 1, VESPA_MATS, wingSpellGlows, wingDiveBlades);
  wing_LL.rotation.set(0.12, 0.50, -0.18);

  const wing_LR = addBone('wing_LR', bones.chest, -0.13, 0.11, -0.15);
  buildDetailedVespaWing(wing_LR, 'VESPA_WING_LOWER_R', false, -1, VESPA_MATS, wingSpellGlows, wingDiveBlades);
  wing_LR.rotation.set(0.12, -0.50, 0.18);

  rig.wingSpellGlows = wingSpellGlows;
  rig.wingDiveBlades = wingDiveBlades;

  // 5. SCULPTED ROYAL QUEEN BEE ABDOMEN — Full Front Width Preserved (1.18), Rear/Back Depth Trimmed -15%!
  const abdomen = addBone('abdomen', bones.pelvis, 0, 0.03, -0.11);
  const segSpecs = [
    { y: -0.08, z: -0.12, r: 0.25, mat: VESPA_MATS.goldLight, id: 'VESPA_ABD_SEG_1' },
    { y: -0.25, z: -0.27, r: 0.35, mat: VESPA_MATS.obsidian,  id: 'VESPA_ABD_SEG_2' },
    { y: -0.46, z: -0.37, r: 0.36, mat: VESPA_MATS.goldAmber, id: 'VESPA_ABD_SEG_3' },
    { y: -0.66, z: -0.37, r: 0.30, mat: VESPA_MATS.obsidian,  id: 'VESPA_ABD_SEG_4' },
    { y: -0.83, z: -0.29, r: 0.22, mat: VESPA_MATS.goldLight, id: 'VESPA_ABD_SEG_5' },
    { y: -0.96, z: -0.17, r: 0.14, mat: VESPA_MATS.obsidian,  id: 'VESPA_ABD_SEG_6' }
  ];
  for (const s of segSpecs) {
    const seg = makePartMesh(new THREE.SphereGeometry(s.r, 14, 10), s.mat, s.id);
    // Keep front X-width (1.18) untouched; trim rear Z-depth -15% (1.38 -> 1.17) for a sleeker back profile!
    seg.scale.set(1.18, 0.84, 1.17);
    seg.position.set(0, s.y, s.z);
    abdomen.add(seg);
  }
  // Ornate gilded queen-hive band ridges trimmed -15% on rear projection while preserving front width!
  for (const [ry, rz, rr, idx] of [[-0.25, -0.27, 0.37, 0], [-0.46, -0.37, 0.38, 1], [-0.66, -0.37, 0.32, 2]]) {
    const ridge = makePartMesh(new THREE.TorusGeometry(rr, 0.024, 6, 16), VESPA_MATS.goldLight, `VESPA_ABD_RIDGE_${idx}`);
    ridge.rotation.x = Math.PI * 0.42;
    ridge.scale.set(1.16, 1.05, 1.0);
    ridge.position.set(0, ry, rz);
    abdomen.add(ridge);
  }

  const stinger = addBone('stinger', abdomen, 0, -1.04, -0.10);
  const stingerGeo = new THREE.ConeGeometry(0.056, 0.50, 6);
  stingerGeo.rotateX(Math.PI * 0.74);
  const stingerMesh = makePartMesh(stingerGeo, VESPA_MATS.stingerRed, 'VESPA_ROYAL_STINGER');
  stingerMesh.position.set(0, -0.08, 0.15);
  stinger.add(stingerMesh);

  // Sleek Muted Dusty-Crimson OHK Stinger Lance (visible ONLY on A07; non-emissive metallic finish so it bakes cleanly in KIZUNA ASCII style!)
  const ohkLanceGroup = new THREE.Group();
  ohkLanceGroup.name = 'VESPA_OHK_LANCE_GROUP';
  const ohkOuterGeo = new THREE.ConeGeometry(0.070, 0.96, 6);
  ohkOuterGeo.rotateX(Math.PI * 0.74);
  const ohkOuter = makePartMesh(ohkOuterGeo, VESPA_MATS.lanceCrimson, 'VESPA_OHK_CRIMSON_LANCE');
  ohkOuter.position.set(0, -0.18, 0.30);
  ohkLanceGroup.add(ohkOuter);
  const ohkCoreGeo = new THREE.ConeGeometry(0.032, 1.02, 5);
  ohkCoreGeo.rotateX(Math.PI * 0.74);
  const ohkCore = makePartMesh(ohkCoreGeo, VESPA_MATS.lanceCrimson, 'VESPA_OHK_LANCE_CORE');
  ohkCore.position.set(0, -0.19, 0.32);
  ohkLanceGroup.add(ohkCore);
  ohkLanceGroup.visible = false;
  stinger.add(ohkLanceGroup);
  rig.ohkLanceGroup = ohkLanceGroup;

  // 6. SLENDER GOLDEN CHITIN ARMS & HOVERING INSECTOID LEGS
  const cArmUp = [[0, 0.054], [0.5, 0.048], [1, 0.040]];
  const cArmLo = [[0, 0.046], [0.45, 0.056], [1, 0.036]];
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
  const legUp = [[0, 0.064], [0.5, 0.056], [1, 0.042]];
  const legLo = [[0, 0.046], [0.5, 0.038], [1, 0.026]];
  for (const [side, th, ca] of [['R', bones.thigh_R, bones.calf_R], ['L', bones.thigh_L, bones.calf_L]]) {
    th.add(makePartMesh(createTaperedLimbGeo(legUp, 0.36, 8), VESPA_MATS.obsidian, `VESPA_LEG_UP_${side}`));
    ca.add(makePartMesh(createTaperedLimbGeo(legLo, 0.34, 8), VESPA_MATS.honeyBronze, `VESPA_LEG_LO_${side}`));
  }

  addSocket('STINGER_TIP', stinger, 0, -0.22, 0.30);
  addSocket('WEAPON_TIP_R', stinger, 0, -0.22, 0.30);
  addSocket('COMMAND_CLAW', bones.hand_R, 0, -0.10, 0.11);
  addSocket('CROWN_APEX', bones.head, 0, 0.48, 0.03);
  addSocket('ABDOMEN_SAC', abdomen, 0, -0.38, -0.24);
  addSocket('WING_TIP_L', wing_UL, 1.34, 0.54, 0.01);
  addSocket('WING_TIP_R', wing_UR, -1.34, 0.54, 0.01);
  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);

  // Regal Hovering Wasp Monarch Stance
  bones.pelvis.position.y = 1.12;
  bones.upper_arm_R.rotation.set(-0.62, 0.14, -0.40);
  bones.forearm_R.rotation.set(-0.78, 0, 0);
  bones.upper_arm_L.rotation.set(-0.52, -0.14, 0.40);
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
  const buzz = Math.sin(f * 2.1) * 0.28;
  const isOhkAtk = atkId === 'A07';
  const windupEnd = isOhkAtk ? 8 : 5;
  const preBeatAmp = (f >= 1 && f <= windupEnd) ? Math.min(1, f / 2) : 0;
  const preAlt = (f % 2 === 0 ? 1 : -1) * preBeatAmp;
  const rapidFlap = preAlt * 0.62 + Math.sin(f * 3.05) * 0.22 * preBeatAmp;
  const rapidLift = preAlt * 0.26;
  const rapidPitch = -preAlt * 0.14;
  const setWingOverlays = (spellOn, diveOn, ohkLanceScale = 0) => {
    if (Array.isArray(rig.wingSpellGlows)) rig.wingSpellGlows.forEach((m) => { m.visible = spellOn; });
    if (Array.isArray(rig.wingDiveBlades)) rig.wingDiveBlades.forEach((m) => { m.visible = diveOn; });
    if (rig.ohkLanceGroup) {
      rig.ohkLanceGroup.visible = ohkLanceScale > 0.05;
      const sc = Math.max(0.05, ohkLanceScale || 1.0);
      rig.ohkLanceGroup.scale.set(sc, sc, sc);
    }
  };
  setWingOverlays(false, false, 0);

  let p = {};
  if (atkId === 'A01') {
    // A01 Loop-de-Loop Triangle Bees: Wings beat rapidly in windup (F01-F05) before launching 3 hornet triangle formation!
    const cmd = [0, 0.35, 0.72, 0.96, 1.0, 0.95, 0.88, 0.78, 0.60, 0.40, 0.22, 0.08, 0, 0, 0, 0][f];
    setWingOverlays(f >= 1 && f <= 11, false, 0);
    p = {
      liftY: cmd * 0.16 + Math.abs(rapidLift) * 0.10,
      spinePitch: -cmd * 0.20,
      armRFwd: cmd * 1.48, armROut: cmd * 0.50,
      armLFwd: cmd * 0.68, armLOut: cmd * 0.56,
      wingFlap: rapidFlap + buzz * 1.15 + cmd * 0.36,
      wingLift: cmd * 0.44 + rapidLift + Math.sin(f * 1.6) * 0.08 * cmd,
      wingPitch: -cmd * 0.20 + rapidPitch,
      hairFlow: -cmd * 0.45,
      abdomenCurl: -cmd * 0.28
    };
  } else if (atkId === 'A02') {
    // A02 Barbed Stinger Lunge: Rapid pre-attack wing-beats (F01-F05) -> aligned forward-low stinger lunge toward target!
    const w = [0, 0.35, 0.72, 0.95, 1.0, 0.88, -0.94, -1.0, -0.92, -0.72, -0.45, -0.22, -0.06, 0, 0, 0][f];
    const c = Math.max(0, w), s = Math.max(0, -w);
    setWingOverlays(f >= 1 && f <= 5, s > 0.35, 0);
    p = {
      lungeZ: -c * 0.22 + s * 0.48,
      liftY: c * 0.16 - s * 0.06 + Math.abs(rapidLift) * 0.08,
      pelvisPitch: -s * 0.14,
      spinePitch: -c * 0.22 + s * 0.22,
      armRFwd: -c * 0.25 + s * 0.64, armROut: s * 0.48,
      armLFwd: -c * 0.25 + s * 0.64, armLOut: s * 0.48,
      wingFlap: c * 0.42 - s * 0.74 + rapidFlap + buzz * 0.35,
      wingLift: c * 0.38 - s * 0.30 + rapidLift,
      wingPitch: -c * 0.16 + s * 0.44 + rapidPitch,
      hairFlow: s * 0.85 - c * 0.30,
      // Calibrated abdomenCurl (-0.74) keeps stinger pointing straight at target corridor level instead of rising above chest!
      abdomenCurl: c * 0.34 - s * 0.74,
      stingerThrust: s * 0.42, stingerPitch: s * 0.10
    };
  } else if (atkId === 'A03') {
    // A03 Linear Barbed Stinger Shot: Rapid pre-attack wing-beats -> abdomen aligned toward target sniper rail & fire!
    const snap = [0, 0.30, 0.68, 0.96, 1.0, 0.80, -0.92, -1.0, -0.82, -0.52, -0.24, -0.08, 0, 0, 0, 0][f];
    const c = Math.max(0, snap), s = Math.max(0, -snap);
    setWingOverlays(f >= 1 && f <= 9, s > 0.5, 0);
    p = {
      lungeZ: -c * 0.14 + s * 0.24,
      liftY: c * 0.08 + Math.abs(rapidLift) * 0.08,
      pelvisPitch: -s * 0.12,
      spinePitch: -c * 0.24 + s * 0.16,
      armRFwd: c * 0.42 - s * 0.30, armROut: 0.45 + c * 0.28,
      armLFwd: c * 0.42 - s * 0.30, armLOut: 0.45 + c * 0.28,
      wingFlap: c * 0.44 - s * 0.62 + rapidFlap + buzz * 0.4,
      wingLift: c * 0.34 - s * 0.22 + rapidLift,
      wingPitch: -c * 0.15 + s * 0.30 + rapidPitch,
      hairFlow: s * 0.68 - c * 0.25,
      abdomenCurl: c * 0.38 - s * 0.72,
      stingerThrust: s * 0.34, stingerPitch: s * 0.10
    };
  } else if (atkId === 'A04') {
    // A04 3 Side-Turret Hornets (ROYAL SUMMON): Fast pre-attack wing-beats -> wide monarch halo spread!
    const fl = [0, 0.35, 0.72, 0.96, 1.0, 1.0, 0.95, 0.85, 0.68, 0.45, 0.24, 0.08, 0, 0, 0, 0][f];
    setWingOverlays(f >= 1 && f <= 12, false, 0);
    p = {
      liftY: fl * 0.20 + Math.abs(rapidLift) * 0.08,
      spinePitch: -fl * 0.16,
      armRFwd: fl * 0.48, armROut: fl * 1.18,
      armLFwd: fl * 0.48, armLOut: fl * 1.18,
      wingFlap: rapidFlap + buzz * 0.80 + fl * 0.44,
      wingLift: fl * 0.54 + rapidLift + Math.cos(f * 1.5) * 0.08 * fl,
      wingPitch: -fl * 0.24 + rapidPitch,
      hairFlow: -fl * 0.55,
      abdomenCurl: -fl * 0.22
    };
  } else if (atkId === 'A05') {
    // A05 Interactive 1-HP Swarm Summon: Rapid windup wing-beats -> rhythmic swarm summon pulses!
    const active = (f >= 1 && f <= 13) ? 1 : 0;
    const sync = Math.sin((f - 1) * 0.85) * active;
    setWingOverlays(f >= 1 && f <= 12, false, 0);
    p = {
      lungeZ: Math.max(0, sync) * 0.18,
      liftY: sync * 0.16 + active * 0.10 + Math.abs(rapidLift) * 0.08,
      spinePitch: -active * 0.14 + Math.max(0, sync) * 0.16,
      armRFwd: 0.78 + sync * 0.52, armROut: 0.48 + Math.abs(sync) * 0.32,
      armLFwd: 0.78 + sync * 0.52, armLOut: 0.48 + Math.abs(sync) * 0.32,
      wingFlap: rapidFlap + sync * 0.56 + buzz * 0.85,
      wingLift: active * 0.40 + rapidLift + sync * 0.24,
      wingPitch: -active * 0.16 + rapidPitch + sync * 0.18,
      hairFlow: -active * 0.36 + sync * 0.32,
      abdomenCurl: -0.35 - Math.max(0, sync) * 0.30
    };
  } else if (atkId === 'A06') {
    // A06 Triple Stinger Dash Lunge: Rapid recoil/windup wing-beats + 3 forward stinger-first thrusts aligned cleanly to corridor!
    const thrust = [0, -0.38, 0.76, 1.0, 0.72, -0.36, 0.82, 1.0, 0.74, -0.34, 0.88, 1.0, 0.84, 0.40, 0.14, 0][f];
    const stab = Math.max(0, thrust);
    const recoil = Math.max(0, -thrust);
    const isDash = stab > 0.45;
    setWingOverlays(!isDash && f >= 1 && f <= 13, isDash, 0);
    p = {
      lungeZ: -recoil * 0.22 + stab * 0.44,
      liftY: recoil * 0.14 - stab * 0.04 + Math.abs(rapidLift) * 0.06,
      pelvisPitch: -stab * 0.15,
      spinePitch: -recoil * 0.20 + stab * 0.16,
      armRFwd: -recoil * 0.22 + stab * 0.54, armROut: 0.44 + recoil * 0.32,
      armLFwd: -recoil * 0.22 + stab * 0.54, armLOut: 0.44 + recoil * 0.32,
      wingFlap: (isDash ? (-0.78 + buzz * 0.20) : (0.46 + buzz * 0.45)) + rapidFlap * 0.75,
      wingLift: (isDash ? -0.30 : 0.42) + rapidLift * 0.75,
      wingPitch: (isDash ? 0.48 : -0.18) + rapidPitch * 0.75,
      hairFlow: stab * 0.90 - recoil * 0.32,
      // Calibrated abdomenCurl (-0.76) aligns stinger straight down the low target corridor on every stab!
      abdomenCurl: recoil * 0.36 - stab * 0.76,
      stingerThrust: stab * 0.46,
      stingerPitch: stab * 0.10
    };
  } else {
    // A07 Red Royal Stinger Charge (OHK): Intense rapid pre-charge wing-beats (F01-F08) -> straight target-aligned crimson lance charge!
    const lock = [0, 0.48, 0.92, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 0.55, 0.12, 0, 0, 0, 0, 0][f];
    const chg  = [0, 0, 0, 0, 0, 0, 0, 0, 0.18, 0.62, 0.94, 1.0, 1.0, 0.86, 0.44, 0][f];
    const aimHold = Math.min(1, lock + chg);
    const lanceScale = f >= 2 && f <= 14 ? (0.45 + 0.45 * Math.min(1, (f - 1) / 5) + chg * 0.18) : 0;
    setWingOverlays(f >= 1 && f <= 8, f >= 5 && f <= 14, lanceScale);
    p = {
      // Smooth continuous forward drive (zero choppy jumps!)
      lungeZ: -lock * 0.14 + chg * 0.50,
      liftY: lock * 0.05 - chg * 0.02 + Math.abs(rapidLift) * 0.06,
      // Gentle pelvis tilt + capped abdomen curl keeps stinger dead-level along target corridor height
      pelvisPitch: -aimHold * 0.13,
      spinePitch: -lock * 0.12 + chg * 0.10,
      headPitch: aimHold * 0.14,
      armRFwd: -aimHold * 0.38, armROut: 0.54 + lock * 0.22 - chg * 0.18,
      armLFwd: -aimHold * 0.38, armLOut: 0.54 + lock * 0.22 - chg * 0.18,
      // Rapid pre-charge buzzing wings (F01-F08) snapping into swept-back delta jet-wings during straight charge!
      wingFlap: lock * 0.22 - chg * 0.84 + rapidFlap * (1 - chg * 0.8) + buzz * 0.18,
      wingLift: lock * 0.40 - chg * 0.32 + rapidLift * (1 - chg * 0.8),
      wingPitch: -lock * 0.12 + chg * 0.52 + rapidPitch * (1 - chg * 0.8),
      hairFlow: chg * 1.00 - lock * 0.20,
      abdomenCurl: -aimHold * 0.66,
      stingerThrust: lock * 0.18 + chg * 0.42,
      stingerPitch: aimHold * 0.10
    };
  }
  applyAnatomicalPose(rig, p);
}

export const BATCH1_3D_REGISTRY = {
  isoka:      { createRig: createIsoka3DRig,      applyPose: applyIsokaAttackPose3D,      camSpec: { target: [0.0, 1.22, 0.0], halfHeight: 1.38, elevationDeg: 13 }, atkTargetY: 1.32, ohkCrimsonFrames: [6, 7, 8, 9, 10, 11, 12] },
  ronin:      { createRig: createRonin3DRig,      applyPose: applyRoninAttackPose3D,      camSpec: { target: [0.0, 1.22, 0.0], halfHeight: 1.38, elevationDeg: 13 }, atkTargetY: 1.32, ohkCrimsonFrames: [] },
  brinebeard: { createRig: createBrinebeard3DRig, applyPose: applyBrinebeardAttackPose3D, camSpec: { target: [0.0, 1.21, 0.0], halfHeight: 1.42, elevationDeg: 13 }, atkTargetY: 1.36, ohkCrimsonFrames: [] },
  conductor:  { createRig: createConductor3DRig,  applyPose: applyConductorAttackPose3D,  camSpec: { target: [0.0, 1.20, 0.0], halfHeight: 1.38, elevationDeg: 13 }, atkTargetY: 1.34, ohkCrimsonFrames: [] },
  vespa:      { createRig: createVespa3DRig,      applyPose: applyVespaAttackPose3D,      camSpec: { target: [0.0, 1.16, 0.0], halfHeight: 1.60, elevationDeg: 14 }, atkTargetY: 1.22, ohkCrimsonFrames: [6, 7, 8, 9, 10, 11, 12] }
};
