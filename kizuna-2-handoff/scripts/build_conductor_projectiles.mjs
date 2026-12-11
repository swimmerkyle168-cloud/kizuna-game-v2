#!/usr/bin/env node
// Procedural ASCII Pipeline Builder for The Grand Conductor's Musical Note & Baton Sprites
// Generates detailed, crisp, high-contrast ASCII sprites for every note value (Whole/Full 100%,
// Half 50%, Quarter 25%, Flute Trill Cluster, Guzheng Full/Half Notes, and Small Flipping Baton)
// and writes them cleanly to models/export/conductor_projectiles_runtime.json + kizuna-2-handoff/models/export/.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function packGrid(lines, palette, colorMap) {
  const rows = lines.length;
  const cols = Math.max(...lines.map((l) => l.length));
  let g = '';
  const ci = [];
  let occupied = 0;
  for (let r = 0; r < rows; r++) {
    const line = lines[r].padEnd(cols, ' ');
    for (let c = 0; c < cols; c++) {
      const ch = line[c];
      g += ch;
      if (ch !== ' ') {
        occupied++;
        ci.push(colorMap[ch] ?? 0);
      }
    }
  }
  return { cols, rows, g, p: palette, ci, occupied };
}

function makeFamily(attackId, name, lines, glowPal, glowMap, offPal, offMap) {
  return {
    attack_id: attackId,
    name,
    ascii: {
      glowFinal: packGrid(lines, glowPal, glowMap),
      glowOff: packGrid(lines, offPal, offMap)
    }
  };
}

// 1. WEAPONIZED FULL / WHOLE NOTE (100% Full Dmg — glowing crescent halo blade around radiant semibreve core)
const FULL_NOTE_LINES = [
  '    ..--==***==--..    ',
  '  //@@===     ===@@\\\\>>',
  '((@@*   ✦ @@@ ✦   *@@))',
  '  \\\\@@===     ===@@//>>',
  '    \'\'--==***==--\'\'    '
];

// 2. WEAPONIZED QUARTER NOTE (25% Quarter Dmg — razor treble dagger-flag + glowing orb head)
const QUARTER_NOTE_LINES = [
  '        ||\\\\\\>>    ',
  '        || \\\\\\>>   ',
  '     .--||--->>    ',
  '  //@@@@@@\\\\       ',
  '  \\\\@@@@@@//       '
];

// 3. WEAPONIZED HALF NOTE (50% Half Dmg — razor-rimmed hollow harmonic disc + lance stem)
const HALF_NOTE_LINES = [
  '         ||\\\\     ',
  '         || \\\\>>  ',
  '    //===||--->>  ',
  '  ((@@    ||      ',
  '    \\\\===//       '
];

// 4. FLUTE TRILL HARMONIC TRIAD (Multi-blade shimmering treble burst — 3 spear-tipped piccolo darts)
const TRILL_LINES = [
  '  ✦==~~~~~===>>>  ',
  '   //@@\\\\  //@@\\\\ ',
  '  ((✦))======>>>> ',
  '   \\\\@@//  \\\\@@// '
];

// 5. CHAINED DOUBLE CHORD BLADE (Beamed twin sixteenth-note harmonic glaive)
const DOUBLE_NOTE_LINES = [
  '    +==============+>>> ',
  '    ||            ||    ',
  '  --||----✦-------||-->>',
  ' //@@@@\\\\   ~~ //@@@@\\\\ ',
  ' \\\\@@@@//      \\\\@@@@// '
];

// 6. WUXIA GUQIN FULL CRESCENT SONIC SLASH (100% Full Dmg · 1.0s — razor sonic shockwave arc from plucked strings)
const GUQIN_FULL_LINES = [
  '      ..===\\\\\\        ',
  '    ===@@@@@\\\\\\>>     ',
  '  ((  *######))))>>>  ',
  '    ==@@@@@@///>>     ',
  '      \'\'===///        '
];

// 7. WUXIA GUQIN HALF CRESCENT SONIC SLICE (50% Half Dmg · 0.5s — fast razor crescent acoustic blade)
const GUQIN_HALF_LINES = [
  '    .==\\\\\\      ',
  '  (( *###))))>> ',
  '    \'==///      '
];

// 8. WUXIA GUQIN TWIN CRESCENT SONIC WAVE-BLADE (Signature harmonic guqin cutting wave!)
const GUQIN_BLADE_STRING_LINES = [
  '     ..---===\\\\\\      ',
  '   --==@@@@@@@\\\\\\>>   ',
  ' ((   *#######))))>>> ',
  '   --==@@@@@@@///>>   ',
  '     \'\'---===///      '
];

// 9. WEAPONIZED MAESTRO BATON (Gleaming violet-gold conductor wand-spear)
const BATON_LINES = [
  '  ✦(O)====----===✦>>  '
];

const doc = {
  schema_version: '3.5.0-kizuna-projectiles',
  boss_id: 'conductor',
  families: {
    A01_FULL_NOTE: makeFamily(
      'A01', '4/4 Weaponized Full Note (100% Full Dmg)',
      FULL_NOTE_LINES,
      ['#f5f3ff', '#fef08a', '#ffffff', '#c084fc'],
      { '@': 2, '*': 1, '=': 3, '.': 3, '\'': 3, '-': 3, '/': 0, '\\': 0, '(': 3, ')': 3, '>': 2, '✦': 2 },
      ['#e9d5ff', '#fde047', '#f8fafc', '#a855f7'],
      { '@': 2, '*': 1, '=': 3, '.': 3, '\'': 3, '-': 3, '/': 0, '\\': 0, '(': 3, ')': 3, '>': 2, '✦': 2 }
    ),
    A01_QUARTER_NOTE: makeFamily(
      'A01', '4/4 Weaponized Quarter Note (25% Quarter Dmg)',
      QUARTER_NOTE_LINES,
      ['#fef08a', '#ffffff', '#c084fc'],
      { '|': 1, '\\': 0, '/': 0, '@': 1, '-': 2, '.': 2, '>': 1 },
      ['#fde047', '#f8fafc', '#a855f7'],
      { '|': 1, '\\': 0, '/': 0, '@': 1, '-': 2, '.': 2, '>': 1 }
    ),
    A02_HALF_NOTE: makeFamily(
      'A02', '4/4 Weaponized Half Note (50% Half Dmg · Zigzag)',
      HALF_NOTE_LINES,
      ['#fef08a', '#ffffff', '#c084fc'],
      { '|': 1, '=': 0, '/': 2, '\\': 2, '(': 2, '-': 0, '>': 1, '@': 1 },
      ['#fde047', '#f8fafc', '#a855f7'],
      { '|': 1, '=': 0, '/': 2, '\\': 2, '(': 2, '-': 0, '>': 1, '@': 1 }
    ),
    A03_TRILL_CLUSTER: makeFamily(
      'A03', 'Weaponized Flute Trill Triad',
      TRILL_LINES,
      ['#ffffff', '#fef08a', '#c084fc'],
      { '✦': 0, '~': 2, '=': 1, '>': 0, '/': 2, '\\': 2, '(': 2, ')': 2, '@': 1 },
      ['#f8fafc', '#fde047', '#a855f7'],
      { '✦': 0, '~': 2, '=': 1, '>': 0, '/': 2, '\\': 2, '(': 2, ')': 2, '@': 1 }
    ),
    A03_CHAINED_DOUBLE_NOTE: makeFamily(
      'A03', 'Weaponized Chained Double-Chord Glaive',
      DOUBLE_NOTE_LINES,
      ['#fef08a', '#c084fc', '#ffffff'],
      { '+': 2, '=': 0, '|': 0, '-': 0, '/': 1, '\\': 1, '@': 2, '~': 1, '>': 2, '✦': 2 },
      ['#fde047', '#a855f7', '#f8fafc'],
      { '+': 2, '=': 0, '|': 0, '-': 0, '/': 1, '\\': 1, '@': 2, '~': 1, '>': 2, '✦': 2 }
    ),
    A05_GUQIN_FULL_NOTE: makeFamily(
      'A05', 'Wuxia Guqin 1.0s Full Crescent Sonic Wave (100% Dmg)',
      GUQIN_FULL_LINES,
      ['#c084fc', '#fef08a', '#ffffff'],
      { '(': 0, ')': 2, '*': 1, '=': 0, '-': 0, '.': 0, '\'': 0, '>': 2, '#': 2, '@': 1, '/': 1, '\\': 1 },
      ['#a855f7', '#fde047', '#f8fafc'],
      { '(': 0, ')': 2, '*': 1, '=': 0, '-': 0, '.': 0, '\'': 0, '>': 2, '#': 2, '@': 1, '/': 1, '\\': 1 }
    ),
    A05_GUQIN_ZITHER_NOTE: makeFamily(
      'A05', 'Wuxia Guqin 0.5s Half Crescent Sonic Slice (50% Dmg)',
      GUQIN_HALF_LINES,
      ['#d8b4fe', '#fef08a', '#ffffff'],
      { '(': 0, ')': 2, '*': 1, '=': 0, '-': 0, '.': 0, '\'': 0, '>': 2, '#': 2, '@': 1, '/': 1, '\\': 1 },
      ['#a855f7', '#fde047', '#f8fafc'],
      { '(': 0, ')': 2, '*': 1, '=': 0, '-': 0, '.': 0, '\'': 0, '>': 2, '#': 2, '@': 1, '/': 1, '\\': 1 }
    ),
    A05_GUQIN_BLADE_STRING: makeFamily(
      'A05', 'Wuxia Guqin Razor Crescent Sonic Wave',
      GUQIN_BLADE_STRING_LINES,
      ['#c084fc', '#fef08a', '#ffffff'],
      { '(': 0, ')': 2, '*': 1, '=': 0, '-': 0, '.': 0, '\'': 0, '>': 2, '#': 2, '@': 1, '/': 1, '\\': 1 },
      ['#a855f7', '#fde047', '#f8fafc'],
      { '(': 0, ')': 2, '*': 1, '=': 0, '-': 0, '.': 0, '\'': 0, '>': 2, '#': 2, '@': 1, '/': 1, '\\': 1 }
    ),
    A07_SPINNING_BATON: makeFamily(
      'A07', 'Weaponized Maestro Baton Spear',
      BATON_LINES,
      ['#fef08a', '#ffffff', '#c084fc'],
      { '(': 2, ')': 2, 'O': 1, '=': 0, '-': 1, '>': 1, '✦': 1 },
      ['#fde047', '#f8fafc', '#a855f7'],
      { '(': 2, ')': 2, 'O': 1, '=': 0, '-': 1, '>': 1, '✦': 1 }
    )
  }
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const HANDOFF_ROOT = path.resolve(__dirname, '..');
const WORKSPACE_ROOT = path.resolve(HANDOFF_ROOT, '..');

const out1 = path.join(WORKSPACE_ROOT, 'models', 'export', 'conductor_projectiles_runtime.json');
const out2 = path.join(HANDOFF_ROOT, 'models', 'export', 'conductor_projectiles_runtime.json');
fs.mkdirSync(path.dirname(out1), { recursive: true });
fs.mkdirSync(path.dirname(out2), { recursive: true });
const jsonStr = JSON.stringify(doc);
fs.writeFileSync(out1, jsonStr);
fs.writeFileSync(out2, jsonStr);
console.log(JSON.stringify({ ok: true, families: Object.keys(doc.families), bytes: jsonStr.length }, null, 2));
