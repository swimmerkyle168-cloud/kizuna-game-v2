#!/usr/bin/env node
/**
 * KIZUNA — Batch 1 Part A: Build Isoka (Boss #4) & Ronin (Boss #5)
 * Full 2.5D 8-direction articulated body packages, sculpted pure-ASCII projectiles
 * (glowFinal + glowOff), causal Weight/Energy-Transfer/Socket-Accumulation matrices,
 * and Excel-sheet-exact 7-attack contracts.
 */
import {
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
 * 1. ISOKA (DARK PHANTOM MAGICIAN — Mature, Sinister, Razor Cards & Pink Bungee Gum)
 *    Replaces cute chibi proportions with a tall 1:5.5 mature athletic build,
 *    sharp aristocratic jawline, narrow glowing slit eyes, tear/star cheek marks,
 *    wicked razor grin, dark obsidian/blood-crimson high-collar Harlequin suit,
 *    hourglass corset waist, long athletic legs, and causal Bungee Gum energy transfer.
 * ============================================================================ */
function createDarkMatureIsokaGrid() {
  const W = 128;
  const H = 74;
  const cells = Array.from({ length: H }, () =>
    Array.from({ length: W }, () => ({ ch: ' ', hex: '#000000' }))
  );

  const put = (x, y, ch, hex) => {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (xi >= 0 && xi < W && yi >= 0 && yi < H && ch && ch !== ' ') {
      cells[yi][xi] = { ch: ch[0], hex };
    }
  };

  const putStr = (x0, y, str, hexFn) => {
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch !== ' ') {
        const hex = typeof hexFn === 'function' ? hexFn(ch, x0 + i, y, i) : hexFn;
        put(x0 + i, y, ch, hex);
      }
    }
  };

  const fillSpan = (y, x1, x2, glyphFn, hexFn) => {
    const lo = Math.min(x1, x2);
    const hi = Math.max(x1, x2);
    for (let x = lo; x <= hi; x++) {
      const ch = typeof glyphFn === 'function' ? glyphFn(x, y) : glyphFn;
      const hex = typeof hexFn === 'function' ? hexFn(x, y, ch) : hexFn;
      put(x, y, ch, hex);
    }
  };

  // 1. WILD SWEPT-BACK DARK CRIMSON / MAGENTA HAIR (rows 3..14, cols 52..74)
  const hairRows = [
    [3,  57, 69],
    [4,  55, 71],
    [5,  54, 72],
    [6,  53, 73],
    [7,  52, 74],
    [8,  53, 73],
    [9,  54, 72],
    [10, 55, 71],
    [11, 55, 71],
    [12, 56, 70]
  ];
  for (const [r, x1, x2] of hairRows) {
    fillSpan(
      r,
      x1,
      x2,
      (x, y) => {
        if (x === x1 || x === x1 + 1) return '/';
        if (x === x2 || x === x2 - 1) return '\\';
        if (y <= 5) return (x + y) % 2 === 0 ? '^' : '/';
        return (x + y) % 3 === 0 ? '#' : (x < 63 ? '/' : '\\');
      },
      (x, y) => {
        const d = Math.abs(x - 63);
        if (y <= 5 || d >= 8) return '#f43f5e';
        if ((x + y) % 2 === 0) return '#e11d48';
        return '#9f1239';
      }
    );
  }

  // Side swept locks & dark rear hair volume (rows 11..19)
  for (let r = 11; r <= 18; r++) {
    put(55, r, '/', '#9f1239');
    put(56, r, '|', '#be123c');
    put(70, r, '|', '#be123c');
    put(71, r, '\\', '#9f1239');
  }

  // 2. SHARP ANGULAR MATURE ARISTOCRATIC FACE (rows 10..19, cols 57..69)
  const faceSpans = [
    [10, 58, 68],
    [11, 57, 69],
    [12, 57, 69],
    [13, 57, 69],
    [14, 57, 69],
    [15, 58, 68],
    [16, 58, 68],
    [17, 59, 67],
    [18, 60, 66],
    [19, 61, 65]
  ];
  for (const [r, x1, x2] of faceSpans) {
    fillSpan(
      r,
      x1,
      x2,
      (x) => (x === x1 ? '(' : x === x2 ? ')' : '#'),
      (x, y) => {
        if (x === x1 || x === x2 || y >= 18) return '#94a3b8';
        if (x <= x1 + 1 || x >= x2 - 1) return '#cbd5e1';
        return '#e2e8f0';
      }
    );
  }
  // Widow's peak crimson hair dip at forehead center
  put(62, 10, '\\', '#e11d48');
  put(63, 10, 'V', '#f43f5e');
  put(64, 10, '/', '#e11d48');
  put(63, 11, 'v', '#be123c');

  // Furrowed sinister brows (row 12)
  putStr(58, 12, '\\\\_/', '#881337');
  putStr(65, 12, '\\_//', '#881337');

  // Narrow menacing glowing golden-crimson slit eyes (row 13)
  put(58, 13, '<', '#ef4444');
  put(59, 13, '@', '#f59e0b');
  put(60, 13, '>', '#ef4444');
  put(66, 13, '<', '#ef4444');
  put(67, 13, '@', '#f59e0b');
  put(68, 13, '>', '#ef4444');

  // Sharp aristocratic nose bridge & dark under-eye shadow (rows 14..15)
  put(63, 13, '|', '#94a3b8');
  put(63, 14, '|', '#94a3b8');
  put(63, 15, '>', '#64748b');
  // Sinister cheek markings: Star (*) on right cheek, Blood Tear (;) on left cheek
  put(59, 15, '*', '#ff7ccb');
  put(67, 15, ';', '#f43f5e');

  // Wicked predatory razor grin (rows 16..17)
  putStr(59, 16, '\\_v_v_/', (ch) => (ch === '\\' || ch === '/' ? '#be123c' : '#ffffff'));
  putStr(60, 17, '\\___/', '#9f1239');

  // Muscular shaded neck (rows 19..21, cols 60..66)
  for (let r = 19; r <= 21; r++) {
    fillSpan(r, 60, 66, '|', (x) => (x === 60 || x === 66 ? '#64748b' : '#cbd5e1'));
  }

  // 3. HIGH-COLLAR DARK OBSIDIAN-CRIMSON HARLEQUIN MAGICIAN TORSO & CORSET WAIST (rows 17..43)
  // Sharp upturned vampire/jester collar wings (rows 17..22)
  const collarRows = [
    [17, 50, 54, 72, 76],
    [18, 49, 55, 71, 77],
    [19, 48, 56, 70, 78],
    [20, 48, 57, 69, 78],
    [21, 49, 58, 68, 77]
  ];
  for (const [r, lx1, lx2, rx1, rx2] of collarRows) {
    fillSpan(r, lx1, lx2, (x) => (x === lx1 ? '\\' : x === lx2 ? '/' : '#'), (x) => (x === lx1 || x === lx2 ? '#f43f5e' : '#4c1d95'));
    fillSpan(r, rx1, rx2, (x) => (x === rx1 ? '\\' : x === rx2 ? '/' : '#'), (x) => (x === rx1 || x === rx2 ? '#f43f5e' : '#4c1d95'));
  }

  // Broad V-taper dark obsidian/crimson tailored torso & hourglass corset waist (rows 21..41)
  const torsoSpans = [
    [21, 47, 79],
    [22, 46, 80],
    [23, 46, 80],
    [24, 47, 79],
    [25, 48, 78],
    [26, 49, 77],
    [27, 50, 76],
    [28, 51, 75],
    [29, 52, 74],
    [30, 53, 73],
    [31, 54, 72],
    [32, 55, 71],
    [33, 56, 70],
    [34, 56, 70],
    [35, 56, 70],
    [36, 55, 71],
    [37, 55, 71],
    [38, 54, 72],
    [39, 53, 73],
    [40, 52, 74],
    [41, 52, 74],
    [42, 51, 75],
    [43, 51, 75]
  ];
  for (const [r, x1, x2] of torsoSpans) {
    fillSpan(
      r,
      x1,
      x2,
      (x, y) => {
        if (x === x1) return '[';
        if (x === x2) return ']';
        if (x === 63) return '|';
        if (y >= 39 && y <= 41) return '=';
        if (y >= 31 && y <= 38) return (x - 63) % 3 === 0 ? '|' : '#';
        return (x + y) % 2 === 0 ? '#' : '%';
      },
      (x, y) => {
        // Gold-magenta card-buckle corset belt at rows 39..41
        if (y >= 39 && y <= 41) {
          if (Math.abs(x - 63) <= 2) return '#f59e0b';
          return (x + y) % 2 === 0 ? '#be185d' : '#9f1239';
        }
        // Outer shoulder & rib seams in bright crimson/magenta
        if (x <= x1 + 1 || x >= x2 - 1 || x === 63) return '#e11d48';
        // Harlequin split dark obsidian-violet (left side) vs blood-wine crimson (right side)
        if (y >= 31 && y <= 38) {
          return x < 63
            ? ((x + y) % 2 === 0 ? '#3b0764' : '#4c1d95')
            : ((x + y) % 2 === 0 ? '#881337' : '#9f1239');
        }
        return x < 63
          ? ((x + y) % 2 === 0 ? '#2e1065' : '#4c1d95')
          : ((x + y) % 2 === 0 ? '#7f1d1d' : '#be123c');
      }
    );
  }

  // Glowing Card-Suit Chest Emblems (rows 24..29)
  // Left chest: Crimson Diamond/Heart emblem; Right chest: Silver-Pink Spade emblem
  putStr(55, 25, '/\\', '#ff7ccb');
  putStr(54, 26, '<@@>', (ch) => (ch === '@' ? '#f43f5e' : '#ff7ccb'));
  putStr(55, 27, '\\/', '#ff7ccb');

  putStr(69, 25, '/\\', '#e2e8f0');
  putStr(68, 26, '(&&)', (ch) => (ch === '&' ? '#c084fc' : '#e2e8f0'));
  putStr(69, 27, '||', '#e2e8f0');

  // Sinister dark obsidian-violet & blood-crimson split Harlequin Magician Tailcoat / Cloak drapes (rows 26..58)
  for (let r = 26; r <= 58; r++) {
    const t = Math.max(0, (r - 26) / 32);
    const flare = Math.round(t * 7);
    const leftOuter = Math.max(38, 46 - flare);
    const leftInner = r < 42 ? Math.min(54, 48 + Math.floor((r - 26) * 0.4)) : 52;
    const rightInner = r < 42 ? Math.max(72, 78 - Math.floor((r - 26) * 0.4)) : 74;
    const rightOuter = Math.min(88, 80 + flare);

    for (let x = leftOuter; x <= leftInner; x++) {
      if (cells[r][x].ch === ' ') {
        const ch = x === leftOuter ? '/' : (r === 58 ? 'v' : (x + r) % 2 === 0 ? ':' : ';');
        const hex = x === leftOuter || r === 58 ? '#e11d48' : ((x + r) % 2 === 0 ? '#3b0764' : '#4c1d95');
        put(x, r, ch, hex);
      }
    }
    for (let x = rightInner; x <= rightOuter; x++) {
      if (cells[r][x].ch === ' ') {
        const ch = x === rightOuter ? '\\' : (r === 58 ? 'v' : (x + r) % 2 === 0 ? ':' : ';');
        const hex = x === rightOuter || r === 58 ? '#e11d48' : ((x + r) % 2 === 0 ? '#7f1d1d' : '#881337');
        put(x, r, ch, hex);
      }
    }
    // Inner rear tailcoat lining between legs (rows 44..55, cols 61..65)
    if (r >= 44 && r <= 55) {
      for (let x = 60; x <= 66; x++) {
        if (cells[r][x].ch === ' ') {
          put(x, r, r === 55 ? 'V' : ':', x === 63 ? '#be123c' : '#2e1065');
        }
      }
    }
  }

  // 4. LONG MUSCULAR ARMS, DARK HARLEQUIN GAUNTLETS & RAZOR CARDS
  // Viewer-left (Isoka's Right Arm: raised holding single Razor Ace Card in WEAPON_R)
  const armRRows = [
    [22, 41, 47],
    [23, 39, 47],
    [24, 38, 46],
    [25, 37, 46],
    [26, 37, 45],
    [27, 38, 45],
    [28, 39, 45]
  ];
  for (const [r, x1, x2] of armRRows) {
    fillSpan(r, x1, x2, '#', (x) => (x < 42 ? '#581c87' : '#cbd5e1'));
  }
  // Right forearm & clawed magician hand (rows 17..23, cols 33..41)
  for (let r = 17; r <= 22; r++) {
    fillSpan(r, 34, 41, (x) => (x < 37 ? '=' : '#'), (x) => (x < 37 ? '#e2e8f0' : '#be185d'));
  }
  // WEAPON_R: Held Razor Ace Card with glowing pink Bungee Gum aura (rows 11..20, cols 24..34)
  const cardRLines = [
    '+=========+',
    '| A /\\  * |',
    '|  <@@>   |',
    '|   \\/  A |',
    '+=========+'
  ];
  for (let i = 0; i < cardRLines.length; i++) {
    putStr(24, 13 + i, cardRLines[i], (ch) => {
      if (ch === '@' || ch === 'A') return '#f43f5e';
      if (ch === '*') return '#ff7ccb';
      if (ch === '+' || ch === '-' || ch === '=' || ch === '|') return '#ffffff';
      return '#fda4af';
    });
  }
  // Pink Bungee Gum elastic aura wisps linking right fingers to card
  putStr(31, 12, '~~~', '#ff7ccb');
  putStr(31, 18, '~~~', '#ff7ccb');

  // Viewer-right (Isoka's Left Arm: athletic arm & dark bracer holding 5-card spread fan at WEAPON_L)
  const armLRows = [
    [22, 79, 85],
    [23, 80, 86],
    [24, 80, 87],
    [25, 81, 87],
    [26, 81, 88],
    [27, 81, 88],
    [28, 82, 88],
    [29, 82, 89],
    [30, 82, 89],
    [31, 82, 89],
    [32, 82, 89],
    [33, 82, 89],
    [34, 83, 89],
    [35, 83, 90],
    [36, 83, 90],
    [37, 83, 90],
    [38, 83, 90],
    [39, 84, 90]
  ];
  for (const [r, x1, x2] of armLRows) {
    fillSpan(
      r,
      x1,
      x2,
      (x, y) => (y >= 30 && y <= 36 ? '%' : '#'),
      (_x, y) => {
        if (y >= 30 && y <= 36) return (y % 2 === 0 ? '#4c1d95' : '#be185d');
        if (y >= 37) return '#e2e8f0';
        return '#cbd5e1';
      }
    );
  }
  // WEAPON_L: 5-Card Razor Deck Fan (rows 39..49, cols 84..97)
  const fanLines = [
    '  /+===+===+\\ ',
    ' / |K /|A *| \\',
    '|  | <@|@@>|  |',
    ' \\ |  \\|  A| /',
    '  \\+===+===+/ '
  ];
  for (let i = 0; i < fanLines.length; i++) {
    putStr(84, 40 + i, fanLines[i], (ch) => {
      if (ch === '@' || ch === 'A' || ch === 'K') return '#f43f5e';
      if (ch === '*') return '#ff7ccb';
      return '#ffffff';
    });
  }

  // 5. LONG ATHLETIC LEGS & POINTED DARK HARLEQUIN BOOTS (rows 44..69)
  for (let r = 44; r <= 63; r++) {
    const t = (r - 44) / 19;
    // Viewer-left leg (LEG_R: cols 51..61 tapering slightly and stepping out)
    const rx1 = Math.round(52 - t * 2);
    const rx2 = Math.round(61 - t * 3);
    fillSpan(
      r,
      rx1,
      rx2,
      (x, y) => {
        if (x === rx1) return '/';
        if (x === rx2) return '|';
        if (y >= 52 && y <= 55) return '@';
        return (x + y) % 2 === 0 ? '#' : '%';
      },
      (x, y) => {
        if (y >= 52 && y <= 55) return x === Math.round((rx1 + rx2) / 2) ? '#f43f5e' : '#be123c';
        if (x === rx1 || x === rx2) return '#9f1239';
        return (x + y) % 3 === 0 ? '#4c1d95' : '#312e81';
      }
    );

    // Viewer-right leg (LEG_L: cols 65..75 tapering slightly and stepping out)
    const lx1 = Math.round(65 + t * 3);
    const lx2 = Math.round(74 + t * 2);
    fillSpan(
      r,
      lx1,
      lx2,
      (x, y) => {
        if (x === lx1) return '|';
        if (x === lx2) return '\\';
        if (y >= 52 && y <= 55) return '@';
        return (x + y) % 2 === 0 ? '#' : '%';
      },
      (x, y) => {
        if (y >= 52 && y <= 55) return x === Math.round((lx1 + lx2) / 2) ? '#ff7ccb' : '#be123c';
        if (x === lx1 || x === lx2) return '#9f1239';
        return (x + y) % 3 === 0 ? '#881337' : '#4c1d95';
      }
    );
  }

  // Razor-pointed dark crimson assassin-jester boots (rows 64..69)
  for (let r = 64; r <= 69; r++) {
    const ext = r >= 67 ? 3 : 1;
    // Right boot (FOOT_R)
    fillSpan(
      r,
      47 - ext,
      58,
      (x) => (x <= 48 - ext ? '<' : r === 69 ? '=' : '#'),
      (x) => (x <= 48 - ext ? '#f43f5e' : r === 64 ? '#f59e0b' : '#9f1239')
    );
    // Left boot (FOOT_L)
    fillSpan(
      r,
      68,
      79 + ext,
      (x) => (x >= 78 + ext ? '>' : r === 69 ? '=' : '#'),
      (x) => (x >= 78 + ext ? '#f43f5e' : r === 64 ? '#f59e0b' : '#9f1239')
    );
  }

  // 6. OUTER FLOATING CARD-SUIT MOTES (strictly in AMBIENT_STRIPPED perimeter x <= 18 || x >= 106)
  put(14, 18, '*', '#ff7ccb');
  put(16, 34, '+', '#f43f5e');
  put(110, 20, '*', '#ff7ccb');
  put(112, 38, '+', '#f43f5e');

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

const isokaProjectiles = {
  A01_RAZOR_SUIT_CARD: {
    attack_id: 'A01',
    name: 'Razor Ace Card (Bungee-Spun Whip Throw)',
    ascii: makeSculptedProj(
      [
        '  ~~+============+>>  ',
        ' ~~~| A  /\\   :: |>>> ',
        ' ~~~|   <@@>  >> |>>> ',
        ' ~~~|    \\/    A |>>> ',
        '  ~~+============+>>  '
      ],
      (ch) => (ch === '@' || ch === 'A' ? '#f43f5e' : ch === '~' ? '#ff7ccb' : ch === '>' ? '#fda4af' : '#ffffff'),
      (ch) => (ch === '@' ? '#db2777' : '#cbd5e1')
    )
  },
  A02_FAN_CARD: {
    attack_id: 'A02',
    name: 'Razor Fan Card (5-Ray Linear Spread)',
    ascii: makeSculptedProj(
      [
        ' ~+==========+> ',
        ' ~| K  /\\    |>>',
        ' ~|   <@@> > |>>',
        ' ~|    \\/  K |>>',
        ' ~+==========+> '
      ],
      (ch) => (ch === '@' || ch === 'K' ? '#f43f5e' : ch === '~' ? '#ff7ccb' : '#f8fafc'),
      () => '#e2e8f0'
    )
  },
  A03_BLESSED_HAMMER_CARD: {
    attack_id: 'A03',
    name: 'Spiral Orbit Card (9-Card Blessed Hammer Spiral)',
    ascii: makeSculptedProj(
      [
        '  ~~+========+~~  ',
        ' ~~~| Q  /\\  |~~~ ',
        ' ~~~|   (@@) |~~~ ',
        '  ~~+========+~~  '
      ],
      (ch) => (ch === '~' ? '#ff7ccb' : ch === '@' ? '#f43f5e' : '#fef08a'),
      (ch) => (ch === '~' ? '#ec4899' : '#cbd5e1')
    )
  },
  A04_CRIMSON_LUNGE_CARD: {
    attack_id: 'A04',
    name: 'Crimson Charged Thrust Card (Card-First Lunge)',
    ascii: makeSculptedProj(
      [
        '    +==============+>>>> ',
        ' ===| ## A  /\\\\  ##|>>>> ',
        ' ===| ##   (@@@@)##|>>>> ',
        '    +==============+>>>> '
      ],
      (ch) => (ch === '>' || ch === '@' || ch === '#' ? '#ef4444' : '#fef2f2'),
      (ch) => (ch === '@' || ch === '#' ? '#dc2626' : '#f1f5f9')
    )
  },
  A05_BUNGEE_TURN_CARD: {
    attack_id: 'A05',
    name: 'Bungee Gum 90° Pivot Card (Elastic Tether Yank)',
    ascii: makeSculptedProj(
      [
        '  ~~~~+==========+>> ',
        ' ~~===| *  <@@>  |>> ',
        '  ~~~~+==========+>> '
      ],
      (ch) => (ch === '~' || ch === '=' ? '#ff7ccb' : ch === '@' ? '#f43f5e' : '#ffffff'),
      (ch) => (ch === '~' ? '#db2777' : '#e2e8f0')
    )
  },
  A06_RUBBER_SNARE_CARD: {
    attack_id: 'A06',
    name: 'Twin Rubber Snare Pillar Card (1.0s Stuck Wall)',
    ascii: makeSculptedProj(
      [
        '  +==========+  ',
        '  | ## /\\ ## |  ',
        '  |   (@@)   |  ',
        '  +====||====+  ',
        '   ~~~~||~~~~   '
      ],
      (ch) => (ch === '~' || ch === '|' || ch === '@' ? '#ff7ccb' : '#ffffff'),
      (ch) => (ch === '~' || ch === '@' ? '#ec4899' : '#cbd5e1')
    )
  },
  A07_BLACKFLAME_RED_ACE: {
    attack_id: 'A07',
    name: 'Bloodlust Black-Flame Red Ace (OHK)',
    ascii: makeSculptedProj(
      [
        '    ///~~~~~~  +============+>>>> ',
        '  ////@@@@~~~  | A  /\\\\   * |>>>>>',
        ' ////@@@@@@~~  |   (@@@@)>>>|>>>>>',
        '  \\\\\\@@@@~~~   |    \\\\//  A |>>>>>',
        '    \\\\\\~~~~~~  +============+>>>> '
      ],
      (ch, _r, c) => {
        if (c < 14) return ch === '@' ? '#dc2626' : ch === '~' ? '#9333ea' : '#3b0764';
        if (ch === '@' || ch === 'A' || ch === '>') return '#ef4444';
        return '#fecdd3';
      },
      (ch, _r, c) => (c < 14 ? '#6b21a8' : ch === '@' ? '#b91c1c' : '#e2e8f0')
    )
  }
};

const isokaResult = buildArticulatedBossPackage({
  bossId: 'isoka',
  displayName: 'Isoka (Dark Phantom Magician)',
  bodyPlan: 'tall_mature_sinister_magician_biped',
  primaryInstrument: 'RAZOR_PLAYING_CARDS + ELASTIC_PINK_BUNGEE_GUM',
  themeSummary: 'Sinister Phantom Magician — Razor Playing Cards, Elastic Pink Bungee Gum Tethers & Bloodlust Black-Flame Execution',
  energyAccumulationMatrix: {
    energy_theme: 'Elastic Pink Bungee Gum Aura (#ff7ccb) + Crimson Razor Card Edge Gleam (#f43f5e) + Black-Flame Bloodlust (#3b0764 / #ef4444)',
    primary_sockets: ['CARD_HAND_R', 'CARD_FAN_L', 'CHEST_CORE', 'EYES_BROW'],
    causal_rules: {
      A01: 'Weight shifts onto rear foot (pelvisDx -2.8) as right arm coils back; pink Bungee Gum threads & edge gleam accumulate on CARD_HAND_R (F01-F05) -> torso whips forward (F06-F07) transferring kinetic spin into single linear card + parallel floor slice trail.',
      A02: 'Torso twists back as left hand (CARD_FAN_L) spreads a glowing 5-card fan linked by pink gum threads (F01-F05) -> horizontal arm sweep launches 5 cards along the 5 fan telegraph rays with 5 parallel ground slice trails.',
      A03: 'Two-handed magician flourish conjures 9 cards orbiting tightly around CHEST_CORE during windup (F01-F04) -> outward arm snap expands the 9 cards in a logarithmic Blessed Hammer spiral with 9 spiral ground trails.',
      A04: 'Deep physical predatory crouch (crouchSq 0.82, pelvisDx -4.8) while held card in CARD_HAND_R turns horizontal and charges with crimson thrust chevrons (F01-F05) -> explosive full-body lunge card-first down the rectangular telegraph box.',
      A05: 'Isoka stays 100% stationary (pelvisDx 0, pelvisDy 0) coiling elastic pink Bungee Gum around CARD_HAND_R (F01-F05) -> flicks card down Leg 1 on a taut pink tether -> wrist yank at F09 snaps card 90 degrees down Leg 2 before dissipating.',
      A06: 'Crosses both hands across chest stretching a glowing pink elastic Bungee Gum band between twin cards in CARD_HAND_R and CARD_FAN_L (F01-F05) -> flings both cards to left/right anchor circles, stretching the 1.0s stuck rubber wall between them.',
      A07: '5-6s Bloodlust transformation: swept hair drops down in dark locks over face, slit eyes blaze blood-red, black-and-crimson flames swirl up into raised index finger (CARD_HAND_R) charging the Black-Flame Red Ace (F01-F08) -> fast linear release down fair OHK corridor.'
    }
  },
  sourceRelPath: 'public/assets/aistudio/isoka_mature_concept.json',
  fallbackHex: '#e2e8f0',
  paletteRefineFn: (_x, _y, _ch, hex) => hex,
  layerOrder: [
    'HAIR_REAR', 'CAPE', 'SKIRT', 'LEG_R', 'LEG_L', 'FOOT_R', 'FOOT_L',
    'PELVIS', 'TORSO', 'ARM_L', 'FOREARM_L', 'HAND_L', 'WEAPON_L',
    'HEAD', 'HAIR_FRONT', 'ARM_R', 'FOREARM_R', 'HAND_R', 'WEAPON_R'
  ],
  rearExcludeLayers: ['HEAD', 'HAIR_FRONT'],
  frontHeadLayers: ['HEAD', 'HAIR_FRONT'],
  classifyCellFn: (x, y) => {
    // Outer pink Bungee-Gum aura wisps around the raised Ace card & right elbow -> Layer 8 AMBIENT_STRIPPED (0 ghost SFX in body)
    if (y <= 5 && x <= 53) return 'AMBIENT_STRIPPED';
    if (y >= 6 && y <= 13 && (x <= 39 || (x >= 49 && x <= 53))) return 'AMBIENT_STRIPPED';
    if (y >= 17 && y <= 31 && x <= 38) return 'AMBIENT_STRIPPED';
    if (y >= 26 && y <= 31 && x >= 44 && x <= 52) return 'AMBIENT_STRIPPED';

    // Viewer-left raised throwing hand + held Razor Ace Card (WEAPON_R / HAND_R / FOREARM_R / ARM_R)
    if (x <= 49 && y >= 6 && y <= 13) return 'WEAPON_R';
    if (x <= 49 && y >= 14 && y <= 18) return 'HAND_R';
    if (x <= 47 && y >= 19 && y <= 26) return 'FOREARM_R';
    if (x >= 46 && x <= 56 && y >= 17 && y <= 26) return 'ARM_R';

    // Viewer-right fanning arm + 5-card spread fan (WEAPON_L / HAND_L / FOREARM_L / ARM_L)
    if (x >= 83 && y >= 22 && y <= 31) return 'WEAPON_L';
    if (x >= 79 && x <= 88 && y >= 26 && y <= 31) return 'HAND_L';
    if (x >= 74 && x <= 82 && y >= 23 && y <= 30) return 'FOREARM_L';
    if (x >= 72 && x <= 79 && y >= 17 && y <= 24) return 'ARM_L';

    // Swept dark crimson-magenta hair & sharp angular aristocratic face
    if (y <= 15 && x >= 68 && x <= 86) return 'HAIR_REAR';
    if (y <= 10 && x >= 56 && x <= 69) return 'HAIR_FRONT';
    if (y >= 9 && y <= 17 && x >= 58 && x <= 68) return 'HEAD';

    // Flowing gold-trimmed crimson-lined split Harlequin Magician Coat-Tails (CAPE / SKIRT)
    if (y >= 32 && y <= 63 && (x <= 55 || x >= 72)) return y >= 46 ? 'CAPE' : 'SKIRT';

    // Pointed crimson-gold boots & long tailored Harlequin legs
    if (y >= 63) return x < 63 ? 'FOOT_R' : 'FOOT_L';
    if (y >= 37) return x < 63 ? 'LEG_R' : 'LEG_L';
    if (y >= 31) return 'PELVIS';
    return 'TORSO';
  },
  joints: {
    pelvis: { x: 63, y: 35 },
    neck: { x: 63, y: 17 },
    shoulder_R: { x: 54, y: 19 },
    elbow_R: { x: 45, y: 24 },
    hand_R: { x: 44, y: 15 },
    shoulder_L: { x: 72, y: 19 },
    elbow_L: { x: 77, y: 26 },
    hand_L: { x: 83, y: 28 },
    knee_R: { x: 56, y: 50 },
    ankle_R: { x: 53, y: 63 },
    knee_L: { x: 68, y: 50 },
    ankle_L: { x: 70, y: 63 }
  },
  visualCenterline: { spine_col: 63, core_row: 28, feet_row: 69 },
  neutralSockets: {
    CARD_HAND_R: { x: 44, y: 10, layer: 'WEAPON_R' },
    CARD_FAN_L: { x: 91, y: 26, layer: 'WEAPON_L' },
    EYES_BROW: { x: 63, y: 12, layer: 'HEAD' },
    CHEST_CORE: { x: 63, y: 23, layer: 'TORSO' },
    GROUND_ANCHOR: { x: 63, y: 69, layer: 'PELVIS' }
  },
  overlayFrameFn: ({ fi, atkId, drawStamp, projectPoint, transformPoint, offsetFwd }) => {
    // A01: Coiling pink Bungee Gum threads & razor card spin energy at CARD_HAND_R during windup (F01..F05)
    if (atkId === 'A01' && fi >= 1 && fi <= 5) {
      const [rx, ry] = projectPoint(...transformPoint(44, 10, 'WEAPON_R'), 'WEAPON_R');
      drawStamp(rx, ry, [
        ' ~~*+=====+*~~ ',
        '~~~| A <@@> |~~~',
        ' ~~*+=====+*~~ '
      ], (ch) => (ch === '~' || ch === '*' ? '#ff7ccb' : ch === '@' || ch === 'A' ? '#f43f5e' : '#ffffff'));
    }
    // A02: Expanding 5-card glowing fan linked by pink gum threads on CARD_FAN_L (F01..F05)
    if (atkId === 'A02' && fi >= 1 && fi <= 5) {
      const [lx, ly] = projectPoint(...transformPoint(91, 26, 'WEAPON_L'), 'WEAPON_L');
      drawStamp(lx, ly, [
        ' /A\\ /K\\ |Q| /J\\ /10\\ ',
        ' ~~~*~~~*~~~*~~~*~~~~ '
      ], (ch) => (ch === '~' || ch === '*' ? '#ff7ccb' : 'AKQJ10'.includes(ch) ? '#f43f5e' : '#ffffff'));
    }
    // A03: 9 razor cards materializing & orbiting around Isoka's torso during windup (F01..F05)
    if (atkId === 'A03' && fi >= 1 && fi <= 5) {
      const [cx, cy] = projectPoint(...transformPoint(63, 24, 'TORSO'), 'TORSO');
      drawStamp(cx, cy, [
        '   ~[A]~~~[K]~~~[Q]~   ',
        ' ~[J]~           ~[10]~ ',
        '   ~[9]~~~[8]~~~[7]~   '
      ], (ch) => (ch === '~' ? '#ff7ccb' : '[]'.includes(ch) ? '#ffffff' : '#f43f5e'));
    }
    // A04: Horizontal crimson thrust card blazing with converging kinetic chevrons at CARD_HAND_R (F01..F10)
    if (atkId === 'A04' && fi >= 1 && fi <= 10) {
      const [rx, ry] = projectPoint(...transformPoint(44, 10, 'WEAPON_R'), 'WEAPON_R');
      const [ox, oy] = offsetFwd(rx, ry, fi >= 6 ? 6 : 2);
      drawStamp(ox, oy, [
        ' +========+>>> ',
        ' |@@ A @@@|>>> ',
        ' +========+>>> '
      ], (ch) => (ch === '>' || ch === 'v' || ch === '^' || ch === '<' || ch === '@' ? '#ef4444' : '#ffffff'));
    }
    // A05: Stationary Bungee Gum elastic coil around right fingers (F01..F05) & taut tether anchor node (F06..F13)
    if (atkId === 'A05' && fi >= 1 && fi <= 13) {
      const [rx, ry] = projectPoint(...transformPoint(44, 15, 'HAND_R'), 'HAND_R');
      if (fi <= 5) {
        drawStamp(rx - 2, ry, [
          ' ((~~===~~)) ',
          ' ((~[A@@]~)) ',
          ' ((~~===~~)) '
        ], (ch) => (ch === '~' || ch === '(' || ch === ')' ? '#ff7ccb' : ch === '@' ? '#f43f5e' : '#ffffff'));
      } else {
        drawStamp(rx, ry, ['(@)===~~~'], (ch) => (ch === '@' ? '#ffffff' : '#ff7ccb'));
      }
    }
    // A06: Stretched pink elastic Bungee Gum band pulled taut between right and left hands (F01..F05)
    if (atkId === 'A06' && fi >= 1 && fi <= 5) {
      const [cx, cy] = projectPoint(...transformPoint(63, 25, 'TORSO'), 'TORSO');
      drawStamp(cx, cy, [
        ' [A@]~~~=====~~~=====~~~[@K] ',
        '  |~~===BUNGEE-SNARE===~~|  '
      ], (ch) => (ch === '~' || ch === '=' ? '#ff7ccb' : ch === '@' ? '#f43f5e' : '#ffffff'));
    }
    // A07: 5-6s Bloodlust transformation — hair drops down over face in dark crimson locks, glowing red slit eyes, Black-Flame Red Ace raised overhead
    if (atkId === 'A07' && fi >= 1 && fi <= 13) {
      const [hx, hy] = projectPoint(...transformPoint(63, 13, 'HEAD'), 'HEAD');
      drawStamp(hx, hy, [
        ' |||///\\\\\\||| ',
        ' ||<@>||<@>|| ',
        '  |\\__^^__/|  '
      ], (ch) => (ch === '@' ? '#ff0033' : ch === '|' || ch === '/' || ch === '\\' ? '#be123c' : '#f8fafc'));
      if (fi <= 9) {
        const [rx, ry] = projectPoint(...transformPoint(44, 13, 'HAND_R'), 'HAND_R');
        drawStamp(rx, ry - 4, [
          '  ///~~~^~~~\\\\\\  ',
          ' //+=========+\\\\ ',
          ' ||| A <@@@> ||| ',
          ' \\\\+=========+// '
        ], (ch) => (ch === '@' || ch === 'A' ? '#ef4444' : ch === '/' || ch === '\\' ? '#4c1d95' : ch === '~' || ch === '^' ? '#ff7ccb' : '#ffffff'));
      }
    }
  },
  attackKeyframes: {
    // A01: Deep shoulder coil back accumulating pink Bungee spin -> explosive torso whip throw
    A01: [
      { f: 0, armRRot: 0, forearmRRot: 0, torsoRot: 0 },
      { f: 3, pelvisDx: -2.0, pelvisDy: 1.5, torsoRot: -0.18, headRot: 0.10, armRRot: 0.85, forearmRRot: 0.62, armLRot: -0.22, legLShift: 1.8, legRShift: -1.8 },
      { f: 5, pelvisDx: -2.8, pelvisDy: 2.2, torsoRot: -0.24, headRot: 0.14, armRRot: 1.15, forearmRRot: 0.82, armLRot: -0.32, legLShift: 2.4, legRShift: -2.4 },
      { f: 7, pelvisDx: 3.8, pelvisDy: 1.0, torsoRot: 0.26, headRot: -0.12, armRRot: -1.12, forearmRRot: -0.55, armLRot: 0.34, legLShift: -2.6, legRShift: 2.8, hideWeaponR: true },
      { f: 10, pelvisDx: 2.2, pelvisDy: 0.6, torsoRot: 0.15, armRRot: -0.68, forearmRRot: -0.25, hideWeaponR: true },
      { f: 15, pelvisDx: 0, pelvisDy: 0, torsoRot: 0, armRRot: 0, forearmRRot: 0 }
    ],
    // A02: Cross-body 5-card fan spread on CARD_FAN_L -> wide horizontal 5-ray whip release
    A02: [
      { f: 0, armRRot: 0, armLRot: 0 },
      { f: 3, pelvisDx: -1.6, pelvisDy: 1.8, torsoRot: 0.14, armRRot: 0.68, forearmRRot: 0.30, armLRot: 0.92, forearmLRot: 0.55, legLShift: -2.0, legRShift: 2.0 },
      { f: 5, pelvisDx: -2.4, pelvisDy: 2.4, torsoRot: 0.22, armRRot: 0.88, forearmRRot: 0.42, armLRot: 1.24, forearmLRot: 0.72, legLShift: -2.6, legRShift: 2.6 },
      { f: 7, pelvisDx: 2.8, pelvisDy: -0.8, torsoRot: -0.20, armRRot: -0.65, armLRot: -1.15, forearmLRot: -0.55, legLShift: 2.0, legRShift: -2.0, hideWeaponL: true },
      { f: 11, pelvisDx: 1.4, pelvisDy: -0.4, torsoRot: -0.10, armRRot: -0.30, armLRot: -0.55, hideWeaponL: true },
      { f: 15, pelvisDx: 0, pelvisDy: 0, torsoRot: 0, armRRot: 0, armLRot: 0 }
    ],
    // A03: Swirling two-hand conjuration gathering 9 orbital cards around torso -> outward spiral snap
    A03: [
      { f: 0, armRRot: 0, armLRot: 0 },
      { f: 3, pelvisDy: -1.6, crouchSq: 0.93, torsoRot: 0.14, armRRot: -1.28, forearmRRot: -0.48, armLRot: 1.28, forearmLRot: 0.48 },
      { f: 5, pelvisDy: -2.6, crouchSq: 0.90, torsoRot: 0.20, armRRot: -1.65, forearmRRot: -0.62, armLRot: 1.65, forearmLRot: 0.62 },
      { f: 7, pelvisDy: 1.2, crouchSq: 0.96, torsoRot: -0.20, headRot: 0.16, armRRot: 0.96, armLRot: -0.96, legLShift: -2.2, legRShift: 2.2, hideWeaponL: true, hideWeaponR: true },
      { f: 11, pelvisDy: 0.5, torsoRot: -0.09, armRRot: 0.48, armLRot: -0.48, hideWeaponL: true, hideWeaponR: true },
      { f: 15, pelvisDy: 0, crouchSq: 1.0, torsoRot: 0, armRRot: 0, armLRot: 0 }
    ],
    // A04: Deep predatory crouch charging crimson thrust card -> explosive card-first lunge
    A04: [
      { f: 0, pelvisDx: 0, pelvisDy: 0 },
      { f: 3, pelvisDx: -4.2, pelvisDy: 4.2, crouchSq: 0.87, torsoRot: -0.24, headRot: 0.16, armRRot: 0.96, forearmRRot: 0.68, legLShift: 3.6, legRShift: -3.4 },
      { f: 5, pelvisDx: -5.4, pelvisDy: 5.2, crouchSq: 0.82, torsoRot: -0.32, headRot: 0.22, armRRot: 1.22, forearmRRot: 0.84, legLShift: 4.5, legRShift: -4.2 },
      { f: 7, pelvisDx: 8.8, pelvisDy: 2.6, crouchSq: 0.91, torsoRot: 0.36, headRot: -0.22, armRRot: -1.18, forearmRRot: 0.25, legLShift: -4.8, legRShift: 4.8 },
      { f: 10, pelvisDx: 5.8, pelvisDy: 1.8, crouchSq: 0.95, torsoRot: 0.24, armRRot: -0.82 },
      { f: 15, pelvisDx: 0, pelvisDy: 0, crouchSq: 1.0, torsoRot: 0, armRRot: 0 }
    ],
    // A05: Isoka stands 100% stationary (pelvisDx 0, pelvisDy 0) -> flicks card at F06 -> wrist yank at F09 snaps card 90°
    A05: [
      { f: 0, armRRot: 0 },
      { f: 3, pelvisDx: 0, pelvisDy: 0, torsoRot: -0.04, headRot: 0.06, armRRot: 0.52, forearmRRot: 0.35, armLRot: 0.12 },
      { f: 5, pelvisDx: 0, pelvisDy: 0, torsoRot: -0.06, headRot: 0.08, armRRot: 0.74, forearmRRot: 0.48, armLRot: 0.16 },
      { f: 7, pelvisDx: 0, pelvisDy: 0, torsoRot: 0.05, headRot: -0.08, armRRot: -0.78, forearmRRot: -0.45, hideWeaponR: true },
      { f: 9, pelvisDx: 0, pelvisDy: 0, torsoRot: -0.08, headRot: 0.12, armRRot: 0.42, forearmRRot: 0.85, hideWeaponR: true },
      { f: 12, pelvisDx: 0, pelvisDy: 0, torsoRot: -0.04, headRot: 0.05, armRRot: 0.22, hideWeaponR: true },
      { f: 15, pelvisDx: 0, pelvisDy: 0, torsoRot: 0, headRot: 0, armRRot: 0, forearmRRot: 0 }
    ],
    // A06: Crosses both hands stretching pink Bungee Gum band across chest -> flings twin cards out to form 1.0s stuck wall
    A06: [
      { f: 0, armRRot: 0, armLRot: 0 },
      { f: 3, pelvisDy: 2.0, torsoRot: 0.04, armRRot: -0.68, forearmRRot: 0.76, armLRot: 0.68, forearmLRot: -0.76, legLShift: -1.8, legRShift: 1.8 },
      { f: 5, pelvisDy: 2.8, torsoRot: 0.06, armRRot: -0.88, forearmRRot: 0.96, armLRot: 0.88, forearmLRot: -0.96, legLShift: -2.4, legRShift: 2.4 },
      { f: 7, pelvisDx: 1.8, pelvisDy: -1.6, torsoRot: 0.14, armRRot: 1.05, forearmRRot: -0.48, armLRot: -1.05, forearmLRot: 0.48, hideWeaponL: true, hideWeaponR: true },
      { f: 11, pelvisDx: 0.8, pelvisDy: -0.6, armRRot: 0.52, armLRot: -0.52, hideWeaponL: true, hideWeaponR: true },
      { f: 15, pelvisDx: 0, pelvisDy: 0, torsoRot: 0, armRRot: 0, armLRot: 0 }
    ],
    // A07 (OHK): 5-6s Bloodlust windup (hair down, red eyes, raised index finger charging Black-Flame Red Ace) -> fast linear release
    A07: [
      { f: 0, armRRot: 0, bloodlust: false },
      { f: 2, pelvisDy: -0.6, torsoRot: -0.04, headRot: 0.14, armRRot: -0.98, forearmRRot: -0.48, armLRot: 0.35, bloodlust: true },
      { f: 5, pelvisDy: -1.2, torsoRot: -0.06, headRot: 0.22, armRRot: -1.38, forearmRRot: -0.64, armLRot: 0.46, bloodlust: true },
      { f: 8, pelvisDy: -1.4, torsoRot: -0.05, headRot: 0.24, armRRot: -1.52, forearmRRot: -0.72, armLRot: 0.50, bloodlust: true },
      { f: 10, pelvisDx: 3.6, pelvisDy: 0.6, torsoRot: 0.22, headRot: -0.12, armRRot: -0.88, forearmRRot: 0.20, hideWeaponR: true, bloodlust: true },
      { f: 12, pelvisDx: 2.2, torsoRot: 0.14, armRRot: -0.55, hideWeaponR: true, bloodlust: true },
      { f: 15, pelvisDx: 0, pelvisDy: 0, torsoRot: 0, headRot: 0, armRRot: 0, forearmRRot: 0, bloodlust: false }
    ]
  },
  projectiles: isokaProjectiles,
  attackContracts: [
    {
      attack_id: 'A01',
      name: 'Razor Card Whip Throw',
      category: 'PHYSICAL',
      spreadsheet_rule: 'Throws a single card projectile cleanly from held deck.',
      weight_and_energy_transfer: 'Rear-foot weight shift & right-shoulder coil gather pink Bungee Gum spin onto CARD_HAND_R (F01-F05) -> forward torso whip snaps card along parallel floor slice rail (F06-F13).'
    },
    {
      attack_id: 'A02',
      name: '5-Card Linear Fan Spread',
      category: 'PHYSICAL',
      spreadsheet_rule: 'Spreads fan of cards then throws 5 linearly in a fan.',
      weight_and_energy_transfer: 'Cross-body left-arm windup spreads 5 pink-tethered cards across CARD_FAN_L (F01-F05) -> horizontal sweep releases all 5 cards down 5 diverging telegraph rays with parallel ground trails.'
    },
    {
      attack_id: 'A03',
      name: 'Blessed Hammer Orbital Spiral Cards',
      category: 'ENERGY',
      spreadsheet_rule: '8-10 cards circle Isoka then spiral outward like D2 Blessed Hammers.',
      weight_and_energy_transfer: 'Two-handed circular conjuration materializes 9 orbiting cards around CHEST_CORE (F01-F04) -> outward arm snap transfers rotational momentum into a 9-card logarithmic spiral with spiral ground trails.'
    },
    {
      attack_id: 'A04',
      name: 'Crimson Card-First Lunge',
      category: 'PHYSICAL',
      spreadsheet_rule: 'Card glows crimson; telegraphed linear box lunge with card first.',
      weight_and_energy_transfer: 'Deep predatory crouch (crouchSq 0.82) condenses crimson kinetic chevrons onto horizontal card in CARD_HAND_R (F01-F05) -> explosive full-body lunge thrusts card-first down the rectangular telegraph box.'
    },
    {
      attack_id: 'A05',
      name: 'Bungee Gum 90-Degree Turn Card',
      category: 'ENERGY',
      spreadsheet_rule: 'Isoka holds still; pink-gum card makes a sharp 90° turn mid-air and dissipates.',
      weight_and_energy_transfer: 'Isoka remains 100% stationary coiling pink Bungee Gum around CARD_HAND_R (F01-F05) -> flicks card on taut pink tether down Leg 1 -> wrist yank at F09 snaps card 90° down Leg 2.'
    },
    {
      attack_id: 'A06',
      name: 'Rubber Gum Snare Wall',
      category: 'ENERGY',
      spreadsheet_rule: 'Two cards linked by elastic rubber gum wall; cards deal damage, wall sticks player 1s.',
      weight_and_energy_transfer: 'Crossed forearms stretch a glowing pink elastic Bungee Gum band between CARD_HAND_R and CARD_FAN_L (F01-F05) -> wide two-arm toss anchors both cards and stretches the 1.0s stuck rubber wall between them.'
    },
    {
      attack_id: 'A07',
      name: 'Bloodlust Black-Flame Red Ace (OHK)',
      category: 'HYBRID',
      spreadsheet_rule: '5-6s windup: hair drops, eyes turn red, raises one finger -> thin fair corridor black-flame red card.',
      weight_and_energy_transfer: '5-6s Bloodlust transformation drops hair over face, ignites red slit eyes, and channels swirling black-and-crimson flames into raised index finger CARD_HAND_R (F01-F08) -> fast linear release down fair OHK corridor.'
    }
  ]
});

/* ============================================================================
 * 2. RONIN (Samurai Blade — Iaijutsu, Shuriken Cone, Caltrops & Yumi Bow)
 * ============================================================================ */
const roninProjectiles = {
  A02_WINDSLASH_CRESCENT: {
    attack_id: 'A02',
    name: 'Horizontal Windslash Crescent',
    ascii: makeSculptedProj(
      [
        '        //////====>>     ',
        '     ///(((((=======>>>  ',
        '   //((((###========>>>> ',
        '     \\\\\\(((((=======>>>  ',
        '        \\\\\\\\\\\\====>>     '
      ],
      (ch) => (ch === '>' || ch === '#' ? '#ffffff' : ch === '=' ? '#99f6e4' : '#38bdf8'),
      (ch) => (ch === '#' || ch === '>' ? '#e2e8f0' : '#0ea5e9')
    )
  },
  A03_STAGGERED_SLASH_BLADE: {
    attack_id: 'A03',
    name: 'Triple Windslash Blade (0.5s Non-Overlapping)',
    ascii: makeSculptedProj(
      [
        '     ////===>>   ',
        '   //((##====>>> ',
        '     \\\\\\\\===>>   '
      ],
      (ch) => (ch === '#' || ch === '>' ? '#fde047' : '#a5f3fc'),
      () => '#cbd5e1'
    )
  },
  A04_STEEL_SHURIKEN: {
    attack_id: 'A04',
    name: 'Razor Four-Point Steel Shuriken',
    ascii: makeSculptedProj(
      [
        '     /\\     ',
        '  <==@@==>  ',
        '     \\/     '
      ],
      (ch) => (ch === '@' ? '#ef4444' : '#e2e8f0'),
      (ch) => (ch === '@' ? '#b91c1c' : '#cbd5e1')
    )
  },
  A06_FLOOR_CALTROP_SPIKE: {
    attack_id: 'A06',
    name: 'Tactical Caltrop Trap Spike (4s Slow + DoT)',
    ascii: makeSculptedProj(
      [
        '   /\\     /\\   ',
        '  /##\\ /\\/##\\  ',
        ' /====X====X=\\ '
      ],
      (ch) => (ch === '#' || ch === 'X' ? '#ef4444' : '#94a3b8'),
      () => '#64748b'
    )
  },
  A07_YUMI_PIERCING_ARROW: {
    attack_id: 'A07',
    name: 'Samurai Yumi Piercing Arrow (OHK)',
    ascii: makeSculptedProj(
      [
        ' \\\\%===------------------------====|\\\\>> ',
        ' //%===------------------------====|//>> '
      ],
      (ch, _r, c) => (c >= 33 ? '#ef4444' : c <= 5 ? '#fde047' : '#ffffff'),
      (ch, _r, c) => (c >= 33 ? '#dc2626' : '#cbd5e1')
    )
  }
};

const roninResult = buildArticulatedBossPackage({
  bossId: 'ronin',
  displayName: 'Ronin',
  bodyPlan: 'biped_iaijutsu_swordsman',
  primaryInstrument: 'IAIJUTSU_KATANA + SHURIKEN + YUMI_LONGBOW',
  themeSummary: 'Severed Horizon — Iaijutsu Draw Cuts, Staggered Windslashes, Shuriken Cone, Caltrops & Yumi Bow',
  energyAccumulationMatrix: {
    energy_theme: 'Iaijutsu Scabbard Tension Sparks (#ffffff / #ef4444) + Razor Vacuum Windpressure (#99f6e4) + Yumi Bowstring Draw (#fde047)',
    primary_sockets: ['SCABBARD_MOUTH', 'KATANA_TIP', 'THROW_HAND', 'BOW_NOCK'],
    causal_rules: {
      A01: 'Low iaijutsu crouch builds metallic tension at SCABBARD_MOUTH (F01-F05) -> explosive forward dash & horizontal steel cut.',
      A02: 'Two-handed katana draw gathers compressed wind-shear along KATANA_TIP (F01-F05) -> horizontal slash releases crescent wind blade + parallel floor wake.',
      A03: '3 distinct sword swings separated by 0.5s launch 3 non-overlapping staggered windslash blades.',
      A04: 'Left THROW_HAND draws 3 steel shurikens at cone apex (F01-F05) -> throws in an ice-cream cone widening toward player.',
      A05: '3-stage Iaijutsu dash combo with mandatory 1.0s poise rests between cuts.',
      A06: 'Underhand toss scatters 3 caltrop spike traps onto 2.0s warning rings (4s slow + bleed).',
      A07: '5-6s Yumi longbow draw builds glowing crimson arrowhead tension at BOW_NOCK -> supersonic linear arrow down fair OHK lane.'
    }
  },
  sourceRelPath: 'public/assets/aistudio/ronin_clean_concept.json',
  fallbackHex: '#cbd5e1',
  paletteRefineFn: (_x, y, _ch, hex) => {
    const minL = y <= 14 ? 0.34 : 0.25;
    return brightenColorMinLum(hex, minL, '#dc2626', 0.08);
  },
  layerOrder: [
    'CAPE', 'LEG_R', 'LEG_L', 'FOOT_R', 'FOOT_L',
    'SKIRT', 'PELVIS', 'TORSO', 'ARM_L', 'FOREARM_L', 'HAND_L',
    'HEAD', 'HAT_CROWN', 'ARM_R', 'FOREARM_R', 'WEAPON_R', 'HAND_R'
  ],
  rearExcludeLayers: ['HEAD', 'TORSO'],
  frontHeadLayers: ['HEAD', 'HAT_CROWN'],
  classifyCellFn: (x, y) => {
    if (y <= 14) return 'HAT_CROWN';
    if (x <= 56 && y >= 15 && y <= 49 && ptInPoly(x, y, [[24, 18], [56, 15], [52, 48], [24, 49]])) {
      return 'CAPE';
    }
    if (y >= 63) return x < 68 ? 'FOOT_R' : 'FOOT_L';
    if (y >= 49) return x < 70 ? 'LEG_R' : 'LEG_L';
    // Katana scabbard / hilt drawn across waist (r=22..38, c=44..99)
    if (distToSeg(x, y, 42, 30, 96, 33) <= 2.5 && y >= 27 && y <= 37) return 'WEAPON_R';
    if (y <= 23 && x >= 58 && x <= 82) return 'HEAD';
    if (x <= 59 && y >= 22 && y <= 38) return y >= 31 ? 'HAND_R' : 'ARM_R';
    if (x >= 80 && y >= 20 && y <= 44) return y >= 33 ? 'HAND_L' : 'ARM_L';
    if (y >= 41) return 'SKIRT';
    if (y >= 34) return 'PELVIS';
    return 'TORSO';
  },
  joints: {
    pelvis: { x: 66, y: 40 },
    neck: { x: 67, y: 20 },
    shoulder_R: { x: 56, y: 22 },
    elbow_R: { x: 52, y: 28 },
    hand_R: { x: 58, y: 31 },
    shoulder_L: { x: 78, y: 22 },
    elbow_L: { x: 84, y: 29 },
    hand_L: { x: 82, y: 34 },
    ankle_R: { x: 52, y: 63 },
    ankle_L: { x: 82, y: 63 }
  },
  visualCenterline: { spine_col: 66, core_row: 33, feet_row: 69 },
  neutralSockets: {
    KATANA_TIP: { x: 92, y: 33, layer: 'WEAPON_R' },
    SCABBARD_MOUTH: { x: 58, y: 31, layer: 'HAND_R' },
    THROW_HAND: { x: 82, y: 31, layer: 'HAND_L' },
    BOW_NOCK: { x: 76, y: 26, layer: 'HAND_R' },
    GROUND_ANCHOR: { x: 66, y: 69, layer: 'PELVIS' }
  },
  overlayFrameFn: ({ fi, atkId, drawStamp, projectPoint, transformPoint, offsetFwd }) => {
    // A01 / A05: Katana unsheathed horizontal razor steel arc during active cut frames
    if ((atkId === 'A01' && fi >= 6 && fi <= 10) || (atkId === 'A05' && (fi === 3 || fi === 7 || fi === 11))) {
      const [kx, ky] = projectPoint(...transformPoint(84, 30, 'HAND_L'), 'HAND_L');
      const [ox, oy] = offsetFwd(kx, ky, 8);
      drawStamp(ox, oy, [
        '          /////===>>> ',
        ' ===#####//=========>>',
        '          \\\\\\\\\\===>>> '
      ], (ch) => (ch === '>' || ch === 'v' || ch === '^' || ch === '<' ? '#ffffff' : ch === '#' ? '#ef4444' : '#bae6fd'));
    }
    // A07: Slow Samurai Yumi Longbow draw + glowing arrow point
    if (atkId === 'A07' && fi >= 2 && fi <= 12) {
      const [bx, by] = projectPoint(...transformPoint(74, 27, 'TORSO'), 'TORSO');
      const [ox, oy] = offsetFwd(bx, by, 10);
      drawStamp(ox, oy, [
        '    /|      ',
        '   / |      ',
        '  |  |      ',
        '  |  +===>> ',
        '  |  |      ',
        '   \\ |      ',
        '    \\|      '
      ], (ch) => (ch === '>' || ch === 'v' || ch === '^' || ch === '<' ? '#ef4444' : ch === '=' || ch === '+' ? '#fde047' : '#e2e8f0'));
    }
  },
  attackKeyframes: {
    // A01: Low iaijutsu crouch -> explosive forward katana slash
    A01: [
      { f: 0, pelvisDx: 0, pelvisDy: 0 },
      { f: 3, pelvisDx: -3.5, pelvisDy: 4.0, crouchSq: 0.88, torsoRot: -0.22, headRot: 0.16, armRRot: 0.65, armLRot: -0.45, legLShift: 3.2, legRShift: -3.0 },
      { f: 5, pelvisDx: -4.8, pelvisDy: 5.0, crouchSq: 0.84, torsoRot: -0.28, headRot: 0.22, armRRot: 0.85, armLRot: -0.62, legLShift: 4.0, legRShift: -3.8 },
      { f: 7, pelvisDx: 8.2, pelvisDy: 2.2, crouchSq: 0.90, torsoRot: 0.36, headRot: -0.24, armRRot: -1.35, armLRot: 1.15, weaponRRot: 0.85, legLShift: -4.5, legRShift: 4.8 },
      { f: 10, pelvisDx: 5.0, pelvisDy: 1.4, crouchSq: 0.94, torsoRot: 0.20, armRRot: -0.82, armLRot: 0.65 },
      { f: 15, pelvisDx: 0, pelvisDy: 0, crouchSq: 1.0, torsoRot: 0, armRRot: 0, armLRot: 0, weaponRRot: 0 }
    ],
    // A02: Horizontal windslash wave release
    A02: [
      { f: 0, armRRot: 0, armLRot: 0 },
      { f: 3, pelvisDx: -2.0, pelvisDy: 1.8, torsoRot: -0.18, armRRot: 0.82, armLRot: 0.55, weaponRRot: -0.45 },
      { f: 5, pelvisDx: -2.8, pelvisDy: 2.4, torsoRot: -0.25, armRRot: 1.08, armLRot: 0.72, weaponRRot: -0.65 },
      { f: 7, pelvisDx: 3.6, pelvisDy: 0.8, torsoRot: 0.28, armRRot: -1.18, armLRot: -0.95, weaponRRot: 0.75, legLShift: -2.5, legRShift: 2.5 },
      { f: 11, pelvisDx: 1.8, torsoRot: 0.14, armRRot: -0.55, armLRot: -0.42 },
      { f: 15, pelvisDx: 0, pelvisDy: 0, torsoRot: 0, armRRot: 0, armLRot: 0, weaponRRot: 0 }
    ],
    // A03: 3 rapid staggered non-overlapping windslashes (0.5s apart: F04, F07, F10)
    A03: [
      { f: 0, torsoRot: 0 },
      { f: 2, pelvisDx: -2.2, pelvisDy: 2.0, torsoRot: -0.22, armRRot: 0.95, armLRot: 0.58 },
      { f: 4, pelvisDx: 3.0, pelvisDy: 1.0, torsoRot: 0.26, armRRot: -1.15, armLRot: -0.85, weaponRRot: 0.65 },
      { f: 5, pelvisDx: -1.8, pelvisDy: 2.2, torsoRot: 0.24, armRRot: -1.35, armLRot: 0.92, weaponRRot: -0.75 },
      { f: 7, pelvisDx: 3.8, pelvisDy: 0.6, torsoRot: -0.28, armRRot: 1.18, armLRot: -1.12, weaponRRot: 0.82 },
      { f: 9, pelvisDx: -1.5, pelvisDy: 1.8, torsoRot: -0.20, armRRot: 0.88, armLRot: 0.65 },
      { f: 11, pelvisDx: 4.4, pelvisDy: 0.8, torsoRot: 0.32, armRRot: -1.28, armLRot: -1.05, weaponRRot: 0.92 },
      { f: 15, pelvisDx: 0, pelvisDy: 0, torsoRot: 0, armRRot: 0, armLRot: 0, weaponRRot: 0 }
    ],
    // A04: 3 Shurikens thrown in an ice-cream cone (point/apex at Ronin!)
    A04: [
      { f: 0, armLRot: 0 },
      { f: 3, pelvisDx: -1.5, pelvisDy: 1.6, torsoRot: 0.14, armLRot: 0.95, forearmLRot: 0.52, armRRot: 0.25 },
      { f: 5, pelvisDx: -2.2, pelvisDy: 2.2, torsoRot: 0.22, armLRot: 1.25, forearmLRot: 0.68, armRRot: 0.35 },
      { f: 7, pelvisDx: 3.2, pelvisDy: 0.8, torsoRot: -0.22, armLRot: -1.18, forearmLRot: -0.55, armRRot: -0.28, legLShift: 2.4, legRShift: -2.4 },
      { f: 11, pelvisDx: 1.4, torsoRot: -0.10, armLRot: -0.52 },
      { f: 15, pelvisDx: 0, pelvisDy: 0, torsoRot: 0, armLRot: 0, forearmLRot: 0, armRRot: 0 }
    ],
    // A05: 3-dash Iaijutsu combo with distinct 1.0s poise rests between cuts (F03 cut -> F05 rest -> F07 cut -> F09 rest -> F11 cut)
    A05: [
      { f: 0, pelvisDx: 0 },
      { f: 2, pelvisDx: -3.8, pelvisDy: 3.5, crouchSq: 0.86, torsoRot: -0.24, armRRot: 0.82 },
      { f: 3, pelvisDx: 6.5, pelvisDy: 1.8, crouchSq: 0.91, torsoRot: 0.30, armRRot: -1.25, weaponRRot: 0.78 },
      { f: 5, pelvisDx: 4.2, pelvisDy: 2.8, crouchSq: 0.88, torsoRot: -0.12, armRRot: 0.62, weaponRRot: -0.25 },
      { f: 7, pelvisDx: -5.5, pelvisDy: 1.6, crouchSq: 0.90, torsoRot: -0.32, armRRot: 1.18, armLRot: -0.95, weaponRRot: -0.82 },
      { f: 9, pelvisDx: -3.2, pelvisDy: 3.0, crouchSq: 0.87, torsoRot: 0.14, armRRot: -0.55, weaponRRot: 0.22 },
      { f: 11, pelvisDx: 8.4, pelvisDy: 1.5, crouchSq: 0.92, torsoRot: 0.35, armRRot: -1.38, armLRot: 1.12, weaponRRot: 0.95 },
      { f: 15, pelvisDx: 0, pelvisDy: 0, crouchSq: 1.0, torsoRot: 0, armRRot: 0, armLRot: 0, weaponRRot: 0 }
    ],
    // A06: Underhand caltrop spike trap scatter (2s ground warning -> 4s slow + bleed spikes)
    A06: [
      { f: 0, armLRot: 0 },
      { f: 3, pelvisDy: 3.2, crouchSq: 0.89, torsoRot: 0.18, armLRot: 0.78, forearmLRot: 0.45, armRRot: 0.32 },
      { f: 5, pelvisDy: 4.2, crouchSq: 0.85, torsoRot: 0.25, armLRot: 1.08, forearmLRot: 0.65, armRRot: 0.42 },
      { f: 7, pelvisDx: 2.0, pelvisDy: -1.2, crouchSq: 0.96, torsoRot: -0.18, armLRot: -1.25, forearmLRot: -0.45 },
      { f: 11, pelvisDx: 0.8, torsoRot: -0.08, armLRot: -0.58 },
      { f: 15, pelvisDx: 0, pelvisDy: 0, crouchSq: 1.0, torsoRot: 0, armLRot: 0, forearmLRot: 0, armRRot: 0 }
    ],
    // A07 (OHK): 5-6s Samurai Yumi Longbow draw -> supersonic piercing arrow down fair thin corridor
    A07: [
      { f: 0, armRRot: 0, armLRot: 0 },
      { f: 2, pelvisDx: -1.4, pelvisDy: 1.2, torsoRot: -0.10, headRot: 0.08, armLRot: -0.85, armRRot: 0.72, hideWeaponR: true },
      { f: 5, pelvisDx: -2.4, pelvisDy: 1.8, torsoRot: -0.16, headRot: 0.14, armLRot: -1.12, armRRot: 1.18, forearmRRot: 0.55, hideWeaponR: true },
      { f: 8, pelvisDx: -3.0, pelvisDy: 2.0, torsoRot: -0.20, headRot: 0.18, armLRot: -1.22, armRRot: 1.38, forearmRRot: 0.72, hideWeaponR: true },
      { f: 10, pelvisDx: 1.8, pelvisDy: 1.0, torsoRot: 0.12, headRot: -0.06, armLRot: -1.15, armRRot: 1.55, forearmRRot: 0.92, hideWeaponR: true },
      { f: 12, pelvisDx: 0.8, torsoRot: 0.06, armLRot: -0.65, armRRot: 0.75, hideWeaponR: true },
      { f: 15, pelvisDx: 0, pelvisDy: 0, torsoRot: 0, headRot: 0, armLRot: 0, armRRot: 0, forearmRRot: 0 }
    ]
  },
  projectiles: roninProjectiles,
  attackContracts: [
    { attack_id: 'A01', name: 'Iaijutsu Dash Slash', category: 'PHYSICAL', spreadsheet_rule: 'Telegraphed close-range lunge slash.' },
    { attack_id: 'A02', name: 'Windslash Wave', category: 'ENERGY', spreadsheet_rule: 'Slashes air to launch a single crescent windslash projectile.' },
    { attack_id: 'A03', name: '3 Staggered Windslashes (0.5s Apart)', category: 'ENERGY', spreadsheet_rule: '3 rapid windslashes separated by 0.5s so they never overlap.' },
    { attack_id: 'A04', name: '3 Shuriken Ice-Cream Cone', category: 'PHYSICAL', spreadsheet_rule: 'Throws 3 shurikens in an ice-cream cone formation with apex at Ronin.' },
    { attack_id: 'A05', name: '3-Dash Iaijutsu Combo (1s Poise Rests)', category: 'PHYSICAL', spreadsheet_rule: 'Dashes and cuts 3 times with a clear 1s rest between each dash.' },
    { attack_id: 'A06', name: 'Caltrop Spike Traps (4s Slow + DoT)', category: 'PHYSICAL', spreadsheet_rule: 'Throws caltrop spikes on ground: 2s warning -> 4s spikes that slow and damage.' },
    { attack_id: 'A07', name: 'Samurai Yumi Longbow Piercing Arrow (OHK)', category: 'PHYSICAL', spreadsheet_rule: 'Pulls out a bow: 5-6s aim windup -> supersonic arrow down thin fair OHK corridor.' }
  ]
});

console.log('[Part A] Built Dark Mature Isoka & Ronin packages successfully:');
console.log('  Isoka:', JSON.stringify(isokaResult));
console.log('  Ronin:', JSON.stringify(roninResult));
