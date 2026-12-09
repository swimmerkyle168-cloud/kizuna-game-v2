#!/usr/bin/env node
/**
 * KIZUNA — Batch 1 Part B: Build Captain Brinebeard (Boss #6), Conductor (Boss #7), & Queen Vespa (Boss #8)
 * Full 2.5D 8-direction articulated body packages, Conductor ghost music-note stripping,
 * sculpted pure-ASCII projectiles (glowFinal + glowOff), and Excel-sheet-exact 7-attack contracts.
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  ROOT,
  assertLiveGameUntouched,
  ptInPoly,
  distToSeg,
  brightenColorMinLum,
  packTextLines,
  buildArticulatedBossPackage
} from './lib/boss_ascii_pipeline_lib.mjs';

assertLiveGameUntouched();

function makeSculptedProj(lines, glowColorFn, offColorFn) {
  return {
    glowFinal: packTextLines(lines, glowColorFn),
    glowOff: packTextLines(lines, offColorFn)
  };
}

/* ============================================================================
 * 1. CAPTAIN BRINEBEARD (Concept-Art Whitebeard-Style Admiral Pirate Brawler)
 *    Source: public/assets/aistudio/brinebeard_528d23d6.json (Roster_reference_sheet_c13de4ce.png Row 2 Col 3)
 *    Features:
 *    - Dark pirate bandana + giant upward-curving white crescent mustache (rows 3..13, cols 46..82)
 *    - Bare muscular chest & sculpted six-pack abs (rows 15..32, cols 50..78)
 *    - Open White-and-Gold Admiral Cape-Coat draped over broad shoulders (rows 13..56, cols 31..49 & 79..97)
 *    - Massive brawler arms & iron-wrapped fists (cols 38..49 & 79..91)
 *    - Solidified dark captain's breeches & heavy gold-buckled pirate sea-boots (rows 33..69)
 *    - Heavy Chained Sea Anchor slung on his right back/shoulder (WEAPON_R, cols 21..35, rows 24..54)
 * ============================================================================ */
function solidifyBrinebeardConceptArtGrid(src) {
  const W = src.w;
  const H = src.h;
  const cells = Array.from({ length: H }, (_, r) =>
    Array.from({ length: W }, (_, x) => ({
      ch: src.g[r * W + x] || ' ',
      hex: src.c[r * W + x] || '#cbd5e1'
    }))
  );

  const putForce = (x, y, ch, hex) => {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (xi >= 0 && xi < W && yi >= 0 && yi < H) {
      cells[yi][xi] = { ch, hex };
    }
  };

  // Preserve 100% of the clean concept-art Sobel + 3x3 micro-relief glyphs from brinebeard_clean_concept.json,
  // only refining palette contrast on the white crescent mustache and Admiral coat trim.
  for (let r = 4; r <= 12; r++) {
    for (let x = 46; x <= 82; x++) {
      const cell = cells[r][x];
      const isLeftHorn = x >= 46 && x <= 55 && r <= 12;
      const isRightHorn = x >= 73 && x <= 82 && r <= 12;
      const isCenterStache = r >= 10 && r <= 12 && x >= 52 && x <= 76;
      if ((isLeftHorn || isRightHorn || isCenterStache) && cell.ch !== ' ') {
        cells[r][x].hex = r <= 7 ? '#ffffff' : '#f1f5f9';
      }
    }
  }
  // Fierce scowling eyes under heavy pirate brow (row 8)
  putForce(59, 8, '@', '#fef08a');
  putForce(60, 8, '>', '#7c2d12');
  putForce(68, 8, '<', '#7c2d12');
  putForce(69, 8, '@', '#fef08a');

  // Slung Heavy Chained Sea Anchor behind Right Shoulder/Cape (WEAPON_R, cols 20..33, rows 25..46)
  const anchorLines = [
    '    (+===+)    ',
    '     | @ |     ',
    '    /==|==\\    ',
    '       |/|     ',
    '       |\\|     ',
    '   /\\  |/|  /\\ ',
    '  /==\\_|\\|_/==\\',
    '   \\===@@@===/ '
  ];
  for (let i = 0; i < anchorLines.length; i++) {
    const line = anchorLines[i];
    const r = 38 + i;
    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      if (ch !== ' ') {
        const hex = ch === '@' ? '#2dd4bf' : (ch === '=' ? '#e2e8f0' : '#94a3b8');
        putForce(19 + c, r, ch, hex);
      }
    }
  }
  for (let r = 25; r <= 37; r++) {
    const cx = Math.round(26 + (37 - r) * 0.7);
    putForce(cx, r, r % 2 === 0 ? 'O' : '=', r % 2 === 0 ? '#cbd5e1' : '#94a3b8');
    putForce(cx + 1, r, r % 2 === 0 ? '=' : 'O', '#94a3b8');
  }

  let g = '';
  const c = [];
  for (let r = 0; r < H; r++) {
    for (let x = 0; x < W; x++) {
      g += cells[r][x].ch;
      c.push(cells[r][x].hex);
    }
  }
  return { w: W, h: H, g, c };
}

const brinebeardProjectiles = {
  A02_CHAINED_ANCHOR: {
    attack_id: 'A02',
    name: 'Heavy Chained Sea Anchor (Taut Iron Link Chain)',
    ascii: makeSculptedProj(
      [
        '         /+===+\\        ',
        ' O=O=O===|  @  |        ',
        '        /==| |==\\       ',
        '    /\\     | |     /\\   ',
        '   /##\\____|#|____/##\\  ',
        '    \\===#########===/   '
      ],
      (ch) => (ch === '@' || ch === '#' ? '#2dd4bf' : ch === 'O' || ch === '=' ? '#cbd5e1' : '#f8fafc'),
      (ch) => (ch === '#' || ch === '@' ? '#0d9488' : '#cbd5e1')
    )
  },
  A03_WHIRLPOOL_GEYSER: {
    attack_id: 'A03',
    name: 'Swirling Abyssal Whirlpool Eruption',
    ascii: makeSculptedProj(
      [
        '      ///~~~~~~~\\\\\\     ',
        '   ///~~~@@@@@@@~~~\\\\\\  ',
        '  (((~~~@@((O))@@~~~))) ',
        '   \\\\\\~~~@@@@@@@~~~///  ',
        '      \\\\\\~~~~~~~///     '
      ],
      (ch) => (ch === 'O' ? '#ffffff' : ch === '@' ? '#38bdf8' : '#2dd4bf'),
      (ch) => (ch === 'O' ? '#e2e8f0' : '#0284c7')
    )
  },
  A05_PIRATE_WAR_GALLEON: {
    attack_id: 'A05',
    name: 'Broadside Pirate War Galleon + Cannon Volley',
    ascii: makeSculptedProj(
      [
        '          |\\      |\\           ',
        '          |#\\     |#\\          ',
        '          |##\\    |##\\         ',
        '  __======+===+===+===+======  ',
        '  \\  (O)  (O)  (O)  (O)  (O) / ',
        '   \\=======================/   '
      ],
      (ch) => (ch === 'O' ? '#f97316' : ch === '#' ? '#fef3c7' : '#d97706'),
      (ch) => (ch === 'O' ? '#ef4444' : '#cbd5e1')
    )
  },
  A06_WATER_HARPOON: {
    attack_id: 'A06',
    name: 'Condensed High-Pressure Water Harpoon',
    ascii: makeSculptedProj(
      [
        '  ~~~+===--------------===\\>>>  ',
        ' ~~~~+===###===========####>>>> ',
        '  ~~~+===--------------===/>>>  '
      ],
      (ch) => (ch === '>' || ch === '#' ? '#ffffff' : ch === '~' ? '#38bdf8' : '#5eead4'),
      (ch) => (ch === '>' ? '#e2e8f0' : '#0ea5e9')
    )
  },
  A07_ABYSSAL_WATER_ORB: {
    attack_id: 'A07',
    name: 'Slow Abyssal Ocean Orb (OHK)',
    ascii: makeSculptedProj(
      [
        '      .----====----.      ',
        '   .~~///@@@@@@@@\\\\\\~~.   ',
        '  //~~@@((######))@@~~\\\\  ',
        ' ||~~@@(((@@@@@@)))@@~~|| ',
        '  \\\\~~@@((######))@@~~//  ',
        '   `~~\\\\\\@@@@@@@@///~~`   ',
        '      `----====----`      '
      ],
      (ch) => (ch === '#' ? '#ffffff' : ch === '@' ? '#22d3ee' : ch === '~' ? '#0d9488' : '#99f6e4'),
      (ch) => (ch === '#' ? '#f8fafc' : ch === '@' ? '#0891b2' : '#64748b')
    )
  }
};

const brinebeardResult = buildArticulatedBossPackage({
  bossId: 'brinebeard',
  displayName: 'Captain Brinebeard',
  bodyPlan: 'concept_art_whitebeard_admiral_brawler_biped',
  primaryInstrument: 'SLUNG_CHAINED_SEA_ANCHOR + IRON_BRAWLER_FISTS + CONDENSING_WATER_HARPOONS',
  themeSummary: 'Concept-Art Whitebeard Admiral Brawler — Upward Crescent White Mustache, Bare Muscular Six-Pack Torso, White/Gold Admiral Cape-Coat, Chained Sea Anchor & Condensing Hydro Harpoons',
  energyAccumulationMatrix: {
    energy_theme: 'Pressurized Brine Steam & Iron Knuckle Shock-Rings (#2dd4bf / #ffffff) + Taut Iron Link Chain Torque (O=O=O) + Condensing Hydro-Streams (#38bdf8)',
    primary_sockets: ['BRAWLER_FIST', 'ANCHOR_HEAD', 'HARPOON_HAND', 'SPYGLASS_HAND', 'CHEST_CORE'],
    causal_rules: {
      A01: 'Deep rear-leg brawler brace (pelvisDx -4.6, crouchSq 0.86) cocks BRAWLER_FIST way back as pressurized brine-steam & iron shock rings condense on knuckles (F01-F05) -> explosive full-body haymaker rush transfers bodyweight into a forward fist shockwave filling the rush box.',
      A02: 'Reaches behind right shoulder (armRRot +1.58) to unhook the slung Sea Anchor (WEAPON_R) with clanking chain tension & brine foam (F01-F05) -> hurls anchor forward on a taut iron link chain (F06-F09) with parallel water wake -> leans hard back (pelvisDx -3.4) at F10-F13 to yank and reel the anchor back through the lane.',
      A03: 'Raises both muscular arms high gathering spiraling abyssal currents around forearms (F01-F06), then slams boots & fists down (F06-F07) driving 3 hydro-currents into 3 swirling 3.5s whirlpool telegraphs -> violent vertical geyser eruption at F08-F14.',
      A04: 'Plants boots wide (pelvisDx 0, crouchSq 0.87), unhooks chained anchor, and swings it through 3 full 360-degree revolutions while paying out more chain on each turn (Turn 1 inner ring -> Turn 2 mid ring -> Turn 3 outer ring) with a 360-degree circular brine wake.',
      A05: 'Raises SPYGLASS_HAND firing a golden-crimson Admiral signal flare (F01-F05) while naval crosshair tracks player -> crosshair locks stationary for 3.0s (F05-F08) -> Pirate War Galleon sails broadside and fires a 5-cannonball parabolic barrage into the locked circle.',
      A06: 'Channels rising streams of ocean water into raised HARPOON_HAND (F01-F06), visibly condensing swirling water droplets into 3 solid barbed Water Harpoons at the apex of an ice-cream-cone telegraph -> hurls all 3 harpoons down the cone rays with parallel hydro floor trails.',
      A07: 'Two-handed tidal compression in front of bare muscular chest (CHEST_CORE) pulls spiraling ocean currents inward to form a giant rotating sphere of abyssal water (F01-F06) -> two-palm push sends the orb slowly down the fair OHK corridor with a wide parallel tidal wake.'
    }
  },
  sourceRelPath: 'public/assets/aistudio/brinebeard_clean_concept.json',
  preprocessSourceFn: solidifyBrinebeardConceptArtGrid,
  fallbackHex: '#e2e8f0',
  paletteRefineFn: (_x, _y, _ch, hex) => hex,
  layerOrder: [
    'CAPE', 'LEG_R', 'LEG_L', 'FOOT_R', 'FOOT_L',
    'SKIRT', 'PELVIS', 'TORSO', 'ARM_L', 'FOREARM_L', 'HAND_L',
    'HEAD', 'HAT_CROWN', 'ARM_R', 'FOREARM_R', 'HAND_R', 'WEAPON_R'
  ],
  rearExcludeLayers: ['HEAD', 'HAT_CROWN'],
  frontHeadLayers: ['HEAD', 'HAT_CROWN'],
  classifyCellFn: (x, y) => {
    // Slung Chained Sea Anchor on viewer-left (cols 18..34, rows 24..54)
    if (x <= 34 && y >= 24 && y <= 54) return 'WEAPON_R';
    // Giant upward-curving white crescent mustache & bandana (rows 3..12, cols 45..83)
    if (y <= 12 && x >= 45 && x <= 83) {
      if (x <= 55 || x >= 73 || y <= 6) return 'HAT_CROWN';
      return 'HEAD';
    }
    // White-and-Gold Admiral Cape-Coat draped over shoulders (cols 31..49 & 79..97, rows 13..56)
    if (y >= 13 && y <= 56 && (x <= 40 || x >= 89)) return 'CAPE';
    // Viewer-left muscular brawler arm & iron fist (cols 39..49, rows 18..46)
    if (x <= 49 && y >= 18 && y <= 46) return y >= 37 ? 'HAND_R' : (y >= 28 ? 'FOREARM_R' : 'ARM_R');
    // Viewer-right muscular brawler arm & iron fist (cols 79..89, rows 18..46)
    if (x >= 79 && y >= 18 && y <= 46) return y >= 37 ? 'HAND_L' : (y >= 28 ? 'FOREARM_L' : 'ARM_L');
    // Heavy pirate sea-boots & solidified captain's breeches
    if (y >= 60) return x < 64 ? 'FOOT_R' : 'FOOT_L';
    if (y >= 38) return x < 64 ? 'LEG_R' : 'LEG_L';
    if (y >= 33) return 'PELVIS';
    return 'TORSO';
  },
  joints: {
    pelvis: { x: 64, y: 36 },
    neck: { x: 64, y: 14 },
    shoulder_R: { x: 48, y: 17 },
    elbow_R: { x: 44, y: 28 },
    hand_R: { x: 43, y: 40 },
    shoulder_L: { x: 80, y: 17 },
    elbow_L: { x: 84, y: 28 },
    hand_L: { x: 85, y: 40 },
    ankle_R: { x: 50, y: 61 },
    ankle_L: { x: 78, y: 61 }
  },
  visualCenterline: { spine_col: 64, core_row: 26, feet_row: 69 },
  neutralSockets: {
    ANCHOR_HEAD: { x: 26, y: 42, layer: 'WEAPON_R' },
    BRAWLER_FIST: { x: 85, y: 40, layer: 'HAND_L' },
    SPYGLASS_HAND: { x: 43, y: 22, layer: 'ARM_R' },
    HARPOON_HAND: { x: 84, y: 20, layer: 'ARM_L' },
    CHEST_CORE: { x: 64, y: 25, layer: 'TORSO' },
    GROUND_ANCHOR: { x: 64, y: 69, layer: 'PELVIS' }
  },
  overlayFrameFn: ({ fi, atkId, drawStamp, projectPoint, transformPoint, offsetFwd }) => {
    // A01: Pressurized brine-steam & iron shock-rings condensing on cocked BRAWLER_FIST (F01..F05) + forward impact blast (F06..F10)
    if (atkId === 'A01' && fi >= 1 && fi <= 10) {
      const [fx, fy] = projectPoint(...transformPoint(85, 40, 'HAND_L'), 'HAND_L');
      if (fi <= 5) {
        drawStamp(fx, fy, [
          ' ((~~###~~)) ',
          ' ((#[@@@]#)) ',
          ' ((~~###~~)) '
        ], (ch) => (ch === '@' ? '#ffffff' : ch === '#' ? '#2dd4bf' : '#38bdf8'));
      } else {
        const [ox, oy] = offsetFwd(fx, fy, 7);
        drawStamp(ox, oy, [
          '  ///((###))>>> ',
          ' ===((@@@@@))>>>',
          '  \\\\\\((###))>>> '
        ], (ch) => (ch === '>' || ch === 'v' || ch === '^' || ch === '<' || ch === '@' ? '#ffffff' : '#2dd4bf'));
      }
    }
    // A02: Unhooking heavy Chained Sea Anchor overhead with taut iron chain links (F01..F05)
    if (atkId === 'A02' && fi >= 1 && fi <= 5) {
      const [ax, ay] = projectPoint(...transformPoint(26, 36, 'WEAPON_R'), 'WEAPON_R');
      drawStamp(ax, ay - 4, [
        ' O=O=O+(@@@)+ ',
        '     /==|#|==\\ '
      ], (ch) => (ch === '@' ? '#2dd4bf' : ch === 'O' || ch === '=' ? '#ffffff' : '#cbd5e1'));
    }
    // A03: Spiraling abyssal water currents gathered around both raised arms before ground slam (F01..F06)
    if (atkId === 'A03' && fi >= 1 && fi <= 6) {
      const [rx, ry] = projectPoint(...transformPoint(43, 24, 'HAND_R'), 'HAND_R');
      const [lx, ly] = projectPoint(...transformPoint(85, 24, 'HAND_L'), 'HAND_L');
      const stamp = [' ~~~((@@))~~~ ', '  ~~~\\##/~~~  '];
      drawStamp(rx, ry - 3, stamp, (ch) => (ch === '@' ? '#ffffff' : '#2dd4bf'));
      drawStamp(lx, ly - 3, stamp, (ch) => (ch === '@' ? '#ffffff' : '#38bdf8'));
    }
    // A05: Golden-crimson Admiral signal flare above raised command hand (F01..F06)
    if (atkId === 'A05' && fi >= 1 && fi <= 6) {
      const [sx, sy] = projectPoint(...transformPoint(43, 18, 'HAND_R'), 'HAND_R');
      drawStamp(sx, sy - 5, [
        '  \\*#*/  ',
        ' --(@)-- ',
        '  /*#*\\  '
      ], (ch) => (ch === '@' ? '#ffffff' : ch === '*' ? '#fde047' : '#f97316'));
    }
    // A06: Rising liquid water droplets condensing into 3 barbed Water Harpoons above raised hand (F01..F06)
    if (atkId === 'A06' && fi >= 1 && fi <= 6) {
      const [hx, hy] = projectPoint(...transformPoint(84, 18, 'HAND_L'), 'HAND_L');
      if (fi <= 3) {
        drawStamp(hx, hy - 4, [
          '  ~ o  :  o ~  ',
          ' ~ (~~~@~~~) ~ ',
          '   ~ : o : ~   '
        ], (ch) => (ch === '@' || ch === 'o' ? '#ffffff' : '#38bdf8'));
      } else {
        const [ox, oy] = offsetFwd(hx, hy - 4, 4);
        drawStamp(ox, oy, [
          '  ~~~+===###>> ',
          ' ~~~~+===@@@>>>',
          '  ~~~+===###>> '
        ], (ch) => (ch === '>' || ch === 'v' || ch === '^' || ch === '<' || ch === '@' ? '#ffffff' : ch === '#' ? '#2dd4bf' : '#38bdf8'));
      }
    }
    // A07: Slow Abyssal Water Orb compressing & swelling between both palms in front of bare muscular chest (F01..F07)
    if (atkId === 'A07' && fi >= 1 && fi <= 7) {
      const [cx, cy] = projectPoint(...transformPoint(64, 24, 'TORSO'), 'TORSO');
      drawStamp(cx, cy, [
        '   .~~~====~~~.   ',
        '  ~((@@####@@))~  ',
        ' ~((@@(@@@@)@@))~ ',
        '  ~((@@####@@))~  ',
        '   `~~~====~~~`   '
      ], (ch) => (ch === '#' ? '#ffffff' : ch === '@' ? '#22d3ee' : '#2dd4bf'));
    }
  },
  attackKeyframes: {
    // A01: Deep rear-leg brawler brace cocking BRAWLER_FIST -> explosive charging iron-fist haymaker
    A01: [
      { f: 0, armLRot: 0 },
      { f: 3, pelvisDx: -3.4, pelvisDy: 2.4, crouchSq: 0.90, torsoRot: -0.22, armLRot: 1.05, forearmLRot: 0.68, armRRot: -0.28, legLShift: 2.8, legRShift: -2.8 },
      { f: 5, pelvisDx: -4.6, pelvisDy: 3.2, crouchSq: 0.86, torsoRot: -0.30, armLRot: 1.35, forearmLRot: 0.88, armRRot: -0.38, legLShift: 3.5, legRShift: -3.5 },
      { f: 7, pelvisDx: 8.6, pelvisDy: 1.4, crouchSq: 0.92, torsoRot: 0.36, headRot: -0.16, armLRot: -1.48, forearmLRot: -0.38, armRRot: 0.48, legLShift: -4.5, legRShift: 4.5 },
      { f: 11, pelvisDx: 4.5, torsoRot: 0.18, armLRot: -0.82 },
      { f: 15, pelvisDx: 0, pelvisDy: 0, crouchSq: 1.0, torsoRot: 0, armLRot: 0, armRRot: 0 }
    ],
    // A02: Unhooks Sea Anchor from right shoulder -> hurls forward on chain (F06-F09) -> leans hard back reeling anchor in (F10-F13)
    A02: [
      { f: 0, armRRot: 0 },
      { f: 3, pelvisDx: -2.4, pelvisDy: 1.8, torsoRot: -0.18, armRRot: 1.25, weaponRRot: 0.55 },
      { f: 5, pelvisDx: -3.2, pelvisDy: 2.4, torsoRot: -0.26, armRRot: 1.62, weaponRRot: 0.76 },
      { f: 7, pelvisDx: 5.2, pelvisDy: 1.2, torsoRot: 0.30, armRRot: -1.28, hideWeaponR: true },
      { f: 10, pelvisDx: -3.4, pelvisDy: 2.0, crouchSq: 0.90, torsoRot: -0.26, armRRot: 1.15, armLRot: 0.65, hideWeaponR: true },
      { f: 15, pelvisDx: 0, pelvisDy: 0, crouchSq: 1.0, torsoRot: 0, armRRot: 0, armLRot: 0 }
    ],
    // A03: Raises both arms channeling abyssal currents -> heavy ground slam erupting 3 Ocean Whirlpools
    A03: [
      { f: 0, armRRot: 0, armLRot: 0 },
      { f: 3, pelvisDy: -1.6, torsoRot: -0.05, headRot: 0.14, armRRot: -1.35, armLRot: 1.35 },
      { f: 5, pelvisDy: -2.4, torsoRot: -0.06, headRot: 0.18, armRRot: -1.68, armLRot: 1.68 },
      { f: 7, pelvisDy: 4.4, crouchSq: 0.84, torsoRot: 0.16, armRRot: 0.55, armLRot: -0.55 },
      { f: 11, pelvisDy: 2.0, crouchSq: 0.93, torsoRot: 0.08 },
      { f: 15, pelvisDx: 0, pelvisDy: 0, crouchSq: 1.0, torsoRot: 0, armRRot: 0, armLRot: 0 }
    ],
    // A04: Whirlwind Chained Anchor 3 full 360° growing turns while planted at pelvisDx=0
    A04: [
      { f: 0, torsoRot: 0 },
      { f: 3, pelvisDy: 3.2, crouchSq: 0.87, torsoRot: -0.34, armRRot: -0.98, armLRot: 0.48, hideWeaponR: true },
      { f: 5, pelvisDy: 3.4, crouchSq: 0.87, torsoRot: 0.36, armRRot: 0.88, armLRot: -0.48, hideWeaponR: true },
      { f: 7, pelvisDy: 3.4, crouchSq: 0.87, torsoRot: -0.36, armRRot: -1.08, armLRot: 0.58, hideWeaponR: true },
      { f: 9, pelvisDy: 3.2, crouchSq: 0.87, torsoRot: 0.36, armRRot: 0.98, armLRot: -0.58, hideWeaponR: true },
      { f: 11, pelvisDy: 2.8, crouchSq: 0.91, torsoRot: -0.28, armRRot: -0.84, hideWeaponR: true },
      { f: 15, pelvisDx: 0, pelvisDy: 0, crouchSq: 1.0, torsoRot: 0, armRRot: 0, armLRot: 0 }
    ],
    // A05: Raises signal flare hand -> crosshair tracks player then locks 3.0s -> Pirate War Galleon fires broadside barrage
    A05: [
      { f: 0, armRRot: 0 },
      { f: 3, pelvisDy: -0.8, torsoRot: 0.06, headRot: -0.10, armRRot: -1.55, armLRot: -0.15 },
      { f: 5, pelvisDy: -1.2, torsoRot: 0.08, headRot: -0.14, armRRot: -1.78, armLRot: -0.22 },
      { f: 8, pelvisDy: -1.0, torsoRot: 0.06, armRRot: -1.68, armLRot: -0.18 },
      { f: 11, pelvisDx: 1.8, pelvisDy: 1.2, torsoRot: 0.14, armRRot: -0.45, armLRot: 0.42 },
      { f: 15, pelvisDx: 0, pelvisDy: 0, torsoRot: 0, armRRot: 0, armLRot: 0 }
    ],
    // A06: Channels rising ocean water condensing into 3 solid Water Harpoons -> ice-cream-cone throw (apex at boss!)
    A06: [
      { f: 0, armLRot: 0 },
      { f: 3, pelvisDx: -1.8, pelvisDy: -1.0, torsoRot: -0.12, armLRot: 1.48, forearmLRot: 0.42 },
      { f: 5, pelvisDx: -2.4, pelvisDy: -1.5, torsoRot: -0.16, armLRot: 1.72, forearmLRot: 0.55 },
      { f: 7, pelvisDx: 3.8, pelvisDy: 1.4, torsoRot: 0.26, armLRot: -1.35, forearmLRot: -0.28 },
      { f: 11, pelvisDx: 1.6, torsoRot: 0.10, armLRot: -0.65 },
      { f: 15, pelvisDx: 0, pelvisDy: 0, torsoRot: 0, armLRot: 0, forearmLRot: 0 }
    ],
    // A07 (OHK): Two-hand tidal compression gathering giant Abyssal Water Orb -> slow straight push
    A07: [
      { f: 0, armRRot: 0, armLRot: 0 },
      { f: 3, pelvisDy: 1.6, crouchSq: 0.92, torsoRot: -0.04, armRRot: -0.95, armLRot: 0.95 },
      { f: 5, pelvisDy: 2.2, crouchSq: 0.89, torsoRot: -0.06, armRRot: -1.25, armLRot: 1.25 },
      { f: 7, pelvisDx: 4.6, pelvisDy: 0.8, crouchSq: 0.94, torsoRot: 0.24, armRRot: -0.55, armLRot: 0.55 },
      { f: 11, pelvisDx: 2.4, torsoRot: 0.12, armRRot: -0.28, armLRot: 0.28 },
      { f: 15, pelvisDx: 0, pelvisDy: 0, crouchSq: 1.0, torsoRot: 0, armRRot: 0, armLRot: 0 }
    ]
  },
  projectiles: brinebeardProjectiles,
  attackContracts: [
    {
      attack_id: 'A01',
      name: 'Iron-Fist Rush Punch',
      category: 'PHYSICAL',
      spreadsheet_rule: 'Runs in and tries to punch with heavy pirate fist.',
      weight_and_energy_transfer: 'Deep rear-leg brawler brace cocks BRAWLER_FIST while pressurized brine-steam & iron shock rings condense on his knuckles (F01-F05) -> full-body lunging haymaker transfers weight into a forward fist shockwave cone.'
    },
    {
      attack_id: 'A02',
      name: 'Chained Anchor Throw & Reel',
      category: 'PHYSICAL',
      spreadsheet_rule: 'Pulls anchor from back/shoulder, throws on chain, and reels back hitting both ways.',
      weight_and_energy_transfer: 'Unhooks slung Sea Anchor from right shoulder with taut chain tension (F01-F05) -> hurls anchor forward on taut iron link chain with parallel water wake (F06-F09) -> leans hard back at F10-F13 to yank and reel the anchor back.'
    },
    {
      attack_id: 'A03',
      name: '3 Ocean Whirlpools',
      category: 'ENERGY',
      spreadsheet_rule: 'Summons 3 whirlpools around arena that erupt after 3-4s telegraph.',
      weight_and_energy_transfer: 'Raises both arms gathering spiraling abyssal currents around forearms (F01-F06), then slams boots/fists down driving 3 hydro-currents into 3 swirling 3.5s whirlpools that erupt into tall hydro-geysers.'
    },
    {
      attack_id: 'A04',
      name: '3-Turn Whirlwind Anchor',
      category: 'PHYSICAL',
      spreadsheet_rule: 'Stands planted spinning chained anchor through 3 full 360° turns growing larger each turn.',
      weight_and_energy_transfer: 'Plants boots wide (pelvisDx 0) and swings the chained Sea Anchor through 3 full 360° revolutions, paying out more chain on each turn (inner -> mid -> outer ring) with a 360° circular brine wake.'
    },
    {
      attack_id: 'A05',
      name: 'Pirate Ship Crosshair Barrage',
      category: 'ENERGY',
      spreadsheet_rule: 'Raises hand; auto-aim crosshair tracks player then stops 3s before pirate ship fires cannonballs.',
      weight_and_energy_transfer: 'Raises SPYGLASS_HAND firing an Admiral signal flare (F01-F05) while naval crosshair tracks player -> crosshair locks stationary for 3.0s -> Pirate War Galleon sails broadside and fires a 5-cannonball parabolic barrage.'
    },
    {
      attack_id: 'A06',
      name: '3 Water Harpoons Cone',
      category: 'ENERGY',
      spreadsheet_rule: 'Channels condensing water into 3 harpoons and throws in an ice-cream cone apex toward boss.',
      weight_and_energy_transfer: 'Channels rising water streams into raised HARPOON_HAND (F01-F06), visibly condensing liquid droplets into 3 solid barbed Water Harpoons at the apex of an ice-cream-cone telegraph -> hurls all 3 down the cone rays with parallel hydro floor trails.'
    },
    {
      attack_id: 'A07',
      name: 'Slow Abyssal Water Orb (OHK)',
      category: 'ENERGY',
      spreadsheet_rule: 'Gathers circle/orb of water and shoots slowly down fair lane so player can dodge easily.',
      weight_and_energy_transfer: 'Two-handed tidal compression in front of bare muscular chest (CHEST_CORE) compresses spiraling ocean currents into a giant rotating sphere of abyssal water (F01-F06) -> slow two-palm push down fair OHK lane with wide parallel tidal wake.'
    }
  ]
});

/* ============================================================================
 * 2. CONDUCTOR (Maestro — 4/4 Notes, Guqin Zither, Timpani Drums & Baton)
 *    IMPORTANT: Strips baked floating music staffs/notes cleanly into ambient_stripped_cells!
 * ============================================================================ */
const conductorProjectiles = {
  A01_QUARTER_NOTE: {
    attack_id: 'A01',
    name: '4/4 Quarter Note (Sine Wave)',
    ascii: makeSculptedProj(
      [
        '      ||\\\\    ',
        '      ||  \\\\  ',
        '      ||      ',
        '  //@@@@\\\\    ',
        '  \\\\@@@@//    '
      ],
      (ch) => (ch === '@' ? '#fde047' : '#ffffff'),
      (ch) => (ch === '@' ? '#eab308' : '#e2e8f0')
    )
  },
  A02_HALF_NOTE: {
    attack_id: 'A02',
    name: '4/4 Rapid Half-Note (Zigzag Parabola)',
    ascii: makeSculptedProj(
      [
        '     ||\\   ',
        '     || \\  ',
        '  /==||  ',
        '  \\==/   '
      ],
      (ch) => (ch === '|' || ch === '=' ? '#fb7185' : '#fde047'),
      () => '#cbd5e1'
    )
  },
  A03_CHAINED_DOUBLE_NOTE: {
    attack_id: 'A03',
    name: 'Tethered Double Eighth Note',
    ascii: makeSculptedProj(
      [
        '     +================+   ',
        '     ||              ||   ',
        '     ||              ||   ',
        '  //@@@\\\\  ~~~~~~  //@@@\\\\ ',
        '  \\\\@@@//          \\\\@@@// '
      ],
      (ch) => (ch === '@' ? '#fde047' : ch === '~' ? '#38bdf8' : '#ffffff'),
      (ch) => (ch === '@' ? '#eab308' : '#cbd5e1')
    )
  },
  A05_GUQIN_ZITHER_NOTE: {
    attack_id: 'A05',
    name: 'Guqin Pluck Note (16-Beat Barrage)',
    ascii: makeSculptedProj(
      [
        '  ~~//###\\\\>> ',
        '  ~~\\\\###//>> '
      ],
      (ch) => (ch === '#' ? '#fef08a' : ch === '>' ? '#fb7185' : '#f59e0b'),
      () => '#e2e8f0'
    )
  },
  A07_SPINNING_BATON: {
    attack_id: 'A07',
    name: 'End-Over-End Flipping Maestro Baton (OHK)',
    ascii: makeSculptedProj(
      [
        '   ((O))=======----------====>>> '
      ],
      (ch) => (ch === 'O' ? '#ef4444' : ch === '>' ? '#ffffff' : '#fde047'),
      (ch) => (ch === 'O' ? '#dc2626' : '#e2e8f0')
    )
  }
};

function isConductorFloatingMusicNote(x, y) {
  // Viewer-left music staff & quarter/eighth notes (outside baton triangle [35..54, 2..19] & coat skirt [26..56, 40..68])
  if (x <= 37 && y >= 15 && y <= 37) return true;
  if (x <= 32 && y >= 37 && y <= 46) return true;
  if (x <= 40 && y >= 10 && y <= 16) return true;
  // Subtle stray staff dashes between baton & top hat (c=45..57, r=10..16)
  if (x >= 45 && x <= 57 && y >= 10 && y <= 16 && distToSeg(x, y, 53, 2, 40, 17) > 3.2) return true;
  // Viewer-right floating musical staves & notes above & right of extended conducting arm
  if (x >= 80 && y >= 2 && y <= 14 && distToSeg(x, y, 80, 18, 96, 8) > 3.5) return true;
  if (x >= 82 && y >= 15 && y <= 35 && distToSeg(x, y, 76, 22, 95, 11) > 4.2) return true;
  return false;
}

const conductorResult = buildArticulatedBossPackage({
  bossId: 'conductor',
  displayName: 'The Grand Conductor',
  bodyPlan: 'biped_maestro_multi_instrument',
  primaryInstrument: 'MAESTRO_BATON + GUQIN_ZITHER + WAR_DRUMS',
  themeSummary: 'Grand Finale Maestro — 4/4 Time Signatures, Sine & Zigzag Melodies, Guqin 16-Beat Barrage & Timpani Drums',
  energyAccumulationMatrix: {
    energy_theme: '4/4 Symphonic Resonance (#fde047 / #ffffff) + Acoustic Guqin Harmonics (#fb7185) + Timpani Drum Seismic Tremors',
    primary_sockets: ['BATON_TIP', 'OPEN_PALM_L', 'INSTRUMENT_CORE', 'MOUTH_CHANT'],
    causal_rules: {
      A01: 'Smooth 4/4 conducting sweeps gather golden harmonic cadence at BATON_TIP -> 4 quarter notes travel along a precalculated sine wave.',
      A02: '4.0s intense 4/4 crescendo buildup at BATON_TIP & OPEN_PALM_L -> 8 rapid half-notes fire in angular zigzag parabolas.',
      A03: 'Crossed two-arm symphony sweep links two eighth notes at BATON_TIP -> fires tethered double note.',
      A04: 'Chest expansion & head-back inhale at MOUTH_CHANT -> radial sonic crescendo howl blast (knockback + light damage).',
      A05: 'Materializes horizontal Chinese Guqin Zither across INSTRUMENT_CORE -> plucks 16 beats (4x 4/4 bars of mixed 0.5s & 1.0s notes).',
      A06: 'Materializes twin War Timpani Kettle Drums at INSTRUMENT_CORE -> alternating mallet strikes turn floor circles unstable for 5s (slow + DoT).',
      A07: 'Deep shoulder wind-back coils kinetic spin into BATON_TIP -> hurls baton flipping end-over-end slowly down fair OHK lane.'
    }
  },
  sourceRelPath: 'public/assets/aistudio/conductor_clean_concept.json',
  fallbackHex: '#fff7bd',
  paletteRefineFn: (_x, y, _ch, hex) => brightenColorMinLum(hex, y <= 18 ? 0.28 : 0.25, '#f59e0b', 0.08),
  layerOrder: [
    'SKIRT', 'LEG_R', 'LEG_L', 'FOOT_R', 'FOOT_L',
    'PELVIS', 'TORSO', 'ARM_L', 'HAND_L',
    'HEAD', 'HAT_CROWN', 'ARM_R', 'HAND_R', 'WEAPON_R'
  ],
  rearExcludeLayers: ['HEAD'],
  frontHeadLayers: ['HEAD', 'HAT_CROWN'],
  classifyCellFn: (x, y) => {
    if (isConductorFloatingMusicNote(x, y)) return 'AMBIENT_STRIPPED';
    if (y <= 12 && x >= 55 && x <= 80) return 'HAT_CROWN';
    if (y <= 20 && x >= 59 && x <= 77) return 'HEAD';
    // Raised baton on viewer-left from tip [53,2] to hand [40,16]
    if (distToSeg(x, y, 53, 2, 39, 17) <= 3.0 && y <= 18 && x <= 55) return 'WEAPON_R';
    if (x <= 56 && y >= 13 && y <= 33) return y <= 23 ? 'HAND_R' : 'ARM_R';
    if (x >= 76 && y >= 5 && y <= 26) return y <= 17 ? 'HAND_L' : 'ARM_L';
    if (y >= 64) return x < 69 ? 'FOOT_R' : 'FOOT_L';
    if (y >= 46) {
      if (x >= 57 && x <= 78) return 'LEG_L';
      return 'SKIRT';
    }
    if (y >= 34) return x >= 56 && x <= 79 ? 'PELVIS' : 'SKIRT';
    return 'TORSO';
  },
  joints: {
    pelvis: { x: 66, y: 36 },
    neck: { x: 67, y: 18 },
    shoulder_R: { x: 56, y: 20 },
    elbow_R: { x: 47, y: 24 },
    hand_R: { x: 40, y: 16 },
    shoulder_L: { x: 78, y: 20 },
    elbow_L: { x: 87, y: 20 },
    hand_L: { x: 96, y: 12 },
    ankle_R: { x: 63, y: 66 },
    ankle_L: { x: 76, y: 66 }
  },
  visualCenterline: { spine_col: 66, core_row: 31, feet_row: 70 },
  neutralSockets: {
    BATON_TIP: { x: 52, y: 3, layer: 'WEAPON_R' },
    OPEN_PALM_L: { x: 96, y: 11, layer: 'HAND_L' },
    MOUTH_CHANT: { x: 67, y: 15, layer: 'HEAD' },
    INSTRUMENT_CORE: { x: 66, y: 34, layer: 'TORSO' },
    GROUND_ANCHOR: { x: 66, y: 70, layer: 'PELVIS' }
  },
  overlayFrameFn: ({ fi, atkId, drawStamp, projectPoint, transformPoint }) => {
    // A05: Pulls out horizontal Chinese Lay-Down Guitar (Guqin Zither) across waist!
    if (atkId === 'A05' && fi >= 2 && fi <= 13) {
      const [ix, iy] = projectPoint(...transformPoint(66, 34, 'TORSO'), 'TORSO');
      drawStamp(ix, iy, [
        '  /======================================\\  ',
        ' |  () :: ---================--- :: (o)   | ',
        '  \\======================================/  '
      ], (ch) => (ch === 'o' || ch === 'O' ? '#ef4444' : ch === ':' ? '#ffffff' : '#f59e0b'));
    }
    // A06: Pulls out twin War Timpani Kettle Drums in front of knees!
    if (atkId === 'A06' && fi >= 2 && fi <= 13) {
      const [ix, iy] = projectPoint(...transformPoint(66, 40, 'PELVIS'), 'PELVIS');
      drawStamp(ix - 10, iy, [
        '  (======)  ',
        '  |######|  ',
        '   \\====/   '
      ], (ch) => (ch === '#' ? '#fb7185' : '#fde047'));
      drawStamp(ix + 10, iy, [
        '  (======)  ',
        '  |######|  ',
        '   \\====/   '
      ], (ch) => (ch === '#' ? '#fb7185' : '#fde047'));
    }
  },
  attackKeyframes: {
    // A01: Smooth 4/4 baton conducting wave (Beat 1..4)
    A01: [
      { f: 0, armRRot: 0 },
      { f: 3, torsoRot: -0.10, armRRot: -0.65, weaponRRot: -0.45, armLRot: 0.35 },
      { f: 5, torsoRot: 0.08, armRRot: 0.55, weaponRRot: 0.55, armLRot: -0.25 },
      { f: 8, torsoRot: -0.10, armRRot: -0.45, weaponRRot: -0.45, armLRot: 0.45 },
      { f: 11, torsoRot: 0.12, armRRot: 0.72, weaponRRot: 0.48, armLRot: -0.35 },
      { f: 15, torsoRot: 0, armRRot: 0, weaponRRot: 0, armLRot: 0 }
    ],
    // A02: 4s intense 4/4 buildup -> snapping angular zigzag baton slashes
    A02: [
      { f: 0, armRRot: 0, armLRot: 0 },
      { f: 4, pelvisDy: -1.6, torsoRot: -0.06, armRRot: -1.15, armLRot: 1.15, skirtLag: 0.14 },
      { f: 6, pelvisDy: 2.0, torsoRot: 0.24, armRRot: 0.95, weaponRRot: 0.75, armLRot: -0.85, skirtLag: -0.22 },
      { f: 9, pelvisDy: -1.8, torsoRot: -0.24, armRRot: -1.10, weaponRRot: -0.75, armLRot: 0.85, skirtLag: 0.22 },
      { f: 12, pelvisDy: 1.4, torsoRot: 0.18, armRRot: 0.75, armLRot: -0.65 },
      { f: 15, pelvisDy: 0, torsoRot: 0, armRRot: 0, armLRot: 0, weaponRRot: 0 }
    ],
    // A03: Crossed symphony sweep releasing Chained Double Note
    A03: [
      { f: 0, armRRot: 0 },
      { f: 3, pelvisDx: -2.0, torsoRot: -0.14, armRRot: 0.82, armLRot: -0.78 },
      { f: 5, pelvisDx: -2.6, torsoRot: -0.18, armRRot: 1.05, armLRot: -0.95 },
      { f: 7, pelvisDx: 3.0, torsoRot: 0.22, armRRot: -1.08, armLRot: 0.98 },
      { f: 11, pelvisDx: 1.4, torsoRot: 0.10, armRRot: -0.52, armLRot: 0.48 },
      { f: 15, pelvisDx: 0, torsoRot: 0, armRRot: 0, armLRot: 0 }
    ],
    // A04: Head thrown back Sonic Howl/Shout radial blast (knockback + slight damage)
    A04: [
      { f: 0, torsoRot: 0 },
      { f: 3, pelvisDy: 2.4, torsoRot: 0.12, headRot: -0.22, armRRot: 0.75, armLRot: -0.75, skirtLag: 0.12 },
      { f: 5, pelvisDy: 3.0, torsoRot: 0.16, headRot: -0.28, armRRot: 0.95, armLRot: -0.95, skirtLag: 0.16 },
      { f: 7, pelvisDy: -2.2, torsoRot: -0.24, headRot: 0.35, armRRot: -1.45, armLRot: 1.45, skirtLag: -0.30 },
      { f: 11, pelvisDy: -1.0, torsoRot: -0.12, headRot: 0.18, armRRot: -0.75, armLRot: 0.75 },
      { f: 15, pelvisDy: 0, torsoRot: 0, headRot: 0, armRRot: 0, armLRot: 0 }
    ],
    // A05: Holds & plucks Chinese Lay-Down Guqin Zither (4 bars x 4 beats = 16 notes!)
    A05: [
      { f: 0, armRRot: 0 },
      { f: 3, pelvisDy: 1.8, crouchSq: 0.92, torsoRot: 0.08, armRRot: 0.95, armLRot: -0.88, hideWeaponR: true },
      { f: 6, pelvisDy: 2.2, crouchSq: 0.91, torsoRot: -0.08, armRRot: 1.18, armLRot: -1.05, hideWeaponR: true },
      { f: 9, pelvisDy: 2.0, crouchSq: 0.91, torsoRot: 0.10, armRRot: 0.85, armLRot: -0.95, hideWeaponR: true },
      { f: 12, pelvisDy: 1.6, crouchSq: 0.93, torsoRot: -0.08, armRRot: 1.05, armLRot: -0.88, hideWeaponR: true },
      { f: 15, pelvisDy: 0, crouchSq: 1.0, torsoRot: 0, armRRot: 0, armLRot: 0 }
    ],
    // A06: Alternate rapid mallet strikes beating Timpani War Drums (slow + 5s DoT unstable ground)
    A06: [
      { f: 0, armRRot: 0 },
      { f: 3, pelvisDy: 2.0, armRRot: -0.85, armLRot: 1.15, hideWeaponR: true },
      { f: 5, pelvisDy: 2.8, armRRot: 1.15, armLRot: -0.85, hideWeaponR: true },
      { f: 7, pelvisDy: 2.6, armRRot: -0.95, armLRot: 1.25, hideWeaponR: true },
      { f: 10, pelvisDy: 2.8, armRRot: 1.25, armLRot: -0.95, hideWeaponR: true },
      { f: 15, pelvisDy: 0, torsoRot: 0, armRRot: 0, armLRot: 0 }
    ],
    // A07 (OHK): Deep wind-back chucking Baton end-over-end down OHK lane (baton leaves hand F07..F12!)
    A07: [
      { f: 0, armRRot: 0 },
      { f: 3, pelvisDx: -2.8, pelvisDy: 1.2, torsoRot: -0.22, armRRot: 1.25, weaponRRot: 0.55 },
      { f: 6, pelvisDx: -3.6, pelvisDy: 1.8, torsoRot: -0.30, armRRot: 1.65, weaponRRot: 0.78 },
      { f: 9, pelvisDx: 4.8, pelvisDy: 1.0, torsoRot: 0.30, headRot: -0.14, armRRot: -1.35, hideWeaponR: true },
      { f: 12, pelvisDx: 2.8, torsoRot: 0.16, armRRot: -0.85, hideWeaponR: true },
      { f: 15, pelvisDx: 0, pelvisDy: 0, torsoRot: 0, headRot: 0, armRRot: 0, weaponRRot: 0 }
    ]
  },
  projectiles: conductorProjectiles,
  attackContracts: [
    { attack_id: 'A01', name: '4/4 Quarter Note Sine Wave', category: 'ENERGY', spreadsheet_rule: '4/4 time: 4 quarter notes 1s apart emerge along winding precalculated sine wave.' },
    { attack_id: 'A02', name: '8-Note Zigzag Half-Note Mania', category: 'ENERGY', spreadsheet_rule: 'Channels 4s in 4/4 then fires 8 faster half-notes in angular zigzag parabolas.' },
    { attack_id: 'A03', name: 'Chained Double Note', category: 'ENERGY', spreadsheet_rule: 'Fires two linked musical notes chained together.' },
    { attack_id: 'A04', name: 'Sonic Crescendo Howl', category: 'ENERGY', spreadsheet_rule: 'Radial sonic howl blast causing knockback and light damage.' },
    { attack_id: 'A05', name: 'Guqin Lay-Down Zither (16 Beats)', category: 'ENERGY', spreadsheet_rule: 'Pulls out Chinese lay-down guitar and fires 4x 4/4 bars (16 beats of mixed 0.5s & 1s notes).' },
    { attack_id: 'A06', name: 'Timpani War Drums (Unstable 5s)', category: 'HYBRID', spreadsheet_rule: 'Beats drums turning floor circles unstable: slow + DoT for 5s if stood in.' },
    { attack_id: 'A07', name: 'Flipping Baton Throw (OHK)', category: 'PHYSICAL', spreadsheet_rule: 'Long-distance slow baton chuck flipping end-over-end in mid-air down fair OHK lane.' }
  ]
});

/* ============================================================================
 * 3. QUEEN VESPA (Royal Hive Empress — Hornets, Slinky Swarms & Red Stinger)
 * ============================================================================ */
const vespaProjectiles = {
  A01_HORNET_DRONE: {
    attack_id: 'A01',
    name: 'Swirling Slinky Hornet Drone',
    ascii: makeSculptedProj(
      [
        '     /\\\\  /\\\\     ',
        '  <<==((@@@@))==>> ',
        '     \\\\/  \\\\/     '
      ],
      (ch) => (ch === '@' ? '#fde047' : ch === '>' ? '#ef4444' : '#fef3c7'),
      (ch) => (ch === '@' ? '#f59e0b' : '#cbd5e1')
    )
  },
  A03_BARBED_STINGER_BOLT: {
    attack_id: 'A03',
    name: 'Detached Barbed Chitin Stinger',
    ascii: makeSculptedProj(
      [
        '   ===###---------=====>>> ',
        '   ===###---------=====>>> '
      ],
      (ch) => (ch === '>' ? '#ffffff' : ch === '#' ? '#ef4444' : '#f59e0b'),
      (ch) => (ch === '#' ? '#dc2626' : '#e2e8f0')
    )
  },
  A05_WORKER_BEE: {
    attack_id: 'A05',
    name: 'Worker Drone Bee',
    ascii: makeSculptedProj(
      [
        '   /\\/\\   ',
        ' <=((@@))=> ',
        '   \\/\\/   '
      ],
      (ch) => (ch === '@' ? '#f59e0b' : '#fef3c7'),
      () => '#cbd5e1'
    )
  },
  A07_CRIMSON_ROYAL_STINGER: {
    attack_id: 'A07',
    name: 'Crimson Royal Stinger Charge (OHK)',
    ascii: makeSculptedProj(
      [
        '       /==\\\\                     ',
        '  +===@@@@@===================>>>> ',
        '  +===@@@@@===================>>>> ',
        '       \\==//                     '
      ],
      (ch) => (ch === '>' ? '#ffffff' : ch === '@' || ch === '=' ? '#ef4444' : '#fde047'),
      (ch) => (ch === '@' ? '#b91c1c' : '#e2e8f0')
    )
  }
};

const vespaResult = buildArticulatedBossPackage({
  bossId: 'vespa',
  displayName: 'Queen Vespa',
  bodyPlan: 'airborne_insectoid_queen',
  primaryInstrument: 'ROYAL_STINGER_LANCE + WING_THORAX',
  themeSummary: 'Royal Hive Empress — Amber/Crimson Chitin, Slinky Hornet Helix, Turret Bees & Barbed Red Stinger (NO green/blue poison)',
  energyAccumulationMatrix: {
    energy_theme: 'Royal Amber Pheromone Resonance (#f59e0b / #fde047) + High-Frequency Wingbeat Buzz + Crimson Chitin Stinger Charge (#ef4444)',
    primary_sockets: ['STINGER_TIP', 'COMMAND_CLAW', 'CROWN_APEX', 'ABDOMEN_SAC'],
    causal_rules: {
      A01: 'Rapid wingbeat hover & COMMAND_CLAW sweep emit amber pheromone rings -> 3 hornets fly in an unrolled-slinky helix.',
      A02: 'Abdomen & STINGER_TIP coil back with chitin tension -> straight-line barbed stinger lunge.',
      A03: 'Compresses chitin pressure into STINGER_TIP (F01-F05) -> detaches and fires fast linear barbed stinger bolt.',
      A04: 'Two-wing royal hover & CROWN_APEX pulse summon 3 flanking turret bees that lock aim and fire linearly.',
      A05: 'CROWN_APEX royal command synchronizes flanked worker bees to fire stingers simultaneously with Queen Vespa.',
      A06: 'Rapid wing-thrust propulsion drives 3 consecutive straight-line stinger dash lunges.',
      A07: 'Crimson Royal Stinger extends glowing red along ABDOMEN_SAC & STINGER_TIP -> high-speed linear charge down fair OHK corridor.'
    }
  },
  sourceRelPath: 'public/assets/aistudio/vespa_clean_concept.json',
  fallbackHex: '#fbbf24',
  paletteRefineFn: (_x, y, _ch, hex) => {
    const minL = y <= 26 ? 0.30 : 0.25;
    return brightenColorMinLum(hex, minL, '#f59e0b', 0.14);
  },
  layerOrder: [
    'WINGS_BACK', 'ABDOMEN', 'SKIRT', 'TORSO', 'PELVIS',
    'ARM_R', 'HAND_R', 'HEAD', 'HAT_CROWN',
    'ARM_L', 'HAND_L', 'WEAPON_L'
  ],
  rearExcludeLayers: ['HEAD'],
  frontHeadLayers: ['HEAD', 'HAT_CROWN'],
  classifyCellFn: (x, y) => {
    if (y <= 14 && x >= 56 && x <= 84) return 'HAT_CROWN';
    if (y <= 21 && x >= 59 && x <= 80) return 'HEAD';
    if ((x <= 56 || x >= 80) && y <= 28) return 'WINGS_BACK';
    if (x <= 50 && y >= 34 && y <= 62) return 'ABDOMEN';
    // Barbed Royal Stinger held in viewer-right hand (c=84..110, r=41..60)
    if (x >= 84 && y >= 40 && y <= 62) return 'WEAPON_L';
    if (x >= 76 && y >= 28 && y <= 50) return y >= 39 ? 'HAND_L' : 'ARM_L';
    if (x <= 58 && y >= 25 && y <= 54) return y >= 42 ? 'HAND_R' : 'ARM_R';
    if (y >= 46) return 'SKIRT';
    if (y >= 36) return 'PELVIS';
    return 'TORSO';
  },
  joints: {
    pelvis: { x: 68, y: 40 },
    neck: { x: 69, y: 20 },
    shoulder_R: { x: 58, y: 24 },
    elbow_R: { x: 52, y: 34 },
    hand_R: { x: 50, y: 44 },
    shoulder_L: { x: 78, y: 24 },
    elbow_L: { x: 84, y: 34 },
    hand_L: { x: 89, y: 44 },
    ankle_R: { x: 56, y: 65 },
    ankle_L: { x: 80, y: 65 }
  },
  visualCenterline: { spine_col: 68, core_row: 31, feet_row: 70 },
  neutralSockets: {
    STINGER_TIP: { x: 105, y: 55, layer: 'WEAPON_L' },
    COMMAND_CLAW: { x: 50, y: 45, layer: 'HAND_R' },
    CROWN_APEX: { x: 69, y: 4, layer: 'HAT_CROWN' },
    ABDOMEN_SAC: { x: 37, y: 48, layer: 'ABDOMEN' },
    GROUND_ANCHOR: { x: 68, y: 70, layer: 'SKIRT' }
  },
  overlayFrameFn: ({ fi, atkId, drawStamp, projectPoint, transformPoint, offsetFwd }) => {
    // A07: Extends blazing glowing Red Royal Stinger cleanly forward along lunge vector!
    if (atkId === 'A07' && fi >= 2 && fi <= 12) {
      const [sx, sy] = projectPoint(...transformPoint(92, 42, 'HAND_L'), 'HAND_L');
      const [ox, oy] = offsetFwd(sx, sy, 8);
      drawStamp(ox, oy, [
        '       /==\\\\           ',
        ' +===@@@@@=========>>> ',
        '       \\==//           '
      ], (ch) => (ch === '>' || ch === 'v' || ch === '^' || ch === '<' ? '#ffffff' : ch === '@' ? '#ff1e42' : '#fbbf24'));
    }
  },
  attackKeyframes: {
    // A01: Wingbeat hover + command claw sweep deploying 3 Slinky Helix Hornets
    A01: [
      { f: 0, wingFlap: 0 },
      { f: 3, pelvisDy: -2.2, wingFlap: 4.5, armRRot: -1.05, armLRot: 0.35, skirtLag: 0.14 },
      { f: 5, pelvisDy: -3.2, wingFlap: -3.5, armRRot: -1.35, armLRot: 0.45, skirtLag: 0.20 },
      { f: 7, pelvisDx: 2.8, pelvisDy: 1.0, wingFlap: 4.8, armRRot: 0.95, armLRot: -0.35, skirtLag: -0.22 },
      { f: 11, pelvisDx: 1.4, wingFlap: -2.5, armRRot: 0.48 },
      { f: 15, pelvisDx: 0, pelvisDy: 0, wingFlap: 0, armRRot: 0, armLRot: 0 }
    ],
    // A02: Coils abdomen + Royal Stinger forward straight lunge strike
    A02: [
      { f: 0, pelvisDx: 0 },
      { f: 3, pelvisDx: -4.2, pelvisDy: 2.8, wingFlap: -3.0, torsoRot: -0.22, armLRot: -0.95, weaponLRot: -0.45 },
      { f: 5, pelvisDx: -5.2, pelvisDy: 3.4, wingFlap: -4.0, torsoRot: -0.28, armLRot: -1.25, weaponLRot: -0.65 },
      { f: 7, pelvisDx: 8.4, pelvisDy: 1.2, wingFlap: 5.0, torsoRot: 0.34, armLRot: 1.15, weaponLRot: 0.45, skirtLag: -0.30 },
      { f: 11, pelvisDx: 4.5, wingFlap: 2.0, torsoRot: 0.16, armLRot: 0.55 },
      { f: 15, pelvisDx: 0, pelvisDy: 0, wingFlap: 0, torsoRot: 0, armLRot: 0, weaponLRot: 0 }
    ],
    // A03: Detaches stinger from lance hand firing linear fast Stinger Bolt (no fog!)
    A03: [
      { f: 0, armLRot: 0 },
      { f: 3, pelvisDx: -2.0, wingFlap: 3.5, torsoRot: -0.14, armLRot: -0.95 },
      { f: 5, pelvisDx: -2.6, wingFlap: -2.8, torsoRot: -0.18, armLRot: -1.18 },
      { f: 7, pelvisDx: 3.5, wingFlap: 4.0, torsoRot: 0.24, armLRot: 0.95, hideWeaponL: true },
      { f: 10, pelvisDx: 2.0, torsoRot: 0.14, armLRot: 0.55, hideWeaponL: true },
      { f: 15, pelvisDx: 0, wingFlap: 0, torsoRot: 0, armLRot: 0 }
    ],
    // A04: Two-wing royal hover summoning 3 Flanking Turret Bees that lock then shoot linearly
    A04: [
      { f: 0, armRRot: 0 },
      { f: 3, pelvisDy: -3.2, wingFlap: 5.5, torsoRot: 0.06, armRRot: -1.35, armLRot: 1.35 },
      { f: 5, pelvisDy: -4.2, wingFlap: -4.2, torsoRot: 0.08, armRRot: -1.62, armLRot: 1.62 },
      { f: 8, pelvisDy: -2.0, wingFlap: 4.5, torsoRot: 0.12, armRRot: 0.55, armLRot: -0.55 },
      { f: 11, pelvisDy: -1.0, wingFlap: -2.0 },
      { f: 15, pelvisDy: 0, wingFlap: 0, torsoRot: 0, armRRot: 0, armLRot: 0 }
    ],
    // A05: Crown royal command -> Worker Bees fire synchronized with Queen Vespa!
    A05: [
      { f: 0, armRRot: 0 },
      { f: 3, pelvisDy: -1.8, wingFlap: 3.8, torsoRot: -0.10, armRRot: -1.45, armLRot: -0.82 },
      { f: 5, pelvisDy: -2.4, wingFlap: -3.2, torsoRot: -0.14, armRRot: -1.72, armLRot: -1.05 },
      { f: 7, pelvisDx: 3.2, pelvisDy: 0.6, wingFlap: 4.8, torsoRot: 0.22, armRRot: 0.65, armLRot: 0.98, hideWeaponL: true },
      { f: 11, pelvisDx: 1.6, wingFlap: 2.0, torsoRot: 0.10 },
      { f: 15, pelvisDx: 0, pelvisDy: 0, wingFlap: 0, torsoRot: 0, armRRot: 0, armLRot: 0 }
    ],
    // A06: Triple Stinger Lunge Dash (3 consecutive straight-line darts!)
    A06: [
      { f: 0, pelvisDx: 0 },
      { f: 3, pelvisDx: 6.5, pelvisDy: -1.2, wingFlap: 5.2, torsoRot: 0.30, armLRot: 1.15, skirtLag: -0.32 },
      { f: 5, pelvisDx: -5.0, pelvisDy: 1.6, wingFlap: -4.2, torsoRot: -0.28, armLRot: -1.05, skirtLag: 0.28 },
      { f: 7, pelvisDx: 7.2, pelvisDy: -1.0, wingFlap: 5.6, torsoRot: 0.32, armLRot: 1.25, skirtLag: -0.34 },
      { f: 9, pelvisDx: -4.5, pelvisDy: 1.6, wingFlap: -4.0, torsoRot: -0.26, armLRot: -0.95 },
      { f: 11, pelvisDx: 8.2, pelvisDy: 0.8, wingFlap: 6.0, torsoRot: 0.36, armLRot: 1.35, skirtLag: -0.36 },
      { f: 15, pelvisDx: 0, pelvisDy: 0, wingFlap: 0, torsoRot: 0, armLRot: 0 }
    ],
    // A07 (OHK): Crimson Royal Stinger extends glowing red along abdomen -> linear rush charge
    A07: [
      { f: 0, armLRot: 0 },
      { f: 3, pelvisDx: -3.2, pelvisDy: -1.4, wingFlap: 4.5, torsoRot: -0.18, armLRot: -0.85, bloodlust: true, hideWeaponL: true },
      { f: 6, pelvisDx: -4.2, pelvisDy: -2.0, wingFlap: -4.5, torsoRot: -0.24, armLRot: -1.05, bloodlust: true, hideWeaponL: true },
      { f: 9, pelvisDx: -4.6, pelvisDy: -2.2, wingFlap: 5.0, torsoRot: -0.26, armLRot: -1.12, bloodlust: true, hideWeaponL: true },
      { f: 11, pelvisDx: 8.5, pelvisDy: 1.4, wingFlap: 6.2, torsoRot: 0.34, armLRot: 1.20, bloodlust: true, hideWeaponL: true },
      { f: 15, pelvisDx: 0, pelvisDy: 0, wingFlap: 0, torsoRot: 0, armLRot: 0, bloodlust: false }
    ]
  },
  projectiles: vespaProjectiles,
  attackContracts: [
    { attack_id: 'A01', name: 'Slinky Helix Hornets', category: 'ENERGY', spreadsheet_rule: 'Summons 3 hornets flying in slow swirling unrolled-slinky formation.' },
    { attack_id: 'A02', name: 'Barbed Stinger Lunge', category: 'PHYSICAL', spreadsheet_rule: 'Pulls out stinger and lunges straight at player.' },
    { attack_id: 'A03', name: 'Linear Barbed Stinger Shot', category: 'PHYSICAL', spreadsheet_rule: 'Shoots detached stinger linearly at player (fast, non-homing).' },
    { attack_id: 'A04', name: '3 Side-Turret Hornets', category: 'ENERGY', spreadsheet_rule: 'Summons 3 bees hovering on the sides that lock aim and shoot linearly.' },
    { attack_id: 'A05', name: 'Worker Bee Sync Volley', category: 'HYBRID', spreadsheet_rule: 'Summons worker bees who fire stingers simultaneously with Queen Vespa.' },
    { attack_id: 'A06', name: 'Triple Stinger Dash Lunge', category: 'PHYSICAL', spreadsheet_rule: 'Performs 3 consecutive straight-line stinger lunges.' },
    { attack_id: 'A07', name: 'Red Royal Stinger Charge (OHK)', category: 'HYBRID', spreadsheet_rule: 'Red royal stinger extends and charges along a fair linear HUD corridor.' }
  ]
});

// Update pipeline/roster_body_production_queue.json statuses cleanly for the 5 newly completed bosses
const queuePath = path.join(ROOT, 'pipeline/roster_body_production_queue.json');
const queueJson = JSON.parse(fs.readFileSync(queuePath, 'utf8'));
const readySet = new Set(['isoka', 'ronin', 'brinebeard', 'conductor', 'vespa']);
for (const entry of queueJson.roster_queue || []) {
  if (readySet.has(entry.boss_id)) {
    entry.body_pipeline_status = 'READY_FOR_CREATOR_COLD_REVIEW';
    entry.gates_a_through_h_status = 'BODY_AND_7_ATTACKS_BUILT_FOR_COLD_REVIEW';
    entry.effect_status = 'EXECUTED_PASS_PENDING_CREATOR_COLD_REVIEW';
  }
}
fs.writeFileSync(queuePath, JSON.stringify(queueJson, null, 2));

console.log(JSON.stringify({
  ok: true,
  brinebeard: brinebeardResult,
  conductor: conductorResult,
  vespa: vespaResult
}, null, 2));
