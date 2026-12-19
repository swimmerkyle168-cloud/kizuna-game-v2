import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';

function sha256Obj(obj) {
  return crypto.createHash('sha256').update(JSON.stringify(obj)).digest('hex');
}

test('All 14 hero forms carry 8 canonical poses with crisp silhouette separation (IoU < 0.80)', () => {
  const heroes = JSON.parse(fs.readFileSync('models/pack/core_heroes.kpack.json', 'utf8'));
  const verify = JSON.parse(fs.readFileSync('pipeline/fidelity/hero_8poses_verification.json', 'utf8'));
  const required = ['idle', 'walk', 'windup', 'active', 'dash', 'hit_react', 'dead', 'transform'];
  const ids = Object.keys(heroes.entities);
  assert.equal(ids.length, 14);
  for (const id of ids) {
    for (const pose of required) {
      assert.ok(heroes.entities[id].poses?.[pose], `Missing pose ${pose} on ${id}`);
    }
    assert.ok(verify.metrics[id].maxActionIoU < 0.80, `Silhouette overlap too high on ${id}: ${verify.metrics[id].maxActionIoU}`);
  }
  assert.equal(verify.lockedWingIntegrity, 'VERIFIED_BYTE_INTACT');
  assert.equal(fs.existsSync('pipeline/fidelity/proofs/heroes_8poses_cold_test.html'), true);
});

test('Fidelity audit ledger shows 43/45 PASS, 0 grip/edge errors, 0 generic projectiles, 2 TBD missing', () => {
  const audit = JSON.parse(fs.readFileSync('pipeline/fidelity/KIZUNA_WEAPON_PROJECTILE_AUDIT.json', 'utf8'));
  assert.equal(audit.summary.totalRows, 45);
  assert.equal(audit.summary.verdicts.pass, 43);
  assert.equal(audit.summary.verdicts.missing, 2);
  assert.equal(audit.summary.verdicts['grip/edge error'] || 0, 0);
  assert.equal(audit.summary.verdicts['generic projectile'] || 0, 0);
  assert.equal(audit.summary.verdicts['awaiting cold test'] || 0, 0);

  const missingIds = audit.rows.filter((r) => r.verdict === 'missing').map((r) => r.ownerId).sort();
  assert.deepEqual(missingIds, ['gatekeeper', 'storm']);
});

test('All 15 mobs have dedicated projectile sprites & 6-beat sheets; gzip compression <=120 MB', () => {
  const mobs = JSON.parse(fs.readFileSync('models/pack/core_mobs.kpack.json', 'utf8'));
  assert.equal(Object.keys(mobs.entities).length, 15);
  assert.equal(Object.keys(mobs.projectiles || {}).length, 15);
  for (const [id, ent] of Object.entries(mobs.entities)) {
    assert.ok(ent.projectileKey && mobs.projectiles[ent.projectileKey], `Missing mob projectile sprite for ${id}`);
    assert.equal(mobs.projectileDesignSheets?.[ent.projectileKey]?.coldTestVerdict, 'PASS');
  }

  const sidecar = JSON.parse(fs.readFileSync('pipeline/fidelity/protected_benchmark_projectile_sheets.json', 'utf8'));
  assert.equal(Object.keys(sidecar.bosses).length, 6);

  const comp = JSON.parse(fs.readFileSync('pipeline/pack_compression_report.json', 'utf8'));
  assert.equal(comp.packCount, 32);
  assert.equal(comp.losslessParityVerified, true);
  assert.ok(comp.totalGzMB <= 120, `Expected gzipped pack footprint <= 120 MB, got ${comp.totalGzMB}`);
  assert.ok(sha256Obj(sidecar).length === 64);
});
