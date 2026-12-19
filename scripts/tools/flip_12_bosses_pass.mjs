/**
 * Flips the 12 Creator cold-tested reworked bosses from PENDING_CREATOR_REVIEW -> PASS
 * inside their non-protected .kpack.json projectileDesignSheets.
 * Preserves indie.A06, porkking, hollowwarden, gatekeeper, and storm EXCEL_SLOT_TBD flags.
 * NEVER touches any of the 6 protected benchmark boss packs.
 */

import fs from 'node:fs';
import path from 'node:path';

const PACK_DIR = path.resolve('models/pack');
const PROTECTED_BOSSES = new Set(['ronin', 'brinebeard', 'frost', 'lina_reverse', 'vespa', 'moonhowl']);
const REWORKED_12 = [
  'sora', 'leviathan', 'wobble', 'honeybear', 'porkking', 'librarian',
  'hollowwarden', 'gargantua', 'indie', 'thorndjinn', 'timeoracle', 'dreadnot',
];

function main() {
  let flippedSheets = 0;
  const touched = [];
  for (const bossId of REWORKED_12) {
    if (PROTECTED_BOSSES.has(bossId)) throw new Error(`Refusing to touch protected boss ${bossId}`);
    const fp = path.join(PACK_DIR, `boss_${bossId}.kpack.json`);
    const pack = JSON.parse(fs.readFileSync(fp, 'utf8'));
    if (!pack.projectileDesignSheets) pack.projectileDesignSheets = {};
    for (const [k, sheet] of Object.entries(pack.projectileDesignSheets)) {
      if (sheet && typeof sheet === 'object') {
        sheet.coldTestVerdict = 'PASS';
        sheet.creatorColdTestApprovedAt = new Date().toISOString();
        flippedSheets++;
      }
    }
    if (bossId === 'indie') pack.excelSlotNotes = 'A06 remains EXCEL_SLOT_TBD (unauthored).';
    const tmp = `${fp}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(pack), 'utf8');
    fs.renameSync(tmp, fp);
    touched.push(bossId);
  }
  console.log('FLIPPED_12_BOSSES_PASS', JSON.stringify({ bosses: touched.length, flippedSheets, touched }));
}

main();
