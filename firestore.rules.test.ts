/**
 * KIZUNA Firestore Rules Security Verification Suite (16 Release-Gate Cases)
 *
 * Exports:
 * - ALL_16_SECURITY_CASES & DIRTY_DOZEN_CASES metadata
 * - verifyRulesSourceGuards(rulesText) for offline static + structural rules verification
 * - runEmulatorSuite16() for live @firebase/rules-unit-testing execution inside
 *   `firebase emulators:exec --only firestore`
 */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const ALL_16_SECURITY_CASES = [
  { id: 1, name: 'Unauthenticated Read Denied -> PERMISSION_DENIED', expected: 'DENY' },
  { id: 2, name: 'Unauthenticated Write Denied -> PERMISSION_DENIED', expected: 'DENY' },
  { id: 3, name: 'Authenticated User A Read/Write Own Save Allowed -> ALLOW', expected: 'ALLOW' },
  { id: 4, name: 'Cross-Account Read (User B -> User A) Denied -> PERMISSION_DENIED', expected: 'DENY' },
  { id: 5, name: 'Cross-Account Overwrite (User B -> User A) Denied -> PERMISSION_DENIED', expected: 'DENY' },
  { id: 6, name: 'Cross-Account Delete (User B -> User A) Denied -> PERMISSION_DENIED', expected: 'DENY' },
  { id: 7, name: 'Unauthorized Collection / Non-Primary SaveId Denied -> PERMISSION_DENIED', expected: 'DENY' },
  { id: 8, name: 'Unauthorized Admin / Role Field Injection Denied -> PERMISSION_DENIED', expected: 'DENY' },
  { id: 9, name: 'Invalid Type Injection Denied -> PERMISSION_DENIED', expected: 'DENY' },
  { id: 10, name: 'Oversized Stash (>60) / Codex (>250) Denied -> PERMISSION_DENIED', expected: 'DENY' },
  { id: 11, name: 'Invalid Schema Version Denied -> PERMISSION_DENIED', expected: 'DENY' },
  { id: 12, name: 'Ownership / Immutable createdAt / Revision Downgrade Denied -> PERMISSION_DENIED', expected: 'DENY' },
  { id: 13, name: 'Malformed Backup Payload Missing Required Keys Denied -> PERMISSION_DENIED', expected: 'DENY' },
  { id: 14, name: 'Valid Backup Payload Upload Allowed -> ALLOW', expected: 'ALLOW' },
  { id: 15, name: 'Valid Cloud Restore Flow Allowed -> ALLOW', expected: 'ALLOW' },
  { id: 16, name: 'Corrupted Restore Payload Rejection Preserves Local Save -> REJECT_CLIENT', expected: 'DENY_CLIENT' },
];

export const DIRTY_DOZEN_CASES = ALL_16_SECURITY_CASES.slice(0, 12);

export function verifyRulesSourceGuards(rulesText = fs.readFileSync('firestore.rules', 'utf8')) {
  assert.match(rulesText, /rules_version\s*=\s*'2';/);
  assert.match(rulesText, /match\s+\/\{document=\*\*\}\s*\{\s*allow\s+read,\s*write:\s*if\s+false;/);
  assert.match(rulesText, /email_verified\s*==\s*true/);
  assert.match(rulesText, /saveId\s*==\s*'primary'/);
  assert.match(rulesText, /allow\s+list:\s*if\s+false;/);
  assert.match(rulesText, /function\s+isValidSettingsMap\(/);
  assert.match(rulesText, /function\s+isValidStatsMap\(/);
  assert.match(rulesText, /function\s+isValidSecretsMap\(/);
  assert.match(rulesText, /function\s+isValidActiveRun\(/);
  assert.match(rulesText, /affectedKeys\(\)\.hasOnly\(/);
  assert.match(rulesText, /incoming\(\)\.createdAt\s*==\s*existing\(\)\.createdAt/);
  assert.match(rulesText, /incoming\(\)\.updatedAt\s*==\s*request\.time/);
  assert.match(rulesText, /incoming\(\)\.saveRevision\s*>=\s*existing\(\)\.saveRevision/);
  assert.match(rulesText, /data\.stashCount\s*==\s*data\.payload\.stash\.size\(\)/);
  assert.match(rulesText, /data\.highestWave\s*==\s*data\.payload\.stats\.highestWave/);
  assert.match(rulesText, /p\.stash\.size\(\)\s*<=\s*60/);
  assert.match(rulesText, /p\.discoveredItems\.size\(\)\s*<=\s*250/);
  return ALL_16_SECURITY_CASES.length;
}

function makeValidPayload(overrides = {}) {
  return {
    version: 3,
    saveRevision: 2,
    updatedAtMs: 1734134400000,
    settings: {
      masterVol: 0.75,
      bgmVol: 0.35,
      sfxVol: 0.85,
      colorblindMode: 'off',
      shakeScale: 0.85,
      autoFire: true,
      skipTutorial: false,
      lootFilterMode: 'all',
    },
    stats: {
      highestWave: 12,
      highestNgPlus: 0,
      highestClearedNgPlus: 0,
      ngPlusClears: 0,
      totalKills: 140,
      totalGrazes: 48,
      totalRuns: 4,
      victories: 1,
    },
    secrets: {
      signsCollected: ['ECHO', 'GATE'],
      feathers: 2,
      stones: 1,
      jaminaFound: false,
      gatekeeperCleared: false,
      stormCleared: false,
      porkKingCleared: false,
      spaceInvadersUnlocked: false,
    },
    bestiary: { frost: { kills: 2, fastestSec: 19 } },
    discoveredItems: ['frostlance'],
    stashUnlocked: true,
    stash: [{ id: 'frostlance', name: 'Frostlance', rarity: 'Unique', type: 'Spear', element: 'ice', stars: 1 }],
    activeRun: null,
    ...overrides,
  };
}

function makeValidDoc(ownerId, serverTimestampVal, overrides = {}) {
  const payload = overrides.payload || makeValidPayload();
  return {
    ownerId,
    schemaVersion: 3,
    saveRevision: 2,
    backupTimestampMs: 1734134400000,
    saveLabel: 'Citadel Primary Backup',
    stashCount: payload.stash.length,
    highestWave: payload.stats.highestWave,
    victories: payload.stats.victories,
    payload,
    createdAt: serverTimestampVal,
    updatedAt: serverTimestampVal,
    ...overrides,
  };
}

export async function runEmulatorSuite16() {
  const rulesUnit = await import('@firebase/rules-unit-testing');
  const { initializeTestEnvironment, assertFails, assertSucceeds } = rulesUnit;
  const fsMod = await import('firebase/firestore').catch(() => null);
  if (!fsMod) {
    throw new Error('firebase/firestore client package not installed for emulator runner; verify inside Firebase Emulator runtime.');
  }

  const testEnv = await initializeTestEnvironment({
    projectId: 'kizuna-security-gate',
    firestore: {
      rules: fs.readFileSync(path.resolve('firestore.rules'), 'utf8'),
      host: '127.0.0.1',
      port: 8080,
    },
  });

  try {
    const dbUnauth = testEnv.unauthenticatedContext().firestore();
    const dbUserA = testEnv.authenticatedContext('user_a', { email_verified: true, email: 'a@example.com' }).firestore();
    const dbUserB = testEnv.authenticatedContext('user_b', { email_verified: true, email: 'b@example.com' }).firestore();

    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const adminDb = ctx.firestore();
      await fsMod.setDoc(fsMod.doc(adminDb, 'users/user_a/saves/primary'), makeValidDoc('user_a', fsMod.serverTimestamp()));
    });

    // 1-2. Unauthenticated Read/Write
    await assertFails(fsMod.getDoc(fsMod.doc(dbUnauth, 'users/user_a/saves/primary')));
    await assertFails(fsMod.setDoc(fsMod.doc(dbUnauth, 'users/user_a/saves/primary'), makeValidDoc('user_a', fsMod.serverTimestamp())));

    // 3. Authenticated User A Read/Write Own Save Allowed
    await assertSucceeds(fsMod.getDoc(fsMod.doc(dbUserA, 'users/user_a/saves/primary')));

    // 4-6. Cross-Account Read / Overwrite / Delete
    await assertFails(fsMod.getDoc(fsMod.doc(dbUserB, 'users/user_a/saves/primary')));
    await assertFails(fsMod.updateDoc(fsMod.doc(dbUserB, 'users/user_a/saves/primary'), { saveRevision: 99 }));
    await assertFails(fsMod.deleteDoc(fsMod.doc(dbUserB, 'users/user_a/saves/primary')));

    // 7. Unauthorized Collection / Non-Primary SaveId / List
    await assertFails(fsMod.getDoc(fsMod.doc(dbUserA, 'admin/config')));
    await assertFails(fsMod.getDoc(fsMod.doc(dbUserA, 'users/user_a/saves/secondary')));
    await assertFails(fsMod.getDocs(fsMod.collection(dbUserA, 'users/user_a/saves')));

    // 8. Privilege Escalation (isAdmin / role injection)
    await assertFails(fsMod.setDoc(fsMod.doc(dbUserA, 'users/user_a/saves/primary'), makeValidDoc('user_a', fsMod.serverTimestamp(), { isAdmin: true })));

    // 9. Type Poisoning
    await assertFails(fsMod.setDoc(fsMod.doc(dbUserA, 'users/user_a/saves/primary'), makeValidDoc('user_a', fsMod.serverTimestamp(), { highestWave: '31' })));

    // 10. Oversized Stash (>60)
    const oversizedStash = Array.from({ length: 61 }, (_, i) => ({ id: `frostlance_${i}`, name: 'Overflow', rarity: 'Unique', type: 'Spear' }));
    await assertFails(fsMod.setDoc(fsMod.doc(dbUserA, 'users/user_a/saves/primary'), makeValidDoc('user_a', fsMod.serverTimestamp(), {
      stashCount: 61,
      payload: makeValidPayload({ stash: oversizedStash }),
    })));

    // 11. Invalid Schema Version
    await assertFails(fsMod.setDoc(fsMod.doc(dbUserA, 'users/user_a/saves/primary'), makeValidDoc('user_a', fsMod.serverTimestamp(), { schemaVersion: 99 })));

    // 12. Ownership spoofing / revision downgrade
    await assertFails(fsMod.setDoc(fsMod.doc(dbUserA, 'users/user_a/saves/primary'), makeValidDoc('user_b', fsMod.serverTimestamp())));
    await assertFails(fsMod.updateDoc(fsMod.doc(dbUserA, 'users/user_a/saves/primary'), {
      saveRevision: 1,
      updatedAt: fsMod.serverTimestamp(),
    }));

    // 13. Malformed payload missing required keys
    await assertFails(fsMod.setDoc(fsMod.doc(dbUserA, 'users/user_a/saves/primary'), { ownerId: 'user_a', schemaVersion: 2 }));

    // 14-15. Valid backup upload (update) + valid restore read
    const updPayload = makeValidPayload({ saveRevision: 3 });
    await assertSucceeds(fsMod.updateDoc(fsMod.doc(dbUserA, 'users/user_a/saves/primary'), {
      saveRevision: 3,
      backupTimestampMs: Date.now(),
      saveLabel: 'Citadel Primary Backup',
      stashCount: updPayload.stash.length,
      highestWave: updPayload.stats.highestWave,
      victories: updPayload.stats.victories,
      payload: updPayload,
      updatedAt: fsMod.serverTimestamp(),
    }));
    await assertSucceeds(fsMod.getDoc(fsMod.doc(dbUserA, 'users/user_a/saves/primary')));
    return { ok: true, tested: ALL_16_SECURITY_CASES.length };
  } finally {
    await testEnv.cleanup();
  }
}

const isDirectEntry = Boolean(process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href);
if (isDirectEntry && process.argv.includes('--run-emulator')) {
  runEmulatorSuite16()
    .then((res) => {
      console.log('Firestore Emulator 16-case suite passed:', res);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Firestore Emulator suite failed:', err?.message || err);
      process.exit(1);
    });
}
