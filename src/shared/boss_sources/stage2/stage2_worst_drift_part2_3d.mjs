/**
 * KIZUNA STAGE-2 BESPOKE 3D REBUILD — WORST-DRIFT GROUP (PART 2 OF 2)
 *
 * Strictly concept-locked 1:1 to Contact Sheet 2 approved concepts:
 *   6. dreadnot   — Dreadnought: Dark obsidian-gunmetal mech, dome helm + ear-muffs + cyan T-visor, two-tier studded pauldrons, solid riveted waist, perforated back exhausts, studded right gauntlet, giant left plasma cannon + cyan matrix cone
 *   7. timeoracle — Time Oracle: Obsidian-charcoal robes w/ gold trim, pale-cyan hair + glowing eyes, bright sun-gold chest clock, open bell-sleeves & flanking gears
 *   8. thorndjinn — Thorn Elemental Djinn: Gaunt withered bark horror, wide sweeping bull-stag horns, forked shoulder branches, hollow dark ribcage & braided waist, splayed 4-fingered claws, wide spiraling ground root-tentacles
 *   9. leviathan  — Leviathan: Muscular Great-White shark-titan, pointed shark snout + toothy jaws, dorsal fin, scarred pecs, diagonal heavy iron anchor + chain, curved shark-serpent tail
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
  createExtrudedGeo
} from '../../kizuna_3d_skeletal_engine.mjs';
import {
  clampFrame,
  addSculptedHumanLimbs,
  applyCustom16FramePose
} from './stage2_pose_helpers.mjs';

/* ============================================================================
 * 6. DREADNOUGHT — Ancient Civilization Relic-Titan Modernized & Tainted by Evil
 * ============================================================================ */
const DREAD_MATS = {
  obsidianAlloy:{ baseHex: '#253247', shadowHex: '#0a101b', hiHex: '#5c7291', accentHex: '#d97706', bank: 'armor', detailPattern: 'filigree' },
  darkPlate:    { baseHex: '#121824', shadowHex: '#04060a', hiHex: '#2f3d54', bank: 'dark' },
  ancientGold:  { baseHex: '#d98a1c', shadowHex: '#5c3108', hiHex: '#fde68a', bank: 'gold' },
  verdigrisTeal:{ baseHex: '#0f766e', shadowHex: '#042f2e', hiHex: '#5eead4', bank: 'armor' },
  ivoryRelic:   { baseHex: '#cbd5e1', shadowHex: '#475569', hiHex: '#f8fafc', bank: 'metal' },
  cyanGlow:     { baseHex: '#38bdf8', shadowHex: '#0284c7', hiHex: '#e0f2fe', bank: 'glow', emissive: true },
  crimsonTaint: { baseHex: '#e11d48', shadowHex: '#881337', hiHex: '#fda4af', bank: 'glow', emissive: true },
  voidViolet:   { baseHex: '#9333ea', shadowHex: '#3b0764', hiHex: '#e9d5ff', bank: 'glow', emissive: true }
};

export function createDreadnought3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.00, spineH: 0.20, chestH: 0.26, neckY: 0.23,
    shoulderX: 0.45, shoulderY: 0.24, upperArmL: 0.39, forearmL: 0.39,
    hipX: 0.21, thighL: 0.49, calfL: 0.47
  });
  const { bones, addSocket } = rig;

  // 1. Ancient Relic Pelvis, Gilded Tassets & Corrupted Seal Belt
  const pelvisPlate = makePartMesh(new THREE.BoxGeometry(0.54, 0.25, 0.36), DREAD_MATS.darkPlate, 'DREAD_PELVIS_ARMOR');
  pelvisPlate.position.set(0, 0.04, 0);
  bones.pelvis.add(pelvisPlate);

  const groinPlate = makePartMesh(new THREE.BoxGeometry(0.22, 0.30, 0.42), DREAD_MATS.obsidianAlloy, 'DREAD_GROIN_GUARD');
  groinPlate.position.set(0, -0.04, 0.03);
  bones.pelvis.add(groinPlate);
  const groinInlay = makePartMesh(new THREE.BoxGeometry(0.08, 0.22, 0.04), DREAD_MATS.verdigrisTeal, 'DREAD_GROIN_TEAL');
  groinInlay.position.set(0, -0.04, 0.235);
  bones.pelvis.add(groinInlay);
  const groinGold = makePartMesh(new THREE.BoxGeometry(0.032, 0.24, 0.05), DREAD_MATS.ancientGold, 'DREAD_GROIN_FILIGREE');
  groinGold.position.set(0, -0.04, 0.245);
  bones.pelvis.add(groinGold);

  const waistBelt = makePartMesh(new THREE.BoxGeometry(0.60, 0.105, 0.41), DREAD_MATS.ancientGold, 'DREAD_WAIST_BELT');
  waistBelt.position.set(0, 0.15, 0.01);
  bones.pelvis.add(waistBelt);
  const beltSigil = makePartMesh(new THREE.OctahedronGeometry(0.072, 0), DREAD_MATS.crimsonTaint, 'DREAD_BELT_SIGIL', { forceGlyph: '@' });
  beltSigil.scale.set(1.1, 1.0, 0.55);
  beltSigil.position.set(0, 0.15, 0.225);
  bones.pelvis.add(beltSigil);
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const tasset = makePartMesh(new THREE.BoxGeometry(0.20, 0.31, 0.34), DREAD_MATS.obsidianAlloy, `DREAD_TASSET_${side}`);
    tasset.position.set(sgn * 0.28, -0.04, 0.01);
    tasset.rotation.z = sgn * 0.15;
    bones.pelvis.add(tasset);
    const tassetTrim = makePartMesh(new THREE.BoxGeometry(0.18, 0.042, 0.36), DREAD_MATS.ancientGold, `DREAD_TASSET_TRIM_${side}`);
    tassetTrim.position.set(sgn * 0.29, -0.17, 0.01);
    tassetTrim.rotation.z = sgn * 0.15;
    bones.pelvis.add(tassetTrim);
    const tassetTeal = makePartMesh(new THREE.BoxGeometry(0.12, 0.16, 0.04), DREAD_MATS.verdigrisTeal, `DREAD_TASSET_INLAY_${side}`);
    tassetTeal.position.set(sgn * 0.27, -0.03, 0.175);
    tassetTeal.rotation.z = sgn * 0.15;
    bones.pelvis.add(tassetTeal);
  }

  // 2. Segmented Relic Spine & Corrupted Conduit Ribs
  const abCore = makePartMesh(new THREE.BoxGeometry(0.46, 0.44, 0.33), DREAD_MATS.darkPlate, 'DREAD_ABDOMEN_CORE');
  abCore.position.set(0, 0.04, 0);
  bones.spine.add(abCore);
  for (let i = 0; i < 3; i++) {
    const abPlate = makePartMesh(new THREE.BoxGeometry(0.49 - i * 0.02, 0.10, 0.37), i === 1 ? DREAD_MATS.verdigrisTeal : DREAD_MATS.obsidianAlloy, `DREAD_AB_PLATE_${i}`);
    abPlate.position.set(0, -0.09 + i * 0.125, 0.025);
    bones.spine.add(abPlate);
    const abGold = makePartMesh(new THREE.BoxGeometry(0.24, 0.026, 0.04), DREAD_MATS.ancientGold, `DREAD_AB_TRIM_${i}`);
    abGold.position.set(0, -0.09 + i * 0.125, 0.212);
    bones.spine.add(abGold);
  }
  const abVein = makePartMesh(new THREE.BoxGeometry(0.036, 0.32, 0.04), DREAD_MATS.voidViolet, 'DREAD_AB_TAINT_VEIN', { forceGlyph: '|' });
  abVein.position.set(0, 0.04, 0.216);
  bones.spine.add(abVein);

  // 3. Ornate Ancient Temple Breastplate, Astrolabe Reactor & Corrupted Taint Veins
  const hull = makePartMesh(
    createUpwardLatheGeo([[0, 0.26], [0.45, 0.38], [0.85, 0.41], [1, 0.28]], 0.46, 12, 1.24, 0.90),
    DREAD_MATS.darkPlate, 'DREAD_TORSO_HULL'
  );
  hull.position.set(0, -0.08, 0);
  bones.chest.add(hull);

  const chestPlate = makePartMesh(new THREE.BoxGeometry(0.64, 0.34, 0.43), DREAD_MATS.obsidianAlloy, 'DREAD_BREASTPLATE');
  chestPlate.position.set(0, 0.15, 0.03);
  bones.chest.add(chestPlate);

  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const pec = makePartMesh(new THREE.BoxGeometry(0.23, 0.22, 0.14), DREAD_MATS.verdigrisTeal, `DREAD_PEC_PLATE_${side}`);
    pec.position.set(sgn * 0.20, 0.18, 0.215);
    pec.rotation.y = sgn * 0.16;
    bones.chest.add(pec);
    const pecGold = makePartMesh(new THREE.BoxGeometry(0.24, 0.038, 0.045), DREAD_MATS.ancientGold, `DREAD_PEC_GOLD_${side}`);
    pecGold.position.set(sgn * 0.20, 0.27, 0.275);
    pecGold.rotation.y = sgn * 0.16;
    bones.chest.add(pecGold);
    const pecVein = makePartMesh(new THREE.BoxGeometry(0.14, 0.022, 0.04), DREAD_MATS.crimsonTaint, `DREAD_PEC_TAINT_${side}`, { forceGlyph: '~' });
    pecVein.position.set(sgn * 0.19, 0.13, 0.285);
    pecVein.rotation.z = sgn * 0.35;
    bones.chest.add(pecVein);
  }

  // Sunken Ancient Astrolabe Reactor Core corrupted by crimson/violet malice
  const reactorRing = makePartMesh(new THREE.TorusGeometry(0.115, 0.022, 7, 16), DREAD_MATS.ancientGold, 'DREAD_REACTOR_ASTROLABE');
  reactorRing.position.set(0, 0.17, 0.265);
  bones.chest.add(reactorRing);
  const reactorCore = makePartMesh(new THREE.OctahedronGeometry(0.075, 0), DREAD_MATS.crimsonTaint, 'DREAD_REACTOR_CORE', { forceGlyph: '@' });
  reactorCore.scale.set(1.0, 1.15, 0.65);
  reactorCore.position.set(0, 0.17, 0.275);
  bones.chest.add(reactorCore);
  const reactorHalo = makePartMesh(new THREE.TorusGeometry(0.068, 0.012, 6, 12), DREAD_MATS.cyanGlow, 'DREAD_REACTOR_HALO', { forceGlyph: '=' });
  reactorHalo.position.set(0, 0.17, 0.292);
  bones.chest.add(reactorHalo);

  const collarRim = makePartMesh(new THREE.TorusGeometry(0.23, 0.044, 7, 16), DREAD_MATS.ancientGold, 'DREAD_COLLAR_GORGET');
  collarRim.rotation.x = Math.PI * 0.5;
  collarRim.scale.set(1.16, 0.94, 1.0);
  collarRim.position.set(0, 0.31, 0.02);
  bones.chest.add(collarRim);

  // 4. Twin Ancient Obelisk-Pylon Dorsal Capacitors w/ Gilded Resonance Rings & Void Corruption
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const housing = makePartMesh(new THREE.BoxGeometry(0.18, 0.24, 0.16), DREAD_MATS.obsidianAlloy, `DREAD_BACKPACK_BASE_${side}`);
    housing.position.set(sgn * 0.18, 0.04, -0.06);
    bones.back_prop.add(housing);

    const pylon = makePartMesh(new THREE.CylinderGeometry(0.044, 0.076, 0.52, 6), DREAD_MATS.darkPlate, `DREAD_OBELISK_PYLON_${side}`);
    pylon.position.set(sgn * 0.23, 0.28, -0.10);
    pylon.rotation.z = -sgn * 0.22;
    pylon.rotation.x = -0.18;
    bones.back_prop.add(pylon);

    const pylonGold = makePartMesh(new THREE.TorusGeometry(0.072, 0.015, 6, 10), DREAD_MATS.ancientGold, `DREAD_PYLON_RING_${side}`);
    pylonGold.rotation.x = Math.PI * 0.5 - 0.18;
    pylonGold.rotation.y = -sgn * 0.22;
    pylonGold.position.set(sgn * 0.25, 0.38, -0.12);
    bones.back_prop.add(pylonGold);

    const pylonCrystal = makePartMesh(new THREE.OctahedronGeometry(0.062, 0), DREAD_MATS.voidViolet, `DREAD_PYLON_CRYSTAL_${side}`, { forceGlyph: '*' });
    pylonCrystal.scale.set(0.85, 1.5, 0.85);
    pylonCrystal.position.set(sgn * 0.29, 0.54, -0.15);
    bones.back_prop.add(pylonCrystal);
  }

  // 5. Stepped Ancient-Relic Pauldrons (Obsidian + Verdigris Inlay + Tarnished Gold Crown + Taint Slits)
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const pLower = makePartMesh(new THREE.SphereGeometry(0.255, 11, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), DREAD_MATS.darkPlate, `DREAD_PAULDRON_LOWER_${side}`);
    pLower.scale.set(1.16, 0.90, 1.06);
    pLower.position.set(sgn * 0.46, 0.23, 0);
    pLower.rotation.z = -sgn * 0.30;
    bones.chest.add(pLower);

    const pUpper = makePartMesh(new THREE.SphereGeometry(0.232, 11, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), DREAD_MATS.obsidianAlloy, `DREAD_PAULDRON_UPPER_${side}`);
    pUpper.scale.set(1.14, 0.88, 1.04);
    pUpper.position.set(sgn * 0.43, 0.32, 0);
    pUpper.rotation.z = -sgn * 0.20;
    bones.chest.add(pUpper);

    const pInlay = makePartMesh(new THREE.BoxGeometry(0.16, 0.10, 0.26), DREAD_MATS.verdigrisTeal, `DREAD_PAULDRON_TEAL_${side}`);
    pInlay.position.set(sgn * 0.50, 0.30, 0);
    pInlay.rotation.z = -sgn * 0.38;
    bones.chest.add(pInlay);

    const trim = makePartMesh(new THREE.TorusGeometry(0.245, 0.026, 6, 14), DREAD_MATS.ancientGold, `DREAD_PAULDRON_RIM_${side}`);
    trim.rotation.y = Math.PI * 0.5;
    trim.rotation.x = -sgn * 0.22;
    trim.position.set(sgn * 0.44, 0.28, 0);
    bones.chest.add(trim);

    const pVein = makePartMesh(new THREE.BoxGeometry(0.035, 0.04, 0.28), DREAD_MATS.crimsonTaint, `DREAD_PAULDRON_TAINT_${side}`, { forceGlyph: '=' });
    pVein.position.set(sgn * 0.54, 0.26, 0);
    bones.chest.add(pVein);

    for (let sp = 0; sp < 2; sp++) {
      const fin = makePartMesh(new THREE.ConeGeometry(0.032, 0.14, 4), DREAD_MATS.ancientGold, `DREAD_PAULDRON_FIN_${side}_${sp}`);
      fin.position.set(sgn * (0.36 + sp * 0.11), 0.48 - sp * 0.04, 0.0);
      fin.rotation.z = -sgn * (0.18 + sp * 0.24);
      bones.chest.add(fin);
    }
    // Angled beveled relic hood-flanges breaking boxy torso corners into sharp ancient citadel silhouettes
    const hoodFlange = makePartMesh(
      createExtrudedGeo([[0, 0], [sgn * 0.20, 0.14], [sgn * 0.26, -0.04], [sgn * 0.10, -0.14]], 0.045, 0.008),
      DREAD_MATS.obsidianAlloy, `DREAD_HOOD_FLANGE_${side}`
    );
    hoodFlange.position.set(sgn * 0.24, 0.34, 0.14);
    hoodFlange.rotation.y = -sgn * 0.34;
    bones.chest.add(hoodFlange);
  }

  // 6. Ancient Sentinel Relic Helm (Obsidian + Ivory Faceplate + Gilded Crown Crest + Dual Cyan/Crimson Visor)
  const headCore = makePartMesh(new THREE.SphereGeometry(0.175, 10, 8), DREAD_MATS.darkPlate, 'DREAD_HEAD_CORE');
  headCore.position.set(0, 0.11, 0.02);
  bones.head.add(headCore);
  const chinGuard = makePartMesh(new THREE.BoxGeometry(0.22, 0.11, 0.20), DREAD_MATS.ivoryRelic, 'DREAD_CHIN_GUARD');
  chinGuard.position.set(0, 0.028, 0.075);
  bones.head.add(chinGuard);

  const dome = makePartMesh(new THREE.SphereGeometry(0.195, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.72), DREAD_MATS.obsidianAlloy, 'DREAD_HELM_DOME');
  dome.scale.set(1.05, 1.08, 1.12);
  dome.position.set(0, 0.128, 0.02);
  bones.head.add(dome);
  const helmCrest = makePartMesh(
    createExtrudedGeo([[-0.03, 0.0], [0.03, 0.0], [0.022, 0.16], [0.0, 0.22], [-0.022, 0.16]], 0.30, 0.005),
    DREAD_MATS.ancientGold, 'DREAD_HELM_CROWN_CREST'
  );
  helmCrest.position.set(0, 0.22, -0.13);
  bones.head.add(helmCrest);

  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const ear = makePartMesh(new THREE.CylinderGeometry(0.076, 0.076, 0.055, 10), DREAD_MATS.ancientGold, `DREAD_HELM_EAR_${side}`);
    ear.rotation.z = Math.PI * 0.5;
    ear.position.set(sgn * 0.205, 0.12, 0.01);
    bones.head.add(ear);
    const earGem = makePartMesh(new THREE.SphereGeometry(0.032, 6, 5), DREAD_MATS.voidViolet, `DREAD_EAR_GEM_${side}`, { forceGlyph: '@' });
    earGem.position.set(sgn * 0.235, 0.12, 0.01);
    bones.head.add(earGem);
  }
  const visorHoriz = makePartMesh(new THREE.BoxGeometry(0.215, 0.044, 0.065), DREAD_MATS.cyanGlow, 'DREAD_T_VISOR_H', { forceGlyph: '=' });
  visorHoriz.position.set(0, 0.145, 0.205);
  bones.head.add(visorHoriz);
  const visorVert = makePartMesh(new THREE.BoxGeometry(0.046, 0.12, 0.068), DREAD_MATS.crimsonTaint, 'DREAD_T_VISOR_V', { forceGlyph: '|' });
  visorVert.position.set(0, 0.102, 0.210);
  bones.head.add(visorVert);

  // 7. Armored Relic Limbs + Gilded Right War-Gauntlet + Verdigris Knee Greaves
  addSculptedHumanLimbs(bones, {
    upperArm: DREAD_MATS.darkPlate,
    forearm: DREAD_MATS.obsidianAlloy,
    trim: DREAD_MATS.ancientGold,
    skin: DREAD_MATS.obsidianAlloy,
    thigh: DREAD_MATS.darkPlate,
    calf: DREAD_MATS.obsidianAlloy,
    boots: DREAD_MATS.darkPlate
  }, 'DREAD', {
    upperArmL: 0.39, forearmL: 0.39, thighL: 0.49, calfL: 0.47,
    armScale: 1.54, legScale: 1.46, includeKneePads: true, bootStyle: 'greave'
  });

  const rGauntlet = makePartMesh(new THREE.CylinderGeometry(0.13, 0.12, 0.32, 8), DREAD_MATS.obsidianAlloy, 'DREAD_GAUNTLET_R');
  rGauntlet.position.set(-0.02, -0.22, 0.02);
  bones.forearm_R.add(rGauntlet);
  const rGauntletGold = makePartMesh(new THREE.TorusGeometry(0.132, 0.018, 6, 12), DREAD_MATS.ancientGold, 'DREAD_GAUNTLET_RING_R');
  rGauntletGold.rotation.x = Math.PI * 0.5;
  rGauntletGold.position.set(-0.02, -0.32, 0.02);
  bones.forearm_R.add(rGauntletGold);
  const rGauntletVein = makePartMesh(new THREE.BoxGeometry(0.032, 0.24, 0.04), DREAD_MATS.crimsonTaint, 'DREAD_GAUNTLET_VEIN_R', { forceGlyph: '|' });
  rGauntletVein.position.set(-0.145, -0.22, 0.04);
  bones.forearm_R.add(rGauntletVein);

  const rBigFist = makePartMesh(new THREE.DodecahedronGeometry(0.14, 0), DREAD_MATS.obsidianAlloy, 'DREAD_MECH_FIST_R');
  rBigFist.scale.set(1.06, 1.02, 1.12);
  rBigFist.position.set(0, -0.02, 0.03);
  bones.hand_R.add(rBigFist);
  for (let k = -1; k <= 1; k++) {
    const kn = makePartMesh(new THREE.BoxGeometry(0.038, 0.042, 0.05), DREAD_MATS.ancientGold, `DREAD_KNUCKLE_R_${k + 1}`);
    kn.position.set(k * 0.048, -0.04, 0.145);
    bones.hand_R.add(kn);
  }

  for (const [sgn, side, calf, foot] of [[-1, 'R', bones.calf_R, bones.foot_R], [1, 'L', bones.calf_L, bones.foot_L]]) {
    const kGold = makePartMesh(new THREE.OctahedronGeometry(0.058, 0), DREAD_MATS.ancientGold, `DREAD_KNEE_CREST_${side}`);
    kGold.scale.set(1.1, 1.25, 0.65);
    kGold.position.set(0, 0.01, 0.155);
    calf.add(kGold);
    const shinTeal = makePartMesh(new THREE.BoxGeometry(0.11, 0.24, 0.045), DREAD_MATS.verdigrisTeal, `DREAD_SHIN_TEAL_${side}`);
    shinTeal.position.set(0, -0.22, 0.125);
    calf.add(shinTeal);
    const bootRim = makePartMesh(new THREE.BoxGeometry(0.24, 0.072, 0.34), DREAD_MATS.ancientGold, `DREAD_BOOT_TRIM_${side}`);
    bootRim.position.set(0, -0.01, 0.06);
    foot.add(bootRim);
    void sgn;
  }

  // 8. Intricate Ancient-Civilization Relic Beam Cannon (Modernized & Tainted by Evil — Zero Bulky Cylinder!)
  // Sleek tapered fluted obsidian rail-prongs, exposed corrupted crimson/violet crystal accelerator chamber,
  // 4 golden astrolabe stabilizer rings, verdigris rune cooling fins, and multi-prong focal emitter!
  const cannonGroup = new THREE.Group();
  cannonGroup.name = 'DREAD_CANNON_MOUNT';
  cannonGroup.position.set(0.02, 0.14, -0.02);

  // Armored beveled relic breech cradle gripping the forearm
  const breech = makePartMesh(new THREE.CylinderGeometry(0.125, 0.145, 0.24, 8), DREAD_MATS.obsidianAlloy, 'DREAD_RELIC_BREECH', { partLayer: 'WEAPON' });
  breech.position.set(0, 0.02, 0);
  cannonGroup.add(breech);
  const breechGold = makePartMesh(new THREE.TorusGeometry(0.145, 0.020, 6, 12), DREAD_MATS.ancientGold, 'DREAD_BREECH_COLLAR', { partLayer: 'WEAPON' });
  breechGold.rotation.x = Math.PI * 0.5;
  breechGold.position.set(0, -0.08, 0);
  cannonGroup.add(breechGold);

  // Exposed Corrupted Crystal Accelerator Chamber (floating tainted prism inside 4 curved golden ribs!)
  const crystalCore = makePartMesh(new THREE.OctahedronGeometry(0.082, 0), DREAD_MATS.crimsonTaint, 'DREAD_CANNON_CRYSTAL_CORE', { partLayer: 'WEAPON', forceGlyph: '@' });
  crystalCore.scale.set(0.85, 1.85, 0.85);
  crystalCore.position.set(0, -0.26, 0);
  cannonGroup.add(crystalCore);
  const crystalSheath = makePartMesh(new THREE.OctahedronGeometry(0.052, 0), DREAD_MATS.voidViolet, 'DREAD_CANNON_VOID_SHARD', { partLayer: 'WEAPON', forceGlyph: '*' });
  crystalSheath.scale.set(0.7, 2.3, 0.7);
  crystalSheath.position.set(0, -0.42, 0);
  cannonGroup.add(crystalSheath);

  // 4 Graceful Curved Ancient Bronze-Gold Chamber Ribs + Verdigris Cooling Vanes
  for (let r = 0; r < 4; r++) {
    const a = (r / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.12, -0.08, Math.sin(a) * 0.12),
      new THREE.Vector3(Math.cos(a) * 0.155, -0.26, Math.sin(a) * 0.155),
      new THREE.Vector3(Math.cos(a) * 0.095, -0.46, Math.sin(a) * 0.095)
    ]);
    cannonGroup.add(makePartMesh(new THREE.TubeGeometry(ribCurve, 8, 0.015, 5, false), DREAD_MATS.ancientGold, `DREAD_CANNON_RIB_${r}`, { partLayer: 'WEAPON' }));

    const vane = makePartMesh(new THREE.BoxGeometry(0.022, 0.22, 0.075), DREAD_MATS.verdigrisTeal, `DREAD_CANNON_VANE_${r}`, { partLayer: 'WEAPON' });
    vane.position.set(Math.cos(a) * 0.135, -0.22, Math.sin(a) * 0.135);
    vane.rotation.y = -a;
    cannonGroup.add(vane);
  }

  // Twin Tapered Fluted Obsidian Rail-Barrels framing a glowing cyan/crimson plasma conduit
  for (const [rsgn, rSide] of [[-1, 'A'], [1, 'B']]) {
    const rail = makePartMesh(new THREE.BoxGeometry(0.044, 0.56, 0.085), DREAD_MATS.obsidianAlloy, `DREAD_RAIL_BARREL_${rSide}`, { partLayer: 'WEAPON' });
    rail.position.set(rsgn * 0.082, -0.54, 0);
    rail.rotation.z = -rsgn * 0.045; // tapers gracefully toward the tip!
    cannonGroup.add(rail);

    const railTrim = makePartMesh(new THREE.BoxGeometry(0.018, 0.52, 0.095), DREAD_MATS.ancientGold, `DREAD_RAIL_GOLD_${rSide}`, { partLayer: 'WEAPON' });
    railTrim.position.set(rsgn * 0.102, -0.54, 0);
    railTrim.rotation.z = -rsgn * 0.045;
    cannonGroup.add(railTrim);
  }

  // Internal slender cyan/crimson corrupted energy channel running down the rail gap
  const energyRod = makePartMesh(new THREE.CylinderGeometry(0.022, 0.032, 0.56, 8), DREAD_MATS.cyanGlow, 'DREAD_CANNON_ENERGY_CHANNEL', { partLayer: 'WEAPON', forceGlyph: '|' });
  energyRod.position.set(0, -0.56, 0);
  cannonGroup.add(energyRod);

  // Triple Concentric Ancient Astrolabe Focusing Halos (graduated radii, sleek relic elegance!)
  const haloSpecs = [
    { y: -0.44, rad: 0.145, tube: 0.016, mat: DREAD_MATS.ancientGold, tilt: 0.12 },
    { y: -0.64, rad: 0.122, tube: 0.014, mat: DREAD_MATS.cyanGlow,    tilt: -0.14 },
    { y: -0.80, rad: 0.098, tube: 0.013, mat: DREAD_MATS.crimsonTaint,tilt: 0.10 }
  ];
  haloSpecs.forEach((hs, idx) => {
    const halo = makePartMesh(new THREE.TorusGeometry(hs.rad, hs.tube, 6, 16), hs.mat, `DREAD_ASTROLABE_HALO_${idx}`, { partLayer: 'WEAPON' });
    halo.rotation.x = Math.PI * 0.5 + hs.tilt;
    halo.position.set(0, hs.y, 0);
    cannonGroup.add(halo);
  });

  // 4 Sharp Gilded Emitter Petals focusing a razor-clean corrupted focal star at the muzzle!
  for (let p = 0; p < 4; p++) {
    const a = (p / 4) * Math.PI * 2;
    const petal = makePartMesh(new THREE.ConeGeometry(0.022, 0.16, 4), DREAD_MATS.ancientGold, `DREAD_MUZZLE_PETAL_${p}`, { partLayer: 'WEAPON' });
    petal.rotation.x = Math.PI + Math.sin(a) * 0.22;
    petal.rotation.z = -Math.cos(a) * 0.22;
    petal.position.set(Math.cos(a) * 0.068, -0.84, Math.sin(a) * 0.068);
    cannonGroup.add(petal);
  }
  const muzzleSpark = makePartMesh(new THREE.OctahedronGeometry(0.056, 0), DREAD_MATS.crimsonTaint, 'DREAD_CANNON_FOCAL_CORE', { partLayer: 'WEAPON', forceGlyph: '@' });
  muzzleSpark.position.set(0, -0.86, 0);
  cannonGroup.add(muzzleSpark);
  const muzzlePin = makePartMesh(new THREE.OctahedronGeometry(0.032, 0), DREAD_MATS.cyanGlow, 'DREAD_CANNON_FOCAL_PIN', { partLayer: 'WEAPON', forceGlyph: '*' });
  muzzlePin.position.set(0, -0.92, 0);
  cannonGroup.add(muzzlePin);

  bones.weapon_L.add(cannonGroup);

  // Heavy battle-ready wide stance with relic beam cannon leveled forward (+Z)
  bones.upper_arm_L.rotation.set(-0.34, 0, 0.18);
  bones.forearm_L.rotation.set(-0.62, 0, 0);
  bones.upper_arm_R.rotation.set(-0.22, 0, -0.22);
  bones.forearm_R.rotation.set(-0.42, 0, 0);
  bones.thigh_R.rotation.set(-0.14, -0.10, -0.10);
  bones.calf_R.rotation.set(0.22, 0, 0);
  bones.thigh_L.rotation.set(0.10, 0.10, 0.10);
  bones.calf_L.rotation.set(0.14, 0, 0);

  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', bones.chest, 0, 0.17, 0.30);
  addSocket('CROWN_APEX', bones.head, 0, 0.38, 0.02);
  addSocket('WEAPON_GRIP_R', bones.forearm_R, 0, -0.10, 0.04);
  addSocket('WEAPON_TIP_R', bones.hand_R, 0, -0.04, 0.14);
  addSocket('WEAPON_GRIP_L', cannonGroup, 0, -0.10, 0);
  addSocket('HAND_CAST_L', cannonGroup, 0, -0.92, 0.02);
  addSocket('BACK_WING_L', bones.back_prop, 0.28, 0.52, -0.14);
  addSocket('BACK_WING_R', bones.back_prop, -0.28, 0.52, -0.14);

  captureRestPose(rig);
  return rig;
}

export function applyDreadnoughtPose3D(rig, atkId, fi) {
  const f = clampFrame(fi);
  const w1 = [0, 0.30, 0.62, 0.90, 1.0, 0.92, 0.30, -0.82, -1.0, -0.86, -0.58, -0.32, -0.14, -0.04, 0, 0][f];
  const wind = Math.max(0, w1);
  const strike = Math.max(0, -w1);

  if (atkId === 'A01') {
    // A01 Samus Plasma Orb: Crisp left-arm cannon level forward & punchy plasma recoil
    applyAnatomicalPose(rig, {
      lungeZ: -wind * 0.10 + strike * 0.20,
      pelvisYaw: -strike * 0.26,
      spineYaw: wind * 0.24 - strike * 0.34,
      spinePitch: -strike * 0.12,
      armLFwd: wind * 0.42 + strike * 0.88,
      armLOut: 0.18,
      elbowLBend: wind * 0.24 - strike * 0.22,
      armRFwd: -strike * 0.24,
      armROut: 0.18
    });
  } else if (atkId === 'A02') {
    // A02 4s Charged Giant Plasma: Deep braced stance holding charging cannon -> heavy kickback blast
    const chg = [0, 0.22, 0.46, 0.72, 0.92, 1.0, 0.96, 0.30, 0, 0, 0, 0, 0, 0, 0, 0][f];
    const rel = [0, 0, 0, 0, 0, 0, 0.24, 0.92, 1.0, 0.86, 0.56, 0.32, 0.16, 0.06, 0, 0][f];
    applyAnatomicalPose(rig, {
      liftY: -chg * 0.06,
      lungeZ: -chg * 0.12 - rel * 0.16,
      pelvisYaw: chg * 0.24 - rel * 0.38,
      spineYaw: chg * 0.32 - rel * 0.48,
      spinePitch: chg * 0.16 - rel * 0.28,
      armLFwd: chg * 0.62 + rel * 1.15,
      armLOut: 0.24,
      elbowLBend: chg * 0.45 - rel * 0.35,
      armRFwd: chg * 0.48 - rel * 0.22,
      armROut: 0.34,
      kneeRBend: chg * 0.26 + rel * 0.28,
      kneeLBend: chg * 0.24
    });
  } else if (atkId === 'A03' || atkId === 'A04') {
    // A03 Thin Red Laser / A04 Heavy Charge Beam: Cannon locks forward across sweeping firing arc
    const sweep = Math.sin((f / 15) * Math.PI * 2) * 0.34;
    const heavyScale = atkId === 'A04' ? 1.25 : 0.88;
    applyAnatomicalPose(rig, {
      liftY: -0.05 * heavyScale,
      lungeZ: -0.10,
      pelvisYaw: -0.28 + sweep,
      spineYaw: -0.36 + sweep * 1.2,
      spinePitch: 0.12 * heavyScale,
      armLFwd: 0.92 * heavyScale,
      armLOut: 0.14,
      elbowLBend: -0.18,
      armRFwd: atkId === 'A04' ? 0.56 : 0.12,
      armROut: 0.24
    });
  } else if (atkId === 'A05') {
    // A05 3-Zone Rocket Barrage: Leans chassis back aiming twin dorsal exhaust launchers skyward
    const salvo = Math.sin((f / 15) * Math.PI);
    applyAnatomicalPose(rig, {
      liftY: -salvo * 0.08,
      spinePitch: -salvo * 0.34,
      headPitch: -salvo * 0.22,
      armLFwd: salvo * 0.45,
      armLOut: 0.32 + salvo * 0.30,
      armRFwd: salvo * 0.35,
      armROut: 0.32 + salvo * 0.30,
      kneeRBend: salvo * 0.30,
      kneeLBend: salvo * 0.30
    });
  } else if (atkId === 'A06') {
    // A06 Cluster Homing 4-Missiles: Braced crouch rotating torso left-right launching salvos
    const rot = Math.sin((f / 15) * Math.PI * 2) * 0.45;
    applyAnatomicalPose(rig, {
      liftY: -0.08,
      pelvisYaw: rot * 0.65,
      spineYaw: rot,
      spinePitch: 0.16,
      armLFwd: 0.72,
      armLOut: 0.38,
      armRFwd: 0.48,
      armROut: 0.38,
      kneeRBend: 0.24,
      kneeLBend: 0.24
    });
  } else {
    // A07 10s Proximity Landmine (OHK): Heavy right-arm pitch tossing armored mine forward -> braced blast shield!
    const chg = [0, 0.18, 0.38, 0.58, 0.76, 0.90, 0.98, 1.0, 0.92, 0.22, 0, 0, 0, 0, 0, 0][f];
    const rel = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.28, 0.96, 1.0, 0.88, 0.56, 0.24, 0][f];
    applyAnatomicalPose(rig, {
      liftY: -chg * 0.10 + rel * 0.04,
      lungeZ: -chg * 0.12 + rel * 0.30,
      pelvisYaw: -chg * 0.38 + rel * 0.52,
      spineYaw: -chg * 0.46 + rel * 0.62,
      spinePitch: -chg * 0.14 + rel * 0.36,
      armRFwd: chg * 1.40 + rel * 0.88,
      armROut: 0.32,
      elbowRBend: chg * 0.58 - rel * 0.42,
      armLFwd: rel * 0.65,
      armLOut: 0.28,
      thighRFwd: rel * 0.38,
      kneeRBend: chg * 0.26 + rel * 0.28
    });
  }
}

/* ============================================================================
 * 7. TIME ORACLE — Draped Indigo Wizard + Giant Chest Clock + Towering Shoulder Gears
 * ============================================================================ */
const ORACLE_MATS = {
  robe:     { baseHex: '#1f2533', shadowHex: '#07090f', hiHex: '#52617c', accentHex: '#e2a93b', bank: 'cloth', detailPattern: 'pleats' },
  hatTrim:  { baseHex: '#2b3244', shadowHex: '#0d1018', hiHex: '#667696', accentHex: '#facc15', bank: 'armor', detailPattern: 'filigree' },
  brass:    { baseHex: '#e2a93b', shadowHex: '#6d470d', hiHex: '#fef08a', accentHex: '#ffffff', bank: 'gold', detailPattern: 'filigree' },
  tealGear: { baseHex: '#3e8c94', shadowHex: '#133a3f', hiHex: '#84d8df', bank: 'metal' },
  clockGlow:{ baseHex: '#fde047', shadowHex: '#ca8a04', hiHex: '#fff9c4', accentHex: '#ffffff', bank: 'glow', emissive: true },
  clockHand:{ baseHex: '#0b0e17', shadowHex: '#020306', hiHex: '#252c3f', bank: 'dark' },
  cyanHair: { baseHex: '#9fe6eb', shadowHex: '#3f7c85', hiHex: '#e4fcff', accentHex: '#ffffff', bank: 'hair', detailPattern: 'hair_waves' },
  cyanEye:  { baseHex: '#7ef3ff', shadowHex: '#0284c7', hiHex: '#ffffff', bank: 'glow', emissive: true },
  shadow:   { baseHex: '#05060b', shadowHex: '#010103', hiHex: '#181c2c', bank: 'dark' }
};

function buildClockworkGear(radius, thickness, teethCount, mat, prefix) {
  const g = new THREE.Group();
  g.add(makePartMesh(new THREE.TorusGeometry(radius, thickness, 6, 20), mat, `${prefix}_RIM`));
  const hub = makePartMesh(new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, thickness * 1.4, 8), mat, `${prefix}_HUB`);
  hub.rotation.x = Math.PI * 0.5;
  g.add(hub);
  for (let s = 0; s < 4; s++) {
    const spoke = makePartMesh(new THREE.BoxGeometry(radius * 1.85, thickness * 0.7, thickness * 0.8), mat, `${prefix}_SPOKE_${s}`);
    spoke.rotation.z = (s / 4) * Math.PI;
    g.add(spoke);
  }
  for (let i = 0; i < teethCount; i++) {
    const a = (i / teethCount) * Math.PI * 2;
    const tooth = makePartMesh(new THREE.BoxGeometry(thickness * 1.35, radius * 0.24, thickness * 1.2), mat, `${prefix}_TOOTH_${i}`);
    tooth.position.set(Math.cos(a) * (radius + radius * 0.11), Math.sin(a) * (radius + radius * 0.11), 0);
    tooth.rotation.z = a - Math.PI * 0.5;
    g.add(tooth);
  }
  return g;
}

export function createTimeOracle3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.16, spineH: 0.22, chestH: 0.26, neckY: 0.24,
    shoulderX: 0.26, shoulderY: 0.20, upperArmL: 0.36, forearmL: 0.36,
    hipX: 0.12, thighL: 0.56, calfL: 0.56
  });
  const { bones, addSocket } = rig;

  // 1. Continuous Draped Obsidian-Charcoal Wizard Robe (pelvis -> spine -> chest, ZERO waist gap!)
  const skirt = makePartMesh(
    createUpwardLatheGeo([[0, 0.54], [0.22, 0.44], [0.55, 0.31], [0.85, 0.22], [1, 0.21]], 1.24, 16, 1.08, 0.90),
    ORACLE_MATS.robe, 'TIME_PLEATED_ROBE'
  );
  skirt.position.set(0, -1.16, 0);
  bones.pelvis.add(skirt);

  // Subtle gold trim along the sweeping bottom hem
  const hemTrim = makePartMesh(new THREE.TorusGeometry(0.54, 0.022, 6, 22), ORACLE_MATS.brass, 'TIME_ROBE_HEM_GOLD');
  hemTrim.rotation.x = Math.PI * 0.5;
  hemTrim.scale.set(1.06, 0.88, 1.0);
  hemTrim.position.set(0, -1.13, 0);
  bones.pelvis.add(hemTrim);

  // Spine-waist bridge + gold-trimmed vertical sash drapes eliminating any torso split
  const waistBridge = makePartMesh(
    createUpwardLatheGeo([[0, 0.23], [0.45, 0.20], [1, 0.24]], 0.58, 14, 1.04, 0.88),
    ORACLE_MATS.robe, 'TIME_WAIST_BRIDGE'
  );
  waistBridge.position.set(0, -0.26, 0);
  bones.spine.add(waistBridge);

  const beltTrim = makePartMesh(new THREE.TorusGeometry(0.21, 0.024, 6, 16), ORACLE_MATS.brass, 'TIME_WAIST_TRIM');
  beltTrim.rotation.x = Math.PI * 0.5;
  beltTrim.scale.set(1.04, 0.88, 1.0);
  beltTrim.position.set(0, 0.02, 0.01);
  bones.spine.add(beltTrim);

  bones.skirt_back.add(makePartMesh(
    createCurvedPanelGeo((v) => 0.46 + v * 0.54, (v) => -0.04 - v * 0.20, () => 0, 1.14, 7, 5, 0.08),
    ORACLE_MATS.robe, 'TIME_CLOAK_BACK'
  ));
  const chestBody = makePartMesh(createUpwardLatheGeo([[0, 0.18], [0.55, 0.25], [1, 0.19]], 0.38, 14, 1.06, 0.90), ORACLE_MATS.robe, 'TIME_TORSO');
  chestBody.position.set(0, -0.08, 0);
  bones.chest.add(chestBody);

  // 2. Luminous Sun-Gold Chest Clock Dial + Contrasting Black Hands (1:1 oracle concept!)
  const clockDial = makePartMesh(new THREE.CylinderGeometry(0.285, 0.285, 0.065, 22), ORACLE_MATS.clockGlow, 'TIME_CHEST_CLOCK_DIAL');
  clockDial.rotation.x = Math.PI * 0.5;
  clockDial.position.set(0, 0.12, 0.235);
  bones.chest.add(clockDial);
  const clockBezel = makePartMesh(new THREE.TorusGeometry(0.295, 0.032, 7, 24), ORACLE_MATS.brass, 'TIME_CHEST_CLOCK_BEZEL');
  clockBezel.position.set(0, 0.12, 0.264);
  bones.chest.add(clockBezel);
  for (let h = 0; h < 12; h++) {
    const a = (h / 12) * Math.PI * 2;
    const tick = makePartMesh(new THREE.BoxGeometry(0.022, 0.048, 0.026), ORACLE_MATS.clockHand, `TIME_DIAL_NUMERAL_${h}`);
    tick.position.set(Math.sin(a) * 0.230, 0.12 + Math.cos(a) * 0.230, 0.268);
    tick.rotation.z = -a;
    bones.chest.add(tick);
  }
  const clockPivot = makePartMesh(new THREE.CylinderGeometry(0.034, 0.034, 0.036, 8), ORACLE_MATS.clockHand, 'TIME_CLOCK_CENTER');
  clockPivot.rotation.x = Math.PI * 0.5;
  clockPivot.position.set(0, 0.12, 0.278);
  bones.chest.add(clockPivot);

  const hourHandGroup = new THREE.Group();
  hourHandGroup.position.set(0, 0.12, 0.282);
  const hourMesh = makePartMesh(new THREE.BoxGeometry(0.038, 0.155, 0.024), ORACLE_MATS.clockHand, 'TIME_CLOCK_HOUR_HAND');
  hourMesh.position.set(0, 0.065, 0);
  hourHandGroup.add(hourMesh);
  hourHandGroup.rotation.z = 0.85;
  bones.chest.add(hourHandGroup);

  const minHandGroup = new THREE.Group();
  minHandGroup.position.set(0, 0.12, 0.288);
  const minMesh = makePartMesh(new THREE.BoxGeometry(0.028, 0.210, 0.024), ORACLE_MATS.clockHand, 'TIME_CLOCK_MIN_HAND');
  minMesh.position.set(0, 0.088, 0);
  minHandGroup.add(minMesh);
  minHandGroup.rotation.z = -0.72;
  bones.chest.add(minHandGroup);
  rig.clockHands = { hourHandGroup, minHandGroup };

  // 3. Brass & Oxidized-Teal Clockwork Gears Flanking Both Sides from Above Shoulders Down to Hips
  rig.flankGears = [];
  const chestGearConfigs = [
    [-0.58, 0.36, -0.18, 0.27, 0.028, 8,  ORACLE_MATS.brass,    'TIME_GEAR_TOP_R'],
    [ 0.58, 0.36, -0.18, 0.25, 0.028, 8,  ORACLE_MATS.tealGear, 'TIME_GEAR_TOP_L'],
    [-0.64, 0.02, -0.20, 0.29, 0.030, 10, ORACLE_MATS.tealGear, 'TIME_GEAR_MID_R'],
    [ 0.62, 0.00, -0.20, 0.27, 0.030, 10, ORACLE_MATS.brass,    'TIME_GEAR_MID_L'],
    [-0.44, 0.58, -0.24, 0.19, 0.022, 7,  ORACLE_MATS.tealGear, 'TIME_GEAR_BACK_R'],
    [ 0.44, 0.58, -0.24, 0.19, 0.022, 7,  ORACLE_MATS.brass,    'TIME_GEAR_BACK_L']
  ];
  for (const [gx, gy, gz, r, th, teeth, mat, gid] of chestGearConfigs) {
    const gr = buildClockworkGear(r, th, teeth, mat, gid);
    gr.position.set(gx, gy, gz);
    bones.chest.add(gr);
    rig.flankGears.push(gr);
  }
  const hipGearConfigs = [
    [-0.60, -0.26, -0.16, 0.26, 0.028, 8, ORACLE_MATS.brass,    'TIME_GEAR_HIP_R'],
    [ 0.60, -0.28, -0.16, 0.25, 0.028, 8, ORACLE_MATS.tealGear, 'TIME_GEAR_HIP_L']
  ];
  for (const [gx, gy, gz, r, th, teeth, mat, gid] of hipGearConfigs) {
    const gr = buildClockworkGear(r, th, teeth, mat, gid);
    gr.position.set(gx, gy, gz);
    bones.pelvis.add(gr);
    rig.flankGears.push(gr);
  }

  // 4. Deep Shadow Hood + Piercing Cyan Diamond Eyes + Pale-Cyan Hair Shawl + Wide Pointed Wizard Hat
  const cowl = makePartMesh(new THREE.SphereGeometry(0.145, 10, 8), ORACLE_MATS.shadow, 'TIME_HOOD_SHADOW');
  cowl.position.set(0, 0.11, 0.02);
  bones.head.add(cowl);
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const eye = makePartMesh(new THREE.OctahedronGeometry(0.034, 0), ORACLE_MATS.cyanEye, `TIME_EYE_${side}`, { forceGlyph: '@' });
    eye.scale.set(1.28, 0.72, 0.85);
    eye.position.set(sgn * 0.054, 0.125, 0.160);
    bones.head.add(eye);

    // Pale-cyan hair/shawl drapes sweeping cleanly forward from under the hat onto shoulders!
    const hairCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sgn * 0.10, 0.22, 0.06),
      new THREE.Vector3(sgn * 0.17, 0.08, 0.10),
      new THREE.Vector3(sgn * 0.23, -0.06, 0.11),
      new THREE.Vector3(sgn * 0.27, -0.22, 0.08)
    ]);
    bones.head.add(makePartMesh(new THREE.TubeGeometry(hairCurve, 10, 0.058, 6, false), ORACLE_MATS.cyanHair, `TIME_CYAN_HAIR_LOCK_${side}`));
  }
  const hairMantle = makePartMesh(
    createCurvedPanelGeo((v) => 0.38 + v * 0.24, (v) => -0.04 - v * 0.12, () => 0, 0.38, 5, 4, 0.06),
    ORACLE_MATS.cyanHair, 'TIME_CYAN_SHAWL_BACK'
  );
  hairMantle.position.set(0, 0.24, -0.04);
  bones.chest.add(hairMantle);

  const hatBrim = makePartMesh(new THREE.CylinderGeometry(0.34, 0.37, 0.026, 16), ORACLE_MATS.hatTrim, 'TIME_WIZARD_BRIM');
  hatBrim.position.set(0, 0.24, -0.01);
  hatBrim.rotation.x = -0.05;
  bones.head.add(hatBrim);
  const hatCone = makePartMesh(new THREE.ConeGeometry(0.170, 0.46, 12), ORACLE_MATS.hatTrim, 'TIME_WIZARD_CONE');
  hatCone.position.set(0, 0.46, -0.03);
  hatCone.rotation.x = -0.14;
  hatCone.rotation.z = -0.10;
  bones.head.add(hatCone);
  const hatTip = makePartMesh(new THREE.ConeGeometry(0.070, 0.19, 8), ORACLE_MATS.hatTrim, 'TIME_WIZARD_BENT_TIP');
  hatTip.position.set(0.07, 0.62, -0.08);
  hatTip.rotation.z = -0.68;
  bones.head.add(hatTip);
  const hatGear = buildClockworkGear(0.082, 0.016, 8, ORACLE_MATS.brass, 'TIME_HAT_GEAR');
  hatGear.position.set(0.0, 0.33, 0.165);
  bones.head.add(hatGear);

  // 5. Open Draped Wizard Bell-Sleeves & Glowing Golden Hands (Clean symmetrical prophet silhouette!)
  addSculptedHumanLimbs(bones, {
    upperArm: ORACLE_MATS.robe,
    forearm: ORACLE_MATS.hatTrim,
    trim: ORACLE_MATS.brass,
    skin: ORACLE_MATS.brass
  }, 'TIME', {
    upperArmL: 0.36, forearmL: 0.36, armScale: 1.06, includeLegs: false
  });
  for (const [sgn, side, fArm] of [[-1, 'R', bones.forearm_R], [1, 'L', bones.forearm_L]]) {
    const bellSleeve = makePartMesh(
      createTaperedLimbGeo([[0, 0.09], [0.5, 0.16], [1, 0.24]], 0.38, 12, 1.0, 1.15),
      ORACLE_MATS.robe, `TIME_BELL_SLEEVE_${side}`
    );
    bellSleeve.position.set(0, -0.02, 0);
    fArm.add(bellSleeve);
    const bellGoldTrim = makePartMesh(new THREE.TorusGeometry(0.22, 0.020, 6, 16), ORACLE_MATS.brass, `TIME_SLEEVE_GOLD_${side}`);
    bellGoldTrim.rotation.x = Math.PI * 0.5;
    bellGoldTrim.position.set(0, -0.37, 0);
    fArm.add(bellGoldTrim);
    void sgn;
  }

  // Attack-only Clockwork Execution Pendulum Spear (hidden in neutral to match oracle.json!)
  const attackFocus = new THREE.Group();
  attackFocus.position.set(0, 0, 0.05);
  attackFocus.add(makePartMesh(new THREE.CylinderGeometry(0.020, 0.024, 1.04, 8), ORACLE_MATS.brass, 'TIME_STAFF_SHAFT'));
  const staffOrb = buildClockworkGear(0.125, 0.022, 8, ORACLE_MATS.clockGlow, 'TIME_STAFF_CLOCK');
  staffOrb.position.set(0, 0.56, 0);
  attackFocus.add(staffOrb);
  attackFocus.visible = false;
  bones.weapon_R.add(attackFocus);
  rig.attackFocus = attackFocus;

  bones.upper_arm_R.rotation.set(-0.22, 0, -0.34);
  bones.forearm_R.rotation.set(-0.46, 0, 0.14);
  bones.upper_arm_L.rotation.set(-0.22, 0, 0.34);
  bones.forearm_L.rotation.set(-0.46, 0, -0.14);

  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', bones.chest, 0, 0.11, 0.26);
  addSocket('CROWN_APEX', bones.head, 0.06, 0.56, -0.04);
  addSocket('WEAPON_GRIP_R', bones.forearm_R, 0, -0.18, 0.02);
  addSocket('WEAPON_TIP_R', bones.hand_R, 0, -0.04, 0.10);
  addSocket('WEAPON_GRIP_L', bones.forearm_L, 0, -0.18, 0.02);
  addSocket('HAND_CAST_L', bones.hand_L, 0, -0.04, 0.10);
  addSocket('BACK_WING_L', bones.chest, 0.54, 0.14, -0.18);
  addSocket('BACK_WING_R', bones.chest, -0.54, 0.14, -0.18);

  captureRestPose(rig);
  return rig;
}

export function applyTimeOraclePose3D(rig, atkId, fi) {
  const f = Math.max(0, Math.min(15, Math.round(fi || 0)));
  if (rig.attackFocus) {
    rig.attackFocus.visible = f > 0 && (atkId === 'A05' || atkId === 'A07');
  }
  applyCustom16FramePose(rig, atkId, fi, { caster: true, floatH: 0.04 });
  if (atkId === 'A05' && f >= 6 && f <= 10) {
    const dip = Math.sin(((f - 5) / 6) * Math.PI) * 0.28;
    if (rig.bones?.spine) rig.bones.spine.rotation.x += dip * 0.5;
    if (rig.bones?.upper_arm_R) rig.bones.upper_arm_R.rotation.x += dip;
    if (rig.bones?.weapon_R) rig.bones.weapon_R.rotation.x += dip * 0.9;
  }
  if (rig.clockHands) {
    const ph = (f / 15) * Math.PI * (atkId === 'A07' ? 2.0 : 0.75);
    rig.clockHands.minHandGroup.rotation.z = -0.72 - ph * 1.4;
    rig.clockHands.hourHandGroup.rotation.z = 0.85 - ph * 0.45;
  }
  if (Array.isArray(rig.flankGears)) {
    rig.flankGears.forEach((gr, i) => {
      gr.rotation.z = (i % 2 === 0 ? 1 : -1) * (f / 15) * Math.PI * 0.9;
    });
  }
}

/* ============================================================================
 * 8. THORN ELEMENTAL DJINN — Hollow Dark Ribcage, Bull Horns, Claws & Spiral Roots
 * ============================================================================ */
const THORN_MATS = {
  barkDark:    { baseHex: '#20261f', shadowHex: '#0a0d0a', hiHex: '#465442', accentHex: '#718468', bank: 'armor', detailPattern: 'hair_waves' },
  deadwood:    { baseHex: '#4b5944', shadowHex: '#182016', hiHex: '#8da37c', accentHex: '#b8cca4', bank: 'armor', detailPattern: 'hair_waves' },
  mossFoliage: { baseHex: '#334631', shadowHex: '#111a10', hiHex: '#6c8d64', bank: 'hair', detailPattern: 'hair_waves' },
  voidInner:   { baseHex: '#0c100c', shadowHex: '#030403', hiHex: '#1f281e', bank: 'dark' },
  eyeEmber:    { baseHex: '#fef9c3', shadowHex: '#a3e635', hiHex: '#ffffff', bank: 'glow', emissive: true }
};

export function createThornDjinn3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 0.98, spineH: 0.22, chestH: 0.28, neckY: 0.24,
    shoulderX: 0.36, shoulderY: 0.24, upperArmL: 0.46, forearmL: 0.46,
    hipX: 0.16, thighL: 0.48, calfL: 0.48
  });
  const { bones, addSocket } = rig;

  // 1. Braided Deadwood Pelvis Root-Core + Sweeping Spiral Ground Root-Tentacles (Forge 'legs' slot!)
  const pelvisBark = makePartMesh(
    createUpwardLatheGeo([[0, 0.24], [0.55, 0.19], [1, 0.165]], 0.28, 10),
    THORN_MATS.barkDark, 'THORN_ROOT_WAIST_CORE'
  );
  pelvisBark.position.set(0, -0.08, 0);
  bones.pelvis.add(pelvisBark);

  // Braided central & front root pedestal columns reaching down to ground y = -0.98
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.38;
    const radTop = 0.13;
    const radBot = 0.24 + (i % 2) * 0.10;
    const centerRoot = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * radTop, 0.10, Math.sin(a) * radTop * 0.8),
      new THREE.Vector3(Math.cos(a + 0.45) * 0.22, -0.32, Math.sin(a + 0.45) * 0.18),
      new THREE.Vector3(Math.cos(a - 0.30) * radBot, -0.74, Math.sin(a - 0.30) * radBot * 0.72),
      new THREE.Vector3(Math.cos(a + 0.18) * (radBot + 0.12), -0.98, Math.sin(a + 0.18) * radBot * 0.65)
    ]);
    bones.pelvis.add(makePartMesh(
      new THREE.TubeGeometry(centerRoot, 14, 0.082 - (i % 2) * 0.014, 7, false),
      i % 2 === 0 ? THORN_MATS.barkDark : THORN_MATS.mossFoliage,
      `THORN_LEG_ROOT_CORE_${i}`
    ));
  }

  // Iconic Wide Sweeping Left/Right Spiral Ground Root-Tentacles (matching thornregent_concept.png!)
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const outerSpiral = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sgn * 0.14, 0.04, 0.04),
      new THREE.Vector3(sgn * 0.26, -0.44, 0.08),
      new THREE.Vector3(sgn * 0.56, -0.84, 0.10),
      new THREE.Vector3(sgn * 0.84, -0.92, 0.06),
      new THREE.Vector3(sgn * 0.92, -0.68, 0.02),
      new THREE.Vector3(sgn * 0.74, -0.56, 0.04),
      new THREE.Vector3(sgn * 0.68, -0.70, 0.06)
    ]);
    bones.pelvis.add(makePartMesh(
      new THREE.TubeGeometry(outerSpiral, 20, 0.068, 7, false),
      THORN_MATS.deadwood, `THORN_LEG_SPIRAL_${side}`
    ));

    const lowerCurl = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sgn * 0.10, -0.06, -0.04),
      new THREE.Vector3(sgn * 0.22, -0.56, -0.12),
      new THREE.Vector3(sgn * 0.48, -0.94, -0.06),
      new THREE.Vector3(sgn * 0.66, -0.98, 0.12),
      new THREE.Vector3(sgn * 0.54, -0.82, 0.18)
    ]);
    bones.pelvis.add(makePartMesh(
      new THREE.TubeGeometry(lowerCurl, 14, 0.056, 6, false),
      THORN_MATS.mossFoliage, `THORN_LEG_TENDRIL_${side}`
    ));
  }

  // 2. Continuous Braided Bark Abdomen on bones.spine bridging Pelvis <-> Chest with ZERO gap!
  const abCore = makePartMesh(
    createUpwardLatheGeo([[0, 0.165], [0.45, 0.138], [1, 0.162]], 0.50, 9, 1.05, 0.86),
    THORN_MATS.voidInner, 'THORN_SPINE_ABDOMEN'
  );
  abCore.position.set(0, -0.20, 0);
  bones.spine.add(abCore);
  for (let b = 0; b < 4; b++) {
    const a = (b / 4) * Math.PI * 2 + 0.35;
    const strand = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.145, -0.18, Math.sin(a) * 0.115),
      new THREE.Vector3(Math.cos(a + 0.55) * 0.125, 0.05, Math.sin(a + 0.55) * 0.105),
      new THREE.Vector3(Math.cos(a + 1.05) * 0.155, 0.28, Math.sin(a + 1.05) * 0.120)
    ]);
    bones.spine.add(makePartMesh(
      new THREE.TubeGeometry(strand, 10, 0.042, 6, false),
      b % 2 === 0 ? THORN_MATS.barkDark : THORN_MATS.deadwood,
      `THORN_AB_SINEW_${b}`
    ));
  }

  // 3. Sculpted Hollow Dark-Bark Ribcage Torso (NO bright chest gem — deep dark bark core + curved anatomical ribs!)
  const spineTrunk = makePartMesh(
    createUpwardLatheGeo([[0, 0.155], [0.5, 0.14], [1, 0.17]], 0.48, 8, 1.05, 0.85),
    THORN_MATS.voidInner, 'THORN_SPINE_TRUNK'
  );
  spineTrunk.position.set(0, -0.06, -0.04);
  bones.chest.add(spineTrunk);

  const sternumBark = makePartMesh(new THREE.BoxGeometry(0.065, 0.32, 0.06), THORN_MATS.barkDark, 'THORN_STERNUM_BARK');
  sternumBark.position.set(0, 0.16, 0.145);
  bones.chest.add(sternumBark);

  for (let r = 0; r < 5; r++) {
    const ry = -0.02 + r * 0.075;
    const rad = 0.175 + (r / 4) * 0.095;
    for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sgn * 0.05, ry + 0.02, -0.11),
        new THREE.Vector3(sgn * rad, ry - 0.01, 0.01),
        new THREE.Vector3(sgn * (rad * 0.52), ry - 0.045, 0.145),
        new THREE.Vector3(sgn * 0.028, ry - 0.06, 0.165)
      ]);
      bones.chest.add(makePartMesh(
        new THREE.TubeGeometry(ribCurve, 10, 0.028, 6, false),
        r % 2 === 0 ? THORN_MATS.deadwood : THORN_MATS.mossFoliage,
        `THORN_RIB_${side}_${r}`
      ));
    }
  }

  // 4. Wide Forked Withered Tree Branches Erupting Off Both Shoulders (Forge 'shoulders' slot!)
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const shKnot = makePartMesh(new THREE.DodecahedronGeometry(0.165, 0), THORN_MATS.barkDark, `THORN_SHOULDER_KNOT_${side}`);
    shKnot.scale.set(1.12, 0.92, 0.95);
    shKnot.position.set(sgn * 0.34, 0.25, 0);
    bones.chest.add(shKnot);

    const mainBranch = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sgn * 0.28, 0.24, -0.02),
      new THREE.Vector3(sgn * 0.50, 0.38, -0.04),
      new THREE.Vector3(sgn * 0.72, 0.60, -0.02),
      new THREE.Vector3(sgn * 0.84, 0.78, 0.02)
    ]);
    bones.chest.add(makePartMesh(new THREE.TubeGeometry(mainBranch, 12, 0.036, 6, false), THORN_MATS.deadwood, `THORN_SHOULDER_BRANCH_${side}`));

    const subFork = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sgn * 0.48, 0.36, -0.02),
      new THREE.Vector3(sgn * 0.68, 0.42, 0.04),
      new THREE.Vector3(sgn * 0.86, 0.54, 0.06)
    ]);
    bones.chest.add(makePartMesh(new THREE.TubeGeometry(subFork, 8, 0.024, 5, false), THORN_MATS.mossFoliage, `THORN_SHOULDER_TWIG_${side}_A`));

    const innerFork = makePartMesh(new THREE.ConeGeometry(0.028, 0.28, 5), THORN_MATS.deadwood, `THORN_SHOULDER_TWIG_${side}_B`);
    innerFork.position.set(sgn * 0.58, 0.58, -0.03);
    innerFork.rotation.z = -sgn * 0.32;
    bones.chest.add(innerFork);
  }

  // 5. Gaunt Bark Skull + Fierce Pale-Yellow Eyes + Wide Sweeping Bull-Stag Antler Horns
  const skull = makePartMesh(new THREE.DodecahedronGeometry(0.17, 0), THORN_MATS.barkDark, 'THORN_BARK_HEAD');
  skull.scale.set(0.88, 1.18, 1.02);
  skull.position.set(0, 0.14, 0.02);
  bones.head.add(skull);
  const jawBark = makePartMesh(new THREE.ConeGeometry(0.095, 0.16, 6), THORN_MATS.voidInner, 'THORN_BARK_JAW');
  jawBark.rotation.x = Math.PI;
  jawBark.position.set(0, 0.02, 0.05);
  bones.head.add(jawBark);

  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const eye = makePartMesh(new THREE.BoxGeometry(0.052, 0.022, 0.04), THORN_MATS.eyeEmber, `THORN_EYE_${side}`, { forceGlyph: '@' });
    eye.position.set(sgn * 0.060, 0.155, 0.172);
    eye.rotation.z = -sgn * 0.24;
    bones.head.add(eye);

    // Wide sweeping curved bull-stag horns arching outward & curving in at tips (Forge 'headgear' slot!)
    const hornArc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sgn * 0.08, 0.24, 0.0),
      new THREE.Vector3(sgn * 0.28, 0.34, -0.02),
      new THREE.Vector3(sgn * 0.44, 0.52, 0.02),
      new THREE.Vector3(sgn * 0.38, 0.76, 0.06),
      new THREE.Vector3(sgn * 0.24, 0.88, 0.04)
    ]);
    bones.head.add(makePartMesh(new THREE.TubeGeometry(hornArc, 14, 0.038, 6, false), THORN_MATS.deadwood, `THORN_ANTLER_HORN_${side}`));

    const browTine = makePartMesh(new THREE.ConeGeometry(0.026, 0.22, 5), THORN_MATS.mossFoliage, `THORN_ANTLER_TINE_${side}`);
    browTine.position.set(sgn * 0.38, 0.54, 0.08);
    browTine.rotation.z = -sgn * 0.58;
    browTine.rotation.x = 0.25;
    bones.head.add(browTine);
  }

  // 6. Long Gaunt Briar Arms with Thorns & Huge Splayed 4-Fingered Claw Hands
  for (const [sgn, side, uArm, fArm, hand] of [
    [-1, 'R', bones.upper_arm_R, bones.forearm_R, bones.hand_R],
    [1,  'L', bones.upper_arm_L, bones.forearm_L, bones.hand_L]
  ]) {
    uArm.add(makePartMesh(createTaperedLimbGeo([[0, 0.095], [0.5, 0.072], [1, 0.068]], 0.46, 7), THORN_MATS.barkDark, `THORN_UARM_${side}`));
    fArm.add(makePartMesh(createTaperedLimbGeo([[0, 0.074], [0.45, 0.088], [1, 0.058]], 0.46, 7), THORN_MATS.deadwood, `THORN_FARM_${side}`));
    for (let s = 0; s < 4; s++) {
      const thorn = makePartMesh(new THREE.ConeGeometry(0.028, 0.17, 5), THORN_MATS.mossFoliage, `THORN_ARM_BRIAR_${side}_${s}`);
      thorn.position.set(sgn * 0.085, -0.06 - s * 0.105, 0.01);
      thorn.rotation.z = -sgn * 1.10;
      fArm.add(thorn);
    }

    // Wide gnarled wooden palm + 4 splayed long briar talon-claws
    const palm = makePartMesh(new THREE.DodecahedronGeometry(0.085, 0), THORN_MATS.barkDark, `THORN_CLAW_PALM_${side}`);
    palm.scale.set(1.20, 0.90, 0.85);
    palm.position.set(0, -0.02, 0.02);
    hand.add(palm);
    for (let c = 0; c < 4; c++) {
      const spread = (c - 1.5) / 1.5;
      const claw = makePartMesh(new THREE.ConeGeometry(0.022, 0.25, 5), THORN_MATS.deadwood, `THORN_CLAW_${side}_${c}`);
      claw.position.set(spread * 0.085, -0.10, 0.04 + (1 - Math.abs(spread)) * 0.03);
      claw.rotation.x = Math.PI + 0.30;
      claw.rotation.z = -spread * 0.36;
      hand.add(claw);
    }
  }

  // Wide predatory djinn hover-stance with splayed claw arms framing ribcage
  bones.upper_arm_R.rotation.set(-0.20, 0, -0.34);
  bones.forearm_R.rotation.set(-0.42, 0, 0.14);
  bones.upper_arm_L.rotation.set(-0.20, 0, 0.34);
  bones.forearm_L.rotation.set(-0.42, 0, -0.14);

  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', bones.chest, 0, 0.16, 0.16);
  addSocket('CROWN_APEX', bones.head, 0, 0.86, 0.04);
  addSocket('WEAPON_GRIP_R', bones.forearm_R, 0, -0.06, 0.02);
  addSocket('WEAPON_TIP_R', bones.hand_R, 0, -0.22, 0.08);
  addSocket('WEAPON_GRIP_L', bones.forearm_L, 0, -0.06, 0.02);
  addSocket('HAND_CAST_L', bones.hand_L, 0, -0.22, 0.08);
  addSocket('BACK_WING_L', bones.chest, 0.56, 0.44, -0.14);
  addSocket('BACK_WING_R', bones.chest, -0.56, 0.44, -0.14);

  captureRestPose(rig);
  return rig;
}

export function applyThornDjinnPose3D(rig, atkId, fi) {
  const f = clampFrame(fi);
  const w1 = [0, 0.32, 0.66, 0.92, 1.0, 0.92, 0.28, -0.84, -1.0, -0.86, -0.58, -0.32, -0.14, -0.04, 0, 0][f];
  const wind = Math.max(0, w1);
  const strike = Math.max(0, -w1);

  if (atkId === 'A01' || atkId === 'A02') {
    // A01 Extending Oaken Arm Punch / A02 Vine Branch Grapple Pull: Coils right claw arm back then whips forward!
    const isPull = atkId === 'A02';
    applyAnatomicalPose(rig, {
      liftY: 0.04 + strike * 0.04,
      lungeZ: -wind * 0.16 + strike * 0.44 - (isPull ? strike * 0.16 : 0),
      pelvisYaw: -wind * 0.48 + strike * 0.62,
      spineYaw: -wind * 0.58 + strike * 0.74,
      spinePitch: wind * 0.12 + (isPull ? strike * 0.30 : strike * 0.55),
      armRFwd: -wind * 0.48 + (isPull ? strike * 1.46 : strike * 1.12),
      armROut: wind * 0.36 - strike * 0.14,
      elbowRBend: wind * 0.96 + 0.06,
      weaponRPitch: isPull ? 0 : strike * 0.35,
      armLFwd: -strike * 0.24,
      armLOut: 0.42
    });
  } else if (atkId === 'A03') {
    // A03 6-Circle Ground Root Spikes: Hoists both clawed branches high -> slams roots into earth!
    applyAnatomicalPose(rig, {
      liftY: wind * 0.16 - strike * 0.12,
      spinePitch: -wind * 0.24 + strike * 0.42,
      armRFwd: wind * 1.55 + strike * 0.42,
      armROut: 0.42 + strike * 0.46,
      armLFwd: wind * 1.55 + strike * 0.42,
      armLOut: 0.42 + strike * 0.46
    });
  } else if (atkId === 'A04') {
    // A04 Thorn Bramble Escape Maze: Rises with wide commanding antler & branch invocation
    const cast = Math.sin((f / 15) * Math.PI);
    applyAnatomicalPose(rig, {
      liftY: 0.06 + cast * 0.20,
      spinePitch: -cast * 0.24,
      headPitch: -cast * 0.20,
      armRFwd: cast * 0.72,
      armROut: 0.36 + cast * 0.88,
      armLFwd: cast * 0.72,
      armLOut: 0.36 + cast * 0.88
    });
  } else if (atkId === 'A05') {
    // A05 360 Weed-Wacker Vine Spin: Full 360 horizontal spin with claws outstretched wide!
    const spinEnv = [0, 0.26, 0.56, 0.86, 1.0, 1.0, 0.98, 0.92, 0.84, 0.72, 0.56, 0.38, 0.20, 0.08, 0, 0][f];
    applyAnatomicalPose(rig, {
      liftY: 0.08 + spinEnv * 0.12,
      pelvisYaw: spinEnv * Math.PI * 1.85,
      spineYaw: spinEnv * Math.PI * 0.65,
      armRFwd: 0.42 * spinEnv,
      armROut: 0.96 * spinEnv,
      elbowRBend: 0.12,
      armLFwd: 0.42 * spinEnv,
      armLOut: 0.96 * spinEnv,
      elbowLBend: 0.12
    });
  } else if (atkId === 'A06') {
    // A06 4s Giant Seed Slow Roots: Leans forward pitching giant thorn seed with left claw arm
    applyAnatomicalPose(rig, {
      lungeZ: -wind * 0.12 + strike * 0.30,
      pelvisYaw: wind * 0.38 - strike * 0.50,
      spineYaw: wind * 0.46 - strike * 0.60,
      spinePitch: -wind * 0.16 + strike * 0.32,
      armLFwd: wind * 1.38 + strike * 0.92,
      armLOut: 0.44,
      elbowLBend: wind * 0.65 - strike * 0.45
    });
  } else {
    // A07 Long-Charge Linear Thorn Spike (OHK): 9-frame crouched horn-aim charge -> F10-F13 twin claw skewer!
    const chg = [0, 0.18, 0.38, 0.58, 0.76, 0.90, 0.98, 1.0, 0.96, 0.22, 0, 0, 0, 0, 0, 0][f];
    const rel = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.28, 0.96, 1.0, 0.88, 0.56, 0.24, 0][f];
    applyAnatomicalPose(rig, {
      liftY: chg * 0.14 - rel * 0.10,
      lungeZ: -chg * 0.16 + rel * 0.48,
      spinePitch: -chg * 0.28 + rel * 0.44,
      armRFwd: chg * 1.36 + rel * 1.05,
      armROut: chg * 0.48 - rel * 0.18,
      armLFwd: chg * 1.36 + rel * 1.05,
      armLOut: chg * 0.48 - rel * 0.18,
      elbowRBend: chg * 0.45 - rel * 0.32,
      elbowLBend: chg * 0.45 - rel * 0.32
    });
  }
}

/* ============================================================================
 * 9. LEVIATHAN — Muscular Great-White Shark-Titan + Anchor & Chain + Serpent Tail
 * ============================================================================ */
const LEV_MATS = {
  sharkTop:  { baseHex: '#256175', shadowHex: '#0c2834', hiHex: '#63acc2', accentHex: '#a5e1f0', bank: 'chitin', detailPattern: 'filigree' },
  bellyPale: { baseHex: '#d8e6eb', shadowHex: '#73919c', hiHex: '#ffffff', bank: 'skin' },
  scarRed:   { baseHex: '#be123c', shadowHex: '#4c0519', hiHex: '#fb7185', bank: 'armor' },
  anchorIron:{ baseHex: '#475569', shadowHex: '#171f28', hiHex: '#94a3b8', bank: 'metal' },
  eyeCyan:   { baseHex: '#67e8f9', shadowHex: '#0284c7', hiHex: '#ffffff', bank: 'glow', emissive: true },
  fangWhite: { baseHex: '#f8fafc', shadowHex: '#94a3b8', hiHex: '#ffffff', bank: 'armor' }
};

export function createLeviathan3DRig() {
  const rig = createHumanoidSkeleton({
    pelvisY: 1.02, spineH: 0.22, chestH: 0.32, neckY: 0.24,
    shoulderX: 0.36, shoulderY: 0.24, upperArmL: 0.38, forearmL: 0.36,
    hipX: 0.16, thighL: 0.48, calfL: 0.48
  });
  const { bones, addSocket } = rig;

  // Muscular Shark-Titan Torso + Pale Underbelly + Crimson Diagonal Scars + Sweeping Dorsal Fin
  const waist = makePartMesh(createUpwardLatheGeo([[0, 0.26], [0.5, 0.22], [1, 0.23]], 0.28, 12, 1.12, 0.90), LEV_MATS.sharkTop, 'LEV_WAIST');
  waist.position.set(0, -0.02, 0);
  bones.pelvis.add(waist);

  const chest = makePartMesh(createUpwardLatheGeo([[0, 0.23], [0.55, 0.34], [1, 0.22]], 0.44, 14, 1.18, 0.92), LEV_MATS.sharkTop, 'LEV_TORSO_MUSCLE');
  chest.position.set(0, -0.04, 0);
  bones.chest.add(chest);

  const bellyPlate = makePartMesh(new THREE.SphereGeometry(0.24, 12, 10), LEV_MATS.bellyPale, 'LEV_SHARK_ABS');
  bellyPlate.scale.set(0.96, 1.28, 0.56);
  bellyPlate.position.set(0, 0.14, 0.18);
  bones.chest.add(bellyPlate);

  // Sculpted Pectoral Muscle Plates + 3-Slit Dark Gill Rakers + Draped Shipwreck Iron Shoulder Chain
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const pecRidge = makePartMesh(
      createExtrudedGeo([[0, 0], [sgn * 0.22, 0.04], [sgn * 0.20, -0.14], [sgn * 0.02, -0.12]], 0.065, 0.014),
      LEV_MATS.sharkTop, `LEV_PEC_RIDGE_${side}`
    );
    pecRidge.position.set(sgn * 0.06, 0.26, 0.21);
    pecRidge.rotation.y = -sgn * 0.24;
    bones.chest.add(pecRidge);
    const shFin = makePartMesh(
      createExtrudedGeo([[0, 0], [sgn * 0.24, 0.22], [sgn * 0.16, 0.0], [sgn * 0.04, -0.06]], 0.032, 0.008),
      LEV_MATS.sharkTop, `LEV_SHOULDER_FIN_${side}`
    );
    shFin.position.set(sgn * 0.30, 0.26, -0.04);
    shFin.rotation.y = -sgn * 0.26;
    bones.chest.add(shFin);
    for (let g = 0; g < 3; g++) {
      const gill = makePartMesh(new THREE.BoxGeometry(0.028, 0.11, 0.055), LEV_MATS.scarRed, `LEV_GILL_${side}_${g}`);
      gill.position.set(sgn * (0.25 + g * 0.022), 0.24 - g * 0.055, 0.14 - g * 0.035);
      gill.rotation.z = sgn * 0.22;
      bones.chest.add(gill);
    }
  }
  for (let ch = 0; ch < 6; ch++) {
    const link = makePartMesh(new THREE.TorusGeometry(0.056, 0.018, 6, 12), LEV_MATS.anchorIron, `LEV_CHEST_CHAIN_${ch}`);
    link.position.set(-0.24 + ch * 0.095, 0.34 - ch * 0.065, 0.24 + Math.sin(ch * 0.6) * 0.05);
    link.rotation.set(0.3, (ch % 2) * 0.9, 0.52);
    bones.chest.add(link);
  }

  const scar = makePartMesh(new THREE.BoxGeometry(0.28, 0.038, 0.05), LEV_MATS.scarRed, 'LEV_CHEST_SCAR');
  scar.position.set(-0.04, 0.22, 0.30);
  scar.rotation.z = 0.45;
  bones.chest.add(scar);

  // Towering Swept Shark Dorsal Fin on Back
  const dorsalFin = makePartMesh(
    createExtrudedGeo([[0, 0], [0, 0.72], [-0.48, 0.44], [-0.28, 0.04]], 0.058, 0.010),
    LEV_MATS.sharkTop, 'LEV_DORSAL_FIN'
  );
  dorsalFin.rotation.y = Math.PI * 0.5;
  dorsalFin.position.set(0, 0.04, -0.22);
  bones.chest.add(dorsalFin);

  // Unmistakable Elongated Great-White Shark Head: Armored Brow Ridges, Pointed Snout, Gaping Maw & Upper+Lower Fangs!
  const cranium = makePartMesh(new THREE.SphereGeometry(0.215, 12, 10), LEV_MATS.sharkTop, 'LEV_SHARK_HEAD');
  cranium.scale.set(1.08, 0.92, 1.26);
  cranium.position.set(0, 0.14, 0.06);
  bones.head.add(cranium);

  const snout = makePartMesh(new THREE.ConeGeometry(0.17, 0.38, 10), LEV_MATS.sharkTop, 'LEV_SHARK_SNOUT');
  snout.rotation.x = Math.PI * 0.46;
  snout.scale.set(1.10, 1.0, 0.68);
  snout.position.set(0, 0.19, 0.29);
  bones.head.add(snout);

  const mawVoid = makePartMesh(new THREE.BoxGeometry(0.21, 0.085, 0.22), LEV_MATS.scarRed, 'LEV_MAW_INTERIOR');
  mawVoid.position.set(0, 0.088, 0.21);
  bones.head.add(mawVoid);

  const lowerJaw = makePartMesh(new THREE.BoxGeometry(0.23, 0.075, 0.29), LEV_MATS.bellyPale, 'LEV_LOWER_JAW');
  lowerJaw.position.set(0, 0.032, 0.21);
  lowerJaw.rotation.x = 0.20;
  bones.head.add(lowerJaw);

  for (let t = -2; t <= 2; t++) {
    const fangTop = makePartMesh(new THREE.ConeGeometry(0.022, 0.072, 4), LEV_MATS.fangWhite, `LEV_FANG_TOP_${t + 2}`);
    fangTop.position.set(t * 0.044, 0.125, 0.33 - Math.abs(t) * 0.032);
    fangTop.rotation.x = Math.PI;
    bones.head.add(fangTop);
    if (Math.abs(t) <= 1) {
      const fangBot = makePartMesh(new THREE.ConeGeometry(0.018, 0.058, 4), LEV_MATS.fangWhite, `LEV_FANG_BOT_${t + 1}`);
      fangBot.position.set(t * 0.055, 0.075, 0.31 - Math.abs(t) * 0.028);
      bones.head.add(fangBot);
    }
  }
  for (const [sgn, side] of [[-1, 'R'], [1, 'L']]) {
    const brow = makePartMesh(new THREE.BoxGeometry(0.11, 0.045, 0.18), LEV_MATS.sharkTop, `LEV_BROW_RIDGE_${side}`);
    brow.position.set(sgn * 0.125, 0.235, 0.20);
    brow.rotation.z = -sgn * 0.24;
    bones.head.add(brow);
    const eye = makePartMesh(new THREE.SphereGeometry(0.036, 7, 5), LEV_MATS.eyeCyan, `LEV_EYE_${side}`, { forceGlyph: '@' });
    eye.position.set(sgn * 0.142, 0.19, 0.21);
    bones.head.add(eye);
  }

  // Muscular Fin-Vaned Arms + Shipwreck Wrist Shackles
  addSculptedHumanLimbs(bones, {
    upperArm: LEV_MATS.sharkTop,
    forearm: LEV_MATS.sharkTop,
    trim: LEV_MATS.bellyPale,
    skin: LEV_MATS.sharkTop
  }, 'LEV', {
    upperArmL: 0.38, forearmL: 0.36, armScale: 1.24, includeLegs: false
  });
  for (const [sgn, side, fArm] of [[-1, 'R', bones.forearm_R], [1, 'L', bones.forearm_L]]) {
    const armFin = makePartMesh(
      createExtrudedGeo([[0, 0], [sgn * 0.22, -0.10], [sgn * 0.05, -0.32]], 0.028, 0.006),
      LEV_MATS.sharkTop, `LEV_ARM_FIN_${side}`
    );
    armFin.position.set(sgn * 0.06, -0.06, -0.02);
    fArm.add(armFin);
    const shackle = makePartMesh(new THREE.TorusGeometry(0.095, 0.022, 6, 12), LEV_MATS.anchorIron, `LEV_WRIST_SHACKLE_${side}`);
    shackle.rotation.x = Math.PI * 0.5;
    shackle.position.set(0, -0.26, 0);
    fArm.add(shackle);
  }

  // Heavy Iron Sea Anchor Gripped Diagonally + Barbed Flukes + Hanging Chain Links (Right Hand weapon_R)
  const anchor = new THREE.Group();
  anchor.position.set(0.08, -0.02, 0.08);
  anchor.rotation.set(0.24, 0, -0.68);
  anchor.add(makePartMesh(new THREE.CylinderGeometry(0.040, 0.044, 1.34, 8), LEV_MATS.anchorIron, 'LEV_ANCHOR_SHAFT'));
  const cross = makePartMesh(new THREE.BoxGeometry(0.42, 0.072, 0.072), LEV_MATS.anchorIron, 'LEV_ANCHOR_CROSSBAR');
  cross.position.set(0, -0.44, 0);
  anchor.add(cross);
  const fluke = makePartMesh(new THREE.TorusGeometry(0.32, 0.052, 7, 14, Math.PI), LEV_MATS.anchorIron, 'LEV_ANCHOR_FLUKE');
  fluke.position.set(0, 0.50, 0);
  fluke.rotation.z = Math.PI;
  anchor.add(fluke);
  for (const sgn of [-1, 1]) {
    const barb = makePartMesh(new THREE.ConeGeometry(0.062, 0.16, 4), LEV_MATS.anchorIron, `LEV_ANCHOR_BARB_${sgn > 0 ? 'L' : 'R'}`);
    barb.position.set(sgn * 0.32, 0.52, 0);
    barb.rotation.z = -sgn * 0.35;
    anchor.add(barb);
  }
  for (let c = 0; c < 5; c++) {
    const link = makePartMesh(new THREE.TorusGeometry(0.048, 0.015, 5, 10), LEV_MATS.anchorIron, `LEV_ANCHOR_CHAIN_${c}`);
    link.position.set(-0.08 * c, -0.62 - c * 0.08, 0.04);
    link.rotation.y = (c % 2) * Math.PI * 0.5;
    anchor.add(link);
  }
  bones.weapon_R.add(anchor);

  // Muscular Curved Teal-and-White Shark-Serpent Tail + Serrated Dorsal Spines Coiling at Base
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, 0),
    new THREE.Vector3(-0.18, -0.34, 0.02),
    new THREE.Vector3(-0.34, -0.74, 0.14),
    new THREE.Vector3(-0.04, -0.96, 0.34),
    new THREE.Vector3(0.42, -0.90, 0.24),
    new THREE.Vector3(0.70, -0.68, 0.06)
  ]);
  bones.pelvis.add(makePartMesh(new THREE.TubeGeometry(tailCurve, 18, 0.175, 10, false), LEV_MATS.sharkTop, 'LEV_SHARK_TAIL'));
  const tailStripe = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.02, 0.12),
    new THREE.Vector3(-0.16, -0.36, 0.14),
    new THREE.Vector3(-0.30, -0.74, 0.24),
    new THREE.Vector3(0.0, -0.94, 0.42),
    new THREE.Vector3(0.40, -0.88, 0.30)
  ]);
  bones.pelvis.add(makePartMesh(new THREE.TubeGeometry(tailStripe, 14, 0.105, 8, false), LEV_MATS.bellyPale, 'LEV_TAIL_BELLY'));
  for (let s = 0; s < 4; s++) {
    const tPos = tailCurve.getPoint(0.28 + s * 0.16);
    const spineFin = makePartMesh(new THREE.ConeGeometry(0.048, 0.18, 4), LEV_MATS.sharkTop, `LEV_TAIL_SPINE_${s}`);
    spineFin.position.set(tPos.x, tPos.y + 0.16, tPos.z - 0.06);
    spineFin.rotation.z = -0.45 + s * 0.24;
    bones.pelvis.add(spineFin);
  }

  const tailFin = makePartMesh(
    createExtrudedGeo([[0, 0], [0.28, 0.40], [0.06, 0.05], [0.32, -0.26]], 0.040, 0.008),
    LEV_MATS.sharkTop, 'LEV_CAUDAL_FIN'
  );
  tailFin.position.set(0.68, -0.66, 0.06);
  tailFin.rotation.z = 0.28;
  bones.pelvis.add(tailFin);

  bones.upper_arm_R.rotation.set(-0.36, 0.14, -0.24);
  bones.forearm_R.rotation.set(-0.62, 0, 0);
  bones.upper_arm_L.rotation.set(-0.42, -0.18, 0.26);
  bones.forearm_L.rotation.set(-0.68, 0, 0);

  addSocket('GROUND_ANCHOR', rig.rootGroup, 0, 0, 0);
  addSocket('CHEST_CORE', bones.chest, 0, 0.18, 0.28);
  addSocket('CROWN_APEX', bones.head, 0, 0.34, 0.08);
  addSocket('WEAPON_GRIP_R', anchor, 0, -0.44, 0);
  addSocket('WEAPON_TIP_R', anchor, 0, 0.72, 0);
  addSocket('WEAPON_GRIP_L', bones.hand_L, 0, -0.02, 0.08);
  addSocket('HAND_CAST_L', bones.hand_L, 0, -0.04, 0.10);
  addSocket('BACK_WING_L', bones.chest, 0.38, 0.32, -0.20);
  addSocket('BACK_WING_R', bones.chest, -0.38, 0.32, -0.20);

  captureRestPose(rig);
  return rig;
}

export function applyLeviathanPose3D(rig, atkId, fi) {
  applyCustom16FramePose(rig, atkId, fi, { heavy: true });
}

export const STAGE2_WORST_PART2_REGISTRY = {
  dreadnot: {
    bossId: 'dreadnot',
    displayName: 'Dreadnought',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 1.02, 0], halfHeight: 1.36, elevationDeg: 13 },
    createRig: createDreadnought3DRig,
    applyPose: applyDreadnoughtPose3D
  },
  timeoracle: {
    bossId: 'timeoracle',
    displayName: 'Time Oracle',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 1.12, 0], halfHeight: 1.44, elevationDeg: 13 },
    createRig: createTimeOracle3DRig,
    applyPose: applyTimeOraclePose3D
  },
  thorndjinn: {
    bossId: 'thorndjinn',
    displayName: 'Thorn Elemental Djinn',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 1.00, 0], halfHeight: 1.38, elevationDeg: 13 },
    createRig: createThornDjinn3DRig,
    applyPose: applyThornDjinnPose3D
  },
  leviathan: {
    bossId: 'leviathan',
    displayName: 'Leviathan',
    excelFilled: 7,
    stubAttacks: [],
    camSpec: { target: [0, 1.04, 0], halfHeight: 1.34, elevationDeg: 13 },
    createRig: createLeviathan3DRig,
    applyPose: applyLeviathanPose3D
  }
};
