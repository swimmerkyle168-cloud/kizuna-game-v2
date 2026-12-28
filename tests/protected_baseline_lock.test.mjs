import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';

function sha256(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

test('CMP-01: All 6 protected benchmark boss .kpack.json files match approved_boss_baselines.json SHA-256 locks', () => {
  const baselines = JSON.parse(fs.readFileSync('pipeline/approved_boss_baselines.json', 'utf8'));
  const expectedBosses = ['ronin', 'brinebeard', 'frost', 'lina_reverse', 'vespa', 'moonhowl'];
  for (const bossId of expectedBosses) {
    assert.ok(baselines[bossId]?.fileSha256, `Missing baseline SHA for ${bossId}`);
    const packPath = `models/pack/boss_${bossId}.kpack.json`;
    assert.equal(
      sha256(packPath),
      baselines[bossId].fileSha256,
      `Protected baseline hash drift detected on ${packPath}!`
    );
  }
});

test('CMP-01: Protected KIZUNA_Complete_Edition.html, pre-upgrade Sandbox archive & kizuna_items_db_233.mjs match CMP-22 SHA-256 hash locks', () => {
  assert.equal(fs.existsSync('KIZUNA_Complete_Edition.html'), true);
  assert.equal(fs.existsSync('KIZUNA_CREATOR_SANDBOX.html'), true);
  assert.equal(fs.existsSync('pipeline/archive/KIZUNA_CREATOR_SANDBOX.pre_upgrade.html'), true, 'Immutable pre-upgrade Sandbox archive must exist');
  assert.equal(fs.existsSync('pipeline/approved_protected_locks.json'), true, 'CMP-22 SHA-256 lock file must exist');
  assert.equal(fs.existsSync('pipeline/ARCHIVE_MANIFEST.json'), true, 'Archive manifest must record removed duplicates before pruning');
  const locks = JSON.parse(fs.readFileSync('pipeline/approved_protected_locks.json', 'utf8'));
  for (const relPath of ['pipeline/archive/KIZUNA_CREATOR_SANDBOX.pre_upgrade.html', 'KIZUNA_Complete_Edition.html', 'src/shared/kizuna_items_db_233.mjs']) {
    assert.ok(locks.files?.[relPath]?.sha256, `Missing SHA-256 lock for ${relPath}`);
    assert.equal(
      sha256(relPath),
      locks.files[relPath].sha256,
      `Protected CMP-22 SHA-256 drift detected on ${relPath}!`
    );
  }
  assert.equal(
    fs.existsSync('pipeline/CREATOR_DECISIONS_RECORD.json'),
    true,
    'CMP-05 Creator Decisions Record must exist after Creator approval'
  );
  const decisions = JSON.parse(fs.readFileSync('pipeline/CREATOR_DECISIONS_RECORD.json', 'utf8'));
  assert.equal(decisions.creator_approved, true, 'CREATOR_DECISIONS_RECORD.json must carry creator_approved: true');
  assert.equal(decisions.gates?.['CG-01']?.choice, 'A');
  assert.equal(decisions.gates?.['CG-02']?.choice, 'A');
  assert.equal(decisions.gates?.['CG-03']?.choice, 'A');
  assert.equal(decisions.gates?.['CG-03']?.hollow_warden_slot?.boss_id, 'hollowwarden');
  assert.equal(decisions.gates?.['CG-03']?.hollow_warden_slot?.assignment, 'OPTIONAL_TRISTRAM_3_STONE_TRIGGER');
  assert.equal(decisions.gates?.['CG-03']?.hollow_warden_slot?.replaces_level_boss, false);
  assert.equal(decisions.gates?.['CG-03']?.excel_tbd_policy, 'KEEP_FLAGGED_EXCEL_SLOT_TBD_UNTIL_DEFINED');
  assert.equal(decisions.gates?.['CG-04']?.track, 'track_b');
  assert.equal(decisions.held_actions?.CMP_02_firestore_rules_deploy?.held ?? decisions.held_actions?.['CMP-02_firestore_rules_deploy']?.held, true);
  assert.equal(decisions.policies?.cmp22_sandbox_mirror_policy?.confirmed, true);
  assert.equal(decisions.policies?.cmp22_sandbox_mirror_policy?.rule, 'SHA256_HASH_LOCK_REQUIRED');
});
