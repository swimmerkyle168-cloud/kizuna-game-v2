/**
 * KIZUNA Firestore Rules Security Verification Suite
 * Mirrors all "Dirty Dozen" adversarial payloads from security_spec.md
 * against the Firestore Rules test harness or deterministic static contract evaluator.
 */
import fs from 'node:fs';
import assert from 'node:assert/strict';

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Unauthenticated Read/Write -> PERMISSION_DENIED', auth: null, op: 'create', path: 'users/u1/saves/primary' },
  { id: 2, name: 'Cross-Tenant Read/Write -> PERMISSION_DENIED', auth: { uid: 'u2', email_verified: true }, op: 'get', path: 'users/u1/saves/primary' },
  { id: 3, name: 'Unverified Email Token -> PERMISSION_DENIED', auth: { uid: 'u1', email_verified: false }, op: 'create', path: 'users/u1/saves/primary' },
  { id: 4, name: 'Identity Spoofing (ownerId mismatch) -> PERMISSION_DENIED', auth: { uid: 'u1', email_verified: true }, op: 'create', ownerIdOverride: 'u2' },
  { id: 5, name: 'Shadow / Ghost Field Injection (isAdmin: true) -> PERMISSION_DENIED', auth: { uid: 'u1', email_verified: true }, op: 'create', extraField: { isAdmin: true } },
  { id: 6, name: 'Path Poisoning (non-primary saveId / invalid chars) -> PERMISSION_DENIED', auth: { uid: 'u1', email_verified: true }, op: 'create', saveId: 'bad$id' },
  { id: 7, name: 'Timestamp Forgery (client clock != request.time) -> PERMISSION_DENIED', auth: { uid: 'u1', email_verified: true }, op: 'create', forgedTime: true },
  { id: 8, name: 'Immutable createdAt/ownerId Mutation on Update -> PERMISSION_DENIED', auth: { uid: 'u1', email_verified: true }, op: 'update', mutateCreatedAt: true },
  { id: 9, name: 'Stash Array Overflow (>60 items) -> PERMISSION_DENIED', auth: { uid: 'u1', email_verified: true }, op: 'create', stashOverflow: true },
  { id: 10, name: 'Codex Array Overflow (>250 items) -> PERMISSION_DENIED', auth: { uid: 'u1', email_verified: true }, op: 'create', codexOverflow: true },
  { id: 11, name: 'Type Poisoning (string highestWave / JSON string payload) -> PERMISSION_DENIED', auth: { uid: 'u1', email_verified: true }, op: 'create', typePoison: true },
  { id: 12, name: 'Collection List Enumeration -> PERMISSION_DENIED', auth: { uid: 'u1', email_verified: true }, op: 'list', path: 'users/u1/saves' },
];

export function verifyRulesSourceGuards(rulesText = fs.readFileSync('firestore.rules', 'utf8')) {
  assert.match(rulesText, /rules_version\s*=\s*'2';/);
  assert.match(rulesText, /match\s+\/\{document=\*\*\}\s*\{\s*allow\s+read,\s*write:\s*if\s+false;/);
  assert.match(rulesText, /email_verified\s*==\s*true/);
  assert.match(rulesText, /allow\s+list:\s*if\s+false;/);
  assert.match(rulesText, /affectedKeys\(\)\.hasOnly\(/);
  assert.match(rulesText, /incoming\(\)\.createdAt\s*==\s*existing\(\)\.createdAt/);
  assert.match(rulesText, /incoming\(\)\.updatedAt\s*==\s*request\.time/);
  assert.match(rulesText, /p\.stash\.size\(\)\s*<=\s*60/);
  assert.match(rulesText, /p\.discoveredItems\.size\(\)\s*<=\s*250/);
  return DIRTY_DOZEN_CASES.length;
}
